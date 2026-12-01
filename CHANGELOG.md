# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-01

### Added
- **`agentic-architect` Skill:** Flagship Open Agent Skill implementing defense-in-depth security, PreToolUse OS-level interlocks (`exit code 2`), and blast-radius allowlisting.
- **NVIDIA SkillEvaluator Tier 1 Validation:** 100.0/100 Grade A quality rating across 12 automated validators (Bandit, Gitleaks, SkillSpector, PII, Unicode, Script Linter).
- **Universal Harness Compatibility:** Verified clean loading across 7 agent harnesses: Claude Code, Codex, Copilot CLI, Hermes, OpenClaw, OpenCode, and Pi.
- **Interactive CCAR Combat Studio:** Miro-style architectural whiteboard with 6 hands-on failure reproduction labs aligned with the Anthropic Claude Certified Architect (CCAR-F & CCAR-P) curriculum.
- **Client-Side AST Verification:** Safe in-browser Web Worker parsing without external backend execution.
- **Cryptographic Receipts:** FIPS 180-4 SHA-256 receipt generator providing verifiable proof of completed architectural drills.
- **Zero-Friction Quickstart Launchers:** Cross-platform CLI runner (`quickstart.py`), macOS/Linux launcher (`start.sh`), and Windows launcher (`start.bat`).
- **Containerization & Self-Hosting:** Production multi-stage `Dockerfile`, `docker-compose.yml`, and hardened `nginx.conf` for 100% offline, air-gapped deployment.
- **Model Key Management (BYOK):** In-browser `KeySettingsModal` with zero-retention ephemeral session memory and local `.env` configuration.
- **Institutional Governance:** Permissive MIT License, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `SUPPORT.md`, and `CITATION.cff`.
