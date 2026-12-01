---
version: "1.0"
product_name: "FOUNDRY - The Agentic Architect Field Manual"
product_category: "Developer Tools & Interactive AI Architecture Academy"
target_ttv_minutes: 1
conversion_baseline_pct: 12.5
target_conversion_pct: 65.0
aha_moment_event: "aha_moment_reached"
---

# Product Onboarding & Value Delivery Context

This document defines the behavioral and business context governing first-run user experiences, onboarding funnels, and activation metrics for FOUNDRY. It is automatically consumed by the `onboarding-excellence` skill and verified by `scripts/check_funnel_events.py`.

---

## 1. Ideal Customer Profile (ICP)
- **Primary Persona**: Software Engineers, Solutions Architects, Tech Leads, and AI Builders preparing for production Claude deployments or Anthropic Claude Architect Certification (CCAR-F & CCAR-P).
- **Technical Competency Tier**: High (comfortable with Node.js, Python, git, terminal, and LLM APIs).
- **Trigger Event**: Felt overwhelmed by prompt unpredictability, experienced an agent hallucination/runaway cost loop in staging, or failed a practice architecture exam question.
- **Core Pain Points**:
  - Passive dashboard dumping: Landing into complex 8-module cockpits with zero directional onboarding.
  - High cognitive load: Seeing 30+ interactive options without knowing what action yields the first win.
  - Theory vs. Reality gap: Reading conceptual docs without hands-on failure reproduction.

---

## 2. Jobs-to-be-Done (JTBD)
- **Core Functional Job**:
  - **When** an engineer visits FOUNDRY to master agentic architecture or prepare for the Anthropic Architect exam,
  - **I want to** immediately experience how a deterministic OS hook halts a rogue model execution in under 60 seconds,
  - **So I can** internalize failure-driven architecture and build defensible production systems.
- **Secondary Job 1 (Time-to-Value & Aha)**:
  - **When** landing on the app for the very first time,
  - **I want to** encounter a serene, zero-clutter 3-step interactive gateway rather than an overwhelming cockpit,
  - **So I can** understand what FOUNDRY does and feel instant competence without frustration.
- **Secondary Job 2 (Certification & Production Readiness)**:
  - **When** the first interactive failure mode is resolved,
  - **I want to** unlock tailored tracks (Core Field Manual, Certification Hub, Open-Source Infra, or Enterprise Consultancy),
  - **So I can** continue learning along my specific professional objective.

---

## 3. The Aha Moment & Value Delivery Threshold
- **Aha Moment Definition**: The user tests the live deterministic firewall in the interactive sandbox, witnessing an OS-level PreToolUse hook (exit 2) deterministically intercept and block an unauthorized file overwrite that bypasses prompt rules.
- **Telemetry Event**: `aha_moment_reached`
- **Required Event Properties**:
  - `aha_action_name`: `"firewall_interlock_simulated"`
  - `time_to_aha_ms`: `< 60000`
  - `mode`: `"exit2"`
- **Target Time-to-Value (TTV)**: `<= 60 seconds` (maximum 2 clicks).
- **Leading Indicator of Habit**: User navigates to Stage 01 or the Certification Studio within their first session.

---

## 4. Onboarding Funnel Architecture (Reforge Growth Loop)
- **Phase 1: Zero-Clutter Welcome (Setup)**:
  - Step 1: Single high-intent path selector (Cert Candidate vs Production Builder vs Beginner) with zero secondary cockpit distractions.
  - Event: `onboarding_started`.
- **Phase 2: 30-Second Interactive Sandbox (Aha Bridge)**:
  - Step 2: 1-click comparison test (Prompt Wish vs. PreToolUse exit 2).
  - Event: `aha_moment_reached`.
- **Phase 3: Studio Unlock & Habit Formation**:
  - Step 3: Calibrated workspace generation and progression handover.
  - Events: `setup_completed`, `onboarding_step_completed`.

---

## 5. Metrics & Conversion Baselines
| Funnel Milestone | Current Baseline | Target Milestone | Target Maximum Drop-off |
| :--- | :--- | :--- | :--- |
| **Landing -> Step 1 Engaged** | 30.0% | 85.0% | 15.0% |
| **Step 1 -> Sandbox Action Triggered** | 18.0% | 75.0% | 25.0% |
| **Sandbox -> Aha Moment Reached** | 12.5% | 68.0% | 32.0% |
| **Total Funnel (Landing -> Aha Moment)** | **12.5%** | **65.0%** | **35.0%** |
| **Day 1 Return / Module Progression** | 14.0% | 45.0% | N/A |
