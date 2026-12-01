# Sentinel Stage 02 — Repository Constitution (CLAUDE.md)

## Core Verification Commands
- Build: `npm run build`
- Test: `npm test`
- Verify Lab: `node labs/stage-02/verify.mjs`

## Universal Repository Invariants (Target < 200 lines per official Claude Code Memory docs)
- Never modify `.env` or immutable evaluation files (`prepare.py`).
- Preserve exported function signatures unless explicitly instructed.
- Task-specific audit playbooks live in `.claude/skills/architecture-audit/SKILL.md` (loaded on demand).
