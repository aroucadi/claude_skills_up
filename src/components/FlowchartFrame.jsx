import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, AlertTriangle, Package, ArrowRight, CheckCircle2 } from 'lucide-react';
import { curriculumData } from '../data/content.js';
import { computeSystemMaturity } from './HarnessCoreSVG.jsx';
import LoopsGraphsStudio from './LoopsGraphsStudio.jsx';
import { playSound } from './AudioSynth.js';

function stampVenture(text, venture) {
  if (!text) return '';
  return text.replace(/\{\{VENTURE\}\}|\bSENTINEL\b|\bSentinel\b/g, venture);
}

export default function FlowchartFrame({ venture = 'Sentinel RFP Bid Auditor', onOpenStage, competencySummary }) {
  const [filter, setFilter] = useState('all');
  const maturity = computeSystemMaturity(competencySummary);

  return (
    <section className="manual-frame" aria-labelledby="flowchart-title">
      <div className="frame-spec-bar">
        <span className="frame-spec-tag">
          SPEC SHEET 02 // THE 6-CHAPTER SYSTEM EVOLUTION CHRONICLE
        </span>
        <span className="frame-spec-meta">
          {venture.toUpperCase()} • {maturity.version} ({maturity.evidencedStages}/6 VERIFIED)
        </span>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        <div>
          <h2 id="flowchart-title" className="editorial-h2" style={{ marginBottom: '6px' }}>
            {venture}: From Day-1 Incident to v1.0
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '14.5px', maxWidth: '660px' }}>
            Follow one unbroken engineering arc: each chapter locks a concrete defense ring after exposing the exact
            failure that crippled the previous layer. Jump in order, or open Stage 05&apos;s critical hook &amp; eval lab.
          </p>
        </div>

        {/* Lens Filter Switcher */}
        <div className="tactile-rocker" role="group" aria-label="Curriculum View Lens">
          {[
            { id: 'all', label: 'Core Engineering (Default)' },
            { id: 'consult', label: 'Mod E // Governance Lens' },
            { id: 'saas', label: 'Mod B // Micro-SaaS Lens' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => {
                setFilter(btn.id);
                playSound('click');
              }}
              className={`tactile-rocker-btn ${filter === btn.id ? 'active' : ''}`}
            >
              {filter === btn.id && (
                <span className="tactile-led-pip" style={{ color: 'var(--accent)' }} />
              )}
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Chronicle Spine Strip */}
      <div
        className="bench-panel"
        style={{
          padding: '12px 16px',
          marginBottom: '22px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className={`soul-dot ${maturity.evidencedStages > 0 ? 'is-alive' : ''}`} />
          <span className="tech-kicker" style={{ color: 'var(--text-main)', fontSize: '11px' }}>
            BUILD CHAIN // {maturity.version} {maturity.label}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => onOpenStage(0)}
            className="status-pill info"
            style={{ cursor: 'pointer', fontSize: '10.5px', fontWeight: 700 }}
          >
            LVL 0 • BOOTCAMP
          </button>
          <ArrowRight size={11} style={{ color: 'var(--text-light)' }} />
          {curriculumData.stages.map((st, i) => {
            const sc = competencySummary?.[st.id];
            const verified = sc && (sc.evidenced > 0 || sc.transferred > 0 || sc.retained > 0);
            const attempted = !verified && sc && sc.attempted > 0;
            return (
              <React.Fragment key={st.id}>
                <button
                  type="button"
                  onClick={() => onOpenStage(st.id)}
                  style={{
                    background: verified
                      ? 'var(--status-pass-bg)'
                      : attempted
                      ? 'var(--status-warn-bg)'
                      : 'var(--surface-1)',
                    border: `1px solid ${
                      verified
                        ? 'var(--status-pass-border)'
                        : attempted
                        ? 'var(--status-warn-border)'
                        : st.id === 5
                        ? 'var(--accent-border)'
                        : 'var(--border-subtle)'
                    }`,
                    color: verified
                      ? 'var(--status-pass-fg)'
                      : attempted
                      ? 'var(--status-warn-fg)'
                      : 'var(--text-main)',
                    borderRadius: '4px',
                    padding: '4px 9px',
                    fontFamily: 'var(--font-code)',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  {verified && <CheckCircle2 size={11} />}
                  CH0{st.id} • {st.shortTitle}
                </button>
                {i < curriculumData.stages.length - 1 && (
                  <ArrowRight size={11} style={{ color: 'var(--text-light)' }} />
                )}
              </React.Fragment>
            );
          })}
          <ArrowRight size={11} style={{ color: 'var(--text-light)' }} />
          <button
            type="button"
            onClick={() => onOpenStage(7)}
            className="status-pill accent"
            style={{ cursor: 'pointer', fontSize: '10.5px', fontWeight: 700 }}
          >
            LVL 9+ • WAR ROOM
          </button>
        </div>
      </div>

      {/* Stage Architecture Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 350px), 1fr))',
          gap: '20px',
        }}
      >
        {curriculumData.stages.map((s, idx) => {
          const stageComp = competencySummary ? competencySummary[s.id] : null;
          const isVerified = stageComp && (stageComp.evidenced > 0 || stageComp.transferred > 0 || stageComp.retained > 0);
          const isFlagship = s.id === 5;
          const nextStage = curriculumData.stages[idx + 1];
          return (
            <motion.article
              key={s.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: 0.04 * idx }}
              whileHover={{ y: -3 }}
              onClick={() => onOpenStage(s.id)}
              style={{
                background: 'var(--surface-2)',
                border: `1px solid ${
                  isVerified ? 'var(--status-pass-border)' : isFlagship ? 'var(--accent)' : 'var(--border-subtle)'
                }`,
                borderRadius: '6px',
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                minHeight: '410px',
                position: 'relative',
                cursor: 'pointer',
                boxShadow: isFlagship ? '0 0 0 1px var(--accent-soft)' : 'none',
              }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '10px',
                    gap: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span className={`status-pill ${isFlagship ? 'accent' : 'neutral'}`}>
                      {s.storyArc?.chapterCode || s.code}
                    </span>
                    {isFlagship && (
                      <span className="status-pill warn">FLAGSHIP LAB</span>
                    )}
                    {stageComp && (
                      <span className={`status-pill ${isVerified ? 'pass' : 'neutral'}`}>
                        {stageComp.evidenced}/{stageComp.total} EVIDENCED
                      </span>
                    )}
                  </div>

                  <span
                    style={{
                      fontFamily: 'var(--font-code)',
                      fontSize: '20px',
                      fontWeight: 800,
                      color: isVerified ? 'var(--status-pass-fg)' : isFlagship ? 'var(--accent)' : 'var(--text-light)',
                      opacity: isVerified ? 0.85 : 0.45,
                      lineHeight: 1,
                    }}
                  >
                    0{s.id}
                  </span>
                </div>

                {s.storyArc?.versionTransition && (
                  <div
                    style={{
                      fontFamily: 'var(--font-code)',
                      fontSize: '10.5px',
                      fontWeight: 700,
                      color: 'var(--status-info-fg)',
                      marginBottom: '6px',
                    }}
                  >
                    {s.storyArc.versionTransition}
                  </div>
                )}

                <h3
                  style={{
                    fontFamily: 'var(--font-ui)',
                    fontSize: '18px',
                    fontWeight: 700,
                    color: 'var(--text-main)',
                    marginBottom: '4px',
                    lineHeight: 1.25,
                  }}
                >
                  {s.shortTitle}
                </h3>
                <div
                  style={{
                    fontFamily: 'var(--font-code)',
                    fontSize: '11px',
                    color: 'var(--accent)',
                    marginBottom: '12px',
                  }}
                >
                  {s.layerRole}
                </div>

                {/* Narrative Hook */}
                {s.storyArc?.narrativeLead && filter === 'all' && (
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '12px' }}>
                    {stampVenture(s.storyArc.narrativeLead, venture)}
                  </p>
                )}

                {/* Diagnostic Failure Break-Point Block */}
                <div
                  className="status-callout fail"
                  style={{
                    padding: '11px 13px',
                    marginBottom: '12px',
                  }}
                >
                  <div
                    className="tech-kicker"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      marginBottom: '4px',
                      fontSize: '10px',
                    }}
                  >
                    <AlertTriangle size={12} /> PRODUCTIVE FAILURE BREAK POINT
                  </div>
                  <div style={{ fontSize: '12.5px', fontWeight: 500, color: 'var(--text-main)', lineHeight: 1.45 }}>
                    &ldquo;{s.sentinelState.failureHook}&rdquo;
                  </div>
                </div>

                {filter === 'all' && (
                  <div
                    className="bench-card"
                    style={{
                      padding: '10px 12px',
                      marginBottom: '14px',
                      fontSize: '12.5px',
                      color: 'var(--text-muted)',
                      lineHeight: 1.45,
                    }}
                  >
                    <span className="tech-kicker" style={{ color: 'var(--status-pass-fg)', fontSize: '9.5px', display: 'block', marginBottom: '3px' }}>
                      CHAPTER UPGRADE TO {venture.toUpperCase()}:
                    </span>
                    {stampVenture(s.sentinelState.unlocks, venture)}
                  </div>
                )}

                {filter === 'consult' && (
                  <div className="status-callout pass" style={{ padding: '10px 12px', fontSize: '12.5px', marginBottom: '16px' }}>
                    <strong>[ANALOGY // MODULE E]:</strong> {s.strategyLenses.aiTransformation.opModelTitle}
                  </div>
                )}

                {filter === 'saas' && (
                  <div className="status-callout info" style={{ padding: '10px 12px', fontSize: '12.5px', marginBottom: '16px' }}>
                    <strong>[ANALOGY // MODULE B]:</strong> {s.strategyLenses.microSaas.wedgeTitle}
                  </div>
                )}
              </div>

              <div>
                {nextStage && (
                  <div
                    style={{
                      fontFamily: 'var(--font-code)',
                      fontSize: '10.5px',
                      color: 'var(--text-light)',
                      marginBottom: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    <ArrowRight size={11} style={{ color: 'var(--accent)' }} />
                    <span>Next Trigger → Stage 0{nextStage.id}: {nextStage.shortTitle}</span>
                  </div>
                )}

                <div
                  style={{
                    borderTop: '1px solid var(--border-subtle)',
                    paddingTop: '12px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <span
                    style={{
                      fontFamily: 'var(--font-code)',
                      fontSize: '11px',
                      color: 'var(--text-muted)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <Package size={13} /> {s.sandboxArtifact.filename}
                  </span>

                  <button
                    type="button"
                    className={isFlagship ? 'btn-primary-instrument' : 'btn-secondary-instrument'}
                    style={{ padding: '6px 12px', fontSize: '11px', flexShrink: 0 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenStage(s.id);
                    }}
                  >
                    Enter Ch 0{s.id} <ArrowUpRight size={13} />
                  </button>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* Loops & Graphs Studio: Cut Empty Arrows, Bound Stop Conditions & Reversibility Lanes */}
      <div style={{ marginTop: '28px' }}>
        <LoopsGraphsStudio onOpenStage={onOpenStage} />
      </div>
    </section>
  );
}
