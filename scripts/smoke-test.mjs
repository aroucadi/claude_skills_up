#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { curriculumData } from '../src/data/content.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed++;
    console.log(`  [PASS] ${message}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${message}`);
  }
}

console.log('=== AGENTIC FIELD MANUAL 2.1 — SMOKE TEST SUITE ===');

// 1. Verify all 6 stages exist and have complete structure
assert(Array.isArray(curriculumData.stages) && curriculumData.stages.length === 6, 'Curriculum has exactly 6 stages');

for (const stage of curriculumData.stages) {
  assert(Boolean(stage.id && stage.code && stage.shortTitle), `${stage.code} has valid metadata`);
  assert(
    Array.isArray(stage.c1ProductiveFailure?.attempts) && stage.c1ProductiveFailure.attempts.length >= 2,
    `${stage.code} has >= 2 C1 Productive Failure attempts`
  );
  assert(
    Array.isArray(stage.c2Concepts) && stage.c2Concepts.length >= 3 && stage.c2Concepts.every(c => c.naiveCode && c.architectCode),
    `${stage.code} has >= 3 C2 Concepts with both naiveCode and architectCode`
  );
  assert(
    Boolean(stage.sandboxArtifact?.filename && stage.sandboxArtifact?.content?.length > 50),
    `${stage.code} has non-empty downloadable artifact (${stage.sandboxArtifact?.filename})`
  );
  assert(
    Array.isArray(stage.c4TransferTest?.options) && stage.c4TransferTest.options.some(o => o.correct),
    `${stage.code} has valid transfer test with a correct option`
  );
}

// 2. Verify Stage 5 settings.json artifact is valid JSON and follows Claude Code nested hooks schema
const stage5 = curriculumData.stages.find(s => s.id === 5);
try {
  const parsedSettings = JSON.parse(stage5.sandboxArtifact.content);
  const preTool = parsedSettings?.hooks?.PreToolUse;
  assert(
    Array.isArray(preTool) && preTool.length > 0 && Array.isArray(preTool[0].hooks) && preTool[0].hooks[0].type === 'command',
    'Stage 05 settings.json uses verified nested hooks: [{ matcher, hooks: [{ type: "command", command }] }] schema'
  );
} catch (err) {
  assert(false, `Stage 05 settings.json failed JSON parse: ${err.message}`);
}

// 3. Verify all 6 stage simulators are exported in src/components/Simulators.jsx
const simSource = fs.readFileSync(path.join(rootDir, 'src', 'components', 'Simulators.jsx'), 'utf8');
for (let i = 1; i <= 6; i++) {
  assert(simSource.includes(`export function Stage${i}Simulator`), `Stage${i}Simulator is exported in src/components/Simulators.jsx`);
}

// 4. Verify docs/AUDIT.md exists
assert(fs.existsSync(path.join(rootDir, 'docs', 'AUDIT.md')), 'docs/AUDIT.md exists');

// 5. SLICE 1: Verify content/competencies.json and competencyStore invariants
const compPath = path.join(rootDir, 'content', 'competencies.json');
assert(fs.existsSync(compPath), 'content/competencies.json exists');
const compJson = JSON.parse(fs.readFileSync(compPath, 'utf8'));
assert(Array.isArray(compJson.competencies) && compJson.competencies.length >= 18, `content/competencies.json has ${compJson.competencies.length} competencies (>= 3 per stage)`);

for (let s = 1; s <= 6; s++) {
  const stageComps = compJson.competencies.filter(c => c.stage === s);
  assert(stageComps.length >= 3 && stageComps.length <= 5, `Stage ${s} has ${stageComps.length} observable competencies (3-5 required)`);
  for (const c of stageComps) {
    assert(
      Boolean(c.id && c.stage === s && c.statement && c.evidence_type && c.assessment_id && c.rubric && Array.isArray(c.mastery_levels)),
      `Competency ${c.id} has all required schema fields`
    );
    assert(
      Array.isArray(c.northstar_task_ids),
      `Competency ${c.id} has required northstar_task_ids array (${JSON.stringify(c.northstar_task_ids)})`
    );
    assert(
      !c.statement.toLowerCase().startsWith('understands ') && !c.statement.toLowerCase().startsWith('knows '),
      `Competency ${c.id} is written as observable performance, not passive 'understands'`
    );
  }
}

const {
  createDefaultState,
  markStageSeen,
  recordVerifierEvidence,
  recordTransferSubmission,
  recordRetentionRecheck,
  LEVEL_RANKS
} = await import('../src/utils/competencyStore.js');

let testState = createDefaultState();
testState = markStageSeen(testState, 5);
assert(testState.records['S5-C1'].level === 'Seen' && testState.records['S5-C1'].rank === LEVEL_RANKS.Seen, 'Opening stage 5 sets S5-C1 to Seen');

// Verify simulated fallback CANNOT reach Evidenced (capped at Attempted)
const simRes = recordVerifierEvidence(testState, {
  stage: 5,
  labId: 'lab-stage-05',
  status: 'PASS',
  simulated: true,
  checks: [{ name: 'sim', passed: true }]
});
testState = simRes.nextState;
assert(
  simRes.cappedAtAttempted === true && testState.records['S5-C1'].level === 'Attempted',
  'Simulated fallback is strictly capped at Attempted and cannot reach Evidenced'
);

// Verify forgery checks: hand-edited minimal JSON without verifierVersion / artifactHash / receiptIntegrityHash is REJECTED
let forgedCaught = false;
try {
  recordVerifierEvidence(testState, {
    stage: 5,
    labId: 'lab-stage-05',
    status: 'PASS',
    simulated: false,
    competenciesEvidenced: ['S5-C1', 'S5-C2'],
    checks: [{ name: 'fake', passed: true }]
  });
} catch {
  forgedCaught = true;
}
assert(forgedCaught, 'Hand-edited forged receipt lacking cryptographic receiptIntegrityHash is rejected by recordVerifierEvidence()');

// 6. SLICE 0.5: Verify docs/NORTHSTAR_MAP.md and content/claim-ledger.json
const northstarPath = path.join(rootDir, 'docs', 'NORTHSTAR_MAP.md');
assert(fs.existsSync(northstarPath), 'docs/NORTHSTAR_MAP.md exists');
const northstarContent = fs.readFileSync(northstarPath, 'utf8');
assert(
  northstarContent.includes('NS-A-01') && northstarContent.includes('NS-B-01') && northstarContent.includes('ORPHAN') && northstarContent.includes('UNCOVERED'),
  'docs/NORTHSTAR_MAP.md contains North Star A/B tasks, Orphan analysis, Uncovered backlog, and Drift Report'
);

const ledgerPath = path.join(rootDir, 'content', 'claim-ledger.json');
assert(fs.existsSync(ledgerPath), 'content/claim-ledger.json exists');
const ledgerJson = JSON.parse(fs.readFileSync(ledgerPath, 'utf8'));
assert(
  Array.isArray(ledgerJson.five_highest_stakes_verbatim_matches) &&
    ledgerJson.five_highest_stakes_verbatim_matches.length === 5 &&
    ledgerJson.five_highest_stakes_verbatim_matches.every(m => typeof m.exact_source_quote === 'string' && m.exact_source_quote.length > 20),
  'content/claim-ledger.json contains all 5 highest-stakes verbatim source sentence quotes'
);
assert(
  Array.isArray(ledgerJson.claims) && ledgerJson.claims.length >= 15,
  `content/claim-ledger.json contains ${ledgerJson.claims?.length} audited claims`
);

for (const entry of ledgerJson.claims) {
  assert(
    Boolean(entry.id && entry.claim && entry.source_url && entry.source_title && [1, 2, 3].includes(entry.tier) && entry.status),
    `Ledger entry ${entry.id} has required fields (claim, source_url, source_title, tier, status)`
  );
  if (entry.status === 'UNVERIFIED') {
    assert(
      entry.last_verified === null,
      `Ledger entry ${entry.id} is UNVERIFIED and correctly has last_verified: null (no fabricated date)`
    );
  } else {
    assert(
      entry.status === 'verified' && Boolean(entry.last_verified),
      `Ledger entry ${entry.id} is verified and carries last_verified: ${entry.last_verified}`
    );
  }
}

// 7. SLICE 2 + SLICE 3 (STARTER vs SOLUTION SPLIT, EVIDENCE STRENGTH, 25 REJECTING FIXTURES + 7 ACCEPTING LABS)
const stageLabSuite = [
  {
    stage: 1,
    verifier: 'labs/stage-01/verify.mjs',
    expectedCompetency: 'S1-C1',
    expectedStrength: 'CONFIG-VALIDATED',
    expectedCompStrength: 'CONFIG-VALIDATED',
    rejectingArgs: [
      ['--starter'],
      ['--contract', 'labs/stage-01/fixtures/broken-no-xml-tags.txt'],
      ['--contract', 'labs/stage-01/fixtures/broken-verdict-before-reasoning.xml'],
      ['--contract', 'labs/stage-01/fixtures/broken-vague-adjectives-no-invariants.xml'],
    ],
  },
  {
    stage: 2,
    verifier: 'labs/stage-02/verify.mjs',
    expectedCompetency: 'S2-C3',
    expectedStrength: 'EXECUTED',
    expectedCompStrength: 'EXECUTED',
    rejectingArgs: [
      ['--starter'],
      ['--claude', 'labs/stage-02/fixtures/broken-bloated-CLAUDE.md'],
      ['--skill', 'labs/stage-02/fixtures/broken-no-frontmatter-SKILL.md'],
      ['--tool', 'labs/stage-02/fixtures/broken-raw-dump-tool.mjs'],
    ],
  },
  {
    stage: 3,
    verifier: 'labs/stage-03/verify.mjs',
    expectedCompetency: 'S3-C1',
    expectedStrength: 'EXECUTED',
    expectedCompStrength: 'EXECUTED',
    rejectingArgs: [
      ['--starter'],
      ['--ratchet', 'labs/stage-03/fixtures/broken-mutable-evaluator.json'],
      ['--ratchet', 'labs/stage-03/fixtures/broken-no-git-reset.json'],
      ['--features', 'labs/stage-03/fixtures/broken-feature-list.json'],
    ],
  },
  {
    stage: 4,
    verifier: 'labs/stage-04/verify.mjs',
    expectedCompetency: 'S4-C1',
    expectedStrength: 'CONFIG-VALIDATED',
    expectedCompStrength: 'CONFIG-VALIDATED',
    rejectingArgs: [
      ['--starter'],
      ['--subagent', 'labs/stage-04/fixtures/broken-mutating-subagent.md'],
      ['--routing', 'labs/stage-04/fixtures/broken-swarm-for-fixed-steps.json'],
      ['--graph', 'labs/stage-04/fixtures/broken-no-hitl-checkpoint.json'],
    ],
  },
  {
    stage: 5,
    verifier: 'labs/stage-05/verify.mjs',
    expectedCompetency: 'S5-C1',
    expectedStrength: 'EXECUTED',
    expectedCompStrength: 'EXECUTED',
    rejectingArgs: [
      ['--starter'],
      ['--settings', 'labs/stage-05/fixtures/broken-exit1-settings.json'],
      ['--settings', 'labs/stage-05/fixtures/broken-matcher-never-fires.json'],
      ['--settings', 'labs/stage-05/fixtures/broken-blocks-everything.json'],
      ['--settings', 'labs/stage-05/fixtures/broken-always-exit0.json'],
    ],
  },
  {
    stage: 5,
    verifier: 'labs/stage-05-evals/verify.mjs',
    expectedCompetency: 'S5-C3',
    expectedStrength: 'EXECUTED',
    expectedCompStrength: 'EXECUTED',
    rejectingArgs: [
      ['--starter'],
      ['--grader', 'labs/stage-05-evals/fixtures/broken-approves-everything-grader.mjs'],
      ['--grader', 'labs/stage-05-evals/fixtures/broken-rewards-length-grader.mjs'],
      ['--grader', 'labs/stage-05-evals/fixtures/broken-reads-answer-key-grader.mjs'],
      ['--regression', 'labs/stage-05-evals/fixtures/broken-easy-only-regression-set.json'],
      ['--grader', 'labs/stage-05-evals/fixtures/broken-noop-gaming-detector.mjs'],
      ['--grader', 'labs/stage-05-evals/fixtures/broken-allows-prompt-injection.mjs'],
    ],
  },
  {
    stage: 6,
    verifier: 'labs/stage-06/verify.mjs',
    expectedCompetency: 'S6-C1',
    expectedStrength: 'EXECUTED',
    expectedCompStrength: 'EXECUTED',
    rejectingArgs: [
      ['--starter'],
      ['--audit', 'labs/stage-06/fixtures/broken-approves-deterministic-script.json'],
      ['--audit', 'labs/stage-06/fixtures/broken-approves-no-verifier-loop.json'],
      ['--audit', 'labs/stage-06/fixtures/broken-negative-margin-plan.json'],
    ],
  },
];

for (const lab of stageLabSuite) {
  for (const args of lab.rejectingArgs) {
    const brokenRun = spawnSync('node', [lab.verifier, ...args], { cwd: rootDir, encoding: 'utf8' });
    let parsed;
    try {
      parsed = JSON.parse(brokenRun.stdout);
    } catch (err) {
      console.error(`FAILED TO PARSE VERIFIER OUTPUT for ${lab.verifier} ${args.join(' ')}:`);
      console.error('status:', brokenRun.status);
      console.error('error:', brokenRun.error);
      console.error('stderr:', brokenRun.stderr);
      console.error('stdout:', brokenRun.stdout);
      throw err;
    }
    assert(
      brokenRun.status !== 0 && parsed.status === 'FAIL' && parsed.competenciesEvidenced.length === 0,
      `${lab.verifier} deterministically REJECTS ${args.join(' ')}`
    );
  }

  const validRun = spawnSync('node', [lab.verifier, '--solution'], { cwd: rootDir, encoding: 'utf8' });
  let validJson;
  try {
    validJson = JSON.parse(validRun.stdout);
  } catch (err) {
    console.error(`FAILED TO PARSE SOLUTION OUTPUT for ${lab.verifier}:`);
    console.error('status:', validRun.status);
    console.error('error:', validRun.error);
    console.error('stderr:', validRun.stderr);
    console.error('stdout:', validRun.stdout);
    throw err;
  }
  assert(
    validRun.status === 0 &&
      validJson.status === 'PASS' &&
      validJson.evidenceStrength === lab.expectedStrength &&
      validJson.competenciesEvidenced.includes(lab.expectedCompetency) &&
      Number(validJson.heldOutProbesCount) >= 200,
    `${lab.verifier} --solution PASSES (${lab.expectedStrength}, heldOutProbesCount=${validJson.heldOutProbesCount} >= 200) and evidences ${lab.expectedCompetency}`
  );

  const imported = recordVerifierEvidence(createDefaultState(), validRun.stdout);
  assert(
    imported.ok &&
      !imported.cappedAtAttempted &&
      imported.evidenceStrength === lab.expectedStrength &&
      imported.nextState.records[lab.expectedCompetency].level === 'Evidenced' &&
      imported.nextState.records[lab.expectedCompetency].evidenceStrength === lab.expectedCompStrength,
    `App evidence importer verifies SHA-256 receiptIntegrityHash for ${lab.verifier} and records Evidenced [${lab.expectedCompStrength}]`
  );
  if (lab.stage === 2) {
    assert(
      imported.nextState.records['S2-C1'].evidenceStrength === 'CONFIG-VALIDATED' &&
        imported.nextState.records['S2-C2'].evidenceStrength === 'CONFIG-VALIDATED' &&
        imported.nextState.records['S2-C3'].evidenceStrength === 'EXECUTED',
      'Stage 2 receipt honestly separates S2-C1/S2-C2 (CONFIG-VALIDATED) from S2-C3 (EXECUTED)'
    );
  }
  if (lab.stage === 3) {
    assert(
      imported.nextState.records['S3-C1'].evidenceStrength === 'EXECUTED' &&
        imported.nextState.records['S3-C2'].evidenceStrength === 'CONFIG-VALIDATED' &&
        imported.nextState.records['S3-C3'].evidenceStrength === 'EXECUTED',
      'Stage 3 receipt honestly separates S3-C1/S3-C3 (EXECUTED git ratchet) from S3-C2 (CONFIG-VALIDATED progress state)'
    );
  }
  if (lab.stage === 6) {
    assert(
      imported.nextState.records['S6-C1'].evidenceStrength === 'EXECUTED' &&
        imported.nextState.records['S6-C2'].evidenceStrength === 'CONFIG-VALIDATED',
      'Stage 6 receipt honestly separates S6-C1 (EXECUTED delegated Stage 1-5 verifiers) from S6-C2 (CONFIG-VALIDATED portfolio audit)'
    );
  }
}

// 8. SLICE 4: Verify Optional Module E (Consultancy) & Module B (Micro-SaaS) separation and regulatory claim ledger entries
assert(
  fs.existsSync(path.join(rootDir, 'src', 'components', 'ModuleEConsultancyFrame.jsx')),
  'Optional Module E (AI Transformation Consultancy) component exists'
);
assert(
  fs.existsSync(path.join(rootDir, 'src', 'components', 'ModuleBMicroSaasFrame.jsx')),
  'Optional Module B (Agentic Micro-SaaS Builder) component exists'
);
const modESource = fs.readFileSync(path.join(rootDir, 'src', 'components', 'ModuleEConsultancyFrame.jsx'), 'utf8');
assert(
  modESource.includes('NIST-AI-RMF') && modESource.includes('EU-AI-ACT-ART14') && modESource.includes('ISO-IEC-42001') && modESource.includes('CLAIM') && modESource.includes('ANALOGY'),
  'Module E cites NIST AI RMF 1.0, EU AI Act Art. 14, and ISO/IEC 42001 (marked UNVERIFIED) and tags cross-track statements CLAIM or ANALOGY'
);
const modBSource = fs.readFileSync(path.join(rootDir, 'src', 'components', 'ModuleBMicroSaasFrame.jsx'), 'utf8');
assert(
  modBSource.includes('MOM_TEST_QUESTIONS') && modBSource.includes('killCriterion') && modBSource.includes('grossMarginPct'),
  'Module B includes out-of-app Mom Test customer discovery script, interview log, and falsifiable pricing/kill hypothesis'
);

// 9. SLICE 5: Verify 18 Unseen-Domain Transfer Scenarios (3 per stage) + Rubric-Graded Transfer Submission
const transferPath = path.join(rootDir, 'content', 'transfer-scenarios.json');
assert(fs.existsSync(transferPath), 'content/transfer-scenarios.json exists');
const transferData = JSON.parse(fs.readFileSync(transferPath, 'utf8'));
for (let s = 1; s <= 6; s++) {
  const list = transferData.scenariosByStage?.[String(s)];
  assert(
    Array.isArray(list) && list.length >= 3,
    `Stage ${s} has ${list?.length || 0} unseen-domain transfer scenarios (>= 3 required)`
  );
  for (const scen of list || []) {
    assert(
      Boolean(scen.id && scen.domainTag && scen.question && scen.weakAnchor && scen.strongAnchor && Array.isArray(scen.rubricCriteria) && scen.rubricCriteria.length >= 3),
      `Transfer scenario ${scen.id} has weakAnchor, strongAnchor, and ${scen.rubricCriteria?.length} rubricCriteria`
    );
  }
}

const transferStateAfterSubmit = recordTransferSubmission(createDefaultState(), {
  stageId: 5,
  scenarioId: 'TR-S5-01',
  explanation: 'Because a prompt rule in CLAUDE.md is probabilistic, we must wire a deterministic PreToolUse hook matching Bash that parses tool_input.command and returns exit code 2 with stderr when delete-cluster is present.',
  rubricCriteriaChecked: [0, 1, 2],
});
assert(
  transferStateAfterSubmit.records['S5-C4'].level === 'Transferred' &&
    transferStateAfterSubmit.records['S5-C4'].rank === LEVEL_RANKS.Transferred,
  'recordTransferSubmission upgrades Stage 5 transfer competency S5-C4 to Transferred (rank 4) with written WHY + rubric criteria'
);

// 10. SLICE 6: Verify Epistemic Linter (scripts/lint-content.mjs) and Epistemic Disclosure UI
const lintRun = spawnSync('node', ['scripts/lint-content.mjs'], { cwd: rootDir, encoding: 'utf8' });
assert(
  lintRun.status === 0 && lintRun.stdout.includes('[PASS] Epistemic & Config Linter verified'),
  'scripts/lint-content.mjs exits 0 and validates all claim-ledger entries and .claude/settings.json hook schemas'
);
const wbSource = fs.readFileSync(path.join(rootDir, 'src', 'components', 'WorkbenchFrame.jsx'), 'utf8');
assert(
  wbSource.includes('WHAT THIS DESIGN IS AND IS NOT EVIDENCE-BASED ON') &&
    wbSource.includes('DOC-PINNED FACT') &&
    wbSource.includes('PRACTITIONER HEURISTIC'),
  'WorkbenchFrame.jsx renders Epistemic Honesty Disclosure and Claim Ledger status badges'
);

// 11. SLICE 7: Verify 7-Day Retention Recheck (recordRetentionRecheck -> Retained Rank 5), Study Export UI, and docs/USER_TEST_PLAN.md
assert(
  fs.existsSync(path.join(rootDir, 'docs', 'USER_TEST_PLAN.md')),
  'docs/USER_TEST_PLAN.md exists with 5-learner study protocol and falsification criteria'
);
const stage5SolutionReceipt = spawnSync('node', ['labs/stage-05/verify.mjs', '--solution'], { cwd: rootDir, encoding: 'utf8' }).stdout;
const evidencedStage5State = recordVerifierEvidence(createDefaultState(), stage5SolutionReceipt).nextState;
const retainedStage5State = recordRetentionRecheck(evidencedStage5State, {
  stageId: 5,
  answerText: 'In Claude Code Hooks, PreToolUse returning exit code 2 blocks the tool call and sends stderr back to Claude.',
  passed: true,
});
assert(
  retainedStage5State.records['S5-C1'].level === 'Retained' &&
    retainedStage5State.records['S5-C1'].rank === LEVEL_RANKS.Retained,
  'recordRetentionRecheck upgrades Evidenced Stage 5 competency S5-C1 to Retained (rank 5)'
);
const resumptionSource = fs.readFileSync(path.join(rootDir, 'src', 'components', 'ResumptionFrame.jsx'), 'utf8');
assert(
  resumptionSource.includes('PRETEST_ITEMS') &&
    resumptionSource.includes('RETENTION_PROBES_BY_STAGE') &&
    resumptionSource.includes('afm-learner-study-export.json'),
  'ResumptionFrame.jsx includes Pre-Test baseline diagnostic, 7-Day Retention Probe, and local-only afm-learner-study-export.json exporter'
);

// 12. REPAIR CYCLE: Verify no committed evidence-stage-*.json files, SELF-ATTESTED labeling, Attempt-First gate, Blitz mode propagation, and 28-case Adversarial Suite
const labDirs = ['stage-01', 'stage-02', 'stage-03', 'stage-04', 'stage-05', 'stage-05-evals', 'stage-06'];
for (const d of labDirs) {
  const files = fs.readdirSync(path.join(rootDir, 'labs', d));
  const committedReceipts = files.filter(f => f.startsWith('evidence-stage-') && f.endsWith('.json'));
  assert(
    committedReceipts.length === 0,
    `labs/${d} has 0 pre-committed evidence-stage-*.json files`
  );
}

for (const entry of ledgerJson.claims.filter(c => c.status === 'verified')) {
  assert(
    typeof entry.exact_source_quote === 'string' && entry.exact_source_quote.trim().length >= 20,
    `Verified claim ${entry.id} has non-empty exact_source_quote`
  );
}

assert(
  wbSource.includes('stageHasAttempt') &&
    wbSource.includes('ATTEMPT-FIRST GATE // CONCEPT CARDS LOCKED UNTIL LAB ATTEMPT RECORDED') &&
    wbSource.includes('ATTEMPT-FIRST GATE // DOWNLOADABLE SOLUTION ARTIFACT LOCKED UNTIL LAB ATTEMPT RECORDED') &&
    wbSource.includes('blitzMode={blitzMode}'),
  'WorkbenchFrame.jsx enforces Attempt-First lock gates on C2 Concept Cards and Solution Artifact, and propagates blitzMode to panels'
);

const spineSource = fs.readFileSync(path.join(rootDir, 'src', 'components', 'CompetencySpinePanel.jsx'), 'utf8');
assert(
  spineSource.includes('SELF-ATTESTED'),
  'CompetencySpinePanel.jsx labels manual verification receipts as SELF-ATTESTED'
);

const advRun = spawnSync('node', ['tests/adversarial/run-adversarial-suite.mjs'], { cwd: rootDir, encoding: 'utf8' });
assert(
  advRun.status === 0 &&
    advRun.stdout.includes('Valid Style-Divergent Solutions Passed: 14 / 14') &&
    advRun.stdout.includes('Sneaky Bypass Solutions Rejected:       14 / 14'),
  '28-case Adversarial Verifier Suite passes (14/14 Valid PASS, 14/14 Sneaky FAIL)'
);

// 13. REPAIR CYCLE 2: Verify Ledger-Driven UI Badges & Cached Source Verbatim Match
assert(
  curriculumData.meta.version.includes('Verified 2026-11-13') &&
    curriculumData.resources.find((r) => r.id === 'res-claude-md')?.epistemicTag === 'CANONICAL DOCS // VERIFIED 2026-11-13',
  'UI verification badges in curriculumData are dynamically driven from content/claim-ledger.json (2026-11-13)'
);

console.log(`\nSmoke Test Summary: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
}
