#!/usr/bin/env node
/**
 * Stage 1 Attempt-First Task: Run the unedited starter contract against the Stage 1 structural parser.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const starterFile = path.join(__dirname, 'starter', 'prompt-contract.xml');

console.log('================================================================');
console.log('STAGE 1 LAB — ATTEMPTING TASK WITH CONVERSATIONAL PROSE STARTER');
console.log('================================================================\n');
console.log('Starter artifact (labs/stage-01/starter/prompt-contract.xml):');
console.log(fs.readFileSync(starterFile, 'utf8'));

const res = spawnSync(process.execPath, [path.join(__dirname, 'verify.mjs'), '--starter'], {
  encoding: 'utf8',
});
console.log('\nVerifier result on untouched starter:');
console.log(res.stdout);
process.exit(1);
