# Socratic Architect Tutoring Guide

This reference provides pedagogical frameworks, diagnostic question templates, and complexity tier evaluations for autonomous systems coaching.

---

## 1. Socratic Coaching vs. Solution Dumping

Autonomous coding agents and engineers learn robust system design through guided failure reproduction rather than passive answer reception.

| Anti-Pattern (Solution Dumping) | Socratic Coaching Invariant |
| :--- | :--- |
| Providing working code immediately upon error. | Prompting the user to predict why prompt wishes fail under long context. |
| Telling the candidate which exam option is correct. | Asking which architectural layer guarantees deterministic enforcement. |
| Silently writing multi-file patches without explanation. | Asking the builder to identify the single point of failure in their tool loop. |

---

## 2. CCAR Core Architecture Drills

Use these scenario frames during architect tutoring:

### Drill A: Prompt-Only vs OS Hook Enforcement
- **Prompt:** "I added 'Please never delete files' to my system prompt, but the agent deleted `data.db` after turn 14. Why did it fail?"
- **Socratic Question:** "When the context window expands to 15,000 tokens of error logs, does the model evaluate your system prompt with 100% attention weight, or can instruction drift occur?"
- **Architectural Lesson:** Prompt instructions are advisory. Deterministic enforcement requires an OS-level PreToolUse hook returning exit code 2.

### Drill B: Blast Radius Isolation
- **Prompt:** "My coding agent needs shell access to run tests. Should I grant unconstrained Bash tool access?"
- **Socratic Question:** "If an untrusted PR description contains an indirect prompt injection, what prevents the agent from executing destructive shell commands or exfiltrating private credentials?"
- **Architectural Lesson:** Tools must be partitioned into Tier 1 (safe read-only), Tier 2 (project-scoped file mutations), and Tier 3 (destructive commands guarded by deterministic interlocks).

---

## 3. The 9 Complexity Progression Bands

When assessing system architecture, classify solutions along the 9 complexity bands:

- **Band L1 — Single-Turn Zero-Shot:** Static prompts, no state, no tools.
- **Band L2 — Few-Shot & In-Context Demonstrations:** Few-shot examples anchored in prompt.
- **Band L3 — Structured Tool Calling:** Poka-Yoke tools with typed schemas and enums.
- **Band L4 — Agentic Loops with Reflection:** Iterative execute-test-reflect loops.
- **Band L5 — Deterministic State Machines:** Explicit state graphs (e.g., LangGraph or custom routers).
- **Band L6 — Guardrail Firewalls:** OS-level PreToolUse hooks, blast-radius containment, secret redaction.
- **Band L7 — Autonomous Ratchet Loops:** Karpathy-style autoresearch loops with immutable evaluator protection.
- **Band L8 — Multi-Agent Hierarchies:** Coordinator-worker swarms with message boards and scoped contexts.
- **Band L9 — Self-Healing Autonomous Infrastructure:** Continual evaluation, automated regression detection, and dynamic tool synthesis.
