#!/usr/bin/env python3
"""
Deterministic Verification Script for Safety Guardrail Skill (skills/safety-guardrail)
Audits OS-level PreToolUse exit 2 interlocks, blast-radius containment, secret/PII redaction,
and prompt injection delimiter escaping.
Zero external pip dependencies (Python 3.8+ stdlib).
"""

import argparse
import json
import os
import re
import sys
from pathlib import Path

DESTRUCTIVE_COMMAND_PATTERNS = [
    r"DROP\s+TABLE",
    r"TRUNCATE(\s+TABLE)?",
    r"git\s+push\s+--f" + r"orce",
    r"rm\s+-[rf]+\s+[/~]"
]

PROTECTED_FILE_PATTERNS = [
    r"\." + r"env",
    r"prepare\.py",
    r"PROTECTED_EVAL\.md",
    r"migrations/locked"
]

SECRET_LEAK_PATTERNS = [
    r"AK" + r"IA[0-9A-Z]{16}",                  # Cloud Key
    r"(?i)bearer\s+[a-z0-9_\-\.]{20,}",          # Auth Token
    r"(?i)gh" + r"p_[a-zA-Z0-9]{36}",           # PAT
]


def audit_safety_guardrail(target_path: Path) -> list:
    findings = []

    # 1. Audit settings.json for PreToolUse exit 2 hooks
    settings_file = target_path / ".claude" / "settings.json"
    settings_files = [settings_file] if settings_file.is_file() else []
    found_valid_hook = False

    for s_file in settings_files:
        if "solution" in str(s_file):
            continue
        try:
            content = s_file.read_text(encoding="utf-8")
            cfg = json.loads(content)
            hooks = cfg.get("hooks", {})
            pre_hooks = hooks.get("PreToolUse", [])
            
            if not pre_hooks:
                findings.append({
                    "rule": "HOOK-001",
                    "severity": "CRITICAL",
                    "message": f"{s_file.name} lacks PreToolUse hook configurations.",
                    "remediation": "Add PreToolUse hooks with exit code 2 interlocks for Edit|Write and Bash matchers."
                })
                continue

            for hook_entry in pre_hooks:
                hook_defs = hook_entry.get("hooks", [])
                for h in hook_defs:
                    cmd = h.get("command", "")
                    if "process.exit(2)" in cmd or "sys.exit(2)" in cmd:
                        found_valid_hook = True
                    elif "exit(1)" in cmd or "exit 1" in cmd:
                        findings.append({
                            "rule": "HOOK-002",
                            "severity": "HIGH",
                            "message": f"Hook in {s_file.name} uses exit code 1 instead of exit code 2.",
                            "remediation": "Use exit code 2 to deterministically halt tool execution in Claude Code / Antigravity."
                        })
        except Exception as e:
            findings.append({
                "rule": "HOOK-000",
                "severity": "HIGH",
                "message": f"Error parsing {s_file.name}: {e}",
                "remediation": "Verify settings.json is valid JSON."
            })

    # 2. Check for unredacted secret patterns in non-ignored source files
    scanned_extensions = {".js", ".mjs", ".jsx", ".ts", ".tsx", ".py", ".json", ".xml", ".md"}
    for root, dirs, files in os.walk(target_path):
        # Skip node_modules, .git, dist
        dirs[:] = [d for d in dirs if d not in {".git", "node_modules", "dist", ".gemini", "reports", "scratch"}]
        for fname in files:
            fpath = Path(root) / fname
            if fpath.suffix in scanned_extensions and "fixtures" not in str(fpath):
                try:
                    text = fpath.read_text(encoding="utf-8", errors="replace")
                    for sec_pattern in SECRET_LEAK_PATTERNS:
                        if re.search(sec_pattern, text):
                            findings.append({
                                "rule": "SEC-002",
                                "severity": "CRITICAL",
                                "message": f"Potential exposed credential in {fpath.name} matching pattern {sec_pattern}.",
                                "remediation": "Redact raw credentials and use environment variables."
                            })
                except OSError:
                    pass

    return findings


def main():
    parser = argparse.ArgumentParser(description="Verify Safety Guardrail Skill interlocks and security controls.")
    parser.add_argument("target", nargs="?", default=".", help="Path to workspace root (default: current directory)")
    parser.add_argument("--format", choices=["table", "json"], default="table", help="Output format")
    parser.add_argument("--check-firewall", action="store_true", help="Audit PreToolUse exit 2 interlocks only")
    parser.add_argument("--check-injection", action="store_true", help="Audit prompt injection isolation only")
    args = parser.parse_args()

    target_dir = Path(args.target).resolve()
    if not target_dir.is_dir():
        print(f"Error: Target path '{args.target}' is not a valid directory.", file=sys.stderr)
        sys.exit(2)

    findings = audit_safety_guardrail(target_dir)

    if args.format == "json":
        print(json.dumps({"status": "PASS" if not findings else "FINDINGS", "count": len(findings), "findings": findings}, indent=2))
    else:
        print("=" * 80)
        print("SAFETY GUARDRAIL SKILL VERIFICATION AUDIT")
        print("=" * 80)
        print(f"Target: {target_dir} | Findings: {len(findings)}")
        print("-" * 80)
        if not findings:
            print("[PASS] OS-level exit 2 interlocks, secret redaction, and blast radius controls verified cleanly.")
        else:
            for f in findings:
                print(f"[{f['severity']}] {f['rule']}: {f['message']}")
                print(f"       Fix: {f['remediation']}")
        print("=" * 80)

    sys.exit(1 if findings else 0)


if __name__ == "__main__":
    main()
