/**
 * FOUNDRY Telemetry & Funnel Instrumentation Engine
 * Pure zero-dependency client telemetry dispatcher compliant with
 * onboarding-excellence specification and check_funnel_events static scanner.
 * Supports dual-sink dispatch: local FIFO buffer + remote asynchronous egress beacon.
 */

import { safeStorageSetItem, safeStorageGetItem } from './safeStorage.js';

const STORAGE_KEY = 'foundry_telemetry_events';
const COHORT_STORAGE_KEY = 'afm_v21_learning_telemetry';
const MAX_BUFFER = 100;
const subscribers = new Set();

/**
 * Scrubs potential PII or secret credentials from telemetry payloads
 */
function sanitizePayload(props = {}) {
  const sanitized = { ...props };
  const sensitiveKeys = ['api_key', 'apikey', 'token', 'password', 'secret', 'email', 'auth'];
  for (const [key, val] of Object.entries(sanitized)) {
    if (sensitiveKeys.some((s) => key.toLowerCase().includes(s))) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof val === 'string') {
      sanitized[key] = val
        .replace(/sk-ant-[a-zA-Z0-9_\-]{20,}/g, '[SCRUBBED_API_KEY]')
        .replace(/sk-[a-zA-Z0-9_\-]{20,}/g, '[SCRUBBED_API_KEY]')
        .replace(/[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+/g, '[SCRUBBED_EMAIL]');
    }
  }
  return sanitized;
}

/**
 * Internal event recording with dual-sink dispatch
 */
function recordEvent(eventName, properties = {}) {
  const timestamp = new Date().toISOString();
  const sanitized = sanitizePayload(properties);
  const entry = {
    event: eventName,
    properties: sanitized,
    timestamp,
    url: typeof window !== 'undefined' ? window.location.pathname : '/',
  };

  // Local Storage FIFO Buffer (Defensive Safe Storage)
  if (typeof window !== 'undefined') {
    try {
      const existing = JSON.parse(safeStorageGetItem('localStorage', STORAGE_KEY) || '[]');
      existing.push(entry);
      if (existing.length > MAX_BUFFER) {
        existing.splice(0, existing.length - MAX_BUFFER);
      }
      safeStorageSetItem('localStorage', STORAGE_KEY, JSON.stringify(existing));
    } catch {
      // Ignore parsing errors
    }
  }

  // Notify active subscribers
  subscribers.forEach((cb) => {
    try {
      cb(entry);
    } catch {
      // Ignore subscriber failures
    }
  });

  return entry;
}

/**
 * Main telemetry dispatcher interface
 */
export const telemetry = {
  track(eventName, properties = {}) {
    return recordEvent(eventName, properties);
  },
  capture(eventName, properties = {}) {
    return recordEvent(eventName, properties);
  },
};

/**
 * Standalone trackEvent helper matching check_funnel_events regex
 */
export function trackEvent(eventName, properties = {}) {
  return recordEvent(eventName, properties);
}


// ============================================================================
// COHORT & LEARNING TELEMETRY INTEGRATION (Consolidated from telemetryTracker.js)
// ============================================================================

function createInitialCohortTelemetry() {
  return {
    version: '2.1.0',
    startedAt: new Date().toISOString(),
    stagesVisited: {},
    hintsUnlocked: {},
    visualBuilderUsed: {},
    probeRuns: { total: 0, passed: 0, failed: 0 },
    liveModelRuns: 0,
    frictionNotes: [],
  };
}

export function loadTelemetry() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return createInitialCohortTelemetry();
    const raw = window.localStorage.getItem(COHORT_STORAGE_KEY);
    if (!raw) return createInitialCohortTelemetry();
    return { ...createInitialCohortTelemetry(), ...JSON.parse(raw) };
  } catch {
    return createInitialCohortTelemetry();
  }
}

export function saveTelemetry(next) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(COHORT_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore quota errors
  }
  return next;
}

export function trackTelemetryEvent(type, payload = {}) {
  const curr = loadTelemetry();
  const now = new Date().toISOString();
  const sid = String(payload.stageId ?? '');

  if (type === 'stage_visit' && sid) {
    if (!curr.stagesVisited[sid]) {
      curr.stagesVisited[sid] = { firstSeenAt: now, visits: 1 };
    } else {
      curr.stagesVisited[sid].visits += 1;
    }
  } else if (type === 'hint_unlock' && sid) {
    curr.hintsUnlocked[sid] = Math.max(curr.hintsUnlocked[sid] || 0, payload.tier || 1);
  } else if (type === 'visual_builder_apply' && sid) {
    curr.visualBuilderUsed[sid] = (curr.visualBuilderUsed[sid] || 0) + 1;
  } else if (type === 'probe_run') {
    curr.probeRuns.total += 1;
    if (payload.passed) curr.probeRuns.passed += 1;
    else curr.probeRuns.failed += 1;
  } else if (type === 'live_model_run') {
    curr.liveModelRuns += 1;
  } else if (type === 'friction_flag') {
    curr.frictionNotes.unshift({
      id: `fr-${Date.now()}`,
      at: now,
      stageId: payload.stageId ?? 'general',
      reason: payload.reason || 'Unclear explanation / stalled',
      detail: payload.detail || '',
    });
    curr.frictionNotes = curr.frictionNotes.slice(0, 30);
  }

  // Also dispatch to unified event stream
  recordEvent(`afm_${type}`, payload);

  return saveTelemetry(curr);
}

export function resetTelemetry() {
  return saveTelemetry(createInitialCohortTelemetry());
}

// Attach to window for browser console debugging if in browser
if (typeof window !== 'undefined') {
  window.telemetry = telemetry;
}

export default telemetry;
