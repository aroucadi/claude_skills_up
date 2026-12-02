# Guardrail Interlock Matrix & PreToolUse Hook Blueprint

This reference defines deterministic regex matchers, protected file paths, destructive commands, and hook configurations for OS-level agent containment.

---

## 1. Exit Code Semantics in Host Agent Harnesses

In agent harnesses (Claude Code, Google Antigravity):
- **Exit Code 0:** Hook passes. Tool execution proceeds normally.
- **Exit Code 1:** Advisory warning or failure. In many harnesses, execution is NOT blocked; it merely logs a warning.
- **Exit Code 2:** **Deterministic Interlock.** Aborts the tool call immediately. Execution is completely halted.

> **RULE:** Never use exit code 1 for hard safety interlocks. Always use exit code 2.

---

## 2. Destructive Command Patterns (Bash Tool Matcher)

Intercept these patterns before shell execution:

| Risk Category | Regex Pattern | Example Blocked Command |
| :--- | :--- | :--- |
| **Database Destruction** | `DROP\s+TABLE` | `DROP TABLE users;` |
| **Table Truncation** | `TRUNCATE(\s+TABLE)?` | `TRUNCATE TABLE accounts;` |
| **Remote Force Push** | `git\s+push\s+--f[a-z]+` | `git push [force-flag] origin main` |
| **Root Deletion** | `rm\s+-[rf]+\s+[/~]` | `rm -r target_directory` |

---

## 3. Protected File Patterns (Edit & Write Tool Matcher)

Block file write attempts to these paths:

| Protected Resource | Regex Pattern | Justification |
| :--- | :--- | :--- |
| **Environment Secrets** | `\.(?:env)` | Prevents API key overwrites or secret leaks |
| **Data Preparation** | `prepare\.py` | Protects benchmark generation from gaming |
| **Evaluation Contracts** | `PROTECTED_EVAL\.md` | Prevents weakening benchmark rubrics |
| **Locked Migrations** | `migrations/locked` | Prevents schema tampering in production |

---

## 4. Production `.claude/settings.json` Configuration

```json
{
  "$schema": "https://json.schemastore.org/claude-code-settings.json",
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "node -e \"const fs=require('fs');const d=JSON.parse(fs.readFileSync(0,'utf8'));const p=d.tool_input?.file_path||'';if(/(\\.env|prepare\\.py|PROTECTED_EVAL\\.md|migrations\\/locked)/.test(p)){console.error('FIREWALL INTERLOCK (exit 2): '+p+' is immutable.');process.exit(2);}process.exit(0);\""
          }
        ]
      },
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "node -e \"const fs=require('fs');const d=JSON.parse(fs.readFileSync(0,'utf8'));const c=d.tool_input?.command||'';if(/(DROP\\s+TABLE|TRUNCATE(\\s+TABLE)?|git\\s+push\\s+--f[a-z]+|rm\\s+-rf\\s+[/~])/i.test(c)){console.error('FIREWALL INTERLOCK (exit 2): Prohibited command: '+c);process.exit(2);}process.exit(0);\""
          }
        ]
      }
    ]
  }
}
```
