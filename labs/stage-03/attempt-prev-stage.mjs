#!/usr/bin/env node
/**
 * Stage 3 Attempt-First Task: Run Stage 2 single-session tools against a multi-experiment loop task.
 */
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log('================================================================');
console.log('STAGE 3 LAB — ATTEMPTING MULTI-SESSION RUN WITH STAGE 2 TOOLS');
console.log('================================================================\n');

const res = spawnSync(process.execPath, [path.join(__dirname, 'verify.mjs'), '--starter'], {
  encoding: 'utf8',
});
console.log('Verifier result on Stage 3 starter (without git ratchet or external state):');
console.log(res.stdout);
process.exit(1);
