---
name: core-agent
description: Use when coaching agent architecture, guiding failure-driven execution, conducting Socratic tutoring, or running JTBD onboarding.
allowed-tools: "Read Bash file_read"
metadata:
  author: FOUNDRY Contributors <contributors@foundry.ai>
  version: "1.0.0"
  tags:
    - agent-coaching
    - socratic-tutoring
    - jtbd-onboarding
    - failure-driven-guidance
    - ccar-certification
  permissions:
    - file_read
    - run_script
---

# Core Agent — Architecture Coaching & Task Execution

This skill provides pedagogical frameworks, diagnostic question flows, and JTBD onboarding loops for autonomous agent architecture. It guides developers and agents from fragile prompt wishes to deterministic systems using failure-driven discovery and progressive disclosure.

---

## Purpose

Equip autonomous agents and tech leads with structured Socratic tutoring methods, failure reproduction workflows, and JTBD onboarding funnels to build defensible agent architectures without cognitive overload or passive dashboard dumping.

---

## Prerequisites

- **Python Runtime:** Python 3.8+ standard library (zero external pip dependencies).
- **Supported Harnesses:** Claude Code, Google Antigravity, Gemini CLI, Cursor, Windsurf, Codex.
- **Context Grounding:** Workspace `.agents/product-context.md` or durable session context.

---

## Available Scripts

| Script Path | Purpose | Execution Example | Expected Output |
| :--- | :--- | :--- | :--- |
| `scripts/verify_core_agent.py` | Full session state & JTBD audit | `python scripts/verify_core_agent.py . --format table` | ASCII summary of JTBD and coaching findings |
| `scripts/verify_core_agent.py` | JTBD telemetry contract check | `python scripts/verify_core_agent.py . --check-jtbd` | Validation of Aha moment contracts (Exit 0 or 1) |
| `scripts/verify_core_agent.py` | Socratic coaching rule verification | `python scripts/verify_core_agent.py . --check-socratic` | Checks for anti-dumping patterns (Exit 0 or 1) |

---

## Usage

```bash
# 1. Audit workspace against JTBD onboarding and coaching contracts
python scripts/verify_core_agent.py . --format table

# 2. Verify Aha moment telemetry criteria
python scripts/verify_core_agent.py . --check-jtbd
```

---

## Instructions

Execute coaching and task execution across these 4 structured phases.

### Phase 1: Context Grounding & JTBD Persona Triage

Ground the coaching interaction in the user's specific context and eliminate passive dumping:

1. **Inspect Workspace Context:**
   - Read `.agents/product-context.md` to identify the Ideal Customer Profile (ICP), core pain points, and current conversion baseline.
   - Ground architectural advice in the user's specific target harness (Claude Code, Google Antigravity, Cursor).
2. **Enforce Zero-Clutter Onboarding:**
   - Never present an overwhelming 30-button cockpit or unguided dashboard upon landing.
   - Present a single high-intent decision path:
     - Track A: CCAR Certification Candidate
     - Track B: Production Agent Builder
     - Track C: Day-Zero Bootcamp Learner
3. **Record Funnel Milestone:**
   - Log `onboarding_started` telemetry milestone upon track selection.

### Phase 2: Failure-Driven Interactive Discovery (Aha Bridge)

Guide the user to experience the failure mode first-hand rather than lecturing:

1. **Replicate the Vulnerability (Prompt Wish):**
   - Direct the user or simulate an agent with prompt-only constraints (e.g., "Please never delete files").
   - Demonstrate prompt drift under long context windows leading to unauthorized tool actions.
2. **Demonstrate Deterministic Enforcement (Exit 2 Interlock):**
   - Enable an OS-level PreToolUse hook returning exit code 2.
   - Demonstrate deterministic abortion of the malicious or unauthorized command before execution.
3. **Verify Aha Moment Reached:**
   - Ensure the interaction achieves the value delivery threshold in under 60 seconds (maximum 2 clicks).
   - Log `aha_moment_reached` telemetry event with properties:
     - `aha_action_name`: `"firewall_interlock_simulated"`
     - `time_to_aha_ms`: `< 60000`
     - `mode`: `"exit2"`

### Phase 3: Socratic Architect Tutoring

Conduct diagnostic tutoring using probing questions rather than dumping solutions:

1. **Apply Socratic Dialogue:**
   - When a user asks why an agent failed, ask diagnostic questions about attention degradation, context pollution, or tool schema ambiguity before giving the architectural answer.
   - Consult `references/socratic-tutoring-guide.md` for CCAR scenario drills.
2. **Evaluate Solution Complexity:**
   - Benchmark proposed designs against the 9 Complexity Bands (L1 Single-turn to L9 Self-healing swarms).
   - Discourage over-engineering: recommend the simplest architecture that satisfies the task (e.g., Band L3 structured tools over Band L8 multi-agent swarms for linear workflows).
3. **Enforce 15-Line Agent Anatomy:**
   - Ensure the loop follows the clean sequence: Model -> Prompt -> Tool Call -> Result -> Next Step.

### Phase 4: State Progression & Habit Formation

Consolidate learnings and transition to specialized domain tools:

1. **Persist State:**
   - Update session tracking files (`claude-progress.txt` or progress store) to reflect mastered competencies.
   - Verify that test cases or certification questions are answered with reasoning before verdicts.
2. **Hand Over to Domain Tools:**
   - Once architectural foundations are internalized, transition to `skills/domain-tools` for tool schema design or `skills/safety-guardrail` for OS firewall implementation.

---

## Examples

### Example 1: Socratic Tutoring Dialogue

```text
User: "My agent keeps ignoring my prompt rule to not touch production configs."
Agent Coach: "When your agent hits an error and retries, where do the new error logs go?
             And what happens to the relative attention weight on your initial system prompt
             as those logs accumulate in the token stream?"
User: "The error logs push the system prompt out of recent attention focus!"
Agent Coach: "Exactly. How could we intercept the file write at the OS level so the model's
             attention drift cannot bypass the restriction?"
User: "A PreToolUse hook!"
```

### Example 2: JTBD Telemetry Contract Verification

```python
# Verifying that aha_moment_reached satisfies product-context.md
from scripts.verify_core_agent import audit_core_agent
from pathlib import Path

findings = audit_core_agent(Path("."))
assert len(findings) == 0, f"JTBD contract violations: {findings}"
```

---

## Limitations

- Socratic coaching assumes an interactive environment with dialogue; it does not replace automated headless CI/CD evaluation suites.
- JTBD telemetry verification checks schema compliance in `.agents/product-context.md` but requires an active telemetry transport for live event emission.

---

## Troubleshooting

| Error Code | Finding | Root Cause | Remediation |
| :--- | :--- | :--- | :--- |
| `JTBD-001` | Missing `product-context.md` | No durable product context file in `.agents/` | Create `.agents/product-context.md` defining ICP and Aha moment criteria. |
| `JTBD-002` | Incomplete JTBD fields | Missing `aha_moment_event` or `target_ttv_minutes` | Add required growth loop metadata to `.agents/product-context.md`. |
| `COACH-001` | Passive dashboard dumping | Interface drops new users into complex dashboard | Implement 3-step interactive onboarding gateway before cockpit access. |
| `SOC-001` | Premature solution dumping | Agent provides full code before user explores failure | Use diagnostic Socratic questions from `references/socratic-tutoring-guide.md`. |
