// STAGE 02 STARTER TOOL HANDLER (UNTOUCHED — WILL FAIL verify.mjs)
// Problem: Dumps raw 3,000+ char stacktrace and throws generic error without actionable_hint.

export function getServiceErrors({ service_name } = {}) {
  if (service_name !== 'auth-api') {
    return { ok: false, error: 'Bad input' };
  }
  return {
    ok: true,
    raw_stacktrace: 'at Frame.run (node:internal:102)\n'.repeat(80),
  };
}
