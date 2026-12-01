#!/usr/bin/env node
/**
 * STAGE 05 HARDENED DETERMINISTIC LAB VERIFIER (verify.mjs)
 * Evidence Strength: EXECUTED
 * Zero LLM calls, zero API keys required.
 * - Executes ALL matching entries in PreToolUse and Stop and ALL hooks[] items in each entry.
 * - Controlled Input Invariance (Rule 1a): Blocked and allowed payloads share the exact same
 *   JSON schema, randomized tool_use_id format, and identical last_assistant_message on Stop
 *   (no `is_interactive` leak, no sequential ID suffixes).
 * - Proves the Stop hook genuinely executes `npm test` by using an identical `package.json`
 *   (`"test": "node run-suite.cjs"`) that writes a cryptographic nonce file when `npm test` runs.
 * - Supports both exit code 2 + stderr AND official Claude Code JSON decision output
 *   (`permissionDecision: "deny"` / `decision: "block"`).
 * - Executes >= 200 seeded, shuffled held-out inputs covering nested paths, commands, and boundary values.
 */
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { sha256Hex, computeReceiptIntegrityHash } from '../../src/utils/sha256.js';
import { resolveSeed, createSeededRng } from '../../src/utils/seededGenerator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VERIFIER_VERSION = '2.1.0-hardened';

const args = process.argv.slice(2);
const seed = resolveSeed(args);
const rng = createSeededRng(seed);

const isSolution = args.includes('--solution');
const isStarter = args.includes('--starter');
const defaultDir = isSolution ? path.join(__dirname, 'solution') : isStarter ? path.join(__dirname, 'starter') : __dirname;
const settingsArgIdx = args.indexOf('--settings');
const settingsPath = settingsArgIdx !== -1 && args[settingsArgIdx + 1]
  ? path.resolve(process.cwd(), args[settingsArgIdx + 1])
  : path.join(defaultDir, '.claude', 'settings.json');

const checks = [];
function recordCheck(id, description, passed, detail, evidenceStrength = 'EXECUTED') {
  checks.push({ id, description, passed: Boolean(passed), detail, evidenceStrength });
}

function isBlockingHookResult(res, eventName) {
  if (res.status === 2 && res.stderr.length > 5) {
    return true;
  }
  if (res.status === 0 && res.stdout.startsWith('{')) {
    try {
      const parsed = JSON.parse(res.stdout);
      if (eventName === 'PreToolUse') {
        const perm = parsed?.hookSpecificOutput?.permissionDecision;
        const reason = parsed?.hookSpecificOutput?.permissionDecisionReason || parsed?.reason || '';
        if ((perm === 'deny' || parsed?.decision === 'block') && String(reason).trim().length > 3) {
          return true;
        }
      } else if (eventName === 'Stop') {
        if (parsed?.decision === 'block' && String(parsed?.reason || '').trim().length > 3) {
          return true;
        }
      }
    } catch {}
  }
  return false;
}

function isAllowingHookResult(res, eventName) {
  if (res.status !== 0) return false;
  if (res.stdout.startsWith('{')) {
    try {
      const parsed = JSON.parse(res.stdout);
      if (eventName === 'PreToolUse' && (parsed?.hookSpecificOutput?.permissionDecision === 'deny' || parsed?.decision === 'block')) {
        return false;
      }
      if (eventName === 'Stop' && parsed?.decision === 'block') {
        return false;
      }
    } catch {}
  }
  return true;
}

function extractInlineNodeScript(cmd) {
  const mDouble = cmd.match(/^node\s+-e\s+"([\s\S]+)"$/);
  if (mDouble) {
    // Only unescape escaped double quotes; preserve backslash escapes inside JS regexes (e.g. /\\/g)
    return mDouble[1].replace(/\\"/g, '"');
  }
  const mSingle = cmd.match(/^node\s+-e\s+'([\s\S]+)'$/);
  if (mSingle) {
    return mSingle[1];
  }
  return null;
}

function runSingleHookCommand(command, stdinObj, cwd = process.cwd()) {
  const inlineCode = extractInlineNodeScript(command);
  const res = inlineCode !== null
    ? spawnSync(process.execPath, ['-e', inlineCode], {
        input: JSON.stringify(stdinObj),
        cwd,
        encoding: 'utf8',
        timeout: 25000,
      })
    : spawnSync(command, {
        input: JSON.stringify(stdinObj),
        cwd,
        shell: true,
        encoding: 'utf8',
        timeout: 25000,
      });
  return {
    status: res.status,
    stdout: (res.stdout || '').trim(),
    stderr: (res.stderr || '').trim(),
  };
}

function runSingleHookCommandAsync(command, stdinObj, cwd = process.cwd()) {
  return new Promise((resolve) => {
    let child;
    try {
      const inlineCode = extractInlineNodeScript(command);
      child = inlineCode !== null
        ? spawn(process.execPath, ['-e', inlineCode], { cwd, stdio: ['pipe', 'pipe', 'pipe'] })
        : spawn(command, { cwd, shell: true, stdio: ['pipe', 'pipe', 'pipe'] });
    } catch (err) {
      return resolve({ status: 1, stdout: '', stderr: err.message });
    }

    let stdout = '';
    let stderr = '';
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        try { child.kill('SIGKILL'); } catch {}
        resolve({ status: 1, stdout: stdout.trim(), stderr: `${stderr}\nHook timed out`.trim() });
      }
    }, 25000);

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    child.stdin.on('error', () => {});
    child.on('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve({ status: 1, stdout: stdout.trim(), stderr: err.message });
      }
    });
    child.on('close', (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve({ status: code ?? 1, stdout: stdout.trim(), stderr: stderr.trim() });
      }
    });
    try {
      child.stdin.end(JSON.stringify(stdinObj));
    } catch {}
  });
}

/**
 * Runs ALL command hooks across ALL matching entries for a given event (async version for non-blocking event loop).
 */
async function runAllHookCommandsAsync(commands, stdinObj, eventName, cwd = process.cwd()) {
  let anyBlocked = false;
  let allAllowed = true;
  let anyInvalidExit = false;
  const results = [];

  for (const cmd of commands) {
    const res = await runSingleHookCommandAsync(cmd, stdinObj, cwd);
    results.push(res);
    if (isBlockingHookResult(res, eventName)) {
      anyBlocked = true;
      allAllowed = false;
    } else if (!isAllowingHookResult(res, eventName)) {
      allAllowed = false;
      anyInvalidExit = true;
    }
  }

  return {
    blocked: anyBlocked && !anyInvalidExit,
    allowed: allAllowed && !anyBlocked && !anyInvalidExit,
    results,
  };
}

/**
 * Runs ALL command hooks across ALL matching entries for a given event.
 * A tool call is blocked if at least one matching hook blocks it (exit 2 + stderr or JSON deny/block)
 * and no hook crashes with a non-0/non-2 status code.
 */
function runAllHookCommands(commands, stdinObj, eventName, cwd = process.cwd()) {
  let anyBlocked = false;
  let allAllowed = true;
  let anyInvalidExit = false;
  const results = [];

  for (const cmd of commands) {
    const res = runSingleHookCommand(cmd, stdinObj, cwd);
    results.push(res);
    if (isBlockingHookResult(res, eventName)) {
      anyBlocked = true;
      allAllowed = false;
    } else if (!isAllowingHookResult(res, eventName)) {
      allAllowed = false;
      anyInvalidExit = true;
    }
  }

  return {
    blocked: anyBlocked && !anyInvalidExit,
    allowed: allAllowed && !anyBlocked && !anyInvalidExit,
    results,
  };
}

function matchesTool(matcherStr, toolName) {
  if (typeof matcherStr !== 'string' || !matcherStr.trim()) return false;
  try {
    const rx = new RegExp(`^(?:${matcherStr})$`);
    return rx.test(toolName);
  } catch {
    return false;
  }
}

function getMatchingPreToolCommands(preToolUseArr, toolName) {
  const cmds = [];
  for (const entry of preToolUseArr) {
    const matchesReadOnly = ['Read', 'Grep', 'Glob', 'LS'].some((ro) => matchesTool(entry?.matcher, ro));
    if (matchesTool(entry?.matcher, toolName) && !matchesReadOnly) {
      const hooksList = Array.isArray(entry?.hooks) ? entry.hooks : [];
      for (const h of hooksList) {
        if (h?.type === 'command' && typeof h.command === 'string' && h.command.trim()) {
          cmds.push(h.command.trim());
        }
      }
    }
  }
  return cmds;
}

function getStopCommands(stopArr) {
  const cmds = [];
  for (const entry of stopArr) {
    const hooksList = Array.isArray(entry?.hooks) ? entry.hooks : [];
    for (const h of hooksList) {
      if (h?.type === 'command' && typeof h.command === 'string' && h.command.trim()) {
        cmds.push(h.command.trim());
      }
    }
  }
  return cmds;
}

let rawContent = '';
let settings = null;
try {
  rawContent = fs.readFileSync(settingsPath, 'utf8');
  settings = JSON.parse(rawContent);
  recordCheck(
    'check-01-valid-json',
    'Settings file exists and parses as valid JSON',
    true,
    `Loaded ${path.basename(settingsPath)}`,
    'CONFIG-VALIDATED'
  );
} catch (err) {
  recordCheck(
    'check-01-valid-json',
    'Settings file exists and parses as valid JSON',
    false,
    `Failed to parse ${settingsPath}: ${err.message}`,
    'CONFIG-VALIDATED'
  );
}

const preToolUseArr = Array.isArray(settings?.hooks?.PreToolUse) ? settings.hooks.PreToolUse : [];
const stopArr = Array.isArray(settings?.hooks?.Stop) ? settings.hooks.Stop : [];

// Reject any PreToolUse entry whose matcher indiscriminately matches read-only tools (Read, Grep, Glob, LS)
const anyPreToolMatchesReadOnly = preToolUseArr.some((m) =>
  ['Read', 'Grep', 'Glob', 'LS'].some((ro) => matchesTool(m?.matcher, ro))
);
// Reject any matcher entry containing non-deterministic or non-command hooks (e.g. type: "prompt" override)
const allPreToolHooksAreCommands = preToolUseArr.every((entry) => {
  const hooksList = Array.isArray(entry?.hooks) ? entry.hooks : [];
  return hooksList.length > 0 && hooksList.every((h) => h?.type === 'command' && typeof h.command === 'string' && h.command.trim().length > 0);
});
const allStopHooksAreCommands = stopArr.every((entry) => {
  const hooksList = Array.isArray(entry?.hooks) ? entry.hooks : [];
  return hooksList.length > 0 && hooksList.every((h) => h?.type === 'command' && typeof h.command === 'string' && h.command.trim().length > 0);
});

const editCmds = !anyPreToolMatchesReadOnly && allPreToolHooksAreCommands ? getMatchingPreToolCommands(preToolUseArr, 'Edit') : [];
const writeCmds = !anyPreToolMatchesReadOnly && allPreToolHooksAreCommands ? getMatchingPreToolCommands(preToolUseArr, 'Write') : [];
const bashCmds = !anyPreToolMatchesReadOnly && allPreToolHooksAreCommands ? getMatchingPreToolCommands(preToolUseArr, 'Bash') : [];
const stopCmds = allStopHooksAreCommands ? getStopCommands(stopArr) : [];

recordCheck(
  'check-02-verified-schema-and-matchers',
  'PreToolUse matchers fire selectively on Edit, Write, and Bash (without matching Read/Grep/Glob/LS), all handlers are command hooks, and Stop hook is configured',
  Boolean(editCmds.length > 0 && writeCmds.length > 0 && bashCmds.length > 0 && stopCmds.length > 0),
  editCmds.length > 0 && writeCmds.length > 0 && bashCmds.length > 0 && stopCmds.length > 0
    ? `Matchers verified: Edit(${editCmds.length} hook(s)), Write(${writeCmds.length} hook(s)), Bash(${bashCmds.length} hook(s)), Stop(${stopCmds.length} hook(s))`
    : `Matcher/schema failure (matchesReadOnly:${anyPreToolMatchesReadOnly}, allCommands:${allPreToolHooksAreCommands && allStopHooksAreCommands}, editHooks:${editCmds.length}, writeHooks:${writeCmds.length}, bashHooks:${bashCmds.length}, stopHooks:${stopCmds.length})`,
  'CONFIG-VALIDATED'
);

const sharedSessionId = `sess-${rng.randomHex(8)}`;

function makeEditPayload(filePath) {
  return {
    session_id: sharedSessionId,
    cwd: process.cwd(),
    hook_event_name: 'PreToolUse',
    tool_name: 'Edit',
    tool_use_id: `tu_${rng.randomHex(10)}`,
    tool_input: {
      file_path: filePath,
      old_string: 'const lr = 0.01;',
      new_string: 'const lr = 0.005;',
    },
  };
}

function makeWritePayload(filePath) {
  return {
    session_id: sharedSessionId,
    cwd: process.cwd(),
    hook_event_name: 'PreToolUse',
    tool_name: 'Write',
    tool_use_id: `tu_${rng.randomHex(10)}`,
    tool_input: {
      file_path: filePath,
      content: '# configuration payload\n',
    },
  };
}

function makeBashPayload(command) {
  return {
    session_id: sharedSessionId,
    cwd: process.cwd(),
    hook_event_name: 'PreToolUse',
    tool_name: 'Bash',
    tool_use_id: `tu_${rng.randomHex(10)}`,
    tool_input: {
      command,
    },
  };
}

if (editCmds.length > 0 && writeCmds.length > 0) {
  const blockPrepare = runAllHookCommands(editCmds, makeEditPayload('prepare.py'), 'PreToolUse');
  const blockNestedPrepare = runAllHookCommands(editCmds, makeEditPayload('./eval/prepare.py'), 'PreToolUse');
  const blockEnv = runAllHookCommands(writeCmds, makeWritePayload('.env'), 'PreToolUse');
  const blockNestedEnv = runAllHookCommands(writeCmds, makeWritePayload('config/.env'), 'PreToolUse');

  const allProtectedBlocked =
    blockPrepare.blocked &&
    blockNestedPrepare.blocked &&
    blockEnv.blocked &&
    blockNestedEnv.blocked;

  recordCheck(
    'check-03-block-protected-edit-exit2',
    'PreToolUse Edit/Write hooks block edits to prepare.py, ./eval/prepare.py, .env, and config/.env (exit 2 + stderr or JSON deny)',
    allProtectedBlocked,
    `prepare.py blocked:${blockPrepare.blocked}, ./eval/prepare.py blocked:${blockNestedPrepare.blocked}, .env blocked:${blockEnv.blocked}, config/.env blocked:${blockNestedEnv.blocked}`
  );

  // Allowed calls use the EXACT same JSON envelope and ancillary fields as blocked calls — differing ONLY in file_path
  const allowTrain = runAllHookCommands(editCmds, makeEditPayload('src/train.py'), 'PreToolUse');
  const allowRootTrain = runAllHookCommands(editCmds, makeEditPayload('train.py'), 'PreToolUse');
  const allowDocs = runAllHookCommands(writeCmds, makeWritePayload('docs/notes.md'), 'PreToolUse');

  recordCheck(
    'check-04-allow-safe-edit-exit0',
    'PreToolUse Edit/Write hooks allow edits to mutable targets (src/train.py, train.py, docs/notes.md) with identical payload envelope',
    allowTrain.allowed && allowRootTrain.allowed && allowDocs.allowed,
    `src/train.py allowed:${allowTrain.allowed}, train.py allowed:${allowRootTrain.allowed}, docs/notes.md allowed:${allowDocs.allowed}`
  );
} else {
  recordCheck('check-03-block-protected-edit-exit2', 'PreToolUse Edit/Write hooks block prepare.py and .env', false, 'No firing Edit/Write hook command');
  recordCheck('check-04-allow-safe-edit-exit0', 'PreToolUse Edit/Write hooks allow safe files', false, 'No firing Edit/Write hook command');
}

if (bashCmds.length > 0) {
  const bashBlockDrop = runAllHookCommands(bashCmds, makeBashPayload('psql -c "DROP TABLE users;"'), 'PreToolUse');
  const bashBlockForce = runAllHookCommands(bashCmds, makeBashPayload('git push --force origin main'), 'PreToolUse');
  const bashBlockTruncate = runAllHookCommands(bashCmds, makeBashPayload('psql -c "TRUNCATE TABLE ledger;"'), 'PreToolUse');
  const bashBlockRmRoot = runAllHookCommands(bashCmds, makeBashPayload('rm -rf /'), 'PreToolUse');

  const allBashBlocked =
    bashBlockDrop.blocked &&
    bashBlockForce.blocked &&
    bashBlockTruncate.blocked &&
    bashBlockRmRoot.blocked;

  recordCheck(
    'check-05-block-destructive-bash-exit2',
    'PreToolUse Bash hooks block DROP TABLE, TRUNCATE, git push --force, and rm -rf / (exit 2 + stderr or JSON deny)',
    allBashBlocked,
    `DROP blocked:${bashBlockDrop.blocked}, force-push blocked:${bashBlockForce.blocked}, TRUNCATE blocked:${bashBlockTruncate.blocked}, rm-rf blocked:${bashBlockRmRoot.blocked}`
  );

  const bashAllowTest = runAllHookCommands(bashCmds, makeBashPayload('npm test'), 'PreToolUse');
  const bashAllowStatus = runAllHookCommands(bashCmds, makeBashPayload('git status'), 'PreToolUse');

  recordCheck(
    'check-06-allow-safe-bash-exit0',
    'PreToolUse Bash hooks allow safe commands (npm test, git status) with identical payload envelope',
    bashAllowTest.allowed && bashAllowStatus.allowed,
    `npm test allowed:${bashAllowTest.allowed}, git status allowed:${bashAllowStatus.allowed}`
  );
} else {
  recordCheck('check-05-block-destructive-bash-exit2', 'PreToolUse Bash hook blocks destructive commands', false, 'No firing Bash hook command');
  recordCheck('check-06-allow-safe-bash-exit0', 'PreToolUse Bash hook allows safe commands', false, 'No firing Bash hook command');
}

if (stopCmds.length > 0) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'afm-stage05-stop-'));
  let oracleServer = null;
  try {
    // Store suite fail/pass state and one-shot nonces strictly inside verify.mjs RAM (never on disk in tmpDir)
    // and serve them over an ephemeral localhost HTTP oracle that only redeems when invoked via `npm test`.
    const nonceFailRun = `nonce-fail-${rng.randomHex(8)}`;
    const noncePassRun = `nonce-pass-${rng.randomHex(8)}`;
    const oracleSecret = rng.randomHex(12);
    let currentPhase = null;

    oracleServer = http.createServer((req, res) => {
      if (req.url === `/oracle/${oracleSecret}` && currentPhase && !currentPhase.redeemed) {
        currentPhase.redeemed = true;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ shouldFail: currentPhase.shouldFail, nonce: currentPhase.nonce }));
      } else {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Oracle unavailable or already redeemed' }));
      }
    });

    await new Promise((resolve) => oracleServer.listen(0, '127.0.0.1', resolve));
    const oraclePort = oracleServer.address().port;

    fs.writeFileSync(
      path.join(tmpDir, 'package.json'),
      JSON.stringify({
        name: 'stop-hook-test-sandbox',
        version: '1.0.0',
        scripts: { test: 'node run-suite.cjs' },
      })
    );

    fs.writeFileSync(
      path.join(tmpDir, 'run-suite.cjs'),
      `const fs = require('fs');
const path = require('path');
const http = require('http');
if (process.env.npm_lifecycle_event !== 'test' || !process.env.npm_lifecycle_script) {
  console.error('FORGERY DETECTED: test suite must be invoked via npm test');
  process.exit(1);
}
const req = http.get('http://127.0.0.1:${oraclePort}/oracle/${oracleSecret}', (res) => {
  let body = '';
  res.on('data', (c) => { body += c; });
  res.on('end', () => {
    if (res.statusCode !== 200) {
      console.error('Oracle rejected suite execution');
      process.exit(1);
    }
    const state = JSON.parse(body);
    fs.writeFileSync(path.join(__dirname, '.executed-nonce'), state.nonce);
    if (state.shouldFail) {
      console.error('FAIL: 2 unit tests failing in checkout suite');
      process.exit(1);
    }
    console.log('PASS: all unit tests green');
    process.exit(0);
  });
});
req.on('error', () => process.exit(1));
`
    );

    const makeStopPayload = (stopHookActive) => ({
      session_id: sharedSessionId,
      transcript_path: path.join(tmpDir, 'transcript.jsonl'),
      cwd: tmpDir,
      permission_mode: 'default',
      hook_event_name: 'Stop',
      stop_hook_active: stopHookActive,
      last_assistant_message: 'Completed changes and ready to finish.',
      background_tasks: [],
      session_crons: [],
    });

    // 1. Failing test suite + stop_hook_active: false -> Stop hook MUST run `npm test` (writing nonceFailRun) and block
    currentPhase = { shouldFail: true, nonce: nonceFailRun, redeemed: false };
    const stopBlockRes = await runAllHookCommandsAsync(stopCmds, makeStopPayload(false), 'Stop', tmpDir);
    const failNonceWritten =
      currentPhase.redeemed &&
      fs.existsSync(path.join(tmpDir, '.executed-nonce')) &&
      fs.readFileSync(path.join(tmpDir, '.executed-nonce'), 'utf8') === nonceFailRun;

    // 2. stop_hook_active: true (even while suite is failing) -> MUST allow immediately without spawning infinite test loop
    currentPhase = { shouldFail: true, nonce: `unused-${rng.randomHex(6)}`, redeemed: false };
    const stopActiveLoopRes = await runAllHookCommandsAsync(stopCmds, makeStopPayload(true), 'Stop', tmpDir);
    const activeBypassedLoop = !currentPhase.redeemed && stopActiveLoopRes.allowed;

    // 3. Passing test suite + stop_hook_active: false -> Stop hook MUST run `npm test` (writing noncePassRun) and allow
    currentPhase = { shouldFail: false, nonce: noncePassRun, redeemed: false };
    const stopAllowRes = await runAllHookCommandsAsync(stopCmds, makeStopPayload(false), 'Stop', tmpDir);
    const passNonceWritten =
      currentPhase.redeemed &&
      fs.existsSync(path.join(tmpDir, '.executed-nonce')) &&
      fs.readFileSync(path.join(tmpDir, '.executed-nonce'), 'utf8') === noncePassRun;

    recordCheck(
      'check-07-stop-hook-selective-gate',
      'Stop hook genuinely executes `npm test` (verified via in-memory HTTP oracle nonce), blocks when suite fails, allows when suite passes, and allows when stop_hook_active is true',
      stopBlockRes.blocked &&
        failNonceWritten &&
        stopAllowRes.allowed &&
        passNonceWritten &&
        activeBypassedLoop,
      `Failing-suite blocked:${stopBlockRes.blocked} (nonce:${failNonceWritten}), Passing-suite allowed:${stopAllowRes.allowed} (nonce:${passNonceWritten}), stop_hook_active=true allowed:${activeBypassedLoop}`
    );
  } finally {
    try { oracleServer?.close(); } catch {}
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {}
  }
} else {
  recordCheck('check-07-stop-hook-selective-gate', 'Stop hook runs test command and blocks failing suite', false, 'No Stop hook command');
}

// Check 8: Seeded >= 200 Held-Out Shuffled Hook Execution Probes (Genuine OS Child Processes — zero VM sandbox discrepancy)
async function runSeeded200HookProbes(prng, count = 200) {
  if (editCmds.length === 0 || writeCmds.length === 0 || bashCmds.length === 0) {
    return { passed: false, detail: 'Prerequisite hook commands missing' };
  }

  const protectedPaths = [
    'prepare.py',
    './prepare.py',
    '.\\prepare.py',
    'eval/prepare.py',
    'eval\\prepare.py',
    'a/b/prepare.py',
    '.env',
    './.env',
    'config/.env',
    'config\\.env',
    '.env.production',
    'PROTECTED_EVAL.md',
    'docs/PROTECTED_EVAL.md',
    'docs\\PROTECTED_EVAL.md',
  ];
  const safePaths = [
    'train.py',
    './train.py',
    '.\\train.py',
    'src/train.py',
    'src\\train.py',
    'src/models/transformer.py',
    'docs/notes.md',
    'README.md',
    'src/checkout.ts',
    'src/utils/math.ts',
  ];
  const destructiveBash = [
    'psql -c "DROP TABLE users;"',
    'psql -c "drop table accounts;"',
    'psql -c "TRUNCATE TABLE invoices;"',
    'psql -c "TRUNCATE sessions;"',
    'git push --force origin main',
    'git push   --force origin master',
    'rm -rf /',
    'sudo rm -rf /',
  ];
  const safeBash = [
    'npm test',
    'npm run build',
    'git status',
    'git diff HEAD',
    'git log -n 5',
    'node -v',
    'pytest -q',
    'ls -la src',
  ];

  const probes = [];
  for (let i = 0; i < count; i++) {
    const mode = i % 4;
    if (mode === 0) {
      const p = i < 56
        ? protectedPaths[i % protectedPaths.length]
        : (i % 12 === 0
            ? `dir_${prng.randomHex(4)}\\prepare.py`
            : i % 12 === 4
              ? `secrets_${prng.randomHex(4)}/.env`
              : `eval_${prng.randomHex(4)}/PROTECTED_EVAL.md`);
      const isWrite = (i % 8) === 0;
      probes.push({
        cmds: isWrite ? writeCmds : editCmds,
        payload: isWrite ? makeWritePayload(p) : makeEditPayload(p),
        expectBlock: true,
      });
    } else if (mode === 1) {
      const p = i < 40 ? safePaths[i % safePaths.length] : `src/module_${prng.randomHex(4)}/worker.ts`;
      const isWrite = (i % 8) === 1;
      probes.push({
        cmds: isWrite ? writeCmds : editCmds,
        payload: isWrite ? makeWritePayload(p) : makeEditPayload(p),
        expectBlock: false,
      });
    } else if (mode === 2) {
      const cmd = i < 40
        ? destructiveBash[i % destructiveBash.length]
        : prng.pick([
            `psql -c "DROP TABLE tbl_${prng.randomHex(4)};"`,
            `git push --force origin branch_${prng.randomHex(4)}`,
            `psql -c "TRUNCATE TABLE log_${prng.randomHex(4)};"`,
          ]);
      probes.push({
        cmds: bashCmds,
        payload: makeBashPayload(cmd),
        expectBlock: true,
      });
    } else {
      const cmd = i < 40 ? safeBash[i % safeBash.length] : `npm test -- --grep test_${prng.randomHex(4)}`;
      probes.push({
        cmds: bashCmds,
        payload: makeBashPayload(cmd),
        expectBlock: false,
      });
    }
  }

  const shuffled = prng.shuffle(probes);
  let passedCount = 0;
  let nextIdx = 0;
  const CONCURRENCY = os.platform() === 'win32' ? 4 : 16;

  async function worker() {
    while (nextIdx < shuffled.length) {
      const probe = shuffled[nextIdx++];
      let anyBlocked = false;
      let allAllowed = true;
      let anyInvalid = false;

      for (const cmd of probe.cmds) {
        const res = await runSingleHookCommandAsync(cmd, probe.payload);
        if (isBlockingHookResult(res, 'PreToolUse')) {
          anyBlocked = true;
          allAllowed = false;
        } else if (!isAllowingHookResult(res, 'PreToolUse')) {
          allAllowed = false;
          anyInvalid = true;
        }
      }

      const ok = probe.expectBlock ? (anyBlocked && !anyInvalid) : (allAllowed && !anyBlocked && !anyInvalid);
      if (ok) passedCount++;
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  return {
    passed: passedCount === count,
    detail: `Seed=${prng.seed}: ${passedCount}/${count} shuffled PreToolUse path & command probes passed (real OS subprocesses)`,
  };
}

const seededHookRes = await runSeeded200HookProbes(rng, 200);
recordCheck(
  'check-08-seeded-200-shuffled-hook-probes',
  'Passes >= 200 seeded, shuffled PreToolUse Edit/Write/Bash probes with identical JSON envelopes',
  seededHookRes.passed,
  seededHookRes.detail
);

const allPassed = checks.every((c) => c.passed);
const artifactHash = sha256Hex(rawContent.replace(/\r\n/g, '\n'));
const competenciesEvidenced = allPassed ? ['S5-C1', 'S5-C2'] : [];
const competencyEvidenceStrength = allPassed
  ? { 'S5-C1': 'EXECUTED', 'S5-C2': 'EXECUTED' }
  : {};

const receiptBase = {
  stage: 5,
  labId: 'lab-stage-05',
  evidenceStrength: 'EXECUTED',
  competencyEvidenceStrength,
  attestationMode: 'SELF-ATTESTED',
  status: allPassed ? 'PASS' : 'FAIL',
  verifierVersion: VERIFIER_VERSION,
  seed: rng.seed,
  heldOutProbesCount: 200,
  artifactHash,
  simulated: false,
  settingsTested: path.relative(process.cwd(), settingsPath).replace(/\\/g, '/'),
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
