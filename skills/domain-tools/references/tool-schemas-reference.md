# Tool Schemas & Poka-Yoke Interface Reference

This reference documents deterministic LLM tool calling design, Poka-Yoke error patterns, and AST inspection contracts.

---

## 1. Poka-Yoke Tool Design Principles

Poka-Yoke (mistake-proofing) in agent tooling ensures that the model cannot accidentally provide invalid parameters without receiving structured, actionable recovery guidance.

### Core Rules:
1. **Strict Enums over Open Strings:**
   If a parameter has a known domain set (e.g., service names, log levels, HTTP verbs), define strict enums in the schema.
2. **Actionable Error Responses:**
   When an unknown parameter is passed, return a structured object with `error_code` and `actionable_hint` enumerating the valid choices.
3. **Payload Token Budget Caps:**
   Limit output payloads (e.g. `MAX_PAYLOAD_CHARS = 1200`) to prevent quadratic context blowup and silent truncation.

---

## 2. Poka-Yoke Tool Implementation Template

```javascript
// Poka-Yoke Tool Pattern
export const VALID_SERVICES = ['auth-api', 'payment-worker', 'webhook-dispatcher'];
export const MAX_PAYLOAD_CHARS = 1200;

export function getServiceErrors({ service_name, window = '15m' } = {}) {
  if (!VALID_SERVICES.includes(service_name)) {
    return {
      ok: false,
      error_code: 'ERR_UNKNOWN_SERVICE',
      actionable_hint: `Unknown service "${service_name}". Valid values are: ${VALID_SERVICES.join(', ')}.`,
    };
  }

  const summary = retrieveServiceSummary(service_name, window);
  const serialized = JSON.stringify(summary);

  if (serialized.length > MAX_PAYLOAD_CHARS) {
    return {
      ok: true,
      service_name,
      truncated: true,
      summary: summary.slice(0, 3), // Return top 3 issues
      hint: 'Results truncated to fit context budget.',
    };
  }

  return { ok: true, service_name, window, ...summary };
}
```

---

## 3. AST Inspection vs. Raw File Dumping

| Dimension | Raw File Dumping (`cat file.ts`) | AST Inspection Tool (`inspect_ast`) |
| :--- | :--- | :--- |
| **Token Cost** | 2,000–10,000+ tokens per read | 150–400 tokens per node |
| **Context Degradation** | High (pushes instructions out of focus) | Zero (returns targeted syntax node) |
| **Parsing Reliability** | Fragile regex matching | Deterministic syntax tree nodes |
| **Query Capability** | Line numbers only | Function signatures, callers, types |
