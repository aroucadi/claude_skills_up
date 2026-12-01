import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Lock,
  Check,
  Shuffle,
  Copy,
  Download,
  Play,
  Zap,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  GitCommit,
} from 'lucide-react';
import { curriculumData } from '../data/content.js';
import { STAGE_MASTERY_PACKS } from '../data/zeroToHeroContent.js';
import { trackTelemetryEvent } from '../utils/telemetry.js';
import transferScenariosData from '../../content/transfer-scenarios.json';
import claimLedgerData from '../../content/claim-ledger.json';
import { recordTransferSubmission, LEVEL_RANKS } from '../utils/competencyStore.js';
import {
  Stage1Simulator,
  Stage2Simulator,
  Stage3Simulator,
  Stage4Simulator,
  Stage5Simulator,
  Stage6Simulator,
} from './Simulators.jsx';
import { playSound } from './AudioSynth.js';
import { computeSystemMaturity } from './HarnessCoreSVG.jsx';
import CompetencySpinePanel from './CompetencySpinePanel.jsx';
import TerminalLabRunner from './TerminalLabRunner.jsx';
import DayZeroBootcamp from './DayZeroBootcamp.jsx';
import Level9BeyondArena from './Level9BeyondArena.jsx';

function stampVenture(text, venture) {
  if (!text) return '';
  return text.replace(/\{\{VENTURE\}\}|\bSENTINEL\b|\bSentinel\b/g, venture);
}

export default function WorkbenchFrame({
  activeStageId,
  onSelectStage,
  onSelectFrame,
  onOpenShipKit,
  venture,
  blitzMode,
  competencyState,
  competencySummary,
  onUpdateCompetencyState,
  onSimulatorInteract,
}) {
  const [subnav, setSubnav] = useState('c1');
  const [attemptRevealed, setAttemptRevealed] = useState({});
  const [selectedOption, setSelectedOption] = useState(null);
  const [copied, setCopied] = useState(false);
  const [scenarioIdxByStage, setScenarioIdxByStage] = useState({});
  const [transferTextByScenario, setTransferTextByScenario] = useState({});
  const [rubricCheckedByScenario, setRubricCheckedByScenario] = useState({});
  const [transferFeedback, setTransferFeedback] = useState(null);
  const [showAllBlitzConcepts, setShowAllBlitzConcepts] = useState(false);
  const [sabotagePicks, setSabotagePicks] = useState({});
  const [voiceDepthByStage, setVoiceDepthByStage] = useState({});
  const [feynmanOpenByStage, setFeynmanOpenByStage] = useState({});
  const [focusBeat, setFocusBeat] = useState('fail'); // 'fail' | 'sabotage' | 'ide' | 'all'
  const [showBriefingDetails, setShowBriefingDetails] = useState(false);
  const [showCompetencyDrawer, setShowCompetencyDrawer] = useState(false);
  const [frictionSent, setFrictionSent] = useState(false);

  const isBootcamp = Number(activeStageId) === 0;
  const isArena = Number(activeStageId) === 7;
  const currentStage = curriculumData.stages.find((s) => s.id === activeStageId) || curriculumData.stages[4];
  const masteryPack = STAGE_MASTERY_PACKS[Number(activeStageId)] || null;
  const activeVoiceDepth = voiceDepthByStage[activeStageId] || 'zero';
  const prevStage = curriculumData.stages.find((s) => s.id === activeStageId - 1) || null;
  const nextStage = curriculumData.stages.find((s) => s.id === activeStageId + 1) || null;
  const maturity = computeSystemMaturity(competencySummary);

  const advanceToStage = (targetId, resetToStep1 = false) => {
    onSelectStage(targetId);
    setSelectedOption(null);
    setTransferFeedback(null);
    if (resetToStep1) setSubnav('c1');
    playSound(resetToStep1 ? 'seal' : 'click');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const stageHasAttempt = Object.values(competencyState?.records || {}).some(
    (r) => r.stage === Number(activeStageId) && r.rank >= LEVEL_RANKS.Attempted
  );
  const stageScenarios = transferScenariosData.scenariosByStage[String(activeStageId)] || [];
  const activeScenarioIdx = scenarioIdxByStage[activeStageId] ?? 0;
  const activeTransferScenario = stageScenarios[activeScenarioIdx] || stageScenarios[0];
  const currentTransferText = activeTransferScenario ? transferTextByScenario[activeTransferScenario.id] || '' : '';
  const currentRubricChecked = activeTransferScenario ? rubricCheckedByScenario[activeTransferScenario.id] || [] : [];

  const handleSelectScenarioVariant = (idx) => {
    playSound('click');
    setScenarioIdxByStage((prev) => ({ ...prev, [activeStageId]: idx }));
    setTransferFeedback(null);
  };

  const handleToggleRubricCriterion = (critIdx) => {
    if (!activeTransferScenario) return;
    playSound('click');
    const scenId = activeTransferScenario.id;
    const existing = rubricCheckedByScenario[scenId] || [];
    const next = existing.includes(critIdx) ? existing.filter((i) => i !== critIdx) : [...existing, critIdx];
    setRubricCheckedByScenario((prev) => ({ ...prev, [scenId]: next }));
  };

  const handleSubmitTransferAssessment = () => {
    if (!activeTransferScenario) return;
    playSound('seal');
    try {
      const nextState = recordTransferSubmission(competencyState, {
        stageId: activeStageId,
        scenarioId: activeTransferScenario.id,
        explanation: currentTransferText,
        rubricCriteriaChecked: currentRubricChecked,
      });
      if (onUpdateCompetencyState) {
        onUpdateCompetencyState(nextState);
      }
      setTransferFeedback({
        ok: true,
        message: `✓ Unseen-Domain Transfer Recorded (${activeTransferScenario.id}): Stage ${activeStageId} transfer competency upgraded to "Transferred" (Rank 4)!`,
      });
    } catch (err) {
      setTransferFeedback({
        ok: false,
        message: err.message,
      });
    }
  };

  const handleAttemptToggle = (id) => {
    playSound('click');
    setAttemptRevealed((prev) => ({ ...prev, [id]: !prev[id] }));
    if (onSimulatorInteract) onSimulatorInteract(activeStageId);
  };

  const handleCopyArtifact = () => {
    playSound('click');
    const content = currentStage.sandboxArtifact.content.replace(/Sentinel/g, venture);
    navigator.clipboard.writeText(content).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleDownloadArtifact = () => {
    playSound('click');
    const content = currentStage.sandboxArtifact.content.replace(/Sentinel/g, venture);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = currentStage.sandboxArtifact.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const subnavItems = [
    { id: 'c1', label: 'Step 1: Attempt & Terminal Lab (C1 + C3)', locked: false },
    { id: 'c2', label: 'Step 2: Concepts & Diffs (C2)', locked: !stageHasAttempt },
    ...(!blitzMode ? [{ id: 'c3', label: 'Browser Simulator Debrief', locked: false }] : []),
    { id: 'c4', label: 'Step 3: Transfer & Solution Artifact (C4)', locked: !stageHasAttempt },
    ...(!blitzMode ? [{ id: 'strat', label: 'Dual-Lens Analogies', locked: false }] : []),
    { id: 'ledger', label: 'Epistemic Ledger & Basis', locked: false },
  ];

  return (
    <section className="manual-frame" aria-labelledby="workbench-title">
      <div className="frame-spec-bar">
        <span className="frame-spec-tag">
          WORKBENCH 03 // {isBootcamp ? 'LVL 0–2: DAY-ZERO BOOTCAMP' : isArena ? 'LVL 9+: WAR ROOM & HIRING ARENA' : `${currentStage.code}: ${currentStage.shortTitle}`}
        </span>
        <span className="frame-spec-meta">TARGET ANCHOR: {venture}</span>
      </div>

      {/* Stage Stepper Selector Bar (Level 0 Bootcamp -> Chapters 01-06 -> Level 9+ Arena) */}
      <div
        style={{
          overflowX: 'auto',
          paddingBottom: '14px',
          marginBottom: '22px',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div className="tactile-rocker" role="tablist" aria-label="Curriculum Level & Chapter Stepper">
          <button
            type="button"
            role="tab"
            aria-selected={isBootcamp}
            onClick={() => {
              onSelectStage(0);
              setSelectedOption(null);
              playSound('click');
            }}
            className={`tactile-rocker-btn ${isBootcamp ? 'active' : ''}`}
          >
            {isBootcamp && <span className="tactile-led-pip" style={{ color: 'var(--accent)' }} />}
            LVL 0: BOOTCAMP
          </button>

          {curriculumData.stages.map((s) => {
            const isCurrent = s.id === activeStageId;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                onClick={() => {
                  onSelectStage(s.id);
                  setSelectedOption(null);
                  playSound('click');
                }}
                className={`tactile-rocker-btn ${isCurrent ? 'active' : ''}`}
              >
                {isCurrent && <span className="tactile-led-pip" style={{ color: 'var(--accent)' }} />}
                {s.code}: {s.shortTitle}
              </button>
            );
          })}

          <button
            type="button"
            role="tab"
            aria-selected={isArena}
            onClick={() => {
              onSelectStage(7);
              setSelectedOption(null);
              playSound('click');
            }}
            className={`tactile-rocker-btn ${isArena ? 'active' : ''}`}
          >
            {isArena && <span className="tactile-led-pip" style={{ color: 'var(--accent)' }} />}
            LVL 9+: WAR ROOM ARENA
          </button>
        </div>
      </div>

      {isBootcamp && (
        <DayZeroBootcamp
          venture={venture}
          onEnterStage1={() => advanceToStage(1, true)}
          onEnterArena={() => advanceToStage(7, false)}
        />
      )}

      {isArena && (
        <Level9BeyondArena
          venture={venture}
          competencySummary={competencySummary}
          onOpenStage={(sid) => advanceToStage(sid, true)}
          onOpenShipKit={onOpenShipKit}
          onOpenFrame={onSelectFrame}
        />
      )}

      {!isBootcamp && !isArena && (
      <>

      {/* Stage Header Banner */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '16px',
        }}
      >
        <div>
          <div className="tech-kicker" style={{ color: 'var(--accent)', marginBottom: '4px' }}>
            {currentStage.layerRole}
          </div>
          <h2 id="workbench-title" className="editorial-h2">
            {currentStage.fullTitle}
          </h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span className="status-pill neutral" style={{ padding: '6px 12px', fontSize: '11.5px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span className={`soul-dot ${maturity.evidencedStages > 0 ? 'is-alive' : ''}`} />
            {venture} • {maturity.version}
          </span>
          {prevStage && (
            <button
              type="button"
              className="btn-secondary-instrument"
              style={{ padding: '5px 10px', fontSize: '11px' }}
              onClick={() => advanceToStage(prevStage.id, false)}
            >
              <ArrowLeft size={12} /> Ch 0{prevStage.id}
            </button>
          )}
          {nextStage && (
            <button
              type="button"
              className="btn-secondary-instrument"
              style={{ padding: '5px 10px', fontSize: '11px' }}
              onClick={() => advanceToStage(nextStage.id, false)}
            >
              Ch 0{nextStage.id} <ArrowRight size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Calm Compact Briefing Strip + Optional Expandable Architect Note & Competency Spine */}
      {!blitzMode && currentStage.storyArc && (
        <div className="bench-panel" style={{ marginBottom: '16px', padding: '12px 16px', borderColor: 'var(--border-strong)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', flex: '1 1 320px' }}>
              <span className="status-pill accent" style={{ fontSize: '10px' }}>{currentStage.storyArc.chapterCode}</span>
              <span style={{ fontSize: '13px', color: 'var(--text-main)' }}>
                {stampVenture(currentStage.storyArc.narrativeLead, venture)}
              </span>
            </div>

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                className="btn-secondary-instrument"
                style={{ padding: '4px 9px', fontSize: '10.5px' }}
                onClick={() => {
                  setShowBriefingDetails((v) => !v);
                  playSound('click');
                }}
              >
                {showBriefingDetails ? 'Hide Story Brief' : 'Story & Architect Note'}
              </button>
              <button
                type="button"
                className="btn-secondary-instrument"
                style={{ padding: '4px 9px', fontSize: '10.5px' }}
                onClick={() => {
                  setShowCompetencyDrawer((v) => !v);
                  playSound('click');
                }}
              >
                {showCompetencyDrawer ? 'Hide Rubric Spine' : 'Competency Spine'}
              </button>
              <button
                type="button"
                className="status-pill warn"
                style={{ cursor: 'pointer', fontSize: '10px' }}
                onClick={() => {
                  trackTelemetryEvent('friction_flag', { stageId: activeStageId, reason: `User flagged confusion at subnav:${subnav}/${focusBeat}` });
                  setFrictionSent(true);
                  playSound('click');
                  setTimeout(() => setFrictionSent(false), 2600);
                }}
              >
                {frictionSent ? '✓ Logged to Cohort Telemetry' : 'Confused Here? Flag Friction'}
              </button>
            </div>
          </div>

          {showBriefingDetails && (
            <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginBottom: '10px' }}>
                <strong style={{ fontFamily: 'var(--font-code)', fontSize: '11px', color: 'var(--text-light)' }}>
                  STARTING STATE:
                </strong>{' '}
                {stampVenture(currentStage.sentinelState.before, venture)}
              </div>
              <blockquote className="architect-margin-note">
                <span className="tech-kicker" style={{ display: 'block', fontSize: '9.5px', fontStyle: 'normal', color: 'var(--accent)', marginBottom: '2px' }}>
                  ARCHITECT&apos;S LOG // FIELD NOTE
                </span>
                &ldquo;{currentStage.storyArc.architectNote}&rdquo;
              </blockquote>
            </div>
          )}
        </div>
      )}

      {/* Blitz Scan Summary Banner */}
      {blitzMode && (
        <div className="status-callout warn" style={{ marginBottom: '20px' }}>
          <div
            className="tech-kicker"
            style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', marginBottom: '6px' }}
          >
            <Zap size={13} /> BLITZ SCAN SUMMARY // ONE OBJECTIVE, ONE VISUAL, ONE ACTION: RUN TERMINAL LAB FIRST
          </div>
          <ul style={{ marginLeft: '18px', fontSize: '13.5px', lineHeight: 1.5 }}>
            {currentStage.blitzSummary.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Observable Competency Spine (Collapsed calmly by default unless Blitz off & toggled open) */}
      {(showCompetencyDrawer || blitzMode) && (
        <CompetencySpinePanel stageId={activeStageId} competencyState={competencyState} blitzMode={blitzMode} />
      )}

      {/* Attempt-First Stage Subnav Rail */}
      <div
        style={{
          display: 'flex',
          gap: '4px',
          background: 'var(--surface-2)',
          padding: '4px',
          borderRadius: '5px',
          border: '1px solid var(--border-subtle)',
          marginBottom: '24px',
          overflowX: 'auto',
        }}
      >
        {subnavItems.map((tab) => {
          const isActive = subnav === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSubnav(tab.id);
                playSound('click');
              }}
              style={{
                position: 'relative',
                background: 'transparent',
                color: isActive ? 'var(--text-main)' : 'var(--text-muted)',
                border: 'none',
                fontFamily: 'var(--font-code)',
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '7px 13px',
                borderRadius: '4px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              {isActive && (
                <motion.span
                  layoutId="workbench-subnav-pill"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'var(--surface-1)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: '4px',
                    zIndex: 0,
                  }}
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              <span style={{ position: 'relative', zIndex: 1, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                {tab.locked && <Lock size={12} style={{ color: 'var(--status-warn-fg)' }} />}
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Step 1 (Attempt-First): Calm 3-Beat Focus Flow (One Interactive Canvas at a Time) */}
      {subnav === 'c1' && (
        <div>
          {!blitzMode && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px',
                marginBottom: '14px',
                padding: '8px 12px',
                background: 'var(--surface-2)',
                borderRadius: '5px',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[
                  { id: 'fail', label: '1A. Witness Naive Failure' },
                  ...(masteryPack?.sabotageLab ? [{ id: 'sabotage', label: '1B. Spot the Sabotage' }] : []),
                  { id: 'ide', label: '1C. Live Lab & Visual Builder' },
                  { id: 'all', label: 'View All Stacked' },
                ].map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setFocusBeat(b.id);
                      playSound('click');
                    }}
                    className={focusBeat === b.id ? 'status-pill accent' : 'status-pill neutral'}
                    style={{ cursor: 'pointer', fontSize: '10.5px', fontWeight: 700 }}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
              <span style={{ fontFamily: 'var(--font-code)', fontSize: '10px', color: 'var(--text-light)' }}>
                CALM FOCUS // ONE PUZZLE AT A TIME
              </span>
            </div>
          )}

          {(blitzMode ? false : focusBeat === 'fail' || focusBeat === 'all') && (
          <div className="bench-panel" style={{ marginBottom: '22px' }}>
            <div className="tech-kicker" style={{ color: 'var(--status-fail-fg)', marginBottom: '6px' }}>
              STEP 1A // PRODUCTIVE FAILURE: ATTEMPT TASK WITH PREVIOUS STAGE&apos;S TOOLS FIRST
            </div>
            <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '17px', fontWeight: 700, marginBottom: '6px' }}>
              {currentStage.c1ProductiveFailure.taskTitle}
            </h3>
            <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '16px' }}>
              {stampVenture(currentStage.c1ProductiveFailure.scenario, venture)}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
              {(blitzMode ? currentStage.c1ProductiveFailure.attempts.slice(0, 1) : currentStage.c1ProductiveFailure.attempts).map(
                (att) => (
                  <div key={att.id} className="bench-card">
                    <div style={{ fontFamily: 'var(--font-ui)', fontSize: '13.5px', fontWeight: 700, marginBottom: '10px' }}>
                      {att.label}
                    </div>
                    <button
                      type="button"
                      className="btn-primary-instrument"
                      style={{ padding: '7px 14px', fontSize: '11px', marginBottom: '12px' }}
                      onClick={() => handleAttemptToggle(att.id)}
                    >
                      <Play size={12} />{' '}
                      {attemptRevealed[att.id] ? 'Hide Post-Mortem' : 'Record Prior-Stage Attempt & Inspect Failure'}
                    </button>

                    {attemptRevealed[att.id] && (
                      <div className="status-callout fail" style={{ fontSize: '12.5px', padding: '12px' }}>
                        <strong>WHAT HAPPENED:</strong> {att.whatHappens}
                        <br />
                        <br />
                        <strong>WHY IT BROKE:</strong> {att.whyItBroke}
                      </div>
                    )}
                  </div>
                )
              )}
            </div>

            {!blitzMode && (
              <div className="bench-card" style={{ marginTop: '14px', padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <div className="tech-kicker" style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '3px' }}>
                    REAL PRIOR-STAGE FAILURE COMMAND (RUN IN SHELL):
                  </div>
                  <code style={{ fontFamily: 'var(--font-code)', fontSize: '12px', color: 'var(--text-main)' }}>
                    node labs/stage-0{activeStageId}/attempt-prev-stage.mjs
                  </code>
                </div>
                {focusBeat === 'fail' && (
                  <button
                    type="button"
                    className="btn-primary-instrument"
                    style={{ padding: '6px 13px', fontSize: '11.5px' }}
                    onClick={() => {
                      setFocusBeat(masteryPack?.sabotageLab ? 'sabotage' : 'ide');
                      playSound('click');
                    }}
                  >
                    Next: {masteryPack?.sabotageLab ? 'Spot the Sabotage (1B)' : 'Open Live Lab IDE (1C)'} <ArrowRight size={13} />
                  </button>
                )}
              </div>
            )}
          </div>
          )}

          {/* Spot the Sabotage: Active Bug-Hunting Drill before touching editor */}
          {!blitzMode && masteryPack?.sabotageLab && (focusBeat === 'sabotage' || focusBeat === 'all') && (
            <div className="bench-panel" style={{ marginBottom: '22px', borderColor: 'var(--accent-border)' }}>
              <div className="tech-kicker" style={{ color: 'var(--accent)', marginBottom: '6px' }}>
                STEP 1B // SPOT THE SABOTAGE (DIAGNOSTIC RADAR BEFORE CODING)
              </div>
              <p style={{ fontSize: '13.5px', color: 'var(--text-main)', marginBottom: '6px', fontWeight: 600 }}>
                {masteryPack.sabotageLab.scenario}
              </p>
              <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginBottom: '12px' }}>
                {masteryPack.sabotageLab.promptToInspect}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {masteryPack.sabotageLab.lines.map((ln) => {
                  const chosenNum = sabotagePicks[activeStageId];
                  const isChosen = chosenNum === ln.num;
                  return (
                    <div key={ln.num}>
                      <button
                        type="button"
                        onClick={() => {
                          setSabotagePicks((prev) => ({ ...prev, [activeStageId]: ln.num }));
                          playSound(ln.isBug ? 'seal' : 'click');
                        }}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          fontFamily: 'var(--font-code)',
                          fontSize: '11.5px',
                          padding: '9px 12px',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          border: `1px solid ${
                            isChosen
                              ? ln.isBug
                                ? 'var(--status-pass-border)'
                                : 'var(--status-fail-border)'
                              : 'var(--border-subtle)'
                          }`,
                          background: isChosen
                            ? ln.isBug
                              ? 'var(--status-pass-bg)'
                              : 'var(--status-fail-bg)'
                            : 'var(--surface-1)',
                          color: 'var(--text-main)',
                        }}
                      >
                        <strong style={{ color: 'var(--accent)', marginRight: '8px' }}>L{ln.num}</strong>
                        {ln.code}
                      </button>
                      {isChosen && (
                        <div
                          className={`status-callout ${ln.isBug ? 'pass' : 'fail'}`}
                          style={{ marginTop: '6px', fontSize: '12.5px', padding: '9px 12px' }}
                        >
                          {ln.note}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {focusBeat === 'sabotage' && (
                <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn-primary-instrument"
                    style={{ padding: '7px 14px', fontSize: '11.5px' }}
                    onClick={() => {
                      setFocusBeat('ide');
                      playSound('click');
                    }}
                  >
                    Next: Forge Fix in Live IDE / Visual Builder (1C) <ArrowRight size={13} />
                  </button>
                </div>
              )}
            </div>
          )}

          {(blitzMode || focusBeat === 'ide' || focusBeat === 'all') && (
            <TerminalLabRunner
              stageId={activeStageId}
              venture={venture}
              competencyState={competencyState}
              onUpdateCompetencyState={onUpdateCompetencyState}
              onUnlockNextStage={(nextId) => advanceToStage(nextId, true)}
              onContinueToConcepts={() => {
                setSubnav('c2');
                playSound('click');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              blitzMode={blitzMode}
            />
          )}

          {currentStage.storyArc && (
            <div
              className={stageHasAttempt ? 'status-callout pass' : 'bench-panel'}
              style={{
                marginTop: '20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '16px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ flex: '1 1 320px' }}>
                <div className="tech-kicker" style={{ fontSize: '10px', marginBottom: '4px', color: stageHasAttempt ? 'var(--status-pass-fg)' : 'var(--accent)' }}>
                  {stageHasAttempt
                    ? '✓ STEP 1 COMPLETE // FAILURE WITNESSED — STEP 2 MECHANISM UNLOCKED'
                    : 'STORY BEAT // WHY ATTEMPT FIRST BEFORE CONCEPT CARDS'}
                </div>
                <div style={{ fontSize: '13.5px', lineHeight: 1.5, color: 'var(--text-main)' }}>
                  {stampVenture(
                    stageHasAttempt ? currentStage.storyArc.beat2Bridge : currentStage.storyArc.beat1Prompt,
                    venture
                  )}
                </div>
              </div>

              {stageHasAttempt ? (
                <button
                  type="button"
                  className="btn-primary-instrument"
                  onClick={() => {
                    setSubnav('c2');
                    playSound('click');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  Continue to Step 2: Concepts &amp; Diffs <ArrowRight size={14} />
                </button>
              ) : (
                !blitzMode && (
                  <button
                    type="button"
                    className="btn-secondary-instrument"
                    onClick={() => {
                      setSubnav('c3');
                      playSound('click');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    Preview Failure in Browser Simulator <ArrowRight size={14} />
                  </button>
                )
              )}
            </div>
          )}
        </div>
      )}

      {/* Step 2 (C2): Concepts & Diffs */}
      {subnav === 'c2' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {!stageHasAttempt ? (
            <div className="status-callout fail" style={{ padding: '24px' }}>
              <div className="tech-kicker" style={{ marginBottom: '6px' }}>
                🔒 ATTEMPT-FIRST GATE // CONCEPT CARDS LOCKED UNTIL LAB ATTEMPT RECORDED
              </div>
              <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '17px', fontWeight: 700, marginBottom: '8px' }}>
                Attempt the Stage {activeStageId} Task Before Unlocking Concept Cards
              </h3>
              <p style={{ fontSize: '13.5px', lineHeight: 1.55, marginBottom: '16px' }}>
                Productive Failure requires attempting the task with prior-stage tools and observing the real failure
                mode first. Run <code>node labs/stage-0{activeStageId}/attempt-prev-stage.mjs</code> or{' '}
                <code>node labs/stage-0{activeStageId}/verify.mjs --starter</code> and paste the receipt in Step 1 (or
                record a prior-stage failure attempt in Step 1A) to unlock Concept Cards.
              </p>
              <button
                type="button"
                className="btn-primary-instrument"
                onClick={() => {
                  setSubnav('c1');
                  playSound('click');
                }}
              >
                ← Return to Step 1: Attempt &amp; Terminal Lab
              </button>
            </div>
          ) : (
            <>
              {/* Zero-to-Hero Dual Voice Switcher + Myth vs Physics + Feynman Teach-Back */}
              {masteryPack && !blitzMode && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {/* 3-Depth Perspective Toggle */}
                  <div className="bench-panel" style={{ borderColor: 'var(--accent-border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                      <span className="tech-kicker" style={{ color: 'var(--accent)' }}>
                        EXPLAIN AT YOUR LEVEL // ZERO INTUITION ⇄ ARCHITECT ⇄ BEYOND L9
                      </span>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {[
                          { id: 'zero', label: 'Plain-English (Lvl 0–2)' },
                          { id: 'architect', label: 'Architect (Lvl 3–8)' },
                          { id: 'beyondL9', label: 'Beyond L9 Frontier' },
                        ].map((mode) => (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => {
                              setVoiceDepthByStage((prev) => ({ ...prev, [activeStageId]: mode.id }));
                              playSound('click');
                            }}
                            className={activeVoiceDepth === mode.id ? 'status-pill accent' : 'status-pill neutral'}
                            style={{ cursor: 'pointer', fontSize: '10.5px' }}
                          >
                            {mode.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p style={{ fontSize: '14px', color: 'var(--text-main)', lineHeight: 1.6 }}>
                      {masteryPack.dualVoices[activeVoiceDepth]}
                    </p>
                  </div>

                  {/* Myth vs Physics + 60s Feynman Teach-Back */}
                  <div className="bench-panel">
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px', marginBottom: '10px' }}>
                      <div className="status-callout fail" style={{ fontSize: '13px', lineHeight: 1.5 }}>
                        <strong style={{ display: 'block', marginBottom: '4px' }}>✗ COMMON BEGINNER MYTH:</strong>
                        {masteryPack.mythVsPhysics.myth}
                      </div>
                      <div className="status-callout pass" style={{ fontSize: '13px', lineHeight: 1.5 }}>
                        <strong style={{ display: 'block', marginBottom: '4px' }}>✓ ACTUAL ENGINEERING PHYSICS:</strong>
                        {masteryPack.mythVsPhysics.physics}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-secondary-instrument"
                      style={{ padding: '5px 11px', fontSize: '11px' }}
                      onClick={() => {
                        setFeynmanOpenByStage((prev) => ({ ...prev, [activeStageId]: !prev[activeStageId] }));
                        playSound('click');
                      }}
                    >
                      {feynmanOpenByStage[activeStageId] ? 'Hide 60s Feynman Script' : 'Show 60-Second Feynman Teach-Back (Explain to CEO/Interviewer)'}
                    </button>
                    {feynmanOpenByStage[activeStageId] && (
                      <div className="bench-card" style={{ marginTop: '10px', fontSize: '13px', color: 'var(--text-main)', borderLeft: '3px solid var(--accent)' }}>
                        {masteryPack.mythVsPhysics.feynmanScript}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {(blitzMode && !showAllBlitzConcepts
                ? currentStage.c2Concepts.slice(0, 1)
                : currentStage.c2Concepts
              ).map((c, i) => {
                const naiveSnippet = c.naiveCode || c.naiveVsArchitect?.naive;
                const architectSnippet = c.architectCode || c.naiveVsArchitect?.architect;
                return (
                  <div key={i} className="bench-panel">
                    <div className="tech-kicker" style={{ color: 'var(--accent)', fontSize: '10.5px', marginBottom: '4px' }}>
                      {c.badge}
                    </div>
                    <h4 style={{ fontFamily: 'var(--font-ui)', fontSize: '17px', fontWeight: 700, marginBottom: '8px' }}>
                      {c.title}
                    </h4>
                    <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.55, marginBottom: '14px' }}>
                      {c.summary}
                    </p>

                    {naiveSnippet && architectSnippet && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
                        <div>
                          <div
                            style={{
                              fontFamily: 'var(--font-code)',
                              fontSize: '11px',
                              color: 'var(--status-fail-fg)',
                              fontWeight: 700,
                              marginBottom: '6px',
                            }}
                          >
                            ✗ {c.naiveLabel || 'NAIVE APPROACH'}:
                          </div>
                          <div className="code-dark-box">{naiveSnippet}</div>
                        </div>
                        <div>
                          <div
                            style={{
                              fontFamily: 'var(--font-code)',
                              fontSize: '11px',
                              color: 'var(--status-pass-fg)',
                              fontWeight: 700,
                              marginBottom: '6px',
                            }}
                          >
                            ✓ {c.architectLabel || 'ARCHITECT APPROACH'}:
                          </div>
                          <div className="code-dark-box">{architectSnippet}</div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {blitzMode && currentStage.c2Concepts.length > 1 && (
                <button
                  type="button"
                  onClick={() => setShowAllBlitzConcepts((prev) => !prev)}
                  className="btn-secondary-instrument"
                  style={{ alignSelf: 'flex-start' }}
                >
                  {showAllBlitzConcepts
                    ? '▲ Collapse Secondary Concept Cards (Blitz Mode)'
                    : `▼ Show ${currentStage.c2Concepts.length - 1} Additional Concept Card(s)`}
                </button>
              )}

              <div
                className="bench-panel"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '14px',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div className="tech-kicker" style={{ fontSize: '10px', color: 'var(--accent)', marginBottom: '3px' }}>
                    NEXT BEAT IN CHAPTER 0{activeStageId}
                  </div>
                  <div style={{ fontSize: '13.5px', color: 'var(--text-muted)' }}>
                    Inspect the live mechanics or prove causal mastery on an unseen domain scenario to advance{' '}
                    <strong style={{ color: 'var(--text-main)' }}>{venture}</strong>.
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  {!blitzMode && (
                    <button
                      type="button"
                      className="btn-secondary-instrument"
                      onClick={() => {
                        setSubnav('c3');
                        playSound('click');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      Inspect in Browser Simulator <ArrowRight size={14} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-primary-instrument"
                    onClick={() => {
                      setSubnav('c4');
                      playSound('click');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    Step 3: Prove Transfer &amp; Unlock Build Receipt <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* C3: Browser Simulator Debrief */}
      {subnav === 'c3' && (
        <div className="bench-panel" style={{ borderStyle: 'dashed' }}>
          <div className="tech-kicker" style={{ color: 'var(--text-muted)', marginBottom: '4px' }}>
            BROWSER SIMULATOR // PREVIEW BEFORE LAB &amp; DEBRIEF AFTER LAB (CAPS AT &apos;ATTEMPTED&apos;)
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '10px' }}>
            Use this interactive schematic to preview system mechanics before running the local CLI lab, or to debrief
            after inspecting terminal verification output:
          </p>
          {activeStageId === 1 && <Stage1Simulator onInteract={onSimulatorInteract} />}
          {activeStageId === 2 && <Stage2Simulator onInteract={onSimulatorInteract} />}
          {activeStageId === 3 && <Stage3Simulator onInteract={onSimulatorInteract} />}
          {activeStageId === 4 && <Stage4Simulator onInteract={onSimulatorInteract} />}
          {activeStageId === 5 && <Stage5Simulator onInteract={onSimulatorInteract} />}
          {activeStageId === 6 && <Stage6Simulator onInteract={onSimulatorInteract} />}

          <div
            style={{
              marginTop: '18px',
              paddingTop: '14px',
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              className="btn-secondary-instrument"
              onClick={() => {
                setSubnav('c1');
                playSound('click');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <ArrowLeft size={14} /> Back to Step 1 Terminal Lab
            </button>

            {stageHasAttempt ? (
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-secondary-instrument"
                  onClick={() => {
                    setSubnav('c2');
                    playSound('click');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  Review Step 2 Diffs
                </button>
                <button
                  type="button"
                  className="btn-primary-instrument"
                  onClick={() => {
                    setSubnav('c4');
                    playSound('click');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  Continue to Step 3: Unseen Transfer <ArrowRight size={14} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn-primary-instrument"
                onClick={() => {
                  setSubnav('c2');
                  playSound('click');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Unlock Step 2 Concepts &amp; Diffs <ArrowRight size={14} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* C4: Transfer Assessment & Solution Artifact */}
      {subnav === 'c4' && (
        <div>
          {activeTransferScenario && (
            <div className="bench-panel" style={{ borderColor: 'var(--status-info-border)', padding: '24px', marginBottom: '24px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                  marginBottom: '14px',
                }}
              >
                <div>
                  <span className="status-pill info">
                    RUBRIC-GRADED TRANSFER ASSESSMENT // UNLOCKS &apos;TRANSFERRED&apos; (RANK 4)
                  </span>
                  <div style={{ fontFamily: 'var(--font-code)', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', marginTop: '6px' }}>
                    {activeTransferScenario.domainTag}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {stageScenarios.map((scen, idx) => (
                    <button
                      key={scen.id}
                      type="button"
                      onClick={() => handleSelectScenarioVariant(idx)}
                      style={{
                        background: idx === activeScenarioIdx ? 'var(--status-info-bg)' : 'var(--surface-1)',
                        color: idx === activeScenarioIdx ? 'var(--status-info-fg)' : 'var(--text-muted)',
                        border: `1px solid ${idx === activeScenarioIdx ? 'var(--status-info-border)' : 'var(--border-subtle)'}`,
                        borderRadius: '4px',
                        padding: '5px 10px',
                        fontFamily: 'var(--font-code)',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Variant {idx + 1} ({scen.id})
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleSelectScenarioVariant((activeScenarioIdx + 1) % stageScenarios.length)}
                    className="btn-secondary-instrument"
                    style={{ padding: '5px 10px', fontSize: '11px' }}
                  >
                    <Shuffle size={12} /> Next Unseen Domain
                  </button>
                </div>
              </div>

              <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '16.5px', fontWeight: 700, lineHeight: 1.45, marginBottom: '14px' }}>
                {activeTransferScenario.question}
              </h3>

              <label
                htmlFor={`transfer-textarea-${activeStageId}`}
                className="tech-kicker"
                style={{ display: 'block', color: 'var(--text-main)', marginBottom: '6px' }}
              >
                STEP 1 // WRITE YOUR CAUSAL &apos;WHY&apos; DIAGNOSIS &amp; ARCHITECTURAL FIX (MIN 50 CHARS — CURRENT:{' '}
                {currentTransferText.trim().length} CHARS):
              </label>
              <textarea
                id={`transfer-textarea-${activeStageId}`}
                rows={4}
                className="field-textarea"
                value={currentTransferText}
                onChange={(e) => {
                  const val = e.target.value;
                  setTransferTextByScenario((prev) => ({ ...prev, [activeTransferScenario.id]: val }));
                }}
                placeholder="Explain WHY the current design fails at a systems/token level and specify the exact architectural fix..."
                style={{ fontFamily: 'var(--font-ui)', fontSize: '13.5px', marginBottom: '14px' }}
              />

              {currentTransferText.trim().length >= 50 ? (
                <div className="bench-card" style={{ borderColor: 'var(--status-info-border)', marginBottom: '14px' }}>
                  <div className="tech-kicker" style={{ color: 'var(--status-info-fg)', marginBottom: '10px' }}>
                    STEP 2 // COMPARE AGAINST ANCHORED EXAMPLES &amp; CHECK SELF-GRADING RUBRIC (≥ 2 REQUIRED):
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px', marginBottom: '14px' }}>
                    <div className="status-callout fail" style={{ fontSize: '12.5px', padding: '12px' }}>
                      <strong>✗ WEAK ANCHOR (DOES NOT PASS):</strong>
                      <br />
                      {activeTransferScenario.weakAnchor}
                    </div>
                    <div className="status-callout pass" style={{ fontSize: '12.5px', padding: '12px' }}>
                      <strong>✓ STRONG ANCHOR (TARGET LEVEL):</strong>
                      <br />
                      {activeTransferScenario.strongAnchor}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
                    {activeTransferScenario.rubricCriteria.map((criterion, cIdx) => {
                      const isChecked = currentRubricChecked.includes(cIdx);
                      return (
                        <label
                          key={cIdx}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '10px',
                            background: isChecked ? 'var(--status-info-bg)' : 'var(--surface-2)',
                            border: `1px solid ${isChecked ? 'var(--status-info-border)' : 'var(--border-subtle)'}`,
                            borderRadius: '4px',
                            padding: '10px 12px',
                            fontSize: '13px',
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleRubricCriterion(cIdx)}
                            style={{ marginTop: '3px' }}
                          />
                          <span>
                            <strong>Criterion {cIdx + 1}:</strong> {criterion}
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  <button type="button" className="btn-primary-instrument" onClick={handleSubmitTransferAssessment}>
                    <Check size={14} /> Submit Rubric-Graded Transfer Evidence ({currentRubricChecked.length}/
                    {activeTransferScenario.rubricCriteria.length} Criteria Met)
                  </button>
                </div>
              ) : (
                <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                  Write at least 50 characters explaining the causal failure mechanism above to unlock the Weak/Strong
                  Answer Anchors and Self-Grading Rubric.
                </div>
              )}

              {transferFeedback && (
                <div
                  className={`status-callout ${transferFeedback.ok ? 'pass' : 'fail'}`}
                  style={{ marginTop: '12px', fontFamily: 'var(--font-code)', fontSize: '12px' }}
                >
                  {transferFeedback.message}
                </div>
              )}
            </div>
          )}

          {/* Quick Diagnostic Warm-Up */}
          {!blitzMode && (
            <div className="bench-panel" style={{ marginBottom: '24px' }}>
              <div className="tech-kicker" style={{ color: 'var(--accent)', marginBottom: '4px' }}>
                QUICK DIAGNOSTIC WARM-UP // {currentStage.c4TransferTest.domainTag}
              </div>
              <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '16.5px', fontWeight: 700, margin: '6px 0 14px' }}>
                {currentStage.c4TransferTest.question}
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {currentStage.c4TransferTest.options.map((opt, idx) => {
                  const isPicked = selectedOption === idx;
                  const stateTone = isPicked ? (opt.correct ? 'pass' : 'fail') : '';
                  return (
                    <div
                      key={opt.id}
                      onClick={() => {
                        setSelectedOption(idx);
                        playSound('click');
                      }}
                      className={stateTone ? `status-callout ${stateTone}` : 'bench-card'}
                      style={{ cursor: 'pointer', padding: '14px' }}
                    >
                      <div style={{ display: 'flex', gap: '10px' }}>
                        <strong style={{ fontFamily: 'var(--font-code)' }}>[{opt.id.toUpperCase()}]</strong>
                        <div>{opt.text}</div>
                      </div>
                      {isPicked && (
                        <div style={{ marginTop: '8px', fontSize: '13px', fontWeight: 600 }}>
                          {opt.correct ? '✓ CORRECT: ' : '✗ INCORRECT: '} {opt.feedback}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Sandbox Artifact — Attempt-First Gate */}
          {!stageHasAttempt ? (
            <div className="status-callout fail" style={{ padding: '24px' }}>
              <div className="tech-kicker" style={{ marginBottom: '6px' }}>
                🔒 ATTEMPT-FIRST GATE // DOWNLOADABLE SOLUTION ARTIFACT LOCKED UNTIL LAB ATTEMPT RECORDED
              </div>
              <p style={{ fontSize: '13.5px', lineHeight: 1.55, margin: 0 }}>
                To prevent answer-key leakage before productive failure, the reference artifact (
                <code>{currentStage.sandboxArtifact.filename}</code>) unlocks only after you record a Stage {activeStageId}
                {' '}lab attempt in Step 1.
              </p>
            </div>
          ) : (
            <div className="bench-panel">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '8px',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <div style={{ fontFamily: 'var(--font-ui)', fontSize: '16px', fontWeight: 700 }}>
                  {currentStage.sandboxArtifact.title}
                </div>
                <span className="status-pill pass">UNLOCKED AFTER ATTEMPT</span>
              </div>
              <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', marginBottom: '12px' }}>
                {currentStage.sandboxArtifact.description}
              </p>
              <div className="code-dark-box" style={{ maxHeight: '240px' }}>
                {currentStage.sandboxArtifact.content.replace(/Sentinel/g, venture)}
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
                <button type="button" className="btn-primary-instrument" onClick={handleCopyArtifact}>
                  <Copy size={13} /> Copy File
                </button>
                <button type="button" className="btn-secondary-instrument" onClick={handleDownloadArtifact}>
                  <Download size={13} /> Download {currentStage.sandboxArtifact.filename}
                </button>
                {copied && (
                  <span style={{ fontFamily: 'var(--font-code)', fontSize: '12px', color: 'var(--status-pass-fg)' }}>
                    Copied to clipboard!
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Chapter Complete Dispatch, Build Receipt & Cliffhanger Transition */}
          {stageHasAttempt && currentStage.storyArc && (
            <div
              className="bench-panel"
              style={{
                marginTop: '22px',
                borderColor: nextStage ? 'var(--accent-border)' : 'var(--status-pass-border)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                  marginBottom: '12px',
                  paddingBottom: '10px',
                  borderBottom: '1px solid var(--border-subtle)',
                }}
              >
                <span className="tech-kicker" style={{ color: 'var(--status-pass-fg)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <GitCommit size={13} /> CHAPTER 0{activeStageId} DISPATCH // EVOLUTION RECEIPT
                </span>
                <span className="status-pill info">{currentStage.storyArc.versionTransition}</span>
              </div>

              {currentStage.c4TransferTest?.buildReceipt && (
                <div className="bench-card" style={{ marginBottom: '14px' }}>
                  <div style={{ fontFamily: 'var(--font-ui)', fontSize: '14.5px', fontWeight: 700, marginBottom: '8px' }}>
                    {currentStage.c4TransferTest.buildReceipt.title}
                  </div>
                  <ol style={{ marginLeft: '18px', fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.55, marginBottom: '10px' }}>
                    {currentStage.c4TransferTest.buildReceipt.steps.map((step, sIdx) => (
                      <li key={sIdx}>{step}</li>
                    ))}
                  </ol>
                  {currentStage.c4TransferTest.buildReceipt.snippet && (
                    <div className="code-dark-box" style={{ maxHeight: '160px' }}>
                      {stampVenture(currentStage.c4TransferTest.buildReceipt.snippet, venture)}
                    </div>
                  )}
                </div>
              )}

              <div className="status-callout warn" style={{ marginBottom: '14px', fontSize: '13.5px', lineHeight: 1.55 }}>
                <strong style={{ fontFamily: 'var(--font-code)', fontSize: '11px', display: 'block', marginBottom: '4px' }}>
                  {nextStage ? `NEXT INCIDENT TRIGGER // WHY WE NEED STAGE 0${nextStage.id}` : 'CHRONICLE GRADUATION // v1.0 SOVEREIGN AUDIT'}
                </strong>
                {stampVenture(currentStage.storyArc.cliffhangerToNext, venture)}
              </div>

              {nextStage ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                    <strong>Unlocked for {venture}:</strong> {stampVenture(currentStage.sentinelState.unlocks, venture)}
                  </span>
                  <button
                    type="button"
                    className="btn-primary-instrument"
                    onClick={() => advanceToStage(nextStage.id, true)}
                  >
                    Advance {venture} to Chapter 0{nextStage.id}: {nextStage.shortTitle} <ArrowRight size={14} />
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  {onSelectFrame && (
                    <>
                      {onOpenShipKit && (
                        <button
                          type="button"
                          className="btn-primary-instrument"
                          onClick={onOpenShipKit}
                        >
                          Ship Hardened Repo Kit ({venture}) <ArrowRight size={14} />
                        </button>
                      )}
                      <button
                        type="button"
                        className={onOpenShipKit ? 'btn-secondary-instrument' : 'btn-primary-instrument'}
                        onClick={() => onSelectFrame('resumption')}
                      >
                        Open 04 Evidence Ledger &amp; Recall Probes <ArrowRight size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn-secondary-instrument"
                        onClick={() => onSelectFrame('module-e')}
                      >
                        Apply Governance Controls (Mod E)
                      </button>
                      <button
                        type="button"
                        className="btn-secondary-instrument"
                        onClick={() => onSelectFrame('module-b')}
                      >
                        Audit Unit Economics (Mod B)
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Strategy Lenses */}
      {subnav === 'strat' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '18px' }}>
          <div className="status-callout pass" style={{ padding: '22px' }}>
            <div className="tech-kicker" style={{ marginBottom: '6px' }}>
              🏛 AI TRANSFORMATION CONSULTANCY LENS [ANALOGY // OPTIONAL MODULE E]
            </div>
            <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '17px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '10px' }}>
              {currentStage.strategyLenses.aiTransformation.opModelTitle}
            </h3>
            <p style={{ fontSize: '14px', lineHeight: 1.55, marginBottom: '14px' }}>
              <strong>[ANALOGY]:</strong> {currentStage.strategyLenses.aiTransformation.operatingModel}
            </p>
            <div className="bench-card" style={{ marginBottom: '10px', fontSize: '13px' }}>
              <strong>[CLAIM // Governance Control]:</strong> {currentStage.strategyLenses.aiTransformation.governanceControl}
            </div>
            <div style={{ fontFamily: 'var(--font-code)', fontSize: '11.5px' }}>
              <strong>Consulting Deliverable:</strong> {currentStage.strategyLenses.aiTransformation.deliverableArtifact}
            </div>
          </div>

          <div className="status-callout info" style={{ padding: '22px' }}>
            <div className="tech-kicker" style={{ marginBottom: '6px' }}>
              🚀 STARTUP &amp; MICRO-SAAS LENS [ANALOGY // OPTIONAL MODULE B]
            </div>
            <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '17px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '10px' }}>
              {currentStage.strategyLenses.microSaas.wedgeTitle}
            </h3>
            <p style={{ fontSize: '14px', lineHeight: 1.55, marginBottom: '14px' }}>
              <strong>[ANALOGY]:</strong> {currentStage.strategyLenses.microSaas.wedgeIdea}
            </p>
            <div className="bench-card" style={{ fontSize: '13px' }}>
              <strong>[CLAIM // Unit Economics Heuristic]:</strong> {currentStage.strategyLenses.microSaas.unitEconomicsRule}
            </div>
          </div>
        </div>
      )}

      {/* Epistemic Claim Ledger & Basis */}
      {subnav === 'ledger' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="bench-panel">
            <div className="tech-kicker" style={{ color: 'var(--accent)', marginBottom: '6px' }}>
              EPISTEMIC HONESTY DISCLOSURE // WHAT THIS DESIGN IS AND IS NOT EVIDENCE-BASED ON
            </div>
            <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '17px', fontWeight: 700, marginBottom: '12px' }}>
              Separating Verified Engineering Facts, Learning-Science Principles &amp; UI Ergonomic Choices
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px', fontSize: '13.5px', lineHeight: 1.55 }}>
              <div className="status-callout pass">
                <strong style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                  <ShieldCheck size={15} /> WHAT IS EVIDENCE-BASED &amp; DOC-PINNED:
                </strong>
                <ul style={{ marginLeft: '16px' }}>
                  <li>
                    <strong>Official Vendor Specs (Tier 1 &amp; 2):</strong> Claude Code Hooks (`exit code 2` + `stderr`),
                    `CLAUDE.md` 200-line target, `.claude/skills`, `.claude/agents`, `karpathy/autoresearch`, and OWASP
                    LLM01:2025 are verified against fetched upstream sources with verbatim quotes below.
                  </li>
                  <li>
                    <strong>Productive Failure Ordering:</strong> Learners encounter how the previous stage&apos;s tooling fails
                    on a concrete task (C1 + untouched `starter/` kit failing `verify.mjs --starter`) before receiving the
                    new architecture (Kapur, 2008 / 2016).
                  </li>
                  <li>
                    <strong>Observable Performance Verification:</strong> Mastery above <em>Attempted</em> requires
                    deterministic local script verification (`verify.mjs`) and written unseen-domain transfer explanations.
                  </li>
                </ul>
              </div>

              <div className="status-callout warn">
                <strong style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                  <AlertTriangle size={15} /> WHAT ARE UI ERGONOMIC CHOICES (NOT CLINICAL CLAIMS):
                </strong>
                <ul style={{ marginLeft: '16px' }}>
                  <li>
                    <strong>Focus Modes (Blitz Scan, Deep Flow, 25m Sprint Timer):</strong> Practical UI
                    progressive-disclosure and time-boxing choices to reduce visual clutter—they are <strong>not</strong>{' '}
                    clinically validated medical or neurological treatments.
                  </li>
                  <li>
                    <strong>Browser Simulators (`SIMULATED`):</strong> Interactive widgets in Tab C3 are strictly marked{' '}
                    <code>SIMULATED</code> preview/debrief aids and are capped at <em>Attempted</em>.
                  </li>
                  <li>
                    <strong>Practitioner Heuristics (`ILLUSTRATIVE` / `UNVERIFIED`):</strong> Back-of-envelope numbers
                    (`~100k` context pressure, `$4.50/run` pricing example) and paywalled standards (`ISO/IEC 42001`) are
                    explicitly labeled <code>UNVERIFIED</code> (`last_verified: null`).
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="bench-panel">
            <div className="tech-kicker" style={{ color: 'var(--text-muted)', marginBottom: '12px' }}>
              CLAIM LEDGER FOR STAGE 0{activeStageId} // SOURCE-PINNED &amp; DATED (
              {claimLedgerData.claims.filter((c) => c.stage === activeStageId).length} CLAIMS)
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {claimLedgerData.claims
                .filter((c) => c.stage === activeStageId)
                .map((c) => {
                  const badgeLabel =
                    c.status === 'UNVERIFIED'
                      ? c.tier === 3
                        ? 'PRACTITIONER HEURISTIC / ILLUSTRATIVE (UNVERIFIED)'
                        : 'UNVERIFIED (PAYWALL / AUTH GATE)'
                      : c.tier === 1
                      ? 'DOC-PINNED FACT (TIER 1 OFFICIAL)'
                      : 'PRIMARY ENGINEERING SOURCE (TIER 2)';
                  const isVerified = c.status === 'verified';
                  return (
                    <div
                      key={c.id}
                      className="bench-card"
                      style={{
                        borderColor: isVerified ? 'var(--status-pass-border)' : 'var(--status-warn-border)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '8px',
                          marginBottom: '6px',
                        }}
                      >
                        <span className={`status-pill ${isVerified ? 'pass' : 'warn'}`}>
                          {c.id} // {badgeLabel}
                        </span>
                        <span style={{ fontFamily: 'var(--font-code)', fontSize: '11px', color: 'var(--text-muted)' }}>
                          status: <strong>{c.status}</strong> | last_verified: <strong>{c.last_verified || 'null'}</strong>
                        </span>
                      </div>
                      <div style={{ fontSize: '13.5px', fontWeight: 600, marginBottom: '6px' }}>{c.claim}</div>
                      <div
                        style={{
                          fontFamily: 'var(--font-code)',
                          fontSize: '11.5px',
                          color: 'var(--status-info-fg)',
                          marginBottom: c.exact_source_quote ? '8px' : '0',
                          wordBreak: 'break-all',
                        }}
                      >
                        Source: {c.source_title} ({c.source_url})
                      </div>
                      {c.exact_source_quote && (
                        <div
                          className="bench-panel"
                          style={{
                            borderLeft: '3px solid var(--status-pass-border)',
                            padding: '8px 12px',
                            fontSize: '12px',
                            fontFamily: 'var(--font-code)',
                            color: 'var(--text-muted)',
                          }}
                        >
                          <strong>Verbatim Source Quote:</strong> &ldquo;{c.exact_source_quote}&rdquo;
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}
      </>
      )}
    </section>
  );
}
