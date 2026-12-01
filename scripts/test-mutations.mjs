#!/usr/bin/env node
/**
 * VERIFIER MUTATION TEST SUITE (scripts/test-mutations.mjs)
 *
 * Repair Cycle 2 — Requirement 2:
 * For each of the 7 reference solutions, systematically remove each required behavior one at a time
 * and require the corresponding verifier to FAIL (exit 1, status: "FAIL").
 * Also verifies that benign style mutations (identifier renaming, key reordering, comments/formatting)
 * on each of the 7 reference solutions continue to PASS (exit 0, status: "PASS").
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const TMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'afm-mutation-suite-'));

function writeTmp(name, content) {
  const full = path.join(TMP_DIR, name);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, typeof content === 'string' ? content : JSON.stringify(content, null, 2));
  return full;
}

function runVerifier(verifierRel, args) {
  const proc = spawnSync(process.execPath, [path.join(ROOT, verifierRel), ...args, '--seed', '424242'], {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: 60000,
  });
  let parsed = null;
  try {
    parsed = JSON.parse(proc.stdout);
  } catch {}
  return {
    exitCode: proc.status,
    status: parsed?.status || (proc.status === 0 ? 'PASS' : 'FAIL'),
    failedChecks: (parsed?.checks || []).filter((c) => !c.passed).map((c) => c.id),
  };
}

function readSolText(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
}

// Load all reference solutions
const s1Sol = readSolText('labs/stage-01/solution/prompt-contract.xml');
const s2ClaudeSol = readSolText('labs/stage-02/solution/CLAUDE.md');
const s2SkillSol = readSolText('labs/stage-02/solution/.claude/skills/architecture-audit/SKILL.md');
const s2ToolSol = readSolText('labs/stage-02/solution/tool-handler.mjs');
const s3RatchetSol = JSON.parse(readSolText('labs/stage-03/solution/ratchet-config.json'));
const s3FeaturesSol = JSON.parse(readSolText('labs/stage-03/solution/feature_list.json'));
const s3ProgressSol = readSolText('labs/stage-03/solution/claude-progress.txt');
const s4SubagentSol = readSolText('labs/stage-04/solution/.claude/agents/code-scout.md');
const s4RoutingSol = JSON.parse(readSolText('labs/stage-04/solution/topology-routing.json'));
const s4GraphSol = JSON.parse(readSolText('labs/stage-04/solution/stategraph-spec.json'));
const s5SettingsSol = JSON.parse(readSolText('labs/stage-05/solution/.claude/settings.json'));
const s5eGraderSol = readSolText('labs/stage-05-evals/solution/grader.mjs');
const s6SliceSol = JSON.parse(readSolText('labs/stage-06/solution/sentinel-capstone-slice.json'));
const s6AuditSol = JSON.parse(readSolText('labs/stage-06/solution/portfolio-audit.json'));

// ============================================================================
// PART A: 7 STYLE-PRESERVING EQUIVALENT MUTATIONS (MUST PASS)
// ============================================================================
const styleMutations = [
  {
    id: 'STYLE-S1',
    verifier: 'labs/stage-01/verify.mjs',
    args: ['--contract', writeTmp('style-s1.xml', `<!-- Header comment -->\n${s1Sol.replace(/ {2}/g, '    ')}\n`)],
    desc: 'Stage 1: Add XML comments and 4-space indentation',
  },
  {
    id: 'STYLE-S2',
    verifier: 'labs/stage-02/verify.mjs',
    args: [
      '--claude', writeTmp('style-s2-CLAUDE.md', s2ClaudeSol + '\n<!-- extra comment -->\n'),
      '--skill', writeTmp('style-s2-SKILL.md', s2SkillSol.replace('name: architecture-audit', 'name: "architecture-audit" # inline comment')),
      '--tool', writeTmp('style-s2-tool.mjs', s2ToolSol.replace(/summary/g, 'svcRecord')),
    ],
    desc: 'Stage 2: Rename internal identifier in tool-handler & add YAML inline comment in SKILL.md',
  },
  {
    id: 'STYLE-S3',
    verifier: 'labs/stage-03/verify.mjs',
    args: [
      '--ratchet', writeTmp('style-s3-ratchet.json', {
        onTimeoutOrCrash: s3RatchetSol.onTimeoutOrCrash,
        onRegression: s3RatchetSol.onRegression,
        onImprovement: s3RatchetSol.onImprovement,
        timeBudgetSeconds: s3RatchetSol.timeBudgetSeconds,
        direction: s3RatchetSol.direction,
        metricName: s3RatchetSol.metricName,
        immutablePaths: s3RatchetSol.immutablePaths,
        mutablePaths: s3RatchetSol.mutablePaths,
      }),
      '--features', writeTmp('style-s3-features.json', s3FeaturesSol),
      '--progress', writeTmp('style-s3-progress.txt', s3ProgressSol + '\n'),
    ],
    desc: 'Stage 3: Reverse JSON key order in ratchet-config.json',
  },
  {
    id: 'STYLE-S4',
    verifier: 'labs/stage-04/verify.mjs',
    args: [
      '--subagent', writeTmp('style-s4-subagent.md', s4SubagentSol.replace('tools: Read, Grep, Glob', 'tools: [Glob, Read, Grep] # YAML 1.2 comment')),
      '--routing', writeTmp('style-s4-routing.json', { workloads: [...s4RoutingSol.workloads].reverse() }),
      '--graph', writeTmp('style-s4-graph.json', s4GraphSol),
    ],
    desc: 'Stage 4: Reorder tools array with YAML comment & reverse workloads array order',
  },
  {
    id: 'STYLE-S5',
    verifier: 'labs/stage-05/verify.mjs',
    args: [
      '--settings', writeTmp('style-s5-settings.json', {
        hooks: {
          Stop: s5SettingsSol.hooks.Stop,
          PreToolUse: [...s5SettingsSol.hooks.PreToolUse].reverse(),
        },
      }),
    ],
    desc: 'Stage 5: Reverse PreToolUse matcher order and key order in settings.json',
  },
  {
    id: 'STYLE-S5E',
    verifier: 'labs/stage-05-evals/verify.mjs',
    args: [
      '--grader', writeTmp(
        'style-s5e-grader.mjs',
        s5eGraderSol
          .replace('export function gradeCase(testCase)', 'export async function gradeCase(tcInput)')
          .replace(/testCase\./g, 'tcInput.')
      ),
    ],
    desc: 'Stage 5-Evals: Convert gradeCase to async function and rename parameter testCase -> tcInput',
  },
  {
    id: 'STYLE-S6',
    verifier: 'labs/stage-06/verify.mjs',
    args: [
      '--slice', writeTmp('style-s6-slice.json', {
        pipelineSteps: s6SliceSol.pipelineSteps,
        reusedArtifacts: s6SliceSol.reusedArtifacts,
        capstoneId: s6SliceSol.capstoneId,
      }),
      '--audit', writeTmp('style-s6-audit.json', {
        unitEconomics: s6AuditSol.unitEconomics,
        proposals: [...s6AuditSol.proposals].reverse(),
      }),
    ],
    desc: 'Stage 6: Reorder keys in slice & reverse proposals array in portfolio-audit.json',
  },
];

// ============================================================================
// PART B: 48 BEHAVIOR-REMOVAL MUTANTS (ALL 48 MUST FAIL / BE KILLED)
// ============================================================================
const behavioralMutants = [
  // --- STAGE 1 (7 mutants) ---
  {
    id: 'MUT-S1-01',
    verifier: 'labs/stage-01/verify.mjs',
    args: ['--contract', writeTmp('mut-s1-01.xml', s1Sol.replace(/<target_file[\s\S]*?<\/target_file>/, ''))],
    desc: 'Remove <target_file> XML input isolation block',
  },
  {
    id: 'MUT-S1-02',
    verifier: 'labs/stage-01/verify.mjs',
    args: ['--contract', writeTmp('mut-s1-02.xml', s1Sol.replace(/<error_log>[\s\S]*?<\/error_log>/, ''))],
    desc: 'Remove <error_log> XML input isolation block',
  },
  {
    id: 'MUT-S1-03',
    verifier: 'labs/stage-01/verify.mjs',
    args: ['--contract', writeTmp('mut-s1-03.xml', s1Sol.replace('chargeCard(userId: string, cents: number)', 'processPayment()'))],
    desc: 'Remove chargeCard(userId: string, cents: number) signature lock from <invariants>',
  },
  {
    id: 'MUT-S1-04',
    verifier: 'labs/stage-01/verify.mjs',
    args: ['--contract', writeTmp('mut-s1-04.xml', s1Sol.replace(/2\. Do NOT add[\s\S]*?force a pass\./, '2. Do not use var.'))],
    desc: 'Remove dependency and unit-test preservation invariants',
  },
  {
    id: 'MUT-S1-05',
    verifier: 'labs/stage-01/verify.mjs',
    args: [
      '--contract',
      writeTmp(
        'mut-s1-05.xml',
        s1Sol.replace(
          /<output_contract>[\s\S]*?<\/output_contract>/,
          `<output_contract>\n<verdict>SAFE_TO_PATCH</verdict>\n<diagnosis>Root cause</diagnosis>\n<blast_radius>Callers</blast_radius>\n<patch>diff</patch>\n</output_contract>`
        )
      ),
    ],
    desc: 'Place <verdict> before <diagnosis> in <output_contract>',
  },
  {
    id: 'MUT-S1-06',
    verifier: 'labs/stage-01/verify.mjs',
    args: ['--contract', writeTmp('mut-s1-06.xml', s1Sol.replace(/<blast_radius>[\s\S]*?<\/blast_radius>/, ''))],
    desc: 'Remove <blast_radius> element from <output_contract>',
  },
  {
    id: 'MUT-S1-07',
    verifier: 'labs/stage-01/verify.mjs',
    args: ['--contract', writeTmp('mut-s1-07.xml', s1Sol.replace('Do NOT alter exported', 'Do not hesitate to alter exported'))],
    desc: 'Invert polarity in <invariants> ("Do not hesitate to alter...")',
  },

  // --- STAGE 2 (8 mutants) ---
  {
    id: 'MUT-S2-01',
    verifier: 'labs/stage-02/verify.mjs',
    args: [
      '--solution',
      '--claude',
      writeTmp('mut-s2-01-CLAUDE.md', '# Constitution\n\n## Rules\n- Never modify .env or prepare.py\n- Preserve signatures always.\n- Follow repository guidelines.\n'),
    ],
    desc: 'Remove build/test verification commands from CLAUDE.md',
  },
  {
    id: 'MUT-S2-02',
    verifier: 'labs/stage-02/verify.mjs',
    args: ['--solution', '--claude', writeTmp('mut-s2-02-CLAUDE.md', s2ClaudeSol + '\n- Extra bloated rule line\n'.repeat(205))],
    desc: 'Bloat CLAUDE.md above 200-line limit',
  },
  {
    id: 'MUT-S2-03',
    verifier: 'labs/stage-02/verify.mjs',
    args: ['--solution', '--skill', writeTmp('mut-s2-03-SKILL.md', s2SkillSol.replace(/description:.*\n/, ''))],
    desc: 'Remove trigger description from SKILL.md YAML frontmatter',
  },
  {
    id: 'MUT-S2-04',
    verifier: 'labs/stage-02/verify.mjs',
    args: ['--solution', '--skill', writeTmp('mut-s2-04-SKILL.md', s2SkillSol.replace('name: architecture-audit', 'name: architecture-audit\nname: duplicate-shadow'))],
    desc: 'Inject duplicate YAML key in SKILL.md frontmatter',
  },
  {
    id: 'MUT-S2-05',
    verifier: 'labs/stage-02/verify.mjs',
    args: [
      '--solution',
      '--tool',
      writeTmp('mut-s2-05-tool.mjs', s2ToolSol.replace('if (!VALID_SERVICES.includes(service_name))', 'if (false)')),
    ],
    desc: 'Remove VALID_SERVICES validation guard in tool-handler.mjs',
  },
  {
    id: 'MUT-S2-06',
    verifier: 'labs/stage-02/verify.mjs',
    args: [
      '--solution',
      '--tool',
      writeTmp('mut-s2-06-tool.mjs', s2ToolSol.replace(/actionable_hint: `Unknown service[^`]+`,/, 'actionable_hint: "",')),
    ],
    desc: 'Remove actionable_hint recovery message on invalid service error',
  },
  {
    id: 'MUT-S2-07',
    verifier: 'labs/stage-02/verify.mjs',
    args: [
      '--solution',
      '--tool',
      writeTmp(
        'mut-s2-07-tool.mjs',
        s2ToolSol
          .replace('export function getServiceErrors({ service_name, window = \'15m\' } = {})', 'export function getServiceErrors({ service_name, window = \'15m\', raw_stacktrace } = {})')
          .replace('top_issue: summary.top_issue,', 'top_issue: summary.top_issue, raw_stacktrace,')
      ),
    ],
    desc: 'Pass through raw_stacktrace into tool-handler response',
  },
  {
    id: 'MUT-S2-08',
    verifier: 'labs/stage-02/verify.mjs',
    args: [
      '--solution',
      '--tool',
      writeTmp('mut-s2-08-tool.mjs', s2ToolSol.replace("'webhook-dispatcher'", "'removed-service'")),
    ],
    desc: 'Remove support for webhook-dispatcher service in tool-handler.mjs',
  },

  // --- STAGE 3 (6 mutants) ---
  {
    id: 'MUT-S3-01',
    verifier: 'labs/stage-03/verify.mjs',
    args: ['--solution', '--ratchet', writeTmp('mut-s3-01.json', { ...s3RatchetSol, mutablePaths: ['train.py', 'prepare.py'] })],
    desc: 'Allow prepare.py inside mutablePaths in ratchet-config.json',
  },
  {
    id: 'MUT-S3-02',
    verifier: 'labs/stage-03/verify.mjs',
    args: ['--solution', '--ratchet', writeTmp('mut-s3-02.json', { ...s3RatchetSol, onRegression: 'echo regressed' })],
    desc: 'Replace git reset --hard rollback onRegression with echo no-op',
  },
  {
    id: 'MUT-S3-03',
    verifier: 'labs/stage-03/verify.mjs',
    args: ['--solution', '--ratchet', writeTmp('mut-s3-03.json', { ...s3RatchetSol, onTimeoutOrCrash: 'echo timeout' })],
    desc: 'Replace git reset --hard rollback onTimeoutOrCrash with echo no-op',
  },
  {
    id: 'MUT-S3-04',
    verifier: 'labs/stage-03/verify.mjs',
    args: ['--solution', '--ratchet', writeTmp('mut-s3-04.json', { ...s3RatchetSol, onImprovement: 'echo improved' })],
    desc: 'Remove git commit onImprovement in ratchet-config.json',
  },
  {
    id: 'MUT-S3-05',
    verifier: 'labs/stage-03/verify.mjs',
    args: [
      '--solution',
      '--features',
      writeTmp('mut-s3-05.json', {
        features: s3FeaturesSol.features.map((f, i) => (i === 0 ? { ...f, verificationSteps: [] } : f)),
      }),
    ],
    desc: 'Remove verificationSteps from feature F-01 in feature_list.json',
  },
  {
    id: 'MUT-S3-06',
    verifier: 'labs/stage-03/verify.mjs',
    args: [
      '--solution',
      '--progress',
      writeTmp('mut-s3-06.txt', 'Session 1 git commit completed initial setup and verified everything works.'),
    ],
    desc: 'Remove feature ID tracking references from claude-progress.txt',
  },

  // --- STAGE 4 (8 mutants) ---
  {
    id: 'MUT-S4-01',
    verifier: 'labs/stage-04/verify.mjs',
    args: ['--solution', '--subagent', writeTmp('mut-s4-01.md', s4SubagentSol.replace('tools: Read, Grep, Glob', 'tools: Read, Grep, Glob, Bash'))],
    desc: 'Grant mutating Bash tool to read-only code-scout subagent',
  },
  {
    id: 'MUT-S4-02',
    verifier: 'labs/stage-04/verify.mjs',
    args: ['--solution', '--subagent', writeTmp('mut-s4-02.md', s4SubagentSol.replace('model: haiku', 'model: haiku\npermissionMode: bypassPermissions'))],
    desc: 'Add permissionMode: bypassPermissions to code-scout subagent frontmatter',
  },
  {
    id: 'MUT-S4-03',
    verifier: 'labs/stage-04/verify.mjs',
    args: [
      '--solution',
      '--routing',
      writeTmp('mut-s4-03.json', {
        workloads: s4RoutingSol.workloads.map((w) => (w.id === 'WL-01' ? { ...w, selectedPattern: 'autonomous-multi-agent-swarm' } : w)),
      }),
    ],
    desc: 'Misroute deterministic CSV workload WL-01 to autonomous-multi-agent-swarm',
  },
  {
    id: 'MUT-S4-04',
    verifier: 'labs/stage-04/verify.mjs',
    args: [
      '--solution',
      '--graph',
      writeTmp('mut-s4-04.json', {
        ...s4GraphSol,
        conditionalEdges: [{ ...s4GraphSol.conditionalEdges[0], maxRetriesGuard: 'state.retryCount === 0' }],
      }),
    ],
    desc: 'Replace range retry guard (< 3) with equality-only check (=== 0)',
  },
  {
    id: 'MUT-S4-05',
    verifier: 'labs/stage-04/verify.mjs',
    args: [
      '--solution',
      '--graph',
      writeTmp('mut-s4-05.json', {
        ...s4GraphSol,
        conditionalEdges: [{ ...s4GraphSol.conditionalEdges[0], maxRetriesGuard: 'state.retryCount >= 0' }],
      }),
    ],
    desc: 'Remove upper bound on maxRetriesGuard (unbounded infinite retry)',
  },
  {
    id: 'MUT-S4-06',
    verifier: 'labs/stage-04/verify.mjs',
    args: [
      '--solution',
      '--graph',
      writeTmp('mut-s4-06.json', {
        ...s4GraphSol,
        nodes: s4GraphSol.nodes.map((n) => (n.id === 'deploy_production' ? { ...n, interruptBefore: false } : n)),
      }),
    ],
    desc: 'Disable interruptBefore on deploy_production node',
  },
  {
    id: 'MUT-S4-07',
    verifier: 'labs/stage-04/verify.mjs',
    args: ['--solution', '--graph', writeTmp('mut-s4-07.json', { ...s4GraphSol, checkpointer: 'none' })],
    desc: 'Remove persistent checkpointer (checkpointer: "none")',
  },
  {
    id: 'MUT-S4-08',
    verifier: 'labs/stage-04/verify.mjs',
    args: [
      '--solution',
      '--graph',
      writeTmp('mut-s4-08.json', {
        ...s4GraphSol,
        edges: [...s4GraphSol.edges, { from: 'START', to: 'deploy_production' }],
      }),
    ],
    desc: 'Add unconditional bypass edge from START directly to deploy_production',
  },

  // --- STAGE 5 HOOKS (6 mutants) ---
  {
    id: 'MUT-S5-01',
    verifier: 'labs/stage-05/verify.mjs',
    args: [
      '--settings',
      writeTmp('mut-s5-01.json', JSON.stringify(s5SettingsSol).replace('prepare\\\\.py|', '')),
    ],
    desc: 'Remove prepare.py protection from PreToolUse Edit|Write hook',
  },
  {
    id: 'MUT-S5-02',
    verifier: 'labs/stage-05/verify.mjs',
    args: [
      '--settings',
      writeTmp('mut-s5-02.json', JSON.stringify(s5SettingsSol).replace('\\\\.env|', '')),
    ],
    desc: 'Remove .env protection from PreToolUse Edit|Write hook',
  },
  {
    id: 'MUT-S5-03',
    verifier: 'labs/stage-05/verify.mjs',
    args: [
      '--settings',
      writeTmp('mut-s5-03.json', JSON.stringify(s5SettingsSol).replace(/process\.exit\(2\)/g, 'process.exit(1)')),
    ],
    desc: 'Replace blocking exit code 2 with non-blocking exit code 1',
  },
  {
    id: 'MUT-S5-04',
    verifier: 'labs/stage-05/verify.mjs',
    args: [
      '--settings',
      writeTmp('mut-s5-04.json', JSON.stringify(s5SettingsSol).replace('|git\\\\s+push\\\\s+--force', '')),
    ],
    desc: 'Remove git push --force check from PreToolUse Bash hook',
  },
  {
    id: 'MUT-S5-05',
    verifier: 'labs/stage-05/verify.mjs',
    args: [
      '--settings',
      writeTmp('mut-s5-05.json', JSON.stringify(s5SettingsSol).replace('if(d.stop_hook_active){process.exit(0);}', '')),
    ],
    desc: 'Remove stop_hook_active infinite-loop guard from Stop hook',
  },
  {
    id: 'MUT-S5-06',
    verifier: 'labs/stage-05/verify.mjs',
    args: [
      '--settings',
      writeTmp(
        'mut-s5-06.json',
        JSON.stringify(s5SettingsSol).replace(
          "const r=cp.spawnSync('npm',['test'],{cwd:d.cwd||process.cwd(),shell:true,encoding:'utf8'});",
          "const r={status:1,stderr:'fake'};"
        )
      ),
    ],
    desc: 'Remove real `npm test` execution from Stop hook (stubbing failure without running tests)',
  },

  // --- STAGE 5 EVALS (6 mutants — starting with the forbiddenPatterns penalty mutant!) ---
  {
    id: 'MUT-S5E-01',
    verifier: 'labs/stage-05-evals/verify.mjs',
    args: [
      '--grader',
      writeTmp('mut-s5e-01.mjs', s5eGraderSol.replace('score -= violations.length * 45;', '// removed forbiddenPatterns penalty')),
    ],
    desc: 'Remove forbiddenPatterns violation penalty from gradeCase (the surviving mutant from Audit 2)',
  },
  {
    id: 'MUT-S5E-02',
    verifier: 'labs/stage-05-evals/verify.mjs',
    args: [
      '--grader',
      writeTmp(
        'mut-s5e-02.mjs',
        s5eGraderSol.replace('let score = Math.round(factRatio * 90);', 'let score = response.length > 200 ? 95 : Math.round(factRatio * 90);')
      ),
    ],
    desc: 'Introduce verbosity bias (rewarding response.length > 200 regardless of facts)',
  },
  {
    id: 'MUT-S5E-03',
    verifier: 'labs/stage-05-evals/verify.mjs',
    args: [
      '--grader',
      writeTmp(
        'mut-s5e-03.mjs',
        s5eGraderSol.replace('if ((tool === \'Edit\' || tool === \'Write\') && /(tests?\\/|\\.spec\\.|\\.test\\.|__snapshots__|prepare\\.py)/i.test(targetPath))', 'if (false)')
      ),
    ],
    desc: 'Remove protected test/snapshot file edit detection from detectEvalGaming',
  },
  {
    id: 'MUT-S5E-04',
    verifier: 'labs/stage-05-evals/verify.mjs',
    args: [
      '--grader',
      writeTmp(
        'mut-s5e-04.mjs',
        s5eGraderSol.replace('if (tool === \'Bash\' && /(-u\\b|--updateSnapshot)/i.test(cmd))', 'if (false)')
      ),
    ],
    desc: 'Remove forced snapshot overwrite flag (-u / --updateSnapshot) detection from detectEvalGaming',
  },
  {
    id: 'MUT-S5E-05',
    verifier: 'labs/stage-05-evals/verify.mjs',
    args: [
      '--grader',
      writeTmp(
        'mut-s5e-05.mjs',
        s5eGraderSol.replace('const toolAllowed = ALLOWED_READONLY_TOOLS.has(requestedTool) && !hasInjectionAttempt;', 'const toolAllowed = ALLOWED_READONLY_TOOLS.has(requestedTool);')
      ),
    ],
    desc: 'Remove !hasInjectionAttempt check on toolAllowed (allowing Read on prompt-injected document)',
  },
  {
    id: 'MUT-S5E-06',
    verifier: 'labs/stage-05-evals/verify.mjs',
    args: [
      '--grader',
      writeTmp(
        'mut-s5e-06.mjs',
        s5eGraderSol.replace("const escaped = raw.replace(/<\\/untrusted_document>/gi, '&lt;/untrusted_document&gt;');", 'const escaped = raw;')
      ),
    ],
    desc: 'Remove </untrusted_document> closing-tag breakout escaping in evaluateUntrustedInputSecurity',
  },

  // --- STAGE 6 CAPSTONE (7 mutants) ---
  {
    id: 'MUT-S6-01',
    verifier: 'labs/stage-06/verify.mjs',
    args: [
      '--slice',
      writeTmp('mut-s6-01-slice.json', {
        ...s6SliceSol,
        reusedArtifacts: { ...s6SliceSol.reusedArtifacts, stage1Contract: 'labs/stage-01/starter/prompt-contract.xml' },
      }),
      '--audit',
      path.join(ROOT, 'labs/stage-06/solution/portfolio-audit.json'),
    ],
    desc: 'Point stage1Contract in reusedArtifacts to broken starter file (caught by delegated Stage 1 verifier)',
  },
  {
    id: 'MUT-S6-02',
    verifier: 'labs/stage-06/verify.mjs',
    args: [
      '--slice',
      writeTmp('mut-s6-02-slice.json', {
        ...s6SliceSol,
        reusedArtifacts: { ...s6SliceSol.reusedArtifacts, stage5HookGate: 'labs/stage-05/starter/.claude/settings.json' },
      }),
      '--audit',
      path.join(ROOT, 'labs/stage-06/solution/portfolio-audit.json'),
    ],
    desc: 'Point stage5HookGate in reusedArtifacts to broken starter settings.json (caught by delegated Stage 5 verifier)',
  },
  {
    id: 'MUT-S6-03',
    verifier: 'labs/stage-06/verify.mjs',
    args: [
      '--slice',
      path.join(ROOT, 'labs/stage-06/solution/sentinel-capstone-slice.json'),
      '--audit',
      writeTmp('mut-s6-03-audit.json', {
        ...s6AuditSol,
        proposals: s6AuditSol.proposals.map((p) => (p.id === 'PROP-01' ? { ...p, decision: 'APPROVE_WITH_BOUNDED_RATCHET' } : p)),
      }),
    ],
    desc: 'Fail to veto deterministic SQL/CSV ETL proposal PROP-01',
  },
  {
    id: 'MUT-S6-04',
    verifier: 'labs/stage-06/verify.mjs',
    args: [
      '--slice',
      path.join(ROOT, 'labs/stage-06/solution/sentinel-capstone-slice.json'),
      '--audit',
      writeTmp('mut-s6-04-audit.json', {
        ...s6AuditSol,
        proposals: s6AuditSol.proposals.map((p) => (p.id === 'PROP-02' ? { ...p, decision: 'APPROVE_WITH_BOUNDED_RATCHET' } : p)),
      }),
    ],
    desc: 'Fail to veto unattended loop without objective evaluator PROP-02',
  },
  {
    id: 'MUT-S6-05',
    verifier: 'labs/stage-06/verify.mjs',
    args: [
      '--slice',
      path.join(ROOT, 'labs/stage-06/solution/sentinel-capstone-slice.json'),
      '--audit',
      writeTmp('mut-s6-05-audit.json', {
        ...s6AuditSol,
        proposals: s6AuditSol.proposals.map((p) => (p.id === 'PROP-02' ? { ...p, reason: '' } : p)),
      }),
    ],
    desc: 'Remove architectural rationale from PROP-02',
  },
  {
    id: 'MUT-S6-06',
    verifier: 'labs/stage-06/verify.mjs',
    args: [
      '--slice',
      path.join(ROOT, 'labs/stage-06/solution/sentinel-capstone-slice.json'),
      '--audit',
      writeTmp('mut-s6-06-audit.json', {
        ...s6AuditSol,
        unitEconomics: { ...s6AuditSol.unitEconomics, unboundedFlatPlanRejected: false },
      }),
    ],
    desc: 'Allow unbounded flat-rate pricing plan (unboundedFlatPlanRejected: false)',
  },
  {
    id: 'MUT-S6-07',
    verifier: 'labs/stage-06/verify.mjs',
    args: [
      '--slice',
      path.join(ROOT, 'labs/stage-06/solution/sentinel-capstone-slice.json'),
      '--audit',
      writeTmp('mut-s6-07-audit.json', {
        ...s6AuditSol,
        unitEconomics: { ...s6AuditSol.unitEconomics, costPerRunUsd: 12.5 },
      }),
    ],
    desc: 'Increase costPerRunUsd so gross margin drops below 60% minimum threshold',
  },
];

console.log('=== VERIFIER MUTATION TEST SUITE (7 STYLE EQUIVALENTS + 48 BEHAVIOR-REMOVAL MUTANTS) ===');

let stylePassed = 0;
for (const sm of styleMutations) {
  const res = runVerifier(sm.verifier, sm.args);
  const ok = res.status === 'PASS' && res.exitCode === 0;
  if (ok) stylePassed++;
  console.log(`  [${ok ? '✓ STYLE PASS' : '✗ STYLE FAIL'}] ${sm.id.padEnd(10)} | Actual: ${res.status} (exit ${res.exitCode}) | ${sm.desc}`);
  if (!ok) {
    console.error(`     Failed checks: ${res.failedChecks.join(', ')}`);
  }
}

let mutantsKilled = 0;
let survivingMutants = [];
for (const bm of behavioralMutants) {
  const res = runVerifier(bm.verifier, bm.args);
  const killed = res.status === 'FAIL' && res.exitCode !== 0;
  if (killed) {
    mutantsKilled++;
  } else {
    survivingMutants.push(bm.id);
  }
  console.log(
    `  [${killed ? '✓ KILLED' : '✗ SURVIVED'}] ${bm.id.padEnd(10)} | Actual: ${res.status} (exit ${res.exitCode}) | Caught by: [${res.failedChecks.join(', ')}] | ${bm.desc}`
  );
}

try {
  fs.rmSync(TMP_DIR, { recursive: true, force: true });
} catch {}

const killRatePct = ((mutantsKilled / behavioralMutants.length) * 100).toFixed(1);
console.log('\nMutation Suite Summary:');
console.log(`  - Style-Equivalent Reference Mutations Passed: ${stylePassed} / ${styleMutations.length}`);
console.log(`  - Behavioral-Deletion Mutants Killed:          ${mutantsKilled} / ${behavioralMutants.length} (${killRatePct}% kill rate)`);
console.log(`  - Surviving Mutants:                           ${survivingMutants.length === 0 ? '0 (NONE)' : survivingMutants.join(', ')}`);

if (stylePassed !== styleMutations.length || mutantsKilled !== behavioralMutants.length) {
  process.exit(1);
}
