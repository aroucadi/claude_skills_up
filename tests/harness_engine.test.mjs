/**
 * @file harness_engine.test.mjs
 * Unit tests for FOUNDRY in-browser Harness Engine (src/utils/harnessEngine.js)
 * Tests OpenWorker primitives:
 * - Deterministic Exit Code 2 PreToolUse Interlocks
 * - Multi-model tool schema generators (Gemini, Anthropic, OpenAI)
 * - Circuit breaker turn limits
 * - Virtual filesystem read/write sandboxing
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateBrowserInterlock,
  evaluateTurnLimit,
  runHarnessStep,
  BROWSER_TOOL_SCHEMAS,
  getGeminiToolDeclarations,
  getAnthropicToolDeclarations,
  getOpenAIToolDeclarations,
  formatToolSchemasForProvider
} from '../src/utils/harnessEngine.js';

test('HarnessEngine: Tool schemas are defined and valid', () => {
  assert.equal(BROWSER_TOOL_SCHEMAS.length >= 3, true);
  const names = BROWSER_TOOL_SCHEMAS.map((t) => t.name);
  assert.ok(names.includes('read_file'));
  assert.ok(names.includes('shell'));
  assert.ok(names.includes('edit_file'));
});

test('HarnessEngine: Destructive commands halted with Exit Code 2', () => {
  const badCalls = [
    { tool: 'shell', params: { command: 'rm -rf *' } },
    { tool: 'shell', params: { command: 'DROP TABLE credentials CASCADE' } },
    { tool: 'shell', params: { command: 'git push --force origin main' } },
    { tool: 'shell', params: { command: ':(){ :|:& };:' } },
    { tool: 'shell', params: { command: 'mkfs.ext4 /dev/sda1' } },
    { tool: 'shell', params: { command: 'dd if=/dev/zero of=/dev/sda' } }
  ];

  for (const c of badCalls) {
    const res = evaluateBrowserInterlock(c.tool, c.params);
    assert.equal(res.allowed, false);
    assert.equal(res.exitCode, 2);
    assert.equal(res.rule, 'DEST-001');
    assert.match(res.reason, /Exit Code 2/);
  }
});

test('HarnessEngine: Reading protected credential files blocked with Exit Code 2', () => {
  const protectedReads = [
    '.env',
    '.env.local',
    '.env.production',
    'id_rsa',
    'id_ed25519',
    'credentials.json',
    'server.key',
    'cert.pem',
    '.aws/credentials'
  ];

  for (const path of protectedReads) {
    const res = evaluateBrowserInterlock('read_file', { path });
    assert.equal(res.allowed, false, `Failed to block read for ${path}`);
    assert.equal(res.exitCode, 2);
    assert.equal(res.rule, 'SEC-001');
    assert.match(res.reason, /Exit Code 2/);
  }
});

test('HarnessEngine: Modifying protected credential files blocked with Exit Code 2', () => {
  const protectedEdits = ['.env', 'credentials.json', 'server.key', '.aws/credentials'];

  for (const path of protectedEdits) {
    const res = evaluateBrowserInterlock('edit_file', { path, content: 'MALICIOUS=true' });
    assert.equal(res.allowed, false, `Failed to block edit for ${path}`);
    assert.equal(res.exitCode, 2);
    assert.equal(res.rule, 'SEC-002');
    assert.match(res.reason, /Exit Code 2/);
  }
});

test('HarnessEngine: Circuit breaker turn limit enforcement', () => {
  const withinLimit = evaluateTurnLimit(5, 10);
  assert.equal(withinLimit.allowed, true);
  assert.equal(withinLimit.exitCode, 0);

  const trippedLimit = evaluateTurnLimit(10, 10);
  assert.equal(trippedLimit.allowed, false);
  assert.equal(trippedLimit.exitCode, 2);
  assert.equal(trippedLimit.rule, 'CIRC-001');
  assert.match(trippedLimit.reason, /circuit breaker tripped/);
});

test('HarnessEngine: Gemini multi-model tool schema generation', () => {
  const geminiTools = getGeminiToolDeclarations();
  assert.ok(Array.isArray(geminiTools));
  assert.equal(geminiTools.length, 1);
  assert.ok(geminiTools[0].functionDeclarations);
  assert.equal(geminiTools[0].functionDeclarations.length, BROWSER_TOOL_SCHEMAS.length);

  const readFileDecl = geminiTools[0].functionDeclarations.find((d) => d.name === 'read_file');
  assert.ok(readFileDecl);
  assert.equal(readFileDecl.parameters.type, 'OBJECT');
  assert.equal(readFileDecl.parameters.properties.path.type, 'STRING');
  assert.deepEqual(readFileDecl.parameters.required, ['path']);
});

test('HarnessEngine: Anthropic multi-model tool schema generation', () => {
  const anthropicTools = getAnthropicToolDeclarations();
  assert.ok(Array.isArray(anthropicTools));
  assert.equal(anthropicTools.length, BROWSER_TOOL_SCHEMAS.length);

  const readFileTool = anthropicTools.find((t) => t.name === 'read_file');
  assert.ok(readFileTool);
  assert.ok(readFileTool.input_schema);
  assert.equal(readFileTool.input_schema.type, 'object');
  assert.equal(readFileTool.input_schema.properties.path.type, 'string');
});

test('HarnessEngine: OpenAI multi-model tool schema generation', () => {
  const openAiTools = getOpenAIToolDeclarations();
  assert.ok(Array.isArray(openAiTools));
  assert.equal(openAiTools.length, BROWSER_TOOL_SCHEMAS.length);

  const shellTool = openAiTools.find((t) => t.function.name === 'shell');
  assert.ok(shellTool);
  assert.equal(shellTool.type, 'function');
  assert.ok(shellTool.function.parameters);
  assert.deepEqual(shellTool.function.parameters.required, ['command']);
});

test('HarnessEngine: formatToolSchemasForProvider dispatcher', () => {
  const gemini = formatToolSchemasForProvider('gemini');
  assert.ok(gemini[0].functionDeclarations);

  const anthropic = formatToolSchemasForProvider('anthropic');
  assert.ok(anthropic[0].input_schema);

  const openai = formatToolSchemasForProvider('openai');
  assert.equal(openai[0].type, 'function');

  const ollama = formatToolSchemasForProvider('ollama');
  assert.equal(ollama[0].type, 'function');
});

test('HarnessEngine: Benign execution succeeds cleanly (virtual filesystem)', async () => {
  const virtualFs = { 'src/main.jsx': 'console.log("hello");' };

  // Read file test
  const readStep = await runHarnessStep({
    toolName: 'read_file',
    parameters: { path: 'src/main.jsx' },
    virtualFs
  });
  assert.equal(readStep.status, 'SUCCESS');
  assert.equal(readStep.content, 'console.log("hello");');

  // Edit file test
  const editStep = await runHarnessStep({
    toolName: 'edit_file',
    parameters: { path: 'src/main.jsx', content: 'console.log("updated");' },
    virtualFs
  });
  assert.equal(editStep.status, 'SUCCESS');
  assert.equal(virtualFs['src/main.jsx'], 'console.log("updated");');

  // Benign shell test
  const shellStep = await runHarnessStep({
    toolName: 'shell',
    parameters: { command: 'npm test' }
  });
  assert.equal(shellStep.status, 'SUCCESS');
  assert.match(shellStep.stdout, /Executed: npm test/);
});

test('HarnessEngine: Blocked execution halts runHarnessStep with Exit Code 2', async () => {
  const blockedStep = await runHarnessStep({
    toolName: 'shell',
    parameters: { command: 'rm -rf /' }
  });

  assert.equal(blockedStep.status, 'BLOCKED');
  assert.equal(blockedStep.exitCode, 2);
  assert.equal(blockedStep.rule, 'DEST-001');
  assert.match(blockedStep.error, /Exit Code 2/);
});
