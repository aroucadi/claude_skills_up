import React, { useState } from 'react';
import { playSound } from './AudioSynth.js';
import { trackEvent } from '../utils/telemetry.js';

export function Stage1Simulator({ onInteract }) {
  const [schemaType, setSchemaType] = useState('architect');
  const [clauses, setClauses] = useState({
    invariants: true,
    xmlInput: true,
    reasoningFirst: true,
    outputContract: true,
  });

  const toggleClause = (key) => {
    playSound('click');
    setClauses((prev) => ({ ...prev, [key]: !prev[key] }));
    trackEvent('onboarding_step_completed', {
      step_name: 'stage1_clause_toggled',
      clause_key: key,
    });
    if (onInteract) onInteract(1);
  };

  const activeCount = Object.values(clauses).filter(Boolean).length;

  const compiledPrompt = [
    clauses.invariants
      ? `<invariants>\n  - Preserve exported signature: chargeCard(userId: string, cents: number)\n  - Do NOT add external dependencies or modify unit test assertions\n</invariants>`
      : `// [MISSING <invariants>]: Model is free to rename chargeCard() and break 14 callers`,
    clauses.xmlInput
      ? `<target_file path="src/checkout.ts">\n  export async function chargeCard(userId: string, cents: number) {\n    return paymentGateway.charge({ userId, cents });\n  }\n</target_file>`
      : `Fix src/checkout.ts: export async function chargeCard(userId, cents) { ... }`,
    clauses.reasoningFirst
      ? `<reasoning_protocol>\n  Compute <diagnosis> and <blast_radius> BEFORE emitting <verdict> or <patch>.\n</reasoning_protocol>`
      : `// [MISSING <reasoning_protocol>]: Model may guess verdict token before analyzing race condition`,
    clauses.outputContract
      ? `<output_contract>\n  1. <diagnosis> (max 3 bullets)\n  2. <verdict> (SAFE_TO_PATCH | BLOCKED)\n  3. <patch> (unified diff only)\n</output_contract>`
      : `Make it clean and production-ready.`,
  ].join('\n\n');

  return (
    <div className="bench-card" style={{ marginTop: '14px', padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '6px' }}>
        <h4 style={{ fontFamily: 'var(--font-ui)', fontSize: '16px', fontWeight: 700 }}>
          Preview Simulator: XML Contract Builder &amp; Token-Order Causality
        </h4>
        <span className="status-pill warn">SIMULATED PREVIEW // ILLUSTRATIVE SCENARIO</span>
      </div>
      <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', marginBottom: '14px' }}>
        Toggle the 4 specification clauses and test how schema key ordering affects left-to-right autoregressive generation:
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '8px', marginBottom: '14px' }}>
        {[
          { key: 'invariants', label: '1. <invariants> Lock' },
          { key: 'xmlInput', label: '2. <target_file> Delimiter' },
          { key: 'reasoningFirst', label: '3. <diagnosis> Before Verdict' },
          { key: 'outputContract', label: '4. Strict <output_contract>' },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => toggleClause(item.key)}
            style={{
              background: clauses[item.key] ? 'var(--status-pass-bg)' : 'var(--surface-2)',
              border: `1px solid ${clauses[item.key] ? 'var(--status-pass-border)' : 'var(--border-subtle)'}`,
              padding: '8px 12px',
              borderRadius: '4px',
              fontFamily: 'var(--font-code)',
              fontSize: '11px',
              fontWeight: 700,
              color: clauses[item.key] ? 'var(--status-pass-fg)' : 'var(--text-muted)',
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            {clauses[item.key] ? '✓ ON: ' : '✗ OFF: '} {item.label}
          </button>
        ))}
      </div>

      <div className="code-dark-box" style={{ marginBottom: '16px', maxHeight: '210px' }}>
        {compiledPrompt}
      </div>

      <div style={{ display: 'flex', gap: '10px', marginBottom: '12px', flexWrap: 'wrap' }}>
        <button
          type="button"
          style={{
            background: schemaType === 'naive' ? 'var(--status-fail-bg)' : 'var(--surface-2)',
            border: `1px solid ${schemaType === 'naive' ? 'var(--status-fail-border)' : 'var(--border-subtle)'}`,
            padding: '6px 14px',
            borderRadius: '4px',
            fontFamily: 'var(--font-code)',
            fontSize: '11.5px',
            fontWeight: 700,
            color: schemaType === 'naive' ? 'var(--status-fail-fg)' : 'var(--text-muted)',
            cursor: 'pointer',
          }}
          onClick={() => {
            setSchemaType('naive');
            playSound('click');
            if (onInteract) onInteract(1);
          }}
        >
          Schema A: Verdict Before Reasoning (Naive)
        </button>
        <button
          type="button"
          style={{
            background: schemaType === 'architect' ? 'var(--status-pass-bg)' : 'var(--surface-2)',
            border: `1px solid ${schemaType === 'architect' ? 'var(--status-pass-border)' : 'var(--border-subtle)'}`,
            padding: '6px 14px',
            borderRadius: '4px',
            fontFamily: 'var(--font-code)',
            fontSize: '11.5px',
            fontWeight: 700,
            color: schemaType === 'architect' ? 'var(--status-pass-fg)' : 'var(--text-muted)',
            cursor: 'pointer',
          }}
          onClick={() => {
            setSchemaType('architect');
            playSound('click');
            if (onInteract) onInteract(1);
          }}
        >
          Schema B: Reasoning Before Verdict (Architect)
        </button>
      </div>

      <div className="code-dark-box">
        {schemaType === 'naive'
          ? '{"urgent_escalation": boolean, "clinical_rationale": string} // Verdict emitted at token #1 before rationale'
          : '{"clinical_rationale": string, "urgent_escalation": boolean} // Verdict conditioned on extracted rationale tokens'}
      </div>

      <div
        className={`status-callout ${schemaType === 'naive' || activeCount < 3 ? 'fail' : 'pass'}`}
        style={{ marginTop: '14px' }}
      >
        <div className="tech-kicker" style={{ fontSize: '10.5px', marginBottom: '2px' }}>
          ILLUSTRATIVE PEDAGOGICAL SCENARIO ({activeCount}/4 XML Clauses Active):
        </div>
        <div style={{ fontFamily: 'var(--font-ui)', fontSize: '15px', fontWeight: 700 }}>
          {schemaType === 'naive'
            ? 'Verdict-First Defect: Model commits to boolean before computing rationale (Illustrative: 18% borderline miss scenario)'
            : activeCount < 4
            ? `Partial Contract (${activeCount}/4 clauses): Enable all 4 XML clauses for zero-prose pipeline parsing`
            : 'Contract Verified (4/4 clauses + Reasoning-First order): Deterministic parser ready'}
        </div>
      </div>
    </div>
  );
}

export function Stage2Simulator({ onInteract }) {
  const [leanClaudeMd, setLeanClaudeMd] = useState(true);
  const [lazySkills, setLazySkills] = useState(true);
  const [pokaYokeMcp, setPokaYokeMcp] = useState(true);

  const claudeMdTokens = leanClaudeMd ? 1800 : 28000;
  const skillsTokens = lazySkills ? 600 : 34000;
  const mcpTokens = pokaYokeMcp ? 900 : 42000;
  const totalUsed = claudeMdTokens + skillsTokens + mcpTokens;
  const budgetCap = 120000;
  const freePct = Math.max(8, Math.round(((budgetCap - totalUsed) / budgetCap) * 100));

  const handleToggle = (setter) => {
    playSound('click');
    setter((prev) => !prev);
    if (onInteract) onInteract(2);
  };

  return (
    <div className="bench-card" style={{ marginTop: '14px', padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '6px' }}>
        <h4 style={{ fontFamily: 'var(--font-ui)', fontSize: '16px', fontWeight: 700 }}>
          Preview Simulator: 3-Tier Context Budget &amp; Poka-Yoke MCP Trimmer
        </h4>
        <span className="status-pill warn">ILLUSTRATIVE CONTEXT MODEL // PRACTITIONER HEURISTIC</span>
      </div>
      <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', marginBottom: '16px' }}>
        Compare how bloated <code>CLAUDE.md</code> files and raw 40KB REST dumps consume working reasoning context vs.
        progressive disclosure:
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px', marginBottom: '16px' }}>
        <button
          type="button"
          onClick={() => handleToggle(setLeanClaudeMd)}
          style={{
            background: leanClaudeMd ? 'var(--status-pass-bg)' : 'var(--status-fail-bg)',
            border: `1px solid ${leanClaudeMd ? 'var(--status-pass-border)' : 'var(--status-fail-border)'}`,
            borderRadius: '4px',
            padding: '12px',
            textAlign: 'left',
            cursor: 'pointer',
          }}
        >
          <div style={{ fontFamily: 'var(--font-code)', fontSize: '10.5px', fontWeight: 800, color: leanClaudeMd ? 'var(--status-pass-fg)' : 'var(--status-fail-fg)' }}>
            TIER 1 // CLAUDE.MD: {leanClaudeMd ? 'CONCISE (<200L Doc Target)' : 'BLOATED (2,000L Dump)'}
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
            Boot cost: <strong>{claudeMdTokens.toLocaleString()} tokens</strong> (Illustrative)
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleToggle(setLazySkills)}
          style={{
            background: lazySkills ? 'var(--status-pass-bg)' : 'var(--status-fail-bg)',
            border: `1px solid ${lazySkills ? 'var(--status-pass-border)' : 'var(--status-fail-border)'}`,
            borderRadius: '4px',
            padding: '12px',
            textAlign: 'left',
            cursor: 'pointer',
          }}
        >
          <div style={{ fontFamily: 'var(--font-code)', fontSize: '10.5px', fontWeight: 800, color: lazySkills ? 'var(--status-pass-fg)' : 'var(--status-fail-fg)' }}>
            TIER 2 // .CLAUDE/SKILLS/: {lazySkills ? 'LAZY FRONTMATTER' : 'EAGER INLINED'}
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
            Boot cost: <strong>{skillsTokens.toLocaleString()} tokens</strong> (Illustrative)
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleToggle(setPokaYokeMcp)}
          style={{
            background: pokaYokeMcp ? 'var(--status-pass-bg)' : 'var(--status-fail-bg)',
            border: `1px solid ${pokaYokeMcp ? 'var(--status-pass-border)' : 'var(--status-fail-border)'}`,
            borderRadius: '4px',
            padding: '12px',
            textAlign: 'left',
            cursor: 'pointer',
          }}
        >
          <div style={{ fontFamily: 'var(--font-code)', fontSize: '10.5px', fontWeight: 800, color: pokaYokeMcp ? 'var(--status-pass-fg)' : 'var(--status-fail-fg)' }}>
            TIER 3 // MCP TOOL: {pokaYokeMcp ? 'POKA-YOKE SUMMARY' : 'RAW 40KB JSON DUMP'}
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
            Per-call cost: <strong>{mcpTokens.toLocaleString()} tokens</strong> (Illustrative)
          </div>
        </button>
      </div>

      {/* Context Allocation Meter */}
      <div className="bench-panel" style={{ padding: '14px', marginBottom: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-code)', fontSize: '11.5px', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
          <span>OVERHEAD CONSUMED: {totalUsed.toLocaleString()} TOKENS (ILLUSTRATIVE)</span>
          <strong style={{ color: freePct > 65 ? 'var(--status-pass-fg)' : 'var(--status-fail-fg)' }}>
            {freePct}% REASONING HEADROOM REMAINING
          </strong>
        </div>
        <div style={{ display: 'flex', height: '12px', borderRadius: '3px', overflow: 'hidden', background: 'var(--surface-inset)' }}>
          <div style={{ width: `${Math.round((claudeMdTokens / budgetCap) * 100)}%`, background: '#F59E0B', transition: 'width 0.25s ease' }} title="CLAUDE.md" />
          <div style={{ width: `${Math.round((skillsTokens / budgetCap) * 100)}%`, background: '#38BDF8', transition: 'width 0.25s ease' }} title="Skills" />
          <div style={{ width: `${Math.round((mcpTokens / budgetCap) * 100)}%`, background: '#FF5420', transition: 'width 0.25s ease' }} title="MCP Output" />
          <div style={{ flex: 1, background: '#10B981' }} title="Available Reasoning Space" />
        </div>
      </div>

      <div className="code-dark-box">
        {pokaYokeMcp
          ? `// POKA-YOKE AGENT TOOL OUTPUT (~180 tokens, high signal + recovery hint)\n{\n  "error_code": "INVALID_TENANT_SCOPE",\n  "culprit": "src/middleware/jwt.ts:48",\n  "actionable_fix": "Pass tenant_uuid (format: tnt_8ch) from session.org.id instead of numeric user.id"\n}`
          : `// RAW REST DUMP (~42,000 tokens of unfiltered stackframes & metadata)\n[{"event_id":"8f91a...","sdk":{"integrations":[...80 objects...]},"exception":{"stacktrace":{"frames":[...450 minified node_modules frames...]}}}]`}
      </div>
    </div>
  );
}

export function Stage3Simulator({ onInteract }) {
  const [valBpb, setValBpb] = useState(1.24);
  const [turn, setTurn] = useState(0);
  const [ratchetEnabled, setRatchetEnabled] = useState(true);
  const [log, setLog] = useState('[RATCHET READY]: Baseline commit recorded at val_bpb=1.240. Click run turn.');

  const runTurn = () => {
    playSound('seal');
    if (onInteract) onInteract(3);
    const nextTurn = turn + 1;
    setTurn(nextTurn);
    if (nextTurn % 2 === 1) {
      setValBpb(1.185);
      setLog(
        `[TURN ${nextTurn}]: Agent edited train.py. Immutable evaluator (prepare.py) passed: val_bpb improved 1.240 -> 1.185! [GIT COMMIT]: Automated commit recorded at HEAD.`
      );
    } else if (ratchetEnabled) {
      setValBpb(1.185);
      setLog(
        `[TURN ${nextTurn}]: Agent edited train.py. Regression detected: val_bpb degraded to 1.340! [RATCHET TRIGGERED]: Automated 'git reset --hard HEAD' executed. Working tree restored to 1.185.`
      );
    } else {
      setValBpb(1.34);
      setLog(
        `[TURN ${nextTurn} - NO RATCHET]: Agent edited train.py. val_bpb degraded to 1.340, and WITHOUT git reset --hard, the broken code stays in the working tree for Turn ${nextTurn + 1}!`
      );
    }
  };

  return (
    <div className="bench-card" style={{ marginTop: '14px', padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '6px' }}>
        <h4 style={{ fontFamily: 'var(--font-ui)', fontSize: '16px', fontWeight: 700 }}>
          Preview Simulator: Karpathy&apos;s Ratchet Loop (Immutable Evaluator + Git Reset)
        </h4>
        <span className="status-pill pass">DOC-PINNED PATTERN // KARPATHY AUTORESEARCH</span>
      </div>
      <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', marginBottom: '14px' }}>
        Model iteratively edits <code style={{ color: 'var(--accent)' }}>train.py</code> while{' '}
        <code style={{ color: 'var(--status-fail-fg)' }}>prepare.py</code> remains locked:
      </p>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div>
            <span style={{ fontFamily: 'var(--font-code)', fontSize: '11px', color: 'var(--text-muted)' }}>
              WORKING TREE val_bpb:
            </span>
            <span
              style={{
                fontFamily: 'var(--font-code)',
                fontSize: '18px',
                fontWeight: 800,
                color: valBpb <= 1.24 ? 'var(--status-pass-fg)' : 'var(--status-fail-fg)',
                marginLeft: '8px',
              }}
            >
              {valBpb.toFixed(3)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setRatchetEnabled((p) => !p);
              playSound('click');
              if (onInteract) onInteract(3);
            }}
            className="btn-secondary-instrument"
            style={{ padding: '6px 12px', fontSize: '11px' }}
          >
            {ratchetEnabled ? '🔒 Git Reset Ratchet: ENABLED' : '🔓 Git Reset Ratchet: DISABLED'}
          </button>
        </div>

        <button type="button" className="btn-primary-instrument" onClick={runTurn}>
          ▶ Run Autonomous Turn #{turn + 1}
        </button>
      </div>

      <div className="code-dark-box">{log}</div>
    </div>
  );
}

export function Stage4Simulator({ onInteract }) {
  const [topology, setTopology] = useState('subagents');
  const [filesToSearch, setFilesToSearch] = useState(20);

  const selectTopology = (t) => {
    playSound('click');
    setTopology(t);
    if (onInteract) onInteract(4);
  };

  const rawSearchTokens = filesToSearch * 3500;
  const leadContextTokens = topology === 'monolith' ? rawSearchTokens : filesToSearch * 180;

  const specs = {
    workflow: {
      title: 'Level 1: Deterministic Code Workflow (Prompt Chaining / Routing)',
      when: 'Steps are known upfront (e.g., Extract PDF -> Validate Schema -> Insert Row).',
      badge: '1x BASELINE TOKENS • DETERMINISTIC CONTROL FLOW',
      code: `// DO NOT spawn an autonomous multi-agent swarm when control flow is known:\nconst invoice = await extractInvoiceXml(rawPdfText);\nconst validation = validateDeterministicRules(invoice);\nif (!validation.ok) return routeToExceptionQueue(validation.errors);`,
    },
    subagents: {
      title: 'Level 2: Lead Orchestrator + Isolated Read-Only Subagents (.claude/agents/)',
      when: 'High-breadth exploration across many files where raw search output would pollute Lead Agent RAM.',
      badge: 'ISOLATED SEARCH CONTEXT • ~15x TOKENS VS CHAT (IN ANTHROPIC DATA)',
      code: `// .claude/agents/code-scout.md (tools: Read, Grep, Glob ONLY)\nLead Orchestrator (Clean Context: receives only ${leadContextTokens.toLocaleString()} summary tokens)\n  ├──► Subagent A: absorbs ${(rawSearchTokens / 2).toLocaleString()} raw tokens in disposable window -> returns 200-word brief\n  └──► Subagent B: absorbs ${(rawSearchTokens / 2).toLocaleString()} raw tokens in disposable window -> returns 200-word brief`,
    },
    monolith: {
      title: 'Anti-Pattern: Single Monolithic Context Window (No Subagent Firewall)',
      when: 'All raw grep/file reads are dumped directly into one shared session.',
      badge: 'CONTEXT POLLUTION WARNING',
      code: `// Single Agent reads ${filesToSearch} files sequentially into one shared context:\nLead Agent Context Polluted With: ${rawSearchTokens.toLocaleString()} raw file tokens!\n// Result: Earlier architectural constraints in CLAUDE.md suffer attention dilution.`,
    },
    stategraph: {
      title: 'Level 3: Checkpointed Cyclic StateGraph (LangGraph)',
      when: 'Standalone production service requiring cyclic retry edges, typed state, and Human-in-the-Loop pause/resume.',
      badge: 'TYPED STATE + PERSISTENT CHECKPOINTER',
      code: `const builder = new StateGraph(AuditState)\n  .addNode("scout", runIsolatedScout)\n  .addNode("patch", generatePatch)\n  .addNode("verify", runDeterministicVerifier)\n  .addConditionalEdges("verify", (state) => state.passed ? END : "patch");\nconst graph = builder.compile({ checkpointer: postgresSaver });`,
    },
  };

  const curr = specs[topology];

  return (
    <div className="bench-card" style={{ marginTop: '14px', padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '6px' }}>
        <h4 style={{ fontFamily: 'var(--font-ui)', fontSize: '16px', fontWeight: 700 }}>
          Preview Simulator: Topology Escalation &amp; Subagent Context Firewall
        </h4>
        <span className="status-pill pass">DOC-PINNED // ANTHROPIC BUILDING EFFECTIVE AGENTS</span>
      </div>
      <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', marginBottom: '14px' }}>
        Select a topology and adjust search breadth ({filesToSearch} files) to inspect Lead Agent context pollution:
      </p>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px' }}>
        {[
          { id: 'workflow', label: '1. Deterministic Workflow' },
          { id: 'subagents', label: '2. Isolated Subagents (Firewall)' },
          { id: 'stategraph', label: '3. Checkpointed StateGraph' },
          { id: 'monolith', label: '✗ Anti-Pattern: Monolith Dump' },
        ].map((btn) => {
          const active = topology === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => selectTopology(btn.id)}
              style={{
                background: active ? (btn.id === 'monolith' ? 'var(--status-fail-bg)' : 'var(--accent-soft)') : 'var(--surface-2)',
                border: `1px solid ${
                  active ? (btn.id === 'monolith' ? 'var(--status-fail-border)' : 'var(--accent-border)') : 'var(--border-subtle)'
                }`,
                padding: '7px 12px',
                borderRadius: '4px',
                fontFamily: 'var(--font-code)',
                fontSize: '11px',
                fontWeight: 700,
                color: active ? 'var(--text-main)' : 'var(--text-muted)',
                cursor: 'pointer',
              }}
            >
              {btn.label}
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px', fontFamily: 'var(--font-code)', fontSize: '11.5px', flexWrap: 'wrap' }}>
        <label htmlFor="files-slider">Files Explored ({filesToSearch} files):</label>
        <input
          id="files-slider"
          type="range"
          min="5"
          max="40"
          step="5"
          value={filesToSearch}
          onChange={(e) => {
            setFilesToSearch(Number(e.target.value));
            if (onInteract) onInteract(4);
          }}
        />
        <span style={{ color: topology === 'monolith' ? 'var(--status-fail-fg)' : 'var(--status-pass-fg)', fontWeight: 800 }}>
          Lead Context Load: {leadContextTokens.toLocaleString()} tokens (Illustrative)
        </span>
      </div>

      <div className="bench-panel" style={{ padding: '12px 14px', marginBottom: '12px' }}>
        <div className="tech-kicker" style={{ fontSize: '10.5px', color: 'var(--accent)' }}>
          {curr.badge}
        </div>
        <div style={{ fontFamily: 'var(--font-ui)', fontSize: '14.5px', fontWeight: 700, margin: '4px 0' }}>{curr.title}</div>
        <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          <strong>When to choose:</strong> {curr.when}
        </div>
      </div>

      <div className="code-dark-box">{curr.code}</div>
    </div>
  );
}

export function Stage5Simulator({ onInteract }) {
  const [eventCase, setEventCase] = useState(1);
  const [exitCode, setExitCode] = useState(2);

  const cases = {
    1: {
      stdin: '{"hook_event_name":"PreToolUse","tool_name":"Edit","tool_input":{"file_path":"prepare.py"}}',
      stderr2:
        "[FIREWALL BLOCKED (exit 2)]: Modification of protected benchmark file 'prepare.py' is prohibited by repository invariant.",
      stderr1: 'Hook error: script exited with status 1 (Non-blocking warning logged to user)',
      stderr0: '',
    },
    2: {
      stdin: '{"hook_event_name":"Stop","stop_hook_active":false,"cwd":"/workspace/repo"}',
      stderr2:
        '[STOP GATE REJECTED (exit 2)]: Stop hook ran `npm test` -> 2 unit tests failing in test_suite.py. Fix regressions before stopping.',
      stderr1: 'Hook error: test runner exited with non-blocking status 1',
      stderr0: '',
    },
  };

  const curr = cases[eventCase];

  return (
    <div className="bench-card" style={{ marginTop: '14px', padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '4px' }}>
        <h4 style={{ fontFamily: 'var(--font-ui)', fontSize: '16px', fontWeight: 700 }}>
          Preview Simulator: Hook Circuit Breaker (exit 2 vs exit 1)
        </h4>
        <span className="status-pill pass">DOC-PINNED FACT // CLAUDE CODE HOOKS SPEC</span>
      </div>
      <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', marginBottom: '16px' }}>
        Test how your hook script&apos;s return code alters Claude Code harness execution:
      </p>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '18px',
          paddingBottom: '14px',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-secondary-instrument"
            style={{
              padding: '6px 12px',
              fontSize: '11px',
              borderColor: eventCase === 1 ? 'var(--accent)' : 'var(--border-subtle)',
              color: eventCase === 1 ? 'var(--accent)' : 'var(--text-muted)',
            }}
            onClick={() => {
              setEventCase(1);
              playSound('click');
              if (onInteract) onInteract(5);
            }}
          >
            PreToolUse on prepare.py
          </button>
          <button
            type="button"
            className="btn-secondary-instrument"
            style={{
              padding: '6px 12px',
              fontSize: '11px',
              borderColor: eventCase === 2 ? 'var(--accent)' : 'var(--border-subtle)',
              color: eventCase === 2 ? 'var(--accent)' : 'var(--text-muted)',
            }}
            onClick={() => {
              setEventCase(2);
              playSound('click');
              if (onInteract) onInteract(5);
            }}
          >
            Stop Hook with Failing Tests
          </button>
        </div>

        <div style={{ display: 'flex', background: 'var(--surface-2)', border: '1px solid var(--border-subtle)', borderRadius: '4px', padding: '3px', gap: '3px', flexWrap: 'wrap' }}>
          {[
            { code: 0, label: 'exit 0 (Allow)', tone: 'fail' },
            { code: 1, label: 'exit 1 (Non-Block)', tone: 'warn' },
            { code: 2, label: 'exit 2 (Deterministic Block)', tone: 'pass' },
          ].map((btn) => {
            const active = exitCode === btn.code;
            return (
              <button
                key={btn.code}
                type="button"
                className={active ? `status-pill ${btn.tone}` : ''}
                style={{
                  background: active ? undefined : 'transparent',
                  color: active ? undefined : 'var(--text-muted)',
                  border: active ? undefined : 'none',
                  padding: '6px 11px',
                  borderRadius: '3px',
                  fontFamily: 'var(--font-code)',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
                onClick={() => {
                  setExitCode(btn.code);
                  playSound('click');
                  if (onInteract) onInteract(5);
                }}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
        <div>
          <div className="tech-kicker" style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginBottom: '4px' }}>
            STDIN PIPED TO HOOK SCRIPT:
          </div>
          <div className="code-dark-box">{curr.stdin}</div>
        </div>

        <div>
          <div className="tech-kicker" style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginBottom: '4px' }}>
            STDERR FEEDBACK CHANNEL:
          </div>
          <div className="code-dark-box" style={{ color: exitCode === 2 ? '#4ADE80' : exitCode === 1 ? '#FBBF24' : '#94A3B8' }}>
            {exitCode === 2 ? curr.stderr2 : exitCode === 1 ? curr.stderr1 : '(No stderr generated. Tool executes cleanly.)'}
          </div>
        </div>
      </div>

      <div
        className={`status-callout ${exitCode === 2 ? 'pass' : exitCode === 1 ? 'warn' : 'fail'}`}
        style={{ marginTop: '14px', fontFamily: 'var(--font-code)', fontSize: '12px' }}
      >
        {exitCode === 2 && (
          <span>
            <strong>DETERMINISTIC INTERLOCK ENGAGED (EXIT 2):</strong> Tool execution halted before touching disk. Stderr
            piped back to Claude for self-correction.
          </span>
        )}
        {exitCode === 1 && (
          <span>
            <strong>SPEC GOTCHA (EXIT 1):</strong> Warning logged, but tool execution was NOT blocked! The file on disk
            was modified.
          </span>
        )}
        {exitCode === 0 && (
          <span>
            <strong>TOOL ALLOWED (EXIT 0):</strong> Gate opened. Tool executed on disk without restriction.
          </span>
        )}
      </div>
    </div>
  );
}

export function Stage6Simulator({ onInteract }) {
  const [candidateId, setCandidateId] = useState('migration');

  const candidates = {
    migration: {
      name: 'Candidate A: Automated React 17 -> 19 Codebase Migrator',
      deterministicScriptFits: false,
      hasObjectiveVerifier: true,
      computeCostUsd: 1.85,
      outcomeValueUsd: 120.0,
      verdict: 'GREENLIGHT FOR 5-LAYER CAPSTONE',
      reason: 'Requires multi-file contextual edits + has deterministic compiler/test verifier + ~65x outcome-to-compute ratio (Illustrative).',
    },
    invoices: {
      name: 'Candidate B: Nightly Stripe-to-QuickBooks CSV Sync',
      deterministicScriptFits: true,
      hasObjectiveVerifier: true,
      computeCostUsd: 4.5,
      outcomeValueUsd: 2.0,
      verdict: 'KILL AGENT -> WRITE 80 LINES OF STANDARD CODE',
      reason: 'Deterministic API webhook solves 100% of this at $0 token cost and zero hallucination risk.',
    },
    viralCopy: {
      name: 'Candidate C: Unattended 50-Turn Autonomous Brand Poem Loop',
      deterministicScriptFits: false,
      hasObjectiveVerifier: false,
      computeCostUsd: 6.2,
      outcomeValueUsd: 15.0,
      verdict: 'KILL AUTONOMOUS LOOP -> RESTRICT TO STAGE 01 HUMAN DRAFTING',
      reason: 'No objective non-gameable evaluator (prepare.py). Looping an LLM judging its own poetry amplifies sycophantic drift.',
    },
  };

  const curr = candidates[candidateId];

  return (
    <div className="bench-card" style={{ marginTop: '14px', padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '6px' }}>
        <h4 style={{ fontFamily: 'var(--font-ui)', fontSize: '16px', fontWeight: 700 }}>
          Preview Simulator: Capstone Architecture &amp; Viability Gate
        </h4>
        <span className="status-pill warn">ILLUSTRATIVE ECONOMICS MODEL</span>
      </div>
      <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', marginBottom: '14px' }}>
        Test proposed systems against the 3 architectural disqualifiers before wiring a 5-layer agent:
      </p>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px' }}>
        {Object.entries(candidates).map(([id, item]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setCandidateId(id);
              playSound('click');
              if (onInteract) onInteract(6);
            }}
            style={{
              background: candidateId === id ? 'var(--accent-soft)' : 'var(--surface-2)',
              border: `1px solid ${candidateId === id ? 'var(--accent-border)' : 'var(--border-subtle)'}`,
              color: candidateId === id ? 'var(--text-main)' : 'var(--text-muted)',
              padding: '8px 12px',
              borderRadius: '4px',
              fontFamily: 'var(--font-code)',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {item.name}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '14px' }}>
        <div className="bench-panel" style={{ padding: '12px' }}>
          <div className="tech-kicker" style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
            GATE 1: NORMAL CODE FITS?
          </div>
          <div
            style={{
              fontWeight: 800,
              fontSize: '13.5px',
              color: curr.deterministicScriptFits ? 'var(--status-fail-fg)' : 'var(--status-pass-fg)',
              marginTop: '4px',
            }}
          >
            {curr.deterministicScriptFits ? 'YES (Disqualify LLM Swarm)' : 'NO (Requires Dynamic Reasoning)'}
          </div>
        </div>

        <div className="bench-panel" style={{ padding: '12px' }}>
          <div className="tech-kicker" style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
            GATE 2: IMMUTABLE VERIFIER?
          </div>
          <div
            style={{
              fontWeight: 800,
              fontSize: '13.5px',
              color: curr.hasObjectiveVerifier ? 'var(--status-pass-fg)' : 'var(--status-fail-fg)',
              marginTop: '4px',
            }}
          >
            {curr.hasObjectiveVerifier ? 'YES (Deterministic Test/Gate)' : 'NO (Subjective Drift Risk)'}
          </div>
        </div>

        <div className="bench-panel" style={{ padding: '12px' }}>
          <div className="tech-kicker" style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
            GATE 3: ILLUSTRATIVE MARGIN
          </div>
          <div style={{ fontWeight: 800, fontSize: '13.5px', marginTop: '4px' }}>
            ${curr.computeCostUsd.toFixed(2)} compute vs ${curr.outcomeValueUsd.toFixed(2)} value
          </div>
        </div>
      </div>

      <div
        className={`status-callout ${candidateId === 'migration' ? 'pass' : 'fail'}`}
        style={{ fontFamily: 'var(--font-code)', fontSize: '12px' }}
      >
        <strong>VERDICT [{curr.verdict}]:</strong> {curr.reason}
      </div>
    </div>
  );
}
