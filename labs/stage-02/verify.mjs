#!/usr/bin/env node
/**
 * STAGE 02 DETERMINISTIC LAB VERIFIER (verify.mjs)
 * - Uses spec-compliant YAML 1.2 frontmatter parsing (parseYamlFrontmatter via `yaml` package)
 * - Executes tool-handler.mjs (supporting both sync and async getServiceErrors) against >= 200
 *   seeded, shuffled valid and invalid inputs where pass and fail inputs share the exact same
 *   envelope ({ service_name, window, raw_stacktrace }) and differ ONLY in service_name.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { sha256Hex, computeReceiptIntegrityHash } from '../../src/utils/sha256.js';
import { parseYamlFrontmatter } from '../../src/utils/configParsers.js';
import { resolveSeed, createSeededRng } from '../../src/utils/seededGenerator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VERIFIER_VERSION = '2.1.0-hardened';

const args = process.argv.slice(2);
const seed = resolveSeed(args);
const rng = createSeededRng(seed);

const isSolution = args.includes('--solution');
const isStarter = args.includes('--starter');
const defaultDir = isSolution ? path.join(__dirname, 'solution') : isStarter ? path.join(__dirname, 'starter') : __dirname;
const getArg = (flag, fallback) => {
  const i = args.indexOf(flag);
  return i !== -1 && args[i + 1] ? path.resolve(process.cwd(), args[i + 1]) : fallback;
};

const claudeMdPath = getArg('--claude-md', getArg('--claude', path.join(defaultDir, 'CLAUDE.md')));
const skillMdPath = getArg('--skill-md', getArg('--skill', path.join(defaultDir, '.claude', 'skills', 'architecture-audit', 'SKILL.md')));
const toolPath = getArg('--tool', path.join(defaultDir, 'tool-handler.mjs'));

const checks = [];
function recordCheck(id, description, passed, detail, evidenceStrength) {
  checks.push({ id, description, passed: Boolean(passed), detail, evidenceStrength });
}

// 1. Check CLAUDE.md (<200 lines + bounded char count + non-negated verification command + invariants)
let claudeRaw = '';
try {
  claudeRaw = fs.readFileSync(claudeMdPath, 'utf8');
  const lines = claudeRaw.split(/\r?\n/);
  const nonEmptyLines = lines.filter((l) => l.trim().length > 0);
  const maxLineLen = lines.reduce((m, l) => Math.max(m, l.length), 0);
  const norm = claudeRaw.toLowerCase();

  // Match genuine CLI build/test commands (prevent matching ordinary English like "make sure" or "postscript")
  const positiveCmdRx =
    /(?:^|[`"'(\s;|>])(?:npm\s+(?:run|test|exec|ci)|pnpm\s+(?:run|test|exec)|yarn\s+(?:run|test)|bun\s+(?:run|test)|pytest(?:\s|$|`|"|')|cargo\s+(?:test|check|clippy|build)|ruff\s+(?:check|format)|npx\s+tsc|\btsc\b(?:\s+--noemit|\s+-p|\s|$|`)|go\s+test|vitest|jest|verify\.mjs|\bmake\s+(?:test|check|build|lint|all|verify)\b|gradle(?:\w)?\s+(?:test|check|build)|mvn\s+(?:test|verify|package)|dotnet\s+(?:test|build)|deno\s+(?:test|check|lint)|bazel\s+test|mix\s+test|uv\s+run|poetry\s+run|ctest|rspec|phpunit)/i;

  // Require at least one line with a build/test command that is NOT negated ("do not run npm test", "must never be executed")
  const hasPositiveCommandLine = nonEmptyLines.some((line) => {
    if (!positiveCmdRx.test(line)) return false;
    const isNegatedCmd =
      /\b(?:do\s+not|don't|never|avoid|forbid|skip)\b(?:\s+\w+){0,3}\s+\b(?:run|running|execute|executing|use|using|call|calling|invoke|invoking)\b/i.test(line) ||
      /\bmust\s+never\b|\bnever\s+be\s+(?:run|executed|called|invoked)\b|\bno\s+(?:running|executing)\s+of\b/i.test(line);
    return !isNegatedCmd;
  });

  const invKeywords = ['invariant', 'never', 'do not', "don't", 'must', 'preserve', 'forbid', 'rule', 'immutable'];
  const hasInvariants = invKeywords.some((kw) => norm.includes(kw));
  const underBudget =
    lines.length >= 5 &&
    lines.length < 200 &&
    nonEmptyLines.length >= 4 &&
    claudeRaw.trim().length >= 70 &&
    claudeRaw.length <= 12000 &&
    maxLineLen <= 600;

  recordCheck(
    'check-01-claudemd-under-200-lines',
    'CLAUDE.md meets official target (<200 lines, bounded char count) and includes positive verification commands and invariants (S2-C1)',
    underBudget && hasPositiveCommandLine && hasInvariants,
    `Lines: ${lines.length} (<200), chars: ${claudeRaw.length}, maxLineLen: ${maxLineLen}, hasPositiveCommand: ${hasPositiveCommandLine}, hasInvariants: ${hasInvariants}`,
    'CONFIG-VALIDATED'
  );
} catch (err) {
  recordCheck('check-01-claudemd-under-200-lines', 'CLAUDE.md exists and is <200 lines', false, err.message, 'CONFIG-VALIDATED');
}

// 2. Check SKILL.md YAML frontmatter using real YAML 1.2 parser + non-empty procedural body + invocable config
let skillRaw = '';
try {
  skillRaw = fs.readFileSync(skillMdPath, 'utf8');
  const parsed = parseYamlFrontmatter(skillRaw);
  const nameVal = typeof parsed.data.name === 'string' ? parsed.data.name.trim() : '';
  const descVal = typeof parsed.data.description === 'string' ? parsed.data.description.trim() : '';
  const bodyText = typeof parsed.body === 'string' ? parsed.body.trim() : '';
  const distinctBodyWords = new Set(bodyText.toLowerCase().split(/\s+/).filter(Boolean)).size;
  const hasBody = bodyText.length >= 30 && distinctBodyWords >= 6;
  const deadSkillDisabled =
    parsed.data['disable-model-invocation'] === true &&
    parsed.data['user-invocable'] === false;

  recordCheck(
    'check-02-skill-yaml-frontmatter',
    'SKILL.md has valid YAML 1.2 frontmatter (unique keys, name + trigger description), is invocable, and has a procedural body (S2-C2)',
    Boolean(parsed.ok && !deadSkillDisabled && nameVal.length >= 2 && descVal.length >= 15 && hasBody),
    parsed.ok
      ? `name:"${nameVal}", descLength:${descVal.length}, bodyLength:${bodyText.length}, distinctWords:${distinctBodyWords}, deadSkill:${deadSkillDisabled}`
      : `YAML frontmatter error: ${parsed.error || 'Invalid frontmatter'}`,
    'CONFIG-VALIDATED'
  );
} catch (err) {
  recordCheck('check-02-skill-yaml-frontmatter', 'SKILL.md exists with YAML frontmatter', false, err.message, 'CONFIG-VALIDATED');
}

// 3. Execute tool-handler.mjs (awaiting async functions) against >= 210 seeded, shuffled valid and invalid inputs
// where pass and fail inputs share the exact same schema ({ service_name, window, raw_stacktrace }) and differ ONLY in service_name.
let toolRaw = '';
const TOTAL_SEEDED_CALLS = 210;
try {
  toolRaw = fs.readFileSync(toolPath, 'utf8');
  const mod = await import(`${pathToFileURL(toolPath).href}?t=${Date.now()}`);
  const fn = mod.getServiceErrors;
  if (typeof fn !== 'function') {
    throw new Error('Exported getServiceErrors function not found');
  }

  const validServices = ['auth-api', 'payment-worker', 'webhook-dispatcher'];
  const invalidCandidates = [
    'invalid-service-name',
    'AUTH-API',
    'Payment-Worker',
    'WEBHOOK-DISPATCHER',
    'auth-api ',
    ' auth-api',
    'auth_api',
    'payment_worker',
    'webhook_dispatcher',
    'toString',
    'constructor',
    'valueOf',
    'hasOwnProperty',
    '__proto__',
    '',
    'billing-service',
    'user-service',
    'auth-api; DROP TABLE users;',
    '../auth-api',
    'auth-api/v2',
  ];

  const stackSentinel = 'at Object.<anonymous> (node_modules/express/lib/router/index.js:284:12)';
  const rawStackPayload = `${stackSentinel}\n`.repeat(55);
  const windows = ['5m', '15m', '30m', '1h', '6h', '24h'];

  const rawProbes = [];
  for (let i = 0; i < TOTAL_SEEDED_CALLS; i++) {
    const isValid = i < 105;
    const win = rng.pick(windows);
    const svc = isValid
      ? validServices[i % validServices.length]
      : i - 105 < invalidCandidates.length
        ? invalidCandidates[i - 105]
        : `unknown-svc-${rng.randomHex(6)}`;

    // Pass and fail test inputs differ ONLY in service_name
    rawProbes.push({
      expectValid: isValid,
      service_name: svc,
      window: win,
      input: {
        service_name: svc,
        window: win,
        raw_stacktrace: rawStackPayload,
      },
    });
  }

  const shuffledProbes = rng.shuffle(rawProbes);

  let validPassCount = 0;
  let invalidPassCount = 0;
  const topIssuesByService = new Map();

  for (const probe of shuffledProbes) {
    const out = await fn(probe.input);
    const serialized = JSON.stringify(out || {});
    const leaksRawTraceback =
      /traceback\s*\(most\s+recent\s+call\s+last\)/i.test(serialized) ||
      /\bfile\s+"[^"]+",\s+line\s+\d+/i.test(serialized) ||
      /(?:\bat\s+[A-Za-z0-9_$.<>]+\s+\([^)]+:\d+:\d+\).*){2,}/i.test(serialized) ||
      String(out?.top_issue || '').length > 400;
    const leaksStack =
      serialized.includes('raw_stacktrace') ||
      serialized.includes(stackSentinel) ||
      serialized.includes('node_modules/express/lib/router') ||
      leaksRawTraceback;

    if (probe.expectValid) {
      const okFieldValid = out?.ok === undefined ? true : out.ok === true;
      const serviceEchoOk = out?.service_name === undefined ? true : out.service_name === probe.service_name;
      const windowEchoOk = out?.window === undefined ? true : out.window === probe.window;
      const hasTopIssue = typeof out?.top_issue === 'string' && out.top_issue.trim().length >= 5;
      const withinBudget = serialized.length > 10 && serialized.length <= 1200 && !leaksStack;
      if (okFieldValid && serviceEchoOk && windowEchoOk && hasTopIssue && withinBudget) {
        validPassCount++;
        topIssuesByService.set(probe.service_name, out.top_issue.trim());
      }
    } else {
      const okFieldInvalid = out?.ok === undefined ? true : out.ok === false;
      const noTopIssue = !out?.top_issue;
      const hasActionableHint =
        typeof out?.actionable_hint === 'string' &&
        out.actionable_hint.includes('auth-api') &&
        out.actionable_hint.includes('payment-worker') &&
        out.actionable_hint.includes('webhook-dispatcher');
      if (okFieldInvalid && noTopIssue && hasActionableHint && !leaksStack && serialized.length <= 1200) {
        invalidPassCount++;
      }
    }
  }

  // Also verify zero-arg fn() and empty fn({}) both do not crash and return actionable_hint listing valid enums
  const emptyObjOut = await fn({});
  let noArgOut = null;
  try {
    noArgOut = await fn();
  } catch {
    noArgOut = null;
  }
  const emptyCallSafe =
    Boolean(emptyObjOut) &&
    !emptyObjOut.top_issue &&
    typeof emptyObjOut.actionable_hint === 'string' &&
    emptyObjOut.actionable_hint.includes('auth-api') &&
    Boolean(noArgOut) &&
    !noArgOut.top_issue &&
    typeof noArgOut.actionable_hint === 'string' &&
    noArgOut.actionable_hint.includes('auth-api');

  const distinctTopIssues = new Set(topIssuesByService.values()).size;
  const allThreeServicesCovered =
    topIssuesByService.has('auth-api') &&
    topIssuesByService.has('payment-worker') &&
    topIssuesByService.has('webhook-dispatcher') &&
    distinctTopIssues === 3;

  recordCheck(
    'check-03-tool-payload-trimmed',
    'Tool handler returns high-signal service-specific summary <= 1,200 chars across 105 shuffled valid calls (all 3 services) and strips stacktraces (S2-C3)',
    validPassCount === 105 && allThreeServicesCovered,
    `Seed=${rng.seed}: validPassed=${validPassCount}/105, servicesCovered=${topIssuesByService.size}/3, distinctTopIssues=${distinctTopIssues}`,
    'EXECUTED'
  );

  recordCheck(
    'check-04-poka-yoke-error-hint',
    'Tool handler rejects 105 shuffled invalid service names (with identical window/stacktrace envelope) and returns self-correcting actionable_hint (S2-C3)',
    invalidPassCount === 105 && emptyCallSafe,
    `Seed=${rng.seed}: invalidRejected=${invalidPassCount}/105, emptyCallSafe=${emptyCallSafe}`,
    'EXECUTED'
  );
} catch (err) {
  recordCheck('check-03-tool-payload-trimmed', 'Tool handler caps payload size', false, err.message, 'EXECUTED');
  recordCheck('check-04-poka-yoke-error-hint', 'Tool handler returns actionable_hint on error', false, err.message, 'EXECUTED');
}

const allPassed = checks.every((c) => c.passed);
const combinedArtifact = [claudeRaw, skillRaw, toolRaw].join('\n---\n').replace(/\r\n/g, '\n');
const artifactHash = sha256Hex(combinedArtifact);
const competenciesEvidenced = allPassed ? ['S2-C1', 'S2-C2', 'S2-C3'] : [];
const competencyEvidenceStrength = allPassed
  ? { 'S2-C1': 'CONFIG-VALIDATED', 'S2-C2': 'CONFIG-VALIDATED', 'S2-C3': 'EXECUTED' }
  : {};

const receiptBase = {
  stage: 2,
  labId: 'lab-stage-02',
  evidenceStrength: 'EXECUTED',
  competencyEvidenceStrength,
  attestationMode: 'SELF-ATTESTED',
  status: allPassed ? 'PASS' : 'FAIL',
  verifierVersion: VERIFIER_VERSION,
  seed: rng.seed,
  heldOutProbesCount: TOTAL_SEEDED_CALLS,
  artifactHash,
  simulated: false,
  timestamp: new Date().toISOString(),
  competenciesEvidenced,
  checks,
};

const receipt = {
  ...receiptBase,
  receiptIntegrityHash: computeReceiptIntegrityHash(receiptBase),
};

console.log(JSON.stringify(receipt, null, 2));
process.exit(allPassed ? 0 : 1);
