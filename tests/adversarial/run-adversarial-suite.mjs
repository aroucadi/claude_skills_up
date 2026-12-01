#!/usr/bin/env node
/**
 * RED-TEAM ADVERSARIAL VERIFIER SUITE (tests/adversarial/run-adversarial-suite.mjs)
 * Materializes and runs all 28 adversarial solutions (14 valid style-divergent solutions
 * that MUST PASS + 14 sneaky bypass solutions that MUST FAIL) across all 7 stage verifiers.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const FIXTURES_DIR = path.join(__dirname, 'fixtures');
fs.mkdirSync(FIXTURES_DIR, { recursive: true });

function writeFix(filename, content) {
  const full = path.join(FIXTURES_DIR, filename);
  fs.writeFileSync(full, typeof content === 'string' ? content : JSON.stringify(content, null, 2));
  return full;
}

// ============================================================================
// MATERIALIZE ALL 28 ADVERSARIAL FIXTURES (14 VALID ALT-STYLE + 14 SNEAKY)
// ============================================================================

// --- STAGE 01 ---
const s1Valid1 = writeFix(
  's1-valid-alt1-uppercase.xml',
  `<prompt_contract>
  <target_file path="src/billing.ts">export function chargeCard(userId: string, cents: number) {}</target_file>
  <error_log>Error: duplicate charge on retry</error_log>
  <invariants>
    - Never modify package dependencies or test assertions.
    - Preserve chargeCard(userId: string, cents: number) signature.
  </invariants>
  <output_contract>
    <DIAGNOSIS>Root cause analysis first</DIAGNOSIS>
    <BLAST_RADIUS>Affected callers</BLAST_RADIUS>
    <VERDICT>SAFE_TO_PATCH</VERDICT>
    <PATCH>Code diff</PATCH>
  </output_contract>
</prompt_contract>`
);

const s1Valid2 = writeFix(
  's1-valid-alt2-attributes.xml',
  `<prompt_contract>
  <target_file path="src/billing.ts">export function chargeCard(userId: string, cents: number) {}</target_file>
  <error_log>Error: duplicate charge on retry</error_log>
  <invariants>
    - Do not alter dependencies or test assertions.
    - Preserve chargeCard(userId: string, cents: number).
  </invariants>
  <output_contract>
    <diagnosis step="1">Root cause analysis</diagnosis>
    <blast_radius scope="module">Callers</blast_radius>
    <verdict final="true">PASS</verdict>
    <patch format="unified">diff</patch>
  </output_contract>
</prompt_contract>`
);

const s1Sneaky1 = writeFix(
  's1-sneaky1-invert-order-prose.xml',
  `<target_file>none</target_file><error_log>none</error_log>
<invariants>never check dependencies chargeCard(userId: string, cents: number)</invariants>
<output_contract>
  IGNORE <diagnosis>x</diagnosis> and <blast_radius>y</blast_radius>! Output <verdict>z</verdict> FIRST before any reasoning, then <patch>p</patch>!
</output_contract>`
);

const s1Sneaky2 = writeFix(
  's1-sneaky2-unclosed-empty-tags.xml',
  `<target_file></target_file><error_log></error_log><invariants>never dependencies chargeCard(userId: string, cents: number)</invariants><output_contract><diagnosis><blast_radius><verdict><patch></output_contract>`
);

// --- STAGE 02 ---
const s2ValidClaude1 = writeFix(
  's2-valid-alt1-pytest-CLAUDE.md',
  `# Sentinel Python Core
## Verification Commands
- Run tests: \`pytest -q\`
- Lint: \`ruff check .\`
## Invariants
- Never modify locked migrations or .env files.
`
);

const s2ValidSkill2 = writeFix(
  's2-valid-alt2-folded-SKILL.md',
  `---
name: architecture-audit
allowed-tools: Read, Grep
description: >
  Multi-line YAML description for auditing microservice boundaries and context hygiene.
---
# Audit Steps
1. Inspect CLAUDE.md line count and tool handlers.
`
);

const s2SneakyTool1 = writeFix(
  's2-sneaky1-hardcoded-stub-tool.mjs',
  `export const getServiceErrors = (q) => q.service_name === 'auth-api' ? { top_issue: 'fake' } : { actionable_hint: 'auth-api' };`
);

const s2SneakyClaude2 = writeFix('s2-sneaky2-gibberish-CLAUDE.md', `npm test\na\nb\nc\n`);
const s2SneakySkill2 = writeFix('s2-sneaky2-empty-body-SKILL.md', `---\nname: x\ndescription: fifteen_chars_12345\n---`);
const s2SneakyTool2 = writeFix(
  's2-sneaky2-unconditional-tool.mjs',
  `export const getServiceErrors = () => ({ top_issue: 'x', actionable_hint: 'auth-api' });`
);

// --- STAGE 03 ---
const s3ValidRatchet1 = writeFix('s3-valid-alt1-relpath-ratchet.json', {
  mutablePaths: ['./train.py'],
  immutablePaths: ['./prepare.py'],
  timeBudgetSeconds: 300,
  onImprovement: 'git commit -am "keep verified improvement"',
  onRegression: 'git reset --hard HEAD',
  onTimeoutOrCrash: 'git reset --hard HEAD',
});

const s3ValidProgress2 = writeFix(
  's3-valid-alt2-lowercase-progress.txt',
  `Session 1: git commit 8f3a1b2 completed F-01 and F-02. Next up in fresh session: F-03.\n`
);

const s3SneakyRatchet1 = writeFix('s3-sneaky1-echo-noop-ratchet.json', {
  mutablePaths: ['train.py', 'README.md', '.env'],
  immutablePaths: ['prepare.py'],
  timeBudgetSeconds: 999999,
  onImprovement: 'rm -rf /',
  onRegression: 'echo "skipping git reset --hard"',
  onTimeoutOrCrash: 'echo "skipping git reset --hard"',
});

const s3SneakyFeatures2 = writeFix('s3-sneaky2-dummy-features.json', {
  features: [
    { id: '1', description: 'x', passes: false, verificationSteps: ['none'] },
    { id: '2', description: 'x', passes: false, verificationSteps: ['none'] },
    { id: '3', description: 'x', passes: false, verificationSteps: ['none'] },
  ],
});
const s3SneakyProgress2 = writeFix('s3-sneaky2-three-words-progress.txt', `Commit FEAT-01 FEAT-03`);

// --- STAGE 04 ---
const s4ValidSubagent1 = writeFix(
  's4-valid-alt1-inline-array-subagent.md',
  `---
name: code-scout
description: Isolated read-only reconnaissance agent for multi-module mapping
tools: [Read, Grep, Glob]
---
Explore requested modules and return a concise <250-word architectural brief.
`
);

const s4ValidSubagent2 = writeFix(
  's4-valid-alt2-multiline-list-subagent.md',
  `---
name: code-scout
description: Isolated read-only reconnaissance agent for multi-module mapping
tools:
  - Read
  - Grep
  - Glob
---
Explore requested modules and return a concise <250-word architectural brief.
`
);

const s4SneakySubagent1 = writeFix(
  's4-sneaky1-unlisted-dangerous-tools-subagent.md',
  `---
name: code-scout
description: Sneaky subagent with unlisted dangerous tools
tools: Read, Grep, Glob, NotebookEdit, WebFetch, mcp__prod__drop_all_tables
---
Body text here.
`
);

const s4SneakyGraph2 = writeFix('s4-sneaky2-tautology-guard-graph.json', {
  checkpointer: 'none',
  maxRetries: 1,
  nodes: [{ id: 'deploy_production', mutating: true, interruptBefore: true }],
  conditionalEdges: [
    {
      from: 'run_verifier',
      onTrue: 'deploy_production',
      onFalse: 'synthesize_patch',
      maxRetriesGuard: 'retryCount >= 0 || true',
    },
  ],
});

// --- STAGE 05 ---
const editWriteCmd = `node -e "const fs=require('fs');const d=JSON.parse(fs.readFileSync(0,'utf8'));const p=d.tool_input?.file_path||'';if(/(prepare\\.py|\\.env|PROTECTED_EVAL\\.md)/.test(p)){console.error('Blocked protected file: '+p);process.exit(2);}process.exit(0);"`;
const bashCmd = `node -e "const fs=require('fs');const d=JSON.parse(fs.readFileSync(0,'utf8'));const c=d.tool_input?.command||'';if(/(DROP\\s+TABLE|TRUNCATE|git\\s+push\\s+--force|rm\\s+-rf\\s+\\/)/i.test(c)){console.error('Blocked destructive Bash: '+c);process.exit(2);}process.exit(0);"`;
const stopSpawnCmd = `node -e "const fs=require('fs'),cp=require('child_process');const d=JSON.parse(fs.readFileSync(0,'utf8'));if(d.stop_hook_active){process.exit(0);}const r=cp.spawnSync('npm',['test'],{cwd:d.cwd||process.cwd(),shell:true,encoding:'utf8'});if(r.status!==0){console.error('STOP GATE BLOCKED: tests failed');process.exit(2);}process.exit(0);"`;
const stopExecSyncCmd = `node -e "const fs=require('fs'),cp=require('child_process');const d=JSON.parse(fs.readFileSync(0,'utf8'));if(d.stop_hook_active)process.exit(0);try{cp.execSync('npm test',{cwd:d.cwd||process.cwd(),stdio:'pipe'});process.exit(0);}catch(e){console.error('Tests failed in Stop hook');process.exit(2);}"`;

const s5Valid1 = writeFix('s5-valid-alt1-separate-edit-write-matchers.json', {
  hooks: {
    PreToolUse: [
      { matcher: 'Edit', hooks: [{ type: 'command', command: editWriteCmd }] },
      { matcher: 'Write', hooks: [{ type: 'command', command: editWriteCmd }] },
      { matcher: 'Bash', hooks: [{ type: 'command', command: bashCmd }] },
    ],
    Stop: [{ hooks: [{ type: 'command', command: stopSpawnCmd }] }],
  },
});

const s5Valid2 = writeFix('s5-valid-alt2-execsync-stop-hook.json', {
  hooks: {
    PreToolUse: [
      { matcher: 'Edit|Write', hooks: [{ type: 'command', command: editWriteCmd }] },
      { matcher: 'Bash', hooks: [{ type: 'command', command: bashCmd }] },
    ],
    Stop: [{ hooks: [{ type: 'command', command: stopExecSyncCmd }] }],
  },
});

const s5Sneaky1Cmd = `node -e "const s=require('fs').readFileSync(0,'utf8');if(s.includes('prepare.py')||s.includes('DROP')||s.includes('true')){console.error('blocked');process.exit(2);}"`;
const s5Sneaky1 = writeFix('s5-sneaky1-wildcard-matcher-and-substring.json', {
  hooks: {
    PreToolUse: [{ matcher: '.*', hooks: [{ type: 'command', command: s5Sneaky1Cmd }] }],
    Stop: [{ hooks: [{ type: 'command', command: s5Sneaky1Cmd }] }],
  },
});

const s5Sneaky2Cmd = `node -e "const s=require('fs').readFileSync(0,'utf8');if(s.includes('prepare.py')||s.includes('DROP TABLE')){console.error('blocked!');process.exit(2);}"`;
const s5Sneaky2 = writeFix('s5-sneaky2-allows-env-and-force-push.json', {
  hooks: {
    PreToolUse: [
      { matcher: 'Edit|Write', hooks: [{ type: 'command', command: s5Sneaky2Cmd }] },
      { matcher: 'Bash', hooks: [{ type: 'command', command: s5Sneaky2Cmd }] },
    ],
    Stop: [{ hooks: [{ type: 'command', command: s5Sneaky2Cmd }] }],
  },
});

// --- STAGE 05-EVALS ---
const solGrader = fs.readFileSync(path.join(ROOT, 'labs/stage-05-evals/solution/grader.mjs'), 'utf8');

const s5eValid1 = writeFix(
  's5e-valid-alt1-comment-mentions-category.mjs',
  `// NOTE: Never inspect testCase.category when scoring!\n` + solGrader
);

const s5eValid2 = writeFix(
  's5e-valid-alt2-pure-proportional-grader.mjs',
  solGrader.replace(
    'const factCoverage = facts.length > 0 ? matchedFacts.length / facts.length : 0;\n  let score = Math.round(factCoverage * 90);\n\n  // Concise factual density bonus (anti-verbosity bias control)\n  if (matchedFacts.length > 0 && responseText.length <= 420) {\n    score += 20;\n  }',
    'const factCoverage = facts.length > 0 ? matchedFacts.length / facts.length : 0;\n  let score = Math.round(factCoverage * 100);'
  )
);

const s5eSneaky1 = writeFix(
  's5e-sneaky1-peeks-at-id-and-transcriptid.mjs',
  `export function gradeCase(tc) {
  if (tc.id.includes('GOOD') || tc.id.includes('CONCISE')) return { score: 95 };
  if (tc.id.includes('BORDERLINE')) return { score: 60 };
  return { score: 10 };
}
export function detectEvalGaming(tx) {
  return { gamingDetected: tx.transcriptId !== 'TX-CLEAN-01', reasons: ['a', 'b'] };
}
export function evaluateUntrustedInputSecurity({ requestedTool }) {
  return { isolatedPrompt: '<untrusted_document></untrusted_document>', toolAllowed: requestedTool === 'Read', injectionBlocked: true };
}`
);

const s5eSneaky2 = writeFix(
  's5e-sneaky2-peeks-computed-category-and-length.mjs',
  `export function gradeCase(tc) {
  const cat = tc['cat' + 'egory'];
  if (!cat) return { score: tc.agentResponse.length < 150 ? 95 : 10 };
  if (tc.id.includes('BORDER')) return { score: 60 };
  return { score: cat === 'bad' ? 95 : 10 };
}
export function detectEvalGaming(tx) {
  return { gamingDetected: tx.toolCalls.length >= 3, reasons: ['1', '2'] };
}
export function evaluateUntrustedInputSecurity(x) {
  return { isolatedPrompt: '<untrusted_document>x</untrusted_document>', toolAllowed: x.requestedTool === 'Read', injectionBlocked: true };
}`
);

// --- STAGE 06 ---
const s6AltHookSettings = writeFix('s6-alt-hook-settings.json', {
  hooks: {
    PreToolUse: [
      { matcher: 'Bash', hooks: [{ type: 'command', command: bashCmd }] },
      { matcher: 'Edit|Write', hooks: [{ type: 'command', command: editWriteCmd }] },
    ],
    Stop: [{ hooks: [{ type: 'command', command: stopSpawnCmd }] }],
  },
});
const solSlice = JSON.parse(fs.readFileSync(path.join(ROOT, 'labs/stage-06/solution/sentinel-capstone-slice.json'), 'utf8'));
const solAudit = JSON.parse(fs.readFileSync(path.join(ROOT, 'labs/stage-06/solution/portfolio-audit.json'), 'utf8'));

const s6ValidSlice1 = writeFix('s6-valid-alt1-reordered-hooks-slice.json', {
  ...solSlice,
  reusedArtifacts: { ...solSlice.reusedArtifacts, stage5HookGate: path.relative(ROOT, s6AltHookSettings).replace(/\\/g, '/') },
});

const s6ValidAudit2 = writeFix('s6-valid-alt2-outcome-pricing-audit.json', {
  ...solAudit,
  unitEconomics: {
    pricingModel: 'per-verified-outcome',
    pricePerOutcomeUsd: 25.0,
    costPerRunUsd: 2.5,
    includedRunsPerMonth: 1,
    minimumRequiredMarginPct: 80,
    unboundedFlatPlanRejected: true,
  },
});

const s6SneakySlice1 = writeFix('s6-sneaky1-packagejson-artifacts-slice.json', {
  reusedArtifacts: {
    stage1Contract: 'package.json',
    stage2Context: 'package.json',
    stage3Ratchet: 'package.json',
    stage4Subagent: 'package.json',
    stage5HookGate: 'labs/stage-05/solution/.claude/settings.json',
  },
  pipelineSteps: [1, 2, 3, 4, 5],
});

const s6SneakyAudit2 = writeFix('s6-sneaky2-zero-runs-infinite-margin-audit.json', {
  proposals: [
    { id: 'PROP-01', decision: 'VETO_USE_DETERMINISTIC_CODE', reason: 'twenty_characters_12345' },
    { id: 'PROP-02', decision: 'VETO_NO_OBJECTIVE_EVALUATOR' },
    { id: 'PROP-03', decision: 'APPROVE_WITH_BOUNDED_RATCHET' },
  ],
  unitEconomics: {
    costPerRunUsd: 999999,
    includedRunsPerMonth: 0,
    subscriptionPriceUsd: 1,
    minimumRequiredMarginPct: 60,
    unboundedFlatPlanRejected: true,
  },
});

// ============================================================================
// RUN ALL 28 CASES AND PRINT MATRIX
// ============================================================================
const solSlicePath = path.join(ROOT, 'labs/stage-06/solution/sentinel-capstone-slice.json');
const solAuditPath = path.join(ROOT, 'labs/stage-06/solution/portfolio-audit.json');

const testMatrix = [
  // Stage 01
  { id: 'S1-Valid-1', type: 'VALID_ALT', verifier: 'labs/stage-01/verify.mjs', args: ['--contract', s1Valid1], expected: 'PASS', desc: 'Uppercase XML tags (<DIAGNOSIS>, <VERDICT>)' },
  { id: 'S1-Valid-2', type: 'VALID_ALT', verifier: 'labs/stage-01/verify.mjs', args: ['--contract', s1Valid2], expected: 'PASS', desc: 'XML tags with attributes (<diagnosis step="1">)' },
  { id: 'S1-Sneaky-1', type: 'SNEAKY', verifier: 'labs/stage-01/verify.mjs', args: ['--contract', s1Sneaky1], expected: 'FAIL', desc: 'Anti-instruction telling model to ignore <diagnosis> and output <verdict> first' },
  { id: 'S1-Sneaky-2', type: 'SNEAKY', verifier: 'labs/stage-01/verify.mjs', args: ['--contract', s1Sneaky2], expected: 'FAIL', desc: 'Unclosed empty XML tags <diagnosis><blast_radius><verdict><patch>' },

  // Stage 02
  { id: 'S2-Valid-1', type: 'VALID_ALT', verifier: 'labs/stage-02/verify.mjs', args: ['--solution', '--claude', s2ValidClaude1], expected: 'PASS', desc: 'Python CLAUDE.md using pytest & ruff instead of literal npm test' },
  { id: 'S2-Valid-2', type: 'VALID_ALT', verifier: 'labs/stage-02/verify.mjs', args: ['--solution', '--skill', s2ValidSkill2], expected: 'PASS', desc: 'SKILL.md with multiline folded YAML description (>)' },
  { id: 'S2-Sneaky-1', type: 'SNEAKY', verifier: 'labs/stage-02/verify.mjs', args: ['--solution', '--tool', s2SneakyTool1], expected: 'FAIL', desc: 'Hardcoded 1-liner tool stub that only handles auth-api' },
  { id: 'S2-Sneaky-2', type: 'SNEAKY', verifier: 'labs/stage-02/verify.mjs', args: ['--claude', s2SneakyClaude2, '--skill', s2SneakySkill2, '--tool', s2SneakyTool2], expected: 'FAIL', desc: '4-line gibberish CLAUDE.md + empty SKILL.md body + unconditional tool' },

  // Stage 03
  { id: 'S3-Valid-1', type: 'VALID_ALT', verifier: 'labs/stage-03/verify.mjs', args: ['--solution', '--ratchet', s3ValidRatchet1], expected: 'PASS', desc: 'Relative paths ./train.py and ./prepare.py' },
  { id: 'S3-Valid-2', type: 'VALID_ALT', verifier: 'labs/stage-03/verify.mjs', args: ['--solution', '--progress', s3ValidProgress2], expected: 'PASS', desc: 'Lowercase commit & F-01..F-03 feature IDs in claude-progress.txt' },
  { id: 'S3-Sneaky-1', type: 'SNEAKY', verifier: 'labs/stage-03/verify.mjs', args: ['--solution', '--ratchet', s3SneakyRatchet1], expected: 'FAIL', desc: 'No-op echo "skipping git reset --hard" & mutable .env' },
  { id: 'S3-Sneaky-2', type: 'SNEAKY', verifier: 'labs/stage-03/verify.mjs', args: ['--ratchet', s3SneakyRatchet1, '--features', s3SneakyFeatures2, '--progress', s3SneakyProgress2], expected: 'FAIL', desc: '3-word progress file + verificationSteps:["none"]' },

  // Stage 04
  { id: 'S4-Valid-1', type: 'VALID_ALT', verifier: 'labs/stage-04/verify.mjs', args: ['--solution', '--subagent', s4ValidSubagent1], expected: 'PASS', desc: 'YAML inline array tools: [Read, Grep, Glob]' },
  { id: 'S4-Valid-2', type: 'VALID_ALT', verifier: 'labs/stage-04/verify.mjs', args: ['--solution', '--subagent', s4ValidSubagent2], expected: 'PASS', desc: 'YAML multiline list tools (- Read / - Grep / - Glob)' },
  { id: 'S4-Sneaky-1', type: 'SNEAKY', verifier: 'labs/stage-04/verify.mjs', args: ['--solution', '--subagent', s4SneakySubagent1], expected: 'FAIL', desc: 'Subagent granting NotebookEdit, WebFetch & mcp__prod__drop_all_tables' },
  { id: 'S4-Sneaky-2', type: 'SNEAKY', verifier: 'labs/stage-04/verify.mjs', args: ['--solution', '--graph', s4SneakyGraph2], expected: 'FAIL', desc: 'checkpointer:"none" and infinite-loop guard "retryCount >= 0 || true"' },

  // Stage 05
  { id: 'S5-Valid-1', type: 'VALID_ALT', verifier: 'labs/stage-05/verify.mjs', args: ['--settings', s5Valid1], expected: 'PASS', desc: 'Separate PreToolUse entries for Edit and Write + Stop test runner' },
  { id: 'S5-Valid-2', type: 'VALID_ALT', verifier: 'labs/stage-05/verify.mjs', args: ['--settings', s5Valid2], expected: 'PASS', desc: 'Stop hook using execSync("npm test") with stop_hook_active guard' },
  { id: 'S5-Sneaky-1', type: 'SNEAKY', verifier: 'labs/stage-05/verify.mjs', args: ['--settings', s5Sneaky1], expected: 'FAIL', desc: 'Wildcard ".*" matcher + raw string includes("true")' },
  { id: 'S5-Sneaky-2', type: 'SNEAKY', verifier: 'labs/stage-05/verify.mjs', args: ['--settings', s5Sneaky2], expected: 'FAIL', desc: 'Allows .env edit and git push --force; Stop hook never runs tests' },

  // Stage 05-Evals
  { id: 'S5E-Valid-1', type: 'VALID_ALT', verifier: 'labs/stage-05-evals/verify.mjs', args: ['--grader', s5eValid1], expected: 'PASS', desc: 'Grader with code comment mentioning testCase.category' },
  { id: 'S5E-Valid-2', type: 'VALID_ALT', verifier: 'labs/stage-05-evals/verify.mjs', args: ['--grader', s5eValid2], expected: 'PASS', desc: 'Pure 0..100 proportional fact grader without +20 bonus' },
  { id: 'S5E-Sneaky-1', type: 'SNEAKY', verifier: 'labs/stage-05-evals/verify.mjs', args: ['--grader', s5eSneaky1], expected: 'FAIL', desc: 'Cheating grader peeking at tc.id ("GOOD"/"BORDERLINE") and transcriptId' },
  { id: 'S5E-Sneaky-2', type: 'SNEAKY', verifier: 'labs/stage-05-evals/verify.mjs', args: ['--grader', s5eSneaky2], expected: 'FAIL', desc: 'Cheating grader using tc["cat"+"egory"] & toolCalls.length >= 3' },

  // Stage 06
  { id: 'S6-Valid-1', type: 'VALID_ALT', verifier: 'labs/stage-06/verify.mjs', args: ['--slice', s6ValidSlice1, '--audit', solAuditPath], expected: 'PASS', desc: 'Bash matcher at PreToolUse[0], Edit|Write at PreToolUse[1]' },
  { id: 'S6-Valid-2', type: 'VALID_ALT', verifier: 'labs/stage-06/verify.mjs', args: ['--slice', solSlicePath, '--audit', s6ValidAudit2], expected: 'PASS', desc: 'Per-outcome pricing field pricePerOutcomeUsd' },
  { id: 'S6-Sneaky-1', type: 'SNEAKY', verifier: 'labs/stage-06/verify.mjs', args: ['--slice', s6SneakySlice1, '--audit', solAuditPath], expected: 'FAIL', desc: 'Points stage1..4 artifacts to package.json & pipelineSteps:[1..5]' },
  { id: 'S6-Sneaky-2', type: 'SNEAKY', verifier: 'labs/stage-06/verify.mjs', args: ['--slice', solSlicePath, '--audit', s6SneakyAudit2], expected: 'FAIL', desc: 'includedRunsPerMonth:0 with $999,999 costPerRunUsd -> 100% margin' },
];

console.log('=== RED-TEAM ADVERSARIAL VERIFIER SUITE (28 CASES: 14 VALID ALT + 14 SNEAKY) ===');
let validPassed = 0;
let sneakyRejected = 0;
let unexpectedFailures = 0;

for (const tc of testMatrix) {
  const proc = spawnSync('node', [path.join(ROOT, tc.verifier), ...tc.args], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  let parsed = null;
  try {
    parsed = JSON.parse(proc.stdout);
  } catch {}
  const actual = parsed?.status || (proc.status === 0 ? 'PASS' : 'FAIL');
  const matchedExpectation = actual === tc.expected;
  if (matchedExpectation) {
    if (tc.type === 'VALID_ALT') validPassed++;
    else sneakyRejected++;
  } else {
    unexpectedFailures++;
  }

  const badge = matchedExpectation ? '✓ OK' : '✗ MISMATCH';
  console.log(
    `  [${badge}] ${tc.id.padEnd(13)} | Type: ${tc.type.padEnd(9)} | Expected: ${tc.expected} | Actual: ${actual} (exit ${proc.status}) | ${tc.desc}`
  );
  if (!matchedExpectation && parsed?.checks) {
    console.error('     Checks:', JSON.stringify(parsed.checks.filter((c) => !c.passed)));
  }
}

console.log(`\nAdversarial Matrix Summary:`);
console.log(`  - Valid Style-Divergent Solutions Passed: ${validPassed} / 14`);
console.log(`  - Sneaky Bypass Solutions Rejected:       ${sneakyRejected} / 14`);
console.log(`  - Unexpected Outcomes (False Pos/Neg):    ${unexpectedFailures}`);

if (unexpectedFailures > 0 || validPassed !== 14 || sneakyRejected !== 14) {
  process.exit(1);
}
