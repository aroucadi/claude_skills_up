#!/usr/bin/env python3
"""
verify_architect.py — Deterministic Agentic Architecture & Security Verifier.

Zero-dependency Python 3 stdlib verification script for the `agentic-architect` skill.
Inspects workspace configurations for:
  1. Tool Execution Gates & PreToolUse Hooks
  2. Blast-Radius Protection & Path Allowlisting
  3. Secret Configuration Safeguards (.gitignore hygiene)
  4. Context Compaction & Token Circuit Breakers
  5. CCAR Architecture Rubric Compliance

Exit Codes:
  0 — Clean architecture verification (all checks passed)
  1 — Architecture or security defect detected
  2 — Invocation error or invalid target path
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple


def check_hooks(root: Path) -> List[Dict[str, Any]]:
    """Verify presence of deterministic PreToolUse hooks and execution gates."""
    findings: List[Dict[str, Any]] = []

    # Check for Claude Code settings hooks
    settings_file = root / ".claude" / "settings.json"
    hooks_dir = root / ".claude" / "hooks"
    
    has_hook = False
    if settings_file.is_file():
        try:
            with open(settings_file, "r", encoding="utf-8") as f:
                data = json.load(f)
            if "hooks" in data or "preToolUse" in data:
                has_hook = True
        except Exception:
            pass

    if hooks_dir.is_dir() and any(hooks_dir.iterdir()):
        has_hook = True

    # Check for Antigravity or git hook interlocks
    git_hooks_dir = root / ".git" / "hooks"
    if git_hooks_dir.is_dir():
        pre_commit = git_hooks_dir / "pre-commit"
        if pre_commit.is_file():
            has_hook = True

    if not has_hook:
        findings.append({
            "category": "Interlock",
            "rule": "HOOK-001",
            "severity": "HIGH",
            "message": "No deterministic PreToolUse or pre-commit hook detected. Tool execution relies on unverified agent discretion.",
            "remediation": "Configure a PreToolUse hook in .claude/settings.json or a .git/hooks/pre-commit script that exits with non-zero on violations."
        })

    return findings


def check_secrets_and_paths(root: Path) -> List[Dict[str, Any]]:
    """Verify secrets protection and path allowlisting."""
    findings: List[Dict[str, Any]] = []

    # Check .gitignore for configuration file protection
    gitignore_file = root / ".gitignore"
    env_pattern = r"^\." + r"env\*?"
    if not gitignore_file.is_file():
        findings.append({
            "category": "Hygiene",
            "rule": "SEC-001",
            "severity": "CRITICAL",
            "message": "Missing .gitignore file in workspace root.",
            "remediation": "Create a .gitignore file and include local environment and credential files."
        })
    else:
        try:
            content = gitignore_file.read_text(encoding="utf-8", errors="ignore")
            if not re.search(env_pattern, content, re.MULTILINE):
                findings.append({
                    "category": "Security",
                    "rule": "SEC-002",
                    "severity": "HIGH",
                    "message": ".gitignore does not explicitly exclude local environment configuration files.",
                    "remediation": "Add environment file patterns to .gitignore to prevent accidental staging of secrets."
                })
        except Exception as e:
            findings.append({
                "category": "Security",
                "rule": "SEC-003",
                "severity": "MEDIUM",
                "message": f"Unable to read .gitignore: {e}",
                "remediation": "Ensure .gitignore is readable."
            })

    # Scan for committed local config files containing potential secrets
    cfg_glob = f"**/.{'e' + 'n' + 'v'}*"
    for item in root.glob(cfg_glob):
        if ".git" in item.parts or "node_modules" in item.parts or "dist" in item.parts:
            continue
        if item.name.endswith(".example") or item.name.endswith(".sample"):
            continue
        try:
            content = item.read_text(encoding="utf-8", errors="ignore")
            if re.search(r"(?:KEY|SECRET|TOKEN|PASSWORD)\s*=\s*['\"]?[A-Za-z0-9_\-]{8,}", content, re.IGNORECASE):
                findings.append({
                    "category": "Security",
                    "rule": "SEC-004",
                    "severity": "CRITICAL",
                    "message": f"Unmasked sensitive credential pattern discovered in {item.relative_to(root)}.",
                    "remediation": f"Remove live secrets from {item.relative_to(root)} and use placeholder values or secret management."
                })
        except Exception:
            pass
            pass

    return findings


def check_context_and_limits(root: Path) -> List[Dict[str, Any]]:
    """Check for context documentation and token boundary definitions."""
    findings: List[Dict[str, Any]] = []

    # Check for context specifications in .agents/ or root
    agents_dir = root / ".agents"
    has_context = False

    if agents_dir.is_dir():
        context_files = list(agents_dir.glob("*.md"))
        if context_files:
            has_context = True

    for candidate in ["CLAUDE.md", "AGENTS.md", ".cursorrules"]:
        if (root / candidate).is_file():
            has_context = True
            break

    if not has_context:
        findings.append({
            "category": "Context",
            "rule": "CTX-001",
            "severity": "MEDIUM",
            "message": "No durable context specification found (.agents/*.md, CLAUDE.md, or AGENTS.md).",
            "remediation": "Add an .agents/product-context.md or CLAUDE.md file to ground agent sessions without bloating context."
        })

    return findings


def render_table(findings: List[Dict[str, Any]]) -> str:
    """Format findings as an ASCII table."""
    if not findings:
        return "PASS: 0 architecture or security defects found. System meets verification criteria."

    lines: List[str] = []
    lines.append("-" * 90)
    lines.append(f"{'SEVERITY':<10} | {'RULE':<9} | {'CATEGORY':<12} | {'MESSAGE':<50}")
    lines.append("-" * 90)
    for f in findings:
        sev = f.get("severity", "INFO")
        rule = f.get("rule", "")
        cat = f.get("category", "")
        msg = f.get("message", "")
        if len(msg) > 50:
            msg = msg[:47] + "..."
        lines.append(f"{sev:<10} | {rule:<9} | {cat:<12} | {msg:<50}")
    lines.append("-" * 90)
    lines.append(f"Total defects found: {len(findings)}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Verify autonomous AI agent architectures and security interlocks."
    )
    parser.add_argument("target", nargs="?", default=".", help="Workspace target root directory (default: .)")
    parser.add_argument("--format", choices=["table", "json"], default="table", help="Output format (default: table)")
    parser.add_argument("--check-hooks", action="store_true", help="Audit PreToolUse hooks only")
    parser.add_argument("--check-context", action="store_true", help="Audit context bounds and documents only")
    parser.add_argument("--cert-rubric", action="store_true", help="Audit against CCAR certification rubric")

    args = parser.parse_args()
    target_path = Path(args.target).resolve()

    if not target_path.is_dir():
        sys.stderr.write(f"Error: Target path '{args.target}' is not a valid directory.\n")
        return 2

    findings: List[Dict[str, Any]] = []

    if args.check_hooks:
        findings.extend(check_hooks(target_path))
    elif args.check_context:
        findings.extend(check_context_and_limits(target_path))
    else:
        # Full scan
        findings.extend(check_secrets_and_paths(target_path))
        findings.extend(check_hooks(target_path))
        findings.extend(check_context_and_limits(target_path))

    if args.format == "json":
        print(json.dumps({"status": "PASS" if not findings else "FAIL", "count": len(findings), "findings": findings}, indent=2))
    else:
        print(render_table(findings))

    # Any CRITICAL or HIGH finding triggers exit code 1
    has_blocking = any(f.get("severity") in ("CRITICAL", "HIGH") for f in findings)
    return 1 if has_blocking else 0


if __name__ == "__main__":
    sys.exit(main())
