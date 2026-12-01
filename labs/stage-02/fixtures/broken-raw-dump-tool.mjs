// Broken Raw API Dump Tool (exceeds 1,200-char threshold and returns no actionable_hint on error)
export function getServiceErrors({ service_name } = {}) {
  if (service_name !== 'auth-api') {
    return { error: 422 }; // No actionable_hint!
  }
  return {
    raw_stacktrace: 'at node_modules/express/lib/router/index.js:284 '.repeat(60),
    sdk_integrations: Array.from({ length: 40 }, (_, i) => `integration_${i}`),
  };
}
