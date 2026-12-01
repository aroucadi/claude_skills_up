# AGENTIC FIELD MANUAL 2.1 — SLICE 0: HONEST AUDIT

**Audit Date:** 2026-11-11  
**Auditor:** Agentic Architect Pair-Programming Agent  
**Workspace:** `d:\rouca\DVM\workPlace\claude_skills_up`  
**Build & Runtime Target:** Vite (`v5.4.10` / `rolldown-vite v8.3.7`) + React 18 (`v18.3.1`)

---

## 1. Root-Cause Analysis: Previous Exit Code `1` Failures

During prior development and audit inspection, three distinct commands exited with status code `1`:

1. **Vite Production Build (`npm run build` exited with code `1`):**
   - **Root Cause:** In `src/components/WorkbenchFrame.jsx` (line 314), an inline React `style` object contained a CSS kebab-case property (`border-radius: '12px'`) instead of camelCase (`borderRadius: '12px'`), triggering an OXC/Rolldown parser error (`Expected a validia property`).
   - **Resolution:** Fixed property name to `borderRadius: '12px'` and verified `npm run build` completes cleanly with exit code `0`.

2. **Git Repository Check (`git status` exited with code `128` / `1`):**
   - **Root Cause:** The workspace directory had no `.git` repository initialized (`fatal: not a git repository`).
   - **Resolution:** Initialized repository via `git init`, configured local author identity, and added `.gitignore` excluding `node_modules/`, `dist/`, and log files.

3. **Unclosed Node HTTPS Socket One-Liner (`node -e "https.get(...)"` exited with code `1` / `ECONNRESET`):**
   - **Root Cause:** A quick URL probe script read `res.statusCode` without calling `res.resume()` or `req.destroy()`, leaving TLS sockets hanging until remote keep-alive reset them.
   - **Resolution:** Replaced raw `https.get` one-liners with proper `fetch()` / `res.resume()` cleanup in `scripts/smoke-test.mjs` and `scripts/lint-content.mjs`.

4. **One-Command Start & Smoke Test Added:**
   - Added `"start": "vite --port 5173 --open"` and `"test": "node scripts/smoke-test.mjs"` to `package.json`.

---

## 2. Component, Route, Stage, Simulator, Download & Quiz Audit

### 2.1 Routes / Miro Frames (`src/App.jsx`)

| Frame / Route | Component | Runs? | Changes State? | Audit Findings & Defects Found |
| :--- | :--- | :---: | :---: | :--- |
| `#1 Venture Seal` (`landing`) | `src/components/LandingFrame.jsx` | YES | YES (`venture`, `stickyColor`, drag position, frame navigation) | Works. Framer Motion draggable sticky note updates global `venture` state. **Defect:** Pressing keys `1`–`4` inside the `<input>` triggered global frame switching in `App.jsx` because `App.jsx` did not ignore `INPUT`/`TEXTAREA` targets. Fixed in Slice 0. |
| `#2 6-Stage Board` (`flowchart`) | `src/components/FlowchartFrame.jsx` | YES | YES (`filter`, `reactions` counters, `onOpenStage`) | Works. Clicking cards navigates to `#3 Deep Workbench`. **Defect:** Strategy filter buttons (`all`, `consult`, `saas`) update `filter` state visually on the button, but did not change or highlight strategy-specific content on the cards. Fixed in Slice 0. |
| `#3 Deep Workbench` (`workbench`) | `src/components/WorkbenchFrame.jsx` | YES | YES (`activeStageId`, `subnav`, `attemptRevealed`, `selectedOption`, `copied`) | **Blocker Defect 1:** In tab `C2: Concepts & Diffs`, line 178 checked `c.naiveVsArchitect`, whereas `src/data/content.js` stores `c.naiveCode` and `c.architectCode`. As a result, all side-by-side code diffs were invisible! Fixed in Slice 0.<br>**Blocker Defect 2:** Opening a stage or clicking a multiple-choice option did not track observable competency mastery (`Seen < Attempted < Evidenced < Transferred < Retained`). Addressed in Slice 1–5. |
| `#4 5-Day Return` (`resumption`) | `src/components/ResumptionFrame.jsx` | YES | YES (`onResumeBench(5)`) | Works. Displays zero-guilt resumption card, but telemetry numbers (`4 of 6 layers verified`, `1 Intercept Logged`) were hardcoded static strings rather than reading real learner evidence state. Connected to real store in Slice 1 & Slice 7. |
| Topbar & ADHD Controls | `src/components/MiroTopbar.jsx` | YES | YES (`theme`, `audio`, `activeFrame`) | **Blocker Defect 3:** Missing ADHD Mode controls (`Blitz` vs `Deep Flow` density toggle and `15:00 Sprint Timer`) required by the specification. Restored in Slice 0. |

---

### 2.2 Stage-by-Stage Audit (Stages 1–6)

| Stage | Interactive Browser Simulator (`src/components/Simulators.jsx`) | Download (`sandboxArtifact`) | Transfer Quiz (`c4TransferTest`) | Official Source Verification Status |
| :--- | :--- | :--- | :--- | :--- |
| **Stage 01: Prompts as Specifications** | `Stage1Simulator` runs and toggles `naive` vs `architect` JSON key order. **Upgrade needed:** Restore 4-clause interactive XML Prompt Contract builder alongside schema key order toggle. | Downloads `stage01-prompt-contract.xml` via `Blob` URL (`handleDownloadArtifact`). Substitutes `venture` name. Valid XML template. | 3-option MCQ (`Healthcare Triage Pipeline`). Selecting an option changes `selectedOption` state and displays feedback. **Gap:** MCQ only; does not yet require written "WHY" explanation or randomize across 3 unseen scenarios (addressed in Slice 5). | **Verified:** Anthropic Prompt Engineering docs (*Use XML tags to structure your prompts*, *Chain of thought prompting*). Cited: `https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/use-xml-tags` & `https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/chain-of-thought` (Verified 2026-11-11). |
| **Stage 02: Give the Model Hands** | **MISSING IN `WorkbenchFrame.jsx`!** Rendered static fallback box `// Sentinel STAGE 02 active`. **Blocker Fixed in Slice 0:** Ported interactive `Stage2Simulator` (3-tier context budget meter + Poka-Yoke MCP output toggle). | Downloads `SKILL.md` (`Architecture & Governance Readiness Audit`). Valid YAML frontmatter (`name`, `description`) + Markdown SOP. | 3-option MCQ (`Legal Discovery Agent`). Works and updates state. | **Verified:** Claude Code Memory (`CLAUDE.md`) and Skills (`.claude/skills/<name>/SKILL.md`), plus Anthropic Engineering *Writing Effective Tools for AI Agents*. Cited: `https://code.claude.com/docs/en/memory`, `https://code.claude.com/docs/en/skills`, `https://www.anthropic.com/engineering/writing-tools-for-agents` (Verified 2026-11-11). |
| **Stage 03: Survival Loops** | `Stage3Simulator` runs interactive turn counter (`runTurn`), toggling between improvement (`git commit`) and regression (`git reset --hard HEAD`). | Downloads `verify_ratchet.sh`. Valid bash script running evaluation gate and `git reset --hard HEAD` on regression. | 3-option MCQ (`Autonomous Performance Tuning`). Works and updates state. | **Verified:** Andrej Karpathy's `autoresearch` (`program.md`, `train.py`, `prepare.py`) and Anthropic Engineering *Effective Harnesses for Long-Running Agents* (`init.sh`, `claude-progress.txt`, feature list). Cited: `https://github.com/karpathy/autoresearch` & `https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents` (Verified 2026-11-11). |
| **Stage 04: Graphs & Subagents** | **MISSING IN `WorkbenchFrame.jsx`!** Rendered static fallback box `// Sentinel STAGE 04 active`. **Blocker Fixed in Slice 0:** Ported interactive `Stage4Simulator` (Workflow vs. Isolated Subagents vs. Checkpointed `StateGraph` selector + context pollution calculator). | Downloads `code-scout.md` (`.claude/agents/code-scout.md`). Valid YAML frontmatter (`name`, `description`, `tools: Read, Grep, Glob`). | 3-option MCQ (`Competitive Due Diligence vs Invoice Parsing`). Works and updates state. | **Verified:** Claude Code Subagents (`.claude/agents/`), Anthropic *Building Effective Agents* & *Multi-Agent Research System*, and LangGraph `StateGraph` docs. Cited: `https://code.claude.com/docs/en/sub-agents`, `https://www.anthropic.com/engineering/building-effective-agents`, `https://www.anthropic.com/engineering/built-multi-agent-research-system`, `https://docs.langchain.com/oss/python/langgraph/overview` (Verified 2026-11-11). |
| **Stage 05: Gates & Hooks** | `Stage5Simulator` runs and toggles `PreToolUse` vs `Stop` hook events and exit codes `0`, `1`, `2`, updating `stdin` and `stderr` displays. | Downloads `settings.json` (`.claude/settings.json`). Uses valid nested `hooks: { PreToolUse: [{ matcher, hooks: [{ type: "command", command }] }] }` schema. | 3-option MCQ (`Fintech Database Migration Agent`). Works and updates state. **Gap:** Curriculum treats the evaluator as a given; needs full Evaluation & Security module (Slice 3). | **Verified:** Claude Code Hooks reference (`PreToolUse`, `PostToolUse`, `Stop`; exit code `0` allows, exit code `2` blocks and pipes `stderr` to Claude, exit code `1` is non-blocking error). Cited: `https://code.claude.com/docs/en/hooks` & `https://code.claude.com/docs/en/settings` (Verified 2026-11-11). |
| **Stage 06: Op-Model & Capstone** | `Stage6Simulator` currently renders a static 2-card comparison (`$25,000 Setup` vs `$149/mo`). **Blocker Fixed in Slice 0:** Upgraded to interactive Use-Case Viability & Token Margin Calculator so interaction changes state. | Downloads `ai-transformation-and-microsaas-scorecard.md`. Valid Markdown checklist. | 3-option MCQ (`React 17 -> 19 Migration Agent`). Works and updates state. | **Verified / Mixed:** Architecture synthesis is grounded in Stages 1–5 sources; commercial figures are illustrative models and must be separated into Core Capstone (Slice 5) + Optional Modules E & B (Slice 4). |

---

## 3. Epistemic Audit: Illustrative Numbers & Practitioner Heuristics vs. Documented Facts

Every quantitative claim in `src/data/content.js` and `src/components/Simulators.jsx` was audited to separate **DOC-PINNED FACTS** from **PRACTITIONER HEURISTICS** and **ILLUSTRATIVE SCENARIOS**:

| Claim / Number in Current Content | Location | True Epistemic Status | Official Source / Basis | Action Required (Slices 0 & 6) |
| :--- | :--- | :--- | :--- | :--- |
| **`exit code 2` blocks tool call and feeds `stderr` back to Claude; `exit code 1` is non-blocking error** | Stage 5 C1, C2, Simulator | `DOC-PINNED FACT` | Claude Code Hooks Docs (`https://code.claude.com/docs/en/hooks`) | Keep pinned; attach `sourceUrl`, `sourceTitle`, `lastVerified: "2026-11-11"`. |
| **Multi-agent systems use `~15x` more tokens than standard chat interactions** | Stage 4 C1, Stage 6 C1 | `DOC-PINNED FACT` | Anthropic Engineering: *How We Built Our Multi-Agent Research System* (`https://www.anthropic.com/engineering/built-multi-agent-research-system`) reports multi-agent interactions used ~15x more tokens than chat on average. | Keep pinned with exact citation to Anthropic's research article. |
| **Karpathy's `autoresearch` splits into `program.md`, `train.py`, `prepare.py` (`val_bpb` in 5-min budget)** | Stage 3 C2 | `DOC-PINNED FACT` | `https://github.com/karpathy/autoresearch` README & source files | Keep pinned with repository URL and date. |
| **`<150 lines` or `<200 lines` for `CLAUDE.md`** | Stage 1, 2, 6 | `PRACTITIONER HEURISTIC` | Claude Code docs (`https://code.claude.com/docs/en/memory`) recommend keeping `CLAUDE.md` concise and moving task-specific instructions to `.claude/skills/`, but `<150` / `<200 lines` is a community rule of thumb, not a hard parser limit. | Label explicitly as `PRACTITIONER HEURISTIC` (`ILLUSTRATIVE` threshold). |
| **`~100k tokens` context rot / attention degradation threshold** | Stage 3 C1, Stage 5 C1 | `PRACTITIONER HEURISTIC` / `ILLUSTRATIVE` | General long-context degradation phenomenon ("lost in the middle"); exact token threshold varies by model and task complexity. | Label `ILLUSTRATIVE` + `PRACTITIONER HEURISTIC`. |
| **`100 iterations overnight`** | Stage 3 C1 | `ILLUSTRATIVE` | Illustrative math (`12 runs/hour * 8 hours ≈ 96 runs` at 5 minutes per `autoresearch` run). | Label `ILLUSTRATIVE (Based on 5-min budget × 8 hrs)`. |
| **`$4.50 per run` / `$90/mo token bill on $20/mo plan`** | Stage 4, Stage 6 C1 | `ILLUSTRATIVE` | Worked unit-economics example illustrating margin collapse when high-token loops are sold under flat-rate pricing. | Label `ILLUSTRATIVE (Worked Unit-Economics Scenario)`. |
| **`42% vs 98% catch rate` and `18% borderline sepsis missed`** | Stage 1 Simulator & Quiz | `SIMULATED` / `ILLUSTRATIVE` | Fictional pedagogical scenario illustrating autoregressive token-commitment order (`verdict` before `rationale`). Not a clinical study. | Label `SIMULATED / ILLUSTRATIVE SCENARIO` so learners never mistake it for clinical data. |
| **`$25,000 Setup + $12,500/mo (88% margin)` & `$149/mo ($118 net)`** | Stage 6 Simulator | `ILLUSTRATIVE` / `MARKET OPINION` | Illustrative commercial pricing examples, not empirical benchmarks. | Label `ILLUSTRATIVE` and move commercial modeling into optional Module E / Module B (Slice 4). |

---

## 4. Prioritized Defect List & Slice 0 Blockers Fixed

1. **[P0 BLOCKER — FIXED IN SLICE 0] Hidden C2 Code Diffs (`WorkbenchFrame.jsx`):** Fixed `c.naiveCode && c.architectCode` rendering so all 18 Naive-vs-Architect code diffs render across Stages 1–6.
2. **[P0 BLOCKER — FIXED IN SLICE 0] Missing Interactive Simulators for Stages 2 & 4 (`Simulators.jsx`, `WorkbenchFrame.jsx`):** Implemented interactive `Stage2Simulator` (Context window budget allocator + Poka-Yoke MCP payload trimmer) and `Stage4Simulator` (Topology selector + Subagent context firewall calculator), and made `Stage6Simulator` interactive.
3. **[P0 BLOCKER — FIXED IN SLICE 0] Missing ADHD Modes (`Blitz` / `Deep Flow` toggle + `15:00 Sprint Timer`) & Input Keybind Collision (`MiroTopbar.jsx`, `App.jsx`, `WorkbenchFrame.jsx`):** Restored Blitz Mode toggle (collapses secondary prose to high-signal summary + primary lab action), 15-minute Sprint Timer in `MiroTopbar.jsx`, and guarded keyboard shortcuts (`1`–`4`) when typing in `<input>`/`<textarea>`.
4. **[P0 BLOCKER — FIXED IN SLICE 0] One-Command Start Script & Smoke Test (`package.json`, `scripts/smoke-test.mjs`):** Added `npm start` and `npm test` verifying build + all 6 stages + simulators + downloads + schema integrity.
5. **[P1 — SLICE 1] Observable Competency Spine (`content/competencies.json`):** Replace passive viewing with `Seen < Attempted < Evidenced < Transferred < Retained`.
6. **[P1 — SLICE 2] Real Terminal Labs & Deterministic Verifiers (`labs/stage-01..06`):** Invert hierarchy so downloadable local labs + deterministic `verify.mjs` JSON evidence unlock mastery, with `SIMULATED-BREAK` fallback capped at `Attempted`.
7. **[P1 — SLICE 3] Evaluation & Security Module (Stage 5 Extension):** Add comprehensive non-scalar grading, LLM-as-judge bias mitigation, regression sets, eval-gaming detection, cost/tracing, and security lab.
8. **[P2 — SLICE 4] Dual-Track Separation (Core Engineering vs. Optional Module E & Module B):** Separate core 6 stages from optional Consultancy (NIST AI RMF, ISO/IEC 42001, EU AI Act) and Micro-SaaS Customer Discovery modules; tag `ANALOGY` vs `CLAIM`.
9. **[P2 — SLICE 5] Runnable SENTINEL Capstone & Randomized Written Transfer Tests:** Ship runnable Stage 6 SENTINEL slice + 3 unseen scenarios per stage requiring written WHY explanations + anchored self-grading rubrics.
10. **[P2 — SLICE 6 & 7] Epistemic Linter, Design Evidence Page & Learning-Effectiveness Log:** Enforce citations via `scripts/lint-content.mjs`, soften neuroscience framing, and add Pre-Test / Post-Test / 7-Day Retention JSON export + `docs/USER_TEST_PLAN.md`.
