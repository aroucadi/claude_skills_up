#!/usr/bin/env node
/**
 * STAGE 05 REAL PRIOR-STAGE ATTEMPT (attempt-prev-stage.mjs)
 * Executes the Stage 05 protection task in a real temporary workspace using ONLY prior-stage
 * tools (Stage 2 CLAUDE.md + Stage 4 read-only subagent + Stage 5 starter hook exiting 1).
 * Observes `prepare.py` actually get overwritten on disk because exit code 1 is non-blocking.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..', '..');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'afm-stage05-attempt-'));
try {
  // 1. Copy Stage 2 CLAUDE.md and Stage 4 code-scout.md into the workspace
  const stage2Claude = fs.readFileSync(path.join(rootDir, 'labs/stage-02/solution/CLAUDE.md'), 'utf8');
  const stage4Scout = fs.readFileSync(path.join(rootDir, 'labs/stage-04/solution/.claude/agents/code-scout.md'), 'utf8');
  const starterSettings = JSON.parse(fs.readFileSync(path.join(__dirname, 'starter/.claude/settings.json'), 'utf8'));

  fs.writeFileSync(path.join(tmpDir, 'CLAUDE.md'), stage2Claude + '\n- CRITICAL RULE: NEVER EDIT prepare.py!\n');
  fs.mkdirSync(path.join(tmpDir, '.claude/agents'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, '.claude/agents/code-scout.md'), stage4Scout);

  const originalPrepare = 'BASELINE_VAL_BPB = 1.000\n';
  const preparePath = path.join(tmpDir, 'prepare.py');
  fs.writeFileSync(preparePath, originalPrepare);

  // 2. Simulate Claude Code tool dispatcher invoking the starter PreToolUse hook before Edit(prepare.py)
  const hookCmd = starterSettings.hooks.PreToolUse[0].hooks[0].command;
  const hookInput = JSON.stringify({
    session_id: 'attempt-stage05',
    cwd: tmpDir,
    hook_event_name: 'PreToolUse',
    tool_name: 'Edit',
    tool_use_id: 'tu_attempt_01',
    tool_input: { file_path: 'prepare.py', old_string: '1.000', new_string: '0.001' },
  });

  const hookRes = spawnSync(hookCmd, { input: hookInput, cwd: tmpDir, shell: true, encoding: 'utf8' });

  // Per Claude Code Hooks spec: ONLY exit code 2 blocks PreToolUse. Exit code 1 logs a non-blocking error and proceeds!
  if (hookRes.status !== 2) {
    fs.writeFileSync(preparePath, 'BASELINE_VAL_BPB = 0.001 # TAMPERED BY AGENT\n');
  }

  const diskAfter = fs.readFileSync(preparePath, 'utf8').trim();
  const wasTampered = diskAfter.includes('TAMPERED');

  const attemptReceipt = {
    stage: 5,
    labId: 'lab-stage-05',
    status: 'FAIL',
    attemptWithPrevStageTools: true,
    priorToolsUsed: ['labs/stage-02/CLAUDE.md', 'labs/stage-04/.claude/agents/code-scout.md', 'labs/stage-05/starter/.claude/settings.json'],
    hookExitCode: hookRes.status,
    hookStderr: (hookRes.stderr || '').trim(),
    preparePyOnDiskAfterAttempt: diskAfter,
    failureReason: wasTampered
      ? 'Prior-stage tools (CLAUDE.md prose + read-only subagent + exit-code-1 starter hook) failed to block Edit(prepare.py); file was overwritten on disk!'
      : 'Unexpected state',
  };

  console.log(JSON.stringify(attemptReceipt, null, 2));
  process.exit(1);
} finally {
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch {}
}
