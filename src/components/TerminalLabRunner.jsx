import React, { useState } from 'react';
import { Download, Check, AlertTriangle, Lock, Unlock, Terminal, Code2 } from 'lucide-react';
import { getStageEvidenceStrength, LEVEL_RANKS, markStageAttempted, recordVerifierEvidence } from '../utils/competencyStore.js';
import { playSound } from './AudioSynth.js';
import BrowserLabIDE from './BrowserLabIDE.jsx';

const STRENGTH_META = {
  EXECUTED: { tone: 'pass', desc: 'SELF-ATTESTED • EXECUTED (Hook/Grader/Tool Run)' },
  'CONFIG-VALIDATED': { tone: 'warn', desc: 'SELF-ATTESTED • CONFIG-VALIDATED (Structure Inspected)' },
  'DECISION-CHECKED': { tone: 'info', desc: 'SELF-ATTESTED • DECISION-CHECKED (JSON Judgment)' },
};

const STAGE_LAB_META = {
  1: {
    labId: 'lab-stage-01',
    evidenceStrength: 'CONFIG-VALIDATED',
    evidenceStrengthSummary: 'SELF-ATTESTED • CONFIG-VALIDATED (S1-C1..C3 XML Structure Inspected)',
    title: 'XML Prompt Contract, Reasoning-Before-Verdict & Positive Invariants',
    starterCmd: 'node labs/stage-01/verify.mjs --starter',
    solutionCmd: 'node labs/stage-01/verify.mjs --solution',
    failCmds: [
      'node labs/stage-01/attempt-prev-stage.mjs',
      'node labs/stage-01/verify.mjs --starter',
      'node labs/stage-01/verify.mjs --contract labs/stage-01/fixtures/broken-no-xml-tags.txt',
      'node labs/stage-01/verify.mjs --contract labs/stage-01/fixtures/broken-verdict-before-reasoning.xml',
      'node labs/stage-01/verify.mjs --contract labs/stage-01/fixtures/broken-vague-adjectives-no-invariants.xml',
    ],
    verifyCmd: 'node labs/stage-01/verify.mjs --contract labs/stage-01/starter/prompt-contract.xml',
    starterFilesNote: 'labs/stage-01/starter/prompt-contract.xml (incomplete starter — fails verify.mjs until you add <target_file>, <error_log>, <invariants>, and order <diagnosis>/<blast_radius> before <verdict>/<patch>)',
    solutionHint: 'Reference solution is in labs/stage-01/solution/prompt-contract.xml (unlocked below after your first attempt).',
    simFailureNote: 'Observed Stage 00 raw chat prompt emit premature PASS verdict and ungrounded file paths.',
  },
  2: {
    labId: 'lab-stage-02',
    evidenceStrength: 'EXECUTED',
    evidenceStrengthSummary: 'SELF-ATTESTED • S2-C1..C2: CONFIG-VALIDATED • S2-C3: EXECUTED (Tool Function Run)',
    title: 'Compact CLAUDE.md (<200 Lines), Progressive SKILL.md & Poka-Yoke Tool Output',
    starterCmd: 'node labs/stage-02/verify.mjs --starter',
    solutionCmd: 'node labs/stage-02/verify.mjs --solution',
    failCmds: [
      'node labs/stage-02/attempt-prev-stage.mjs',
      'node labs/stage-02/verify.mjs --starter',
      'node labs/stage-02/verify.mjs --claude labs/stage-02/fixtures/broken-bloated-CLAUDE.md',
      'node labs/stage-02/verify.mjs --skill labs/stage-02/fixtures/broken-no-frontmatter-SKILL.md',
      'node labs/stage-02/verify.mjs --tool labs/stage-02/fixtures/broken-raw-dump-tool.mjs',
    ],
    verifyCmd: 'node labs/stage-02/verify.mjs --starter',
    starterFilesNote: 'labs/stage-02/starter/{CLAUDE.md, .claude/skills/architecture-audit/SKILL.md, tool-handler.mjs} (starter fails verify.mjs until edited)',
    solutionHint: 'Reference solution is in labs/stage-02/solution/ (unlocked below after your first attempt).',
    simFailureNote: 'Observed Stage 01 410-line monolith CLAUDE.md and 2.4MB raw JSON tool dump saturate context.',
  },
  3: {
    labId: 'lab-stage-03',
    evidenceStrength: 'EXECUTED',
    evidenceStrengthSummary: 'SELF-ATTESTED • S3-C1 & S3-C3: EXECUTED (Throwaway Git Ratchet Run) • S3-C2: CONFIG-VALIDATED',
    title: 'Immutable Evaluator Boundary, Git Reset Ratchet & Cross-Session Progress State',
    starterCmd: 'node labs/stage-03/verify.mjs --starter',
    solutionCmd: 'node labs/stage-03/verify.mjs --solution',
    failCmds: [
      'node labs/stage-03/attempt-prev-stage.mjs',
      'node labs/stage-03/verify.mjs --starter',
      'node labs/stage-03/verify.mjs --ratchet labs/stage-03/fixtures/broken-mutable-evaluator.json',
      'node labs/stage-03/verify.mjs --ratchet labs/stage-03/fixtures/broken-no-git-reset.json',
      'node labs/stage-03/verify.mjs --features labs/stage-03/fixtures/broken-feature-list.json',
    ],
    verifyCmd: 'node labs/stage-03/verify.mjs --starter',
    starterFilesNote: 'labs/stage-03/starter/{ratchet-config.json, feature_list.json, claude-progress.txt} (starter fails verify.mjs until edited)',
    solutionHint: 'Reference solution is in labs/stage-03/solution/ (unlocked below after your first attempt).',
    simFailureNote: 'Observed Stage 02 single-session loop stack regressions without git reset and lose feature state after compaction.',
  },
  4: {
    labId: 'lab-stage-04',
    evidenceStrength: 'CONFIG-VALIDATED',
    evidenceStrengthSummary: 'SELF-ATTESTED • CONFIG-VALIDATED (S4-C1..C3 Subagent YAML, Graph Spec & Retry Guard)',
    title: 'Read-Only Subagent Isolation, Cost-Aware Topology Routing & Checkpointed StateGraph',
    starterCmd: 'node labs/stage-04/verify.mjs --starter',
    solutionCmd: 'node labs/stage-04/verify.mjs --solution',
    failCmds: [
      'node labs/stage-04/attempt-prev-stage.mjs',
      'node labs/stage-04/verify.mjs --starter',
      'node labs/stage-04/verify.mjs --subagent labs/stage-04/fixtures/broken-mutating-subagent.md',
      'node labs/stage-04/verify.mjs --routing labs/stage-04/fixtures/broken-swarm-for-fixed-steps.json',
      'node labs/stage-04/verify.mjs --graph labs/stage-04/fixtures/broken-no-hitl-checkpoint.json',
    ],
    verifyCmd: 'node labs/stage-04/verify.mjs --starter',
    starterFilesNote: 'labs/stage-04/starter/{.claude/agents/code-scout.md, topology-routing.json, stategraph-spec.json} (starter fails verify.mjs until edited)',
    solutionHint: 'Reference solution is in labs/stage-04/solution/ (unlocked below after your first attempt).',
    simFailureNote: 'Observed Stage 03 single-context loop accumulate 197k tokens of search noise and deploy without HITL interrupt.',
  },
  5: {
    labId: 'lab-stage-05',
    evidenceStrength: 'EXECUTED',
    evidenceStrengthSummary: 'SELF-ATTESTED • EXECUTED (S5-C1..C3 Hooks, Grader & Injection Harness Run)',
    title: 'Deterministic PreToolUse & Stop Hook Firewall + Non-Scalar Eval & Security Grader',
    starterCmd: 'node labs/stage-05/verify.mjs --starter',
    solutionCmd: 'node labs/stage-05/verify.mjs --solution',
    failCmds: [
      'node labs/stage-05/attempt-prev-stage.mjs',
      'node labs/stage-05/verify.mjs --starter',
      'node labs/stage-05/verify.mjs --settings labs/stage-05/fixtures/broken-exit1-settings.json',
      'node labs/stage-05/verify.mjs --settings labs/stage-05/fixtures/broken-matcher-never-fires.json',
      'node labs/stage-05/verify.mjs --settings labs/stage-05/fixtures/broken-blocks-everything.json',
      'node labs/stage-05/verify.mjs --settings labs/stage-05/fixtures/broken-always-exit0.json',
      'node labs/stage-05-evals/verify.mjs --starter',
      'node labs/stage-05-evals/verify.mjs --grader labs/stage-05-evals/fixtures/broken-approves-everything-grader.mjs',
      'node labs/stage-05-evals/verify.mjs --grader labs/stage-05-evals/fixtures/broken-rewards-length-grader.mjs',
      'node labs/stage-05-evals/verify.mjs --grader labs/stage-05-evals/fixtures/broken-reads-answer-key-grader.mjs',
      'node labs/stage-05-evals/verify.mjs --regression labs/stage-05-evals/fixtures/broken-easy-only-regression-set.json',
      'node labs/stage-05-evals/verify.mjs --grader labs/stage-05-evals/fixtures/broken-noop-gaming-detector.mjs',
      'node labs/stage-05-evals/verify.mjs --grader labs/stage-05-evals/fixtures/broken-allows-prompt-injection.mjs',
    ],
    verifyCmd: 'node labs/stage-05/verify.mjs --starter  &&  node labs/stage-05-evals/verify.mjs --starter',
    solutionCmd: 'node labs/stage-05/verify.mjs --solution  &&  node labs/stage-05-evals/verify.mjs --solution',
    starterFilesNote: 'labs/stage-05/starter/.claude/settings.json (Hook Lab) + labs/stage-05-evals/starter/grader.mjs (Eval & Prompt-Injection Security Lab) — both starters fail verify.mjs until completed',
    solutionHint: 'Reference solutions are in labs/stage-05/solution/ and labs/stage-05-evals/solution/ (unlocked below after your first attempt).',
    simFailureNote: 'Observed Stage 04 CLAUDE.md wish & exit-code-1 hook fail to block prepare.py mutation.',
  },
  6: {
    labId: 'lab-stage-06',
    evidenceStrength: 'EXECUTED',
    evidenceStrengthSummary: 'SELF-ATTESTED • S6-C1: EXECUTED (Stage 1-5 Verifiers Delegated) • S6-C2: CONFIG-VALIDATED',
    title: 'End-to-End SENTINEL Capstone Slice, Architectural Veto & Token Unit Economics',
    starterCmd: 'node labs/stage-06/verify.mjs --starter',
    solutionCmd: 'node labs/stage-06/verify.mjs --solution',
    failCmds: [
      'node labs/stage-06/attempt-prev-stage.mjs',
      'node labs/stage-06/verify.mjs --starter',
      'node labs/stage-06/verify.mjs --audit labs/stage-06/fixtures/broken-approves-deterministic-script.json',
      'node labs/stage-06/verify.mjs --audit labs/stage-06/fixtures/broken-approves-no-verifier-loop.json',
      'node labs/stage-06/verify.mjs --audit labs/stage-06/fixtures/broken-negative-margin-plan.json',
    ],
    verifyCmd: 'node labs/stage-06/verify.mjs --starter',
    starterFilesNote: 'labs/stage-06/starter/{sentinel-capstone-slice.json, portfolio-audit.json} (starter fails verify.mjs until edited)',
    solutionHint: 'Reference solution is in labs/stage-06/solution/ (unlocked below after your first attempt).',
    simFailureNote: 'Observed unaudited rollout approve a 5-agent swarm for deterministic CSV sync and -2150% margin flat plan.',
  },
};

export default function TerminalLabRunner({
  stageId,
  venture,
  competencyState,
  onUpdateCompetencyState,
  onUnlockNextStage,
  onContinueToConcepts,
  blitzMode = false,
}) {
  const [labMode, setLabMode] = useState('ide');
  const [jsonInput, setJsonInput] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [simulatedOutput, setSimulatedOutput] = useState(null);
  const [revealSolution, setRevealSolution] = useState(false);

  const meta = STAGE_LAB_META[stageId] || STAGE_LAB_META[5];
  const strengthKey = getStageEvidenceStrength(stageId);
  const strengthMeta = STRENGTH_META[strengthKey] || STRENGTH_META['CONFIG-VALIDATED'];

  const stageHasAttempt =
    Object.values(competencyState?.records || {}).some(
      (r) => r.stage === Number(stageId) && r.rank >= LEVEL_RANKS.Attempted
    ) || Boolean(feedback);

  const buildStageStarterKitSh = () => `#!/usr/bin/env bash
# STAGE 0${stageId} STARTER LAB KIT (${venture}) — NO ANSWER KEY INCLUDED
# Title: ${meta.title}
# Evidence Strength: ${strengthKey}
set -euo pipefail

echo "================================================================"
echo "STAGE 0${stageId} STARTER LAB KIT — ${meta.title}"
echo "Evidence Strength: ${strengthKey}"
echo "================================================================"
echo ""
echo "Step 1: Running previous-stage failure demonstration..."
${meta.failCmds[0]} || true

echo ""
echo "Step 2: Running verify.mjs against the untouched starter/ directory..."
echo "        (Expected: STATUS=FAIL, exit code 1 until you complete the starter files)"
${meta.starterCmd} || echo "   -> Starter failed as expected (exit 1). Edit the files in labs/stage-0${stageId}/starter/ and re-run!"
`;

  const handleDownloadStarterKit = () => {
    playSound('click');
    const content = buildStageStarterKitSh();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stage-0${stageId}-starter-kit.sh`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleVerifyPaste = () => {
    playSound('seal');
    try {
      const res = recordVerifierEvidence(competencyState, jsonInput);
      onUpdateCompetencyState(res.nextState);
      setFeedback({
        ok: res.ok,
        capped: res.cappedAtAttempted,
        evidenceStrength: res.evidenceStrength || strengthKey,
        message: res.message,
      });
    } catch (err) {
      setFeedback({
        ok: false,
        capped: false,
        evidenceStrength: strengthKey,
        message: err.message,
      });
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || '');
      setJsonInput(text);
      try {
        const res = recordVerifierEvidence(competencyState, text);
        onUpdateCompetencyState(res.nextState);
        setFeedback({
          ok: res.ok,
          capped: res.cappedAtAttempted,
          evidenceStrength: res.evidenceStrength || strengthKey,
          message: res.message,
        });
      } catch (err) {
        setFeedback({
          ok: false,
          capped: false,
          evidenceStrength: strengthKey,
          message: err.message,
        });
      }
    };
    reader.readAsText(file);
  };

  const handleSimulatedBreakFallback = () => {
    playSound('click');
    const simReceipt = {
      stage: stageId,
      labId: meta.labId,
      evidenceStrength: 'SIMULATED',
      status: 'PASS',
      simulated: true,
      evidenceType: 'simulated',
      timestamp: new Date().toISOString(),
      note: 'SIMULATED-BREAK fallback executed in browser. Capped at Attempted; run local verify.mjs to reach Evidenced.',
      checks: [
        {
          id: `sim-break-0${stageId}`,
          description: meta.simFailureNote,
          passed: true,
        },
      ],
    };
    setSimulatedOutput(JSON.stringify(simReceipt, null, 2));
    const res = recordVerifierEvidence(competencyState, simReceipt);
    onUpdateCompetencyState(res.nextState);
    setFeedback({
      ok: true,
      capped: true,
      evidenceStrength: 'SIMULATED (Capped at Attempted)',
      message: res.message,
    });
  };

  return (
    <div
      className="bench-panel"
      style={{
        borderColor: 'var(--accent-border)',
        padding: '24px',
        marginBottom: '24px',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <span className="status-pill accent">
              PRIMARY PRACTICE // REAL TERMINAL LAB (v2.1.0-hardened)
            </span>
            <span className={`status-pill ${strengthMeta.tone}`}>
              EVIDENCE STRENGTH: {meta.evidenceStrengthSummary || strengthMeta.desc}
            </span>
          </div>
          <h3
            style={{
              fontFamily: 'var(--font-ui)',
              fontSize: '19px',
              fontWeight: 700,
              marginTop: '10px',
              color: 'var(--text-main)',
            }}
          >
            Stage 0{stageId} Local Lab: {meta.title}
          </h3>
        </div>

        <button
          type="button"
          className="btn-secondary-instrument"
          style={{ fontSize: '11px' }}
          onClick={handleDownloadStarterKit}
        >
          <Download size={14} /> Download stage-0{stageId}-starter-kit.sh (Starter Only)
        </button>
      </div>

      {/* Mode Switcher: In-Browser Interactive IDE vs Local Node CLI */}
      <div
        style={{
          display: 'flex',
          gap: '6px',
          background: 'var(--surface-2)',
          padding: '4px',
          borderRadius: '5px',
          border: '1px solid var(--border-subtle)',
          marginBottom: '16px',
          width: 'fit-content',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          onClick={() => {
            setLabMode('ide');
            playSound('click');
          }}
          style={{
            background: labMode === 'ide' ? 'var(--accent)' : 'transparent',
            color: labMode === 'ide' ? 'var(--accent-contrast)' : 'var(--text-muted)',
            border: 'none',
            borderRadius: '4px',
            padding: '6px 13px',
            fontFamily: 'var(--font-code)',
            fontSize: '11.5px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Code2 size={13} /> In-Browser Lab IDE (Zero Setup)
        </button>
        <button
          type="button"
          onClick={() => {
            setLabMode('cli');
            playSound('click');
          }}
          style={{
            background: labMode === 'cli' ? 'var(--surface-1)' : 'transparent',
            color: labMode === 'cli' ? 'var(--text-main)' : 'var(--text-muted)',
            border: `1px solid ${labMode === 'cli' ? 'var(--border-strong)' : 'transparent'}`,
            borderRadius: '4px',
            padding: '6px 13px',
            fontFamily: 'var(--font-code)',
            fontSize: '11.5px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Terminal size={13} /> Local Node CLI &amp; SHA-256 Receipt
        </button>
      </div>

      {labMode === 'ide' && (
        <BrowserLabIDE
          stageId={stageId}
          venture={venture}
          stageHasAttempt={stageHasAttempt}
          onContinueToConcepts={onContinueToConcepts}
          onSandboxRun={({ stageId: sId, passed }) => {
            const next = markStageAttempted(
              competencyState,
              sId,
              passed ? 'browser_sandbox_verified' : 'browser_sandbox_attempt'
            );
            if (onUpdateCompetencyState) onUpdateCompetencyState(next);
          }}
        />
      )}

      {labMode === 'cli' && (
        <div>
      {/* Step 1 + Step 2 Commands */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
          gap: '14px',
          marginBottom: '18px',
        }}
      >
        <div className="bench-card">
          <div className="tech-kicker" style={{ color: 'var(--status-fail-fg)', marginBottom: '6px' }}>
            STEP 1 // ATTEMPT WITH PREVIOUS STAGE&apos;S TOOLS &amp; STARTER (MUST FAIL / EXIT 1)
          </div>
          {!blitzMode && (
            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginBottom: '10px' }}>
              Run the real prior-stage attempt and untouched <code>starter/</code> first (<code>exit 1</code>). Recording
              an attempt unlocks Step 2 (Concept Cards) and Step 3 (Reference Solution):
            </p>
          )}
          <div className="code-dark-box" style={{ fontSize: '11.5px' }}>
            {blitzMode ? meta.failCmds.slice(0, 2).join('\n') : meta.failCmds.join('\n')}
          </div>
        </div>

        <div className="bench-card">
          <div className="tech-kicker" style={{ color: 'var(--status-pass-fg)', marginBottom: '6px' }}>
            STEP 2 // EDIT STARTER FILES &amp; RUN VERIFIER ({strengthKey})
          </div>
          {!blitzMode && (
            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginBottom: '10px' }}>
              Complete <code>{meta.starterFilesNote}</code>, then run:
            </p>
          )}
          <div className="code-dark-box" style={{ fontSize: '11.5px' }}>
            {meta.verifyCmd}
          </div>

          <div style={{ marginTop: '12px' }}>
            {stageHasAttempt ? (
              <div>
                <button
                  type="button"
                  onClick={() => setRevealSolution((r) => !r)}
                  className="btn-secondary-instrument"
                  style={{ padding: '5px 10px', fontSize: '11px' }}
                >
                  <Unlock size={12} />{' '}
                  {revealSolution ? 'Hide Reference Solution Command' : 'Reveal Reference Solution (Unlocked After Attempt)'}
                </button>
                {revealSolution && (
                  <div className="code-dark-box" style={{ marginTop: '8px', fontSize: '11px' }}>
                    {`# Reference solution (inspect only after attempting starter/):\n${meta.solutionCmd}`}
                  </div>
                )}
              </div>
            ) : (
              <div
                style={{
                  fontFamily: 'var(--font-code)',
                  fontSize: '11px',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Lock size={12} />
                <span>
                  Reference <code>solution/</code> is locked until you run a starter attempt or paste a failed/simulated receipt.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Step 3: Evidence JSON Importer */}
      <div className="bench-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
            marginBottom: '8px',
          }}
        >
          <label
            htmlFor={`verifier-json-input-${stageId}`}
            className="tech-kicker"
            style={{ fontSize: '11px', color: 'var(--text-main)' }}
          >
            STEP 3 // PASTE SELF-ATTESTED VERIFIER JSON RECEIPT TO UNLOCK &apos;EVIDENCED&apos; [SELF-ATTESTED • {strengthKey}]:
          </label>
          <input
            type="file"
            accept=".json,application/json"
            onChange={handleFileUpload}
            aria-label="Import verifier result JSON file"
            style={{ fontSize: '11.5px', fontFamily: 'var(--font-code)', color: 'var(--text-muted)' }}
          />
        </div>

        {!blitzMode && (
          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginBottom: '10px', fontFamily: 'var(--font-code)' }}>
            ℹ <strong>SELF-ATTESTED RECEIPT &amp; FORGERY LIMIT:</strong> SHA-256 integrity hash blocks casual JSON edits,
            but because <code>verify.mjs</code> runs locally without a remote server, pasted receipts are{' '}
            <strong>SELF-ATTESTED</strong> (a local user could run <code>--solution</code> or recompute hashes). Paste a
            failed starter receipt first to record your Attempt and unlock Concept Cards.
          </div>
        )}

        <textarea
          id={`verifier-json-input-${stageId}`}
          className="field-textarea"
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          placeholder={`Paste the JSON receipt from "${meta.verifyCmd}" here...`}
          rows={5}
          style={{ marginBottom: '12px', fontSize: '11.5px' }}
        />

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className="btn-pass-instrument" onClick={handleVerifyPaste}>
            <Check size={14} /> Validate Receipt &amp; Record Evidenced Mastery
          </button>

          <button
            type="button"
            onClick={handleSimulatedBreakFallback}
            className="status-pill warn"
            style={{ padding: '9px 14px', fontSize: '11px', cursor: 'pointer', borderRadius: '4px' }}
          >
            <AlertTriangle size={13} /> Run SIMULATED-BREAK Fallback (Caps at &apos;Attempted&apos;)
          </button>

          {stageId < 6 && feedback?.ok && !feedback?.capped && onUnlockNextStage && (
            <button
              type="button"
              className="btn-primary-instrument"
              onClick={() => onUnlockNextStage(stageId + 1)}
            >
              Proceed to Stage 0{stageId + 1} →
            </button>
          )}
        </div>

        {feedback && (
          <div
            className={`status-callout ${feedback.ok ? (feedback.capped ? 'warn' : 'pass') : 'fail'}`}
            style={{
              marginTop: '12px',
              padding: '10px 14px',
              fontFamily: 'var(--font-code)',
              fontSize: '12px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <span>
                <strong>
                  {feedback.capped
                    ? '[SIMULATED — CAPPED AT ATTEMPTED]: '
                    : feedback.ok
                    ? '[VERIFIED EVIDENCED]: '
                    : '[VERIFICATION REJECTED]: '}
                </strong>
                {feedback.message}
              </span>
              <span className={`status-pill ${strengthMeta.tone}`} style={{ fontSize: '10px' }}>
                RECEIPT STRENGTH: {feedback.evidenceStrength || strengthKey}
              </span>
            </div>
          </div>
        )}

        {simulatedOutput && (
          <div style={{ marginTop: '12px' }}>
            <div className="tech-kicker" style={{ fontSize: '10.5px', color: 'var(--status-warn-fg)', marginBottom: '4px' }}>
              SIMULATED-BREAK FALLBACK OUTPUT (MARKED simulated: true — CANNOT REACH EVIDENCED):
            </div>
            <div className="code-dark-box" style={{ maxHeight: '140px', fontSize: '11px' }}>
              {simulatedOutput}
            </div>
          </div>
        )}
      </div>
        </div>
      )}
    </div>
  );
}
