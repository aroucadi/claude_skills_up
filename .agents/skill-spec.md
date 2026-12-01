---
version: "1.0"
spec_type: "agent_skill_spec"
skill_name: "agentic-architect"
target_harnesses:
  - "Google Antigravity"
  - "Claude Code"
  - "Gemini CLI"
  - "Cursor"
  - "Windsurf"
  - "Codex"
primary_bottleneck: "Production LLM agents bypassing prompt-level guardrails, executing uncontrolled tool calls, and leaking execution privileges"
verification_script: "skills/agentic-architect/scripts/verify_architect.py"
reference_rubric: "skills/agentic-architect/references/architect-rubric.md"
---

# Agentic Architect Skill Specification

## 1. Target Bottleneck & Problem Statement
Developers and architects deploying autonomous coding agents frequently rely on prompt instructions ("Please never delete production files" or "Ask before running shell scripts"). Because language models can drift, experience prompt injection, or misinterpret instructions under long context windows, prompt-only constraints fail unpredictably in production.

The `agentic-architect` skill encodes architectural defense-in-depth:
- Replaces prompt wishes with deterministic OS-level interlocks (`PreToolUse` hooks with exit code 2).
- Enforces tool blast-radius partitioning (read-only sandboxing vs. destructive execution).
- Validates context window compaction and token budget limits.
- Evaluates architectures against the Anthropic Claude Certified Architect (CCAR-F & CCAR-P) competency rubrics.

## 2. Supported Harnesses & Integration Points
- **Google Antigravity**: Discovered via `~/.gemini/config/skills/agentic-architect/SKILL.md` and repo-level `.agents/` context.
- **Claude Code**: Discovered via `~/.claude/skills/agentic-architect/SKILL.md` or `.claude/skills/`.
- **Gemini CLI**: Discovered via `~/.gemini/skills/agentic-architect/SKILL.md`.
- **Cursor / Windsurf**: Project rules and skills located in `.cursor/skills/` or `.windsurf/skills/`.
- **OpenAI Codex CLI**: Open Agent Skills Standard convention.

## 3. Trigger Matrix
| User Intent / Query | Skill Phase | Deterministic Tool | Expected Artifact |
| :--- | :--- | :--- | :--- |
| "Audit my agent architecture and tool permissions" | Phase 1 & 2 | `scripts/verify_architect.py` | Architecture audit report (JSON/table) |
| "Verify PreToolUse hooks and execution gates" | Phase 2 | `scripts/verify_architect.py --check-hooks` | Interlock evaluation with exit code 0/1 |
| "Check token budget and context compaction strategy" | Phase 3 | `scripts/verify_architect.py --check-context` | Token budget assessment & truncation risk |
| "Evaluate readiness for CCAR-F or CCAR-P certification" | Phase 4 | `scripts/verify_architect.py --cert-rubric` | Gap analysis mapped to certification rubric |

## 4. Deterministic Verification Contract
- **Script**: `skills/agentic-architect/scripts/verify_architect.py`
- **Runtime**: Python 3.8+ standard library (zero third-party dependencies).
- **Exit Codes**:
  - `0`: All architecture checks pass; deterministic hooks and boundaries verified.
  - `1`: Security gaps, unconstrained tool permissions, or missing hooks detected.
  - `2`: Target configuration not found or CLI usage error.
