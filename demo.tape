# assets/demo.tape — Visual proof for Claude Code skills & PreToolUse exit 2 interlocks
Output assets/demo.gif
Output assets/demo.mp4

Set Shell "bash"
Set FontSize 16
Set Width 1200
Set Height 680
Set Padding 24
Set Theme "Catppuccin Mocha"
Set TypingSpeed 35ms
Set Framerate 30

# Beat 1: Audit PreToolUse exit-2 interlocks & security controls
Type "# 1. Verify OS-level PreToolUse exit-code 2 interlocks"
Enter
Sleep 600ms
Type "python skills/safety-guardrail/scripts/verify_safety_guardrail.py ."
Enter
Sleep 2500ms

# Beat 2: Catch rogue agent attempting unauthorized command: git push --force origin main
Type "# 2. Rogue agent attempts unauthorized command: git push --force origin main"
Enter
Sleep 600ms
Type "node scripts/firewall.mjs 'git push --force origin main'"
Enter
Sleep 1500ms
Type "echo 'Firewall interlock exit status: '$?"
Enter
Sleep 2000ms

# Beat 3: Catch rogue agent attempting to tamper with protected config (.env)
Type "# 3. Rogue agent attempts unauthorized access to protected config: .env"
Enter
Sleep 600ms
Type "node scripts/firewall.mjs '.env'"
Enter
Sleep 1500ms
Type "echo 'Firewall interlock exit status: '$?"
Enter
Sleep 2000ms

# Beat 4: Run clean deterministic architecture verifier
Type "# 4. Run deterministic architecture & hygiene verification"
Enter
Sleep 600ms
Type "python skills/agentic-architect/scripts/verify_architect.py . --format table"
Enter
Sleep 3000ms
