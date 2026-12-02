---
name: agentic-architect
description: Use when evaluating agent architectures, configuring PreToolUse hooks, or preparing for CCAR certification.
metadata:
  author: FOUNDRY Contributors <contributors@foundry.ai>
  version: "1.0.0"
  tags:
    - agent-architecture
    - security-hooks
    - ccar-certification
    - pre-tool-use
  permissions:
    - file_read
---

# Agentic Architect — Autonomous Systems Defense & Architecture

This skill provides deterministic auditing and hardening for autonomous coding agents and multi-agent systems. It replaces fragile prompt-level instructions with verifiable architectural controls: OS-level hooks, tool blast-radius isolation, token budget enforcement, and certification rubrics.

---

## Purpose

Enforce defense-in-depth security and architectural resilience for autonomous coding agents across Google Antigravity, Claude Code, Gemini CLI, Cursor, and Windsurf.

---

## Prerequisites

- **Python Runtime:** Python 3.8+ standard library (zero external pip dependencies).
- **Supported Harnesses:** Claude Code, Google Antigravity, Gemini CLI, Cursor, Windsurf.
- **Access Scope:** Read-only inspection of workspace configuration files (`.claude/`, `AGENTS.md`, `.gitignore`).

---

## Available Scripts

| Script Path | Purpose | Execution Example | Expected Output |
| :--- | :--- | :--- | :--- |
| `scripts/verify_architect.py` | Full architectural security & hook audit | `python scripts/verify_architect.py . --format table` | ASCII table with severity and rule findings |
| `scripts/verify_architect.py` | PreToolUse hook validation only | `python scripts/verify_architect.py . --check-hooks` | Interlock evaluation (Exit 0 or 1) |
| `scripts/verify_architect.py` | Context bounds & compaction check | `python scripts/verify_architect.py . --check-context` | Token boundary audit (Exit 0 or 1) |

---

## Usage

```bash
# 1. Audit full repository architecture and safety interlocks
python scripts/verify_architect.py . --format table

# 2. Verify PreToolUse exit-code 2 hook enforcement
python scripts/verify_architect.py . --check-hooks
```

---

## Instructions

### 0. Pre-Flight Inspection

Before recommending changes or modifying agent configuration:

1. Locate agent configuration files in the workspace:
   - Claude Code: `.claude/settings.json`, `CLAUDE.md`, `.claude/hooks/`
   - Google Antigravity: `AGENTS.md`, `.agents/`, plugins
   - Cursor / Windsurf: `.cursorrules`, `.cursor/rules/`, `.windsurf/rules/`
2. Run the deterministic architectural auditor via CLI or `run_script`:
   - Command: `python scripts/verify_architect.py . --format table`
   - Agent tool call: `run_script(script="scripts/verify_architect.py", args=[".", "--format", "table"])`
   - Exit code `0`: All controls verified; architecture compliant.
   - Exit code `1`: Security gaps or unconstrained execution detected.
   - Exit code `2`: Configuration or path error.
3. Consult the reference rubric when evaluating certification standards:
   - Read `references/architect-rubric.md`.

---

## 1. Phased Execution Workflow

Follow this 4-phase sequence when designing or auditing agent systems.

### Phase 1: Failure-Mode Discovery & Risk Triage

Identify single points of failure where a model hallucination or drift can cause unrecoverable damage.

1. **Classify Tool Blast Radius:**
   - **Tier 1 (Safe / Read-Only):** Directory listing, file reading, code search, read-only AST inspection.
   - **Tier 2 (Mutating / Reversible):** File edits within project directory, workspace branch commits.
   - **Tier 3 (Destructive / Irreversible):** Arbitrary shell execution (`rm -rf`, `DROP TABLE`), external network calls, secret staging, production deployments.
2. **Audit Trust Boundaries:**
   - Verify whether dangerous tools are guarded by deterministic OS checks or only by prompt rules.
   - Identify prompt-injection vulnerabilities in untrusted input sources (PR comments, scraped text, webhook payloads).

### Phase 2: OS-Level Interlocks & PreToolUse Hook Enforcement

Replace prompt-based restrictions with deterministic interlocks.

1. **PreToolUse Hook Integration:**
   - Configure a native hook to intercept destructive commands before execution.
   - Ensure the hook exits with **code 2** to halt execution and reject the tool call deterministically.
   - Never rely on post-execution cleanup to remediate destructive commands.
2. **File System Allowlisting:**
   - Restrict write operations strictly to the active workspace project directory.
   - Block modifications to protected paths (`~/.ssh`, `~/.aws`, system directories, root dotfiles).
3. **Secret Leakage Prevention:**
   - Enforce environment file ignore patterns.
   - Strip API keys and bearer tokens from tool arguments and logs before execution.

### Phase 3: Context Window & Token Budget Protection

Prevent runaway agent loops, quadratic context expansion, and silent truncation.

1. **Context Compaction Strategy:**
   - Replace raw conversation dumping with structured state summaries (`.agents/<domain>-context.md`).
   - Isolate exploratory subagents with scoped workspaces to prevent context pollution in the coordinator.
2. **Loop Termination Criteria:**
   - Enforce maximum turn limits (circuit breakers) on autonomous task loops.
   - Require explicit stopping criteria and test verification before declaring a task complete.

### Phase 4: Deterministic Verification & Certification Readiness

Validate system behavior against the Anthropic Claude Certified Architect (CCAR-F & CCAR-P) standards.

1. **Execute Verification Suite:**
   - Run `python scripts/verify_architect.py . --format table` or `run_script(script="scripts/verify_architect.py")`.
   - Verify that test mutations are deterministically caught.
2. **Generate Compliance Report:**
   - Document passing gates, identified failure modes, and applied remediations.
   - Export verification summary for review.

---

## Examples

### Example 1: PreToolUse Firewall Interlock

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "node -e \"const fs=require('fs');const d=JSON.parse(fs.readFileSync(0,'utf8'));const c=d.tool_input?.command||'';if(/(DROP\\s+TABLE|rm\\s+-rf\\s+\\/)/i.test(c)){process.exit(2);}process.exit(0);\""
          }
        ]
      }
    ]
  }
}
```

---

## Limitations

- Static verification inspects configuration files and scripts; it does not replace runtime kernel-level sandboxing (e.g., gVisor, Docker).
- PreToolUse hooks require host agent harness support (supported natively in Claude Code 1.0+ and Google Antigravity).

---

## Troubleshooting

| Error / Finding | Root Cause | Remediation |
| :--- | :--- | :--- |
| `HOOK-001 (HIGH)` | No PreToolUse hook detected in `.claude/settings.json` | Add a PreToolUse hook script returning exit code 2 on prohibited tool patterns. |
| `SEC-001 (CRITICAL)` | Missing `.gitignore` in workspace root | Create `.gitignore` and ignore secret configuration files. |
| `CTX-001 (MEDIUM)` | No durable context file found | Create `.agents/product-context.md` or `CLAUDE.md` to anchor agent sessions. |
