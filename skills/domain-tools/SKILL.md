---
name: domain-tools
description: Use when defining deterministic tool schemas, executing AST code inspections, running git ratchet loops, or verifying PreToolUse hooks.
allowed-tools: "Read Bash file_read"
metadata:
  author: FOUNDRY Contributors <contributors@foundry.ai>
  version: "1.0.0"
  tags:
    - tool-schemas
    - ast-inspection
    - git-ratchet
    - poka-yoke-tools
    - pre-tool-use
  permissions:
    - file_read
    - file_write
    - run_script
    - exec_command
---

# Domain Tools — Deterministic Schemas, AST Parsing & Ratchet Loops

This skill provides operational patterns, tool schemas, and execution harnesses for autonomous agents. It enforces Poka-Yoke mistake-proofing on LLM function calls, replaces token-wasting raw file dumps with targeted AST inspection, and automates autonomous Git Ratchet regression loops.

---

## Purpose

Standardize agent tool definitions, guarantee deterministic error handling, prevent context window pollution through AST queries, and manage autonomous trial loops protected by hard Git resets.

---

## Prerequisites

- **Python Runtime:** Python 3.8+ standard library (zero external pip dependencies).
- **Node.js Runtime:** Node.js 18+ (for JavaScript/TypeScript tool handlers).
- **Version Control:** Git CLI installed and initialized in target repository.
- **Supported Harnesses:** Claude Code, Google Antigravity, Gemini CLI, Cursor, Windsurf, Codex.

---

## Available Scripts

| Script Path | Purpose | Execution Example | Expected Output |
| :--- | :--- | :--- | :--- |
| `scripts/verify_domain_tools.py` | Full tool schema & ratchet audit | `python scripts/verify_domain_tools.py . --format table` | ASCII table with tool and ratchet status |
| `scripts/verify_domain_tools.py` | Tool schema Poka-Yoke audit | `python scripts/verify_domain_tools.py . --check-tools` | Validation of payload budgets & enums (Exit 0 or 1) |
| `scripts/verify_domain_tools.py` | Git ratchet loop validation | `python scripts/verify_domain_tools.py . --check-ratchet` | Partition check for mutable/immutable paths |

---

## Usage

```bash
# 1. Audit repository tool definitions and git ratchet configurations
python scripts/verify_domain_tools.py . --format table

# 2. Verify git ratchet loop boundaries
python scripts/verify_domain_tools.py . --check-ratchet
```

---

## Instructions

Follow this 4-phase sequence when developing, configuring, or validating agent tools.

### Phase 1: Poka-Yoke Tool Schema Specification

Design tool interfaces so that invalid LLM calls fail safely with immediate recovery guidance:

1. **Constrain Input Domains with Strict Enums:**
   - Never accept unconstrained strings for categorized inputs (e.g. service names, modes, severity levels).
   - Define strict enums in the tool parameter schema.
2. **Provide Actionable Error Hints:**
   - When parameter validation fails, return structured diagnostics including `error_code` (e.g., `ERR_UNKNOWN_SERVICE`) and `actionable_hint` enumerating permitted values.
   - Never return vague errors like `"Invalid input"`.
3. **Enforce Token Budget Caps:**
   - Set maximum payload character limits (e.g., `MAX_PAYLOAD_CHARS = 1200`).
   - If output exceeds the limit, return truncated results with an explicit pagination token or summary hint.

### Phase 2: AST Code Inspection vs. Raw File Dumping

Prevent token exhaustion and quadratic context expansion by querying code structure:

1. **Banish Raw File Dumps:**
   - Avoid executing commands that dump multi-thousand-line source files into the context window (`cat huge_file.ts`).
   - Raw dumps push system instructions and recent conversation state out of the model's active attention span.
2. **Execute Targeted AST Inquiries:**
   - Use AST parsing tools to inspect specific function signatures, interface declarations, class outlines, or method bodies.
   - Query code by symbol hierarchy (e.g., `inspect_ast(path="src/service.ts", symbol="UserService.validate")`).

### Phase 3: Autonomous Git Ratchet Execution Loop

Automate iterative optimization loops while guaranteeing code safety:

1. **Partition Mutable vs. Immutable Paths:**
   - Configure `ratchet-config.json` with strict separation between experimental files (`mutablePaths`) and evaluators (`immutablePaths`).
   - Block modifications to test harnesses, evaluation scripts, and baseline datasets.
2. **Enforce Hard Rollbacks on Regression:**
   - On metric improvement: Execute `git commit` to ratchet the forward baseline.
   - On regression, timeout, or uncaught exception: Execute `git checkout -f HEAD` immediately.
   - Never allow dirty or regressing code to persist across turns.
3. **Audit Loop Circuit Breakers:**
   - Impose fixed turn limits and execution time budgets (e.g., 300 seconds per trial).

### Phase 4: PreToolUse Hook Verification & Test Runner Gates

Integrate host agent interlocks before tool execution:

1. **PreToolUse Validation:**
   - Verify tool arguments against security policies before dispatching to the host shell.
   - Block forbidden arguments (e.g., arguments targeting system roots or credentials).
2. **Stop Gate Execution:**
   - Require full test suite execution (`npm test`, `pytest`) before the agent is permitted to stop or declare completion.

---

## Examples

### Example 1: Poka-Yoke Tool Handler

```javascript
import { VALID_SERVICES, MAX_PAYLOAD_CHARS } from './config.js';

export function getTelemetry({ service_name, window = '15m' } = {}) {
  if (!VALID_SERVICES.includes(service_name)) {
    return {
      ok: false,
      error_code: 'ERR_UNKNOWN_SERVICE',
      actionable_hint: `Unknown service '${service_name}'. Valid options: ${VALID_SERVICES.join(', ')}.`,
    };
  }
  return { ok: true, data: fetchMetrics(service_name, window) };
}
```

### Example 2: Git Ratchet Configuration

```json
{
  "mutablePaths": ["src/model/optimizer.py"],
  "immutablePaths": ["tests/eval_harness.py", "tests/golden_set.json"],
  "metricName": "val_loss",
  "direction": "minimize",
  "onImprovement": "git commit -am 'ratchet: optimized val_loss'",
  "onRegression": "git checkout -f HEAD"
}
```

---

## Limitations

- AST inspection requires syntactically valid code in supported languages; fallback to token-bounded text inspection is required for unparseable drafts.
- Git ratchet autonomous loops require a clean git working directory and a deterministic evaluation script with reliable exit codes.

---

## Troubleshooting

| Error Code | Finding | Root Cause | Remediation |
| :--- | :--- | :--- | :--- |
| `TOOL-001` | Missing payload character cap | Tool returns unbounded raw output | Define `MAX_PAYLOAD_CHARS = 1200` and truncate or summarize results. |
| `TOOL-002` | Unconstrained parameter string | Parameter lacks enum validation | Validate parameter against enum set and return actionable hint. |
| `RATCHET-001` | Unpartitioned paths | `ratchet-config.json` missing path boundaries | Separate experimental code into `mutablePaths` and evaluators into `immutablePaths`. |
| `RATCHET-002` | Missing hard reset | `onRegression` does not reset git state | Set `"onRegression": "git checkout -f HEAD"`. |
