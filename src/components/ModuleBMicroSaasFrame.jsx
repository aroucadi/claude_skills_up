import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { playSound } from './AudioSynth.js';
import { trackEvent } from '../utils/telemetry.js';

const MOM_TEST_QUESTIONS = [
  {
    id: 'MT-01',
    badQuestion:
      '"Would you pay $149/month for an AI agent that automates your compliance audits?" (Fishing for compliments / future hypotheticals)',
    goodQuestion:
      '"Walk me through the last time your team prepared a compliance packet—how many hours did it take, where did it break, and what are you paying for workarounds today?"',
    signalToExtract: 'Concrete past behavior, budget already spent, and emotional/operational pain.',
  },
  {
    id: 'MT-02',
    badQuestion: '"Do you think multi-agent orchestration is cool for your workflow?"',
    goodQuestion: '"When a bad PR or broken migration slips through today, what happens next and who gets paged?"',
    signalToExtract: 'Cost of failure (anchors value-based pricing against real downside risk).',
  },
  {
    id: 'MT-03',
    badQuestion: '"Can I add you to our beta waitlist?"',
    goodQuestion:
      '"If we verify our deterministic harness on 3 of your real redacted historical cases by Friday, will you put down a $250 pilot deposit or introduce us to your CISO?"',
    signalToExtract: 'Advancement commitment (currency: time, reputation, or cash).',
  },
];

export default function ModuleBMicroSaasFrame({ venture, onBackToWorkbench }) {
  const [interviews, setInterviews] = useState([
    {
      id: 1,
      intervieweeRole: 'VP Engineering @ Series B Fintech (Sample Log — Replace With Real Out-of-App Interview)',
      currentWorkaround: '2 senior engineers spend 6 hrs/week manually reviewing SQL migration PRs',
      quotedPain: '"Last month a migration locked the ledger table for 22 minutes."',
      commitmentGiven: 'Shared 5 redacted historical migration PRs for benchmark test',
    },
  ]);
  const [roleInput, setRoleInput] = useState('');
  const [workaroundInput, setWorkaroundInput] = useState('');
  const [painInput, setPainInput] = useState('');
  const [commitmentInput, setCommitmentInput] = useState('');

  const [hypothesis, setHypothesis] = useState({
    icp: 'Series A–C engineering teams running >30 schema/code migrations per month',
    pricePerMonthUsd: 299,
    includedVerifiedRuns: 20,
    estimatedCostPerRunUsd: 4.5,
    killCriterion:
      'If fewer than 3 of 10 interviewed leads commit a paid pilot or real historical test dataset within 14 days, KILL or PIVOT the wedge before writing orchestration code.',
  });

  const monthlyCogs = hypothesis.includedVerifiedRuns * hypothesis.estimatedCostPerRunUsd;
  const grossMarginPct =
    hypothesis.pricePerMonthUsd > 0
      ? (((hypothesis.pricePerMonthUsd - monthlyCogs) / hypothesis.pricePerMonthUsd) * 100).toFixed(1)
      : '-100.0';

  const handleAddInterview = (e) => {
    e.preventDefault();
    if (!roleInput.trim() || !painInput.trim()) return;
    playSound('seal');
    trackEvent('onboarding_step_completed', {
      step_name: 'micro_saas_interview_logged',
      role: roleInput.trim(),
    });
    setInterviews((prev) => [
      ...prev,
      {
        id: Date.now(),
        intervieweeRole: roleInput.trim(),
        currentWorkaround: workaroundInput.trim() || 'None stated',
        quotedPain: painInput.trim(),
        commitmentGiven: commitmentInput.trim() || 'No commitment (Warning flag)',
      },
    ]);
    setRoleInput('');
    setWorkaroundInput('');
    setPainInput('');
    setCommitmentInput('');
  };

  return (
    <section className="manual-frame" aria-labelledby="module-b-title">
      <div className="frame-spec-bar">
        <span className="frame-spec-tag">
          OPTIONAL MODULE B // AGENTIC MICRO-SAAS BUILDER &amp; MOM-TEST DISCOVERY (NORTH STAR B)
        </span>
        <span className="frame-spec-meta">OUT-OF-APP CUSTOMER DISCOVERY &amp; UNIT ECONOMICS</span>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '22px',
        }}
      >
        <div>
          <span className="status-pill info">
            SEPARATE OPTIONAL MODULE // OUT-OF-APP CUSTOMER DISCOVERY &amp; UNIT ECONOMICS
          </span>
          <h2 id="module-b-title" className="editorial-h2" style={{ marginTop: '10px' }}>
            Module B: Agentic Micro-SaaS Validation &amp; Unit Economics ({venture})
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginTop: '6px', maxWidth: '760px' }}>
            Software architecture cannot validate market demand inside a browser simulator. Use this module (`NS-B-01`,
            `NS-B-02`, `NS-B-09`) to run out-of-app customer discovery interviews, log real evidence, and set a falsifiable
            pricing &amp; kill hypothesis.
          </p>
        </div>

        <button type="button" className="btn-secondary-instrument" onClick={onBackToWorkbench}>
          ← Return to Core Engineering Workbench
        </button>
      </div>

      {/* Section 1: Mom Test Script */}
      <div className="bench-panel" style={{ marginBottom: '22px' }}>
        <div className="tech-kicker" style={{ color: 'var(--status-info-fg)', marginBottom: '12px' }}>
          STEP 1 // OUT-OF-APP CUSTOMER DISCOVERY SCRIPT (THE MOM TEST — NS-B-01) [PRACTITIONER FRAMEWORK]
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
          {MOM_TEST_QUESTIONS.map((q) => (
            <div key={q.id} className="bench-card">
              <div style={{ fontSize: '12px', color: 'var(--status-fail-fg)', marginBottom: '8px', lineHeight: 1.45 }}>
                <strong>✗ Avoid:</strong> {q.badQuestion}
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--status-pass-fg)', fontWeight: 600, marginBottom: '8px', lineHeight: 1.45 }}>
                <strong>✓ Ask Instead:</strong> {q.goodQuestion}
              </div>
              <div style={{ fontFamily: 'var(--font-code)', fontSize: '11px', color: 'var(--text-muted)' }}>
                Signal: {q.signalToExtract}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 2: Out-of-App Interview Log */}
      <div className="bench-panel" style={{ marginBottom: '22px' }}>
        <div className="tech-kicker" style={{ color: 'var(--status-info-fg)', marginBottom: '10px' }}>
          STEP 2 // CUSTOMER DISCOVERY INTERVIEW LOG ({interviews.length} RECORDED)
        </div>
        <form
          onSubmit={handleAddInterview}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', marginBottom: '14px' }}
        >
          <input
            type="text"
            className="field-input"
            placeholder="Interviewee role & company..."
            value={roleInput}
            onChange={(e) => setRoleInput(e.target.value)}
          />
          <input
            type="text"
            className="field-input"
            placeholder="Current workaround & cost..."
            value={workaroundInput}
            onChange={(e) => setWorkaroundInput(e.target.value)}
          />
          <input
            type="text"
            className="field-input"
            placeholder="Verbatim pain quote..."
            value={painInput}
            onChange={(e) => setPainInput(e.target.value)}
          />
          <input
            type="text"
            className="field-input"
            placeholder="Concrete commitment (data/deposit)..."
            value={commitmentInput}
            onChange={(e) => setCommitmentInput(e.target.value)}
          />
          <button type="submit" className="btn-primary-instrument">
            <Plus size={14} /> Log Real Interview
          </button>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {interviews.map((item) => (
            <div key={item.id} className="bench-card" style={{ padding: '11px 14px', fontSize: '12.5px' }}>
              <strong>{item.intervieweeRole}</strong> — <em>Workaround:</em> {item.currentWorkaround} |{' '}
              <em>Quote:</em> {item.quotedPain} | <strong>Commitment:</strong> {item.commitmentGiven}
            </div>
          ))}
        </div>
      </div>

      {/* Section 3: Falsifiable Pricing, Token COGS & Kill Hypothesis */}
      <div className="bench-panel" style={{ borderColor: 'var(--status-info-border)' }}>
        <div className="tech-kicker" style={{ color: 'var(--status-info-fg)', marginBottom: '12px' }}>
          STEP 3 // FALSIFIABLE PRICING, TOKEN COGS &amp; KILL HYPOTHESIS (NS-B-02, NS-B-09) [CLAIM: MULTI-AGENT ~15× CHAT TOKENS PER CLM-15]
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '16px' }}>
          <label style={{ fontSize: '12px', fontFamily: 'var(--font-code)' }}>
            Monthly Subscription Price ($):
            <input
              type="number"
              className="field-input"
              value={hypothesis.pricePerMonthUsd}
              onChange={(e) => setHypothesis((p) => ({ ...p, pricePerMonthUsd: Number(e.target.value) }))}
              style={{ marginTop: '6px' }}
            />
          </label>
          <label style={{ fontSize: '12px', fontFamily: 'var(--font-code)' }}>
            Included Verified Runs / Mo:
            <input
              type="number"
              className="field-input"
              value={hypothesis.includedVerifiedRuns}
              onChange={(e) => setHypothesis((p) => ({ ...p, includedVerifiedRuns: Number(e.target.value) }))}
              style={{ marginTop: '6px' }}
            />
          </label>
          <label style={{ fontSize: '12px', fontFamily: 'var(--font-code)' }}>
            Est. Multi-Turn Token Cost / Run ($):
            <input
              type="number"
              step="0.25"
              className="field-input"
              value={hypothesis.estimatedCostPerRunUsd}
              onChange={(e) => setHypothesis((p) => ({ ...p, estimatedCostPerRunUsd: Number(e.target.value) }))}
              style={{ marginTop: '6px' }}
            />
          </label>
        </div>

        <div
          className={`status-callout ${Number(grossMarginPct) >= 60 ? 'pass' : 'fail'}`}
          style={{
            fontFamily: 'var(--font-code)',
            fontSize: '12.5px',
            marginBottom: '12px',
          }}
        >
          <strong>Projected Max Monthly Token COGS:</strong> ${monthlyCogs.toFixed(2)} |{' '}
          <strong>Gross Margin:</strong> {grossMarginPct}%{' '}
          {Number(grossMarginPct) >= 60
            ? '✓ Meets >=60% gross margin threshold'
            : '✗ NEGATIVE / INSUFFICIENT MARGIN: Cap runs or switch to outcome-based pricing!'}
        </div>

        <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
          <strong>Pre-Registered Kill Criterion:</strong> {hypothesis.killCriterion}
        </div>
      </div>
    </section>
  );
}
