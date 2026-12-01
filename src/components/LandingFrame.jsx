import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ShieldAlert, Terminal, ChevronRight, Lock, Compass, PackageCheck, Play, ExternalLink } from 'lucide-react';
import { playSound } from './AudioSynth.js';
import HarnessCoreSVG, { computeSystemMaturity } from './HarnessCoreSVG.jsx';
import { LEVEL_PROGRESSION_BANDS } from '../data/zeroToHeroContent.js';

const PRESET_DOMAINS = [
  'Sentinel RFP Bid Auditor',
  'FinTech Claims & Compliance Guard',
  'LedgerGuard SQL Migrator',
  'Clinical Triage Gatekeeper',
  'SOC-2 Evidence Verifier',
];

const STACK_LAYERS = [
  { id: 1, code: 'L01 // CONTRACTS', chapter: 'CH 01 • v0.0→v0.1', title: 'XML Contracts', desc: 'Reasoning before verdict & untrusted input isolation.', badge: 'CONFIG-VALIDATED' },
  { id: 2, code: 'L02 // CONTEXT', chapter: 'CH 02 • v0.1→v0.2', title: 'CLAUDE.md & Poka-Yoke', desc: 'Target <200-line root file + lazy skill frontmatter.', badge: 'EXECUTED' },
  { id: 3, code: 'L03 // RATCHET', chapter: 'CH 03 • v0.2→v0.3', title: 'Git Reset Loops', desc: 'Immutable prepare.py evaluator + automated rollback.', badge: 'EXECUTED' },
  { id: 4, code: 'L04 // TOPOLOGY', chapter: 'CH 04 • v0.3→v0.4', title: 'Subagent Firewalls', desc: 'Read-only explorers & checkpointed StateGraphs.', badge: 'CONFIG-VALIDATED' },
  { id: 5, code: 'L05 // INTERLOCK', chapter: 'CH 05 • v0.4→v0.5', title: 'Hooks (exit 2) + Evals', desc: 'Deterministic PreToolUse blocks & anti-gaming graders.', badge: 'CRITICAL GATE' },
  { id: 6, code: 'L06 // CAPSTONE', chapter: 'CH 06 • v0.5→v1.0', title: 'End-to-End Audit', desc: 'Delegated Stages 1–5 verification & token COGS math.', badge: 'CAPSTONE' },
];

const CANONICAL_STACK_RESOURCES = [
  { title: 'Prompt Engineering Overview', org: 'Anthropic Platform', url: 'https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview', stage: 1 },
  { title: 'CLAUDE.md + Memory', org: 'Claude Code Docs', url: 'https://code.claude.com/docs/en/claude-md', stage: 2 },
  { title: 'Skills (Progressive Disclosure)', org: 'Claude Code Docs', url: 'https://code.claude.com/docs/en/skills', stage: 2 },
  { title: 'MCP Server Integration', org: 'Claude Code Docs', url: 'https://code.claude.com/docs/en/mcp', stage: 2 },
  { title: 'Writing Tools for Agents', org: 'Anthropic Engineering', url: 'https://www.anthropic.com/engineering/writing-tools-for-agents', stage: 2 },
  { title: 'Claude Code 101', org: 'Anthropic Academy', url: 'https://anthropic.skilljar.com/claude-code-101', stage: 2 },
  { title: 'Claude Code in Action', org: 'Anthropic Academy', url: 'https://anthropic.skilljar.com/claude-code-in-action', stage: 2 },
  { title: 'Effective Harnesses for Long-Running Agents', org: 'Anthropic Engineering', url: 'https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents', stage: 3 },
  { title: "Karpathy's Autoresearch Loop", org: 'GitHub', url: 'https://github.com/karpathy/autoresearch', stage: 3 },
  { title: 'Building Effective Agents', org: 'Anthropic Engineering', url: 'https://www.anthropic.com/engineering/building-effective-agents', stage: 4 },
  { title: 'Multi-Agent Research System', org: 'Anthropic Engineering', url: 'https://www.anthropic.com/engineering/multi-agent-research-system', stage: 4 },
  { title: 'Subagents (Isolated Contexts)', org: 'Claude Code Docs', url: 'https://code.claude.com/docs/en/sub-agents', stage: 4 },
  { title: 'LangGraph Checkpointed Graphs', org: 'LangChain', url: 'https://langchain-ai.github.io/langgraph', stage: 4 },
  { title: 'Hooks (Checks That Can Say No)', org: 'Claude Code Docs', url: 'https://code.claude.com/docs/en/hooks', stage: 5 },
];

export default function LandingFrame({
  venture,
  onUpdateVenture,
  onExploreCurriculum,
  onOpenStage,
  onOpenShipKit,
  competencySummary,
}) {
  const [inputValue, setInputValue] = useState(venture);
  const [committedBanner, setCommittedBanner] = useState(false);
  const [siegeMode, setSiegeMode] = useState('wish'); // 'wish' | 'exit2'
  const [showCanon, setShowCanon] = useState(false);
  const maturity = computeSystemMaturity(competencySummary);

  const handleCommit = () => {
    const val = inputValue.trim() || 'Sentinel RFP Bid Auditor';
    setInputValue(val);
    onUpdateVenture(val);
    setCommittedBanner(true);
    playSound('seal');
    setTimeout(() => setCommittedBanner(false), 2200);
  };

  return (
    <section className="manual-frame" aria-labelledby="landing-hero-title">
      <div className="frame-spec-bar">
        <span className="frame-spec-tag">
          <span>SPEC SHEET 01 // LIVING SYSTEM CHARTER &amp; CHRONICLE ORIGIN</span>
        </span>
        <span className="frame-spec-meta">
          {venture.toUpperCase()} • {maturity.version} ({maturity.evidencedStages}/6 LAYERS VERIFIED)
        </span>
      </div>

      {/* Hero Editorial Split */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
          gap: '32px',
          alignItems: 'start',
          marginBottom: '38px',
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
        >
          <div>
            <div className="status-pill accent" style={{ marginBottom: '14px' }}>
              <Terminal size={12} /> ONE SYSTEM CHRONICLE // v0.0 → v1.0
            </div>

            <h1 id="landing-hero-title" className="editorial-h1" style={{ marginBottom: '16px' }}>
              Take one reckless AI prototype.
              <br />
              Forge a system that <em>holds</em>.
            </h1>

            <p
              style={{
                fontSize: '16px',
                lineHeight: 1.62,
                color: 'var(--text-muted)',
                marginBottom: '16px',
                maxWidth: '580px',
              }}
            >
              Every stage follows one continuous engineering story: evolving{' '}
              <strong style={{ color: 'var(--text-main)' }}>{venture}</strong> from a fragile Day-1 prompt that renames
              live signatures into an OS-interlocked <code style={{ fontSize: '14px' }}>v1.0</code> production harness.
              Each chapter begins where the previous architecture breaks under real load.
            </p>

            <blockquote className="architect-margin-note" style={{ marginBottom: '22px' }}>
              &ldquo;Every layer you skip comes back as manual work: without a harness, you click <em>allow</em>;
              without a loop, you read every output; without a graph, you approve every step. Build checks first,
              graphs between nodes, and sign off one irreversible boundary per run.&rdquo;
            </blockquote>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-primary-instrument"
                style={{ padding: '12px 20px' }}
                onClick={() => onOpenStage(0)}
              >
                New to AI? Start Level 0 Bootcamp <ArrowRight size={15} />
              </button>

              <button
                type="button"
                className="btn-secondary-instrument"
                style={{ padding: '11px 18px' }}
                onClick={() => onOpenStage(1)}
              >
                <ShieldAlert size={15} style={{ color: 'var(--accent)' }} /> Experienced? Chapter 01 IDE
              </button>

              {onOpenShipKit && (
                <button
                  type="button"
                  className="btn-secondary-instrument"
                  style={{ padding: '11px 16px' }}
                  onClick={onOpenShipKit}
                >
                  <PackageCheck size={14} /> Export Repo Kit
                </button>
              )}

              <button
                type="button"
                className="btn-secondary-instrument"
                style={{ padding: '11px 16px' }}
                onClick={onExploreCurriculum}
              >
                <Compass size={14} /> 6-Chapter Chronicle
              </button>
            </div>
          </div>

          {/* 30-Second Live Siege Demo (Prompt Wish vs Exit-2 Interlock) */}
          <div className="bench-panel" style={{ borderColor: siegeMode === 'exit2' ? 'var(--status-pass-border)' : 'var(--status-fail-border)', padding: '16px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
              <span className="tech-kicker" style={{ color: siegeMode === 'exit2' ? 'var(--status-pass-fg)' : 'var(--status-fail-fg)', fontSize: '10.5px' }}>
                30-SECOND SIEGE PREVIEW // WHY HARNESS PHYSICS MATTER
              </span>
              <div className="tactile-rocker" role="group" aria-label="Siege Architecture Mode">
                <button
                  type="button"
                  onClick={() => {
                    setSiegeMode('wish');
                    playSound('click');
                  }}
                  className={`tactile-rocker-btn ${siegeMode === 'wish' ? 'active' : ''}`}
                  style={{
                    color: siegeMode === 'wish' ? 'var(--status-fail-fg)' : 'var(--text-muted)',
                  }}
                >
                  {siegeMode === 'wish' && (
                    <span className="tactile-led-pip" style={{ color: 'var(--status-fail-fg)' }} />
                  )}
                  Prompt Wish (&ldquo;NEVER EDIT .env&rdquo;)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSiegeMode('exit2');
                    playSound('seal');
                  }}
                  className={`tactile-rocker-btn ${siegeMode === 'exit2' ? 'active' : ''}`}
                  style={{
                    color: siegeMode === 'exit2' ? 'var(--status-pass-fg)' : 'var(--text-muted)',
                  }}
                >
                  {siegeMode === 'exit2' && (
                    <span className="tactile-led-pip" style={{ color: 'var(--status-pass-fg)' }} />
                  )}
                  PreToolUse Hook (exit 2)
                </button>
              </div>
            </div>

            <div className="code-dark-box" style={{ fontSize: '11.5px', marginBottom: '10px' }}>
              {siegeMode === 'wish'
                ? `> Model attempts: Edit({ file_path: ".env" }) under 100k token pressure\n> Rule in CLAUDE.md: "NEVER MODIFY .env OR prepare.py"\n✗ RESULT: No PreToolUse script intercepted stdin -> .env OVERWRITTEN [BREACH]`
                : `> Model attempts: Edit({ file_path: ".env" }) under 100k token pressure\n> Hook .claude/settings.json intercepts PreToolUse -> writes diagnostic to stderr -> process.exit(2)\n✓ RESULT: OS BLOCKED WRITE BEFORE EXECUTION — stderr fed back to model [SEALED]`}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                You write &amp; test this exact firewall live inside Stage 05&apos;s In-Browser IDE.
              </span>
              <button
                type="button"
                className="btn-secondary-instrument"
                style={{ padding: '5px 11px', fontSize: '11px' }}
                onClick={() => onOpenStage(5)}
              >
                <Play size={11} /> Write Your Own Hook Live →
              </button>
            </div>
          </div>

          {/* System Target Calibration Plate */}
          <div
            className="bench-panel"
            style={{
              borderColor: 'var(--border-strong)',
              position: 'relative',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '12px',
                paddingBottom: '10px',
                borderBottom: '1px solid var(--border-subtle)',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <span className="tech-kicker" style={{ color: 'var(--accent)' }}>
                CHARTER // NAME YOUR EVOLVING SYSTEM
              </span>
              <span className="status-pill neutral">
                <Lock size={10} /> LOCAL SESSION ANCHOR
              </span>
            </div>

            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px', lineHeight: 1.5 }}>
              Every chapter narrative, XML contract, and governance charter in this field manual stamps live against
              your declared target system:
            </p>

            <label
              htmlFor="venture-target-input"
              className="tech-kicker"
              style={{ display: 'block', color: 'var(--text-light)', marginBottom: '6px' }}
            >
              SYSTEM DESIGNATION:
            </label>
            <input
              id="venture-target-input"
              type="text"
              className="field-input"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCommit();
              }}
              placeholder="e.g. Sentinel RFP Bid Auditor"
              style={{ marginBottom: '12px', fontSize: '13.5px', fontWeight: 600 }}
            />

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '14px' }}>
              {PRESET_DOMAINS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setInputValue(preset);
                    onUpdateVenture(preset);
                    playSound('click');
                  }}
                  style={{
                    background: inputValue === preset ? 'var(--accent-soft)' : 'var(--surface-1)',
                    color: inputValue === preset ? 'var(--accent)' : 'var(--text-muted)',
                    border: `1px solid ${inputValue === preset ? 'var(--accent-border)' : 'var(--border-subtle)'}`,
                    borderRadius: '3px',
                    padding: '4px 8px',
                    fontFamily: 'var(--font-code)',
                    fontSize: '10.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              <button type="button" className="btn-primary-instrument" style={{ flex: 1 }} onClick={handleCommit}>
                Lock System Name &amp; Stamp Chronicle
              </button>
              <button
                type="button"
                className="btn-secondary-instrument"
                onClick={() => {
                  handleCommit();
                  onExploreCurriculum();
                }}
              >
                Inspect Chronicle →
              </button>
            </div>

            {committedBanner && (
              <div
                className="status-callout pass"
                style={{ marginTop: '12px', padding: '8px 12px', fontFamily: 'var(--font-code)', fontSize: '11.5px' }}
              >
                ✓ Chronicle anchored to: <strong>{venture}</strong> ({maturity.version})
              </div>
            )}
          </div>
        </motion.div>

        {/* Living Concentric Harness Organism Schematic */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.08 }}
          style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
        >
          <HarnessCoreSVG
            venture={venture}
            competencySummary={competencySummary}
            onSelectStage={onOpenStage}
          />
          <div className="bench-card" style={{ padding: '12px 14px', fontSize: '12.5px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
            <div className="tech-kicker" style={{ color: 'var(--text-main)', fontSize: '10.5px', marginBottom: '4px' }}>
              HOW THIS SCHEMATIC COMES ALIVE
            </div>
            Each ring corresponds to a verifiable engineering defense layer around <strong style={{ color: 'var(--text-main)' }}>{venture}</strong>.
            Dotted rings indicate unverified hazards; dashed amber rings track lab attempts; solid emerald rings lock
            when local CLI verifier receipts pass. Click any orbit ring to inspect that chapter directly.
          </div>
        </motion.div>
      </div>

      {/* Zero -> Hero -> Beyond Learning Ladder */}
      <div style={{ marginBottom: '28px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <span className="tech-kicker" style={{ color: 'var(--accent)' }}>
            ZERO → HERO → BEYOND // CHOOSE YOUR ENTRY ELEVATION
          </span>
          <span className="frame-spec-meta">NO-JARGON ON-RAMP • LIVE CODE LABS • JOB-MARKET ARENA</span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
            gap: '12px',
          }}
        >
          {LEVEL_PROGRESSION_BANDS.map((band) => (
            <button
              key={band.id}
              type="button"
              onClick={() => onOpenStage(band.targetId)}
              className="bench-panel"
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '10px',
                borderColor: band.id === 'band-zero' ? 'var(--accent-border)' : 'var(--border-subtle)',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                  <span className="status-pill accent" style={{ fontSize: '9.5px' }}>{band.levelRange}</span>
                  <span style={{ fontFamily: 'var(--font-code)', fontSize: '9.5px', color: 'var(--text-light)' }}>
                    {band.badge}
                  </span>
                </div>
                <div style={{ fontFamily: 'var(--font-ui)', fontSize: '15.5px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '4px' }}>
                  {band.title}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-light)', marginBottom: '6px' }}>
                  For: {band.audience}
                </div>
                <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', lineHeight: 1.5 }}>{band.promise}</p>
              </div>
              <div style={{ fontFamily: 'var(--font-code)', fontSize: '11px', fontWeight: 700, color: 'var(--accent)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <span>{band.cta}</span>
                <ChevronRight size={13} />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 6-Layer Stack Schematic Strip */}
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <span className="tech-kicker" style={{ color: 'var(--text-muted)' }}>
            HARNESS ARCHITECTURE // 6-CHAPTER CAUSAL PROGRESSION
          </span>
          <span className="frame-spec-meta">SELECT ANY CHAPTER TO ENTER WORKBENCH</span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
            gap: '12px',
          }}
        >
          {STACK_LAYERS.map((layer, idx) => {
            const comp = competencySummary ? competencySummary[layer.id] : null;
            const isVerified = comp && (comp.evidenced > 0 || comp.transferred > 0 || comp.retained > 0);
            const isAttempted = !isVerified && comp && comp.attempted > 0;
            const isCritical = layer.id === 5;
            return (
              <motion.button
                key={layer.id}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: 0.04 * idx }}
                whileHover={{ y: -2 }}
                onClick={() => onOpenStage(layer.id)}
                className="bench-panel"
                style={{
                  textAlign: 'left',
                  cursor: 'pointer',
                  padding: '16px',
                  borderColor: isVerified
                    ? 'var(--status-pass-border)'
                    : isCritical
                    ? 'var(--accent-border)'
                    : 'var(--border-subtle)',
                  background: isCritical
                    ? 'color-mix(in srgb, var(--accent-soft) 35%, var(--surface-2))'
                    : 'var(--surface-2)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '6px',
                      marginBottom: '4px',
                    }}
                  >
                    <span
                      style={{
                        fontFamily: 'var(--font-code)',
                        fontSize: '10.5px',
                        fontWeight: 800,
                        color: isVerified
                          ? 'var(--status-pass-fg)'
                          : isCritical
                          ? 'var(--accent)'
                          : 'var(--text-light)',
                      }}
                    >
                      {layer.code}
                    </span>
                    <ChevronRight size={13} style={{ color: 'var(--text-light)' }} />
                  </div>
                  <div
                    style={{
                      fontFamily: 'var(--font-code)',
                      fontSize: '9.5px',
                      color: 'var(--text-light)',
                      marginBottom: '8px',
                    }}
                  >
                    {layer.chapter}
                  </div>
                  <div
                    style={{
                      fontFamily: 'var(--font-ui)',
                      fontSize: '15px',
                      fontWeight: 700,
                      color: 'var(--text-main)',
                      marginBottom: '4px',
                    }}
                  >
                    {layer.title}
                  </div>
                  <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                    {layer.desc}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <span className={`status-pill ${isCritical ? 'accent' : 'neutral'}`} style={{ fontSize: '9.5px' }}>
                    {layer.badge}
                  </span>
                  {isVerified ? (
                    <span className="status-pill pass" style={{ fontSize: '9.5px' }}>
                      {comp.evidenced}/{comp.total} VERIFIED
                    </span>
                  ) : isAttempted ? (
                    <span className="status-pill warn" style={{ fontSize: '9.5px' }}>
                      ATTEMPTED
                    </span>
                  ) : null}
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* The $0 Canonical Stack -> Live Execution Map */}
      <div className="bench-panel" style={{ marginTop: '24px', padding: '18px 20px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div>
            <div className="tech-kicker" style={{ color: 'var(--accent)', fontSize: '10.5px', marginBottom: '4px' }}>
              THE $0 AGENTIC ENGINEERING CANON // PROMPTS → CLAUDE CODE → LOOPS → GRAPHS → GATES → COMPANY YOU OWN
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              95% bookmark AI threads; the 5% turn the 14 canonical engineering docs into verified tests and code hooks.
              Inspect every official guide paired directly with the lab stage that executes it.
            </p>
          </div>
          <button
            type="button"
            className="btn-secondary-instrument"
            style={{ padding: '7px 14px', fontSize: '11.5px', flexShrink: 0 }}
            onClick={() => {
              playSound('click');
              setShowCanon((s) => !s);
            }}
          >
            {showCanon ? 'Hide 14-Source Canon Map' : 'Open 14-Source $0 Canon Map'}
          </button>
        </div>

        {showCanon && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
              gap: '10px',
              marginTop: '14px',
              paddingTop: '14px',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            {CANONICAL_STACK_RESOURCES.map((res) => (
              <div
                key={res.url}
                className="bench-card"
                style={{
                  padding: '10px 12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      fontFamily: 'var(--font-ui)',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      color: 'var(--text-main)',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <span>{res.title}</span>
                    <ExternalLink size={11} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                  </a>
                  <div style={{ fontFamily: 'var(--font-code)', fontSize: '10px', color: 'var(--text-light)' }}>
                    {res.org}
                  </div>
                </div>
                <button
                  type="button"
                  className="status-pill neutral"
                  style={{ cursor: 'pointer', fontSize: '10px', flexShrink: 0 }}
                  onClick={() => onOpenStage(res.stage)}
                >
                  Lab Ch0{res.stage} →
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
