import React, { useState } from 'react';
import {
  Cpu,
  Code2,
  Scale,
  BookOpen,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Play,
  SkipForward,
  RotateCcw,
} from 'lucide-react';
import {
  LLM_GAME_TURNS,
  FIFTEEN_LINE_AGENT_ANATOMY,
  COMPLEXITY_TRIAGE_SCENARIOS,
  ROSETTA_GLOSSARY,
} from '../data/zeroToHeroContent.js';
import { playSound } from './AudioSynth.js';
import { trackEvent } from '../utils/telemetry.js';

const SIM_EXEC_TRACE = [
  {
    turn: 'TURN 0 // USER PROMPT ARRIVES',
    activeStep: 1,
    actor: 'USER → HOST CODE',
    bufferCount: 1,
    payload: 'messages = [{ role: "user", content: "Check order #882. Refund $49 if under 30 days." }]',
    insight: 'Host code packs the goal into `messages[]`. Zero AI calls executed yet.',
  },
  {
    turn: 'TURN 1 // STATELESS BRAIN PREDICTS TOOL JSON',
    activeStep: 3,
    actor: 'HOST CODE ↔ LLM API',
    bufferCount: 2,
    payload: 'LLM Reply JSON: { toolCalls: [{ name: "get_order", args: { id: "882" } }] }',
    insight: 'Notice the LLM CANNOT read Postgres itself! It just prints structured text requesting `get_order("882")`.',
  },
  {
    turn: 'TURN 1B // YOUR HOST HARNESS INTERCEPTS & RUNS TOOL',
    activeStep: 5,
    actor: 'HOST GUARD + ACI TOOL',
    bufferCount: 3,
    payload: 'PreToolUse Check: OK -> DB Query -> Output compacted (<200B): { id: "882", ageDays: 41, status: "paid" }',
    insight: 'Your deterministic code enforces permissions (Hooks) and strips giant stacktraces BEFORE the model sees them.',
  },
  {
    turn: 'TURN 2 // FEEDBACK APPENDED → FINAL DECISION',
    activeStep: 7,
    actor: 'LOOP ITERATION 2 → STOP',
    bufferCount: 4,
    payload: 'LLM sees ageDays: 41 > 30 -> No tool call requested -> Reply: "Order #882 is 41 days old (past 30-day window). Refund declined."',
    insight: 'No `toolCalls` returned = Step 4 breaks cleanly out of the loop! Total turns = 2, bounded & auditable.',
  },
];

export default function DayZeroBootcamp({ venture, onEnterStage1, onEnterArena }) {
  const [tab, setTab] = useState('llm-game');

  React.useEffect(() => {
    trackEvent('onboarding_step_completed', {
      step_name: 'day_zero_bootcamp_tab',
      tab_id: tab,
    });
  }, [tab]);
  const [gamePicks, setGamePicks] = useState({});
  const [execFrameIdx, setExecFrameIdx] = useState(0);
  const [jargonMode, setJargonMode] = useState('both'); // 'plain' | 'jargon' | 'both'
  const [triagePicks, setTriagePicks] = useState({});
  const [glossaryFilter, setGlossaryFilter] = useState('');

  const activeTrace = SIM_EXEC_TRACE[execFrameIdx] || SIM_EXEC_TRACE[0];
  const gameScore = LLM_GAME_TURNS.reduce((acc, t) => {
    const picked = t.choices.find((c) => c.id === gamePicks[t.id]);
    return acc + (picked?.correct ? 1 : 0);
  }, 0);
  const triageScore = COMPLEXITY_TRIAGE_SCENARIOS.reduce((acc, sc) => {
    return acc + (triagePicks[sc.id] === sc.bestRung ? 1 : 0);
  }, 0);

  const filteredGlossary = ROSETTA_GLOSSARY.filter(
    (item) =>
      !glossaryFilter.trim() ||
      item.term.toLowerCase().includes(glossaryFilter.toLowerCase()) ||
      item.plainEnglish.toLowerCase().includes(glossaryFilter.toLowerCase())
  );

  return (
    <section className="manual-frame" aria-labelledby="bootcamp-title">
      <div className="frame-spec-bar">
        <span className="frame-spec-tag">
          STAGE 00 // DAY-ZERO BOOTCAMP (LEVELS 0 → 2 ON-RAMP)
        </span>
        <span className="frame-spec-meta">
          NO PRIOR AI BACKGROUND NEEDED • PREPARING FOR {venture.toUpperCase()}
        </span>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '8px' }}>
          <span className="status-pill accent">ZERO-TO-HERO FOUNDATION</span>
          <span className="status-pill info">INTERACTIVE MENTAL MODEL LABS</span>
        </div>
        <h2 id="bootcamp-title" className="editorial-h2" style={{ marginBottom: '6px' }}>
          Before Touching Harnesses: How an LLM Actually Becomes an Agent
        </h2>
        <p style={{ fontSize: '14.5px', color: 'var(--text-muted)', maxWidth: '720px', lineHeight: 1.55 }}>
          Most tutorials hide behind frameworks and hype. Complete these 4 interactive zero-prerequisite drills first—and
          everything in Chapters 01–06 (XML contracts, context budgets, ratchets, DAGs, and exit-2 hooks) will snap into focus intuitively.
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
          { id: 'llm-game', label: `1. "You Be the LLM" (${gameScore}/3)`, icon: Cpu },
          { id: 'anatomy', label: '2. 15-Line Agent Debugger', icon: Code2 },
          { id: 'triage', label: `3. When NOT to Build (${triageScore}/4)`, icon: Scale },
          { id: 'rosetta', label: '4. Rosetta Stone Glossary', icon: BookOpen },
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

      {/* TAB 1: Playable "You Be the LLM" Game */}
      {tab === 'llm-game' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {LLM_GAME_TURNS.map((turn) => {
            const pickedId = gamePicks[turn.id];
            const pickedChoice = turn.choices.find((c) => c.id === pickedId);
            return (
              <div key={turn.id} className="bench-panel" style={{ padding: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '6px' }}>
                  <span className="tech-kicker" style={{ color: 'var(--accent)' }}>{turn.title}</span>
                  <span className="status-pill neutral" style={{ fontSize: '10px' }}>FIRST-PRINCIPLES PHYSICS</span>
                </div>
                <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '17px', fontWeight: 700, marginBottom: '8px' }}>
                  {turn.subtitle}
                </h3>

                <div className="bench-card" style={{ marginBottom: '12px', borderLeft: '3px solid var(--accent)' }}>
                  <div className="tech-kicker" style={{ fontSize: '9.5px', color: 'var(--text-light)', marginBottom: '3px' }}>
                    HUMAN ANALOGY
                  </div>
                  <div style={{ fontSize: '13.5px', color: 'var(--text-main)' }}>{turn.humanAnalogy}</div>
                </div>

                <div className="code-dark-box" style={{ marginBottom: '12px', fontSize: '12px' }}>
                  {turn.promptOnDesk}
                </div>

                <div style={{ fontWeight: 700, fontSize: '13.5px', marginBottom: '10px', color: 'var(--text-main)' }}>
                  {turn.question}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {turn.choices.map((ch) => {
                    const isPicked = pickedId === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          setGamePicks((prev) => ({ ...prev, [turn.id]: ch.id }));
                          playSound(ch.correct ? 'seal' : 'click');
                        }}
                        style={{
                          textAlign: 'left',
                          padding: '11px 14px',
                          borderRadius: '5px',
                          border: `1px solid ${
                            isPicked
                              ? ch.correct
                                ? 'var(--status-pass-border)'
                                : 'var(--status-fail-border)'
                              : 'var(--border-subtle)'
                          }`,
                          background: isPicked
                            ? ch.correct
                              ? 'var(--status-pass-bg)'
                              : 'var(--status-fail-bg)'
                            : 'var(--surface-1)',
                          color: 'var(--text-main)',
                          fontSize: '13px',
                          cursor: 'pointer',
                        }}
                      >
                        <strong>({ch.id.toUpperCase()})</strong> {ch.label}
                      </button>
                    );
                  })}
                </div>

                {pickedChoice && (
                  <div
                    className={`status-callout ${pickedChoice.correct ? 'pass' : 'fail'}`}
                    style={{ marginTop: '12px', fontSize: '13px', lineHeight: 1.5 }}
                  >
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      {pickedChoice.correct ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                      {pickedChoice.correct ? 'PHYSICS UNLOCKED:' : 'CAUGHT BY THE TRAP:'}
                    </strong>{' '}
                    {pickedChoice.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: 15-Line Agent Loop Stepper */}
      {tab === 'anatomy' && (
        <div className="bench-panel" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
            <div>
              <span className="tech-kicker" style={{ color: 'var(--accent)', display: 'block', marginBottom: '4px' }}>
                WAIT... AN &ldquo;AI AGENT&rdquo; IS LITERALLY JUST THIS LOOP?
              </span>
              <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '17px', fontWeight: 700 }}>
                Interactive Step-Through: Inside One Real Agent Execution Cycle
              </h3>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {[
                { id: 'plain', label: 'Plain English' },
                { id: 'both', label: 'Both Voices' },
                { id: 'jargon', label: 'Interview Terms' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setJargonMode(m.id);
                    playSound('click');
                  }}
                  className={jargonMode === m.id ? 'status-pill accent' : 'status-pill neutral'}
                  style={{ cursor: 'pointer', fontSize: '10.5px' }}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bench-card" style={{ marginBottom: '16px', borderColor: 'var(--accent-border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
              <div>
                <span className="status-pill info" style={{ marginRight: '8px' }}>{activeTrace.turn}</span>
                <span style={{ fontFamily: 'var(--font-code)', fontSize: '11px', color: 'var(--text-light)' }}>
                  ACTOR: {activeTrace.actor} • MESSAGES IN RAM: {activeTrace.bufferCount}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  className="btn-primary-instrument"
                  style={{ padding: '5px 12px', fontSize: '11px' }}
                  onClick={() => {
                    setExecFrameIdx((prev) => (prev + 1) % SIM_EXEC_TRACE.length);
                    playSound('click');
                  }}
                >
                  <SkipForward size={12} /> {execFrameIdx === SIM_EXEC_TRACE.length - 1 ? 'Restart Trace' : 'Next Execution Beat'}
                </button>
                <button
                  type="button"
                  className="btn-secondary-instrument"
                  style={{ padding: '5px 9px', fontSize: '11px' }}
                  onClick={() => {
                    setExecFrameIdx(0);
                    playSound('click');
                  }}
                >
                  <RotateCcw size={12} />
                </button>
              </div>
            </div>

            <div className="code-dark-box" style={{ fontSize: '11.5px', marginBottom: '8px' }}>
              {activeTrace.payload}
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-main)' }}>
              <strong>What just happened:</strong> {activeTrace.insight}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {FIFTEEN_LINE_AGENT_ANATOMY.map((line) => {
              const isHighlighted = line.step === activeTrace.activeStep;
              return (
                <div
                  key={line.step}
                  className="bench-card"
                  style={{
                    borderColor: isHighlighted ? 'var(--accent)' : 'var(--border-subtle)',
                    background: isHighlighted ? 'color-mix(in srgb, var(--accent-soft) 35%, var(--surface-1))' : 'var(--surface-1)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginBottom: '6px' }}>
                    <span style={{ fontFamily: 'var(--font-ui)', fontSize: '14px', fontWeight: 700, color: 'var(--text-main)' }}>
                      {line.plainTitle}
                    </span>
                    {(jargonMode === 'jargon' || jargonMode === 'both') && (
                      <span className="status-pill neutral" style={{ fontSize: '10px' }}>{line.jargonTag}</span>
                    )}
                  </div>
                  <div className="code-dark-box" style={{ fontSize: '11.5px', padding: '7px 10px', marginBottom: '6px' }}>
                    {line.code}
                  </div>
                  {(jargonMode === 'plain' || jargonMode === 'both') && (
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.5 }}>{line.plainEnglish}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: AI Decision Ladder */}
      {tab === 'triage' && (
        <div className="bench-panel" style={{ padding: '20px' }}>
          <div style={{ marginBottom: '14px' }}>
            <span className="tech-kicker" style={{ color: 'var(--accent)', display: 'block', marginBottom: '4px' }}>
              HIRING TEST #1 // THE 4-RUNG COMPLEXITY LADDER
            </span>
            <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '17px', fontWeight: 700, marginBottom: '4px' }}>
              Should This Even Be an Agent? Pick the Simplest Rung That Solves the Problem
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              Beginners try to use an Autonomous Agent for everything. Top AI engineers start at Rung 0 (Plain Code) and climb ONLY when needed.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {COMPLEXITY_TRIAGE_SCENARIOS.map((sc, idx) => {
              const picked = triagePicks[sc.id];
              const outcome = picked ? sc.rungs[picked] : null;
              const isCorrect = picked === sc.bestRung;
              return (
                <div key={sc.id} className="bench-card" style={{ padding: '14px' }}>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '10px' }}>
                    Scenario {idx + 1}: {sc.scenario}
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: outcome ? '10px' : '0' }}>
                    {[
                      { id: 'code', label: 'Rung 0: Plain Code (0 LLMs)' },
                      { id: 'prompt', label: 'Rung 1: Single Prompt + Schema' },
                      { id: 'rag', label: 'Rung 2: RAG Search + Citations' },
                      { id: 'agent', label: 'Rung 3: Bounded Agent Loop' },
                    ].map((opt) => {
                      const active = picked === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setTriagePicks((prev) => ({ ...prev, [sc.id]: opt.id }));
                            playSound(opt.id === sc.bestRung ? 'seal' : 'click');
                          }}
                          style={{
                            padding: '6px 11px',
                            borderRadius: '4px',
                            border: `1px solid ${
                              active
                                ? isCorrect
                                  ? 'var(--status-pass-border)'
                                  : 'var(--status-fail-border)'
                                : 'var(--border-subtle)'
                            }`,
                            background: active
                              ? isCorrect
                                ? 'var(--status-pass-bg)'
                                : 'var(--status-fail-bg)'
                              : 'var(--surface-2)',
                            color: 'var(--text-main)',
                            fontFamily: 'var(--font-code)',
                            fontSize: '11px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {outcome && (
                    <div className={`status-callout ${isCorrect ? 'pass' : 'fail'}`} style={{ fontSize: '12.5px', padding: '10px 12px' }}>
                      <strong>[{outcome.verdict}]</strong> {outcome.reason}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: Rosetta Stone Glossary */}
      {tab === 'rosetta' && (
        <div className="bench-panel" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
            <div>
              <span className="tech-kicker" style={{ color: 'var(--accent)', display: 'block', marginBottom: '4px' }}>
                NO-JARGON ROSETTA STONE // HUMAN ANALOGY → INTERVIEW SOUND-BITE
              </span>
              <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '17px', fontWeight: 700 }}>
                Every AI Term Translated Into Plain English &amp; Executive Vocabulary
              </h3>
            </div>
            <input
              type="text"
              aria-label="Filter glossary terms"
              className="field-input"
              placeholder="Search term (e.g. exit 2, ratchet, context)..."
              style={{ maxWidth: '280px', fontSize: '12px', padding: '6px 10px' }}
              value={glossaryFilter}
              onChange={(e) => setGlossaryFilter(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))', gap: '12px' }}>
            {filteredGlossary.map((item) => (
              <div key={item.term} className="bench-card" style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                  <strong style={{ fontFamily: 'var(--font-ui)', fontSize: '14.5px', color: 'var(--text-main)' }}>
                    {item.term}
                  </strong>
                  <span className="status-pill accent" style={{ fontSize: '9.5px', flexShrink: 0 }}>{item.level}</span>
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--text-main)' }}>
                  <strong style={{ color: 'var(--accent)' }}>Analogy:</strong> {item.analogy}
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                  <strong>Plain English:</strong> {item.plainEnglish}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--status-fail-fg)' }}>
                  <strong>Without It:</strong> {item.withoutIt}
                </div>
                <div className="code-dark-box" style={{ fontSize: '11px', padding: '7px 9px', marginTop: 'auto' }}>
                  Interview Soundbite: {item.interviewLine}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Graduation Launchpad to Chapter 01 */}
      <div
        className="status-callout pass"
        style={{
          marginTop: '22px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          padding: '16px 18px',
        }}
      >
        <div>
          <div className="tech-kicker" style={{ fontSize: '10.5px', marginBottom: '3px' }}>
            LEVEL 0–2 BOOTCAMP COMPLETE → TIME TO FORGE REAL SYSTEMS
          </div>
          <div style={{ fontSize: '13.5px', color: 'var(--text-main)' }}>
            Now build <strong>{venture}</strong> live from scratch through Chapters 01–06, or jump ahead to see what Staff/L9+ production interviews look like.
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" className="btn-primary-instrument" onClick={onEnterStage1}>
            <Play size={14} /> Start Chapter 01 IDE Lab <ArrowRight size={14} />
          </button>
          <button type="button" className="btn-secondary-instrument" onClick={onEnterArena}>
            Preview Level 9+ War Room
          </button>
        </div>
      </div>
    </section>
  );
}
