# Anthropic Claude Certified Architect (CCAR) Evaluation Rubric

This reference details the core architecture competencies and assessment standards for the Anthropic Claude Certified Architect Foundation (CCAR-F) and Practitioner (CCAR-P) tracks.

---

## 1. Core Competency Domains

| Domain | Weight | Key Architectural Objectives |
| :--- | :--- | :--- |
| **1. Hook Lifecycle & Deterministic Interlocks** | 30% | PreToolUse (exit code 2) gating, bash command verification, automated rollbacks. |
| **2. Blast-Radius Partitioning & Sandboxing** | 25% | Tool privilege tiers, subagent isolation, file system allowlisting. |
| **3. Context Compaction & Token Economy** | 20% | State summaries, prevention of quadratic context expansion, circuit breakers. |
| **4. Subagent Delegation & Protocol Design** | 15% | Clear handoff boundaries, single-responsibility workers, immutable result contracts. |
| **5. Mutant-Killed Verification & Failure Testing** | 10% | Ensuring test suites fail predictably when architectural invariants are violated. |

---

## 2. Failure Mode Taxonomy & Defensive Patterns

### Failure Mode 1: Prompt-Only Enforcement Failure
- **Symptom:** Developer instructs the model in prose not to run destructive deletion commands or modify protected configs. Under long-turn conversations or jailbreak prompts, prose instructions are ignored.
- **Architectural Fix:** Implement an OS-level PreToolUse hook that parses the tool name and command parameters. If a prohibited pattern is detected, the hook terminates immediately with exit code 2 before the process spawns.

### Failure Mode 2: Context Bloat & Stalling
- **Symptom:** Repeated multi-turn subagent outputs exceed allocated token budget limits, degrading reasoning quality and inflating API latency.
- **Architectural Fix:** Enforce a durable summary contract (`.agents/<domain>-context.md`) and scoped subagent workspaces where intermediate logs are discarded after synthesizing key outputs.

### Failure Mode 3: Subagent Circular Handover Loop
- **Symptom:** Two peer subagents repeatedly query and delegate to each other without converging on a deliverable.
- **Architectural Fix:** Implement a strict turn quota and coordinator-worker hierarchy with fixed cycle limits.

---

## 3. CCAR Certification Checklist

- [ ] All shell execution tools are intercepted by deterministic pre-execution hooks.
- [ ] Read-only tools cannot access or mutate private keys, SSH keys, or unmasked credentials.
- [ ] Context documentation is maintained via durable repository markdown files.
- [ ] Subagents operate in dedicated workspaces with clear completion criteria.
- [ ] Unit and structural verifiers achieve high mutant-kill rates under adversarial inputs.
