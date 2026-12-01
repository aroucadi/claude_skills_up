#!/usr/bin/env python3
"""
quickstart.py — Interactive Quickstart Runner for FOUNDRY.

Zero-dependency Python 3 stdlib utility.
Works on macOS, Linux, and Windows.
Provides an immediate interactive menu to:
  1. Launch the interactive browser studio locally (Node / Vite)
  2. Audit agent security and architecture (verify_architect.py)
  3. Start the containerized studio via Docker
  4. Run the complete automated test suite (341 checks)
  5. Install the agentic-architect skill into Claude Code, Cursor, Antigravity, etc.
  6. Open the live hosted studio (browser Web Worker, zero setup)
  7. Configure API keys (.env wizard for Anthropic / OpenAI / Ollama)
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
from pathlib import Path


BANNER = """
========================================================================
   FOUNDRY // Agentic Architect Skills & Interactive Combat Studio
========================================================================
   Deterministic AI agent defense skills + interactive browser studio
   Compatible with Google Antigravity, Claude Code, Gemini CLI, Cursor
========================================================================
"""

MENU = """
Choose what you want to do:

  [1] 🚀 Launch Interactive Studio Locally (Web browser at http://localhost:5173)
  [2] 🛡️  Run Agent Security & Architecture Audit (Python stdlib checker)
  [3] 🐳 Start with Docker (Isolated container at http://localhost:8080)
  [4] 🧪 Run Complete Test Suite (341 linter checks + 48 verifier mutants)
  [5] 📦 Install 'agentic-architect' Skill into your local AI coding agent
  [6] 🌐 Open Live Hosted Studio (No installation needed)
  [7] 🔑 Configure API Keys (.env setup wizard)
  [0] Exit

"""


def check_tool(name: str) -> bool:
    """Check if an executable exists on system PATH."""
    return shutil.which(name) is not None


def configure_keys() -> None:
    """Interactive .env setup wizard for novices."""
    print("\n--> FOUNDRY API Key Configuration Wizard")
    print("    Note: All 6 certification labs run 100% offline without any API key.")
    print("    Configure keys only if you want live model generations.\n")

    env_path = Path(".env")
    current_anthropic = ""
    current_openai = ""

    if env_path.is_file():
        content = env_path.read_text(encoding="utf-8", errors="ignore")
        for line in content.splitlines():
            if line.startswith("VITE_ANTHROPIC_API_KEY="):
                current_anthropic = line.split("=", 1)[1].strip()
            elif line.startswith("VITE_OPENAI_API_KEY="):
                current_openai = line.split("=", 1)[1].strip()

    print("Press Enter to keep current/empty value, or paste your key:")
    ant_prompt = f"Anthropic API Key [{current_anthropic[:8]}...]: " if current_anthropic else "Anthropic API Key (sk-ant-...): "
    new_ant = input(ant_prompt).strip()
    if not new_ant and current_anthropic:
        new_ant = current_anthropic

    oa_prompt = f"OpenAI API Key [{current_openai[:8]}...]: " if current_openai else "OpenAI API Key (sk-...): "
    new_oa = input(oa_prompt).strip()
    if not new_oa and current_openai:
        new_oa = current_openai

    env_content = f"""# FOUNDRY Environment Configuration
VITE_ANTHROPIC_API_KEY={new_ant}
ANTHROPIC_API_KEY={new_ant}
VITE_OPENAI_API_KEY={new_oa}
OPENAI_API_KEY={new_oa}
VITE_OLLAMA_BASE_URL=http://localhost:11434
VITE_LITELLM_BASE_URL=http://localhost:4000
PORT=5173
"""
    env_path.write_text(env_content, encoding="utf-8")
    print("\n✓ Configuration saved to .env!")
    print("  When you run the studio, keys will be detected automatically.")


def run_studio_local() -> None:
    """Launch local Vite dev server."""
    print("\n--> Checking Node.js environment...")
    if not check_tool("npm"):
        print("Error: 'npm' not found on PATH. Please install Node.js 18+ or choose Docker option.")
        return

    node_modules = Path("node_modules")
    if not node_modules.is_dir():
        print("--> Installing dependencies (first-time setup)...")
        res = subprocess.run(["npm", "install"], shell=True)
        if res.returncode != 0:
            print("Error: npm install failed.")
            return

    print("\n--> Starting local studio on http://localhost:5173 ...")
    print("    Press Ctrl+C to stop.\n")
    try:
        subprocess.run(["npm", "run", "dev"], shell=True)
    except KeyboardInterrupt:
        print("\nStudio stopped.")


def run_audit() -> None:
    """Execute verify_architect.py on the current workspace."""
    print("\n--> Running deterministic agent architecture audit...")
    script = Path("skills/agentic-architect/scripts/verify_architect.py")
    if not script.is_file():
        print(f"Error: Could not find {script}")
        return

    subprocess.run([sys.executable, str(script), ".", "--format", "table"])


def run_docker() -> None:
    """Launch via Docker or Docker Compose."""
    print("\n--> Checking Docker environment...")
    if not check_tool("docker"):
        print("Error: 'docker' command not found. Please install Docker Desktop or run locally with Node.")
        return

    if check_tool("docker") and Path("docker-compose.yml").is_file():
        print("--> Starting container via Docker Compose on http://localhost:8080 ...")
        subprocess.run(["docker", "compose", "up", "-d"], shell=True)
        print("\nContainer started! Open http://localhost:8080 in your browser.")
        print("To stop later, run: docker compose down")
    else:
        print("--> Building and running standalone Docker image...")
        subprocess.run(["docker", "build", "-t", "foundry", "."], shell=True)
        subprocess.run(["docker", "run", "-d", "-p", "8080:80", "--name", "foundry-app", "foundry"], shell=True)
        print("\nContainer started! Open http://localhost:8080 in your browser.")


def run_tests() -> None:
    """Run full npm test suite."""
    print("\n--> Running complete epistemic linter, smoke tests, and mutant suite...")
    if not check_tool("npm"):
        print("Error: 'npm' not found on PATH.")
        return

    subprocess.run(["npm", "test"], shell=True)


def install_skill() -> None:
    """Interactive helper to install agentic-architect into local harnesses."""
    print("\n--> Select your target agent harness:")
    print("  [1] Claude Code       (~/.claude/skills/agentic-architect)")
    print("  [2] Google Antigravity (~/.gemini/config/skills/agentic-architect)")
    print("  [3] Gemini CLI        (~/.gemini/skills/agentic-architect)")
    print("  [4] Cursor (Project)  (.cursor/skills/agentic-architect)")
    print("  [5] Windsurf (Project)(.windsurf/skills/agentic-architect)")
    print("  [0] Back to main menu")

    choice = input("\nSelect harness [1-5]: ").strip()
    home = Path.home()
    src_dir = Path("skills/agentic-architect").resolve()

    if not src_dir.is_dir():
        print("Error: Source skill directory 'skills/agentic-architect' not found.")
        return

    targets = {
        "1": home / ".claude" / "skills" / "agentic-architect",
        "2": home / ".gemini" / "config" / "skills" / "agentic-architect",
        "3": home / ".gemini" / "skills" / "agentic-architect",
        "4": Path(".cursor/skills/agentic-architect").resolve(),
        "5": Path(".windsurf/skills/agentic-architect").resolve(),
    }

    dest = targets.get(choice)
    if not dest:
        return

    print(f"\n--> Installing skill to: {dest}")
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists():
        print(f"    Target already exists. Refreshing contents...")
        shutil.rmtree(dest)

    shutil.copytree(src_dir, dest)
    print("--> Installation successful! Your agent will now recognize 'agentic-architect'.")


def open_live_studio() -> None:
    """Print live URL or attempt to open in browser."""
    url = "https://aroucadi.github.io/claude_skills_up/"
    print(f"\n--> Live Hosted Studio URL: {url}")
    print("    Runs 100% client-side in your browser. Zero setup, zero keys needed.")
    try:
        import webbrowser
        webbrowser.open(url)
    except Exception:
        pass


def main() -> None:
    print(BANNER)
    if not Path(".env").is_file():
        print("ℹ️  Running in 100% Free Simulated Mode (all 6 labs work offline with zero API keys).")
        print("   If you want to connect live Claude/GPT models, choose option [7] to set your keys.\n")

    while True:
        print(MENU)
        choice = input("Enter choice [0-7]: ").strip()
        if choice == "1":
            run_studio_local()
        elif choice == "2":
            run_audit()
        elif choice == "3":
            run_docker()
        elif choice == "4":
            run_tests()
        elif choice == "5":
            install_skill()
        elif choice == "6":
            open_live_studio()
        elif choice == "7":
            configure_keys()
        elif choice in ("0", "q", "exit"):
            print("\nGoodbye!\n")
            sys.exit(0)
        else:
            print("\nInvalid choice. Please enter a number between 0 and 7.")


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        print("\n\nExiting.")
        sys.exit(0)
