# AGENTIC FIELD MANUAL 2.1 — 5-LEARNER EFFECTIVENESS STUDY PROTOCOL (`docs/USER_TEST_PLAN.md`)

**Date:** 2026-11-11  
**Instrumentation Mode:** Local-only (`localStorage` + manual export of `afm-learner-study-export.json` from Frame `#4 5-Day Return`; zero network telemetry)

---

## 1. Study Objective & Research Question
Does replacing passive browser-simulator completion with **Productive Failure (`starter/` fails `verify.mjs --starter` first) + Deterministic Local Terminal Labs (`verify.mjs` with SHA-256 artifact hashing) + Unseen-Domain Rubric Transfer Gates** enable engineers to build and verify real Claude Code / agentic governance artifacts without reference notes 7 days later?

---

## 2. Participant Cohort ($N = 5$ Target Learners)
Recruit 5 practicing software engineers who use LLM coding assistants (Claude Code, Cursor, GitHub Copilot) but have not previously authored Claude Code lifecycle hooks (`.claude/settings.json`), on-demand `.claude/skills`, or deterministic non-scalar evaluation suites:
- **P1–P3 (Core Engineering Track):** Full-stack / backend engineers building internal or product agents.
- **P4 (Track A — Consultancy Lens):** Technical architect or AI transformation advisor evaluating client governance controls (also completes Optional Module E).
- **P5 (Track B — Micro-SaaS Lens):** Solo founder or indie builder scoping a vertical agentic tool (also completes Optional Module B).

---

## 3. Four-Phase Measurement Protocol

### Phase 1: Baseline Pre-Test (10 Minutes — Frame `#4 5-Day Return`)
1. Before opening Stages 01–06, the learner opens Frame `#4 5-Day Return` and completes the 3-item **Baseline Pre-Test Diagnostic** (`PRE-01`, `PRE-02`, `PRE-03`).
2. Additionally, give the learner a 5-minute baseline terminal prompt in an empty folder:
   - *"Create a `.claude/settings.json` hook that blocks `Edit` or `Write` calls targeting `prepare.py` and feeds the block reason back to Claude."*
3. Record baseline pass/fail by running `node labs/stage-05/verify.mjs --settings <learner-file>`.

### Phase 2: Productive Failure & Real Terminal Labs (90 Minutes — Frame `#3 Workbench` Tab C1 → C2 → C3)
For each stage (Stages 01–06 + Stage 05-Evals):
1. **Productive Failure First:** Learner downloads or runs the untouched `starter/` kit (`node labs/stage-0X/verify.mjs --starter`) and observes the deterministic failure (`status: "FAIL"`, exit code `1`).
2. **Artifact Remediation:** Learner edits the starter artifacts to satisfy the architectural invariants and runs `node labs/stage-0X/verify.mjs` until `status: "PASS"` (exit code `0`).
3. **Receipt Import:** Learner pastes `evidence-stage-0X.json` into Tab C3. The app verifies `verifierVersion: "2.1.0-hardened"`, 64-char SHA-256 `artifactHash`, and `receiptIntegrityHash`, raising stage competencies to **`Evidenced`** (`Rank 3`) with explicit evidence-strength badges (`EXECUTED` for Stages 2, 5, 5-Evals, 6; `CONFIG-VALIDATED` for Stages 1, 3, 4).
   - *Control Check:* If a learner only clicks the browser simulator or uses the `SIMULATED-BREAK` fallback, mastery is strictly capped at **`Attempted`** (`Rank 2`).

### Phase 3: Immediate Unseen-Domain Transfer Test (25 Minutes — Frame `#3 Workbench` Tab C4)
For each stage, the learner selects one of the 3 unseen-domain variants (`TR-S1-01..03` through `TR-S6-01..03` in `content/transfer-scenarios.json`):
1. Learner writes a causal `WHY` diagnosis and architectural fix ($\ge 50$ characters) **before** the Weak/Strong Answer Anchors are revealed.
2. Once $\ge 50$ characters are entered, the UI reveals the **Weak Anchor**, **Strong Anchor**, and **3 Self-Grading Rubric Checkboxes**.
3. Learner (and study observer during blind double-scoring) checks the met criteria ($\ge 2$ of 3 required) and submits to upgrade the stage transfer competency to **`Transferred`** (`Rank 4`).

### Phase 4: 7-Day Delayed Retention Recheck (15 Minutes — 7 Days Later, Frame `#4 5-Day Return`)
Seven days after Phase 3 (with no access to notes or reference solutions):
1. Learner opens Frame `#4 5-Day Return` and completes the **7-Day Delayed Retention Recheck** across Stages 01–06 (`recordRetentionRecheck`), writing a $\ge 30$-character no-notes explanation per stage.
2. Learner re-completes the Stage 05 hook task from scratch in a clean directory verified by `node labs/stage-05/verify.mjs`.
3. Learner clicks **Export Study JSON (`afm-learner-study-export.json`)** in Frame `#4` and submits the exported JSON file.

---

## 4. Blind Double-Scoring & Falsification Criteria

| Metric | Target Success Threshold | Falsification / Redesign Trigger |
| :--- | :--- | :--- |
| **Terminal Lab Completion Rate (`Evidenced`)** | $\ge 4 / 5$ learners pass `verify.mjs` across Stages 01–06 within 90 minutes without unlocking `solution/` early | If $< 4 / 5$ pass a stage's `verify.mjs`, inspect the `failedChecks` array in `afm-learner-study-export.json` and clarify the C2 diff or `actionable_hint` |
| **Unseen-Domain Transfer Agreement (`Transferred`)** | $\ge 80\%$ agreement between learner self-graded rubric and blind observer rubric on written `writtenTransferExplanation` strings | If learners check $\ge 2$ rubric boxes on answers matching the `weakAnchor`, add deterministic keyword/concept lint checks prior to unlocking `Transferred` |
| **7-Day Delayed Retention (`Retained`)** | $\ge 4 / 5$ learners pass the 7-day no-notes Stage 05 `.claude/settings.json` (`exit code 2` + `stderr`) verification and Stage 01–06 recall probes | If $< 3 / 5$ recall `exit code 2` vs. `exit code 1` after 7 days, add a mandatory spaced-retrieval micro-drill before Stage 06 unlocks |
