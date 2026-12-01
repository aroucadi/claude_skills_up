#!/usr/bin/env node
/**
 * Stage 6 Attempt-First Task: Run unaudited agent proposals against the Stage 6 Capstone Verifier.
 */
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log('================================================================');
console.log('STAGE 6 LAB — ATTEMPTING PRODUCTION ROLLOUT WITHOUT CAPSTONE GATE');
console.log('================================================================\n');

const res = spawnSync(process.execPath, [path.join(__dirname, 'verify.mjs'), '--starter'], {
  encoding: 'utf8',
});
console.log('Verifier result on Stage 6 starter:');
console.log(res.stdout);
process.exit(1);
