#!/usr/bin/env node
/**
 * Stage 2 Attempt-First Task: Run the Stage 1 single-prompt approach (bloated CLAUDE.md + raw dump tool)
 * against the Stage 2 context & tool verifier.
 */
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log('================================================================');
console.log('STAGE 2 LAB — ATTEMPTING REPO ONBOARDING WITH STAGE 1 SINGLE PROMPT');
console.log('================================================================\n');

const res = spawnSync(process.execPath, [path.join(__dirname, 'verify.mjs'), '--starter'], {
  encoding: 'utf8',
});
console.log('Verifier result on Stage 2 starter (Stage 1 single-prompt approach):');
console.log(res.stdout);
process.exit(1);
