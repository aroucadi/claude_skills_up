# AGENTIC FIELD MANUAL 2.1 — SLICE 0.5: NORTH STAR RETROFIT, TRACEABILITY, GAP ANALYSIS & DRIFT REPORT

**Date:** 2026-11-11  
**Scope:** Retrofit of Slice 1 (`content/competencies.json`) and `src/data/content.js` against the two real-world practitioner North Stars before any Slice 2 work begins.

---

## 1. Observable Deliverable-Based North Star Tasks

Every task below is written as an observable, client- or customer-facing capability (`"I can do X and hand over deliverable Y"`), never as passive comprehension.

### North Star A: AI Transformation Consultancy (`NS-A-01` .. `NS-A-09`)

| Task ID | Observable Client Task ("I can do X for a real enterprise client") | Concrete Client Deliverable |
| :--- | :--- | :--- |
| **`NS-A-01`** | **Workflow Disqualification & Portfolio Triage:** I can audit a client's proposed backlog of "AI agent" ideas, disqualify workflows that belong in deterministic code or lack an objective verifier, and deliver a ranked Go/No-Go investment matrix measured against stated disqualifier thresholds. | *AI Initiative Qualification & Disqualification Scorecard* |
| **`NS-A-02`** | **Shadow-Prompting Remediation (XML Contract Standard):** I can replace an enterprise team's unversioned chat prompts with version-controlled XML prompt contracts that isolate untrusted inputs and enforce reasoning-before-verdict schemas for auditability. | *Versioned XML Prompt Contract Library & Schema Standard* |
| **`NS-A-03`** | **3-Tier Enterprise Context & MCP Gateway Architecture:** I can refactor a client's bloated global system prompts and raw ERP/CRM REST dumps into a 3-tier architecture (`CLAUDE.md` targeting under 200 lines per official Claude Code Memory docs, on-demand `.claude/skills/`, and redacted/minimized MCP tool gateways). | *Repository Context Architecture & MCP Data-Minimization Spec* |
| **`NS-A-04`** | **Target Topology & HITL Escalation Design:** I can right-size an enterprise multi-step workflow along the Escalation Ladder (Deterministic Workflow vs. Read-Only Subagent Firewalls vs. Checkpointed `StateGraph` with mandatory Human-in-the-Loop approval gates before high-risk mutations). | *Agent Topology Blueprint & HITL Checkpoint Specification* |
| **`NS-A-05`** | **Executable Policy-as-Code Guardrails (Hooks):** I can translate prose rules from a client's "Responsible AI Policy PDF" into deterministic OS/harness lifecycle hooks (`PreToolUse`, `PostToolUse`, `Stop` returning `exit code 2`) that physically block unauthorized file edits, secret leaks, or destructive SQL. | *Executable `.claude/settings.json` Hook Firewall & Test Suite* |
| **`NS-A-06`** | **Non-Scalar Domain Evaluation & Anti-Gaming Harness:** I can build a golden regression dataset and multi-layered evaluation harness (deterministic invariants + bias-mitigated rubric grader) for subjective enterprise workflows (e.g., contract review, compliance triage) that detects reward-hacking/eval-gaming. | *Domain Evaluation Suite, Golden Fixture Set & Anti-Gaming Verifier* |
| **`NS-A-07`** | **Regulatory & Governance Framework Mapping:** I can map a client's technical agent controls (prompt contracts, MCP minimization, HITL checkpoints, `exit 2` hooks, eval logs) directly to **NIST AI RMF 1.0** (`GOVERN`, `MAP`, `MEASURE`, `MANAGE`), **ISO/IEC 42001**, and **EU AI Act** risk tiers without claiming technical hooks alone equal legal compliance. | *NIST AI RMF / ISO 42001 / EU AI Act Control Traceability Matrix* |
| **`NS-A-08`** | **Adversarial Security & Prompt-Injection Hardening:** I can threat-model an enterprise agent against indirect prompt injection (via untrusted docs/tickets/emails), tool over-privilege, and credential exfiltration, implementing least-privilege tool scoping and input-to-action isolation. | *Agent Threat Model & Prompt-Injection Defense Verification Report* |
| **`NS-A-09`** | **FinOps Telemetry, Tracing & SLA Cost Modeling:** I can instrument an enterprise agent workflow with per-task token/cost telemetry, latency tracing, retry circuit breakers, and fallback routing so CFO/FinOps stakeholders have predictable unit costs. | *Agent FinOps Cost Model & Observability Runbook* |

---

### North Star B: Agentic Micro-SaaS Builder (`NS-B-01` .. `NS-B-09`)

| Task ID | Observable Customer/Founder Task ("I can do X to ship & validate a real Micro-SaaS") | Concrete Product / Business Deliverable |
| :--- | :--- | :--- |
| **`NS-B-01`** | **Pre-Code Problem Discovery & Mom-Test Validation:** I can conduct structured customer discovery interviews with target buyers (without pitching my AI architecture), extract current workflow pain and existing spend, and falsify or validate demand against a stated interview threshold before writing agent code. | *Customer Discovery Interview Script & Validated Evidence Log* |
| **`NS-B-02`** | **Narrow Vertical Wedge & Falsifiable Pricing Hypothesis:** I can define a narrow, verifiable B2B outcome wedge (instead of a generic "AI copilot") and formulate a falsifiable pricing and retention hypothesis measured against a stated threshold and anchored to customer value rather than flat-rate token bankruptcy. | *Wedge Specification & Falsifiable Pricing/Retention Experiment Card* |
| **`NS-B-03`** | **Reliable Core Extraction/Audit Engine (XML + Reasoning-First):** I can build a zero-fine-tuning vertical extraction or audit pipeline using XML input delimiters, negative invariants, and reasoning-before-verdict schemas that downstream application code parses reliably (measured against a stated threshold on a golden fixture set). | *Production XML Prompt Contract & Deterministic Parser Module* |
| **`NS-B-04`** | **Mistake-Proof (Poka-Yoke) Vertical Tool & Skill Layer:** I can wrap messy third-party B2B APIs (Shopify, Jira, Stripe, GitHub, EHRs) into low-token, self-correcting agent tools (per Anthropic's *Building Effective Agents* & *Writing Effective Tools for Agents*) and modular `.claude/skills/` playbooks that prevent multi-turn retry spirals. | *Poka-Yoke Tool Adapter & On-Demand Skill Package* |
| **`NS-B-05`** | **Unattended Monotonic Improvement Engine (Ratchet Loop):** I can build an autonomous improvement loop (`feature_list.json` + `claude-progress.txt` + immutable evaluator + automated `git reset --hard` on regression) that ships verified improvements across fresh sessions without compounding drift. | *Executable Multi-Session Ratchet Harness (`verify_ratchet.sh` + State Schema)* |
| **`NS-B-06`** | **Cost-Isolated Parallel Research / Migration Pipeline:** I can architect an Orchestrator + Read-Only Subagent fan-out (or checkpointed `StateGraph`) that processes large customer repositories or document sets in parallel while routing subagent exploration to lower-cost models to preserve SaaS gross margins. | *Subagent Context-Firewall Spec & Tiered Model Routing Config* |
| **`NS-B-07`** | **Multi-Tenant Safety & CISO-Ready Execution Sandbox:** I can enforce deterministic pre-execution gates (`PreToolUse` / `Stop` `exit code 2` hooks and sandboxed permissions) so a customer's tenant data or repository cannot be corrupted by a hallucinated command. | *Tenant Safety Gate Configuration & Security Proof Artifact* |
| **`NS-B-08`** | **Domain Regression Benchmark & Eval Moat:** I can curate a corpus of real-world domain failure cases into an automated regression grader that catches silent quality regressions, LLM-as-judge biases, and reward-hacking (measured against a stated separation threshold) before any prompt/model update hits production. | *Automated Golden Eval Suite & CI Regression Gate* |
| **`NS-B-09`** | **COGS Unit-Economics Audit & Kill/Pivot/Scale Telemetry:** I can calculate true net margin per completed customer job (accounting for the ~15× multi-agent token multiplier vs. chat documented in Anthropic's *Multi-Agent Research System*, retries, prompt caching, and payment fees) and instrument hard per-run cost caps. | *Micro-SaaS Unit Economics Calculator & Run-Cap Circuit Breaker* |

---

### North Star C: Agentic Platform & Open-Source Infrastructure Architect (`NS-C-01` .. `NS-C-09`)
*Agentic DevOps, BYOK Gateways & Ephemeral Sandbox Engineering*

#### The FOUNDRY North Star Triad
North Star C provides the structural and runtime bedrock completing the FOUNDRY Triad:

```
+---------------------------------------------------------------------------------------------------+
|                                  THE FOUNDRY NORTH STAR TRIAD                                     |
+---------------------------------------------------------------------------------------------------+
|                                                                                                   |
|     NORTH STAR A: THE ADVISOR                         NORTH STAR B: THE CREATOR                   |
|     AI Transformation Consultancy                     Agentic Micro-SaaS Builder                  |
|     "I audit, govern, and architect                   "I discover pain, build vertical software,  |
|      agent roadmaps for enterprise clients."           and monetize autonomous B2B products."     |
|                                                                                                   |
|                                                 ^                                                 |
|                                                 | Supported & Powered by                          |
|                                                 v                                                 |
|                                                                                                   |
|                                    NORTH STAR C: THE OPERATOR                                     |
|                       Agentic Platform & Open-Source Infrastructure Architect                     |
|                       (Agentic DevOps & AI Platform Engineering)                                  |
|                       "I build, secure, and scale multi-tenant agent runtimes,                    |
|                        BYOK gateways, ephemeral sandboxes, and open-source tooling rails."        |
|                                                                                                   |
+---------------------------------------------------------------------------------------------------+
```

- **Target Learner Profile:** Senior Platform Engineers, Staff DevOps/SREs, AI Infrastructure Leads, and Systems Architects responsible for deploying, securing, and scaling agent runtimes for internal enterprise teams (Track A) or multi-tenant SaaS products (Track B).
- **Core Value Proposition:** Build and maintain the shared execution infrastructure: zero-retention Bring-Your-Own-Keys (BYOK) proxies, ephemeral Docker/gVisor container sandboxes, federated Model Context Protocol (MCP) gateways, open-source orchestration adapters (LangGraph, CrewAI, AutoGen, Cline, OpenHands), and automated EvalOps pipelines.
- **Dual-Path Integration Model:**
  1. *Mode A: Bring-Your-Own-Keys (BYOK) Plug-and-Play*: Client/tenant-managed keys, client-side/in-memory key storage (`memory`, `session`, `local`), zero-retention proxying (LiteLLM/FastAPI), wholesale provider pricing with $0 token markup, and strict egress policies.
  2. *Mode B: Hosted Managed Infrastructure*: Ephemeral microVM/container sandboxes (Docker/gVisor), platform-issued virtual keys with hourly spend caps, automated credit metering, real-time Stripe billing sync, and enterprise SLA isolation.

| Task ID | Observable Engineer Task ("I can do X in a real engineering environment") | Concrete Deliverable Artifact | Mapped Competencies |
| :--- | :--- | :--- | :--- |
| **`NS-C-01`** | **Zero-Retention BYOK LLM Gateway & Virtual Key Proxy:** I can architect and deploy an enterprise LLM reverse-proxy (LiteLLM/FastAPI) that accepts client-provided API keys, enforces zero-retention in-memory streaming, and issues platform virtual keys with hard hourly spend caps and rate limits. | *Production BYOK Proxy Configuration, Virtual Key Schema & Zero-Retention Audit Runbook* | `S2-C3`, `S5-C1`, `S6-C2` |
| **`NS-C-02`** | **Ephemeral Container Sandboxing & Execution Isolation:** I can configure an automated on-demand sandbox engine (Docker/gVisor/microVMs) with restricted network egress, non-root privileges, and strict resource quotas for executing untrusted agent code and terminal commands. | *Hardened OCI Container Sandbox Engine & Network Isolation Test Harness* | `S5-C1`, `S5-C2`, `S6-C1` |
| **`NS-C-03`** | **Federated Enterprise MCP Gateway & Service Mesh:** I can deploy and federate multiple Model Context Protocol (MCP) servers across departmental boundaries, implementing mutual TLS (mTLS), OAuth2 token scoping, and centralized tool registry discovery. | *Federated MCP Gateway Specification & Mutual Auth Configuration* | `S2-C1`, `S2-C2`, `S2-C3` |
| **`NS-C-04`** | **Open-Source Multi-Agent Orchestration Adapter (LangGraph / CrewAI):** I can build production adapters that integrate open-source orchestration engines (LangGraph `StateGraph`, CrewAI Flows) with durable PostgreSQL state checkpointers and Human-in-the-Loop approval queues. | *Production LangGraph/CrewAI Runtime Adapter & Distributed State Store Spec* | `S4-C1`, `S4-C2`, `S4-C3` |
| **`NS-C-05`** | **Continuous EvalOps CI/CD Regression Pipeline:** I can build an automated GitHub Actions pipeline that executes golden agent evaluation suites against pull requests, detects prompt regressions or eval-gaming, and gates merges on deterministic passing criteria. | *EvalOps GitHub Actions Workflow, Golden Fixture Matrix & Gate Policy* | `S3-C1`, `S5-C3`, `S5-C4` |
| **`NS-C-06`** | **Prompt Caching & Multi-Tier Model Cascade Optimizer:** I can instrument an intelligent routing layer that maximizes Anthropic prompt caching breakpoints across multi-turn sessions and dynamically cascades requests across Haiku, Sonnet, and Opus to cut token COGS. | *Prompt Caching Optimization Engine & Tiered Model Router Module* | `S1-C1`, `S2-C3`, `S4-C2`, `S6-C2` |
| **`NS-C-07`** | **Autonomous Coding Agent Harness (Cline / OpenHands / Aider):** I can configure and operate headless autonomous coding workflows in CI/CD using Claude Code (`-p`), OpenHands, or Aider to automatically resolve issues, update dependencies, and open tested pull requests. | *Headless Autonomous Coding Runner & GitHub App Integration Spec* | `S3-C1`, `S3-C2`, `S4-C1`, `S6-C1` |
| **`NS-C-08`** | **Multi-Tenant FinOps, Token Metering & Stripe Usage Billing:** I can design a real-time token and compute telemetry pipeline that aggregates usage across tenants, calculates gross margins, and synchronizes usage-based billing events to Stripe Metered Billing. | *Multi-Tenant Token Telemetry Pipeline & Stripe Metering Ingestion Service* | `S2-C3`, `S4-C4`, `S6-C2` |
| **`NS-C-09`** | **High-Availability Agent State Recovery & Circuit Breakers:** I can implement distributed state persistence, dead-letter queues, and automated circuit breakers that detect agent retry loops, halt runaway spend, and enable zero-loss state recovery after cluster restarts. | *Fault-Tolerant State Recovery Architecture & Runaway Circuit-Breaker Suite* | `S3-C1`, `S4-C3`, `S5-C2`, `S6-C3` |

---

## 2. Competency-to-North-Star Traceability Matrix

Each of the 23 existing competencies in `content/competencies.json` (`S1-C1` .. `S6-C3`) has been audited against `NS-A-01..09` and `NS-B-01..09`. No mapping was forced; competencies that only test internal curriculum mechanics or generic classroom recall without producing a North Star deliverable are mapped to `[]` (Orphans).

| Competency ID | Stage | Observable Statement Summary | Mapped North Star Tasks (`northstar_task_ids`) | Mapping Rationale |
| :--- | :---: | :--- | :--- | :--- |
| **`S1-C1`** | 1 | Wraps untrusted source files/logs inside XML delimiter tags (`<target_file>`, `<error_log>`). | `["NS-A-02", "NS-A-08", "NS-B-03"]` | Directly builds the input-isolation boundary for enterprise prompt contracts and SaaS extraction pipelines. |
| **`S1-C2`** | 1 | Orders schemas so diagnostic reasoning fields (`<diagnosis>`, `clinical_rationale`) precede boolean verdicts/patches. | `["NS-A-02", "NS-B-03"]` | Core mechanism for auditable enterprise decisions and high-reliability SaaS structured outputs. |
| **`S1-C3`** | 1 | Replaces vague adjectives with testable negative invariants inside `<invariants>`. | `["NS-A-02", "NS-B-03"]` | Prevents signature drift and unauthorized mutations in both client codebases and SaaS workers. |
| **`S1-C4`** | 1 | Diagnoses token-order causality failures in an unseen domain with a written causal explanation. | `[]` *(ORPHAN — Assessment-Only)* | Tests conceptual transfer via a written quiz, but does not itself produce a client or SaaS artifact. |
| **`S2-C1`** | 2 | Prunes bloated `CLAUDE.md` down to concise universal invariants and extracts playbooks to `.claude/skills/`. | `["NS-A-03", "NS-B-04"]` | Directly produces the 3-Tier Context Architecture deliverable for enterprise repos and SaaS workspaces. |
| **`S2-C2`** | 2 | Authors valid `.claude/skills/<name>/SKILL.md` with trigger-specific YAML frontmatter. | `["NS-A-03", "NS-B-04"]` | Core reusable skill packaging deliverable for client teams and vertical SaaS workflows. |
| **`S2-C3`** | 2 | Refactors raw 40KB API dump tool into a Poka-Yoke agent tool with bounded inputs and recovery hints. | `["NS-A-03", "NS-B-04", "NS-B-09"]` | Directly delivers MCP data minimization and token-saving tool ergonomics. |
| **`S2-C4`** | 2 | Transfers progressive disclosure and Poka-Yoke ergonomics to an unseen domain scenario in writing. | `[]` *(ORPHAN — Assessment-Only)* | Written transfer justification rather than a standalone client/customer deliverable. |
| **`S3-C1`** | 3 | Implements 3-zone ratchet harness separating mutable code from immutable evaluator + `git reset --hard`. | `["NS-A-05", "NS-B-05"]` | Core unattended loop safety mechanism for both enterprise code modernization and overnight SaaS engines. |
| **`S3-C2`** | 3 | Structures multi-session state bridge using `feature_list.json` and `claude-progress.txt`. | `["NS-B-05"]` | Directly enables multi-session autonomous execution without context rot. |
| **`S3-C3`** | 3 | Demonstrates why a single-turn Stage 02 tool call fails on a multi-step regression task in the lab. | `[]` *(ORPHAN — Pedagogical Scaffolding)* | Internal curriculum contrast ("why Stage 2 fails on Stage 3") rather than an external deliverable. |
| **`S3-C4`** | 3 | Designs a monotonic ratchet and cross-session handoff protocol for an unseen domain in writing. | `[]` *(ORPHAN — Assessment-Only)* | Written transfer check; supports verification of `NS-B-05` but is not a distinct client task. |
| **`S4-C1`** | 4 | Creates scoped read-only subagent (`.claude/agents/code-scout.md`) restricted to `Read, Grep, Glob`. | `["NS-A-04", "NS-B-06"]` | Directly delivers context-firewall subagent isolation for enterprise audits and SaaS research fan-out. |
| **`S4-C2`** | 4 | Selects minimum viable topology along Escalation Ladder (Workflow vs. Subagents vs. StateGraph). | `["NS-A-01", "NS-A-04", "NS-B-06"]` | Core consulting deliverable preventing 15× token burn on fixed sequential workflows. |
| **`S4-C3`** | 4 | Configures cyclic graph state schema with conditional retry edge and HITL interrupt checkpoint. | `["NS-A-04", "NS-B-06"]` | Directly delivers the Human-in-the-Loop governance gate and resilient graph state machine. |
| **`S4-C4`** | 4 | Evaluates an unseen multi-system architecture proposal and replaces a 15× swarm with right-sized topology. | `["NS-A-01", "NS-B-09"]` | Directly mirrors a paid AI Transformation architecture review and SaaS COGS audit. |
| **`S5-C1`** | 5 | Writes `PreToolUse` hook in `.claude/settings.json` blocking protected files with `exit code 2` + `stderr`. | `["NS-A-05", "NS-B-07"]` | Flagship policy-as-code deliverable for enterprise governance and multi-tenant SaaS safety. |
| **`S5-C2`** | 5 | Demonstrates why `exit code 1` fails to block and configures a `Stop` hook returning `exit code 2` on test fail. | `["NS-A-05", "NS-B-07"]` | Essential for deterministic CI/test enforcement before an agent can declare completion. |
| **`S5-C3`** | 5 | Builds an eval grader and golden regression set for a non-scalar domain and detects an eval-gaming transcript. | `["NS-A-06", "NS-B-08"]` | Directly delivers the domain evaluation harness and reward-hacking detector for clients and SaaS products. |
| **`S5-C4`** | 5 | Designs defense-in-depth gate and evaluation architecture for an unseen high-risk domain. | `["NS-A-06", "NS-A-08"]` | Synthesizes prompt-injection defense, LLM-as-judge bias mitigation, and `exit 2` gates for high-risk client domains. |
| **`S6-C1`** | 6 | Ships and runs an end-to-end SENTINEL capstone slice combining Stages 1–5 with deterministic verifier. | `["NS-B-03", "NS-B-05", "NS-B-07", "NS-B-08"]` | End-to-end reference engineering implementation combining contract, ratchet, subagent, hook, and eval. |
| **`S6-C2`** | 6 | Audits proposed AI systems against the 3 disqualifying gates (Code Fits, Missing Verifier, Token Margin). | `["NS-A-01", "NS-B-02", "NS-B-09"]` | Directly produces the executive portfolio triage and SaaS unit-economics viability audit. |
| **`S6-C3`** | 6 | Diagnoses compound multi-layer failures in an unseen production case and maps each to its layer fix. | `["NS-A-01", "NS-A-04"]` | Directly mirrors a production rescue diagnostic engagement for an enterprise or startup team. |

---

### 2.1 ORPHAN Competencies (`northstar_task_ids: []`) — Keep / Cut / Refactor Decisions

Four competencies mapped to `[]` because they describe internal pedagogical mechanics or pure assessment modalities rather than standalone client/customer tasks:

1. **`S1-C4` (Stage 1 Written Transfer Diagnosis)** — `northstar_task_ids: []`
   - **Recommendation:** **KEEP AS ASSESSMENT GATE FOR `S1-C1..C3` (DO NOT COUNT AS SEPARATE DELIVERABLE)**
   - **Reason:** Under Core Principle #1 and Slice 1, `Transferred` is a *mastery level* (`Seen < Attempted < Evidenced < Transferred < Retained`) achieved by applying Stage 1 skills to an unseen domain. Keeping `S1-C4` as the transfer gate prevents learners from memorizing the `checkout.ts` lab, even though clients pay for the prompt contract (`NS-A-02` / `NS-B-03`), not the quiz answer.
2. **`S2-C4` (Stage 2 Written Transfer Justification)** — `northstar_task_ids: []`
   - **Recommendation:** **KEEP AS ASSESSMENT GATE FOR `S2-C1..C3`**
   - **Reason:** Verifies the learner can diagnose context bloat and raw API dumps in an unseen industry before claiming `Transferred` mastery on `NS-A-03` / `NS-B-04`.
3. **`S3-C3` ("Demonstrates why a single-turn Stage 02 tool call fails on a multi-step regression task")** — `northstar_task_ids: []`
   - **Recommendation:** **MERGE INTO `S3-C1` LAB STEP 1 (CUT AS STANDALONE COMPETENCY IN FUTURE REVISION, KEEP ID FOR BACKWARD COMPATIBILITY)**
   - **Reason:** Feeling the failure of Stage 2's approach is Core Principle #3 (a mandatory step inside the Stage 3 lab), not a separate capability a client hires you for.
4. **`S3-C4` (Stage 3 Written Transfer Protocol)** — `northstar_task_ids: []`
   - **Recommendation:** **KEEP AS ASSESSMENT GATE FOR `S3-C1..C2`**
   - **Reason:** Acts as the unseen-domain transfer verifier for `NS-B-05`.

---

### 2.2 UNCOVERED North Star Tasks (0 Mapped Competencies = Content Backlog)

The following **4 North Star tasks currently have ZERO competencies in `content/competencies.json`**, exposing our exact curriculum blind spots:

1. **`NS-A-07` (Regulatory & Governance Framework Mapping — NIST AI RMF 1.0, ISO/IEC 42001, EU AI Act):**
   - **Status:** **UNCOVERED (0 competencies)**
   - **Why:** Current `src/data/content.js` mentions "governance" in prose and draws analogies to `exit 2` hooks, but never teaches or assesses real NIST AI RMF functions (`GOVERN`, `MAP`, `MEASURE`, `MANAGE`), ISO/IEC 42001 AIMS clauses, or EU AI Act risk classification.
   - **Where Resolved:** **Slice 4 (`Module E: AI Transformation Consultancy`)**.
2. **`NS-A-09` (FinOps Telemetry, Tracing & SLA Cost Modeling):**
   - **Status:** **UNCOVERED (0 competencies)**
   - **Why:** Current content quotes illustrative numbers (`$4.50 per run`, `~15× tokens`) in C1 failure stories, but has no lab or exercise where the learner instruments trace logs, calculates prompt-caching discounts, or enforces a hard dollar/token budget cap per task.
   - **Where Resolved:** **Slice 3 (Observability, Tracing & Cost Modeling section + lab check)**.
3. **`NS-B-01` (Pre-Code Problem Discovery & Mom-Test Validation):**
   - **Status:** **UNCOVERED (0 competencies)**
   - **Why:** Current app lets a user type a venture name on a sticky note (`Sentinel RFP Bid Auditor`) and immediately jump to engineering stages, pretending architecture equals customer discovery.
   - **Where Resolved:** **Slice 4 (`Module B: Micro-SaaS Builder` — real out-of-app interview script, interview log for N interviews, and pain validation)**.
4. **`NS-B-02` (Partial Coverage only via `S6-C2` — Falsifiable Pricing & Retention Hypothesis):**
   - **Status:** **PARTIALLY UNCOVERED (No dedicated customer-validation competency)**
   - **Why:** `S6-C2` checks token COGS math, but does not require formulating a falsifiable willingness-to-pay and 30-day retention hypothesis with real buyers.
   - **Where Resolved:** **Slice 4 (`Module B: Micro-SaaS Builder`)**.

*(Note: `NS-A-06`, `NS-A-08`, and `NS-B-08` have competency placeholders `S5-C3` and `S5-C4` added in Slice 1, but their actual teaching content and lab verifier do not exist in `src/data/content.js` yet—they are the #1 engineering backlog item for Slice 3!)*

---

### 2.3 North Star C Competency Mapping & Bedrock Synergy Matrix

North Star C (`NS-C-01` .. `NS-C-09`) bridges the technical and operational gap between Enterprise Consultancy (Track A) and Micro-SaaS Product (Track B). Each of the 9 tasks maps directly to the 6 Invariant Layers of FOUNDRY:

| Task ID | North Star C Platform Task | Primary Invariant Layer | Mapped Core Competencies | Operational Foundation Provided to Triad |
| :--- | :--- | :--- | :--- | :--- |
| **`NS-C-01`** | Zero-Retention BYOK Gateway & Virtual Key Proxy | Layer 02 & Layer 05 | `S2-C3`, `S5-C1`, `S6-C2` | Powers Track A client data-sovereignty mandates & Track B multi-tenant API cost isolation. |
| **`NS-C-02`** | Ephemeral Container Sandboxing & Execution Isolation | Layer 05 & Layer 06 | `S5-C1`, `S5-C2`, `S6-C1` | Enforces zero-trust execution for Track A enterprise repos & Track B customer code runtimes. |
| **`NS-C-03`** | Federated Enterprise MCP Gateway & Service Mesh | Layer 02 (Context & Tools) | `S2-C1`, `S2-C2`, `S2-C3` | Unifies cross-department tool registries for Track A & exposes standard API connectors for Track B. |
| **`NS-C-04`** | Open-Source Multi-Agent Orchestration Adapter | Layer 04 (Graphs & Topologies) | `S4-C1`, `S4-C2`, `S4-C3` | Integrates LangGraph/CrewAI state checkpointers with Track A HITL approval & Track B background workers. |
| **`NS-C-05`** | Continuous EvalOps CI/CD Regression Pipeline | Layer 03 & Layer 05 | `S3-C1`, `S5-C3`, `S5-C4` | Delivers automated PR regression gates for Track A governance audits & Track B release safety. |
| **`NS-C-06`** | Prompt Caching & Model Cascade Optimizer | Layer 01 & Layer 02 | `S1-C1`, `S2-C3`, `S4-C2`, `S6-C2` | Minimizes input latency/costs for Track A call centers & maximizes gross margins for Track B SaaS COGS. |
| **`NS-C-07`** | Autonomous Coding Agent Harness | Layer 03 & Layer 04 | `S3-C1`, `S3-C2`, `S4-C1`, `S6-C1` | Automates migrations for Track A enterprise codebases & ships monotonic features for Track B products. |
| **`NS-C-08`** | Multi-Tenant FinOps, Token Metering & Stripe Billing | Layer 02 & Layer 06 | `S2-C3`, `S4-C4`, `S6-C2` | Feeds chargeback telemetry to Track A CFOs & bills metered usage credits to Track B SaaS customers. |
| **`NS-C-09`** | High-Availability State Recovery & Circuit Breakers | Layer 03, 04, 05 | `S3-C1`, `S4-C3`, `S5-C2`, `S6-C3` | Prevents runaway spending loops for Track A and guarantees zero-downtime persistence for Track B. |

---

## 3. Task-by-Task Gap Analysis & Ranked Content Backlog

### 3.1 Detailed Gap Table Across All 27 North Star Tasks (The FOUNDRY Triad)

| Task ID | Required Practitioner Knowledge | Current Coverage in `src/data/content.js` | What Is Missing (Gap to Close) | Target Slice |
| :--- | :--- | :--- | :--- | :---: |
| **`NS-A-01`** | 3-Gate Disqualifier (Deterministic code fit, objective verifier existence, outcome-to-token margin). | Stage 6 C2 & `Stage6Simulator` cover the 3 gates conceptually. | Needs a runnable Capstone evaluation where the learner audits a portfolio manifest and gets verified via `verify.mjs`. | Slice 2 & 5 |
| **`NS-A-02`** | XML input delimiting, negative invariants, left-to-right token causality (`<diagnosis>` before `<verdict>`). | Stage 1 C1, C2, and `stage01-prompt-contract.xml` cover the concepts well. | Needs a deterministic local lab (`labs/stage-01/verify.mjs`) that parses a learner's refactored contract and fails if reasoning keys follow verdict keys. | Slice 2 |
| **`NS-A-03`** | `CLAUDE.md` (<200L doc recommendation), `.claude/skills/<name>/SKILL.md` progressive disclosure, MCP payload minimization. | Stage 2 C1, C2, and `Stage2Simulator` explain the 3 tiers. | Needs a real local lab (`labs/stage-02/verify.mjs`) where the learner splits a bloated `CLAUDE.md` into a valid `SKILL.md` and trims a 40KB tool payload. | Slice 2 |
| **`NS-A-04`** | Anthropic's Workflow vs. Agent taxonomy, `.claude/agents/*.md` tool scoping, LangGraph `StateGraph` + Checkpointer HITL pause. | Stage 4 C2 and `code-scout.md` cover subagent frontmatter and basic `StateGraph` snippet. | Needs a local verifier checking `.claude/agents/code-scout.md` restricts mutating tools (`Edit`, `Write`, `Bash`) and validates topology routing. | Slice 2 |
| **`NS-A-05`** | Claude Code Hooks (`PreToolUse`, `PostToolUse`, `Stop`), `stdin` JSON schema, `exit code 2` vs `exit code 1`, `stderr` feedback channel. | Stage 5 C1, C2, `Stage5Simulator`, and `settings.json` cover this accurately. | Needs executable `labs/stage-05/verify.mjs` that pipes real `PreToolUse` JSON payloads into the hook command and asserts `exit code 2` + `stderr`. | Slice 2 |
| **`NS-A-06`** | Non-scalar rubric design, deterministic vs. rubric vs. LLM-as-judge trade-offs, position/verbosity/self-preference bias mitigations, golden sets, eval-gaming detection. | **0% COVERED IN `content.js`!** Currently the curriculum assumes `prepare.py` or `npm test` already exists. | Full **Evaluation Module** teaching how to build graders for subjective domains, mitigate judge biases, and catch an agent gaming a snapshot/test. | **Slice 3 (P0)** |
| **`NS-A-07`** | Verified structure of **NIST AI RMF 1.0**, **ISO/IEC 42001**, and **EU AI Act** risk tiers; honest distinction between technical hooks (analogies) and organizational governance. | **0% COVERED IN `content.js`!** Currently conflates `exit 2` hooks with full enterprise governance without citing real standards. | Dedicated optional **Module E** with verified citations to NIST AI RMF, ISO/IEC 42001, and EU AI Act, plus a worked enterprise case study and `ANALOGY` tags. | **Slice 4 (P0)** |
| **`NS-A-08`** | Indirect prompt injection via untrusted data, privilege escalation via unscoped tools, secret exfiltration via bash/network calls. | Only briefly mentioned in Stage 1 (XML tags) and Stage 5 (`PreToolUse` blocking `.env`). | Dedicated security section in **Slice 3** covering indirect prompt injection, permission scoping, and secrets handling with lab verification. | **Slice 3 (P0)** |
| **`NS-A-09`** | Per-task token accounting, prompt caching math, multi-agent token multipliers (~15×), latency/cost trace logging, circuit-breaker budgets. | Mentioned only as failure anecdotes in Stage 4 & Stage 6. | Concrete **Observability, Tracing & Cost Modeling** sub-module in **Slice 3** with deterministic cost-cap verification. | **Slice 3 (P1)** |
| **`NS-B-01`** | The Mom Test interview methodology, problem validation before coding, extracting past behavior vs. future compliments, interview quotas. | **0% COVERED IN `content.js`!** Landing page jumps straight from naming a venture to coding prompts. | Dedicated optional **Module B** requiring out-of-app customer discovery: Mom Test script generator, interview evidence table, and validation gate. | **Slice 4 (P0)** |
| **`NS-B-02`** | Falsifiable pricing & retention hypotheses, outcome-aligned pricing vs. flat-rate subscription traps, pre-registered kill criteria. | Stage 6 discusses margin traps qualitatively but offers no structured hypothesis builder. | Falsifiable pricing/retention hypothesis builder and unit-economics stress test inside **Module B** (Slice 4) & reframed Stage 6 case study (Slice 5). | **Slice 4 & 5** |
| **`NS-B-03`** | Same core engineering foundation as `NS-A-02` applied to automated SaaS parsing pipelines. | Covered conceptually in Stage 1. | Needs deterministic local lab verification (`labs/stage-01/verify.mjs`) and unseen transfer scenarios (`Slice 5`). | Slice 2 & 5 |
| **`NS-B-04`** | Poka-Yoke tool design, enum parameter locking, actionable error hints, progressive skill loading. | Covered conceptually in Stage 2. | Needs deterministic tool-output trimmer & error-hint verifier in `labs/stage-02/verify.mjs`. | Slice 2 |
| **`NS-B-05`** | Karpathy's 3-zone ratchet + Anthropic's Initializer/Worker multi-session harness (`feature_list.json`, `claude-progress.txt`). | Covered conceptually in Stage 3. | Needs executable `labs/stage-03/verify.mjs` testing rollback on regression and `feature_list.json` integrity. | Slice 2 |
| **`NS-B-06`** | Subagent context isolation (`.claude/agents/`) and model-tier routing to control 15× token multiplier. | Covered conceptually in Stage 4. | Needs executable `labs/stage-04/verify.mjs` verifying subagent tool restrictions and topology selection. | Slice 2 |
| **`NS-B-07`** | Deterministic `PreToolUse` / `Stop` `exit code 2` hooks protecting tenant boundaries and test suites. | Covered conceptually in Stage 5. | Needs executable `labs/stage-05/verify.mjs` and Stage 6 integrated SENTINEL capstone (`labs/stage-06-capstone/`). | Slice 2 & 5 |
| **`NS-B-08`** | Golden regression sets, non-scalar graders, catching reward-hacking/snapshot tampering in autonomous loops. | **0% COVERED IN `content.js`!** (Assumes evaluator is already given). | Addressed in **Slice 3 (`labs/stage-05-evals/`)** where the learner writes a grader and catches a gaming agent transcript. | **Slice 3 (P0)** |
| **`NS-B-09`** | Full SaaS COGS calculation (input/output tokens, retries, subagent fan-out, payment processing fees) and run-cap circuit breakers. | Stage 6 Simulator has static/illustrative cards. | Addressed in **Slice 3** (cost modeling per task) and **Slice 4 Module B** (interactive unit-economics & falsifiable hypothesis worksheet). | **Slice 3 & 4** |
| **`NS-C-01`** | Reverse-proxy architecture (LiteLLM/FastAPI), streaming zero-retention memory buffers, virtual key spend quotas, provider rate limit failovers. | Covered conceptually in Stage 2 (MCP) and Stage 6 (Unit Economics). | Needs production reference BYOK proxy schema, virtual key policy, and zero-retention audit checklist. | **Module C & Spec** |
| **`NS-C-02`** | Container isolation (Docker OCI / gVisor), unprivileged user execution, iptables egress whitelisting, ephemeral lifecycle wipes. | Covered conceptually in Stage 5 (`PreToolUse` sandbox). | Needs concrete container specification, network isolation rules, and multi-tenant execution harness. | **Module C & Spec** |
| **`NS-C-03`** | Model Context Protocol (MCP) server federation, mTLS mutual authentication, OAuth2 token propagation, service discovery. | Stage 2 covers local stdio MCP tools. | Needs multi-server enterprise federation topology, SSE transport spec, and scoped authorization matrix. | **Module C & Spec** |
| **`NS-C-04`** | Open-source orchestration (LangGraph `StateGraph`, CrewAI Flows), PostgreSQL checkpointing, HITL pause/resume serialization. | Stage 4 covers basic LangGraph syntax snippet. | Needs production checkpointer integration, cross-worker state transfer schemas, and resume webhooks. | **Module C & Spec** |
| **`NS-C-05`** | EvalOps automation, GitHub Actions headless test runners, prompt regression diffing, tamper-resistant eval receipts. | Stage 5 & `labs/stage-05-evals` provide local verifier. | Needs automated CI/CD workflow YAML, PR comment bot, and golden dataset regression blocking gate. | **Module C & Spec** |
| **`NS-C-06`** | Anthropic prompt caching mechanics (1024-token min, 5-min TTL, 90% read discount), model cascade routing (Haiku -> Sonnet -> Opus). | Mentioned in Stage 1 & 6 prose. | Needs explicit caching breakpoint instrumentation rules and dynamic cost-optimized cascade engine. | **Module C & Spec** |
| **`NS-C-07`** | Headless agent automation (`claude -p`, OpenHands, Aider, Cline), issue-to-PR pipelines, non-interactive execution safety. | Claude Code taught interactively in Stage 2-5. | Needs headless runner script, GitHub App permission boundaries, and automated rollback triggers. | **Module C & Spec** |
| **`NS-C-08`** | Real-time token telemetry (OpenTelemetry / Prometheus), per-tenant margin accounting, Stripe Metered Billing API integration. | Stage 6 covers manual unit-economics formula. | Needs telemetry pipeline schema, token-to-dollar pricing engine, and automated Stripe billing webhook. | **Module C & Spec** |
| **`NS-C-09`** | Distributed checkpointers, dead-letter queues, exponential retry backoff, infinite loop detection, and cluster failover recovery. | Stage 3 covers local git reset ratchet. | Needs distributed state store architecture, runaway circuit breaker rules, and crash recovery runbook. | **Module C & Spec** |

---

### 3.2 Ranked Content & Engineering Backlog (Priority Order for Slices 2–7)

1. **[RANK 1 — SLICE 2] Real Terminal Lab Kits & Deterministic Verifiers (`labs/stage-01` .. `labs/stage-06`):** Close the "explains vs. proves capability" gap across `NS-A-02..05` and `NS-B-03..07` by shipping runnable local starter kits, real failure tasks, deterministic `verify.mjs` scripts, and the in-app Evidence JSON Importer (with `SIMULATED-BREAK` capped at `Attempted`).
2. **[RANK 2 — SLICE 3] Evaluation, Observability & Security Module (Stage 5 Extension):** Close the largest missing content gap (`NS-A-06`, `NS-A-08`, `NS-A-09`, `NS-B-08`, `NS-B-09`) by teaching non-scalar grading, LLM-as-judge bias mitigation, golden regression sets, eval-gaming detection, cost/tracing, and prompt-injection security, backed by `labs/stage-05-evals/verify-eval.mjs`.
3. **[RANK 3 — SLICE 4] Dual-Track Separation (`Module E` & `Module B`) + `ANALOGY` Tagging:** Close the uncovered North Star tasks (`NS-A-07`, `NS-B-01`, `NS-B-02`) by separating the 6 core engineering stages from optional **Module E (AI Transformation Consultancy)** (grounded in fetched NIST AI RMF 1.0, ISO/IEC 42001, and EU AI Act docs + worked case study) and optional **Module B (Micro-SaaS Builder)** (out-of-app Mom Test interview script, evidence log, and falsifiable pricing/retention hypothesis).
4. **[RANK 4 — SLICE 5] Runnable Stage 6 SENTINEL Capstone & 18+ Unseen Written Transfer Scenarios:** Close the transfer & integration gap (`S1-C4`, `S2-C4`, `S3-C4`, `S4-C4`, `S5-C4`, `S6-C1..C3`) with a runnable multi-layer SENTINEL slice and randomized unseen scenarios requiring written `WHY` explanations graded against anchored rubrics.
5. **[RANK 5 — SLICE 6 & 7] Epistemic Linter (`scripts/lint-content.mjs`), Design-Evidence Honesty Page & 5-Learner Instrumentation (`docs/USER_TEST_PLAN.md`):** Enforce `content/claim-ledger.json` and `.claude/settings.json` keys at build time, soften neuroscience claims into "design choices", and provide Pre-Test / Transfer / 7-Day Retention JSON export.

---

## 4. Drift Report: Original Spec vs. Current Build (Keep / Revert Decisions)

Every divergence between the earlier "Field Manual 2.0" / original single-file design and the current Miro-inspired Vite + React v2.1 build is audited below:

| # | Area / Feature | Earlier / Original Spec | Current Build (`v2.1`) | Decision (`KEEP` / `REVERT` / `HYBRID`) | Reason |
| :-: | :--- | :--- | :--- | :---: | :--- |
| **1** | **Focus Sprint Timer Duration** | `25:00` Pomodoro sprint timer in topbar (`designs/agentic-field-manual/app.jsx`). | Changed to `15:00` (`15 * 60` seconds) in `src/components/MiroTopbar.jsx` during Slice 0. | **REVERT DEFAULT TO `25:00` (WITH `25m / 15m` TOGGLE)** | Reverted default state in `src/components/MiroTopbar.jsx` back to `25 * 60` (`25:00`) to match the original spec while offering a 1-click `15m` quick-sprint option. |
| **2** | **Spatial Layout & Visual Identity** | Dark terminal/amber HUD (`index.singlefile-backup.html`) or left-sidebar vertical layout (`designs/agentic-field-manual/`). | Miro-inspired collaborative whiteboard (`#F4F5F7` dot-grid canvas, draggable sticky notes, Frame #1–#4 navigation, light/dark themes). | **KEEP** | User explicitly rejected the earlier layouts (*"super ugly eww... get inspired by MIRO website... way better way way better"*) and Amendment 2.1 mandates: *"Preserve everything that works, including the design identity and ADHD modes."* |
| **3** | **Landing Flow (`#1 Venture Seal`)** | Static hero banner or immediate stage list. | Interactive draggable Miro sticky note where the learner declares a target system (`Sentinel RFP Bid Auditor`) stamped across artifacts. | **KEEP (WITH HONEST FRAMING IN SLICE 4/5)** | High engagement and personalizes downloaded starter templates; however, per Slice 4 & 5, we must never claim typing a venture name on a sticky note validates a startup moat. |
| **4** | **Practice Hierarchy in Workbench Tab C3** | Browser simulator placed at the top of Tab C3; 3-minute terminal command box placed underneath with simple checkboxes. | Currently still renders the browser simulator above the terminal command box in `WorkbenchFrame.jsx`. | **REVERT / INVERT IN SLICE 2** | Core Principle #2 & Slice 2 require the **Real Terminal Lab + Deterministic Verifier JSON Importer** to be the primary practice at the top of Tab C3, with browser simulators repositioned as *"Preview Before Lab"* and *"Debrief After Lab"*. |
| **5** | **Dual-Track Presentation (`strat` Tab)** | Enterprise Consultancy and Micro-SaaS lenses interleaved inside every stage's 5th tab (`🏛 Dual-Lens Analogies`). | Currently interleaved as Tab #5 inside `WorkbenchFrame.jsx` and filter pills on `FlowchartFrame.jsx`. | **REFACTOR IN SLICE 4** | Core Principle #4 & Slice 4 require the 6 engineering stages to be the clean Core Track, while **Module E (Consultancy)** and **Module B (Micro-SaaS)** become separate optional modules with their own verified sources and exercises, and inline cross-lens callouts are explicitly badged `ANALOGY`. |
| **6** | **Transfer Assessment Modality (`c4` Tab)** | 3-option multiple-choice question (`c4TransferTest.options`). | Currently a 3-option MCQ in `WorkbenchFrame.jsx` where clicking an option immediately reveals green/red feedback. | **UPGRADE IN SLICE 5** | Slice 5 requires a bank of >=3 unseen-domain scenarios per stage (randomized variant) where the learner must write a causal `WHY` explanation and grade it against an anchored weak/strong rubric to reach `Transferred`. |
| **7** | **`CLAUDE.md` Line-Count Heuristic** | Cited `<150 lines` (or `<200 lines` in earlier prompt) as a rule for `CLAUDE.md`. | `src/data/content.js` uses `<150 lines` in Stage 2/6 and `<150–200 lines` in Stage 2 C2. | **ALIGN TO DOCS (`<200 lines` + `PRACTITIONER HEURISTIC`)** | Fetching `https://code.claude.com/docs/en/memory` this session confirmed the official docs explicitly mention `200 lines` (`200 lines: true`, `150 lines: false`). Documented in `content/claim-ledger.json`. |
| **8** | **"Poka-Yoke" Attribution** | Attributed the term "poka-yoke" to Anthropic's *Writing Effective Tools for Agents*. | `src/data/content.js:424` cites *Writing Effective Tools for Agents* for "Poka-Yoke". | **FIX CITATION IN CLAIM LEDGER & SLICE 6** | Live wording verification showed `poka-yoke` appears in Anthropic's *Building Effective Agents* (`https://www.anthropic.com/research/building-effective-agents`), whereas *Writing Effective Tools for Agents* covers tool namespacing, pagination/truncation, and actionable error responses without using the Japanese term. |
