#!/usr/bin/env python3
"""
audit_skill_repo.py — Standalone Open Agent Skills Repository Auditor & Launch Kit Generator.

Zero-dependency Python 3 stdlib tool for the `skill-forge` agent skill bundle.
Capabilities:
  1. Audit Skill Standards:
     - Valid YAML frontmatter (`name`, `description`) in every `SKILL.md`
     - Strict `< 500` line limit for `SKILL.md`
     - Presence of deterministic helper scripts (`scripts/`) and `references/`
     - Ban on generic persona prompts ("You are an expert...", "Act as a...")
     - Ban on hardcoded local user paths (`C:\\Users\\...`, `/Users/...`, `/home/...`)
  2. Audit Repo Hygiene:
     - Presence of `README.md`, `LICENSE`, `CONTRIBUTING.md`
     - Single-command 60-second installation instructions in `README.md`
     - Visual proof (GIF/MP4/video or `demo.tape`) in `README.md`
     - Strict zero-hype and zero star-begging enforcement in user-facing copy
  3. Launch Kit Generator (`--generate-launch-kit`):
     - Reads discovered `SKILL.md` metadata and repo context
     - Writes ready-to-publish, zero-hype drafts into `<output-dir>/` (default: `launch-kit/`):
       * `01-show-hn.md`
       * `02-reddit-value-post.md`
       * `03-x-video-thread.md`
       * `04-aggregator-pr.md`

Exit Codes:
  0 — Clean audit (zero standards or hygiene smells detected)
  1 — One or more standards, hygiene, or hype smells detected
  2 — CLI argument, path, or runtime error
"""

from __future__ import annotations

import argparse
import datetime
import json
import os
import re
import sys
import textwrap
from pathlib import Path
from typing import Any, Dict, List, Optional, Pattern, Sequence, Set, Tuple

DEFAULT_EXCLUDES: Set[str] = {
    ".git",
    ".hg",
    ".svn",
    "node_modules",
    "__pycache__",
    ".venv",
    "venv",
    "dist",
    "build",
    "launch-kit",
    ".pytest_cache",
    ".mypy_cache",
}

MAX_SKILL_LINES = 500

SEVERITY_ORDER: Dict[str, int] = {
    "CRITICAL": 3,
    "HIGH": 2,
    "MEDIUM": 1,
}

# Patterns for Open Agent Skills Standard & Anti-Pattern enforcement
KEBAB_CASE_RE: Pattern[str] = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")

GENERIC_PERSONA_RE: Pattern[str] = re.compile(
    r"(?:^|\n)\s*(?:you\s+are\s+(?:an?\s+)?(?:expert|world[\s-]?class|senior|10x|"
    r"legendary|master|elite|professional)\b|"
    r"act\s+as\s+(?:an?\s+)?(?:expert|senior|world[\s-]?class|professional|master)\b)",
    re.IGNORECASE,
)

HARDCODED_USER_PATH_RE: Pattern[str] = re.compile(
    r"(?:[A-Za-z]:\\Users\\[^\s\"'`]+|/Users/[A-Za-z0-9._-]+/|/home/[A-Za-z0-9._-]+/)",
)

HYPE_BUZZWORD_RE: Pattern[str] = re.compile(
    r"\b(revolutionary|game[\s-]?changer|game[\s-]?changing|supercharge[ds]?|"
    r"10x\s+(?:faster|better|productivity|developer|engineer)|mind[\s-]?blowing|"
    r"unleash(?:es|ing)?|ultimate\s+(?:guide|collection|toolkit|suite)|"
    r"insane(?:ly)?|next[\s-]?gen(?:eration)?|magic(?:ally)?|blow\s+your\s+mind|"
    r"silver\s+bullet|disruptive)\b",
    re.IGNORECASE,
)

STAR_BEGGING_RE: Pattern[str] = re.compile(
    r"\b(please\s+(?:give\s+(?:us\s+)?a\s+)?star|drop\s+a\s+star|smash\s+that\s+star|"
    r"don'?t\s+forget\s+to\s+star|leave\s+a\s+star|star\s+this\s+repo\s+if|"
    r"help\s+us\s+reach\s+\d+\s+stars?)\b",
    re.IGNORECASE,
)

INSTALL_SECTION_RE: Pattern[str] = re.compile(
    r"\b(install(?:ation)?|quickstart|getting\s+started|60[\s-]?second)\b",
    re.IGNORECASE,
)

ONE_LINE_INSTALL_RE: Pattern[str] = re.compile(
    r"(?:git\s+clone|npx\s+|curl\s+-[fsSL]+|pipx\s+install|brew\s+install|"
    r"cp\s+-r|ln\s+-s)",
    re.IGNORECASE,
)

VISUAL_PROOF_RE: Pattern[str] = re.compile(
    r"(!\[[^\]]*\]\([^)]*\.(?:gif|webp|png|mp4|mov)\)|"
    r"<video\b|https?://[^\s)]+\.(?:gif|mp4|webm)|asciinema\.org|demo\.tape)",
    re.IGNORECASE,
)

HARNESS_MENTION_RE: Pattern[str] = re.compile(
    r"\b(antigravity|claude\s+code|gemini\s+cli|cursor|windsurf|codex)\b",
    re.IGNORECASE,
)


# ---------------------------------------------------------------------------
# Helpers & Frontmatter Parsing (Zero-Dependency YAML Subset)
# ---------------------------------------------------------------------------


def make_finding(
    category: str,
    rule_id: str,
    severity: str,
    title: str,
    file_path: str,
    line_number: int,
    snippet: str,
    remediation: str,
) -> Dict[str, Any]:
    """Create a normalized finding dictionary."""
    clean_snippet = " ".join(snippet.strip().split())
    if len(clean_snippet) > 120:
        clean_snippet = clean_snippet[:117] + "..."
    return {
        "category": category,
        "rule_id": rule_id,
        "severity": severity,
        "title": title,
        "file": file_path,
        "line": line_number,
        "snippet": clean_snippet,
        "remediation": remediation,
    }


def strip_fenced_code_blocks(text: str) -> str:
    """Replace fenced code blocks with empty lines while preserving line numbers."""
    out_lines: List[str] = []
    in_fence = False
    fence_char = ""
    fence_len = 0

    for line in text.splitlines():
        stripped = line.lstrip()
        fence_match = re.match(r"^(`{3,}|~{3,})", stripped)
        if fence_match:
            marker = fence_match.group(1)
            if not in_fence:
                in_fence = True
                fence_char = marker[0]
                fence_len = len(marker)
                out_lines.append("")
                continue
            if marker[0] == fence_char and len(marker) >= fence_len and stripped.strip(fence_char).strip() == "":
                in_fence = False
                fence_char = ""
                fence_len = 0
                out_lines.append("")
                continue
        out_lines.append("" if in_fence else line)

    return "\n".join(out_lines)


def parse_yaml_frontmatter(content: str) -> Tuple[Optional[Dict[str, str]], Optional[str], int]:
    """
    Parse leading YAML frontmatter (`--- ... ---`) using stdlib only.
    Returns (metadata_dict_or_none, error_message_or_none, body_start_line).
    """
    lines = content.splitlines()
    if not lines or lines[0].strip() != "---":
        return None, "Missing opening '---' YAML frontmatter delimiter on line 1.", 1

    closing_idx: Optional[int] = None
    for idx in range(1, min(len(lines), 80)):
        if lines[idx].strip() == "---":
            closing_idx = idx
            break

    if closing_idx is None:
        return None, "Unclosed YAML frontmatter: missing closing '---' delimiter.", 1

    metadata: Dict[str, str] = {}
    current_key: Optional[str] = None
    for idx in range(1, closing_idx):
        raw_line = lines[idx]
        if not raw_line.strip() or raw_line.lstrip().startswith("#"):
            continue
        if raw_line.startswith((" ", "\t")) and current_key is not None:
            # Continuation line for folded/multiline scalar
            metadata[current_key] = (metadata[current_key] + " " + raw_line.strip()).strip()
            continue
        if ":" not in raw_line:
            return None, f"Invalid YAML frontmatter syntax on line {idx + 1}: '{raw_line.strip()}'.", idx + 1
        key, val = raw_line.split(":", 1)
        key = key.strip()
        val = val.strip()
        if (val.startswith('"') and val.endswith('"')) or (val.startswith("'") and val.endswith("'")):
            val = val[1:-1].strip()
        elif val in {">", "|", ">-", "|-"}:
            val = ""
        metadata[key] = val
        current_key = key

    return metadata, None, closing_idx + 2


def discover_skill_files(repo_root: Path, excludes: Set[str]) -> List[Path]:
    """Find all SKILL.md files inside the repository root."""
    found: List[Path] = []
    for root, dirnames, filenames in os.walk(repo_root):
        dirnames[:] = sorted(d for d in dirnames if d not in excludes)
        if "SKILL.md" in filenames:
            found.append(Path(root) / "SKILL.md")
    return sorted(found)


def relative_str(path: Path, base: Path) -> str:
    try:
        return str(path.relative_to(base))
    except ValueError:
        return str(path)


# ---------------------------------------------------------------------------
# Skill Standards Auditing
# ---------------------------------------------------------------------------


def audit_skill_bundle(
    skill_md: Path, repo_root: Path
) -> Tuple[Dict[str, Any], List[Dict[str, Any]]]:
    """Audit a single SKILL.md and its adjacent scripts/, references/, and .agents/."""
    rel_skill = relative_str(skill_md, repo_root)
    skill_dir = skill_md.parent
    findings: List[Dict[str, Any]] = []

    try:
        content = skill_md.read_text(encoding="utf-8", errors="replace")
    except OSError as exc:
        findings.append(
            make_finding(
                category="SKILL_STANDARD",
                rule_id="SS-000",
                severity="CRITICAL",
                title="Unable to Read SKILL.md",
                file_path=rel_skill,
                line_number=1,
                snippet=str(exc),
                remediation="Verify file permissions and UTF-8 encoding for SKILL.md.",
            )
        )
        return {"name": skill_dir.name, "description": "", "path": rel_skill, "scripts": []}, findings

    lines = content.splitlines()
    line_count = len(lines)

    # 1. YAML Frontmatter check
    meta, fm_err, body_start_line = parse_yaml_frontmatter(content)
    skill_name = skill_dir.name
    skill_desc = ""

    if fm_err or meta is None:
        findings.append(
            make_finding(
                category="SKILL_STANDARD",
                rule_id="SS-001",
                severity="CRITICAL",
                title="Invalid or Missing YAML Frontmatter in SKILL.md",
                file_path=rel_skill,
                line_number=1,
                snippet=fm_err or "Frontmatter missing.",
                remediation="Add valid YAML frontmatter on line 1 with 'name' and 'description' fields.",
            )
        )
    else:
        skill_name = meta.get("name", "").strip()
        skill_desc = meta.get("description", "").strip()

        if not skill_name:
            findings.append(
                make_finding(
                    category="SKILL_STANDARD",
                    rule_id="SS-002",
                    severity="CRITICAL",
                    title="Missing Required Frontmatter Field: 'name'",
                    file_path=rel_skill,
                    line_number=2,
                    snippet="Frontmatter lacks 'name: <kebab-case-name>'.",
                    remediation="Add a lowercase kebab-case 'name' matching the skill directory name.",
                )
            )
        elif not KEBAB_CASE_RE.match(skill_name):
            findings.append(
                make_finding(
                    category="SKILL_STANDARD",
                    rule_id="SS-003",
                    severity="HIGH",
                    title="Skill 'name' Must Use Lowercase Kebab-Case",
                    file_path=rel_skill,
                    line_number=2,
                    snippet=f"name: {skill_name}",
                    remediation="Rename to lowercase kebab-case (e.g., 'skill-forge').",
                )
            )

        if not skill_desc or len(skill_desc) < 20:
            findings.append(
                make_finding(
                    category="SKILL_STANDARD",
                    rule_id="SS-004",
                    severity="CRITICAL",
                    title="Missing or Too-Short Frontmatter 'description'",
                    file_path=rel_skill,
                    line_number=3,
                    snippet=f"description: {skill_desc or '<empty>'}",
                    remediation=(
                        "Provide a concrete description (>= 20 chars) stating what the skill does "
                        "and exact activation triggers for progressive disclosure."
                    ),
                )
            )

    # 2. Strict < 500 line ceiling
    if line_count >= MAX_SKILL_LINES:
        findings.append(
            make_finding(
                category="SKILL_STANDARD",
                rule_id="SS-005",
                severity="CRITICAL",
                title=f"SKILL.md Exceeds {MAX_SKILL_LINES}-Line Ceiling ({line_count} lines)",
                file_path=rel_skill,
                line_number=MAX_SKILL_LINES,
                snippet=f"{line_count} lines detected (max allowed: {MAX_SKILL_LINES - 1}).",
                remediation=(
                    "Refactor deep rubrics, schemas, and examples into references/*.md so "
                    "SKILL.md stays concise and under 500 lines."
                ),
            )
        )

    # 3. Presence of deterministic helper scripts
    scripts_dir = skill_dir / "scripts"
    script_files: List[Path] = []
    if scripts_dir.is_dir():
        script_files = sorted(
            p for p in scripts_dir.iterdir() if p.is_file() and p.suffix in {".py", ".sh", ".bash", ".js", ".mjs"}
        )
    if not script_files:
        findings.append(
            make_finding(
                category="SKILL_STANDARD",
                rule_id="SS-006",
                severity="HIGH",
                title="Missing Deterministic Verification Script in scripts/",
                file_path=rel_skill,
                line_number=1,
                snippet="No executable helper/audit script found under scripts/.",
                remediation=(
                    "Ship at least one zero-dependency verification script under scripts/ "
                    "returning deterministic exit codes (0 pass, 1 findings, 2 error)."
                ),
            )
        )

    # 4. Presence of progressive-disclosure references/
    refs_dir = skill_dir / "references"
    ref_files = (
        sorted(p for p in refs_dir.iterdir() if p.is_file() and p.suffix.lower() == ".md")
        if refs_dir.is_dir()
        else []
    )
    if not ref_files:
        findings.append(
            make_finding(
                category="SKILL_STANDARD",
                rule_id="SS-007",
                severity="MEDIUM",
                title="Missing Progressive-Disclosure References (references/*.md)",
                file_path=rel_skill,
                line_number=1,
                snippet="No reference playbooks or templates found in references/.",
                remediation="Move detailed rubrics and reusable templates into references/*.md.",
            )
        )

    # 5. Anti-pattern checks on SKILL.md body (ignore fenced code blocks)
    prose_only = strip_fenced_code_blocks(content)
    prose_lines = prose_only.splitlines()

    # 5a. Ban generic persona prompts (ignore guardrail lines that explicitly ban them)
    for idx, line in enumerate(prose_lines, start=1):
        if idx < body_start_line:
            continue
        if re.search(r"\b(never|ban|avoid|forbid|don'?t|anti-pattern)\b", line, re.IGNORECASE):
            continue
        if GENERIC_PERSONA_RE.search(line):
            findings.append(
                make_finding(
                    category="SKILL_STANDARD",
                    rule_id="SS-008",
                    severity="HIGH",
                    title="Generic Persona Prompt Detected in SKILL.md",
                    file_path=rel_skill,
                    line_number=idx,
                    snippet=line,
                    remediation=(
                        "Replace generic persona filler with explicit workflow phases, "
                        "rubrics, and deterministic verification steps."
                    ),
                )
            )
            break

    # 5b. Check for hardcoded user paths outside negation/anti-pattern guidance
    for idx, line in enumerate(prose_lines, start=1):
        if re.search(r"\b(never|avoid|hardcod|don'?t)\b", line, re.IGNORECASE):
            continue
        if HARDCODED_USER_PATH_RE.search(line):
            findings.append(
                make_finding(
                    category="SKILL_STANDARD",
                    rule_id="SS-009",
                    severity="HIGH",
                    title="Hardcoded Local User Path Breaks Multi-Harness Portability",
                    file_path=rel_skill,
                    line_number=idx,
                    snippet=line,
                    remediation="Replace OS/user-specific paths with '~/' or relative skill paths.",
                )
            )
            break

    # 5c. Check frontmatter description for hype words
    if skill_desc and HYPE_BUZZWORD_RE.search(skill_desc):
        findings.append(
            make_finding(
                category="ZERO_HYPE",
                rule_id="ZH-001",
                severity="HIGH",
                title="Hype Buzzword Detected in SKILL.md Frontmatter Description",
                file_path=rel_skill,
                line_number=3,
                snippet=skill_desc,
                remediation="Rewrite description using plain, factual technical language with zero buzzwords.",
            )
        )

    skill_info = {
        "name": skill_name or skill_dir.name,
        "description": skill_desc,
        "path": rel_skill,
        "line_count": line_count,
        "scripts": [relative_str(p, repo_root) for p in script_files],
        "references": [relative_str(p, repo_root) for p in ref_files],
    }
    return skill_info, findings


# ---------------------------------------------------------------------------
# Repository Hygiene & Copy Auditing
# ---------------------------------------------------------------------------


def audit_repo_hygiene(repo_root: Path) -> Tuple[Dict[str, Any], List[Dict[str, Any]]]:
    """Audit repository-level packaging: README, LICENSE, CONTRIBUTING, install & copy hygiene."""
    findings: List[Dict[str, Any]] = []
    meta: Dict[str, Any] = {
        "has_readme": False,
        "has_license": False,
        "has_contributing": False,
        "has_demo_visual": False,
        "harnesses_mentioned": [],
        "repo_title": repo_root.name,
        "tagline": "",
    }

    # 1. LICENSE check
    license_candidates = [
        p for p in repo_root.iterdir()
        if p.is_file() and p.name.upper().startswith(("LICENSE", "COPYING"))
    ]
    if license_candidates:
        meta["has_license"] = True
    else:
        findings.append(
            make_finding(
                category="REPO_HYGIENE",
                rule_id="RH-001",
                severity="HIGH",
                title="Missing Open-Source LICENSE File",
                file_path="LICENSE",
                line_number=1,
                snippet="No LICENSE or COPYING file found in repository root.",
                remediation="Add a permissive MIT or Apache-2.0 LICENSE file to enable safe team adoption.",
            )
        )

    # 2. CONTRIBUTING.md check
    contributing_candidates = [
        repo_root / "CONTRIBUTING.md",
        repo_root / ".github" / "CONTRIBUTING.md",
    ]
    if any(p.is_file() for p in contributing_candidates):
        meta["has_contributing"] = True
    else:
        findings.append(
            make_finding(
                category="REPO_HYGIENE",
                rule_id="RH-002",
                severity="MEDIUM",
                title="Missing CONTRIBUTING.md Guide",
                file_path="CONTRIBUTING.md",
                line_number=1,
                snippet="No CONTRIBUTING.md found in repository root or .github/.",
                remediation=(
                    "Add a concise CONTRIBUTING.md specifying frontmatter rules, <500-line "
                    "SKILL.md limits, and mandatory verification script standards."
                ),
            )
        )

    # 3. README.md checks
    readme_path: Optional[Path] = None
    for candidate in ("README.md", "readme.md", "Readme.md"):
        p = repo_root / candidate
        if p.is_file():
            readme_path = p
            break

    if readme_path is None:
        findings.append(
            make_finding(
                category="REPO_HYGIENE",
                rule_id="RH-003",
                severity="CRITICAL",
                title="Missing Repository README.md",
                file_path="README.md",
                line_number=1,
                snippet="No README.md found in repository root.",
                remediation=(
                    "Create a conversion-ready README.md with: Line 1 plain value prop, "
                    "Line 2 terminal GIF/video, Line 3 1-command install, Line 4 trigger matrix."
                ),
            )
        )
        return meta, findings

    meta["has_readme"] = True
    readme_content = readme_path.read_text(encoding="utf-8", errors="replace")
    readme_lines = readme_content.splitlines()
    rel_readme = relative_str(readme_path, repo_root)

    # Extract title and first non-empty tagline
    for line in readme_lines[:20]:
        s = line.strip()
        if s.startswith("# ") and meta["repo_title"] == repo_root.name:
            meta["repo_title"] = s[2:].strip()
        elif s and not s.startswith(("#", "[![", "![", "---", "```")) and not meta["tagline"]:
            meta["tagline"] = s.strip("*_ ")

    # 3a. Installation instructions & 60-second single-command check
    if not INSTALL_SECTION_RE.search(readme_content) or not ONE_LINE_INSTALL_RE.search(readme_content):
        findings.append(
            make_finding(
                category="REPO_HYGIENE",
                rule_id="RH-004",
                severity="CRITICAL",
                title="Missing 60-Second Single-Command Installation Instructions",
                file_path=rel_readme,
                line_number=1,
                snippet="README lacks a copy-paste 1-line install command (git clone / npx / curl / ln).",
                remediation=(
                    "Add a top-fold '60-Second Install' section with copy-paste 1-liners for "
                    "Antigravity, Claude Code, Gemini CLI, Cursor, and Windsurf."
                ),
            )
        )

    # 3b. Visual proof check (GIF/MP4 or demo.tape)
    has_tape = any((repo_root / p).is_file() for p in ("demo.tape", "assets/demo.tape"))
    if VISUAL_PROOF_RE.search(readme_content) or has_tape:
        meta["has_demo_visual"] = True
    else:
        findings.append(
            make_finding(
                category="REPO_HYGIENE",
                rule_id="RH-005",
                severity="HIGH",
                title="Missing Visual Proof (Terminal Demo GIF/Video or demo.tape)",
                file_path=rel_readme,
                line_number=1,
                snippet="No embedded GIF/MP4 demo or reproducible vhs demo.tape found.",
                remediation=(
                    "Record a 15-30s Before vs. After terminal demo using Charm vhs "
                    "(assets/demo.tape) and embed it directly below Line 1 in README.md."
                ),
            )
        )

    # 3c. Cross-harness compatibility check
    harnesses = sorted({m.group(1).lower() for m in HARNESS_MENTION_RE.finditer(readme_content)})
    meta["harnesses_mentioned"] = harnesses
    if len(harnesses) < 2:
        findings.append(
            make_finding(
                category="REPO_HYGIENE",
                rule_id="RH-006",
                severity="MEDIUM",
                title="README Lacks Universal Multi-Harness Compatibility Matrix",
                file_path=rel_readme,
                line_number=1,
                snippet=f"Harnesses referenced: {', '.join(harnesses) if harnesses else 'none'}",
                remediation=(
                    "Document installation paths for at least 2+ open-standard harnesses "
                    "(Antigravity, Claude Code, Gemini CLI, Cursor, Windsurf)."
                ),
            )
        )

    # 3d. Zero-hype & zero star-begging scan on README prose
    prose_readme_lines = strip_fenced_code_blocks(readme_content).splitlines()
    hype_hits = 0
    for idx, line in enumerate(prose_readme_lines, start=1):
        if re.search(r"\b(ban|avoid|never|zero\s+hype|forbidden)\b", line, re.IGNORECASE):
            continue
        if hype_hits < 3 and HYPE_BUZZWORD_RE.search(line):
            hype_hits += 1
            findings.append(
                make_finding(
                    category="ZERO_HYPE",
                    rule_id="ZH-002",
                    severity="HIGH",
                    title="Marketing Hype / Buzzword Detected in README.md",
                    file_path=rel_readme,
                    line_number=idx,
                    snippet=line,
                    remediation=(
                        "Remove hype adjectives and replace with concrete technical claims, "
                        "benchmark numbers, or observable before/after behavior."
                    ),
                )
            )
        if STAR_BEGGING_RE.search(line):
            findings.append(
                make_finding(
                    category="ZERO_HYPE",
                    rule_id="ZH-003",
                    severity="HIGH",
                    title="Star-Begging Phrase Detected in README.md",
                    file_path=rel_readme,
                    line_number=idx,
                    snippet=line,
                    remediation="Delete star-begging copy; let visual proof and 60-second install earn stars.",
                )
            )

    return meta, findings


# ---------------------------------------------------------------------------
# Launch Kit Generator (--generate-launch-kit)
# ---------------------------------------------------------------------------


def read_skill_spec(repo_root: Path) -> Dict[str, str]:
    """Extract optional structured hints from .agents/skill-spec.md if present."""
    spec_path = repo_root / ".agents" / "skill-spec.md"
    info: Dict[str, str] = {
        "repo_url": f"https://github.com/<owner>/{repo_root.name}",
        "bottleneck": "",
        "limitations": "",
        "demo_duration": "20",
    }
    if not spec_path.is_file():
        return info

    text = spec_path.read_text(encoding="utf-8", errors="replace")
    url_match = re.search(r"https://github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", text)
    if url_match:
        info["repo_url"] = url_match.group(0)

    bn_match = re.search(r"\*\*Primary Bottleneck:\*\*\s*(.+)", text)
    if bn_match and not bn_match.group(1).strip().startswith("["):
        info["bottleneck"] = bn_match.group(1).strip(" `")

    lim_match = re.search(r"\*\*Known Limitations:\*\*\s*(.+)", text)
    if lim_match and not lim_match.group(1).strip().startswith("["):
        info["limitations"] = lim_match.group(1).strip(" `")

    return info


def generate_launch_kit(
    repo_root: Path,
    output_dir: Path,
    repo_meta: Dict[str, Any],
    skills: List[Dict[str, Any]],
) -> List[str]:
    """Write zero-hype, ready-to-publish launch drafts into output_dir."""
    output_dir.mkdir(parents=True, exist_ok=True)
    spec = read_skill_spec(repo_root)
    today = datetime.date.today().isoformat()

    repo_name = repo_meta.get("repo_title") or repo_root.name
    repo_url = spec["repo_url"]
    skill_count = len(skills)
    primary_skill = skills[0] if skills else {
        "name": repo_root.name,
        "description": repo_meta.get("tagline") or "Structured open-standard agent skill with verification scripts.",
        "line_count": 200,
        "scripts": ["scripts/audit.py"],
    }
    primary_name = primary_skill["name"]
    primary_desc = primary_skill["description"] or repo_meta.get("tagline") or "Deterministic agent workflow skill."
    primary_script = primary_skill["scripts"][0] if primary_skill["scripts"] else "scripts/<validator>.py"
    max_lines = max((s.get("line_count", 0) for s in skills), default=0)

    bottleneck = spec["bottleneck"] or (
        f"coding agents drifting from engineering standards when executing {primary_name} workflows"
    )
    limitations = spec["limitations"] or (
        "Static pattern audits catch structural defects quickly but do not replace human review on domain-specific edge cases."
    )

    skill_bullets = "\n".join(
        f"- `{s['name']}` ({s['line_count']} lines): {s['description'] or 'Structured workflow + deterministic checker.'}"
        for s in skills
    ) or f"- `{primary_name}`: {primary_desc}"

    # 1. Show HN Draft
    hn_title = f"Show HN: {repo_name} – Open-standard agent skills with zero-dep Python checks"
    if len(hn_title) > 80:
        hn_title = f"Show HN: {repo_name} – Portable agent skills (SKILL.md + stdlib checks)"

    show_hn_content = textwrap.dedent(f"""\
        # Day 1 Launch Draft: Hacker News (`Show HN`)
        > Generated by `skill-forge` on {today} | Target Repo: `{repo_name}`

        ## Submission Title (<= 80 chars)
        `{hn_title}`

        ## Submission URL
        `{repo_url}`

        ## First Comment (Post Immediately After Submitting)

        Hi HN — I built `{repo_name}` to address a recurring failure mode I kept hitting with coding agents: {bottleneck}.

        Instead of adding another long persona prompt to global instructions, I packaged {skill_count or 1} focused skill(s) using the Open Agent Skills Standard (`SKILL.md` + on-demand `references/` + zero-dependency Python stdlib scripts):

        {skill_bullets}

        A few engineering trade-offs behind the design:

        1. **Bounded context budget:** Every `SKILL.md` stays strictly under 500 lines (largest here is {max_lines or 'under 300'} lines). Harnesses scan only the YAML frontmatter during discovery and load `references/` only when triggered.
        2. **Deterministic verification over LLM self-review:** Asking a model to judge its own compliance degrades as context fills up. Moving checks into `{primary_script}` (JSON/table output, exit codes 0/1/2) makes verification repeatable across Google Antigravity, Claude Code, Gemini CLI, Cursor, and Windsurf.
        3. **60-second install, zero pip/npm deps:** Helper scripts rely solely on Python 3 stdlib so installation is a single `git clone` command.

        Honest limitations:
        - {limitations}
        - Cross-harness install paths evolve quickly; let me know if any harness directory conventions have shifted in your setup.

        Repo & terminal demo: {repo_url}

        Feedback on false positives, missing checks, or token-budget trade-offs is very welcome.
    """)

    # 2. Reddit Value-First Draft
    reddit_content = textwrap.dedent(f"""\
        # Days 2-4 Launch Draft: Reddit (`r/ClaudeAI` / `r/GeminiAI` / `r/LocalLLaMA`)
        > Generated by `skill-forge` on {today} | Rule: Deliver full standalone technical value; keep link quiet at the bottom.

        ## Suggested Title
        `How we fixed {bottleneck} using a <500-line SKILL.md + zero-dependency Python validator`

        ## Post Body

        I kept running into the same reliability wall with coding agents: prose instructions work on turn 1, then quietly erode by turn 12 as context fills up.

        Specifically, the agent kept struggling with **{bottleneck}**. Adding stricter "you MUST check X" prose to our global instructions barely moved the needle.

        ### The 2-Part Pattern That Fixed It

        1. **Progressive-disclosure skill layout (`SKILL.md` + `references/`):**
           Instead of stuffing rubrics and templates into every session, we put a tight, phased workflow in `SKILL.md` (max {max_lines or '<300'} lines) with YAML frontmatter triggers, and kept heavy reference rubrics in `references/`.
        2. **Deterministic exit-code gating (`{primary_script}`):**
           Instead of asking the agent "did you follow all guidelines?", the skill requires running a standalone Python 3 stdlib script and refuses to mark work complete unless exit code is `0`.

        ### Skills Included in Our Bundle
        {skill_bullets}

        ### Honest Trade-Offs
        - {limitations}
        - Keeping everything compatible across Antigravity, Claude Code, Gemini CLI, Cursor, and Windsurf meant sticking strictly to standard Markdown + Python stdlib with no vendor-specific wrappers.

        If you want to inspect the `SKILL.md` structure or reuse the stdlib audit script (MIT licensed, 1-command install), it's up here: {repo_url}

        Curious how others here are separating deterministic checks from LLM instructions in their skill setups.
    """)

    # 3. X / Twitter Video Thread Draft
    x_content = textwrap.dedent(f"""\
        # Days 2-3 Launch Draft: X / Twitter (Native Video + Reply Link)
        > Generated by `skill-forge` on {today} | Rule: Attach native MP4 to Post 1; keep outbound URL in Reply 1 only.

        ## Post 1 (Attach 15-25s Native MP4 from `assets/demo.tape` — NO LINKS)

        Prose rules in coding agents fade once context grows.

        We fixed {bottleneck} by pairing a concise SKILL.md workflow with a zero-dependency Python stdlib auditor (exit codes 0/1/2).

        Runs across Antigravity, Claude Code, Gemini CLI, Cursor & Windsurf with a 1-command install.

        Here is the {spec['demo_duration']}-second before/after terminal run:
        [ATTACH assets/demo.mp4]

        ---

        ## Reply 1 (Post Immediately After Post 1)

        Open-source repo (MIT, zero pip/npm deps):
        {repo_url}

        1-line install (Claude Code):
        git clone --depth 1 {repo_url}.git ~/.claude/skills/{primary_name}

        (Antigravity, Gemini CLI, Cursor & Windsurf 1-liners are in the README.)

        ---

        ## Reply 2 (Technical Trade-Offs)

        Two constraints that kept this reliable:
        1. Every SKILL.md stays under 500 lines (YAML frontmatter discovery + on-demand references/).
        2. Never rely on LLM self-checking when a stdlib script can return exact file:line findings.

        Honest caveat: {limitations}
    """)

    # 4. Aggregator PR Draft
    agg_content = textwrap.dedent(f"""\
        # Days 5-7 Launch Draft: Awesome-List Aggregator PR
        > Generated by `skill-forge` on {today} | Targets: `VoltAgent/awesome-agent-skills`, `heilcheng/awesome-agent-skills`, `ComposioHQ/awesome-claude-skills`, `travisvn/awesome-claude-skills`

        ## Pull Request Title
        `Add {repo_name} — {primary_desc[:72].rstrip('.')}`

        ## Markdown Entry Line (Adapt to Target Repo's Exact Style)
        `- [{repo_name}]({repo_url}) - {primary_desc}`

        ## Pull Request Description

        Adds [`{repo_name}`]({repo_url}) to the appropriate category.

        - **Purpose:** {primary_desc}
        - **Included Skills ({skill_count or 1}):**
        {skill_bullets}
        - **Standard Compliance:** Open Agent Skills Standard (`SKILL.md` < 500 lines, valid YAML frontmatter, zero-dependency Python 3 stdlib verification script)
        - **Harness Compatibility:** Google Antigravity, Claude Code, Gemini CLI, Cursor, Windsurf
        - **License:** MIT

        ### Pre-PR Checklist
        - [ ] Verified exact category and alphabetical sorting against target repo's `CONTRIBUTING.md`
        - [ ] Confirmed 1-command install works cleanly in a fresh directory
        - [ ] Confirmed `audit_skill_repo.py` passes with exit code `0`
    """)

    outputs: List[Tuple[str, str]] = [
        ("01-show-hn.md", show_hn_content),
        ("02-reddit-value-post.md", reddit_content),
        ("03-x-video-thread.md", x_content),
        ("04-aggregator-pr.md", agg_content),
    ]

    written_paths: List[str] = []
    for filename, body in outputs:
        target_file = output_dir / filename
        target_file.write_text(body, encoding="utf-8")
        written_paths.append(relative_str(target_file, repo_root))

    return written_paths


# ---------------------------------------------------------------------------
# Report Assembly & Rendering
# ---------------------------------------------------------------------------


def build_report(
    target: str,
    skills: List[Dict[str, Any]],
    repo_meta: Dict[str, Any],
    findings: List[Dict[str, Any]],
    generated_files: List[str],
) -> Dict[str, Any]:
    """Assemble deterministic JSON-serializable audit report."""
    by_category: Dict[str, int] = {
        "SKILL_STANDARD": 0,
        "REPO_HYGIENE": 0,
        "ZERO_HYPE": 0,
    }
    by_severity: Dict[str, int] = {"CRITICAL": 0, "HIGH": 0, "MEDIUM": 0}

    for item in findings:
        by_category[item["category"]] = by_category.get(item["category"], 0) + 1
        by_severity[item["severity"]] = by_severity.get(item["severity"], 0) + 1

    sorted_findings = sorted(
        findings,
        key=lambda f: (
            -SEVERITY_ORDER.get(f["severity"], 0),
            f["category"],
            f["file"],
            f["line"],
        ),
    )

    return {
        "status": "CLEAN" if not sorted_findings else "SMELLS_FOUND",
        "target": target,
        "skills_audited": len(skills),
        "skills": skills,
        "repo_hygiene": repo_meta,
        "total_findings": len(sorted_findings),
        "by_severity": by_severity,
        "by_category": by_category,
        "findings": sorted_findings,
        "launch_kit_generated": generated_files,
    }


def render_table(report: Dict[str, Any]) -> str:
    """Render clean ASCII table audit summary."""
    lines: List[str] = []
    lines.append("=" * 100)
    lines.append("SKILL FORGE — OPEN AGENT SKILLS REPOSITORY AUDIT")
    lines.append("=" * 100)
    lines.append(
        f"Target: {report['target']} | Skills Audited: {report['skills_audited']} | "
        f"Status: {report['status']} | Findings: {report['total_findings']}"
    )
    sev = report["by_severity"]
    cat = report["by_category"]
    lines.append(
        f"Severity   -> CRITICAL: {sev['CRITICAL']}  HIGH: {sev['HIGH']}  MEDIUM: {sev['MEDIUM']}"
    )
    lines.append(
        f"Categories -> SKILL_STANDARD: {cat['SKILL_STANDARD']}  "
        f"REPO_HYGIENE: {cat['REPO_HYGIENE']}  "
        f"ZERO_HYPE: {cat['ZERO_HYPE']}"
    )
    lines.append("-" * 100)

    if not report["findings"]:
        lines.append("PASS: Repository satisfies Open Agent Skills Standard, hygiene, and zero-hype gates.")
    else:
        headers = ["SEV", "RULE", "CATEGORY", "LOCATION", "FINDING"]
        rows: List[List[str]] = []
        for f in report["findings"]:
            loc = f"{f['file']}:{f['line']}"
            if len(loc) > 32:
                loc = "..." + loc[-29:]
            title = f["title"]
            if len(title) > 42:
                title = title[:39] + "..."
            rows.append([f["severity"], f["rule_id"], f["category"], loc, title])

        widths = [
            max(len(headers[i]), max((len(r[i]) for r in rows), default=0))
            for i in range(len(headers))
        ]

        def fmt_row(cols: Sequence[str]) -> str:
            return " | ".join(col.ljust(widths[i]) for i, col in enumerate(cols))

        lines.append(fmt_row(headers))
        lines.append("-+-".join("-" * w for w in widths))
        for row in rows:
            lines.append(fmt_row(row))

        lines.append("-" * 100)
        lines.append("REMEDIATION DETAILS:")
        for idx, f in enumerate(report["findings"], start=1):
            lines.append(
                f"  [{idx}] ({f['severity']} / {f['rule_id']}) {f['file']}:{f['line']} -- {f['title']}"
            )
            lines.append(f"      Evidence : {f['snippet']}")
            lines.append(f"      Fix      : {f['remediation']}")

    if report["launch_kit_generated"]:
        lines.append("-" * 100)
        lines.append("LAUNCH KIT GENERATED:")
        for path in report["launch_kit_generated"]:
            lines.append(f"  + {path}")

    lines.append("=" * 100)
    return "\n".join(lines)


# ---------------------------------------------------------------------------
# CLI Entrypoint
# ---------------------------------------------------------------------------


def parse_args(argv: Sequence[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="audit_skill_repo.py",
        description=(
            "Audit an Open Agent Skills repository for SKILL.md standards, hygiene, "
            "and zero-hype copy, and optionally generate Show HN, Reddit, X, and "
            "aggregator PR launch kits."
        ),
    )
    parser.add_argument(
        "target",
        nargs="?",
        default=".",
        help="Path to the skill repository or skill directory (default: current directory).",
    )
    parser.add_argument(
        "--format",
        choices=["table", "json"],
        default="table",
        help="Output format (default: table).",
    )
    parser.add_argument(
        "--generate-launch-kit",
        action="store_true",
        help="Read repository skills and generate Show HN, Reddit, X, and aggregator PR drafts into launch-kit/.",
    )
    parser.add_argument(
        "--output-dir",
        default="launch-kit",
        help="Target directory for --generate-launch-kit (relative to target repo or absolute; default: launch-kit).",
    )
    parser.add_argument(
        "--exclude",
        action="append",
        default=[],
        help="Additional directory name to exclude during scanning (may be repeated).",
    )
    return parser.parse_args(argv)


def main(argv: Sequence[str] | None = None) -> int:
    try:
        args = parse_args(argv if argv is not None else sys.argv[1:])
        target_path = Path(args.target).resolve()

        if not target_path.exists() or not target_path.is_dir():
            print(
                f"ERROR: Target must be an existing directory: {args.target}",
                file=sys.stderr,
            )
            return 2

        excludes = set(DEFAULT_EXCLUDES) | set(args.exclude)
        skill_files = discover_skill_files(target_path, excludes)

        all_findings: List[Dict[str, Any]] = []
        audited_skills: List[Dict[str, Any]] = []

        if not skill_files:
            all_findings.append(
                make_finding(
                    category="SKILL_STANDARD",
                    rule_id="SS-000",
                    severity="CRITICAL",
                    title="No SKILL.md Found in Target Repository",
                    file_path="SKILL.md",
                    line_number=1,
                    snippet="Zero SKILL.md files discovered.",
                    remediation=(
                        "Add a standard-compliant SKILL.md (with YAML frontmatter) at the "
                        "skill root or under skills/<skill-name>/SKILL.md."
                    ),
                )
            )
        else:
            for smd in skill_files:
                info, s_findings = audit_skill_bundle(smd, target_path)
                audited_skills.append(info)
                all_findings.extend(s_findings)

            if len(skill_files) > 10:
                all_findings.append(
                    make_finding(
                        category="SKILL_STANDARD",
                        rule_id="SS-010",
                        severity="MEDIUM",
                        title=f"Large Uncurated Skill Count ({len(skill_files)} Skills Detected)",
                        file_path=".",
                        line_number=1,
                        snippet=f"{len(skill_files)} SKILL.md files found; curated repos target 1-5 focused skills.",
                        remediation=(
                            "Verify every skill has a deterministic verification script and clear "
                            "bottleneck; split unrelated skills into focused repositories."
                        ),
                    )
                )

        repo_meta, hygiene_findings = audit_repo_hygiene(target_path)
        all_findings.extend(hygiene_findings)

        generated_files: List[str] = []
        if args.generate_launch_kit:
            out_dir = Path(args.output_dir)
            if not out_dir.is_absolute():
                out_dir = target_path / out_dir
            generated_files = generate_launch_kit(
                repo_root=target_path,
                output_dir=out_dir,
                repo_meta=repo_meta,
                skills=audited_skills,
            )

        report = build_report(
            target=str(target_path),
            skills=audited_skills,
            repo_meta=repo_meta,
            findings=all_findings,
            generated_files=generated_files,
        )

        if args.format == "json":
            print(json.dumps(report, indent=2))
        else:
            print(render_table(report))

        return 1 if report["total_findings"] > 0 else 0

    except KeyboardInterrupt:
        print("ERROR: Audit interrupted by user.", file=sys.stderr)
        return 2
    except Exception as exc:  # noqa: BLE001
        print(f"ERROR: Unexpected failure during audit: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
