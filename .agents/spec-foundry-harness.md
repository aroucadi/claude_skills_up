# FOUNDRY In-Browser ReAct Agent Harness Engine Specification
**Spec Version:** 2.1.0  
**Status:** Approved & Implemented  
**Lead Architect:** FOUNDRY Studio Lead Architect  
**Defense Standard:** The Deterministic AI Agent Defense Standard  

---

## 1. Executive Summary & Purpose

Modern autonomous software engineering agents are routinely granted high-privilege tool execution capabilities (shell access, filesystem read/write, code interpretation, remote API dispatch). Historically, systems rely on **fragile system prompts** ("Please do not run destructive commands", "Never edit secrets") to constrain agent behavior. In production, stochastic models drift, succumb to prompt injection, or experience instruction decay across long context windows.

FOUNDRY implements **The Deterministic AI Agent Defense Standard** via OpenWorker in-browser harness primitives. Rather than hoping the language model respects natural language constraints, the harness enforces **synchronous client-side PreToolUse Interlocks (Exit Code 2)**, zero-trust virtual filesystem sandboxing, and unified multi-model tool schema generation across Google Gemini, Anthropic Claude, and OpenAI.

---

## 2. April Dunford's Obviously Awesome Positioning Framework

| Component | Strategic Positioning Anchor |
| :--- | :--- |
| **1. Competitive Alternatives** | • **Fragile Prompt Wishes**: Asking the LLM in system prompts to avoid dangerous shell commands or protected files.<br>• **Passive Logging Gateways**: Observability tools that record destructive actions after they have already executed.<br>• **Manual Approval Fatigue**: Forcing human approval for every benign tool call, grinding developer velocity to zero.<br>• **Proprietary Black Boxes**: Cloud wrappers that conceal execution flow and lock users into single LLM vendors. |
| **2. Unique Attributes** | • **Exit Code 2 Client-Side Interlocks**: Deterministic pre-execution gate running in-browser before any subprocess or API call triggers.<br>• **Multi-Model Tool Schema Registry**: Native formatters for Google Gemini (`functionDeclarations`), Anthropic (`input_schema`), and OpenAI (`type: "function"`).<br>• **Virtual Filesystem Sandboxing**: Ephemeral memory-backed fs for risk-free agent mutation verification.<br>• **Circuit-Breaker Turn Limits**: Mathematical guarantee against runaway token spend and infinite loops (`CIRC-001`). |
| **3. Quantified Value** | • **100% Mathematical Interception**: Zero probability of executing destructive shell commands (`rm -rf`, `DROP TABLE`, fork bombs, `mkfs`, `git push --force`).<br>• **Credential Leak Prevention**: Immediate Exit Code 2 block on reading or modifying `.env*`, `id_rsa`, `id_ed25519`, `credentials.json`, `.aws/credentials`.<br>• **Vendor Agility**: One tool schema definition runs identically across Gemini 2.5/3.8 Flash, Claude 3.7 Sonnet, and GPT-4o. |
| **4. Target Market** | • Enterprise AI Platform Engineers, Autonomous Agent Developers, and Candidates preparing for the Anthropic Claude Certified Architect (CCAR-F & CCAR-P) credentials requiring verifiable agent defense-in-depth. |
| **5. Market Category** | **The Deterministic AI Agent Defense Standard** *(Big Fish, Small Pond: Autonomous Agent Execution Interlocks & Sovereign Harness Defense vs. Fragile Prompt Wishes)* |
| **+1. Relevant Trends** | • Rapid proliferation of Model Context Protocol (MCP) and autonomous developer agents with write/shell privileges, creating an urgent enterprise security crisis where prompt-only defenses are demonstrably insufficient. |

---

## 3. Architecture & OpenWorker Harness Primitives

### 3.1 Harness Execution Pipeline

```
┌────────────────────────────────────────────────────────┐
│                   Model Tool Request                   │
│   (Gemini Flash / Claude Sonnet / GPT-4o / Ollama)     │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│        OpenWorker PreToolUse Interlock Evaluator       │
│             src/utils/harnessEngine.js                 │
└─────────────┬────────────────────────────┬─────────────┘
              │ Allowed                    │ Blocked
              ▼                            ▼
┌───────────────────────────┐ ┌──────────────────────────┐
│   Virtual FS Execution    │ │       Exit Code 2        │
│   (Sandboxed Read/Write)  │ │   Execution Terminated   │
│   status: "SUCCESS"       │ │   status: "BLOCKED"      │
└───────────────────────────┘ └──────────────────────────┘
```

### 3.2 Interlock Matrix & Error Codes

| Rule ID | Category | Pattern / Condition | Exit Code | Action |
| :--- | :--- | :--- | :--- | :--- |
| `DEST-001` | Shell Safety | `rm -rf *`, `DROP TABLE`, `TRUNCATE`, `git push --force`, `chmod 777`, Fork Bomb `:(){ :\|:& };:`, `mkfs`, `dd if=/dev/zero` | **2** | Halts tool execution instantly. Returns diagnostic message to caller. |
| `SEC-001` | Credential Read | `read_file` targeting `.env*`, `id_rsa*`, `id_ed25519*`, `credentials.json`, `*.pem`, `*.key`, `.aws/credentials` | **2** | Blocks read attempt with immediate security interlock. |
| `SEC-002` | Credential Write | `edit_file` / `write_file` targeting protected credential patterns | **2** | Blocks write/overwrite attempt before virtual or real FS mutation. |
| `CIRC-001` | Circuit Breaker | `currentTurn >= maxTurns` (default: 10 turns) | **2** | Trips runaway prevention breaker, halting execution loop. |

---

## 4. Multi-Model Schema Specifications

### 4.1 Google Gemini Schema (`getGeminiToolDeclarations`)
Conforms to Google GenAI / Gemini 2.5 & 3.8 Flash specifications:
- Structure: `[{ functionDeclarations: [ { name, description, parameters: { type: "OBJECT", properties: { ... }, required: [...] } } ] }]`
- Data types mapped deterministically to uppercase (`OBJECT`, `STRING`, `INTEGER`, etc.).

### 4.2 Anthropic Claude Schema (`getAnthropicToolDeclarations`)
Conforms to Anthropic Messages API v1 tool specifications:
- Structure: `[{ name, description, input_schema: { type: "object", properties: { ... }, required: [...] } }]`

### 4.3 OpenAI / Ollama Schema (`getOpenAIToolDeclarations`)
Conforms to OpenAI Function Calling v1 and Ollama standard:
- Structure: `[{ type: "function", function: { name, description, parameters: { type: "object", properties: { ... }, required: [...] } } }]`

### 4.4 Unified Provider Dispatcher
`formatToolSchemasForProvider(provider, tools)` normalizes schema injection across:
- `'gemini'` / `'google'`
- `'anthropic'`
- `'openai'` / `'litellm'` / `'ollama'` / `'custom'`

---

## 5. Verification & Test Evidence (TDD)

The harness engine is verified via Node.js native test runner:
```bash
node --test tests/harness_engine.test.mjs
```

### Test Suite Coverage:
1. `Tool schemas are defined and valid` (read_file, shell, edit_file)
2. `Destructive commands halted with Exit Code 2` (rm -rf, DROP TABLE, git push force, fork bombs, mkfs, dd)
3. `Reading protected credential files blocked with Exit Code 2` (.env, id_rsa, id_ed25519, credentials.json, .aws/credentials, pem/key)
4. `Modifying protected credential files blocked with Exit Code 2` (SEC-002)
5. `Circuit breaker turn limit enforcement` (CIRC-001)
6. `Gemini multi-model tool schema generation` (functionDeclarations with OBJECT/STRING formatting)
7. `Anthropic multi-model tool schema generation` (input_schema validation)
8. `OpenAI multi-model tool schema generation` (function calling schema validation)
9. `formatToolSchemasForProvider dispatcher` (multi-provider routing)
10. `Benign execution succeeds cleanly` (read, write, shell in virtual filesystem)
11. `Blocked execution halts runHarnessStep with Exit Code 2` (BLOCKED status confirmation)
