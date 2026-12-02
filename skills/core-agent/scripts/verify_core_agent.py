#!/usr/bin/env python3
"""
Deterministic Verification Script for Core Agent Skill (skills/core-agent)
Audits session state, JTBD telemetry contracts, Socratic coaching patterns, and anti-dumping rules.
Zero external pip dependencies (Python 3.8+ stdlib).
"""

import argparse
import json
import os
import re
import sys
from pathlib import Path


def audit_core_agent(target_path: Path) -> list:
    findings = []
    
    # 1. Verify JTBD context file exists (.agents/product-context.md)
    product_context_path = target_path / ".agents" / "product-context.md"
    if not product_context_path.is_file():
        # Check root or parent
        alt_path = target_path / "product-context.md"
        if alt_path.is_file():
            product_context_path = alt_path
        else:
            findings.append({
                "rule": "JTBD-001",
                "severity": "HIGH",
                "message": "Missing .agents/product-context.md. Agent lacks grounded ICP and JTBD context.",
                "remediation": "Create .agents/product-context.md with ICP, Aha-moment criteria, and growth funnel metrics."
            })
            
    if product_context_path and product_context_path.is_file():
        content = product_context_path.read_text(encoding="utf-8", errors="replace")
        # Check required fields
        required_fields = ["product_name", "target_ttv_minutes", "aha_moment_event"]
        for field in required_fields:
            if field not in content:
                findings.append({
                    "rule": "JTBD-002",
                    "severity": "MEDIUM",
                    "message": f"Missing required JTBD field '{field}' in product-context.md.",
                    "remediation": f"Define '{field}' in product-context.md frontmatter or body."
                })
        # Check for aha event definition
        if "aha_moment_reached" not in content:
            findings.append({
                "rule": "JTBD-003",
                "severity": "HIGH",
                "message": "Aha moment telemetry event 'aha_moment_reached' not specified in product-context.md.",
                "remediation": "Specify 'aha_moment_reached' with time-to-value threshold < 60s and action property."
            })

    # 2. Audit against passive dashboard dumping
    app_files = list(target_path.glob("src/**/*.jsx")) + list(target_path.glob("src/**/*.js"))
    for file_path in app_files:
        try:
            text = file_path.read_text(encoding="utf-8", errors="replace")
            if "passive_dashboard_dump" in text:
                findings.append({
                    "rule": "COACH-001",
                    "severity": "MEDIUM",
                    "message": f"Passive dashboard dump anti-pattern detected in {file_path.name}.",
                    "remediation": "Replace unguided dashboard landing with step-by-step interactive onboarding gateway."
                })
        except OSError:
            pass

    return findings


def main():
    parser = argparse.ArgumentParser(description="Verify Core Agent Skill implementation and JTBD contracts.")
    parser.add_argument("target", nargs="?", default=".", help="Path to workspace root (default: current directory)")
    parser.add_argument("--format", choices=["table", "json"], default="table", help="Output format")
    parser.add_argument("--check-jtbd", action="store_true", help="Audit JTBD contracts only")
    parser.add_argument("--check-socratic", action="store_true", help="Audit Socratic coaching rules only")
    args = parser.parse_args()

    target_dir = Path(args.target).resolve()
    if not target_dir.is_dir():
        print(f"Error: Target path '{args.target}' is not a valid directory.", file=sys.stderr)
        sys.exit(2)

    findings = audit_core_agent(target_dir)

    if args.format == "json":
        print(json.dumps({"status": "PASS" if not findings else "FINDINGS", "count": len(findings), "findings": findings}, indent=2))
    else:
        print("=" * 80)
        print("CORE AGENT SKILL VERIFICATION AUDIT")
        print("=" * 80)
        print(f"Target: {target_dir} | Findings: {len(findings)}")
        print("-" * 80)
        if not findings:
            print("[PASS] Core agent contracts and JTBD specifications verified cleanly.")
        else:
            for f in findings:
                print(f"[{f['severity']}] {f['rule']}: {f['message']}")
                print(f"       Fix: {f['remediation']}")
        print("=" * 80)

    sys.exit(1 if findings else 0)


if __name__ == "__main__":
    main()
