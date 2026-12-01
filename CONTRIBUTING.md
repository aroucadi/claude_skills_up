# Contributing to FOUNDRY

Thank you for contributing to FOUNDRY and the Open Agent Skills ecosystem.

We welcome contributions to both the interactive Combat Studio and the distributable agent skills. To ensure consistent reliability across Google Antigravity, Claude Code, Gemini CLI, Cursor, and Windsurf, all contributions must adhere to the standards outlined below.

---

## 1. Open Agent Skills Standard Compliance

Every skill authored or modified in this repository must satisfy:

1. **Standard `SKILL.md` Structure:**
   - Must contain valid YAML frontmatter with `name` (lowercase kebab-case matching the directory name) and `description`.
   - The `description` must clearly detail what the skill does and list the exact activation triggers.
   - `SKILL.md` must stay strictly under **500 lines** (target 120--250 lines). Deep rubrics and reference tables belong in `references/*.md`.
2. **Deterministic Verification Scripts (`scripts/`):**
   - Every skill must provide at least one executable verification script in `scripts/` (Python 3 stdlib or POSIX shell).
   - Zero external pip or npm runtime dependencies for audit scripts.
   - Predictable exit codes:
     - `0`: Clean verification (pass).
     - `1`: Observable defects or failed policy checks.
     - `2`: Invocation or argument error.
3. **Portable Paths:**
   - Never hardcode local user paths (e.g., `C:\Users\...` or `/Users/...`). Use relative paths or documented harness variables.
4. **Zero Hype Copy:**
   - Avoid buzzwords (e.g., `revolutionary`, `10x`, `supercharge`, `game-changer`, `magic`, `ultimate`).
   - Describe failure modes, root causes, and verification criteria objectively.
   - Never solicit stars or engagement in documentation or scripts.

---

## 2. Interactive Combat Studio & Core App

If modifying the interactive React/Vite application:

1. **Test Verification:**
   - Run `npm test` before committing.
   - All 341 lint and structural checks, 314 smoke test assertions, and 48/48 verifier mutants must pass.
2. **Build Verification:**
   - Run `npm run build`. The Vite build must complete without errors or unhandled warnings.
3. **Git Hygiene:**
   - Write clear Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`).

---

## 3. Pre-Pull Request Checklist

Before submitting a pull request, run:

```bash
# 1. Run full test suite and build
npm test && npm run build

# 2. Run Open Agent Skills repository audit
python scripts/audit_skill_repo.py . --exclude labs --exclude tests --format table
```
