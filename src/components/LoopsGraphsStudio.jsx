import React, { useState } from 'react';
import {
  Scissors,
  GitBranch,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  Cpu,
  Code2,
  Play,
  ArrowRight,
  Lock,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { playSound } from './AudioSynth.js';

const STUDIO_TABS = [
  { id: 'dag', label: '1. Cut Empty Arrows (31m → 17m)' },
  { id: 'loop', label: '2. Stop Conditions (seen / dry == 2)' },
  { id: 'evidence', label: '3. Evidence & Unit Repair' },
  { id: 'gates', label: '4. Reversibility Lanes' },
];

const INITIAL_NODES = [
  {
    id: 'research',
    title: 'source_researcher',
    durationMin: 9,
    job: 'Find one primary source per claim',
    inSpec: '{ topic, source_type }',
    outSpec: '{ claim, url, quote }',
    failsAs: 'no_primary_source',
    needsModel: true,
    defaultEngine: 'model',
    modelWhy: 'Judges primary-source relevance and extracts exact supporting quote.',
    codeTrap: 'Pure keyword regex misses paraphrased primary evidence.',
  },
  {
    id: 'check_repo',
    title: 'repo_auditor',
    durationMin: 8,
    job: 'Read existing implementation & tests',
    inSpec: '{ repo_path, symbol }',
    outSpec: '{ callers, test_status }',
    failsAs: 'symbol_not_found',
    needsModel: true,
    defaultEngine: 'model',
    modelWhy: 'Summarizes complex call graphs & invariant violations concisely.',
    codeTrap: 'AST walk alone returns 2MB unranked call lists.',
  },
  {
    id: 'pull_pricing',
    title: 'pricing_normalizer',
    durationMin: 7,
    job: 'Fetch Stripe tiers, dedup & sort SKUs',
    inSpec: '{ sku_ids[] }',
    outSpec: '{ sorted_rates[] }',
    failsAs: 'stripe_rate_limit',
    needsModel: false,
    defaultEngine: 'model',
    modelWhy: 'Antipattern: running deterministic list sorting through an LLM wastes money and introduces hallucinations.',
    codeTrap: 'Optimal: merging, deduplicating, sorting, and joining records have ONE right answer -> run deterministic code!',
  },
  {
    id: 'write_report',
    title: 'report_synthesizer',
    durationMin: 7,
    job: 'Synthesize verified findings + pricing diff',
    inSpec: '{ claims[], callers, sorted_rates[] }',
    outSpec: '{ memo_md, citations[] }',
    failsAs: 'missing_required_citation',
    needsModel: true,
    defaultEngine: 'model',
    modelWhy: 'Synthesizes full merged set once fan-out completes.',
    codeTrap: 'Needs coherent narrative synthesis across joined streams.',
  },
];

const EVIDENCE_ITEMS = [
  {
    id: 'ev-1',
    signal: 'Unit + integration tests exit 0 against temp clone',
    tier: 'STRONG',
    why: 'A deterministic program verified the behavior directly without trusting model prose.',
  },
  {
    id: 'ev-2',
    signal: 'Output strictly matches JSON/XML schema contract',
    tier: 'STRONG',
    why: 'Structural parser can fail deterministically on malformed or reordered fields.',
  },
  {
    id: 'ev-3',
    signal: 'Git diff stays strictly inside allowed scope paths',
    tier: 'STRONG',
    why: 'Prevents scope creep and silent test/evaluator tampering.',
  },
  {
    id: 'ev-4',
    signal: 'Cited primary URL contains the verbatim quoted claim',
    tier: 'MEDIUM',
    why: 'Cross-checks attribution, though business logic still needs execution.',
  },
  {
    id: 'ev-5',
    signal: 'A second reviewer agent says "Code looks clean!"',
    tier: 'WEAK',
    why: 'One model grading another model’s homework sounds polite and misses subtle bugs.',
  },
  {
    id: 'ev-6',
    signal: 'Model confidence = 0.96 & zero errors thrown in empty log',
    tier: 'NOISE',
    why: 'LETHAL TRAP: An empty error log means nothing was reported—NOT that nothing went wrong. Loops treat silence as success until budget hits $0.',
  },
];

export default function LoopsGraphsStudio({ onOpenStage }) {
  const [tab, setTab] = useState('dag');

  // Tab 1: Arrow cutter & Model vs Code
  const [cutResearchToRepo, setCutResearchToRepo] = useState(false);
  const [cutRepoToPricing, setCutRepoToPricing] = useState(false);
  const [engines, setEngines] = useState({
    research: 'model',
    check_repo: 'model',
    pull_pricing: 'model', // intentionally naive starter so user clicks to fix to Deterministic Code!
    write_report: 'model',
  });
  const [selectedNodeId, setSelectedNodeId] = useState('pull_pricing');

  const isParallelGroup = cutResearchToRepo && cutRepoToPricing;
  const criticalMinutes = isParallelGroup
    ? Math.max(9, 8, 7) + 7 // fan-out 9m + join 7m -> 16-17m illustrative vs 31m serial
    : cutRepoToPricing
      ? 9 + Math.max(8, 7) + 7 // 24m
      : cutResearchToRepo
        ? Math.max(9, 8) + 7 + 7 // 23m
        : 9 + 8 + 7 + 7; // 31m!
  const pricingCostSaved = engines.pull_pricing === 'code';

  // Tab 2: Bounded Loop Simulator
  const [rememberRejected, setRememberRejected] = useState(true);
  const [dryStopEnabled, setDryStopEnabled] = useState(true);
  const [loopTrace, setLoopTrace] = useState(null);

  const simulateLoop = () => {
    playSound('seal');
    const seen = new Set();
    let dry = 0;
    let totalCost = 0;
    const rounds = [];
    const discoveries = [
      [{ key: 'null-tenant-id', accepted: true }],
      [{ key: 'race-retry-idempotency', accepted: true }, { key: 'false-alarm-timeout', accepted: false }],
      rememberRejected ? [] : [{ key: 'false-alarm-timeout', accepted: false }], // rediscovers rejected dead end if forgotten!
      [],
      [],
      [{ key: 'phantom-lint-nits', accepted: false }],
    ];

    for (let round = 0; round < 6; round++) {
      const candidates = discoveries[round] || [];
      const fresh = rememberRejected
        ? candidates.filter((f) => !seen.has(f.key))
        : candidates.filter((f) => !seen.has(f.key) || !f.accepted);
      fresh.forEach((f) => seen.add(f.key));
      dry = fresh.length === 0 ? dry + 1 : 0;
      const roundCost = 0.65;
      totalCost += roundCost;
      rounds.push({
        round: round + 1,
        freshKeys: fresh.map((f) => `${f.key} (${f.accepted ? 'VALID' : 'REJECTED'})`),
        dryCount: dry,
        note:
          fresh.length === 0
            ? 'Zero novel findings this round'
            : rememberRejected
              ? `Recorded ${fresh.length} finding(s) in seen set (accepted + rejected)`
              : !rememberRejected && round === 2
                ? 'RE-DISCOVERED REJECTED DEAD END (paid twice because rejected keys were forgotten!)'
                : `Recorded ${fresh.length} finding(s)`,
      });
      if (dryStopEnabled && dry >= 2) {
        rounds.push({
          round: 'STOP',
          freshKeys: [],
          dryCount: dry,
          note: `BREAK TRIGGERED (dry == 2 after ${round + 1} rounds). Saved $${((5 - round) * roundCost).toFixed(2)} of dead budget!`,
        });
        break;
      }
    }
    setLoopTrace({ rounds, totalCost: totalCost.toFixed(2), stoppedEarly: dryStopEnabled });
  };

  // Tab 3: Evidence & Unit vs Batch
  const [selectedEvidence, setSelectedEvidence] = useState('ev-6');
  const [repairMode, setRepairMode] = useState('batch');

  // Tab 4: Reversibility vs Confidence
  const [confidenceThreshold, setConfidenceThreshold] = useState(85);
  const [policyMode, setPolicyMode] = useState('reversibility');

  const activeNode = INITIAL_NODES.find((n) => n.id === selectedNodeId) || INITIAL_NODES[2];
  const activeEv = EVIDENCE_ITEMS.find((e) => e.id === selectedEvidence) || EVIDENCE_ITEMS[5];

  return (
    <div
      className="bench-panel"
      style={{
        borderColor: 'var(--accent-border)',
        padding: '22px',
        marginBottom: '26px',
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
          paddingBottom: '14px',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
            <span className="status-pill accent">LOOPS &amp; GRAPHS ARCHITECTURE STUDIO</span>
            <span className="status-pill warn">SIMULATED LAB // ILLUSTRATIVE EXECUTION MODELS</span>
          </div>
          <h3 className="editorial-h2" style={{ marginBottom: '4px' }}>
            Stop Being the Slowest Node: Loops Inside Units, Graphs Between Them
          </h3>
          <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', maxWidth: '720px' }}>
            Interactive field manual turning the production graph &amp; loop rules into hands-on design primitives:
            cut sequential arrows that carry zero data, bound loops with rejected memory, separate noise from exit-0 proof,
            and route gates by cost of mistake—not model confidence scores.
          </p>
        </div>

        {/* Studio Tab Bar */}
        <div className="tactile-rocker" role="tablist" aria-label="Loops & Graphs Architecture Tabs">
          {STUDIO_TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setTab(t.id);
                  playSound('click');
                }}
                className={`tactile-rocker-btn ${active ? 'active' : ''}`}
                style={{
                  color: active ? 'var(--text-main)' : 'var(--text-muted)',
                }}
              >
                {active && (
                  <span className="tactile-led-pip" style={{ color: 'var(--accent)' }} />
                )}
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: DAG ARROW CUTTER */}
      {tab === 'dag' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ fontSize: '13.5px', color: 'var(--text-muted)' }}>
              <strong>Test every arrow:</strong> Name the variable that travels along it. If none does, cut the arrow and fan out in parallel (separate context per worker!).
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              <span
                className={`status-pill ${criticalMinutes <= 17 ? 'pass' : 'warn'}`}
                style={{ fontSize: '12px', fontWeight: 800 }}
              >
                WALL-CLOCK LATENCY: {criticalMinutes} MIN {criticalMinutes <= 17 ? '(PARALLELIZED!)' : '(SERIAL WAIT)'}
              </span>
              {onOpenStage && (
                <button
                  type="button"
                  className="btn-secondary-instrument"
                  style={{ padding: '5px 10px', fontSize: '10.5px' }}
                  onClick={() => onOpenStage(4)}
                >
                  Open Stage 04 Lab <ArrowRight size={11} />
                </button>
              )}
            </div>
          </div>

          {/* Interactive Arrow Controls */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '10px' }}>
            <button
              type="button"
              onClick={() => {
                setCutResearchToRepo((v) => !v);
                playSound('seal');
              }}
              className="bench-card"
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                padding: '12px 14px',
                borderColor: cutResearchToRepo ? 'var(--status-pass-border)' : 'var(--status-fail-border)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <span style={{ fontFamily: 'var(--font-code)', fontSize: '11px', fontWeight: 800 }}>
                  ARROW #1: research → check_repo
                </span>
                <span className={`status-pill ${cutResearchToRepo ? 'pass' : 'fail'}`} style={{ fontSize: '9.5px' }}>
                  {cutResearchToRepo ? '✓ CUT (PARALLEL)' : 'SERIAL BLOCK (-8m)'}
                </span>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Variable carried? <strong>NONE</strong> — `check_repo` inspects your local repo, not external sources.{' '}
                <strong style={{ color: 'var(--accent)' }}>
                  {cutResearchToRepo ? 'Click to restore naive wait' : 'Click to Cut Empty Arrow'}
                </strong>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setCutRepoToPricing((v) => !v);
                playSound('seal');
              }}
              className="bench-card"
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                padding: '12px 14px',
                borderColor: cutRepoToPricing ? 'var(--status-pass-border)' : 'var(--status-fail-border)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <span style={{ fontFamily: 'var(--font-code)', fontSize: '11px', fontWeight: 800 }}>
                  ARROW #2: check_repo → pull_pricing
                </span>
                <span className={`status-pill ${cutRepoToPricing ? 'pass' : 'fail'}`} style={{ fontSize: '9.5px' }}>
                  {cutRepoToPricing ? '✓ CUT (PARALLEL)' : 'SERIAL BLOCK (-7m)'}
                </span>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Variable carried? <strong>NONE</strong> — pricing SKUs never read repo AST!{' '}
                <strong style={{ color: 'var(--accent)' }}>
                  {cutRepoToPricing ? 'Click to restore naive wait' : 'Click to Cut Empty Arrow'}
                </strong>
              </div>
            </button>
          </div>

          {/* Live Topology Preview + 4-Line Node Contracts + Model vs Code Toggle */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '14px' }}>
            <div className="bench-card" style={{ padding: '14px' }}>
              <div className="tech-kicker" style={{ fontSize: '10px', color: 'var(--text-light)', marginBottom: '8px' }}>
                GRAPH TOPOLOGY &amp; COMPUTE ALLOCATION (CLICK ANY NODE)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {INITIAL_NODES.map((n) => {
                  const eng = engines[n.id];
                  const isOptimal = (n.needsModel && eng === 'model') || (!n.needsModel && eng === 'code');
                  const isSel = selectedNodeId === n.id;
                  return (
                    <div
                      key={n.id}
                      onClick={() => setSelectedNodeId(n.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => e.key === 'Enter' && setSelectedNodeId(n.id)}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px 10px',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        background: isSel ? 'var(--surface-1)' : 'var(--surface-2)',
                        border: `1px solid ${isSel ? 'var(--accent)' : 'var(--border-subtle)'}`,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <div style={{ fontFamily: 'var(--font-code)', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-main)' }}>
                          {n.title} <span style={{ color: 'var(--text-light)' }}>({n.durationMin}m)</span>
                        </div>
                        <div style={{ fontSize: '11px', color: isOptimal ? 'var(--status-pass-fg)' : 'var(--status-fail-fg)' }}>
                          {isOptimal ? '✓ Right-sized runtime' : '⚠ Misallocated: using LLM for sorting/joining!'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playSound('click');
                          setEngines((prev) => ({ ...prev, [n.id]: prev[n.id] === 'model' ? 'code' : 'model' }));
                        }}
                        style={{
                          background: eng === 'code' ? 'var(--status-pass-bg)' : 'var(--surface-1)',
                          color: eng === 'code' ? 'var(--status-pass-fg)' : 'var(--text-main)',
                          border: `1px solid ${eng === 'code' ? 'var(--status-pass-border)' : 'var(--border-strong)'}`,
                          borderRadius: '4px',
                          padding: '4px 8px',
                          fontFamily: 'var(--font-code)',
                          fontSize: '10px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        {eng === 'code' ? <Code2 size={11} /> : <Cpu size={11} />}
                        {eng === 'code' ? 'DETERMINISTIC CODE' : 'LLM MODEL'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bench-card" style={{ padding: '14px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '10px' }}>
              <div>
                <div className="tech-kicker" style={{ fontSize: '10px', color: 'var(--accent)', marginBottom: '6px' }}>
                  4-LINE NODE CONTRACT (SWAPPABLE WITHOUT BREAKING DOWNSTREAM)
                </div>
                <div className="code-dark-box" style={{ fontSize: '11.5px', padding: '12px', marginBottom: '10px' }}>
                  {[
                    `NODE       ${activeNode.title}`,
                    `JOB        ${activeNode.job}`,
                    `IN         ${activeNode.inSpec}`,
                    `OUT        ${activeNode.outSpec}`,
                    `FAILS AS   ${activeNode.failsAs}`,
                  ].join('\n')}
                </div>
                <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  <strong>Rule:</strong> Does this node <em>judge, decide, assess, or summarize</em>? If yes, size the model to the job.
                  If no (merge, dedup, sort, join), run <strong>code</strong>:{' '}
                  <span style={{ color: pricingCostSaved ? 'var(--status-pass-fg)' : 'var(--status-warn-fg)', fontWeight: 700 }}>
                    {pricingCostSaved
                      ? 'pricing_normalizer cleanly swapped to deterministic code ($0 LLM cost!).'
                      : 'Tip: click "LLM MODEL" on pricing_normalizer to stop burning tokens on deterministic sorting.'}
                  </span>
                </p>
              </div>
              <div style={{ fontFamily: 'var(--font-code)', fontSize: '11px', color: 'var(--text-light)' }}>
                ⚡ Parallel workers ALWAYS run in separate context windows so Worker #1 never biases Workers #2–#4.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BOUNDED LOOP STOP CONDITIONS */}
      {tab === 'loop' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '14px' }}>
            <div className="bench-card" style={{ padding: '14px' }}>
              <div className="tech-kicker" style={{ fontSize: '10px', color: 'var(--accent)', marginBottom: '6px' }}>
                STOP CONDITION CODE PATTERN (NO &ldquo;KEEP GOING UNTIL GOOD&rdquo;)
              </div>
              <div className="code-dark-box" style={{ fontSize: '11.5px', padding: '12px', marginBottom: '10px' }}>
{`seen, dry = set(), 0
for round in range(6):
    fresh = [f for f in discover() if f.key not in seen]
    seen.update(f.key for f in fresh)  # include rejected findings!
    dry = dry + 1 if not fresh else 0
    if dry == 2:
        break`}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setRememberRejected((v) => !v);
                    playSound('click');
                  }}
                  style={{
                    background: rememberRejected ? 'var(--status-pass-bg)' : 'var(--status-fail-bg)',
                    color: rememberRejected ? 'var(--status-pass-fg)' : 'var(--status-fail-fg)',
                    border: `1px solid ${rememberRejected ? 'var(--status-pass-border)' : 'var(--status-fail-border)'}`,
                    borderRadius: '4px',
                    padding: '6px 10px',
                    fontFamily: 'var(--font-code)',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {rememberRejected ? '✓ Memory Includes Rejected' : '✗ Only Remember Accepted'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDryStopEnabled((v) => !v);
                    playSound('click');
                  }}
                  style={{
                    background: dryStopEnabled ? 'var(--status-pass-bg)' : 'var(--status-fail-bg)',
                    color: dryStopEnabled ? 'var(--status-pass-fg)' : 'var(--status-fail-fg)',
                    border: `1px solid ${dryStopEnabled ? 'var(--status-pass-border)' : 'var(--status-fail-border)'}`,
                    borderRadius: '4px',
                    padding: '6px 10px',
                    fontFamily: 'var(--font-code)',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {dryStopEnabled ? '✓ Halt on dry == 2' : '✗ No Dry-Round Break'}
                </button>
              </div>
              <button type="button" className="btn-primary-instrument" onClick={simulateLoop}>
                <Play size={13} /> Run 6-Round Bounded Loop Trace
              </button>
            </div>

            <div className="bench-card" style={{ padding: '14px' }}>
              <div className="tech-kicker" style={{ fontSize: '10px', color: 'var(--text-light)', marginBottom: '8px' }}>
                LIVE LOOP TELEMETRY &amp; THE 5 MANDATORY CYCLE CONTROLS
              </div>
              {!loopTrace ? (
                <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', lineHeight: 1.55 }}>
                  Toggle <strong>Memory Includes Rejected</strong> off to watch the loop rediscover the same discarded
                  dead end in Round 3 and pay for it twice. Every autonomous cycle requires 5 controls:
                  <ul style={{ marginTop: '8px', paddingLeft: '18px' }}>
                    <li>1. A deterministic test that says <code>done</code></li>
                    <li>2. Hard round limit (<code>maxRounds</code>)</li>
                    <li>3. Dollar / token budget ceiling</li>
                    <li>4. Memory of <strong>rejected</strong> attempts (not just accepted)</li>
                    <li>5. Human escalation page if stalled (e.g. after 3 repair failures)</li>
                  </ul>
                </div>
              ) : (
                <div className="code-dark-box" style={{ fontSize: '11px', padding: '10px 12px' }}>
                  {loopTrace.rounds
                    .map(
                      (r) =>
                        `[R${r.round}] fresh=${r.freshKeys.length ? r.freshKeys.join(', ') : '[]'} | dry=${r.dryCount} -> ${r.note}`
                    )
                    .join('\n') + `\n\nTOTAL SIMULATED COST: $${loopTrace.totalCost}`}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: EVIDENCE LADDER & UNIT VS BATCH REPAIR */}
      {tab === 'evidence' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '14px' }}>
          <div className="bench-card" style={{ padding: '14px' }}>
            <div className="tech-kicker" style={{ fontSize: '10px', color: 'var(--accent)', marginBottom: '8px' }}>
              RANK WHAT YOU ACCEPT AS EVIDENCE (CLICK EACH SIGNAL)
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '10px' }}>
              {EVIDENCE_ITEMS.map((item) => {
                const active = item.id === selectedEvidence;
                const pillTone =
                  item.tier === 'STRONG' ? 'pass' : item.tier === 'MEDIUM' ? 'info' : item.tier === 'WEAK' ? 'warn' : 'fail';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedEvidence(item.id);
                      playSound('click');
                    }}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      width: '100%',
                      textAlign: 'left',
                      padding: '7px 10px',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      background: active ? 'var(--surface-1)' : 'transparent',
                      border: `1px solid ${active ? 'var(--accent)' : 'var(--border-subtle)'}`,
                      color: 'var(--text-main)',
                      fontSize: '12px',
                    }}
                  >
                    <span>{item.signal}</span>
                    <span className={`status-pill ${pillTone}`} style={{ fontSize: '9.5px', flexShrink: 0 }}>
                      {item.tier}
                    </span>
                  </button>
                );
              })}
            </div>
            <div
              className={`status-callout ${activeEv.tier === 'NOISE' ? 'fail' : activeEv.tier === 'STRONG' ? 'pass' : 'warn'}`}
              style={{ padding: '8px 10px', fontSize: '12px' }}
            >
              <strong>{activeEv.tier}:</strong> {activeEv.why}
            </div>
          </div>

          <div className="bench-card" style={{ padding: '14px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '10px' }}>
            <div>
              <div className="tech-kicker" style={{ fontSize: '10px', color: 'var(--accent)', marginBottom: '8px' }}>
                WHEN 1 OF 4 UNITS FAILS: RETURN THE UNIT, NOT THE BATCH
              </div>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    setRepairMode('batch');
                    playSound('click');
                  }}
                  style={{
                    background: repairMode === 'batch' ? 'var(--status-fail-bg)' : 'var(--surface-2)',
                    color: repairMode === 'batch' ? 'var(--status-fail-fg)' : 'var(--text-muted)',
                    border: `1px solid ${repairMode === 'batch' ? 'var(--status-fail-border)' : 'var(--border-subtle)'}`,
                    borderRadius: '4px',
                    padding: '6px 10px',
                    fontFamily: 'var(--font-code)',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ✗ Naive: Bounce All 4 Slices Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRepairMode('unit');
                    playSound('seal');
                  }}
                  style={{
                    background: repairMode === 'unit' ? 'var(--status-pass-bg)' : 'var(--surface-2)',
                    color: repairMode === 'unit' ? 'var(--status-pass-fg)' : 'var(--text-muted)',
                    border: `1px solid ${repairMode === 'unit' ? 'var(--status-pass-border)' : 'var(--border-subtle)'}`,
                    borderRadius: '4px',
                    padding: '6px 10px',
                    fontFamily: 'var(--font-code)',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ✓ Isolated: Scope &ldquo;this file only&rdquo; + Write Rule
                </button>
              </div>
              <div className="code-dark-box" style={{ fontSize: '11px', padding: '10px 12px', marginBottom: '8px' }}>
                {repairMode === 'batch'
                  ? `// BATCH RETRY (DIVERGING LOOP)\nSlice 1 (PASSED) -> Rewritten into new version (NOW FAILS!)\nSlice 2 (PASSED) -> Rewritten (4-file unrelated refactor!)\nSlice 3 (PASSED) -> Regression introduced!\nSlice 4 (FAILED) -> Still broken after 3x tokens\n⚠ Outward symptom: "The model seems to be getting worse!"`
                  : `// UNIT ISOLATION + PREVENTION RULE LOGGING\n1. Failing Slice #4 returned ALONE with test traceback + scope: "this file only"\n2. Slices #1–#3 remain untouched & green\n3. Repair passes test -> write root-cause invariant to repo rules:\n   "Adapters must preserve exact keyword arguments across retries"\n4. After 3 failed repairs on one unit -> ESCALATE TO HUMAN (plan is wrong)`}
              </div>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              <strong>Compound Learning Step:</strong> Writing the root-cause rule after a fix passes stops the same bug from returning in every future run.
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: REVERSIBILITY LANE FIREWALL */}
      {tab === 'gates' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ fontSize: '13.5px', color: 'var(--text-muted)' }}>
              A confidence threshold is a number anyone can lower on a busy Friday. <strong>A closed lane has no number to lower.</strong>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                onClick={() => {
                  setPolicyMode('confidence');
                  playSound('click');
                }}
                style={{
                  background: policyMode === 'confidence' ? 'var(--status-fail-bg)' : 'var(--surface-2)',
                  color: policyMode === 'confidence' ? 'var(--status-fail-fg)' : 'var(--text-muted)',
                  border: `1px solid ${policyMode === 'confidence' ? 'var(--status-fail-border)' : 'var(--border-subtle)'}`,
                  borderRadius: '4px',
                  padding: '6px 10px',
                  fontFamily: 'var(--font-code)',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Self-Reported Confidence Score
              </button>
              <button
                type="button"
                onClick={() => {
                  setPolicyMode('reversibility');
                  playSound('seal');
                }}
                style={{
                  background: policyMode === 'reversibility' ? 'var(--status-pass-bg)' : 'var(--surface-2)',
                  color: policyMode === 'reversibility' ? 'var(--status-pass-fg)' : 'var(--text-muted)',
                  border: `1px solid ${policyMode === 'reversibility' ? 'var(--status-pass-border)' : 'var(--border-subtle)'}`,
                  borderRadius: '4px',
                  padding: '6px 10px',
                  fontFamily: 'var(--font-code)',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Cost-of-Mistake Closed Lanes
              </button>
            </div>
          </div>

          {policyMode === 'confidence' && (
            <div className="bench-card" style={{ padding: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '10px' }}>
                <label htmlFor="conf-slider" style={{ fontFamily: 'var(--font-code)', fontSize: '11.5px', fontWeight: 700 }}>
                  FRIDAY EVENING CONFIDENCE THRESHOLD: {confidenceThreshold}%
                </label>
                <input
                  id="conf-slider"
                  type="range"
                  min="50"
                  max="99"
                  value={confidenceThreshold}
                  onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
                />
              </div>
              <div className="status-callout fail" style={{ padding: '10px 12px', fontSize: '12.5px' }}>
                <AlertTriangle size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: '6px' }} />
                <strong>Danger:</strong> A model hallucinating a destructive schema migration frequently emits confidence{' '}
                <strong>94%–98%</strong> because confidence is a self-generated number! Lowering the slider or trusting high self-scores lets un-revertable damage auto-ship.
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '12px' }}>
            <div className="bench-card" style={{ padding: '14px', borderColor: 'var(--status-pass-border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--status-pass-fg)', fontFamily: 'var(--font-code)', fontSize: '11px', fontWeight: 800, marginBottom: '6px' }}>
                <CheckCircle2 size={14} /> LANE 1 // AUTO-MERGE
              </div>
              <div style={{ fontWeight: 700, marginBottom: '4px', fontSize: '13.5px' }}>Copy fixes, isolated tests, local helpers</div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Cost of mistake = <strong>one trivial `git revert`</strong>. Let passing tests merge autonomously.
              </p>
            </div>

            <div className="bench-card" style={{ padding: '14px', borderColor: 'var(--status-warn-border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--status-warn-fg)', fontFamily: 'var(--font-code)', fontSize: '11px', fontWeight: 800, marginBottom: '6px' }}>
                <ShieldCheck size={14} /> LANE 2 // HARD EVIDENCE FIRST
              </div>
              <div style={{ fontWeight: 700, marginBottom: '4px', fontSize: '13.5px' }}>Shared utilities &amp; contract interfaces</div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Verify in strict order: deterministic tests → run history → node rollback rate → reviewer agent → model claim last.
              </p>
            </div>

            <div className="bench-card" style={{ padding: '14px', borderColor: 'var(--status-fail-border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--status-fail-fg)', fontFamily: 'var(--font-code)', fontSize: '11px', fontWeight: 800, marginBottom: '6px' }}>
                <Lock size={14} /> LANE 3 // CLOSED REGARDLESS OF SCORE
              </div>
              <div style={{ fontWeight: 700, marginBottom: '4px', fontSize: '13.5px' }}>DB migrations, deletions, prod deploys, billing</div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Enforced via <code>PreToolUse (exit 2)</code> &amp; StateGraph <code>interruptBefore: true</code>. You sign off ONE irreversible decision per run.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
