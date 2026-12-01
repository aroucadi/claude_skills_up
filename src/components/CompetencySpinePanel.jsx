import React, { useState } from 'react';
import { getCompetenciesForStage, getPersistenceLimits, getCompetencyEvidenceStrength, LEVEL_RANKS } from '../utils/competencyStore.js';

const STRENGTH_META = {
  EXECUTED: { tone: 'pass', label: 'SELF-ATTESTED • EXECUTED (Local Hook/Grader/Tool Run)' },
  'CONFIG-VALIDATED': { tone: 'warn', label: 'SELF-ATTESTED • CONFIG-VALIDATED (Local Structure Inspected)' },
  'DECISION-CHECKED': { tone: 'info', label: 'SELF-ATTESTED • DECISION-CHECKED (JSON Judgment)' },
};

const LEVEL_TONE = {
  Unseen: { tone: 'neutral', icon: '○' },
  Seen: { tone: 'neutral', icon: '◉' },
  Attempted: { tone: 'warn', icon: '◈' },
  Evidenced: { tone: 'pass', icon: '✓' },
  Transferred: { tone: 'info', icon: '◆' },
  Retained: { tone: 'accent', icon: '■' },
};

export default function CompetencySpinePanel({ stageId, competencyState, blitzMode = false }) {
  const [showLimits, setShowLimits] = useState(false);
  const [expandedInBlitz, setExpandedInBlitz] = useState(false);
  const stageComps = getCompetenciesForStage(stageId);
  const limits = getPersistenceLimits();

  const evidencedCount = stageComps.filter(
    (c) => (competencyState?.records?.[c.id]?.rank || 0) >= LEVEL_RANKS.Evidenced
  ).length;

  const isCollapsedByBlitz = blitzMode && !expandedInBlitz;
  const pct = stageComps.length > 0 ? Math.round((evidencedCount / stageComps.length) * 100) : 0;

  return (
    <div
      className="bench-panel"
      style={{
        padding: isCollapsedByBlitz ? '12px 16px' : '18px 20px',
        marginBottom: '22px',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
          marginBottom: isCollapsedByBlitz ? '0px' : '12px',
        }}
      >
        <div>
          <div className="tech-kicker" style={{ color: 'var(--accent)', fontSize: '10.5px' }}>
            OBSERVABLE COMPETENCY SPINE // STAGE 0{stageId} ({evidencedCount}/{stageComps.length} EVIDENCED • SELF-ATTESTED LOCAL RECEIPTS)
          </div>
          {!isCollapsedByBlitz && (
            <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '3px' }}>
              Scale: <strong>Seen</strong> (opened) &lt; <strong>Attempted</strong> (lab attempt) &lt;{' '}
              <strong>Evidenced</strong> (SELF-ATTESTED local verifier pass) &lt;{' '}
              <strong>Transferred</strong> (unseen WHY rubric) &lt; <strong>Retained</strong> (7-day recheck).
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          {blitzMode && (
            <button
              type="button"
              onClick={() => setExpandedInBlitz((s) => !s)}
              className="btn-secondary-instrument"
              style={{ padding: '5px 10px', fontSize: '10.5px' }}
            >
              {expandedInBlitz ? '▲ Collapse Spine (Blitz Mode)' : `▼ Expand ${stageComps.length} Competencies`}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowLimits((s) => !s)}
            className="btn-secondary-instrument"
            style={{ padding: '5px 10px', fontSize: '10.5px', color: 'var(--text-muted)' }}
          >
            {showLimits ? '▲ Hide Forgery & Persistence Limits' : 'ℹ SELF-ATTESTED Forgery Limits'}
          </button>
        </div>
      </div>

      {/* Segmented Stage Progress Track */}
      {!isCollapsedByBlitz && (
        <div
          style={{
            height: '4px',
            background: 'var(--surface-1)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '2px',
            overflow: 'hidden',
            marginBottom: '14px',
          }}
        >
          <div
            style={{
              width: `${pct}%`,
              height: '100%',
              background: pct === 100 ? 'var(--status-pass-fg)' : 'var(--accent)',
              transition: 'width 0.3s ease',
            }}
          />
        </div>
      )}

      {showLimits && (
        <div
          className="bench-card"
          style={{
            borderStyle: 'dashed',
            marginTop: '10px',
            marginBottom: '14px',
            fontSize: '12px',
            color: 'var(--text-muted)',
          }}
        >
          <div style={{ fontFamily: 'var(--font-code)', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px' }}>
            Storage: {limits.storageMechanism} // Attestation: SELF-ATTESTED (Client-Side Verification)
          </div>
          <ul style={{ marginLeft: '18px', lineHeight: 1.5 }}>
            {limits.limitations.map((lim, i) => (
              <li key={i}>{lim}</li>
            ))}
            <li>
              <strong>SELF-ATTESTED Receipt Limit:</strong> Pasted/uploaded verifier JSON receipts are checked via SHA-256
              against casual hand-edits, but because <code>verify.mjs</code> and <code>src/utils/sha256.js</code> run
              locally without a remote grading server, a user can run <code>verify.mjs --solution</code> or compute a
              hash locally. Treat browser badges as <strong>SELF-ATTESTED</strong> study records; for institutional
              certification, run <code>verify.mjs</code> in server-side CI against the learner&apos;s submitted files.
            </li>
          </ul>
        </div>
      )}

      {!isCollapsedByBlitz && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(265px, 1fr))', gap: '10px' }}>
          {stageComps.map((comp) => {
            const rec = competencyState?.records?.[comp.id] || { level: 'Unseen', rank: 0 };
            const lv = LEVEL_TONE[rec.level] || LEVEL_TONE.Unseen;
            const strengthKey = rec.evidenceStrength || getCompetencyEvidenceStrength(comp.id, stageId, rec.evidenceReceipt);
            const stMeta = STRENGTH_META[strengthKey] || STRENGTH_META['CONFIG-VALIDATED'];
            const isPassed = rec.rank >= LEVEL_RANKS.Evidenced;

            return (
              <div
                key={comp.id}
                className="bench-card"
                style={{
                  borderColor: isPassed ? 'var(--status-pass-border)' : 'var(--border-subtle)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '8px',
                    gap: '6px',
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ fontFamily: 'var(--font-code)', fontSize: '11px', fontWeight: 800, color: 'var(--text-main)' }}>
                    {comp.id} ({comp.evidence_type === 'verifier_json' ? 'Lab Verifier' : 'Transfer Rubric'})
                  </span>
                  <div style={{ display: 'flex', gap: '4px', alignItems: 'center', flexWrap: 'wrap' }}>
                    {comp.evidence_type === 'verifier_json' && (
                      <span
                        title={`Evidence Strength: ${stMeta.label}`}
                        className={`status-pill ${stMeta.tone}`}
                        style={{ fontSize: '9.5px', padding: '2px 6px' }}
                      >
                        SELF-ATTESTED • {strengthKey}
                      </span>
                    )}
                    <span className={`status-pill ${lv.tone}`} style={{ fontSize: '10px', padding: '2px 7px' }}>
                      {lv.icon} {rec.level.toUpperCase()}
                    </span>
                  </div>
                </div>

                <p style={{ fontSize: '12.5px', color: 'var(--text-main)', lineHeight: 1.45, marginBottom: '8px' }}>
                  {comp.statement}
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '8px' }}>
                  {Array.isArray(comp.northstar_task_ids) && comp.northstar_task_ids.length > 0 ? (
                    comp.northstar_task_ids.map((nsId) => (
                      <span
                        key={nsId}
                        className={`status-pill ${nsId.startsWith('NS-A') ? 'pass' : 'info'}`}
                        style={{ fontSize: '9.5px', padding: '1px 6px' }}
                      >
                        {nsId}
                      </span>
                    ))
                  ) : (
                    <span className="status-pill neutral" style={{ fontSize: '9.5px', padding: '1px 6px' }}>
                      Transfer Assessment Gate
                    </span>
                  )}
                </div>

                <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-code)' }}>
                  <strong>Rubric:</strong> {comp.rubric}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
