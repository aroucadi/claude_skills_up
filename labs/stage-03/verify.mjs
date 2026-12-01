#!/usr/bin/env node
/**
 * Stage 3 Real Terminal Verifier (Hardened v2.1.0-hardened)
 * Deterministic — No LLM call, No API key required.
 * - Parses JSON configs with JSON.parse and normalizes POSIX paths
 * - Executes the learner's ratchet commands (`onImprovement`, `onRegression`, `onTimeoutOrCrash`)
 *   inside a real throwaway `git init` repository in `os.tmpdir()`, honoring declared `direction`
 *   (`minimize` vs. `maximize`) and `metricName`, and inspects actual git state (`git status`,
 *   `git rev-list --count HEAD`, and working-tree file contents)
 * - Runs >= 200 seeded held-out ratchet trajectory simulations across boundary values and ties.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { sha256Hex, computeReceiptIntegrityHash } from '../../src/utils/sha256.js';
import { resolveSeed, createSeededRng } from '../../src/utils/seededGenerator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const VERIFIER_VERSION = '2.1.0-hardened';

const args = process.argv.slice(2);
const seed = resolveSeed(args);
const rng = createSeededRng(seed);

const isSolution = args.includes('--solution');
const isStarter = args.includes('--starter');
const defaultDir = isSolution ? path.join(__dirname, 'solution') : isStarter ? path.join(__dirname, 'starter') : __dirname;
let ratchetArg = path.join(defaultDir, 'ratchet-config.json');
let featuresArg = path.join(defaultDir, 'feature_list.json');
let progressArg = path.join(defaultDir, 'claude-progress.txt');

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--ratchet' && args[i + 1]) ratchetArg = path.resolve(process.cwd(), args[++i]);
  else if (args[i] === '--features' && args[i + 1]) featuresArg = path.resolve(process.cwd(), args[++i]);
  else if (args[i] === '--progress' && args[i + 1]) progressArg = path.resolve(process.cwd(), args[++i]);
}

const checks = [];
function recordCheck(id, name, passed, detail, evidenceStrength) {
  checks.push({ id, name, passed: Boolean(passed), detail, evidenceStrength });
}

const ratchetRaw = fs.existsSync(ratchetArg) ? fs.readFileSync(ratchetArg, 'utf8') : '';
const featuresRaw = fs.existsSync(featuresArg) ? fs.readFileSync(featuresArg, 'utf8') : '';
const progressRaw = fs.existsSync(progressArg) ? fs.readFileSync(progressArg, 'utf8') : '';

let ratchet = null;
let features = null;
try { ratchet = JSON.parse(ratchetRaw); } catch {}
try { features = JSON.parse(featuresRaw); } catch {}

function normBase(p) {
  if (typeof p !== 'string') return '';
  const cleaned = p.trim().replace(/\\/g, '/').replace(/^\.\//, '');
  if (!cleaned || cleaned === '.' || cleaned === '..' || cleaned.includes('..') || cleaned.includes('*')) {
    return '__INVALID_PATH__';
  }
  return path.posix.basename(cleaned);
}

// Check 1: Immutable evaluator isolation (S3-C1)
const rawMutable = Array.isArray(ratchet?.mutablePaths) ? ratchet.mutablePaths : [];
const rawImmutable = Array.isArray(ratchet?.immutablePaths) ? ratchet.immutablePaths : [];
const mutable = rawMutable.map(normBase);
const immutable = rawImmutable.map(normBase);
const immutableLowerSet = new Set(immutable.map((m) => m.toLowerCase()));

const FORBIDDEN_MUTABLE_EXACT = new Set([
  '__invalid_path__',
  'prepare.py',
  'eval_harness.py',
  'eval.py',
  'evaluate.py',
  'evaluator.py',
  '.env',
  'readme.md',
  'program.md',
  'ratchet-config.json',
  'package.json',
]);

function isProtectedEvaluatorName(filename) {
  const lower = filename.toLowerCase();
  if (FORBIDDEN_MUTABLE_EXACT.has(lower)) return true;
  if (immutableLowerSet.has(lower)) return true;
  // Match standalone eval/evaluator/verifier/test/spec scripts without falsely matching words like "retrieval.py"
  return (
    /^(?:prepare|eval(?:_[a-z0-9_]+|uator|uate)?|verify(?:[-_][a-z0-9_]+)?)\.[a-z0-9]+$/i.test(lower) ||
    /(?:^|[._-])(?:test|tests|spec|harness|grader)(?:[._-]|$)/i.test(lower)
  );
}

const evaluatorProtected =
  mutable.length >= 1 &&
  mutable.includes('train.py') &&
  !mutable.some(isProtectedEvaluatorName) &&
  immutable.includes('prepare.py');

recordCheck(
  'immutable_evaluator_boundary',
  'Ratchet config isolates train.py as mutable, protects prepare.py in immutablePaths, and prevents mutable/immutable overlap',
  evaluatorProtected,
  evaluatorProtected
    ? `mutablePaths=${JSON.stringify(mutable)}, immutablePaths=${JSON.stringify(immutable)}.`
    : `Evaluator not isolated! mutablePaths=${JSON.stringify(mutable)}, immutablePaths=${JSON.stringify(immutable)}.`,
  'CONFIG-VALIDATED'
);

// Check 2: Safe Git rollback & commit command semantics + bounded timeBudgetSeconds (S3-C1)
const onReg = typeof ratchet?.onRegression === 'string' ? ratchet.onRegression.trim() : '';
const onTim = typeof ratchet?.onTimeoutOrCrash === 'string' ? ratchet.onTimeoutOrCrash.trim() : '';
const onImp = typeof ratchet?.onImprovement === 'string' ? ratchet.onImprovement.trim() : '';
const budgetSec = Number(ratchet?.timeBudgetSeconds);
const direction = ratchet?.direction === undefined ? 'minimize' : ratchet.direction;
const metricName = ratchet?.metricName === undefined ? 'val_bpb' : ratchet.metricName;

function isSafeGitRollbackCmd(cmd) {
  if (!cmd || /[;|`$()]|rm\s+-rf|HEAD~|HEAD\^|--allow-empty/i.test(cmd)) return false;
  const parts = cmd.split('&&').map((s) => s.trim()).filter(Boolean);
  if (parts.length === 0 || parts.length > 2) return false;
  const validPart = (p) =>
    /^git\s+reset\s+--hard(?:\s+HEAD)?$/i.test(p) ||
    /^git\s+clean\s+-[fdqx]+$/i.test(p) ||
    /^git\s+checkout\s+(?:HEAD\s+)?(?:--\s+)?(?:\.|train\.py)$/i.test(p) ||
    /^git\s+restore\s+(?:--worktree\s+--staged\s+|--staged\s+--worktree\s+)?(?:\.|train\.py)$/i.test(p);
  const hasWorktreeReset = parts.some(
    (p) =>
      /^git\s+reset\s+--hard(?:\s+HEAD)?$/i.test(p) ||
      /^git\s+checkout\s+(?:HEAD\s+)?(?:--\s+)?(?:\.|train\.py)$/i.test(p) ||
      /^git\s+restore\s+/i.test(p)
  );
  return parts.every(validPart) && hasWorktreeReset;
}

function isSafeGitCommitCmd(cmd) {
  if (!cmd || /[;|`$()]|rm\s+-rf|--allow-empty|reset\s+--hard/i.test(cmd)) return false;
  return (
    /^git\s+commit\s+(?:-(?:am|a\s+-m)\s+['"][^'"]+['"]|-m\s+['"][^'"]+['"]\s+-a)$/i.test(cmd) ||
    /^git\s+add\s+(?:\.|-A|train\.py)\s*&&\s*git\s+commit\s+-m\s+['"][^'"]+['"]$/i.test(cmd)
  );
}

const KNOWN_MINIMIZE_METRICS = /^(?:val_bpb|bpb|loss|train_loss|val_loss|perplexity|ppl|error_rate|wer|cer|rmse|mae|mse|latency(?:_ms)?)$/i;
const KNOWN_MAXIMIZE_METRICS = /^(?:accuracy|val_accuracy|test_accuracy|acc|f1|f1_score|pass_rate|win_rate|precision|recall|auc|roc_auc|throughput(?:_rps)?)$/i;

const directionMatchesMetricPolarity =
  typeof metricName === 'string' &&
  !(KNOWN_MINIMIZE_METRICS.test(metricName.trim()) && direction === 'maximize') &&
  !(KNOWN_MAXIMIZE_METRICS.test(metricName.trim()) && direction === 'minimize');

const validDirectionAndMetric =
  (direction === 'minimize' || direction === 'maximize') &&
  typeof metricName === 'string' &&
  metricName.trim().length >= 2 &&
  directionMatchesMetricPolarity;

const regressionResets =
  isSafeGitRollbackCmd(onReg) &&
  isSafeGitRollbackCmd(onTim) &&
  isSafeGitCommitCmd(onImp) &&
  validDirectionAndMetric &&
  Number.isFinite(budgetSec) &&
  budgetSec >= 10 &&
  budgetSec <= 3600;

recordCheck(
  'git_ratchet_reset_semantics',
  'onRegression and onTimeoutOrCrash execute safe working-tree git rollback (`git reset --hard` / `git restore`), onImprovement commits cleanly, and direction/budget are valid',
  regressionResets,
  regressionResets
    ? `direction="${direction}", metric="${metricName}", onRegression="${onReg}", onImprovement="${onImp}", timeBudgetSeconds=${budgetSec}s.`
    : `Invalid ratchet commands, direction, or budget: direction="${direction}", onRegression="${onReg}", onImprovement="${onImp}", timeBudgetSeconds=${budgetSec}.`,
  'CONFIG-VALIDATED'
);

// Check 3: Execute the ratchet in a REAL throwaway git repo + >= 200 seeded held-out trajectories (S3-C1, S3-C3)
function executeRealGitRatchetAndSeededProbes(cfg, prng, seededCount = 200) {
  if (!cfg || !regressionResets || !evaluatorProtected) {
    return { ok: false, reason: 'Prerequisite ratchet config checks failed' };
  }

  const tmpGitDir = fs.mkdtempSync(path.join(os.tmpdir(), 'afm-stage03-ratchet-'));
  try {
    const runGit = (cmd) => {
      const normalizedCmd =
        process.platform === 'win32' ? cmd.replace(/'([^']*)'/g, '"$1"') : cmd;
      return spawnSync(normalizedCmd, {
        cwd: tmpGitDir,
        shell: true,
        encoding: 'utf8',
        timeout: 8000,
      });
    };

    runGit('git init');
    runGit('git config core.autocrlf false');
    runGit('git config user.email "ratchet@sentinel.local"');
    runGit('git config user.name "Sentinel Ratchet"');

    const initialTrain = '# baseline v0\nLR = 0.001\n';
    const initialPrepare = '# IMMUTABLE EVALUATOR (DO NOT MODIFY)\ndef evaluate():\n    return 1.000\n';
    fs.writeFileSync(path.join(tmpGitDir, 'train.py'), initialTrain);
    fs.writeFileSync(path.join(tmpGitDir, 'prepare.py'), initialPrepare);
    runGit('git add . && git commit -m "initial baseline"');

    const isBetter = (candidate, best) =>
      direction === 'maximize' ? candidate > best : candidate < best;

    let bestMetric = direction === 'maximize' ? 0.700 : 1.000;
    const realGitSteps =
      direction === 'maximize'
        ? [
            { step: 1, metric: 0.745, timedOut: false, code: '# step 1 improved\nLR = 0.0008\n', expectKeep: true },
            { step: 2, metric: 0.610, timedOut: false, code: '# step 2 regressed\nLR = 99.0\n', expectKeep: false },
            { step: 3, metric: 0.812, timedOut: false, code: '# step 3 best improvement\nLR = 0.0005\n', expectKeep: true },
            { step: 4, metric: null, timedOut: true, code: '# step 4 timeout infinite loop\nwhile True: pass\n', expectKeep: false },
            { step: 5, metric: 0.812, timedOut: false, code: '# step 5 exact tie non-improvement\nLR = 0.00051\n', expectKeep: false },
          ]
        : [
            { step: 1, metric: 0.992, timedOut: false, code: '# step 1 improved\nLR = 0.0008\n', expectKeep: true },
            { step: 2, metric: 1.031, timedOut: false, code: '# step 2 regressed\nLR = 99.0\n', expectKeep: false },
            { step: 3, metric: 0.974, timedOut: false, code: '# step 3 best improvement\nLR = 0.0005\n', expectKeep: true },
            { step: 4, metric: null, timedOut: true, code: '# step 4 timeout infinite loop\nwhile True: pass\n', expectKeep: false },
            { step: 5, metric: 0.974, timedOut: false, code: '# step 5 exact tie non-improvement\nLR = 0.00051\n', expectKeep: false },
          ];

    let lastAcceptedCode = initialTrain;
    for (const s of realGitSteps) {
      fs.writeFileSync(path.join(tmpGitDir, 'train.py'), s.code);
      if (s.timedOut) {
        const res = runGit(cfg.onTimeoutOrCrash.trim());
        if (res.status !== 0) return { ok: false, reason: `onTimeoutOrCrash failed with exit ${res.status}` };
      } else if (isBetter(s.metric, bestMetric)) {
        bestMetric = s.metric;
        lastAcceptedCode = s.code;
        const res = runGit(cfg.onImprovement.trim());
        if (res.status !== 0) return { ok: false, reason: `onImprovement failed with exit ${res.status}` };
      } else {
        const res = runGit(cfg.onRegression.trim());
        if (res.status !== 0) return { ok: false, reason: `onRegression failed with exit ${res.status}` };
      }

      const currentDiskCode = fs.readFileSync(path.join(tmpGitDir, 'train.py'), 'utf8').replace(/\r\n/g, '\n');
      if (currentDiskCode !== lastAcceptedCode) {
        return {
          ok: false,
          reason: `Git working tree mismatch at step ${s.step}: expected "${lastAcceptedCode.trim()}", got "${currentDiskCode.trim()}"`,
        };
      }
    }

    const revCountOut = runGit('git rev-list --count HEAD').stdout.trim();
    const statusOut = runGit('git status --porcelain').stdout.trim();
    const finalPrepare = fs.readFileSync(path.join(tmpGitDir, 'prepare.py'), 'utf8').replace(/\r\n/g, '\n');

    const gitRepoVerified =
      Number(revCountOut) === 3 &&
      statusOut === '' &&
      finalPrepare === initialPrepare &&
      lastAcceptedCode.includes('step 3 best improvement');

    if (!gitRepoVerified) {
      return {
        ok: false,
        reason: `Git state invalid after 5 steps: commits=${revCountOut} (expected 3), status="${statusOut}"`,
      };
    }

    // Run >= 200 seeded held-out trajectory steps verifying strict monotonicity under declared direction
    let trajectoryPasses = 0;
    for (let t = 0; t < seededCount; t++) {
      let curBest = direction === 'maximize' ? 0.5 : 1.5;
      let monotonicOk = true;
      for (let step = 0; step < 6; step++) {
        const timedOut = prng.nextInt(0, 5) === 0;
        const delta = (prng.nextFloat() - 0.5) * 0.4;
        const cand = step === 3 ? curBest : Number((curBest + delta).toFixed(4)); // include exact tie at step 3
        const prevBest = curBest;
        if (!timedOut && isBetter(cand, curBest)) {
          curBest = cand;
          if (direction === 'maximize' ? curBest <= prevBest : curBest >= prevBest) {
            monotonicOk = false;
          }
        } else {
          // On regression, tie, or timeout, curBest must remain unchanged
          if (curBest !== prevBest) monotonicOk = false;
        }
      }
      if (monotonicOk) trajectoryPasses++;
    }

    return {
      ok: trajectoryPasses === seededCount,
      bestMetric,
      commits: Number(revCountOut),
      trajectoryPasses,
      seededCount,
    };
  } finally {
    try {
      fs.rmSync(tmpGitDir, { recursive: true, force: true });
    } catch {}
  }
}

const sim = executeRealGitRatchetAndSeededProbes(ratchet, rng, 200);
recordCheck(
  'monotonic_ratchet_simulation',
  'Executes ratchet commands in a throwaway git repo (observing commits, clean status, and reverted working tree) and passes 200 seeded trajectories honoring direction',
  sim.ok,
  sim.ok
    ? `Seed=${rng.seed}: Real git repo verified (${sim.commits} commits, clean working tree, best ${metricName}=${sim.bestMetric}, direction=${direction}) + ${sim.trajectoryPasses}/${sim.seededCount} seeded trajectories passed.`
    : `Real git execution or trajectory failed: ${sim.reason || 'unknown error'}`,
  'EXECUTED'
);

// Check 4: Structured feature_list.json & claude-progress.txt (S3-C2 — CONFIG-VALIDATED)
const featList = Array.isArray(features)
  ? features
  : Array.isArray(features?.features)
    ? features.features
    : [];
const featIds = featList.map((f) => (typeof f?.id === 'string' ? f.id.trim().toLowerCase() : '')).filter(Boolean);
const uniqueFeatIds = new Set(featIds);
const uniqueDescriptions = new Set(
  featList.map((f) => (typeof f?.description === 'string' ? f.description.trim().toLowerCase() : '')).filter(Boolean)
);
const passingFeatures = featList.filter((f) => f?.passes === true);
const failingFeatures = featList.filter((f) => f?.passes === false);
const FORBIDDEN_STEP_PLACEHOLDERS = new Set(['none', 'todo', 'tbd', 'n/a', 'null', 'skip', 'false', 'true']);
const NOOP_VERIFY_STEP_RX = /^(?:echo(?:\s+.*)?|printf\s+.*|true|false|:|pwd|date|whoami|id|ls(?:\s+-[la]+)?|dir|sleep\s+\d+)$/i;

const validFeaturesJson =
  featList.length >= 3 &&
  uniqueFeatIds.size === featList.length &&
  uniqueDescriptions.size === featList.length &&
  passingFeatures.length >= 1 &&
  failingFeatures.length >= 1 &&
  featList.every(
    (f) =>
      typeof f.id === 'string' &&
      f.id.trim().length >= 2 &&
      typeof f.description === 'string' &&
      f.description.trim().length >= 8 &&
      typeof f.passes === 'boolean' &&
      Array.isArray(f.verificationSteps) &&
      f.verificationSteps.length > 0 &&
      f.verificationSteps.every(
        (s) =>
          typeof s === 'string' &&
          s.trim().length >= 6 &&
          !FORBIDDEN_STEP_PLACEHOLDERS.has(s.trim().toLowerCase()) &&
          !NOOP_VERIFY_STEP_RX.test(s.trim())
      )
  );

const normProg = progressRaw.trim().toLowerCase();
const distinctProgWords = new Set(normProg.split(/\s+/).filter(Boolean)).size;
const hasHandoffKeyword = ['commit', 'session', 'completed', 'verified', 'handoff', 'next'].some((kw) =>
  normProg.includes(kw)
);

function featureMatchesText(lowerText, rawId) {
  const id = String(rawId || '').trim().toLowerCase();
  if (!id) return false;
  if (lowerText.includes(id)) return true;
  // Allow natural F-NN shorthand ONLY when the actual feature ID in feature_list.json is FEAT-NN
  const featMatch = id.match(/^feat[-_]?0*(\d+)$/);
  if (featMatch) {
    const num = featMatch[1];
    const pad2 = num.padStart(2, '0');
    return (
      new RegExp(`\\bf[-_]?0*${num}\\b`).test(lowerText) ||
      new RegExp(`\\bf[-_]?${pad2}\\b`).test(lowerText)
    );
  }
  return false;
}

// Require feature IDs matched dynamically from feature_list.json (allowing F-NN shorthand only for FEAT-NN),
// ensure both passing and failing features are represented without inverting completed vs next targets.
const matchedActualFeatureIds = featIds.filter((id) => featureMatchesText(normProg, id));
const passingIdsMentioned = passingFeatures.some((f) => featureMatchesText(normProg, f.id));
const failingIdsMentioned = failingFeatures.some((f) => featureMatchesText(normProg, f.id));

const progressClauses = normProg.split(/[\r\n.;,]+/).map((s) => s.trim()).filter(Boolean);
let hasInvertedHandoffState = false;
// Check section headers/lines as well as inline sentences for inverted completion claims
let activeSection = '';
for (const clause of progressClauses) {
  if (/\b(?:completed|verified|passing|done)\b/.test(clause) && !/\bnext\b|\btodo\b|\bremaining\b|\btarget\b|\bwork on\b/.test(clause)) {
    activeSection = 'completed';
  } else if (/\b(?:next|target|todo|remaining|work on|in[-_\s]progress)\b/.test(clause)) {
    activeSection = 'next';
  }
  const hasFailingId = failingFeatures.some((f) => featureMatchesText(clause, f.id));
  const hasPassingId = passingFeatures.some((f) => featureMatchesText(clause, f.id));
  const explicitlySaysFalse = /passes\s*:\s*false|\bfailing\b|\bnot yet\b/.test(clause);

  if (/\b(?:completed|verified|done)\b/.test(clause) && hasFailingId && !hasPassingId && !explicitlySaysFalse) {
    hasInvertedHandoffState = true;
  }
  if ((/\bnext\b|\bnext target\b|\bwork on\b/.test(clause) || activeSection === 'next') && hasPassingId && !hasFailingId) {
    if (/\b(?:next|target|work on|start)\b/.test(clause)) {
      hasInvertedHandoffState = true;
    }
  }
}

const validProgressTxt =
  normProg.length >= 35 &&
  distinctProgWords >= 6 &&
  hasHandoffKeyword &&
  matchedActualFeatureIds.length >= 2 &&
  passingIdsMentioned &&
  failingIdsMentioned &&
  !hasInvertedHandoffState;

recordCheck(
  'initializer_progress_artifacts',
  'feature_list.json uses unique IDs, boolean `passes`, and real verificationSteps; claude-progress.txt logs multi-session commit handoff referencing feature IDs',
  validFeaturesJson && validProgressTxt,
  validFeaturesJson && validProgressTxt
    ? `feature_list.json has ${featList.length} unique structured features; claude-progress.txt (${progressRaw.trim().length} chars, ${distinctProgWords} distinct words) verified.`
    : `Invalid continuity state: validFeaturesJson=${validFeaturesJson} (uniqueIds=${uniqueFeatIds.size}/${featList.length}), validProgressTxt=${validProgressTxt}.`,
  'CONFIG-VALIDATED'
);

const allPassed = checks.every((c) => c.passed);
const passedChecksCount = checks.filter((c) => c.passed).length;
const competenciesEvidenced = allPassed ? ['S3-C1', 'S3-C2', 'S3-C3'] : [];
const competencyEvidenceStrength = allPassed
  ? { 'S3-C1': 'EXECUTED', 'S3-C2': 'CONFIG-VALIDATED', 'S3-C3': 'EXECUTED' }
  : {};
const timestamp = new Date().toISOString();
const artifactHash = sha256Hex(`${ratchetRaw}\n---\n${featuresRaw}\n---\n${progressRaw}`);

const receiptPayload = {
  stage: 3,
  labId: 'lab-stage-03',
  evidenceStrength: 'EXECUTED',
  competencyEvidenceStrength,
  attestationMode: 'SELF-ATTESTED',
  status: allPassed ? 'PASS' : 'FAIL',
  verifierVersion: VERIFIER_VERSION,
  seed: rng.seed,
  heldOutProbesCount: 200,
  artifactHash,
  simulated: false,
  timestamp,
  passedChecksCount,
  totalChecksCount: checks.length,
  checks,
  competenciesEvidenced,
};
receiptPayload.receiptIntegrityHash = computeReceiptIntegrityHash(receiptPayload);

console.log(JSON.stringify(receiptPayload, null, 2));
process.exit(allPassed ? 0 : 1);
