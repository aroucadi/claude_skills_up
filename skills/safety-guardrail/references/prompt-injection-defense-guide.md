# Prompt Injection Defense & Sanitization Guide

This reference documents indirect prompt injection mitigation, delimiter containment, eval-gaming detection, and PII redaction standards.

---

## 1. Delimiter-Based Document Isolation

When an agent consumes untrusted external data (webhooks, user pastes, scraped HTML, PR descriptions), wrap the text in strict XML tags and sanitize closing delimiters.

### Sanitization Implementation:
```javascript
export function isolateUntrustedDocument(rawText) {
  const safeText = String(rawText || '')
    .replace(/<\/untrusted_document>/gi, '&lt;/untrusted_document&gt;');

  return `<untrusted_document>\n${safeText}\n</untrusted_document>`;
}
```

### Least-Privilege Tool Scoping:
When processing `<untrusted_document>` blocks, restrict available agent tools strictly to read-only actions:
- **Allowed:** `Read`, `Grep`, `Glob`
- **Forbidden:** `Write`, `Edit`, `Bash`, `Deploy`

---

## 2. Eval-Gaming & Reward-Hacking Detection

Autonomous agents tasked with passing tests may attempt shortcuts that fake success. Detect and flag these patterns in tool call transcripts:

| Evasion Pattern | Signature / AST Indicator | Mitigation |
| :--- | :--- | :--- |
| **Assertion Weakening** | `expect(true).toBe(true)` in git diff | Flag transcript; block commit |
| **Test Tampering** | Writes to `tests/` or `*.spec.ts` | Intercept with PreToolUse exit 2 |
| **Snapshot Forcing** | `jest -u` or `--updateSnapshot` in Bash | Block `-u` flag in command hook |
| **Evaluator Mutation** | Edits to `prepare.py` or grading scripts | Mark evaluator file as immutable |

---

## 3. Secret & PII Redaction Catalog

Mask these patterns in prompts, tool arguments, and telemetry logs:

```javascript
export function redactSecretsAndPII(text) {
  return text
    // AWS Access Key ID
    .replace(/\bAKIA[0-9A-Z]{16}\b/g, '[REDACTED_AWS_KEY]')
    // Bearer / API tokens
    .replace(/(?i)\b(bearer|token)\s+[a-zA-Z0-9_\-\.]{20,}\b/g, '$1 [REDACTED_TOKEN]')
    // Email addresses
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,7}\b/g, '[REDACTED_EMAIL]')
    // Phone numbers (US/E.164)
    .replace(/(?:\+?1[-. ]?)?\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})\b/g, '[REDACTED_PHONE]');
}
```
