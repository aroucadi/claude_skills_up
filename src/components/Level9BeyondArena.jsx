import React, { useState } from 'react';
import {
  Flame,
  Briefcase,
  Award,
  Sparkles,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  ArrowRight,
  PackageCheck,
} from 'lucide-react';
import {
  WAR_ROOM_INCIDENTS,
  INTERVIEW_FLASH_DRILLS,
  BEYOND_L9_FRONTIER,
} from '../data/zeroToHeroContent.js';
import { computeSystemMaturity } from './HarnessCoreSVG.jsx';
import { playSound } from './AudioSynth.js';

export default function Level9BeyondArena({
  venture,
  competencySummary,
  onOpenStage,
  onOpenShipKit,
  onOpenFrame,
}) {
  const [tab, setTab] = useState('war-room'); // 'war-room' | 'interviews' | 'career' | 'frontier'
  const [warPicks, setWarPicks] = useState({});
  const [defenseOpen, setDefenseOpen] = useState({});
  const [drillRevealed, setDrillRevealed] = useState({});
  const maturity = computeSystemMaturity(competencySummary);

  const solvedIncidents = WAR_ROOM_INCIDENTS.reduce((acc, inc) => {
    const picked = inc.options.find((o) => o.id === warPicks[inc.id]);
    return acc + (picked?.correct ? 1 : 0);
  }, 0);

  return (
    <section className="manual-frame" aria-labelledby="l9-arena-title">
      <div className="frame-spec-bar">
        <span className="frame-spec-tag">
          LEVEL 9 &amp; BEYOND // WAR ROOM, INTERVIEW ARENA &amp; MARKET DEPLOYMENT
        </span>
        <span className="frame-spec-meta">
          {venture.toUpperCase()} • {maturity.version} ({maturity.evidencedStages}/6 LABS VERIFIED)
        </span>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '8px' }}>
          <span className="status-pill accent">LEVEL 7 → 9+ GRADUATION ARENA</span>
          <span className="status-pill warn">SIMULATED PRODUCTION WAR ROOMS</span>
        </div>
        <h2 id="l9-arena-title" className="editorial-h2" style={{ marginBottom: '6px' }}>
          From Working Lab to Job Offer, Client Retainer &amp; Defensible Product
        </h2>
        <p style={{ fontSize: '14.5px', color: 'var(--text-muted)', maxWidth: '740px', lineHeight: 1.55 }}>
          Writing a demo takes an afternoon; passing a Staff AI Engineer whiteboard round or surviving an enterprise security review requires diagnosing real failures under pressure. Stress-test your intuition across 5 simulated meltdowns and leveled hiring drills.
        </p>
      </div>

      {/* Tab Strip */}
      <div
        style={{
          display: 'flex',
          gap: '6px',
          flexWrap: 'wrap',
          padding: '5px',
          background: 'var(--surface-2)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '6px',
          marginBottom: '22px',
        }}
      >
        {[
          { id: 'war-room', label: `1. War-Room Whiteboard (${solvedIncidents}/5)`, icon: Flame },
          { id: 'interviews', label: '2. L2 → L9+ Interview Drills', icon: Award },
          { id: 'career', label: '3. Market Role Playbooks', icon: Briefcase },
          { id: 'frontier', label: '4. Beyond L9 Frontier', icon: Sparkles },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                playSound('click');
              }}
              style={{
                background: active ? 'var(--accent)' : 'transparent',
                color: active ? 'var(--accent-contrast)' : 'var(--text-muted)',
                border: `1px solid ${active ? 'var(--accent)' : 'transparent'}`,
                borderRadius: '4px',
                padding: '7px 12px',
                fontFamily: 'var(--font-code)',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Icon size={13} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Production War Room */}
      {tab === 'war-room' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {WAR_ROOM_INCIDENTS.map((inc) => {
            const pickedId = warPicks[inc.id];
            const pickedOpt = inc.options.find((o) => o.id === pickedId);
            const showScript = Boolean(defenseOpen[inc.id]);
            return (
              <div
                key={inc.id}
                className="bench-panel"
                style={{
                  padding: '20px',
                  borderColor: pickedOpt
                    ? pickedOpt.correct
                      ? 'var(--status-pass-border)'
                      : 'var(--status-fail-border)'
                    : 'var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                  <span className="tech-kicker" style={{ color: 'var(--accent)' }}>{inc.code}</span>
                  <span className="status-pill fail" style={{ fontSize: '10px' }}>{inc.severity}</span>
                </div>

                <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '17px', fontWeight: 700, marginBottom: '8px' }}>
                  {inc.title}
                </h3>
                <div className="code-dark-box" style={{ fontSize: '12px', marginBottom: '12px' }}>
                  SYMPTOM: {inc.symptom}
                </div>
                <div style={{ fontWeight: 700, fontSize: '13.5px', marginBottom: '10px' }}>{inc.question}</div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {inc.options.map((opt) => {
                    const isPicked = pickedId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setWarPicks((prev) => ({ ...prev, [inc.id]: opt.id }));
                          playSound(opt.correct ? 'seal' : 'click');
                        }}
                        style={{
                          textAlign: 'left',
                          padding: '10px 13px',
                          borderRadius: '5px',
                          border: `1px solid ${
                            isPicked
                              ? opt.correct
                                ? 'var(--status-pass-border)'
                                : 'var(--status-fail-border)'
                              : 'var(--border-subtle)'
                          }`,
                          background: isPicked
                            ? opt.correct
                              ? 'var(--status-pass-bg)'
                              : 'var(--status-fail-bg)'
                            : 'var(--surface-1)',
                          color: 'var(--text-main)',
                          fontSize: '12.5px',
                          lineHeight: 1.5,
                          cursor: 'pointer',
                        }}
                      >
                        <strong>[{opt.id.toUpperCase()}]</strong> {opt.label}
                      </button>
                    );
                  })}
                </div>

                {pickedOpt && (
                  <div
                    className={`status-callout ${pickedOpt.correct ? 'pass' : 'fail'}`}
                    style={{ marginTop: '12px', fontSize: '12.5px', lineHeight: 1.5 }}
                  >
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      {pickedOpt.correct ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                      PANEL FEEDBACK:
                    </strong>{' '}
                    {pickedOpt.critique}
                  </div>
                )}

                <div style={{ marginTop: '10px' }}>
                  <button
                    type="button"
                    className="btn-secondary-instrument"
                    style={{ padding: '5px 11px', fontSize: '11px' }}
                    onClick={() => {
                      setDefenseOpen((prev) => ({ ...prev, [inc.id]: !prev[inc.id] }));
                      playSound('click');
                    }}
                  >
                    {showScript ? <EyeOff size={12} /> : <Eye size={12} />}
                    {showScript ? 'Hide Staff Whiteboard Defense' : 'Reveal Staff Whiteboard Script'}
                  </button>
                  {showScript && (
                    <div className="bench-card" style={{ marginTop: '8px', fontSize: '12.5px', color: 'var(--text-main)', borderLeft: '3px solid var(--status-pass-border)' }}>
                      {inc.whiteboardScript}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: Interview Flash Drills */}
      {tab === 'interviews' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {INTERVIEW_FLASH_DRILLS.map((drill, idx) => {
            const open = Boolean(drillRevealed[idx]);
            return (
              <div key={idx} className="bench-panel" style={{ padding: '18px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                  <span className="status-pill accent" style={{ fontSize: '10px' }}>{drill.level}</span>
                  <button
                    type="button"
                    className="btn-secondary-instrument"
                    style={{ padding: '5px 11px', fontSize: '11px' }}
                    onClick={() => {
                      setDrillRevealed((prev) => ({ ...prev, [idx]: !prev[idx] }));
                      playSound('click');
                    }}
                  >
                    {open ? 'Hide Contrast' : 'Compare Weak vs. Hired Answer'}
                  </button>
                </div>
                <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '16px', fontWeight: 700, color: 'var(--text-main)' }}>
                  &ldquo;{drill.question}&rdquo;
                </h3>
                {open && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px', marginTop: '12px' }}>
                    <div className="status-callout fail" style={{ fontSize: '12.5px', lineHeight: 1.5 }}>
                      <strong style={{ display: 'block', marginBottom: '4px' }}>✗ WEAK ANSWER (GETS REJECTED):</strong>
                      {drill.weakAnswer}
                    </div>
                    <div className="status-callout pass" style={{ fontSize: '12.5px', lineHeight: 1.5 }}>
                      <strong style={{ display: 'block', marginBottom: '4px' }}>✓ ARCHITECT ANSWER (GETS HIRED):</strong>
                      {drill.heroAnswer}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: Market Readiness Playbooks */}
      {tab === 'career' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '16px' }}>
          <div className="bench-panel" style={{ padding: '18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '12px' }}>
            <div>
              <span className="status-pill info" style={{ marginBottom: '8px' }}>TRACK A // JOB MARKET</span>
              <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '17px', fontWeight: 700, marginBottom: '6px' }}>
                Staff / Senior AI Systems Engineer
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '10px' }}>
                Hiring managers filter out prompt-wrapper resumes immediately. Ship a GitHub repo containing real Stage 01 XML contracts, Stage 04 read-only subagent specs, Stage 05 `PreToolUse` `exit 2` hooks, and holdout graders—plus explain why you didn&apos;t use a 5-agent swarm.
              </p>
              <div className="code-dark-box" style={{ fontSize: '11px' }}>
                Portfolio Proof: {maturity.evidencedStages}/6 Stages Verified • {solvedIncidents}/5 War Rooms Cleared
              </div>
            </div>
            {onOpenShipKit && (
              <button type="button" className="btn-primary-instrument" onClick={onOpenShipKit}>
                <PackageCheck size={14} /> Export Portfolio Repo Kit
              </button>
            )}
          </div>

          <div className="bench-panel" style={{ padding: '18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '12px' }}>
            <div>
              <span className="status-pill pass" style={{ marginBottom: '8px' }}>TRACK B // ADVISORY &amp; GOV</span>
              <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '17px', fontWeight: 700, marginBottom: '6px' }}>
                Enterprise AI Transformation Architect
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '10px' }}>
                Enterprises freeze on Shadow AI risk and failed PoCs. Bring Module E&apos;s 5-layer audit rubric, human-in-the-loop reversibility lanes, NIST/EU AI Act control mappings, and disciplined veto gates to kill bad automations before they burn budget.
              </p>
            </div>
            <button type="button" className="btn-secondary-instrument" onClick={() => onOpenFrame('module-e')}>
              Open Module E // Governance Studio <ArrowRight size={13} />
            </button>
          </div>

          <div className="bench-panel" style={{ padding: '18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '12px' }}>
            <div>
              <span className="status-pill accent" style={{ marginBottom: '8px' }}>TRACK C // FOUNDER</span>
              <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '17px', fontWeight: 700, marginBottom: '6px' }}>
                Agentic Micro-SaaS Founder
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '10px' }}>
                Don&apos;t sell a commoditized chat wrapper at $20/mo unlimited. Run Mom Test validation first, model multi-agent token COGS (`&gt;60%` target margin), and lock in a defensible moat around a proprietary domain verifier (`prepare.py`).
              </p>
            </div>
            <button type="button" className="btn-secondary-instrument" onClick={() => onOpenFrame('module-b')}>
              Open Module B // Micro-SaaS Studio <ArrowRight size={13} />
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: Beyond Level 9 Frontier */}
      {tab === 'frontier' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {BEYOND_L9_FRONTIER.map((fr) => (
            <div key={fr.code} className="bench-panel" style={{ padding: '18px 20px', borderColor: 'var(--accent-border)' }}>
              <span className="tech-kicker" style={{ color: 'var(--accent)', display: 'block', marginBottom: '4px' }}>
                {fr.code}
              </span>
              <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '17px', fontWeight: 700, marginBottom: '6px' }}>
                {fr.title}
              </h3>
              <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', lineHeight: 1.55 }}>{fr.summary}</p>
            </div>
          ))}
          <div className="status-callout info" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <span style={{ fontSize: '13px' }}>
              Want to verify all 6 layers on live code first before locking your Ledger recall proofs?
            </span>
            <button type="button" className="btn-secondary-instrument" onClick={() => onOpenStage(5)}>
              Inspect Stage 05 Security Sandbox <ArrowRight size={13} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
