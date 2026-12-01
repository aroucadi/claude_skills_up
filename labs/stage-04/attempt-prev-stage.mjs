#!/usr/bin/env node
/**
 * Stage 4 Attempt-First Task: Run Stage 3 single-agent loop against a 10-subsystem audit & production deploy graph.
 */
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log('================================================================');
console.log('STAGE 4 LAB — ATTEMPTING MULTI-SUBSYSTEM AUDIT WITH STAGE 3 LOOP');
console.log('================================================================\n');

const res = spawnSync(process.execPath, [path.join(__dirname, 'verify.mjs'), '--starter'], {
  encoding: 'utf8',
});
console.log('Verifier result on Stage 4 starter (unscoped subagent + no HITL checkpoint):');
console.log(res.stdout);
process.exit(1);
