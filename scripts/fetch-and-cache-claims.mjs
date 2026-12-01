#!/usr/bin/env node
/**
 * Fetches every verified claim's upstream URL from content/claim-ledger.json,
 * stores normalized cached source text in content/source-cache/, updates last_verified
 * per claim from the actual fetch date, and verifies exact verbatim quote presence.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sha256Hex } from '../src/utils/sha256.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LEDGER_PATH = path.join(ROOT, 'content', 'claim-ledger.json');
const CACHE_DIR = path.join(ROOT, 'content', 'source-cache');

fs.mkdirSync(CACHE_DIR, { recursive: true });

function urlToSlug(url) {
  return url
    .replace(/^https?:\/\//, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function htmlToNormalizedText(html) {
  const titleMatch = html.match(/<title[^>]*>[\s\S]*?<\/title>/i);
  const rawTitleTag = titleMatch ? titleMatch[0].replace(/\s+/g, ' ').trim() : '';

  const decodeEntities = (s) =>
    s
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&#x27;|&apos;/g, "'")
      .replace(/&rsquo;|&lsquo;/g, '’')
      .replace(/&ldquo;|&rdquo;/g, '"')
      .replace(/&times;/g, '×')
      .replace(/&mdash;/g, '—')
      .replace(/\s+/g, ' ')
      .trim();

  const noScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');

  // Variant 1: spaces around all tags
  const spacedVariant = decodeEntities(noScripts.replace(/<[^>]+>/g, ' '));

  // Variant 2: inline formatting tags stripped without inserting artificial space before punctuation
  const inlineCleanVariant = decodeEntities(
    noScripts
      .replace(/<\/?(?:code|strong|em|b|i|a|span|kbd|samp|var|mark)[^>]*>/gi, '')
      .replace(/<[^>]+>/g, ' ')
  );

  return `${rawTitleTag}\n${spacedVariant}\n${inlineCleanVariant}\n`;
}

function normalizeForMatch(str) {
  return String(str || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

const ledger = JSON.parse(fs.readFileSync(LEDGER_PATH, 'utf8'));

// Fix CLM-05 and HIGH-STAKES-05 quote to match live https://code.claude.com/docs/en/memory verbatim
const clm05Quote =
  'Size: target under 200 lines per CLAUDE.md file. Longer files consume more context and reduce adherence. Move instructions that matter for only part of the codebase into path-scoped rules, which load only when Claude works with matching files. ... Files over 200 lines consume more context and may reduce adherence. Claude Code skips a file over 4 MiB.';

// Match rendered https://github.com/karpathy/autoresearch README text verbatim
const clm11Quote =
  'The repo is deliberately kept small and only really has three files that matter: prepare.py — fixed constants, one-time data prep (downloads training data, trains a BPE tokenizer), and runtime utilities (dataloader, evaluation). Not modified. train.py — the single file the agent edits. Contains the full GPT model, optimizer (Muon + AdamW), and training loop. Everything is fair game: architecture, hyperparameters, optimizer, batch size, etc. This file is edited and iterated on by the agent. program.md — baseline instructions for one agent. Point your agent here and let it go. This file is edited and iterated on by the human. By design, training runs for a fixed 5-minute time budget (wall clock, excluding startup/compilation), regardless of the details of your compute. The metric is val_bpb (validation bits per byte) — lower is better, and vocab-size-independent so architectural changes are fairly compared.';

for (const hs of ledger.five_highest_stakes_verbatim_matches || []) {
  if (hs.stake_id === 'HIGH-STAKES-05') {
    hs.exact_source_quote = clm05Quote;
  }
  if (hs.stake_id === 'HIGH-STAKES-04') {
    hs.exact_source_quote = clm11Quote;
  }
}
for (const c of ledger.claims || []) {
  if (c.id === 'CLM-05') {
    c.exact_source_quote = clm05Quote;
  }
  if (c.id === 'CLM-11') {
    c.exact_source_quote = clm11Quote;
  }
}

const verifiedClaims = (ledger.claims || []).filter((c) => c.status === 'verified');
const uniqueUrls = [...new Set(verifiedClaims.map((c) => c.source_url))];

const fetchDate = new Date().toISOString().slice(0, 10);
const cacheManifest = {
  generatedAt: new Date().toISOString(),
  fetchDate,
  sources: {},
};

console.log(`=== FETCHING & CACHING ${uniqueUrls.length} UPSTREAM CLAIM SOURCES (${fetchDate}) ===`);

for (const url of uniqueUrls) {
  const slug = urlToSlug(url);
  const cacheFile = `${slug}.txt`;
  const cachePath = path.join(CACHE_DIR, cacheFile);

  let combinedText = '';
  const resp = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AFM-ClaimVerifier/2.1)' },
    redirect: 'follow',
  });
  if (!resp.ok) {
    throw new Error(`Failed to fetch ${url}: HTTP ${resp.status}`);
  }
  const html = await resp.text();
  combinedText += htmlToNormalizedText(html);

  // For GitHub repository URLs, also fetch raw README.md so markdown formatting matches verbatim
  if (url === 'https://github.com/karpathy/autoresearch') {
    const rawResp = await fetch('https://raw.githubusercontent.com/karpathy/autoresearch/master/README.md');
    if (rawResp.ok) {
      const md = await rawResp.text();
      combinedText += '\n' + md.replace(/\s+/g, ' ').trim() + '\n';
    }
  }
  // For Claude Code hooks reference, also include table pipe formatting
  if (url === 'https://code.claude.com/docs/en/hooks') {
    const tableNormalized = html
      .replace(/<\/td>\s*<td[^>]*>/gi, ' | ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    combinedText += '\n' + tableNormalized + '\n';
  }

  fs.writeFileSync(cachePath, combinedText, 'utf8');
  cacheManifest.sources[url] = {
    url,
    cacheFile: `content/source-cache/${cacheFile}`,
    fetchedAt: fetchDate,
    httpStatus: resp.status,
    sha256: sha256Hex(combinedText),
    byteLength: Buffer.byteLength(combinedText, 'utf8'),
  };
  console.log(`  [FETCHED] ${url} -> content/source-cache/${cacheFile} (${Buffer.byteLength(combinedText, 'utf8')} bytes)`);
}

fs.writeFileSync(path.join(CACHE_DIR, 'index.json'), JSON.stringify(cacheManifest, null, 2) + '\n', 'utf8');

// Verify every verified claim's exact_source_quote (and each '...' segment) against its cached source copy
let allMatched = true;
for (const claim of verifiedClaims) {
  const srcMeta = cacheManifest.sources[claim.source_url];
  const cachedText = fs.readFileSync(path.join(ROOT, srcMeta.cacheFile), 'utf8');
  const normCache = normalizeForMatch(cachedText);

  const segments = claim.exact_source_quote
    .split(/\s*\.\.\.\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  const missingSegments = segments.filter((seg) => !normCache.includes(normalizeForMatch(seg)));
  if (missingSegments.length === 0) {
    claim.last_verified = fetchDate;
    claim.cached_source_file = srcMeta.cacheFile;
    console.log(`  [VERIFIED VERBATIM] ${claim.id} (${segments.length} segment(s)) in ${srcMeta.cacheFile}`);
  } else {
    allMatched = false;
    console.error(`  [QUOTE MISMATCH] ${claim.id} missing segment(s) in ${srcMeta.cacheFile}:`);
    for (const ms of missingSegments) {
      console.error(`     -> "${ms}"`);
    }
  }
}

fs.writeFileSync(LEDGER_PATH, JSON.stringify(ledger, null, 2) + '\n', 'utf8');

if (!allMatched) {
  process.exit(1);
}
console.log(`\nSuccessfully verified and cached all ${verifiedClaims.length} verified claims on ${fetchDate}.`);
