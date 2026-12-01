/**
 * FOUNDRY Worker Verifier Engine
 * Implements isolated Web Worker evaluation with deep prototype stripping,
 * prototype freezing, Acorn AST structural validation, and 1,000ms execution timeout.
 */

import * as acorn from 'acorn';

/**
 * Worker script source with deep prototype hardening.
 */
const WORKER_SCRIPT = `
// Deep prototype stripping on WorkerGlobalScope.prototype
const BLOCKED_WORKER_PRIMITIVES = [
  'fetch', 'XMLHttpRequest', 'WebSocket', 'importScripts',
  'BroadcastChannel', 'EventSource', 'SharedArrayBuffer',
  'indexedDB', 'caches'
];

for (const api of BLOCKED_WORKER_PRIMITIVES) {
  try { delete WorkerGlobalScope.prototype[api]; } catch (e) {}
  try { delete self[api]; } catch (e) {}
  try {
    Object.defineProperty(self, api, {
      value: undefined,
      configurable: false,
      writable: false,
    });
  } catch (e) {}
}

// Freeze prototype to prevent restoration or prototype traversal
try {
  Object.freeze(WorkerGlobalScope.prototype);
} catch (e) {}

self.onmessage = function(e) {
  const { drillId, candidateParameters, invariantRules } = e.data;
  const startTime = Date.now();
  const results = [];
  let allPassed = true;

  try {
    for (const rule of (invariantRules || [])) {
      let passed = false;
      let actualValue = null;

      try {
        // Safe evaluation of mathematical/parameter invariants
        // Evaluates against candidateParameters context
        const fn = new Function('p', 'return (' + rule.targetCondition + ');');
        passed = Boolean(fn(candidateParameters || {}));
      } catch (evalErr) {
        passed = false;
        actualValue = evalErr.message;
      }

      if (!passed) allPassed = false;

      results.push({
        id: rule.id,
        passed,
        actualValue,
        expectedCondition: rule.targetCondition,
        message: passed ? 'Invariant satisfied' : (rule.failureRationale || 'Invariant breached')
      });
    }

    self.postMessage({
      drillId,
      passed: allPassed,
      durationMs: Date.now() - startTime,
      invariantResults: results
    });
  } catch (err) {
    self.postMessage({
      drillId,
      passed: false,
      durationMs: Date.now() - startTime,
      invariantResults: results,
      executionError: err.message
    });
  }
};
`;

/**
 * Validates candidate code structure via Acorn AST without executing code.
 * @param {string} code
 * @returns {{ valid: boolean, error?: string, ast?: any }}
 */
export function validateCodeAST(code) {
  try {
    const ast = acorn.parse(code, {
      ecmaVersion: 2022,
      sourceType: 'module'
    });
    return { valid: true, ast };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}

/**
 * Dispatches an isolated verification request to the hardened Web Worker sandbox.
 * @param {Object} params
 * @param {string} params.drillId
 * @param {string} [params.candidateCode]
 * @param {Object} params.candidateParameters
 * @param {Array} params.invariantRules
 * @returns {Promise<Object>}
 */
export function executeWorkerVerification({
  drillId,
  candidateCode = '',
  candidateParameters = {},
  invariantRules = []
}) {
  return new Promise((resolve) => {
    // If structural code is provided, perform AST validation first
    if (candidateCode && candidateCode.trim()) {
      const astCheck = validateCodeAST(candidateCode);
      if (!astCheck.valid) {
        return resolve({
          drillId,
          passed: false,
          durationMs: 0,
          invariantResults: [],
          executionError: `Syntax/AST Error: ${astCheck.error}`
        });
      }
    }

    // Check if Web Workers are supported (browser vs test/node)
    if (typeof Worker === 'undefined' || typeof Blob === 'undefined') {
      // In-process fallback for node/test environments
      const startTime = Date.now();
      const results = [];
      let allPassed = true;

      for (const rule of invariantRules) {
        let passed = false;
        try {
          const fn = new Function('p', 'return (' + rule.targetCondition + ');');
          passed = Boolean(fn(candidateParameters));
        } catch {
          passed = false;
        }
        if (!passed) allPassed = false;
        results.push({
          id: rule.id,
          passed,
          expectedCondition: rule.targetCondition,
          message: passed ? 'Invariant satisfied' : (rule.failureRationale || 'Invariant breached')
        });
      }

      return resolve({
        drillId,
        passed: allPassed,
        durationMs: Date.now() - startTime,
        invariantResults: results
      });
    }

    let worker = null;
    let timer = null;

    try {
      const blob = new Blob([WORKER_SCRIPT], { type: 'application/javascript' });
      const workerUrl = URL.createObjectURL(blob);
      worker = new Worker(workerUrl);

      timer = setTimeout(() => {
        if (worker) {
          worker.terminate();
          URL.revokeObjectURL(workerUrl);
        }
        resolve({
          drillId,
          passed: false,
          durationMs: 1000,
          invariantResults: [],
          executionError: 'Execution Timeout: Sandboxed evaluation exceeded 1,000ms CPU limit.'
        });
      }, 1000);

      worker.onmessage = (e) => {
        clearTimeout(timer);
        worker.terminate();
        URL.revokeObjectURL(workerUrl);
        resolve(e.data);
      };

      worker.onerror = (err) => {
        clearTimeout(timer);
        worker.terminate();
        URL.revokeObjectURL(workerUrl);
        resolve({
          drillId,
          passed: false,
          durationMs: 0,
          invariantResults: [],
          executionError: `Worker Sandbox Error: ${err.message}`
        });
      };

      worker.postMessage({
        drillId,
        candidateParameters,
        invariantRules
      });
    } catch (createErr) {
      if (timer) clearTimeout(timer);
      if (worker) worker.terminate();
      resolve({
        drillId,
        passed: false,
        durationMs: 0,
        invariantResults: [],
        executionError: `Worker Initialization Failed: ${createErr.message}`
      });
    }
  });
}
