---
name: architecture-audit
description: Use when asked to audit repository context hygiene, CLAUDE.md size, or MCP tool ergonomics before opening a pull request.
---

# On-Demand Skill: Architecture & Context Hygiene Audit

1. Verify `CLAUDE.md` stays under the 200-line target (Claude Code Memory docs).
2. Confirm situational SOPs live inside `.claude/skills/<name>/SKILL.md`.
3. Verify MCP tool handlers truncate payloads (<1,200 chars) and return `actionable_hint` on invalid parameters.
