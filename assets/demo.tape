# assets/demo.tape — Visual proof for agentic-architect skill
Output assets/demo.gif
Output assets/demo.mp4

Set Shell "bash"
Set FontSize 16
Set Width 1200
Set Height 680
Set Padding 24
Set Theme "Catppuccin Mocha"
Set TypingSpeed 40ms
Set Framerate 30

# Beat 1: Audit an agent workspace for security and architecture defects
Type "# 1. Run deterministic architecture and security verifier"
Enter
Sleep 600ms
Type "python skills/agentic-architect/scripts/verify_architect.py . --format table"
Enter
Sleep 3000ms

# Beat 2: Inspect the PreToolUse hook enforcement contract
Type "# 2. Inspect PreToolUse hook status"
Enter
Sleep 600ms
Type "python skills/agentic-architect/scripts/verify_architect.py . --check-hooks"
Enter
Sleep 2500ms

# Beat 3: Display clean pass verification
Type "# 3. Clean architecture verification confirmed"
Enter
Sleep 1500ms
