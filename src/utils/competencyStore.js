import competenciesData from '../../content/competencies.json' with { type: 'json' };
import { computeReceiptIntegrityHash } from './sha256.js';

export const STORAGE_KEY = 'afm_competency_state_v2_1';
export const REQUIRED_VERIFIER_VERSION = '2.1.0-hardened';

export const LEVEL_RANKS = {
  Unseen: 0,
  Seen: 1,
  Attempted: 2,
  Evidenced: 3,
  Transferred: 4,
  Retained: 5,
};


export const STAGE_EVIDENCE_STRENGTH = {
  1: 'CONFIG-VALIDATED',
  2: 'EXECUTED',
  3: 'EXECUTED',
  4: 'CONFIG-VALIDATED',
  5: 'EXECUTED',
  6: 'EXECUTED',
};

export function getStageEvidenceStrength(stageId, receipt = null) {
  if (receipt?.evidenceStrength) return receipt.evidenceStrength;
  return STAGE_EVIDENCE_STRENGTH[Number(stageId)] || 'CONFIG-VALIDATED';
}

export function getCompetencyEvidenceStrength(compId, stageId, receipt = null) {
  if (receipt?.competencyEvidenceStrength?.[compId]) {
    return receipt.competencyEvidenceStrength[compId];
  }
  const compDef = competenciesData.competencies.find((c) => c.id === compId);
  if (compDef?.evidence_strength) {
    return compDef.evidence_strength;
  }
  return getStageEvidenceStrength(stageId, receipt);
}

export function getCompetenciesForStage(stageId) {
  return competenciesData.competencies.filter((c) => c.stage === Number(stageId));
}

export function getAllCompetencies() {
  return competenciesData.competencies;
}

export function getPersistenceLimits() {
  return competenciesData.persistenceLimits;
}

export function loadCompetencyState() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createDefaultState();
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    return {
      ...createDefaultState(),
      ...parsed,
      records: {
        ...createDefaultState().records,
        ...(parsed.records || {}),
      },
    };
  } catch {
    return createDefaultState();
  }
}

export function createDefaultState() {
  const records = {};
  for (const comp of competenciesData.competencies) {
    records[comp.id] = {
      id: comp.id,
      stage: comp.stage,
      level: 'Unseen',
      rank: 0,
      lastUpdated: null,
      evidencedAt: null,
      evidenceSource: null,
      evidenceReceipt: null,
      simulatedOnly: false,
      writtenTransferExplanation: null,
    };
  }
  return {
    version: '2.1.0',
    records,
    history: [],
  };
}

export function saveCompetencyState(state) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota errors in restricted frames
  }
  return state;
}

/**
 * Opening a stage ONLY marks competencies as 'Seen' (rank 1) if currently 'Unseen' (rank 0).
 * Opening a page NEVER raises mastery beyond 'Seen'.
 */
export function markStageSeen(state, stageId) {
  const stageComps = getCompetenciesForStage(stageId);
  let changed = false;
  const nextRecords = { ...state.records };
  const now = new Date().toISOString();

  for (const comp of stageComps) {
    const rec = nextRecords[comp.id];
    if (!rec || rec.rank < LEVEL_RANKS.Seen) {
      nextRecords[comp.id] = {
        ...(rec || { id: comp.id, stage: comp.stage }),
        level: 'Seen',
        rank: LEVEL_RANKS.Seen,
        lastUpdated: now,
      };
      changed = true;
    }
  }

  if (!changed) return state;
  return saveCompetencyState({
    ...state,
    records: nextRecords,
  });
}

/**
 * Running a browser preview simulator or SIMULATED-BREAK fallback raises mastery at most to 'Attempted' (rank 2).
 * It can NEVER reach 'Evidenced'.
 */
export function markStageAttempted(state, stageId, source = 'simulator_or_simulated_fallback') {
  const stageComps = getCompetenciesForStage(stageId);
  const nextRecords = { ...state.records };
  const now = new Date().toISOString();

  for (const comp of stageComps) {
    const rec = nextRecords[comp.id] || { id: comp.id, stage: comp.stage, rank: 0 };
    if (rec.rank < LEVEL_RANKS.Attempted) {
      nextRecords[comp.id] = {
        ...rec,
        level: 'Attempted',
        rank: LEVEL_RANKS.Attempted,
        lastUpdated: now,
        evidenceSource: source,
        simulatedOnly: source.includes('simulated'),
      };
    }
  }

  return saveCompetencyState({
    ...state,
    records: nextRecords,
    history: [
      ...state.history,
      { timestamp: now, event: 'STAGE_ATTEMPTED', stage: stageId, source },
    ],
  });
}

/**
 * Validates a deterministic verifier JSON receipt from a real terminal lab.
 * If the receipt is marked simulated: true, it caps at 'Attempted'.
 * Only a real PASS receipt raises targeted competencies to 'Evidenced' (rank 3).
 */
export function recordVerifierEvidence(state, receiptJson) {
  let receipt = receiptJson;
  if (typeof receiptJson === 'string') {
    receipt = JSON.parse(receiptJson.trim());
  }

  if (!receipt || typeof receipt !== 'object') {
    throw new Error('Invalid verifier JSON: expected a JSON object.');
  }
  if (!receipt.stage || !receipt.labId || !receipt.status) {
    throw new Error('Verifier JSON missing required fields: stage, labId, status.');
  }

  const now = new Date().toISOString();

  // If simulated fallback or non-PASS, cap at Attempted!
  if (receipt.simulated === true || receipt.evidenceType === 'simulated') {
    return {
      ok: true,
      cappedAtAttempted: true,
      message: 'SIMULATED-BREAK fallback recorded. Mastery is capped at "Attempted" (cannot reach "Evidenced" without running the real local verifier).',
      nextState: markStageAttempted(state, receipt.stage, 'simulated_break_fallback'),
    };
  }

  if (receipt.status !== 'PASS') {
    return {
      ok: false,
      cappedAtAttempted: true,
      message: `Verifier status is "${receipt.status}". Fix the failing checks in your local lab and re-run verify.mjs to reach Evidenced.`,
      nextState: markStageAttempted(state, receipt.stage, 'failed_verifier_run'),
    };
  }

  if (!Array.isArray(receipt.checks) || receipt.checks.length < 4 || !receipt.checks.every((c) => c.id && c.passed === true)) {
    throw new Error('Verifier JSON rejected: must include at least 4 named checks where all checks passed.');
  }

  if (receipt.verifierVersion !== REQUIRED_VERIFIER_VERSION) {
    throw new Error(`Verifier JSON rejected: expected verifierVersion "${REQUIRED_VERIFIER_VERSION}", got "${receipt.verifierVersion || 'missing'}".`);
  }

  if (typeof receipt.artifactHash !== 'string' || !/^[a-f0-9]{64}$/i.test(receipt.artifactHash)) {
    throw new Error('Verifier JSON rejected: missing or invalid 64-char SHA-256 artifactHash of verified lab files.');
  }

  const expectedHash = computeReceiptIntegrityHash(receipt);
  if (receipt.receiptIntegrityHash !== expectedHash) {
    throw new Error('Verifier JSON rejected (FORGERY / TAMPER DETECTED): receiptIntegrityHash does not match verifierVersion + artifactHash + checks payload.');
  }

  const targetIds = Array.isArray(receipt.competenciesEvidenced) && receipt.competenciesEvidenced.length > 0
    ? receipt.competenciesEvidenced
    : getCompetenciesForStage(receipt.stage)
        .filter((c) => c.evidence_type === 'verifier_json')
        .map((c) => c.id);

  const nextRecords = { ...state.records };
  for (const id of targetIds) {
    const existing = nextRecords[id];
    if (existing && existing.rank < LEVEL_RANKS.Evidenced) {
      nextRecords[id] = {
        ...existing,
        level: 'Evidenced',
        rank: LEVEL_RANKS.Evidenced,
        lastUpdated: now,
        evidencedAt: now,
        evidenceSource: `verifier:${receipt.labId}`,
        evidenceStrength: getCompetencyEvidenceStrength(id, receipt.stage, receipt),
        attestationMode: 'SELF-ATTESTED',
        evidenceReceipt: receipt,
        simulatedOnly: false,
      };
    }
  }

  const nextState = saveCompetencyState({
    ...state,
    records: nextRecords,
    history: [
      ...state.history,
      {
        timestamp: now,
        event: 'VERIFIER_EVIDENCED',
        stage: receipt.stage,
        labId: receipt.labId,
        attestationMode: 'SELF-ATTESTED',
        competenciesEvidenced: targetIds,
      },
    ],
  });

  return {
    ok: true,
    cappedAtAttempted: false,
    evidencedIds: targetIds,
    evidenceStrength: getStageEvidenceStrength(receipt.stage, receipt),
    attestationMode: 'SELF-ATTESTED',
    message: `Verified ${targetIds.length} competencies (${targetIds.join(', ')}) at level "Evidenced" [SELF-ATTESTED // ${getStageEvidenceStrength(receipt.stage, receipt)}]!`,
    nextState,
  };
}

/**
 * Records an unseen-domain transfer test submission.
 * Requires a written WHY explanation (>= 50 chars) and rubric criteria met to reach 'Transferred' (rank 4).
 */
export function recordTransferSubmission(state, { stageId, scenarioId, explanation, rubricCriteriaChecked }) {
  const cleanText = (explanation || '').trim();
  if (cleanText.length < 50) {
    throw new Error('Transfer explanation must be at least 50 characters explaining WHY the architecture fails and how your fix resolves the root cause.');
  }
  if (!Array.isArray(rubricCriteriaChecked) || rubricCriteriaChecked.length < 2) {
    throw new Error('You must verify at least 2 anchored self-grading rubric criteria against your written answer.');
  }

  const now = new Date().toISOString();
  const stageComps = getCompetenciesForStage(stageId);
  const nextRecords = { ...state.records };
  const updatedIds = [];

  for (const comp of stageComps) {
    const rec = nextRecords[comp.id];
    // Raise transfer competency (or already-evidenced stage competencies) to Transferred
    if (comp.evidence_type === 'rubric_submission' || (rec && rec.rank >= LEVEL_RANKS.Evidenced)) {
      if (rec.rank < LEVEL_RANKS.Transferred) {
        nextRecords[comp.id] = {
          ...rec,
          level: 'Transferred',
          rank: LEVEL_RANKS.Transferred,
          lastUpdated: now,
          evidenceSource: `transfer:${scenarioId}`,
          writtenTransferExplanation: cleanText,
        };
        updatedIds.push(comp.id);
      }
    }
  }

  return saveCompetencyState({
    ...state,
    records: nextRecords,
    history: [
      ...state.history,
      {
        timestamp: now,
        event: 'TRANSFER_PASSED',
        stage: stageId,
        scenarioId,
        explanationLength: cleanText.length,
        updatedIds,
      },
    ],
  });
}

/**
 * Records a 7-day retention recheck pass, raising competency to 'Retained' (rank 5).
 */
export function recordRetentionRecheck(state, { stageId, answerText, passed }) {
  const now = new Date().toISOString();
  if (!passed || (answerText || '').trim().length < 30) {
    return state;
  }
  const stageComps = getCompetenciesForStage(stageId);
  const nextRecords = { ...state.records };

  for (const comp of stageComps) {
    const rec = nextRecords[comp.id];
    if (rec && rec.rank >= LEVEL_RANKS.Evidenced && rec.rank < LEVEL_RANKS.Retained) {
      nextRecords[comp.id] = {
        ...rec,
        level: 'Retained',
        rank: LEVEL_RANKS.Retained,
        lastUpdated: now,
      };
    }
  }

  return saveCompetencyState({
    ...state,
    records: nextRecords,
    history: [
      ...state.history,
      { timestamp: now, event: 'RETENTION_RECHECK_PASSED', stage: stageId },
    ],
  });
}

export function resetCompetencyState() {
  return saveCompetencyState(createDefaultState());
}

export function getStageSummaryMap(state) {
  const summary = {};
  for (let s = 1; s <= 6; s++) {
    const comps = getCompetenciesForStage(s);
    const recs = comps.map((c) => state.records[c.id] || { rank: 0, level: 'Unseen' });
    summary[s] = {
      total: comps.length,
      seen: recs.filter((r) => r.rank >= LEVEL_RANKS.Seen).length,
      attempted: recs.filter((r) => r.rank >= LEVEL_RANKS.Attempted).length,
      evidenced: recs.filter((r) => r.rank >= LEVEL_RANKS.Evidenced).length,
      transferred: recs.filter((r) => r.rank >= LEVEL_RANKS.Transferred).length,
      retained: recs.filter((r) => r.rank >= LEVEL_RANKS.Retained).length,
      isUnlocked: s === 1 || true, // Any stage can be previewed, but mastery badge strictly reflects evidence
    };
  }
  return summary;
}
