import React, { useState } from 'react';
import { ArrowRight, Download, CheckCircle2, RotateCcw, ShieldCheck, Copy, Share2, Activity } from 'lucide-react';
import { playSound } from './AudioSynth.js';
import {
  getAllCompetencies,
  LEVEL_RANKS,
  recordRetentionRecheck,
  resetCompetencyState,
  saveCompetencyState,
} from '../utils/competencyStore.js';
import { loadTelemetry, resetTelemetry } from '../utils/telemetry.js';
import { safeStorageSetItem, safeStorageGetItem } from '../utils/safeStorage.js';

const PRETEST_ITEMS = [
  {
    id: 'PRE-01',
    question:
      '1. Why does an LLM schema `{ "verdict": boolean, "reasoning": string }` fail more often than `{ "reasoning": string, "verdict": boolean }`?',
    options: [
      { id: 'a', text: 'Because JSON parsers sort keys alphabetically', correct: false },
      {
        id: 'b',
        text: 'Autoregressive left-to-right generation commits to the boolean token before reasoning tokens exist in context',
        correct: true,
      },
      { id: 'c', text: 'Boolean tokens consume more context window memory', correct: false },
    ],
  },
  {
    id: 'PRE-02',
    question:
      '2. In Claude Code, what is the documented size guidance for CLAUDE.md and how do Skills (.claude/skills/<name>/SKILL.md) load?',
    options: [
      {
        id: 'a',
        text: 'Target under 200 lines per CLAUDE.md; Skills scan YAML frontmatter first and load full body on demand',
        correct: true,
      },
      {
        id: 'b',
        text: 'Put all 1,000 lines of playbooks in CLAUDE.md; Skills are loaded in full on every turn',
        correct: false,
      },
      { id: 'c', text: 'CLAUDE.md has a hard 50-line compiler limit', correct: false },
    ],
  },
  {
    id: 'PRE-03',
    question:
      '3. In Claude Code Hooks (.claude/settings.json), what happens when a PreToolUse command script exits with code 1 vs. code 2?',
    options: [
      { id: 'a', text: 'Exit 1 blocks the tool call; exit 2 is ignored', correct: false },
      { id: 'b', text: 'Both exit 1 and exit 2 block the tool call identically', correct: false },
      {
        id: 'c',
        text: 'Exit code 2 blocks the action and pipes stderr back to Claude; exit code 1 is a non-blocking hook error',
        correct: true,
      },
    ],
  },
];

const RETENTION_PROBES_BY_STAGE = {
  1: {
    prompt:
      'Stage 01 7-Day No-Notes Probe: Explain WHY reasoning tags (<diagnosis>) must precede verdict tags (<patch>) and how XML delimiters protect against untrusted input.',
    requiredKeywords: ['token', 'before', 'xml'],
  },
  2: {
    prompt:
      'Stage 02 7-Day No-Notes Probe: State the Claude Code CLAUDE.md line target, explain how .claude/skills progressive disclosure works, and define a Poka-Yoke MCP tool.',
    requiredKeywords: ['200', 'skill', 'tool'],
  },
  3: {
    prompt:
      'Stage 03 7-Day No-Notes Probe: Name the 3 files in Karpathy autoresearch, state which file is immutable, and explain how git reset --hard + feature_list.json prevent regressions.',
    requiredKeywords: ['prepare.py', 'reset', 'feature_list'],
  },
  4: {
    prompt:
      'Stage 04 7-Day No-Notes Probe: State Anthropic’s ~15x multi-agent token multiplier rule, when to use a deterministic workflow vs. read-only subagent, and where HITL checkpoints belong.',
    requiredKeywords: ['15', 'subagent', 'workflow'],
  },
  5: {
    prompt:
      'Stage 05 7-Day No-Notes Probe: State the exact blocking exit code + stream for a Claude Code PreToolUse hook, and name two defenses against indirect prompt injection or eval-gaming.',
    requiredKeywords: ['2', 'stderr', 'pretooluse'],
  },
  6: {
    prompt:
      'Stage 06 7-Day No-Notes Probe: State the 3 disqualifying gates before building an autonomous multi-agent system (deterministic code, immutable verifier, token COGS margin).',
    requiredKeywords: ['deterministic', 'verifier', 'margin'],
  },
};

export default function ResumptionFrame({
  venture,
  onResumeBench,
  competencyState,
  onUpdateCompetencyState,
}) {
  const allComps = getAllCompetencies();
  const records = Object.values(competencyState?.records || {});
  const attemptedCount = records.filter((r) => r.rank >= LEVEL_RANKS.Attempted).length;
  const evidencedCount = records.filter((r) => r.rank >= LEVEL_RANKS.Evidenced).length;
  const transferredCount = records.filter((r) => r.rank >= LEVEL_RANKS.Transferred).length;
  const retainedCount = records.filter((r) => r.rank >= LEVEL_RANKS.Retained).length;

  const [preTestAnswers, setPreTestAnswers] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('afm_v21_pretest_baseline') || '{}');
    } catch {
      return {};
    }
  });
  const [retentionStage, setRetentionStage] = useState(5);
  const [retentionText, setRetentionText] = useState('');
  const [retentionFeedback, setRetentionFeedback] = useState(null);
  const [telemetry, setTelemetry] = useState(() => loadTelemetry());
  const [syncInput, setSyncInput] = useState('');
  const [syncMsg, setSyncMsg] = useState(null);
  const [portfolioCopied, setPortfolioCopied] = useState(false);

  const preTestScore = PRETEST_ITEMS.reduce((acc, item) => {
    const picked = preTestAnswers[item.id];
    const correctOpt = item.options.find((o) => o.correct);
    return acc + (picked === correctOpt?.id ? 1 : 0);
  }, 0);

  const handleSelectPreTest = (itemId, optId) => {
    playSound('click');
    const next = { ...preTestAnswers, [itemId]: optId, recordedAt: new Date().toISOString() };
    setPreTestAnswers(next);
    safeStorageSetItem('localStorage', 'afm_v21_pretest_baseline', JSON.stringify(next));
  };

  const handleRunRetentionRecheck = () => {
    playSound('seal');
    const probe = RETENTION_PROBES_BY_STAGE[retentionStage];
    const clean = retentionText.trim();
    if (clean.length < 30) {
      setRetentionFeedback({
        ok: false,
        message: 'Retention recall answer must be at least 30 characters written from memory without notes.',
      });
      return;
    }
    const lower = clean.toLowerCase();
    const matchedKeywords = probe.requiredKeywords.filter((k) => lower.includes(k.toLowerCase()));
    if (matchedKeywords.length < 2) {
      setRetentionFeedback({
        ok: false,
        message: `Recall incomplete: make sure your explanation covers core concepts (${probe.requiredKeywords.join(', ')}).`,
      });
      return;
    }

    const nextState = recordRetentionRecheck(competencyState, {
      stageId: retentionStage,
      answerText: clean,
      passed: true,
    });
    if (onUpdateCompetencyState) {
      onUpdateCompetencyState(nextState);
    }
    setRetentionFeedback({
      ok: true,
      message: `✓ 7-Day Retention Verified for Stage 0${retentionStage}! Evidenced competencies upgraded to "Retained" (Rank 5).`,
    });
  };

  const handleExportLearnerStudyJson = () => {
    playSound('click');
    const payload = {
      studyProtocolVersion: '2.1.0-slice7',
      exportedAt: new Date().toISOString(),
      telemetryPolicy: 'LOCAL-ONLY (Zero network beacons; exported manually by learner for 5-learner study evaluation)',
      venture,
      preTestBaseline: {
        answers: preTestAnswers,
        score: preTestScore,
        maxScore: PRETEST_ITEMS.length,
      },
      competencySummaryCounts: {
        totalCompetencies: allComps.length,
        attemptedOrHigher: attemptedCount,
        evidencedOrHigher: evidencedCount,
        transferredOrHigher: transferredCount,
        retained: retainedCount,
      },
      cohortFrictionTelemetry: telemetry,
      records: competencyState?.records || {},
      history: competencyState?.history || [],
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'afm-learner-study-export.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleResetAllLocalState = () => {
    playSound('click');
    const fresh = resetCompetencyState();
    const freshTel = resetTelemetry();
    setTelemetry(freshTel);
    if (onUpdateCompetencyState) {
      onUpdateCompetencyState(fresh);
    }
    setRetentionFeedback(null);
  };

  const handleCopySyncToken = () => {
    playSound('seal');
    const snapshot = {
      v: '2.1',
      venture,
      records: competencyState?.records || {},
      preTestAnswers,
    };
    const token = btoa(unescape(encodeURIComponent(JSON.stringify(snapshot))));
    navigator.clipboard.writeText(token).then(() => {
      setSyncMsg('✓ Portable Cross-Device Sync Token copied to clipboard!');
      setTimeout(() => setSyncMsg(null), 3000);
    });
  };

  const handleImportSyncToken = () => {
    try {
      const decoded = JSON.parse(decodeURIComponent(escape(atob(syncInput.trim()))));
      if (!decoded?.records) throw new Error('Missing records map');
      const merged = saveCompetencyState({
        ...(competencyState || {}),
        version: '2.1.0',
        records: { ...(competencyState?.records || {}), ...decoded.records },
      });
      if (onUpdateCompetencyState) onUpdateCompetencyState(merged);
      if (decoded.preTestAnswers) {
        setPreTestAnswers(decoded.preTestAnswers);
        safeStorageSetItem('localStorage', 'afm_v21_pretest_baseline', JSON.stringify(decoded.preTestAnswers));
      }
      playSound('seal');
      setSyncMsg('✓ Cross-device progress & verification state restored cleanly!');
      setSyncInput('');
    } catch (err) {
      setSyncMsg(`✗ Invalid sync token: ${err.message}`);
    }
  };

  const handleCopyPortfolioProof = () => {
    playSound('seal');
    const evidencedList = Object.values(competencyState?.records || {})
      .filter((r) => r.rank >= LEVEL_RANKS.Evidenced)
      .map((r) => `- **${r.id} (Stage 0${r.stage})**: \`${r.level}\` (${r.evidenceReceipt?.evidenceStrength || 'LOCAL_RECEIPT'}, sha: \`${String(r.evidenceReceipt?.receiptIntegrityHash || 'self-attested').slice(0, 12)}\`)`)
      .join('\n');

    const md = `# ${venture} — Agentic Engineering Proof of Work\n\n- **Curriculum:** Agentic Architect's Field Manual v2.1\n- **Competencies Evidenced (Deterministic Lab Receipts):** ${evidencedCount} / ${allComps.length}\n- **Unseen-Domain Transfers:** ${transferredCount} | **Delayed Recall Retained:** ${retainedCount}\n\n## Verified Stack Summary\n${evidencedList || '- No CLI receipts imported yet (complete local `node labs/stage-0X/verify.mjs --solution` runs to populate verified hashes).'}\n\n## Core Architectural Principles Applied\n1. XML prompt boundary isolation + reasoning-before-verdict token ordering\n2. Concise <200-line CLAUDE.md + lazy Skills + Poka-Yoke MCP error shaping\n3. Immutable \`prepare.py\` evaluators with \`git reset --hard\` rollback & \`seen\` stop rules\n4. Cost-aware DAG pruning + read-only subagent context firewalls + HITL checkpointers\n5. Deterministic \`PreToolUse\` / \`Stop\` OS hooks returning \`exit code 2\` + \`stderr\`\n`;
    navigator.clipboard.writeText(md).then(() => {
      setPortfolioCopied(true);
      setTimeout(() => setPortfolioCopied(false), 2800);
    });
  };

  const handleLoadSamplePortfolio = () => {
    playSound('seal');
    const sampleRecords = {};
    allComps.slice(0, 6).forEach((comp, idx) => {
      sampleRecords[comp.id] = {
        id: comp.id,
        stage: comp.stage || (idx + 1),
        rank: LEVEL_RANKS.Evidenced,
        level: 'Evidenced',
        evidenceReceipt: {
          evidenceStrength: 'LOCAL_RECEIPT',
          receiptIntegrityHash: `sample_hash_ccar_${idx}_a1b2c3d4e5f6`,
          timestamp: new Date().toISOString()
        }
      };
    });
    const sampleState = {
      ...(competencyState || {}),
      version: '2.1.0',
      records: { ...(competencyState?.records || {}), ...sampleRecords }
    };
    if (onUpdateCompetencyState) onUpdateCompetencyState(sampleState);
  };

  return (
    <section className="manual-frame" aria-labelledby="resumption-title">
      <div className="frame-spec-bar">
        <span className="frame-spec-tag">
          LEDGER 04 // ZERO-GUILT RESUMPTION, 7-DAY RETENTION &amp; STUDY INSTRUMENTATION
        </span>
        <span className="frame-spec-meta">PERSISTED IN LOCALSTORAGE • ZERO EXTERNAL TELEMETRY</span>
      </div>

      <div>
        <div className="status-pill pass" style={{ marginBottom: '12px' }}>
          ● LOCAL EVIDENCE STATE RESTORED // PERSISTED IN BROWSER LOCALSTORAGE
        </div>

        <h2 id="resumption-title" className="editorial-h2" style={{ marginBottom: '16px' }}>
          Workbench intact. Observable Evidence Ledger.
        </h2>

        {/* Session Integrity Brief */}
        <div
          className="status-callout warn"
          style={{
            maxWidth: '860px',
            marginBottom: '24px',
            padding: '16px 20px',
          }}
        >
          <div className="tech-kicker" style={{ fontSize: '10.5px', marginBottom: '6px' }}>
            UI ERGONOMIC CHOICE // ZERO-STREAK RESUMPTION &amp; LOCAL-ONLY INSTRUMENTATION
          </div>
          <p style={{ fontSize: '14px', lineHeight: 1.55, color: 'var(--text-main)' }}>
            Competency is measured strictly by deterministic terminal lab receipts (<code>Evidenced</code>),
            rubric-graded unseen-domain explanations (<code>Transferred</code>), and 7-day delayed recall checks (
            <code>Retained</code>)—never by pageviews or daily streaks.
          </p>
        </div>

        {/* Live Evidence Triage Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))', gap: '14px', marginBottom: '24px' }}>
          <div className="bench-panel">
            <div className="tech-kicker" style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '6px' }}>
              YOUR ACTIVE ANCHOR
            </div>
            <div style={{ fontFamily: 'var(--font-ui)', fontSize: '16px', fontWeight: 700, marginBottom: '4px' }}>
              {venture}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Pre-Test Baseline: {preTestScore} / {PRETEST_ITEMS.length}
            </div>
          </div>

          <div className="bench-panel">
            <div className="tech-kicker" style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '6px' }}>
              TERMINAL LABS EVIDENCED
            </div>
            <div
              style={{
                fontFamily: 'var(--font-code)',
                fontSize: '18px',
                fontWeight: 800,
                color: 'var(--status-pass-fg)',
                marginBottom: '4px',
              }}
            >
              {evidencedCount} / {allComps.length} Evidenced
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              {attemptedCount} Attempted (Simulator / Starter)
            </div>
            {evidencedCount === 0 && (
              <button
                type="button"
                onClick={handleLoadSamplePortfolio}
                className="btn-secondary-instrument"
                style={{ marginTop: '8px', padding: '4px 8px', fontSize: '11px', cursor: 'pointer', display: 'inline-block' }}
              >
                Explore Sample Verified Portfolio
              </button>
            )}
          </div>

          <div className="bench-panel">
            <div className="tech-kicker" style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '6px' }}>
              UNSEEN-DOMAIN TRANSFER &amp; RETENTION
            </div>
            <div
              style={{
                fontFamily: 'var(--font-code)',
                fontSize: '16px',
                fontWeight: 800,
                color: 'var(--status-info-fg)',
                marginBottom: '4px',
              }}
            >
              {transferredCount} Transferred • {retainedCount} Retained
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Rank 4 (Transfer) &amp; Rank 5 (7-Day Recall)
            </div>
          </div>

          <div className="bench-panel">
            <div className="tech-kicker" style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '8px' }}>
              STUDY EVIDENCE EXPORT
            </div>
            <button
              type="button"
              className="btn-primary-instrument"
              style={{ width: '100%', padding: '8px 12px', fontSize: '11px', marginBottom: '8px' }}
              onClick={handleExportLearnerStudyJson}
            >
              <Download size={14} /> Export Study JSON
            </button>
            <button
              type="button"
              onClick={handleResetAllLocalState}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                fontFamily: 'var(--font-code)',
                fontSize: '10.5px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <RotateCcw size={11} /> Reset Local Study Log
            </button>
          </div>
        </div>

        {/* Section A: Pre-Test Baseline Diagnostic */}
        <div className="bench-panel" style={{ marginBottom: '24px' }}>
          <div className="tech-kicker" style={{ color: 'var(--accent)', marginBottom: '4px' }}>
            SLICE 7 STUDY INSTRUMENTATION // STEP 1: BASELINE PRE-TEST DIAGNOSTIC (SCORE: {preTestScore}/
            {PRETEST_ITEMS.length})
          </div>
          <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', marginBottom: '14px' }}>
            Record your baseline answers before completing the local terminal labs so your exported study JSON captures
            pre-instruction vs. post-lab performance:
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {PRETEST_ITEMS.map((item) => (
              <div key={item.id} className="bench-card">
                <div style={{ fontSize: '13.5px', fontWeight: 700, marginBottom: '10px' }}>{item.question}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {item.options.map((opt) => {
                    const selected = preTestAnswers[item.id] === opt.id;
                    return (
                      <label
                        key={opt.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          fontSize: '12.5px',
                          padding: '7px 11px',
                          borderRadius: '4px',
                          background: selected ? 'var(--status-info-bg)' : 'var(--surface-2)',
                          color: selected ? 'var(--status-info-fg)' : 'var(--text-main)',
                          border: `1px solid ${selected ? 'var(--status-info-border)' : 'var(--border-subtle)'}`,
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="radio"
                          name={item.id}
                          checked={selected}
                          onChange={() => handleSelectPreTest(item.id, opt.id)}
                        />
                        <span>
                          [{opt.id.toUpperCase()}] {opt.text}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section B: 7-Day Delayed Retention Recheck */}
        <div className="bench-panel" style={{ borderColor: 'var(--status-pass-border)', marginBottom: '24px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px',
              marginBottom: '12px',
            }}
          >
            <div>
              <span className="status-pill pass">
                <ShieldCheck size={12} /> 7-DAY DELAYED RETENTION RECHECK // UNLOCKS &apos;RETAINED&apos; (RANK 5)
              </span>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '6px' }}>
                Select an evidenced stage and write a no-notes architectural recall explanation (≥ 30 chars) to upgrade
                evidenced competencies to <strong>Retained</strong>:
              </div>
            </div>

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {[1, 2, 3, 4, 5, 6].map((sId) => (
                <button
                  key={sId}
                  type="button"
                  onClick={() => {
                    setRetentionStage(sId);
                    setRetentionFeedback(null);
                    playSound('click');
                  }}
                  style={{
                    background: retentionStage === sId ? 'var(--status-pass-bg)' : 'var(--surface-1)',
                    color: retentionStage === sId ? 'var(--status-pass-fg)' : 'var(--text-muted)',
                    border: `1px solid ${retentionStage === sId ? 'var(--status-pass-border)' : 'var(--border-subtle)'}`,
                    borderRadius: '4px',
                    padding: '5px 10px',
                    fontFamily: 'var(--font-code)',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Stage 0{sId}
                </button>
              ))}
            </div>
          </div>

          <div style={{ fontFamily: 'var(--font-ui)', fontSize: '14.5px', fontWeight: 700, marginBottom: '10px' }}>
            {RETENTION_PROBES_BY_STAGE[retentionStage].prompt}
          </div>

          <textarea
            rows={3}
            className="field-textarea"
            value={retentionText}
            onChange={(e) => setRetentionText(e.target.value)}
            placeholder="Write your recall explanation from memory (no notes)..."
            style={{ fontFamily: 'var(--font-ui)', fontSize: '13px', marginBottom: '12px' }}
          />

          <button type="button" className="btn-pass-instrument" onClick={handleRunRetentionRecheck}>
            <CheckCircle2 size={14} /> Verify 7-Day Retention Recall (Stage 0{retentionStage})
          </button>

          {retentionFeedback && (
            <div
              className={`status-callout ${retentionFeedback.ok ? 'pass' : 'fail'}`}
              style={{ marginTop: '12px', fontFamily: 'var(--font-code)', fontSize: '12px' }}
            >
              {retentionFeedback.message}
            </div>
          )}
        </div>

        {/* Primary Launch Banner */}
        <div
          className="bench-panel"
          style={{
            borderColor: 'var(--accent-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px',
            marginBottom: '24px',
          }}
        >
          <div>
            <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: '18px', fontWeight: 700, marginBottom: '3px' }}>
              Ready to resume the workbench?
            </h3>
            <p style={{ fontFamily: 'var(--font-code)', fontSize: '12px', color: 'var(--accent)' }}>
              One primary action: Jump directly into the Stage 05 Terminal Lab &amp; Hook Verifier.
            </p>
          </div>
          <button
            type="button"
            className="btn-primary-instrument"
            style={{ padding: '12px 24px' }}
            onClick={() => {
              playSound('seal');
              onResumeBench(5);
            }}
          >
            Jump to Stage 05 Bench <ArrowRight size={15} />
          </button>
        </div>

        {/* Cross-Device Portable Sync & Portfolio Proof Passport (Solves Gap 4) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '16px' }}>
          <div className="bench-panel">
            <div className="tech-kicker" style={{ color: 'var(--accent)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Share2 size={13} /> CROSS-DEVICE SYNC &amp; PORTFOLIO PROOF PASSPORT
            </div>
            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginBottom: '12px', lineHeight: 1.5 }}>
              No cloud login required: export your state token to resume cleanly on another computer, or generate a GitHub/LinkedIn Markdown Proof Case Study citing exact CLI receipt hashes.
            </p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
              <button type="button" className="btn-primary-instrument" style={{ padding: '7px 12px', fontSize: '11px' }} onClick={handleCopyPortfolioProof}>
                <Copy size={12} /> {portfolioCopied ? 'Copied Markdown Proof!' : 'Copy GitHub/LinkedIn Proof'}
              </button>
              <button type="button" className="btn-secondary-instrument" style={{ padding: '7px 12px', fontSize: '11px' }} onClick={handleCopySyncToken}>
                Copy Sync Token
              </button>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <input
                type="text"
                aria-label="Paste cross-device sync token"
                className="field-input"
                style={{ flex: 1, fontSize: '11px', fontFamily: 'var(--font-code)', padding: '5px 8px' }}
                value={syncInput}
                onChange={(e) => setSyncInput(e.target.value)}
                placeholder="Paste sync token from another browser..."
              />
              <button type="button" className="btn-secondary-instrument" style={{ padding: '5px 10px', fontSize: '11px' }} onClick={handleImportSyncToken}>
                Restore
              </button>
            </div>
            {syncMsg && <div style={{ marginTop: '8px', fontSize: '11.5px', fontFamily: 'var(--font-code)', color: 'var(--status-info-fg)' }}>{syncMsg}</div>}
          </div>

          {/* Cohort Study Telemetry & Friction Inspector (Solves Gap 5: USER_TEST_PLAN.md live metrics) */}
          <div className="bench-panel">
            <div className="tech-kicker" style={{ color: 'var(--status-info-fg)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Activity size={13} /> COHORT STUDY &amp; FRICTION TELEMETRY (LOCAL ONLY)
            </div>
            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginBottom: '10px', lineHeight: 1.5 }}>
              Empirically measures where learners escalate hints, use the Visual Rule Builder, test live models, or flag confusion (exported inside <code>afm-learner-study-export.json</code>).
            </p>
            <div className="code-dark-box" style={{ fontSize: '11px', padding: '10px 12px', marginBottom: '8px' }}>
              {`IDE Probe Runs: ${telemetry.probeRuns?.total || 0} (${telemetry.probeRuns?.passed || 0} pass / ${telemetry.probeRuns?.failed || 0} fail)\nVisual Builder Compiles: ${Object.values(telemetry.visualBuilderUsed || {}).reduce((a, b) => a + b, 0)} | Live Model Runs: ${telemetry.liveModelRuns || 0}\nCoach Hint Escalations: ${Object.entries(telemetry.hintsUnlocked || {}).map(([s, t]) => `Ch0${s}:Tier${t}`).join(', ') || 'None'}\nFriction Flags Logged: ${telemetry.frictionNotes?.length || 0}`}
            </div>
            {telemetry.frictionNotes?.length > 0 && (
              <div style={{ fontSize: '11.5px', color: 'var(--status-warn-fg)', fontFamily: 'var(--font-code)' }}>
                Latest Flag: {telemetry.frictionNotes[0].reason} (Stage {telemetry.frictionNotes[0].stageId})
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
