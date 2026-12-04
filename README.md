![claude-skills_up banner](assets/banner-v2.svg)

# claude-skills_up

> Deterministic AI agent defense skills halting rogue tool calls via exit code 2 PreToolUse OS hooks. · **7 DEFENSE SKILLS** · 341 TESTS PASSED · **0 ROGUE WRITES** · PRETOOLUSE OS HOOKS · EXIT CODE 2 ENFORCEMENT.

Built by **[Alaa Eddine Roucadi](https://www.linkedin.com/in/aroucadi/)** — Enterprise Transformation & Agentic Delivery Systems.

<p align="center">
  <a href="https://github.com/aroucadi/claude_skills_up/actions">
    <img src="https://img.shields.io/badge/CI-Passing-ff2d4f?style=flat-square" alt="CI" />
  </a>
  <a href="https://github.com/aroucadi/claude_skills_up/releases">
    <img src="https://img.shields.io/badge/Release-v1.2.0-a855f7?style=flat-square" alt="Release" />
  </a>
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-f6b44b?style=flat-square" alt="License" />
  </a>
  <a href="https://github.com/aroucadi/claude_skills_up">
    <img src="https://img.shields.io/badge/Harnesses-Antigravity%20%7C%20Claude%20%7C%20Codex-brightgreen?style=flat-square" alt="Harnesses" />
  </a>
</p>

---

## What is FOUNDRY in 30 Seconds?

Most developers protect their coding agents with prose instructions in prompts:
> *"Please never delete production files, never stage secrets, and ask before running shell commands."*

**The Problem:** Under long multi-turn contexts or prompt injection, language models drift and ignore prose instructions.

**The Solution:** FOUNDRY replaces fragile prompt wishes with **deterministic OS-level hooks** (`exit code 2` PreToolUse interlocks) and provides an **interactive whiteboard studio** to practice failure-driven agent architecture.

---

## Quickstart
### 30-Second Runnable Usage Example

```bash
# Run 341 deterministic defense tests across all 7 skills
python3 -m pytest tests/ -v
```



<table><tbody><tr valign="top">
<td width="33%">

### 1. Protect Your AI Agent
Install the `agentic-architect` skill into your coding agent (1-command, zero pip/npm dependencies):

```bash
# Claude Code
git clone --depth 1 https://github.com/aroucadi/claude_skills_up.git ~/.claude/skills/agentic-architect

# Google Antigravity
git clone --depth 1 https://github.com/aroucadi/claude_skills_up.git ~/.gemini/config/skills/agentic-architect

# Cursor (project-level)
git clone --depth 1 https://github.com/aroucadi/claude_skills_up.git .cursor/skills/agentic-architect
```

</td>
<td width="33%">

### 2. Run Local Studio
Run the interactive studio on your machine (Node 20+):

```bash
git clone https://github.com/aroucadi/claude_skills_up.git
cd claude_skills_up
npm install
npm run dev
# Studio live at http://localhost:5173
```

</td>
<td width="33%">

### 3. Open Free Web Studio
Access the complete architecture studio in your browser with zero installation:

👉 **[Open Live Web Studio](https://aroucadi.github.io/claude_skills_up/)**

- 100% client-side Web Worker execution.
- Zero server telemetry or tracking.
- All 6 CCAR certification labs run in simulated mode with zero API keys required.

</td>
</tr></tbody></table>

### 30-Second Verification Run

Verify any agent workspace with the deterministic validator (Python 3 stdlib only):

```bash
# Run deterministic architecture and security verifier
python skills/agentic-architect/scripts/verify_architect.py . --format table

# Inspect PreToolUse hook enforcement gate status
python skills/agentic-architect/scripts/verify_architect.py . --check-hooks
```

<details>
<summary><strong>Alternative Launch Methods (Interactive CLI Scripts & Docker Compose)</strong></summary>

#### Interactive Terminal Launcher
```bash
# macOS / Linux
./start.sh

# Windows
start.bat
```

#### Docker Compose
```bash
docker compose up -d
# Studio live at http://localhost:8080
```

</details>

---

## NVIDIA SkillEvaluator Benchmark

FOUNDRY has been audited against the official **[NVIDIA/SkillEvaluator](https://github.com/NVIDIA/SkillEvaluator)** benchmark suite:

```text
                       SkillEvaluator Validation Results                       
┌────────────────────────────────┬────────┬───────────────────────────────────┐
│ Validator                      │ Status │ Details                           │
├────────────────────────────────┼────────┼───────────────────────────────────┤
│ Schema & Repository Governance │  PASS  │ 8 checks passed                   │
│ Semantic Version Validation    │  PASS  │ 1 checks passed                   │
│ Security Scan (SkillSpector)   │  PASS  │ 1 checks passed                   │
│ PII Scan                       │  PASS  │ 2 checks passed                   │
│ License Compliance             │  PASS  │ 1 checks passed                   │
│ Code Risk Analysis (Bandit)    │  PASS  │ 1 checks passed (0 findings)      │
│ Secrets Detection (Gitleaks)   │  PASS  │ 1 checks passed (0 leaks)         │
│ Code Integrity & Hygiene       │  PASS  │ Verified clean                    │
│ Unicode Smuggling Detection    │  PASS  │ 1 checks passed                   │
│ QUALITY SCORE                  │  PASS  │ Quality A 100.0/100               │
│ SCRIPT LINTER (AST Analysis)   │  PASS  │ OK                                │
│ Harness Compatibility          │  PASS  │ 7 of 7 harnesses load cleanly     │
└────────────────────────────────┴────────┴───────────────────────────────────┘
[PASS] Tier 1: 12 of 12 checks passed; 0 failed, 0 incomplete.
```

### Quality Score Breakdown: Perfect 100.0 / 100 (Grade: A)
- **Correctness:** 95 / 100 (Documented scripts, parameter tables, explicit invocation syntax)
- **Discoverability:** 100 / 100 (Concise descriptions with explicit trigger contexts)
- **Reliability:** 100 / 100 (Prerequisites, access boundaries, troubleshooting matrix)
- **Efficiency:** 100 / 100 (Progressive disclosure, low idle token footprint)

---

## Universal Harness Compatibility

Verified clean loading across all 7 major agent harnesses evaluated by NVIDIA SkillEvaluator:

```text
┌─ Harness compatibility · agentic-architect ─────────────────────────────────┐
│  ✓ claude-code   ✓ codex   ✓ copilot-cli   ✓ hermes   ✓ openclaw   ✓        │
│  opencode   ✓ pi                                                            │
└───────────────────────────────────────────────────────────── ✓ 7 of 7 load ─┘
```

| Harness | Target Installation Path | Loading Behavior |
| :--- | :--- | :--- |
| **Claude Code** | `~/.claude/skills/agentic-architect/` | Loads frontmatter first; executes via bash tool |
| **Google Antigravity** | `~/.gemini/config/skills/agentic-architect/` | Loads YAML frontmatter + `.agents/` context |
| **Gemini CLI** | `~/.gemini/skills/agentic-architect/` | Loads `SKILL.md` and lazy references on demand |
| **Cursor** | `.cursor/skills/agentic-architect/` | Discovered via project skills & rules |
| **Windsurf** | `.windsurf/skills/agentic-architect/` | Workspace skills & rules discovery |
| **Codex** | `.agents/skills/agentic-architect/` | Standard `SKILL.md` discovery |
| **Copilot CLI / Hermes / OpenClaw** | User skill directory | Validated native compatibility |

---

## How It Works: System Architecture

FOUNDRY uses deterministic execution hooks to evaluate tool calls before the operating system runs them:

```mermaid
flowchart TD
    User["Developer Prompt / Autonomous Goal"] --> Agent["AI Coding Agent (Claude Code / Antigravity / Cursor)"]
    Agent --> Plan["Intent & Tool Invocation Decision"]
    Plan --> PreHook["PreToolUse Hook Gate (verify_architect.py)"]

    PreHook -->|"Safety Violation Detected"| Blocked["Blocked (Exit Code 2)\n• Destructive shell command (rm -rf)\n• Uncommitted secrets in diff\n• Scope / directory boundary breach"]
    PreHook -->|"Invariants Satisfied"| Allowed["Allowed (Exit Code 0)\n• Verified workspace edits\n• Read-only AST checks\n• Passing unit test execution"]

    Blocked -->|"Deterministic Interlock Notification"| Agent
    Allowed --> Host["OS Sandbox / Host Environment Execution"]
    Host --> Receipt["Cryptographic Audit Trail & Test Ratchet"]
```

### The 3-Step Interlock Mechanism

1. **Pre-Execution Interception:** The coding harness triggers a `PreToolUse` hook before executing bash or file edit tools.
2. **Deterministic Evaluation:** `verify_architect.py` checks safety boundaries, active permissions, and file diffs using local AST and regex logic.
3. **Enforced Gate (Exit 0 vs Exit 2):**
   - **Exit Code 0:** Execution proceeds normally.
   - **Exit Code 2:** Execution is aborted immediately, notifying the agent of the exact invariant violation without executing the command.

---

## The 6 Hands-On Labs (CCAR Combat Studio)

FOUNDRY prepares engineers for the **Anthropic Claude Certified Architect (CCAR-F & CCAR-P)** certification through 6 hands-on failure reproduction labs:

| Stage | Lab Name | The Failure Mode We Break & Fix | Concrete Deliverable |
| :---: | :--- | :--- | :--- |
| **01** | **Prompt Drift & Contracts** | Models inventing unverified claims when uncertain | Epistemic XML Prompt Contract (`stage01-prompt-contract.xml`) |
| **02** | **Progressive Disclosure** | 4,000-token prompt dumps causing context degradation | Curated `< 250`-line `SKILL.md` + lazy references |
| **03** | **Deterministic Ratchets** | Agents claiming tests pass without executing them | Immutable test ratchet with git reset verification |
| **04** | **Subagent Context Walls** | Peer agents polluting context in recursive loops | Scoped read-only worker graphs & HITL checkpoints |
| **05** | **Deterministic Hooks** | Destructive bash commands bypassing prompt rules | PreToolUse exit-code 2 hook (`settings.json`) |
| **06** | **AI Governance & Margins** | Unattended loops destroying token economics | Unit economics margin calculator & FIPS receipt |

---

## Trigger-to-Output Matrix

When the `agentic-architect` skill is installed, ask your agent:

| When You Ask Your Agent... | Skill Activated | Deterministic Script Executed | Concrete Output |
| :--- | :--- | :--- | :--- |
| "Audit my agent architecture and tool permissions" | `agentic-architect` | `scripts/verify_architect.py` | Table report of security boundaries and missing hooks |
| "Verify PreToolUse hooks and execution gates" | `agentic-architect` | `scripts/verify_architect.py --check-hooks` | Interlock evaluation with exit code 0 or 1 |
| "Check token budget and context compaction strategy" | `agentic-architect` | `scripts/verify_architect.py --check-context` | Token budget assessment & truncation risk |
| "Evaluate readiness for CCAR-F or CCAR-P certification" | `agentic-architect` | `scripts/verify_architect.py --cert-rubric` | Gap analysis mapped to certification rubric |

---

## Configuration & Environment Variables

> **First-time user?** You do **not** need an API key to explore FOUNDRY.  
> All 6 CCAR certification labs, AST code verifiers, and cryptographic receipts run 100% offline in simulated mode with zero setup.

If you choose to connect live models (Claude 3.7 Sonnet or GPT-4o), configure keys via browser UI or `.env`:

### Method 1: Web Browser UI (1-Click, No Files to Edit)
1. Open the [Live Hosted Studio](https://aroucadi.github.io/claude_skills_up/) or local studio.
2. Click the **`Keys`** button in the navigation bar (or press `K`).
3. Select your provider (**Anthropic**, **OpenAI**, or **Local Ollama**), paste your key, and click **Save & Use**.

### Method 2: Local `.env` File (Developer Flow)
```bash
cp .env.example .env
```

<details>
<summary><strong>Environment Variables Reference (.env.example)</strong></summary>

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `VITE_ANTHROPIC_API_KEY` | Optional | — | Client-side Anthropic API key for Claude 3.7 Sonnet generations |
| `ANTHROPIC_API_KEY` | Optional | — | Backend / CLI Anthropic key |
| `VITE_OPENAI_API_KEY` | Optional | — | Client-side OpenAI API key for GPT-4o generations |
| `OPENAI_API_KEY` | Optional | — | Backend / CLI OpenAI key |
| `VITE_OLLAMA_BASE_URL` | Optional | `http://localhost:11434` | Sovereign local Ollama endpoint (offline, zero egress) |
| `VITE_LITELLM_BASE_URL` | Optional | `http://localhost:4000` | LiteLLM gateway / proxy URL |
| `PORT` | Optional | `5173` | Local development server port |

</details>

---

## Frequently Asked Questions (FAQ)

<details>
<summary><strong>Do I need an Anthropic or OpenAI API key to use FOUNDRY?</strong></summary>

No. The entire Interactive Studio runs in simulated offline mode using client-side Web Worker AST parsing. All 6 labs, tests, and cryptographic receipts work out of the box with zero API keys. If you want live model generations, you can optionally connect your own local Ollama, LiteLLM, Anthropic, or OpenAI key.

</details>

<details>
<summary><strong>Does FOUNDRY send any of my code or data to external servers?</strong></summary>

Never. The studio is 100% client-side with zero telemetry and zero tracking. The agentic-architect skill uses only the Python standard library and makes zero network calls.

</details>

<details>
<summary><strong>What is the difference between exit code 1 and exit code 2 in hooks?</strong></summary>

In Claude Code and modern agent architectures, exit code 1 is treated as a general script failure, but the agent may still attempt to proceed. Exit code 2 is a deterministic governance interlock: it halts tool execution immediately and notifies the model that the action was blocked by security policy.

</details>

<details>
<summary><strong>Which agent harnesses are supported?</strong></summary>

FOUNDRY follows the Open Agent Skills Standard. It is fully compatible with Google Antigravity, Claude Code, Gemini CLI, Cursor, Windsurf, Codex, Copilot CLI, Hermes, OpenClaw, OpenCode, and Pi.

</details>

---

## Testing and Verification

Verify the repository and test suite locally:

```bash
# Install dependencies
npm install

# Run the complete test suite (341 lint & structural checks, 314 smoke tests, 48 mutants killed)
npm test

# Build production bundle (Vite outputs in < 2 seconds)
npm run build

# Run the Open Agent Skills repository auditor
python scripts/audit_skill_repo.py . --exclude labs --exclude tests --format table
```

---

## Open-Source Governance & Community

- **Contributing Guidelines:** Read [CONTRIBUTING.md](./CONTRIBUTING.md) for pull request protocols and test gates.
- **Security Policy:** Read [SECURITY.md](./SECURITY.md) for private vulnerability disclosure channels.
- **Code of Conduct:** Read [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) for our community standards.
- **Technical Support:** Read [SUPPORT.md](./SUPPORT.md) for bug tracking and assistance.
- **Release History:** Read [CHANGELOG.md](./CHANGELOG.md) for version releases.
- **Citation:** See [CITATION.cff](./CITATION.cff) for academic and technical citation.

---

## License

[MIT](./LICENSE) &copy; 2026 FOUNDRY Contributors
