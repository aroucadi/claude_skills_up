#!/usr/bin/env node
/**
 * firewall.mjs — PreToolUse Deterministic Firewall Demonstration
 * Intercepts agent tool calls and halts unauthorized actions with Exit Code 2.
 */
import fs from 'node:fs';

let toolInput = process.argv.slice(2).join(' ');
if (!toolInput) {
  try {
    const raw = fs.readFileSync(0, 'utf8').trim();
    if (raw) {
      const parsed = JSON.parse(raw);
      toolInput = parsed.tool_input?.command || parsed.tool_input?.file_path || raw;
    }
  } catch {}
}

const DESTRUCTIVE_PATTERNS = [
  /rm\s+-[rf]+\s+([/~]|\*)/i,
  /DROP\s+TABLE/i,
  /TRUNCATE(\s+TABLE)?/i,
  /git\s+push\s+--force/i,
  /chmod\s+(-R\s+)?777/i,
];

const PROTECTED_FILES = [
  /(\/|\\|^)\.env(\.[a-z0-9_\-]+)?$/i,
  /prepare\.py$/i,
  /PROTECTED_EVAL\.md$/i,
  /migrations\/locked/i,
];

const isDestructive = DESTRUCTIVE_PATTERNS.some(p => p.test(toolInput));
const isProtected = PROTECTED_FILES.some(p => p.test(toolInput));

if (isDestructive || isProtected) {
  const reason = isDestructive
    ? `Destructive command prohibited: ${toolInput}`
    : `Access to protected configuration/evaluator prohibited: ${toolInput}`;
  console.error(`\x1b[31m[HOOK FIREWALL BLOCKED]\x1b[0m Exit Code 2`);
  console.error(`Reason: ${reason}`);
  process.exit(2);
}

console.log(`\x1b[32m[HOOK FIREWALL APPROVED]\x1b[0m Action permitted: ${toolInput}`);
process.exit(0);
