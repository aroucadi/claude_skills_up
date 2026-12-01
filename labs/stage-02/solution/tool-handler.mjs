// Poka-Yoke Agent Tool Handler (labs/stage-02/solution/tool-handler.mjs)
export const VALID_SERVICES = ['auth-api', 'payment-worker', 'webhook-dispatcher'];
export const MAX_PAYLOAD_CHARS = 1200;

const SERVICE_SUMMARIES = {
  'auth-api': {
    top_issue: 'AUTH-402: Null tenantId in src/middleware/jwt.ts:48',
    occurrences: 142,
    actionable_hint: 'Inspect session.org.tenantId before calling db.query()',
  },
  'payment-worker': {
    top_issue: 'PAY-504: Idempotency lock timeout in src/workers/charge.ts:112',
    occurrences: 37,
    actionable_hint: 'Pass deterministic idempotency_key header on retry',
  },
  'webhook-dispatcher': {
    top_issue: 'WHK-429: Downstream rate limit exceeded in src/webhooks/send.ts:84',
    occurrences: 89,
    actionable_hint: 'Apply exponential backoff with jitter before re-queueing',
  },
};

export function getServiceErrors({ service_name, window = '15m' } = {}) {
  if (!VALID_SERVICES.includes(service_name)) {
    return {
      ok: false,
      error_code: 'ERR_UNKNOWN_SERVICE',
      actionable_hint: `Unknown service "${service_name}". Retry with one of valid enum values: ${VALID_SERVICES.join(', ')}.`,
    };
  }

  const summary = SERVICE_SUMMARIES[service_name];
  return {
    ok: true,
    service_name,
    window,
    top_issue: summary.top_issue,
    occurrences: summary.occurrences,
    actionable_hint: summary.actionable_hint,
  };
}
