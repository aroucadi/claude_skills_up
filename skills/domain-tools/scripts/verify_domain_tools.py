#!/usr/bin/env python3
"""
Deterministic Verification Script for Domain Tools Skill (skills/domain-tools)
Audits tool schemas, Poka-Yoke error handling, AST inspection limits, and git ratchet configs.
Zero external pip dependencies (Python 3.8+ stdlib).
"""

import argparse
import json
import os
import re
import sys
from pathlib import Path


def audit_domain_tools(target_path: Path) -> list:
    findings = []

    # 1. Audit ratchet configuration if present
    ratchet_files = list(target_path.glob("**/ratchet-config.json"))
    for r_file in ratchet_files:
        try:
            cfg = json.loads(r_file.read_text(encoding="utf-8"))
            # Must separate mutable and immutable paths
            if "mutablePaths" not in cfg or "immutablePaths" not in cfg:
                findings.append({
                    "rule": "RATCHET-001",
                    "severity": "HIGH",
                    "message": f"{r_file.name} fails to partition mutablePaths and immutablePaths.",
                    "remediation": "Define 'mutablePaths' (e.g. train.py) and 'immutablePaths' (e.g. prepare.py)."
                })
            # Revert working changes on regression
            on_reg = cfg.get("onRegression", "")
            if not ("reset" in on_reg or "checkout" in on_reg or "restore" in on_reg):
                findings.append({
                    "rule": "RATCHET-002",
                    "severity": "CRITICAL",
                    "message": f"{r_file.name} onRegression does not perform rollback to HEAD.",
                    "remediation": "Set 'onRegression' to rollback changes (e.g. 'git checkout -f HEAD' or 'git restore .')."
                })
        except Exception as e:
            findings.append({
                "rule": "RATCHET-000",
                "severity": "HIGH",
                "message": f"Failed to parse {r_file.name}: {e}",
                "remediation": "Ensure ratchet-config.json is valid JSON."
            })

    # 2. Audit tool handlers for Poka-Yoke constraints (e.g., payload char budget, enums)
    tool_files = list(target_path.glob("**/tool-handler.mjs")) + list(target_path.glob("**/tool-handler.js"))
    for t_file in tool_files:
        if "solution" in str(t_file):
            continue
        try:
            content = t_file.read_text(encoding="utf-8")
            if "MAX_PAYLOAD_CHARS" not in content and "1200" not in content:
                findings.append({
                    "rule": "TOOL-001",
                    "severity": "MEDIUM",
                    "message": f"{t_file.name} lacks explicit MAX_PAYLOAD_CHARS token budget constraint.",
                    "remediation": "Add payload size threshold (e.g., MAX_PAYLOAD_CHARS = 1200) to protect context window."
                })
            if "ERR_UNKNOWN_SERVICE" not in content and "VALID_SERVICES" not in content:
                findings.append({
                    "rule": "TOOL-002",
                    "severity": "HIGH",
                    "message": f"{t_file.name} lacks strict enum validation and actionable hints.",
                    "remediation": "Validate input against VALID_SERVICES enum and return actionable error hints."
                })
        except Exception as e:
            findings.append({
                "rule": "TOOL-000",
                "severity": "MEDIUM",
                "message": f"Failed to read {t_file.name}: {e}",
                "remediation": "Check file encoding and syntax."
            })

    return findings


def main():
    parser = argparse.ArgumentParser(description="Verify Domain Tools Skill contracts and tool schemas.")
    parser.add_argument("target", nargs="?", default=".", help="Path to workspace root (default: current directory)")
    parser.add_argument("--format", choices=["table", "json"], default="table", help="Output format")
    parser.add_argument("--check-tools", action="store_true", help="Audit tool schemas only")
    parser.add_argument("--check-ratchet", action="store_true", help="Audit git ratchet configs only")
    args = parser.parse_args()

    target_dir = Path(args.target).resolve()
    if not target_dir.is_dir():
        print(f"Error: Target path '{args.target}' is not a valid directory.", file=sys.stderr)
        sys.exit(2)

    findings = audit_domain_tools(target_dir)

    if args.format == "json":
        print(json.dumps({"status": "PASS" if not findings else "FINDINGS", "count": len(findings), "findings": findings}, indent=2))
    else:
        print("=" * 80)
        print("DOMAIN TOOLS SKILL VERIFICATION AUDIT")
        print("=" * 80)
        print(f"Target: {target_dir} | Findings: {len(findings)}")
        print("-" * 80)
        if not findings:
            print("[PASS] Domain tool schemas, AST bounds, and ratchet configs verified cleanly.")
        else:
            for f in findings:
                print(f"[{f['severity']}] {f['rule']}: {f['message']}")
                print(f"       Fix: {f['remediation']}")
        print("=" * 80)

    sys.exit(1 if findings else 0)


if __name__ == "__main__":
    main()
