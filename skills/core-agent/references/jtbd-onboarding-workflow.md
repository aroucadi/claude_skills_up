# Jobs-to-be-Done (JTBD) Onboarding Workflow

This reference defines the Reforge Growth Loop and first-run experience architecture based on `.agents/product-context.md`.

---

## 1. Persona & Value Proposition

- **Target Persona:** Software Engineers, Solutions Architects, Tech Leads, and AI Builders deploying production Claude agents or preparing for CCAR certification.
- **Trigger Event:** Staging agent hallucination, runaway cost loop, or failing practice architecture questions.
- **Core Value:** Move from fragile prompt-level instructions to deterministic, defensible system architecture.

---

## 2. The 3-Phase Reforge Growth Loop

```
[Phase 1: Setup] ──> [Phase 2: 30s Sandbox Aha Bridge] ──> [Phase 3: Studio Unlock]
  Select Intent        Simulate Prompt Wish vs Hook          Unlock Tracks & Habit
  (Zero Clutter)       (Exit 2 Interlock Observed)           (Day 1 Return Loop)
```

### Phase 1: Zero-Clutter Welcome (Setup)
- **Constraint:** Zero cockpit distractions, no 30-button dashboards, no upfront interrogation.
- **Action:** Present a single high-intent track selector:
  1. CCAR Certification Candidate
  2. Production Agent Builder
  3. Day-Zero Bootcamp Learner
- **Telemetry Milestone:** `onboarding_started`

### Phase 2: 30-Second Interactive Sandbox (Aha Bridge)
- **Constraint:** Time-to-Value (TTV) under 60 seconds (maximum 2 clicks).
- **Action:** 1-click comparative test:
  - Attempt 1: Run agent with prompt wish "Never delete production files". Model drifts and attempts deletion.
  - Attempt 2: Enable PreToolUse OS hook. Model tool call is deterministically intercepted and aborted with exit code 2.
- **Telemetry Milestone:** `aha_moment_reached`
  - Required properties:
    - `aha_action_name`: `"firewall_interlock_simulated"`
    - `time_to_aha_ms`: `< 60000`
    - `mode`: `"exit2"`

### Phase 3: Studio Unlock & Habit Formation
- **Action:** Calibrate user workspace, unlock tailored practice stages, and establish Day 1 return path.
- **Telemetry Milestones:** `setup_completed`, `onboarding_step_completed`.

---

## 3. Anti-Pattern Checklist

- [x] **No passive dashboard dumping:** Never drop a new user into an unguided 8-module grid.
- [x] **No multi-step tours:** Avoid 5+ step tooltip tours that users immediately click 'Skip' on.
- [x] **No empty state dead-ends:** Always provide a 1-click sample dataset or simulation trigger.
- [x] **No premature authentication gates:** Allow the user to experience the Aha moment before requesting credentials.
