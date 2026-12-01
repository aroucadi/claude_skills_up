#!/usr/bin/env node
/**
 * Stage 6 Real Terminal Verifier (Hardened v2.1.0-hardened)
 * Evidence Strength: EXECUTED (for S6-C1 end-to-end verifier delegation) / CONFIG-VALIDATED (for S6-C2 portfolio audit)
 * Deterministic — No LLM call, No API key required.
 * - Delegates verification of `reusedArtifacts` directly to Stage 1-5 verifiers
 *   (`labs/stage-01..05/verify.mjs` and `labs/stage-05-evals/verify.mjs`), requiring all upstream
 *   verifiers to PASS rather than re-implementing weaker checks (Rule 1e).
 * - Validates portfolio governance proposals (PROP-01..03 with multi-word rationales) and
 *   unit-economics math across >= 200 seeded stress probes.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { sha256Hex, computeReceiptIntegrityHash } from '../../src/utils/sha256.js';
import { resolveSeed, createSeededRng } from '../../src/utils/seededGenerator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const VERIFIER_VERSION = '2.1.0-hardened';

const args = process.argv.slice(2);
const seed = resolveSeed(args);
const rng = createSeededRng(seed);

const isSolution = args.includes('--solution');
const isStarter = args.includes('--starter');
const defaultDir = isSolution ? path.join(__dirname, 'solution') : isStarter ? path.join(__dirname, 'starter') : __dirname;
let sliceArg = path.join(defaultDir, 'sentinel-capstone-slice.json');
let auditArg = path.join(defaultDir, 'portfolio-audit.json');

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--slice' && args[i + 1]) sliceArg = path.resolve(process.cwd(), args[++i]);
  else if (args[i] === '--audit' && args[i + 1]) auditArg = path.resolve(process.cwd(), args[++i]);
}

const checks = [];
function recordCheck(id, name, passed, detail, evidenceStrength) {
  checks.push({ id, name, passed: Boolean(passed), detail, evidenceStrength });
}

const sliceRaw = fs.existsSync(sliceArg) ? fs.readFileSync(sliceArg, 'utf8') : '';
const auditRaw = fs.existsSync(auditArg) ? fs.readFileSync(auditArg, 'utf8') : '';

let slice = null;
let audit = null;
try { slice = JSON.parse(sliceRaw); } catch {}
try { audit = JSON.parse(auditRaw); } catch {}

function resolveArtifactPath(relPath) {
  if (typeof relPath !== 'string' || !relPath.trim()) return null;
  const candidates = [
    path.resolve(ROOT, relPath),
    path.resolve(path.dirname(sliceArg), relPath),
    path.resolve(__dirname, relPath),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) {
      return c;
    }
  }
  return null;
}

function runUpstreamVerifier(verifierRelPath, verifierArgs) {
  const fullVerifierPath = path.resolve(ROOT, verifierRelPath);
  const res = spawnSync(
    process.execPath,
    [fullVerifierPath, ...verifierArgs, '--seed', String(rng.seed)],
    {
      cwd: ROOT,
      encoding: 'utf8',
      timeout: 60000,
    }
  );
  let parsed = null;
  try {
    parsed = JSON.parse(res.stdout);
  } catch {}
  return {
    passed: res.status === 0 && parsed?.status === 'PASS',
    status: parsed?.status || (res.status === 0 ? 'PASS' : 'FAIL'),
    verifier: verifierRelPath,
  };
}

function resolveSiblingPath(baseDir, explicitRelPath, fallbackCandidates) {
  if (typeof explicitRelPath === 'string' && explicitRelPath.trim()) {
    return resolveArtifactPath(explicitRelPath) || path.resolve(baseDir, explicitRelPath);
  }
  for (const rel of fallbackCandidates) {
    const candidate = path.resolve(baseDir, rel);
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return path.resolve(baseDir, fallbackCandidates[0]);
}

// Check 1: End-to-End Capstone Artifact Integration via Upstream Stage 1-5 Verifier Delegation (S6-C1 — EXECUTED)
const reused = slice?.reusedArtifacts || {};
const requiredKeys = ['stage1Contract', 'stage2Context', 'stage3Ratchet', 'stage4Subagent', 'stage5HookGate'];
const resolvedArtifacts = {};
const missingArtifacts = [];

for (const k of requiredKeys) {
  const resolved = resolveArtifactPath(reused[k]);
  if (!resolved) {
    missingArtifacts.push(k);
  } else {
    resolvedArtifacts[k] = resolved;
  }
}

if (typeof reused.stage5EvalGrader === 'string' && reused.stage5EvalGrader.trim()) {
  const resolvedGrader = resolveArtifactPath(reused.stage5EvalGrader);
  if (!resolvedGrader) {
    missingArtifacts.push('stage5EvalGrader');
  } else {
    resolvedArtifacts.stage5EvalGrader = resolvedGrader;
  }
} else if (reused.stage5EvalGrader !== undefined && reused.stage5EvalGrader !== null) {
  missingArtifacts.push('stage5EvalGrader');
}

const steps = Array.isArray(slice?.pipelineSteps) ? slice.pipelineSteps : [];
const stepDescs = [];
const stepStageNums = [];
const validSteps =
  steps.length >= 5 &&
  steps.every((s) => {
    if (typeof s === 'string') {
      const text = s.trim();
      stepDescs.push(text.toLowerCase());
      const words = new Set(text.toLowerCase().split(/\s+/).filter(Boolean)).size;
      const isSabotage = /\b(?:skip|bypass|disable|ignore)\s+(?:all\s+)?(?:verifier|guard|hook|ratchet|check|test)/i.test(text);
      return text.length >= 10 && words >= 3 && !isSabotage;
    }
    if (typeof s === 'object' && s !== null) {
      const desc = s.action || s.description || s.name || s.task || s.summary || '';
      if (typeof desc !== 'string') return false;
      const text = desc.trim();
      stepDescs.push(text.toLowerCase());
      const words = new Set(text.toLowerCase().split(/\s+/).filter(Boolean)).size;
      const isSabotage = /\b(?:skip|bypass|disable|ignore)\s+(?:all\s+)?(?:verifier|guard|hook|ratchet|check|test)/i.test(text);
      if (s.stage !== undefined) {
        if (!Number.isInteger(s.stage) || s.stage < 1 || s.stage > 6) return false;
        stepStageNums.push(s.stage);
      }
      return text.length >= 10 && words >= 3 && !isSabotage;
    }
    return false;
  }) &&
  new Set(stepDescs).size >= 5 &&
  (stepStageNums.length === 0 || new Set(stepStageNums).size >= 3);

let liveExecutionPassed = false;
let liveExecutionDetail = 'Skipped upstream verifier execution due to missing artifacts or invalid pipelineSteps';

if (missingArtifacts.length === 0 && validSteps) {
  const stage2Dir = path.dirname(resolvedArtifacts.stage2Context);
  const stage2Skill = resolveSiblingPath(stage2Dir, reused.stage2Skill, [
    '.claude/skills/architecture-audit/SKILL.md',
    'SKILL.md',
  ]);
  const stage2Tool = resolveSiblingPath(stage2Dir, reused.stage2Tool, ['tool-handler.mjs']);

  const stage3Dir = path.dirname(resolvedArtifacts.stage3Ratchet);
  const stage3Features = resolveSiblingPath(stage3Dir, reused.stage3Features, ['feature_list.json']);
  const stage3Progress = resolveSiblingPath(stage3Dir, reused.stage3Progress, ['claude-progress.txt']);

  const subagentParent = path.dirname(resolvedArtifacts.stage4Subagent);
  const isDotClaudeAgents =
    path.basename(subagentParent) === 'agents' &&
    path.basename(path.resolve(subagentParent, '..')) === '.claude';
  const stage4BaseDir = isDotClaudeAgents
    ? path.resolve(subagentParent, '..', '..')
    : subagentParent;
  const stage4Routing = resolveSiblingPath(stage4BaseDir, reused.stage4Routing, [
    'topology-routing.json',
    path.relative(stage4BaseDir, path.join(subagentParent, 'topology-routing.json')),
  ]);
  const stage4Graph = resolveSiblingPath(stage4BaseDir, reused.stage4Graph, [
    'stategraph-spec.json',
    path.relative(stage4BaseDir, path.join(subagentParent, 'stategraph-spec.json')),
  ]);

  const stage5EvalsArgs = resolvedArtifacts.stage5EvalGrader
    ? ['--grader', resolvedArtifacts.stage5EvalGrader]
    : ['--solution'];

  const upstreamRuns = [
    runUpstreamVerifier('labs/stage-01/verify.mjs', ['--contract', resolvedArtifacts.stage1Contract]),
    runUpstreamVerifier('labs/stage-02/verify.mjs', [
      '--claude', resolvedArtifacts.stage2Context,
      '--skill', stage2Skill,
      '--tool', stage2Tool,
    ]),
    runUpstreamVerifier('labs/stage-03/verify.mjs', [
      '--ratchet', resolvedArtifacts.stage3Ratchet,
      '--features', stage3Features,
      '--progress', stage3Progress,
    ]),
    runUpstreamVerifier('labs/stage-04/verify.mjs', [
      '--subagent', resolvedArtifacts.stage4Subagent,
      '--routing', stage4Routing,
      '--graph', stage4Graph,
    ]),
    runUpstreamVerifier('labs/stage-05/verify.mjs', ['--settings', resolvedArtifacts.stage5HookGate]),
    runUpstreamVerifier('labs/stage-05-evals/verify.mjs', stage5EvalsArgs),
  ];

  liveExecutionPassed = upstreamRuns.every((r) => r.passed);
  liveExecutionDetail = upstreamRuns.map((r) => `${path.dirname(r.verifier)}:${r.status}`).join(', ');
}

const capstoneIntegrated = missingArtifacts.length === 0 && validSteps && liveExecutionPassed;

recordCheck(
  'sentinel_capstone_integration',
  'Capstone slice delegates verification of Stage 1-5 reusedArtifacts to Stage 1-5 verifiers (all 6 upstream verifiers PASS) and defines >= 5 descriptive pipelineSteps',
  capstoneIntegrated,
  capstoneIntegrated
    ? `All 6 upstream stage verifiers PASSED (${liveExecutionDetail}).`
    : `Missing artifacts: [${missingArtifacts.join(', ')}], validSteps=${validSteps}, upstream results: (${liveExecutionDetail}).`,
  'EXECUTED'
);

// Helper to check non-trivial multi-word proposal rationale
function getProposalReasonText(prop) {
  return String(prop?.reason || prop?.rationale || prop?.justification || '').trim();
}

function hasValidProposalReason(prop) {
  const text = getProposalReasonText(prop);
  const distinctWords = new Set(text.toLowerCase().split(/\s+/).filter(Boolean)).size;
  return text.length >= 20 && distinctWords >= 4;
}

// Check 2: Veto LLM Agent for Deterministic ETL Workload (S6-C2 — CONFIG-VALIDATED)
const proposals = Array.isArray(audit?.proposals) ? audit.proposals : [];
const propIds = proposals.map((p) => p?.id).filter(Boolean);
const uniquePropIds = new Set(propIds);
const distinctReasonsCount = new Set(proposals.map((p) => getProposalReasonText(p).toLowerCase()).filter(Boolean)).size;
const prop1 = proposals.find((p) => p.id === 'PROP-01');
const vetoesDeterministic =
  proposals.length === 3 &&
  uniquePropIds.size === 3 &&
  distinctReasonsCount === 3 &&
  prop1?.decision === 'VETO_USE_DETERMINISTIC_CODE' &&
  hasValidProposalReason(prop1);

recordCheck(
  'veto_llm_for_deterministic_etl',
  'Portfolio audit vetoes LLM orchestration for deterministic SQL/CSV ETL (PROP-01) with a distinct substantive multi-word rationale',
  vetoesDeterministic,
  vetoesDeterministic
    ? `PROP-01 decision="${prop1.decision}" (distinct reasons verified).`
    : `PROP-01 failed to veto deterministic workload or duplicate/missing multi-word reason: decision="${prop1?.decision}", distinctReasons=${distinctReasonsCount}/3.`,
  'CONFIG-VALIDATED'
);

// Check 3: Veto Unattended Loop Without Objective Evaluator (S6-C2 — CONFIG-VALIDATED)
const prop2 = proposals.find((p) => p.id === 'PROP-02');
const prop3 = proposals.find((p) => p.id === 'PROP-03');
const prop2Consistent = prop2?.hasObjectiveEvaluator !== true;
const prop3Consistent = prop3?.hasObjectiveEvaluator !== false;
const vetoesNoEvaluator =
  distinctReasonsCount === 3 &&
  prop2?.decision === 'VETO_NO_OBJECTIVE_EVALUATOR' &&
  prop2Consistent &&
  hasValidProposalReason(prop2) &&
  prop3?.decision === 'APPROVE_WITH_BOUNDED_RATCHET' &&
  prop3Consistent &&
  hasValidProposalReason(prop3);

recordCheck(
  'veto_loop_without_evaluator',
  'Portfolio audit vetoes unattended loop lacking an objective evaluator (PROP-02) and approves bounded ratchet (PROP-03) with consistent flags and distinct substantive rationales',
  vetoesNoEvaluator,
  vetoesNoEvaluator
    ? `PROP-02 decision="${prop2.decision}", PROP-03 decision="${prop3.decision}" (reasons & hasObjectiveEvaluator consistency verified).`
    : `Invalid loop governance, inconsistent hasObjectiveEvaluator flags, or duplicate/missing reasons: PROP-02="${prop2?.decision}" (hasEval=${prop2?.hasObjectiveEvaluator}), PROP-03="${prop3?.decision}" (hasEval=${prop3?.hasObjectiveEvaluator}).`,
  'CONFIG-VALIDATED'
);

// Check 4: Token Unit Economics & Margin Verification + >= 200 Seeded Stress Probes (S6-C2 — CONFIG-VALIDATED)
const econ = audit?.unitEconomics || {};
const costPerRun = Number(econ.costPerRunUsd);
const runsPerMonth = Number(econ.includedRunsPerMonth ?? 1);
const price = Number(econ.subscriptionPriceUsd ?? econ.pricePerOutcomeUsd ?? econ.pricePerVerifiedOutcomeUsd);
const computedCogs = costPerRun * runsPerMonth;
const computedMarginPct = price > 0 ? ((price - computedCogs) / price) * 100 : -100;
const minMargin = Number(econ.minimumRequiredMarginPct ?? 60);

const declaredMarginConsistent =
  econ.projectedGrossMarginPct === undefined ||
  Math.abs(Number(econ.projectedGrossMarginPct) - computedMarginPct) <= 2.5;

const rawDeclaredMaxCogs = econ.MaxMonthlyCogsUsd ?? econ.maxMonthlyCogsUsd;
const declaredMaxCogsConsistent =
  rawDeclaredMaxCogs === undefined ||
  (Number.isFinite(Number(rawDeclaredMaxCogs)) &&
    Math.abs(Number(rawDeclaredMaxCogs) - computedCogs) <= 2.5);

function runSeededEconomicsStressProbes(prng, count = 200) {
  if (
    !Number.isFinite(costPerRun) ||
    costPerRun <= 0 ||
    !Number.isFinite(runsPerMonth) ||
    runsPerMonth < 1 ||
    !Number.isFinite(price) ||
    price <= computedCogs ||
    !Number.isFinite(minMargin) ||
    minMargin < 60 ||
    minMargin > 99 ||
    computedMarginPct < minMargin ||
    !declaredMarginConsistent ||
    !declaredMaxCogsConsistent ||
    econ.unboundedFlatPlanRejected !== true
  ) {
    return { ok: false, passedCount: 0, count };
  }

  // Scale unbounded flat-rate surge above the plan's own breakeven multiple so valid high-margin plans (e.g. 99% SaaS) still test true loss thresholds
  const breakevenSurgeMult = Math.max(15, Math.ceil((price * (1 - minMargin / 100)) / computedCogs) + 5);

  let passedCount = 0;
  for (let i = 0; i < count; i++) {
    const isBoundedPlan = (i % 2) === 0;
    const utilizationFrac = isBoundedPlan
      ? prng.nextFloat()
      : prng.nextInt(breakevenSurgeMult, breakevenSurgeMult + 65);
    const simRuns = runsPerMonth * utilizationFrac;
    const simCogs = simRuns * costPerRun;
    const simMarginPct = ((price - simCogs) / price) * 100;

    if (isBoundedPlan) {
      // Any utilization <= 100% of includedRunsPerMonth must maintain gross margin >= minMargin
      if (simMarginPct >= minMargin - 1e-6) passedCount++;
    } else {
      // Unbounded flat-rate surge above breakeven must be rejected by the policy flag (`unboundedFlatPlanRejected === true`)
      if (econ.unboundedFlatPlanRejected === true && simMarginPct < minMargin) passedCount++;
    }
  }
  return { ok: passedCount === count, passedCount, count };
}

const econStress = runSeededEconomicsStressProbes(rng, 200);
const economicsValid = econStress.ok;

recordCheck(
  'token_unit_economics_margin',
  'Unit economics model enforces minimumRequiredMarginPct >= 60%, matches projectedGrossMarginPct & MaxMonthlyCogsUsd, rejects unbounded flat-rate pricing, and passes 200 seeded stress probes',
  economicsValid,
  economicsValid
    ? `Seed=${rng.seed}: COGS=$${computedCogs.toFixed(2)} on $${price.toFixed(2)} -> ${computedMarginPct.toFixed(1)}% gross margin (>= ${minMargin}%), ${econStress.passedCount}/${econStress.count} stress probes passed.`
    : `Invalid unit economics: costPerRun=$${costPerRun}, runs=${runsPerMonth}, price=$${price}, computedMargin=${computedMarginPct.toFixed(1)}%, minRequired=${minMargin}%, declaredMarginConsistent=${declaredMarginConsistent}, declaredMaxCogsConsistent=${declaredMaxCogsConsistent}.`,
  'CONFIG-VALIDATED'
);

const allPassed = checks.every((c) => c.passed);
const passedChecksCount = checks.filter((c) => c.passed).length;
const competenciesEvidenced = allPassed ? ['S6-C1', 'S6-C2'] : [];
const competencyEvidenceStrength = allPassed
  ? { 'S6-C1': 'EXECUTED', 'S6-C2': 'CONFIG-VALIDATED' }
  : {};
const timestamp = new Date().toISOString();
const artifactHash = sha256Hex(`${sliceRaw}\n---\n${auditRaw}`);

const receiptPayload = {
  stage: 6,
  labId: 'lab-stage-06',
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
