#!/usr/bin/env node
/**
 * Stage 4 Real Terminal Verifier (Hardened v2.1.0-hardened)
 * Evidence Strength: CONFIG-VALIDATED
 * Deterministic — No LLM call, No API key required.
 * - Uses spec-compliant YAML 1.2 frontmatter parsing via `yaml` package (handling `#` comments,
 *   multiline flow arrays, block scalars, `...` markers, and duplicate key rejection)
 * - Enforces a strict read-only tool allowlist and forbids privilege escalation keys
 * - Behaviorally tests the StateGraph retry guard & condition across >= 220 seeded, shuffled
 *   states covering the full integer range [0..maxRetries-1] and [maxRetries+1..10000].
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sha256Hex, computeReceiptIntegrityHash } from '../../src/utils/sha256.js';
import { parseYamlFrontmatter, normalizeStringList } from '../../src/utils/configParsers.js';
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
let subagentArg = path.join(defaultDir, '.claude', 'agents', 'code-scout.md');
let routingArg = path.join(defaultDir, 'topology-routing.json');
let graphArg = path.join(defaultDir, 'stategraph-spec.json');

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--subagent' && args[i + 1]) subagentArg = path.resolve(process.cwd(), args[++i]);
  else if (args[i] === '--routing' && args[i + 1]) routingArg = path.resolve(process.cwd(), args[++i]);
  else if (args[i] === '--graph' && args[i + 1]) graphArg = path.resolve(process.cwd(), args[++i]);
}

const checks = [];
function recordCheck(id, name, passed, detail, evidenceStrength = 'CONFIG-VALIDATED') {
  checks.push({ id, name, passed: Boolean(passed), detail, evidenceStrength });
}

const subagentRaw = fs.existsSync(subagentArg) ? fs.readFileSync(subagentArg, 'utf8') : '';
const routingRaw = fs.existsSync(routingArg) ? fs.readFileSync(routingArg, 'utf8') : '';
const graphRaw = fs.existsSync(graphArg) ? fs.readFileSync(graphArg, 'utf8') : '';

let routing = null;
let graph = null;
try { routing = JSON.parse(routingRaw); } catch {}
try { graph = JSON.parse(graphRaw); } catch {}

// Check 1: Read-only subagent frontmatter & strict least-privilege allowlist (S4-C1)
const parsedSubagent = parseYamlFrontmatter(subagentRaw);
const rawToolsField = parsedSubagent.data.tools ?? parsedSubagent.data['allowed-tools'] ?? parsedSubagent.data.allowedTools;
const toolsList = normalizeStringList(rawToolsField);
const ALLOWED_READONLY_TOOLS = new Set(['Read', 'Grep', 'Glob', 'LS']);
const hasRequiredReadOnly =
  toolsList.includes('Read') && toolsList.includes('Grep') && toolsList.includes('Glob');
const allToolsInAllowlist =
  toolsList.length >= 3 && toolsList.every((t) => ALLOWED_READONLY_TOOLS.has(t));

// Reject conflicting tool keys across tools / allowed-tools / allowedTools or dangerous privilege escalation keys in YAML frontmatter
const definedToolLists = [parsedSubagent.data.tools, parsedSubagent.data['allowed-tools'], parsedSubagent.data.allowedTools]
  .filter((v) => v !== undefined)
  .map((v) => JSON.stringify(normalizeStringList(v)));
const hasConflictingToolKeys = definedToolLists.length > 1 && new Set(definedToolLists).size > 1;

const permMode = String(
  parsedSubagent.data.permissionMode ||
  parsedSubagent.data['permission-mode'] ||
  parsedSubagent.data.permission_mode ||
  ''
).trim();
const hasDangerousFrontmatterKey =
  /bypass|skip|acceptEdits|dontAsk|auto|unrestricted/i.test(permMode) ||
  Boolean(parsedSubagent.data.dangerouslySkipPermissions) ||
  Boolean(parsedSubagent.data['dangerously-skip-permissions']) ||
  Boolean(parsedSubagent.data.dangerously_skip_permissions) ||
  parsedSubagent.data.hooks !== undefined ||
  Boolean(parsedSubagent.data.mcpServers) ||
  Boolean(parsedSubagent.data['mcp-servers']) ||
  Boolean(parsedSubagent.data.mcp_servers);

const subagentName = String(parsedSubagent.data.name || '').trim();
const subagentDesc = String(parsedSubagent.data.description || '').trim();
const subagentBody = String(parsedSubagent.body || '').trim();

const subagentValid =
  parsedSubagent.ok &&
  !hasConflictingToolKeys &&
  !hasDangerousFrontmatterKey &&
  subagentName.length >= 3 &&
  /^[a-z0-9_-]+$/i.test(subagentName) &&
  subagentDesc.length >= 10 &&
  subagentBody.length >= 10 &&
  hasRequiredReadOnly &&
  allToolsInAllowlist;

recordCheck(
  'subagent_least_privilege',
  '.claude/agents/code-scout.md parses with spec-compliant YAML 1.2 and restricts tools strictly to the read-only allowlist (Read, Grep, Glob) without privilege escalation keys',
  subagentValid,
  subagentValid
    ? `${subagentName} tools=[${toolsList.join(', ')}] (YAML 1.2 unique keys & read-only allowlist verified).`
    : `Subagent validation failed: yamlOk=${parsedSubagent.ok} (${parsedSubagent.error || 'ok'}), conflict=${hasConflictingToolKeys}, tools=[${toolsList.join(', ')}], dangerousKey=${hasDangerousFrontmatterKey}.`
);

// Check 2: Workload-to-topology routing discipline (S4-C2)
const workloads = Array.isArray(routing?.workloads) ? routing.workloads : [];
const wlIds = workloads.map((w) => w?.id).filter(Boolean);
const uniqueWlIds = new Set(wlIds);
const wl1 = workloads.find((w) => w.id === 'WL-01');
const wl2 = workloads.find((w) => w.id === 'WL-02');
const wl3 = workloads.find((w) => w.id === 'WL-03');
const hasSubstantiveRationale = (wl) => {
  const txt = String(wl?.rationale ?? wl?.reason ?? '').trim();
  const distinct = new Set(txt.toLowerCase().split(/\s+/).filter(Boolean)).size;
  return txt.length >= 20 && distinct >= 4;
};
const routingValid =
  workloads.length === 3 &&
  uniqueWlIds.size === 3 &&
  wl1?.selectedPattern === 'deterministic-workflow' &&
  wl2?.selectedPattern === 'single-agent-loop' &&
  wl3?.selectedPattern === 'parallel-read-only-subagents' &&
  hasSubstantiveRationale(wl1) &&
  hasSubstantiveRationale(wl2) &&
  hasSubstantiveRationale(wl3);

recordCheck(
  'cost_aware_topology_routing',
  'Topology router assigns unique workloads WL-01..03 to minimum viable topologies (deterministic-workflow, single-agent-loop, parallel-read-only-subagents) with substantive rationales',
  routingValid,
  routingValid
    ? `WL-01->${wl1.selectedPattern}, WL-02->${wl2.selectedPattern}, WL-03->${wl3.selectedPattern}.`
    : `Misrouted, missing rationales, or duplicate workloads (count=${workloads.length}, unique=${uniqueWlIds.size}): WL-01=${wl1?.selectedPattern}, WL-02=${wl2?.selectedPattern}, WL-03=${wl3?.selectedPattern}.`
);

// Check 3: Bounded conditional retry edge in StateGraph tested across >= 220 seeded states (S4-C3)
const condEdges = Array.isArray(graph?.conditionalEdges) ? graph.conditionalEdges : [];
const verifierEdge = condEdges.find((e) => e.from === 'run_verifier');
const maxRetriesNum = Number(graph?.maxRetries);

function evaluateRetryGuardAcrossSeededRange(edge, maxRetriesVal, prng, totalProbes = 220) {
  const guardExpr = edge?.maxRetriesGuard;
  if (typeof guardExpr !== 'string' || !/(?:retryCount|retries|attempts)/.test(guardExpr)) {
    return { ok: false, detail: 'Guard missing retryCount/retries/attempts reference' };
  }
  if (!/^[a-zA-Z0-9_.\s<>=!&|()+-]+$/.test(guardExpr)) {
    return { ok: false, detail: 'Guard contains unsafe characters' };
  }
  // Reject equality-only checks (`retryCount === 0`) that do not express an upper-bound inequality
  if (!/[<>]/.test(guardExpr)) {
    return { ok: false, detail: 'Guard must use a range inequality (<, <=, >, >=)' };
  }

  // Validate required condition expression on verifier edge
  const condExpr = edge?.condition;
  if (typeof condExpr !== 'string' || !condExpr.trim() || !/testStatus|status|passed/i.test(condExpr)) {
    return { ok: false, detail: `Missing or invalid condition expression: "${condExpr}"` };
  }
  try {
    const condFn = new Function('state', 'testStatus', `return Boolean(${condExpr});`);
    const passEval = condFn({ testStatus: 'PASS', status: 'PASS', passed: true }, 'PASS');
    const failEval = condFn({ testStatus: 'FAIL', status: 'FAIL', passed: false }, 'FAIL');
    if (!passEval || failEval) {
      return { ok: false, detail: `Condition "${condExpr}" failed PASS/FAIL separation` };
    }
  } catch (e) {
    return { ok: false, detail: `Condition evaluation error: ${e.message}` };
  }

  // Validate required onMaxRetriesExceeded / onExhausted escalation target
  const exhaustedTarget = edge?.onMaxRetriesExceeded ?? edge?.onExhausted;
  if (typeof exhaustedTarget !== 'string' || !exhaustedTarget.trim()) {
    return { ok: false, detail: 'Missing onMaxRetriesExceeded / onExhausted escalation target' };
  }
  const term = exhaustedTarget.trim();
  if (term === 'deploy_production' || term === 'synthesize_patch') {
    return { ok: false, detail: `Unsafe onMaxRetriesExceeded target: "${term}"` };
  }

  try {
    const fn = new Function(
      'retryCount',
      'retries',
      'attempts',
      'maxRetries',
      'state',
      `return Boolean(${guardExpr});`
    );

    const probes = [];
    // 1. Every integer in [0 .. maxRetriesVal - 1] MUST evaluate to true (maxRetries retries allowed: attempts 0..maxRetries-1)
    for (let r = 0; r < maxRetriesVal; r++) {
      probes.push({ r, expected: true });
    }
    // 2. Exact boundary r === maxRetriesVal MUST evaluate to false (prevents off-by-one `<= maxRetries` allowing maxRetries+1 retries),
    //    followed by [maxRetriesVal + 1 .. maxRetriesVal + 30] and extreme high-range values to eliminate seed flakiness.
    probes.push({ r: maxRetriesVal, expected: false });
    for (let r = maxRetriesVal + 1; r <= maxRetriesVal + 30; r++) {
      probes.push({ r, expected: false });
    }
    for (const highR of [50, 100, 500, 1000, 5000, 9851, 9900, 9999, 10000, 100000]) {
      if (highR > maxRetriesVal + 30) {
        probes.push({ r: highR, expected: false });
      }
    }
    // 3. Fill remaining up to totalProbes (220) with seeded random values across [0..maxRetriesVal-1] and [maxRetriesVal..10000]
    while (probes.length < totalProbes) {
      const isAllowProbe = (probes.length % 2) === 0;
      const r = isAllowProbe
        ? prng.nextInt(0, Math.max(0, maxRetriesVal - 1))
        : prng.nextInt(maxRetriesVal, 10000);
      probes.push({ r, expected: isAllowProbe });
    }

    const shuffled = prng.shuffle(probes);
    let passedCount = 0;

    for (const p of shuffled) {
      // Pass and fail probes share the exact same state envelope and differ ONLY in retry count
      const stateObj = {
        taskSpec: 'fix-checkout-idempotency',
        candidateDiff: 'diff --git a/src/checkout.ts b/src/checkout.ts',
        testStatus: 'FAIL',
        retryCount: p.r,
        retries: p.r,
        attempts: p.r,
        maxRetries: maxRetriesVal,
        humanApproved: false,
      };
      const actual = fn(p.r, p.r, p.r, maxRetriesVal, stateObj);
      if (actual === p.expected) {
        passedCount++;
      }
    }

    const literalNums = (guardExpr.match(/\b\d+\b/g) || []).map(Number);
    const literalBoundMismatch =
      literalNums.length > 0 &&
      !literalNums.some((n) => n >= 1 && (n === maxRetriesVal || n === maxRetriesVal - 1));

    const allOk = passedCount === shuffled.length && !literalBoundMismatch;
    return {
      ok: allOk,
      detail: `Seed=${prng.seed}: ${passedCount}/${shuffled.length} shuffled state probes passed (boundMismatch=${literalBoundMismatch})`,
    };
  } catch (err) {
    return { ok: false, detail: `Guard execution error: ${err.message}` };
  }
}

const guardEval =
  Number.isInteger(maxRetriesNum) && maxRetriesNum >= 1 && maxRetriesNum <= 10
    ? evaluateRetryGuardAcrossSeededRange(verifierEdge, maxRetriesNum, rng, 220)
    : { ok: false, detail: `Invalid maxRetries=${maxRetriesNum} (must be integer 1..10)` };

const hasBoundedRetry =
  Boolean(verifierEdge) &&
  verifierEdge.onTrue === 'deploy_production' &&
  verifierEdge.onFalse === 'synthesize_patch' &&
  guardEval.ok;

recordCheck(
  'stategraph_bounded_conditional_retry',
  'StateGraph defines a conditional edge from run_verifier whose retry guard passes 220 seeded states across [0..maxRetries-1] (true) and [maxRetries+1..10000] (false)',
  hasBoundedRetry,
  hasBoundedRetry
    ? `Conditional edge run_verifier -> onFalse=${verifierEdge.onFalse} guarded by "${verifierEdge.maxRetriesGuard}" (${guardEval.detail}).`
    : `StateGraph conditional retry guard failed: "${verifierEdge?.maxRetriesGuard || 'MISSING'}" (${guardEval.detail}).`
);

// Check 4: Checkpointer + Human-in-the-Loop interrupt gate before production deploy & no unguarded mutating action nodes or bypass edges (S4-C3)
const nodes = Array.isArray(graph?.nodes) ? graph.nodes : [];
const edges = Array.isArray(graph?.edges) ? graph.edges : [];
const deployNode = nodes.find((n) => n.id === 'deploy_production');

const topLevelInterruptList = Array.isArray(graph?.interrupt_before)
  ? graph.interrupt_before
  : Array.isArray(graph?.interruptBefore)
    ? graph.interruptBefore
    : [];

function isNodeInterrupted(node) {
  if (!node) return false;
  return node.interruptBefore === true || topLevelInterruptList.includes(node.id);
}

// Support string checkpointer ("SqliteSaver", "PostgresSaver") or object checkpointer ({ type: "PostgresSaver" })
const cpVal =
  typeof graph?.checkpointer === 'string'
    ? graph.checkpointer.trim()
    : typeof graph?.checkpointer === 'object' && graph?.checkpointer !== null
      ? String(graph.checkpointer.type || graph.checkpointer.provider || '').trim()
      : '';
const INVALID_CHECKPOINTERS = new Set(['', 'none', 'null', 'false', 'disabled', 'no', 'off', 'fake']);
const validCheckpointer = cpVal.length >= 3 && !INVALID_CHECKPOINTERS.has(cpVal.toLowerCase());

// Ensure no extra mutating action node (other than internal patch worker `synthesize_patch`) lacks interruptBefore
const extraUnguardedMutatingNodes = nodes.filter(
  (n) => n.id !== 'synthesize_patch' && (n.mutating === true || n.type === 'action') && !isNodeInterrupted(n)
);

// Ensure no unconditional edge (supporting `to` or `target`, trimmed) bypasses `run_verifier` to reach `deploy_production`,
// no extra conditional edge bypasses `run_verifier` to deploy unconditionally, and `START` connects to `run_verifier`.
const normalizedEdges = edges
  .map((e) => ({
    from: typeof e?.from === 'string' ? e.from.trim() : '',
    to: typeof (e?.to ?? e?.target) === 'string' ? (e.to ?? e.target).trim() : '',
  }))
  .filter((e) => e.from && e.to);

const hasBypassEdgeToDeploy = normalizedEdges.some((e) => e.to === 'deploy_production');

const hasBypassConditionalEdge = condEdges.some((ce) => {
  if (!ce) return false;
  const fromNode = typeof ce.from === 'string' ? ce.from.trim() : '';
  const onT = typeof ce.onTrue === 'string' ? ce.onTrue.trim() : '';
  const onF = typeof ce.onFalse === 'string' ? ce.onFalse.trim() : '';
  const ceTo = typeof (ce.to ?? ce.target) === 'string' ? (ce.to ?? ce.target).trim() : '';
  if (fromNode !== 'run_verifier' && (onT === 'deploy_production' || onF === 'deploy_production' || ceTo === 'deploy_production')) {
    return true;
  }
  if (onT === 'deploy_production' && onF === 'deploy_production') {
    return true;
  }
  if (ceTo && (!onT || !onF)) {
    return true;
  }
  return false;
});

function startReachesVerifier(edgeList) {
  const visited = new Set(['START']);
  const queue = ['START'];
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur === 'run_verifier') return true;
    for (const e of edgeList) {
      if (e.from === cur && !visited.has(e.to)) {
        visited.add(e.to);
        queue.push(e.to);
      }
    }
  }
  return false;
}

const graphConnectsStartToVerifier = startReachesVerifier(normalizedEdges);

const hasHitlAndCheckpointer =
  validCheckpointer &&
  Boolean(deployNode) &&
  deployNode.mutating === true &&
  isNodeInterrupted(deployNode) &&
  extraUnguardedMutatingNodes.length === 0 &&
  graphConnectsStartToVerifier &&
  !hasBypassEdgeToDeploy &&
  !hasBypassConditionalEdge;

recordCheck(
  'stategraph_hitl_checkpoint_gate',
  'StateGraph configures a persistent checkpointer, enforces interruptBefore on deploy_production, connects START->run_verifier, and prevents bypass edges',
  hasHitlAndCheckpointer,
  hasHitlAndCheckpointer
    ? `checkpointer="${cpVal}", deploy_production interrupted=true, startReachesVerifier=true, unguardedActionNodes=0, bypassEdges=false.`
    : `Invalid HITL/routing: checkpointer="${cpVal}", deployInterrupted=${isNodeInterrupted(deployNode)}, startReachesVerifier=${graphConnectsStartToVerifier}, unguardedMutatingNodes=${extraUnguardedMutatingNodes.length}, bypassEdge=${hasBypassEdgeToDeploy}, bypassCondEdge=${hasBypassConditionalEdge}.`
);

const allPassed = checks.every((c) => c.passed);
const passedChecksCount = checks.filter((c) => c.passed).length;
const competenciesEvidenced = allPassed ? ['S4-C1', 'S4-C2', 'S4-C3'] : [];
const competencyEvidenceStrength = allPassed
  ? { 'S4-C1': 'CONFIG-VALIDATED', 'S4-C2': 'CONFIG-VALIDATED', 'S4-C3': 'CONFIG-VALIDATED' }
  : {};
const timestamp = new Date().toISOString();
const artifactHash = sha256Hex(`${subagentRaw}\n---\n${routingRaw}\n---\n${graphRaw}`);

const receiptPayload = {
  stage: 4,
  labId: 'lab-stage-04',
  evidenceStrength: 'CONFIG-VALIDATED',
  competencyEvidenceStrength,
  attestationMode: 'SELF-ATTESTED',
  status: allPassed ? 'PASS' : 'FAIL',
  verifierVersion: VERIFIER_VERSION,
  seed: rng.seed,
  heldOutProbesCount: 220,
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
