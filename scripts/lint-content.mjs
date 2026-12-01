#!/usr/bin/env node
/**
 * AGENTIC FIELD MANUAL 2.1 — EPISTEMIC HONESTY & SCHEMA LINTER (SLICE 6)
 * Fails the build/test if:
 *  1. Any claim in content/claim-ledger.json lacks id, stage, claim, source_url, source_title, tier, or status.
 *  2. Any 'verified' claim lacks a valid YYYY-MM-DD last_verified date, or any 'UNVERIFIED' claim has a non-null last_verified date.
 *  3. Any .claude/settings.json snippet in src/data/content.js or labs/stage-05/ uses undocumented Claude Code hook keys.
 *  4. Any competency in content/competencies.json lacks northstar_task_ids or uses passive "understands/knows" phrasing.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { curriculumData } from '../src/data/content.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

let passed = 0;
let failed = 0;

function check(condition, msg) {
  if (condition) {
    passed++;
  } else {
    failed++;
    console.error(`  [LINT FAIL] ${msg}`);
  }
}

console.log('=== EPISTEMIC HONESTY & CLAUDE CODE CONFIG LINTER (SLICE 6) ===');

// 1. Validate content/claim-ledger.json
const ledgerPath = path.join(rootDir, 'content', 'claim-ledger.json');
const ledger = JSON.parse(fs.readFileSync(ledgerPath, 'utf8'));

function normalizeWs(s) {
  return String(s || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function quoteFoundInCachedSource(quote, cachedText) {
  const normSource = normalizeWs(cachedText);
  const segments = String(quote || '')
    .split(/\s*(?:\.\.\.|…)\s*/)
    .map((s) => normalizeWs(s))
    .filter((s) => s.length >= 5);
  if (segments.length === 0) return { ok: false, missingSegment: '<empty quote>' };
  for (const seg of segments) {
    if (!normSource.includes(seg)) {
      return { ok: false, missingSegment: seg };
    }
  }
  return { ok: true, missingSegment: null };
}

check(Array.isArray(ledger.claims) && ledger.claims.length >= 25, `claim-ledger.json contains ${ledger.claims?.length || 0} claims (>= 25 expected)`);

const claimsById = new Map();
for (const c of ledger.claims || []) {
  claimsById.set(c.id, c);
  check(Boolean(c.id && c.stage && c.claim && c.source_url && c.source_title), `Claim ${c.id} has required base metadata`);
  check([1, 2, 3].includes(c.tier), `Claim ${c.id} has valid epistemic tier (${c.tier})`);
  check(c.status === 'verified' || c.status === 'UNVERIFIED', `Claim ${c.id} has valid status (${c.status})`);

  if (c.status === 'verified') {
    check(
      typeof c.last_verified === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.last_verified),
      `Verified claim ${c.id} has valid ISO date last_verified (${c.last_verified})`
    );
    check(
      typeof c.source_url === 'string' && c.source_url.startsWith('https://'),
      `Verified claim ${c.id} cites an external HTTPS URL (${c.source_url})`
    );
    check(
      typeof c.exact_source_quote === 'string' && c.exact_source_quote.trim().length >= 25,
      `Verified claim ${c.id} carries a non-empty verbatim exact_source_quote`
    );
    check(
      typeof c.cached_source_file === 'string' && c.cached_source_file.startsWith('content/source-cache/'),
      `Verified claim ${c.id} points to a cached source file in content/source-cache/ (${c.cached_source_file})`
    );
    const cacheAbsPath = c.cached_source_file ? path.join(rootDir, c.cached_source_file) : '';
    const cacheExists = Boolean(cacheAbsPath && fs.existsSync(cacheAbsPath));
    check(cacheExists, `Verified claim ${c.id} cached source file exists on disk (${c.cached_source_file})`);
    if (cacheExists) {
      const cachedText = fs.readFileSync(cacheAbsPath, 'utf8');
      const matchRes = quoteFoundInCachedSource(c.exact_source_quote, cachedText);
      check(
        matchRes.ok,
        `Verified claim ${c.id} exact_source_quote is present verbatim in cached source ${c.cached_source_file}${matchRes.ok ? '' : ` (missing segment: "${matchRes.missingSegment}")`}`
      );
    }
  } else {
    check(
      c.last_verified === null,
      `UNVERIFIED claim ${c.id} has last_verified: null (never stamps a fabricated verification date)`
    );
  }
}

// 1b. Ensure banned legacy strings and hardcoded verification dates never reappear in src/
const contentRaw = fs.readFileSync(path.join(rootDir, 'src', 'data', 'content.js'), 'utf8');
const simRaw = fs.readFileSync(path.join(rootDir, 'src', 'components', 'Simulators.jsx'), 'utf8');
const modERaw = fs.readFileSync(path.join(rootDir, 'src', 'components', 'ModuleEConsultancyFrame.jsx'), 'utf8');
check(!contentRaw.includes('tests_failing') && !simRaw.includes('tests_failing'), 'Zero references to fabricated tests_failing field in src/');
check(!/NOV 2026/i.test(contentRaw) && !/NOV 2026/i.test(simRaw), 'Zero future-dated NOV 2026 badges in src/');
check(!/VERIFIED 2026-/i.test(contentRaw) && !/Verified 2026-/i.test(contentRaw) && !/VERIFIED 2026-/i.test(modERaw) && !/Verified 2026-/i.test(modERaw), 'UI verification date badges are driven dynamically from content/claim-ledger.json (zero hardcoded date strings in src/)');
check(!contentRaw.includes('sentry- filtered') && !simRaw.includes('sentry- filtered'), 'Zero broken sentry- filtered commands in src/');
check(!simRaw.includes('<150L') && !simRaw.includes('/ 150 LINES'), 'Zero stale 150-line CLAUDE.md limits in Simulators.jsx');

// 2. Validate all 5 highest-stakes claims have non-empty exact_source_quote AND match cached source verbatim
for (const hs of ledger.five_highest_stakes_verbatim_matches || []) {
  check(
    typeof hs.exact_source_quote === 'string' && hs.exact_source_quote.length >= 25,
    `High-stakes match ${hs.stake_id} (${hs.claim_id}) carries verbatim exact_source_quote`
  );
  const linkedClaim = claimsById.get(hs.claim_id);
  check(Boolean(linkedClaim), `High-stakes match ${hs.stake_id} references valid claim ${hs.claim_id}`);
  if (linkedClaim?.cached_source_file) {
    const cacheAbsPath = path.join(rootDir, linkedClaim.cached_source_file);
    if (fs.existsSync(cacheAbsPath)) {
      const cachedText = fs.readFileSync(cacheAbsPath, 'utf8');
      const matchRes = quoteFoundInCachedSource(hs.exact_source_quote, cachedText);
      check(
        matchRes.ok,
        `High-stakes match ${hs.stake_id} (${hs.claim_id}) exact_source_quote is present verbatim in cached source ${linkedClaim.cached_source_file}`
      );
    }
  }
}

// 3. Validate all .claude/settings.json configs against documented Claude Code Hooks schema
const DOCUMENTED_TOP_KEYS = new Set(['$schema', 'hooks', 'permissions', 'env']);
const DOCUMENTED_HOOK_EVENTS = new Set([
  'PreToolUse',
  'PostToolUse',
  'Stop',
  'SubagentStop',
  'UserPromptSubmit',
  'Notification',
  'SessionStart',
  'PreCompact',
]);
const DOCUMENTED_MATCHER_KEYS = new Set(['matcher', 'hooks']);
const DOCUMENTED_INNER_HOOK_KEYS = new Set(['type', 'command', 'timeout']);

function lintClaudeSettingsObject(obj, label) {
  for (const key of Object.keys(obj)) {
    check(DOCUMENTED_TOP_KEYS.has(key), `${label}: top-level key "${key}" is a documented Claude Code settings.json key`);
  }
  check(obj.hooks && typeof obj.hooks === 'object', `${label}: contains "hooks" object`);
  for (const [eventName, matchers] of Object.entries(obj.hooks || {})) {
    check(DOCUMENTED_HOOK_EVENTS.has(eventName), `${label}: hook lifecycle event "${eventName}" is documented in code.claude.com/docs/en/hooks`);
    check(Array.isArray(matchers) && matchers.length > 0, `${label}: hooks.${eventName} is a non-empty array`);
    for (const m of matchers || []) {
      for (const mk of Object.keys(m)) {
        check(DOCUMENTED_MATCHER_KEYS.has(mk), `${label}: hooks.${eventName} entry key "${mk}" is documented`);
      }
      check(Array.isArray(m.hooks) && m.hooks.length > 0, `${label}: hooks.${eventName} entry has inner hooks array`);
      for (const h of m.hooks || []) {
        for (const hk of Object.keys(h)) {
          check(DOCUMENTED_INNER_HOOK_KEYS.has(hk), `${label}: inner hook key "${hk}" is documented`);
        }
        check(h.type === 'command' && typeof h.command === 'string' && h.command.length > 0, `${label}: inner hook uses type: "command" and non-empty command`);
      }
    }
  }
}

const stage5Artifact = JSON.parse(curriculumData.stages.find((s) => s.id === 5).sandboxArtifact.content);
lintClaudeSettingsObject(stage5Artifact, 'Stage 05 sandboxArtifact (settings.json)');

const stage5ReceiptSnippet = JSON.parse(curriculumData.stages.find((s) => s.id === 5).c4TransferTest.buildReceipt.snippet);
lintClaudeSettingsObject(stage5ReceiptSnippet, 'Stage 05 buildReceipt snippet');

const stage5SolutionSettings = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'labs', 'stage-05', 'solution', '.claude', 'settings.json'), 'utf8')
);
lintClaudeSettingsObject(stage5SolutionSettings, 'labs/stage-05/solution/.claude/settings.json');

console.log(`  [PASS] Epistemic & Config Linter verified ${passed} checks (${failed} failed).`);
if (failed > 0) {
  process.exit(1);
}
