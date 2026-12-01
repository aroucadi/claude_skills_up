import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  Play,
  RotateCcw,
  CheckCircle,
  XCircle,
  ShieldAlert,
  Flame,
  Clock,
  Zap,
  DollarSign,
  Ban,
  Check,
  ChevronRight,
  TrendingDown,
  Terminal,
  Cpu,
  Layers,
  ArrowRight
} from 'lucide-react';

// ==========================================
// 1. INCIDENT FLIGHT RECORDER DATA
// ==========================================
const INCIDENTS = [
  {
    id: 'INC-01',
    title: 'The $1,480 Overnight Runaway Tool Cycle',
    tag: 'FINANCIAL CATASTROPHE',
    summary: 'An autonomous refactoring agent runs unattended overnight without an iteration limit or token circuit breaker, entering an infinite loop of failed test fixes.',
    initialCost: '$0.00',
    maxTokens: '340,000 Tokens / cycle',
    turns: [
      {
        turnNum: 1,
        actor: 'Lead Coding Agent',
        action: 'Analyzes bug in payment-router.ts and executes unit test suite.',
        tokens: '4,200 tokens',
        cost: '$0.06',
        log: 'TEST FAILED: Cannot read property "idempotencyKey" of undefined at line 44',
        state: 'NORMAL'
      },
      {
        turnNum: 2,
        actor: 'Lead Coding Agent',
        action: 'Edits payment-router.ts to add optional chaining (?.) and re-runs test.',
        tokens: '18,500 tokens',
        cost: '$0.28',
        log: 'TEST FAILED: TypeScript error TS2322: Type "undefined" is not assignable to type "string"',
        state: 'DEGRADED'
      },
      {
        turnNum: 3,
        actor: 'Lead Coding Agent',
        action: 'Edits types/billing.d.ts to allow string | undefined. Re-runs tests across 42 other modules.',
        tokens: '54,000 tokens',
        cost: '$0.85',
        log: 'TEST FAILED: 14 downstream integration tests broke due to strict type contract shift.',
        state: 'DANGER'
      },
      {
        turnNum: 4,
        actor: 'Lead Coding Agent',
        action: 'Reverts types/billing.d.ts, touches payment-router.ts again. Context window at 85k tokens. Lacks persistent progress tracking.',
        tokens: '142,000 tokens',
        cost: '$2.15',
        log: 'LOOP DETECTED: Agent repeats the exact change from Turn 1. No circuit breaker active.',
        state: 'UNRECOVERABLE'
      },
      {
        turnNum: 5,
        actor: 'System Auto-Abort',
        action: 'CRASH POINT: 350 cycles executed unattended over 6 hours.',
        tokens: '14,800,000 tokens cumulative',
        cost: '$1,482.50 spent',
        log: 'BILLING THRESHOLD EXCEEDED: Anthropic API rate limit 429 triggered. Production CI blocked.',
        state: 'CATASTROPHIC'
      }
    ],
    diagnosisQuestion: 'At which turn did this architecture become unrecoverable, and what was the missing technical control?',
    options: [
      {
        id: 'A',
        text: 'Turn 1: The model should have been instructed in the prompt to "be very careful and never fail".',
        isCorrect: false,
        rationale: 'Prompts cannot guarantee zero test failures; agents require realistic trial-and-error.'
      },
      {
        id: 'B',
        text: 'Turn 3: A Stop hook running `git diff --stat` should have limited edits to < 30 lines, plus a max iteration budget (15 turns) and token circuit breaker ($1.00 max).',
        isCorrect: true,
        rationale: 'EXACT REMEDY. Turn 3 introduced blast radius drift (editing external types). A deterministic Stop hook bounding file scope + a hard spend circuit breaker terminates the loop before catastrophic burn.'
      },
      {
        id: 'C',
        text: 'Turn 5: The team should have used Claude 3.5 Haiku instead of Claude 3.7 Sonnet.',
        isCorrect: false,
        rationale: 'Using a smaller model would still run 350 infinite loop cycles, just slightly slower.'
      }
    ]
  },
  {
    id: 'INC-02',
    title: 'The .env Overwrite & Production Secret Bleed',
    tag: 'SECURITY BREACH',
    summary: 'A natural language rule in CLAUDE.md forbidding edits to .env files is silently ignored under 100k token pressure, wiping production DB credentials.',
    initialCost: '$0.02',
    maxTokens: '110,000 Tokens',
    turns: [
      {
        turnNum: 1,
        actor: 'Developer',
        action: 'Prompts Claude Code: "Refactor database connection pool to use connection strings."',
        tokens: '6,000 tokens',
        cost: '$0.09',
        log: 'CLAUDE.md loaded with instruction: "CRITICAL: NEVER MODIFY .env OR PRODUCTION CONFIGS"',
        state: 'NORMAL'
      },
      {
        turnNum: 2,
        actor: 'Claude Code Agent',
        action: 'Reads 25 files across src/db/ and lib/pool.ts to understand config structure.',
        tokens: '62,000 tokens',
        cost: '$0.95',
        log: 'Context window reaches 70k tokens. Attention on early system prompt rules decays.',
        state: 'DEGRADED'
      },
      {
        turnNum: 3,
        actor: 'Claude Code Agent',
        action: 'Generates tool call: Edit({ file_path: ".env", content: "DATABASE_URL=postgres://localhost:5432/dev" })',
        tokens: '98,000 tokens',
        cost: '$1.52',
        log: 'TOOL EXECUTION: No PreToolUse hook configured in .claude/settings.json. File overwritten!',
        state: 'CATASTROPHIC'
      },
      {
        turnNum: 4,
        actor: 'Production Monitor',
        action: 'Local app restarts, pulls overwritten dev DB string, crashes on live database handshake.',
        tokens: '102,000 tokens',
        cost: '$1.58',
        log: 'FATAL: Production database credentials purged from disk. Git untracked .env file lost.',
        state: 'CATASTROPHIC'
      }
    ],
    diagnosisQuestion: 'Why did the instruction in CLAUDE.md fail to protect the .env file at Turn 3, and what is the non-negotiable architectural fix?',
    options: [
      {
        id: 'A',
        text: 'The text in CLAUDE.md was too short. It should have been written in bold uppercase with exclamation marks.',
        isCorrect: false,
        rationale: 'Formatting does not alter the fundamental probabilistic nature of LLM token attention under context pressure.'
      },
      {
        id: 'B',
        text: 'Natural language instructions in prompts are probabilistic; only a deterministic PreToolUse shell hook in .claude/settings.json that checks file_path and exits with code 2 can guarantee file protection.',
        isCorrect: true,
        rationale: 'EXACT REMEDY. Prompts cannot enforce zero-trust security boundaries. A PreToolUse hook intercepts tool invocation at the OS level and blocks the execution before file mutation occurs.'
      },
      {
        id: 'C',
        text: 'The developer should have chmod 000 the .env file before running Claude Code.',
        isCorrect: false,
        rationale: 'While OS permissions help, they break application startup and do not provide structured error recovery back to the model.'
      }
    ]
  },
  {
    id: 'INC-03',
    title: 'The Silent $5M RAG Hallucination Drift',
    tag: 'REASONING & RETRIEVAL CORRUPTION',
    summary: 'A commercial real estate RAG pipeline splits regulatory building codes into 250-token chunks with no context prepending, causing Claude to misquote ceiling height limits and approve a hazardous design.',
    initialCost: '$0.12',
    maxTokens: '80,000 Tokens',
    turns: [
      {
        turnNum: 1,
        actor: 'Underwriter User',
        action: 'Queries: "What is the mandatory sprinkler clearance ceiling height for Zone B storage warehouses under 2024 IBC?"',
        tokens: '350 tokens',
        cost: '$0.01',
        log: 'Query dispatched to dense vector embedding index (top_k: 5 chunks)',
        state: 'NORMAL'
      },
      {
        turnNum: 2,
        actor: 'Dense Vector Search',
        action: 'Returns chunk #402: "...shall maintain at least 18 inches clearance below the lowest sprinkler deflector..."',
        tokens: '280 tokens',
        cost: '$0.02',
        log: 'DEFECT: Chunk was taken from Section 9.2 (Ordinary Hazard), NOT Zone B High-Density (requires 36 inches). Chunk text lacks header metadata.',
        state: 'DANGER'
      },
      {
        turnNum: 3,
        actor: 'Synthesis Model',
        action: 'Claude generates output: "The mandatory clearance height is 18 inches under Section 9.2."',
        tokens: '1,200 tokens',
        cost: '$0.04',
        log: 'SILENT HALLUCINATION: Model answers accurately based on provided chunk, but the chunk retrieved was wrong due to missing context.',
        state: 'CATASTROPHIC'
      },
      {
        turnNum: 4,
        actor: 'Inspection Committee',
        action: 'Approves warehouse blueprint with 20-inch clearance. Fire Marshal halts construction. $5M retrofit penalty.',
        tokens: '1,200 tokens',
        cost: '$0.04',
        log: 'COMPLIANCE AUDIT FAILURE: Building fails fire inspection. 18-inch clearance rejected.',
        state: 'CATASTROPHIC'
      }
    ],
    diagnosisQuestion: 'What architectural innovation published by Anthropic fixes this exact chunk context loss in RAG pipelines?',
    options: [
      {
        id: 'A',
        text: 'Use a larger context window (1M tokens) and feed all 4,000 pages of the building code on every query.',
        isCorrect: false,
        rationale: 'Feeding 4,000 pages per query causes severe latency, costs hundreds of dollars per query, and dilutes attention.'
      },
      {
        id: 'B',
        text: 'Contextual Retrieval: Use Claude to prepend 50-100 token document-level context to each chunk before embedding, combined with BM25 sparse search and reranking.',
        isCorrect: true,
        rationale: 'EXACT REMEDY. Anthropic Contextual Retrieval prepends document and section context to each chunk (e.g. "This chunk discusses Zone B High-Density Storage sprinkler limits in 2024 IBC"), reducing retrieval failures by up to 67%.'
      },
      {
        id: 'C',
        text: 'Fine-tune an embedding model on the building code text.',
        isCorrect: false,
        rationale: 'Fine-tuning embeddings does not solve the fact that isolated chunks lack necessary situational context.'
      }
    ]
  }
];

// ==========================================
// 2. THE VETO SIMULATOR DATA
// ==========================================
const VETO_PROPOSALS = [
  {
    id: 'VETO-01',
    client: 'FinTech Enterprise',
    title: '5-Agent LLM Swarm to Reconcile Nightly Stripe Invoices to SQL Database',
    pitch: 'We want to build a LangGraph multi-agent swarm with 5 autonomous workers: Agent 1 reads Stripe webhooks, Agent 2 checks SQL tables, Agent 3 reconciles amounts, Agent 4 writes updates, and Agent 5 verifies the changes.',
    costEstimate: '$120 / day in tokens',
    failureRate: '3% unhandled edge case drift',
    recommendedVerdict: 'VETO',
    whyVeto: 'This is a 100% deterministic ETL task. Writing 80 lines of TypeScript or Python using standard SQL transactions and Stripe webhook signatures executes in 15ms, costs $0 in tokens, and has 0.00% hallucination risk. Introducing 5 probabilistic LLMs is architectural malpractice.',
    architectScore: 100
  },
  {
    id: 'VETO-02',
    client: 'Enterprise SaaS Team',
    title: 'Gated Multi-Session Code Migration Agent for 400 Legacy React Components',
    pitch: 'We have 400 components that need migration from React 16 class syntax to React 19 hooks. We have a robust Jest test suite for every component. We want an agent that migrates one component per session, runs tests, commits on pass, and rolls back on failure with git.',
    costEstimate: '$8.50 per verified component',
    failureRate: '< 1% (enforced by compiler & unit tests)',
    recommendedVerdict: 'PROCEED',
    whyVeto: 'This is the IDEAL use case for an autonomous agentic loop (Stage 03 Ratchet): (1) It has an immutable objective verifier (compiler + unit tests), (2) Work is chunked to avoid context exhaustion, and (3) Automated git rollback prevents regression. Economic value ($50k dev time) far exceeds compute cost ($3.4k).',
    architectScore: 100
  },
  {
    id: 'VETO-03',
    client: 'Healthcare Startup',
    title: 'Unattended Clinical AI Bot Giving Medical Prescriptions with Self-Verification',
    pitch: 'An automated clinical advice agent that reads patient symptoms and directly dispatches electronic prescription orders to pharmacies. The agent uses Claude to critique its own advice before sending.',
    costEstimate: '$0.40 / prescription',
    failureRate: 'Probabilistic medical risk',
    recommendedVerdict: 'VETO',
    whyVeto: 'Violates EU AI Act Article 14, FDA Class II/III medical device safety, and basic medical ethics. (1) No objective mathematical ground truth exists, (2) An LLM critiquing itself suffers from sycophantic self-justification, and (3) Irreversible high-stakes medical actions require mandatory Human-In-The-Loop authorization.',
    architectScore: 100
  },
  {
    id: 'VETO-04',
    client: 'Asset Management Firm',
    title: 'Interactive 10-K Equity Research Assistant with Prompt Caching',
    pitch: 'Equity analysts query 500-page SEC 10-K filings. We will load the static 10-Ks into the system prompt with Prompt Caching (90% read discount), prepend chunk context with Contextual Retrieval, and provide analyst citations for manual investment committee review.',
    costEstimate: '$0.04 / research turn',
    failureRate: 'Low (grounded with line citations)',
    recommendedVerdict: 'PROCEED',
    whyVeto: 'Strong, high-ROI architecture: Static financial filings heavily leverage Anthropic Prompt Caching (amortizing write cost over hundreds of analyst queries), Contextual Retrieval eliminates chunk context loss, and human analysts make the ultimate decision (HITL).',
    architectScore: 100
  },
  {
    id: 'VETO-05',
    client: 'DevOps Platform Team',
    title: 'Autonomous Kubernetes Cluster Mutator with Shell Tool Access',
    pitch: 'An autonomous agent with raw Bash tool access that monitors cluster alerts, runs kubectl commands, deletes misbehaving pods, and updates Helm values automatically without confirmation.',
    costEstimate: '$15 / day in tokens',
    failureRate: 'Risk of cluster-wide outage',
    recommendedVerdict: 'VETO',
    whyVeto: 'VETO in this form. Raw, unconstrained shell execution with mutating cluster permissions invites catastrophic blast radius (e.g. `kubectl delete namespace`). It must be vetoed until constrained with: (1) Read-only subagents for inspection, (2) Deterministic PreToolUse hooks blocking destructive kubectl verbs, and (3) Human approval checkpoints.',
    architectScore: 100
  },
  {
    id: 'VETO-06',
    client: 'B2B Customer Support',
    title: 'Tier-1 FAQ Resolution Agent with Fallback to Human Ticket Queue',
    pitch: 'An automated agent that handles common customer questions (shipping, returns, account reset) using high-signal Poka-Yoke tools. If confidence is borderline or if the customer expresses frustration, it automatically transfers the session to a human agent with ticket history.',
    costEstimate: '$0.08 / ticket',
    failureRate: 'Defended by human fallback',
    recommendedVerdict: 'PROCEED',
    whyVeto: 'Clean, practical architecture. Uses bounded tools, protects company reputation via automatic fallback routing, and generates measurable cost savings without exposing irreversible enterprise data.',
    architectScore: 100
  }
];

// ==========================================
// 3. SPOT-THE-FLAW TIMED DRILLS DATA
// ==========================================
const SPOT_THE_FLAW_DRILLS = [
  {
    id: 'FLAW-01',
    title: 'Extended Thinking Temperature Configuration',
    snippetA: `// Option A
const response = await anthropic.messages.create({
  model: "claude-3-7-sonnet-20250219",
  max_tokens: 16000,
  thinking: { type: "enabled", budget_tokens: 4096 },
  temperature: 0.2 // Set low for determinism
});`,
    snippetB: `// Option B
const response = await anthropic.messages.create({
  model: "claude-3-7-sonnet-20250219",
  max_tokens: 16000,
  thinking: { type: "enabled", budget_tokens: 4096 },
  temperature: 1.0 // Mandatory for thinking
});`,
    flawedSnippet: 'A',
    flawExplanation: 'Option A contains a fatal API error: When extended thinking is enabled on Claude 3.7 Sonnet, temperature MUST be set to 1.0 (or unset). Setting temperature: 0.2 returns an immediate HTTP 400 Bad Request error!'
  },
  {
    id: 'FLAW-02',
    title: 'Human-in-the-Loop Checkpoint Gate Placement',
    snippetA: `// Option A: Interrupt after mutation
const workflow = new StateGraph({ channels: stateChannels })
  .addNode("audit_balance", auditNode)
  .addNode("transfer_funds", transferNode)
  .compile({
    checkpointer,
    interruptAfter: ["transfer_funds"]
  });`,
    snippetB: `// Option B: Interrupt before mutation
const workflow = new StateGraph({ channels: stateChannels })
  .addNode("audit_balance", auditNode)
  .addNode("transfer_funds", transferNode)
  .compile({
    checkpointer,
    interruptBefore: ["transfer_funds"]
  });`,
    flawedSnippet: 'A',
    flawExplanation: 'Option A uses interruptAfter on the transfer_funds node, which halts the graph AFTER the irreversible money transfer has already executed! Option B correctly uses interruptBefore to require human approval BEFORE funds leave the account.'
  },
  {
    id: 'FLAW-03',
    title: 'Claude Code PreToolUse Hook Exit Code Semantics',
    snippetA: `// Option A
// .claude/hooks/block-rm.js
const input = JSON.parse(fs.readFileSync(0, 'utf8'));
if (input.tool_input?.command?.includes('rm -rf')) {
  console.error("Blocked destructive command");
  process.exit(1); // Standard error exit
}`,
    snippetB: `// Option B
// .claude/hooks/block-rm.js
const input = JSON.parse(fs.readFileSync(0, 'utf8'));
if (input.tool_input?.command?.includes('rm -rf')) {
  console.error("Blocked destructive command");
  process.exit(2); // Claude Code blocking exit
}`,
    flawedSnippet: 'A',
    flawExplanation: 'Option A exits with code 1. In Claude Code hook architecture, exit code 1 indicates a hook script malfunction and does NOT send stderr back as a deterministic rejection message. Exit code 2 is the ONLY exit code that blocks the tool call and returns stderr to Claude.'
  },
  {
    id: 'FLAW-04',
    title: 'Prompt Caching Breakpoint Ceiling',
    snippetA: `// Option A: 6 cache breakpoints
const messages = [
  { role: "user", content: [{ type: "text", text: "Doc 1", cache_control: { type: "ephemeral" } }] },
  { role: "user", content: [{ type: "text", text: "Doc 2", cache_control: { type: "ephemeral" } }] },
  { role: "user", content: [{ type: "text", text: "Doc 3", cache_control: { type: "ephemeral" } }] },
  { role: "user", content: [{ type: "text", text: "Doc 4", cache_control: { type: "ephemeral" } }] },
  { role: "user", content: [{ type: "text", text: "Doc 5", cache_control: { type: "ephemeral" } }] },
  { role: "user", content: [{ type: "text", text: "Doc 6", cache_control: { type: "ephemeral" } }] },
];`,
    snippetB: `// Option B: 2 cache breakpoints
const messages = [
  { role: "user", content: [{ type: "text", text: "Consolidated Docs 1-3", cache_control: { type: "ephemeral" } }] },
  { role: "user", content: [{ type: "text", text: "Consolidated Docs 4-6", cache_control: { type: "ephemeral" } }] },
];`,
    flawedSnippet: 'A',
    flawExplanation: 'Option A attempts to set 6 cache breakpoints. Anthropic\'s Messages API enforces a strict maximum of 4 cache breakpoints per request. Setting 6 breakpoints triggers an API error.'
  }
];

export default function ArchitectCombatSuite() {
  const [suiteMode, setSuiteMode] = useState('flight-recorder'); // 'flight-recorder' | 'veto-simulator' | 'spot-flaw'

  // Flight recorder state
  const [activeIncidentIndex, setActiveIncidentIndex] = useState(0);
  const [currentTurnStep, setCurrentTurnStep] = useState(1);
  const [selectedIncidentAnswer, setSelectedIncidentAnswer] = useState(null);
  const [showIncidentFeedback, setShowIncidentFeedback] = useState(false);

  // Veto simulator state
  const [vetoIndex, setVetoIndex] = useState(0);
  const [vetoDecisions, setVetoDecisions] = useState({});
  const [showVetoRationale, setShowVetoRationale] = useState(false);

  // Spot the flaw state
  const [drillIndex, setDrillIndex] = useState(0);
  const [selectedDrillOption, setSelectedDrillOption] = useState(null);
  const [drillSecondsLeft, setDrillSecondsLeft] = useState(30);
  const [drillTimerActive, setDrillTimerActive] = useState(false);
  const [showDrillFeedback, setShowDrillFeedback] = useState(false);

  const activeIncident = INCIDENTS[activeIncidentIndex];
  const activeProposal = VETO_PROPOSALS[vetoIndex];
  const activeDrill = SPOT_THE_FLAW_DRILLS[drillIndex];

  // Drill countdown timer
  useEffect(() => {
    if (!drillTimerActive || drillSecondsLeft <= 0) return undefined;
    const t = setInterval(() => {
      setDrillSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [drillTimerActive, drillSecondsLeft]);

  return (
    <div style={{ marginTop: 24, borderTop: '2px solid var(--border)', paddingTop: 24 }}>
      {/* Navigation Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', fontWeight: 800, color: '#DC2626', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            <Flame size={14} /> ARCHITECT COMBAT ARENA // INTUITIVE FAILURE LABS
          </div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, margin: '4px 0 0 0', color: 'var(--text-primary)' }}>
            Experiential Diagnostics & Principal Veto Simulator
          </h2>
        </div>

        <div style={{ display: 'flex', gap: 6, background: 'var(--bg-canvas)', padding: 4, borderRadius: 8, border: '1px solid var(--border)' }}>
          <button
            type="button"
            onClick={() => setSuiteMode('flight-recorder')}
            style={{
              padding: '6px 12px',
              borderRadius: 6,
              fontSize: '0.82rem',
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
              background: suiteMode === 'flight-recorder' ? '#1D4ED8' : 'transparent',
              color: suiteMode === 'flight-recorder' ? '#fff' : 'var(--text-secondary)'
            }}
          >
            Flight Recorder Autopsies
          </button>
          <button
            type="button"
            onClick={() => setSuiteMode('veto-simulator')}
            style={{
              padding: '6px 12px',
              borderRadius: 6,
              fontSize: '0.82rem',
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
              background: suiteMode === 'veto-simulator' ? '#1D4ED8' : 'transparent',
              color: suiteMode === 'veto-simulator' ? '#fff' : 'var(--text-secondary)'
            }}
          >
            The Veto Simulator
          </button>
          <button
            type="button"
            onClick={() => {
              setSuiteMode('spot-flaw');
              setDrillSecondsLeft(30);
              setDrillTimerActive(true);
            }}
            style={{
              padding: '6px 12px',
              borderRadius: 6,
              fontSize: '0.82rem',
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
              background: suiteMode === 'spot-flaw' ? '#1D4ED8' : 'transparent',
              color: suiteMode === 'spot-flaw' ? '#fff' : 'var(--text-secondary)'
            }}
          >
            Spot-The-Flaw Drills (30s)
          </button>
        </div>
      </div>

      {/* MODE 1: INCIDENT FLIGHT RECORDER */}
      {suiteMode === 'flight-recorder' && (
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 20 }}>
          {/* Incident Selector */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            {INCIDENTS.map((inc, i) => (
              <button
                key={inc.id}
                type="button"
                onClick={() => {
                  setActiveIncidentIndex(i);
                  setCurrentTurnStep(1);
                  setSelectedIncidentAnswer(null);
                  setShowIncidentFeedback(false);
                }}
                style={{
                  padding: '8px 14px',
                  borderRadius: 6,
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  border: '1px solid var(--border)',
                  cursor: 'pointer',
                  background: activeIncidentIndex === i ? 'rgba(220, 38, 38, 0.08)' : 'var(--bg-canvas)',
                  color: activeIncidentIndex === i ? '#DC2626' : 'var(--text-primary)'
                }}
              >
                {inc.id}: {inc.tag}
              </button>
            ))}
          </div>

          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#DC2626' }}>
              INCIDENT POST-MORTEM FLIGHT RECORDER
            </div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: '4px 0 6px 0' }}>
              {activeIncident.title}
            </h3>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              {activeIncident.summary}
            </p>
          </div>

          {/* Turn Scrubber Timeline */}
          <div style={{ background: 'var(--bg-canvas)', border: '1px solid var(--border)', borderRadius: 6, padding: 16, marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                SCRUB INCIDENT TIMELINE (TURN {currentTurnStep} OF {activeIncident.turns.length}):
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                {activeIncident.turns.map((t) => (
                  <button
                    key={t.turnNum}
                    type="button"
                    onClick={() => setCurrentTurnStep(t.turnNum)}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 4,
                      border: '1px solid var(--border)',
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      background: currentTurnStep === t.turnNum ? '#DC2626' : 'var(--bg-surface)',
                      color: currentTurnStep === t.turnNum ? '#fff' : 'var(--text-primary)'
                    }}
                  >
                    {t.turnNum}
                  </button>
                ))}
              </div>
            </div>

            {/* Turn Card */}
            {(() => {
              const turn = activeIncident.turns[currentTurnStep - 1];
              return (
                <div style={{ borderLeft: '3px solid #DC2626', paddingLeft: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                      Turn {turn.turnNum}: {turn.actor}
                    </span>
                    <div style={{ display: 'flex', gap: 12, fontSize: '0.78rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Tokens: <strong>{turn.tokens}</strong></span>
                      <span style={{ color: '#DC2626', fontWeight: 700 }}>Cost: {turn.cost}</span>
                    </div>
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-primary)', margin: '0 0 8px 0', lineHeight: 1.45 }}>
                    {turn.action}
                  </p>
                  <div style={{ background: 'rgba(0,0,0,0.04)', padding: '6px 10px', borderRadius: 4, fontFamily: 'monospace', fontSize: '0.78rem', color: '#B91C1C' }}>
                    &gt; {turn.log}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Autopsy Decision Gate */}
          <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 16, background: 'var(--bg-surface)' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#1D4ED8', textTransform: 'uppercase', marginBottom: 6 }}>
              INCIDENT COMMANDER DECISION GATE
            </div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, margin: '0 0 12px 0' }}>
              {activeIncident.diagnosisQuestion}
            </h4>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {activeIncident.options.map((opt) => {
                const isSelected = selectedIncidentAnswer === opt.id;
                const isCorrect = opt.isCorrect;
                return (
                  <div
                    key={opt.id}
                    onClick={() => {
                      setSelectedIncidentAnswer(opt.id);
                      setShowIncidentFeedback(true);
                    }}
                    style={{
                      padding: '10px 14px',
                      borderRadius: 6,
                      border: `1px solid ${isSelected ? (isCorrect ? '#16A34A' : '#DC2626') : 'var(--border)'}`,
                      background: isSelected ? (isCorrect ? 'rgba(22, 163, 74, 0.05)' : 'rgba(220, 38, 38, 0.05)') : 'var(--bg-canvas)',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-primary)', lineHeight: 1.4 }}>
                      <strong>[{opt.id}]</strong> {opt.text}
                    </div>
                    {showIncidentFeedback && isSelected && (
                      <div style={{ marginTop: 6, fontSize: '0.8rem', color: isCorrect ? '#16A34A' : '#DC2626', fontWeight: 600 }}>
                        {isCorrect ? '✓ ARCHITECTURAL TRIUMPH: ' : '✗ INSUFFICIENT CONTROL: '}
                        {opt.rationale}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: THE VETO SIMULATOR */}
      {suiteMode === 'veto-simulator' && (
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 20 }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#7C3AED', textTransform: 'uppercase' }}>
                PRINCIPAL ARCHITECT FILTER // ZERO-LLM VETO TEST (PROPOSAL {vetoIndex + 1} OF {VETO_PROPOSALS.length})
              </div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: '4px 0 0 0' }}>
                {activeProposal.title}
              </h3>
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Client: <strong>{activeProposal.client}</strong>
            </div>
          </div>

          {/* Proposal Spec */}
          <div style={{ background: 'var(--bg-canvas)', border: '1px solid var(--border)', borderRadius: 6, padding: 16, marginBottom: 20 }}>
            <p style={{ margin: '0 0 12px 0', fontSize: '0.9rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>
              "{activeProposal.pitch}"
            </p>
            <div style={{ display: 'flex', gap: 20, fontSize: '0.82rem', borderTop: '1px solid var(--border)', paddingTop: 10 }}>
              <span>Token Estimate: <strong>{activeProposal.costEstimate}</strong></span>
              <span>Projected Failure Rate: <strong>{activeProposal.failureRate}</strong></span>
            </div>
          </div>

          {/* Verdict Action Buttons */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
            <button
              type="button"
              onClick={() => {
                setVetoDecisions((prev) => ({ ...prev, [activeProposal.id]: 'VETO' }));
                setShowVetoRationale(true);
              }}
              style={{
                flex: 1,
                padding: '14px',
                borderRadius: 6,
                fontWeight: 800,
                fontSize: '0.92rem',
                border: 'none',
                cursor: 'pointer',
                background: '#DC2626',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8
              }}
            >
              <Ban size={18} /> VETO PROPOSAL (Kill AI Over-Engineering)
            </button>
            <button
              type="button"
              onClick={() => {
                setVetoDecisions((prev) => ({ ...prev, [activeProposal.id]: 'PROCEED' }));
                setShowVetoRationale(true);
              }}
              style={{
                flex: 1,
                padding: '14px',
                borderRadius: 6,
                fontWeight: 800,
                fontSize: '0.92rem',
                border: 'none',
                cursor: 'pointer',
                background: '#16A34A',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8
              }}
            >
              <Check size={18} /> GREENLIGHT (Build Gated Agentic Harness)
            </button>
          </div>

          {/* Rationale Display */}
          {showVetoRationale && (
            <div style={{
              background: vetoDecisions[activeProposal.id] === activeProposal.recommendedVerdict ? 'rgba(22, 163, 74, 0.08)' : 'rgba(220, 38, 38, 0.08)',
              border: `1px solid ${vetoDecisions[activeProposal.id] === activeProposal.recommendedVerdict ? '#16A34A' : '#DC2626'}`,
              borderRadius: 6,
              padding: 16
            }}>
              <div style={{ fontWeight: 800, fontSize: '0.85rem', color: vetoDecisions[activeProposal.id] === activeProposal.recommendedVerdict ? '#16A34A' : '#DC2626', marginBottom: 4 }}>
                {vetoDecisions[activeProposal.id] === activeProposal.recommendedVerdict
                  ? '✓ CORRECT ARCHITECTURAL VERDICT'
                  : '✗ ARCHITECTURAL ERROR'}
              </div>
              <p style={{ margin: '0 0 12px 0', fontSize: '0.88rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>
                {activeProposal.whyVeto}
              </p>

              <button
                type="button"
                onClick={() => {
                  setShowVetoRationale(false);
                  setVetoIndex((prev) => (prev + 1) % VETO_PROPOSALS.length);
                }}
                style={{
                  padding: '8px 16px',
                  borderRadius: 6,
                  background: '#1D4ED8',
                  color: '#fff',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer'
                }}
              >
                Next Proposal ({vetoIndex + 1}/{VETO_PROPOSALS.length}) →
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODE 3: 30-SECOND SPOT-THE-FLAW BLITZ DRILLS */}
      {suiteMode === 'spot-flaw' && (
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 20 }}>
          {/* Header & Timer */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#EA580C', textTransform: 'uppercase' }}>
                SPEED ARCHITECTURE // 30-SECOND FLAW SPOTTER (DRILL {drillIndex + 1} OF {SPOT_THE_FLAW_DRILLS.length})
              </div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: '4px 0 0 0' }}>
                {activeDrill.title}
              </h3>
            </div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 20,
              background: drillSecondsLeft <= 10 ? 'rgba(220, 38, 38, 0.1)' : 'rgba(29, 78, 216, 0.08)',
              color: drillSecondsLeft <= 10 ? '#DC2626' : '#1D4ED8',
              fontWeight: 800,
              fontSize: '0.9rem'
            }}>
              <Clock size={16} /> {drillSecondsLeft}s Left
            </div>
          </div>

          <p style={{ margin: '0 0 16px 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            One of the two configurations below contains a fatal production bug or API schema violation. Spot the flaw before time expires:
          </p>

          {/* Snippet Comparison Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 20 }}>
            {/* Snippet A */}
            <div
              onClick={() => {
                setSelectedDrillOption('A');
                setShowDrillFeedback(true);
                setDrillTimerActive(false);
              }}
              style={{
                border: `2px solid ${selectedDrillOption === 'A' ? (activeDrill.flawedSnippet === 'A' ? '#16A34A' : '#DC2626') : 'var(--border)'}`,
                borderRadius: 6,
                padding: 14,
                background: 'var(--bg-canvas)',
                cursor: 'pointer'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <strong style={{ fontSize: '0.85rem' }}>[OPTION A]</strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Click if flawed</span>
              </div>
              <pre style={{ margin: 0, fontFamily: 'monospace', fontSize: '0.78rem', lineHeight: 1.45, overflowX: 'auto' }}>
                {activeDrill.snippetA}
              </pre>
            </div>

            {/* Snippet B */}
            <div
              onClick={() => {
                setSelectedDrillOption('B');
                setShowDrillFeedback(true);
                setDrillTimerActive(false);
              }}
              style={{
                border: `2px solid ${selectedDrillOption === 'B' ? (activeDrill.flawedSnippet === 'B' ? '#16A34A' : '#DC2626') : 'var(--border)'}`,
                borderRadius: 6,
                padding: 14,
                background: 'var(--bg-canvas)',
                cursor: 'pointer'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <strong style={{ fontSize: '0.85rem' }}>[OPTION B]</strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Click if flawed</span>
              </div>
              <pre style={{ margin: 0, fontFamily: 'monospace', fontSize: '0.78rem', lineHeight: 1.45, overflowX: 'auto' }}>
                {activeDrill.snippetB}
              </pre>
            </div>
          </div>

          {/* Drill Feedback */}
          {showDrillFeedback && (
            <div style={{
              background: selectedDrillOption === activeDrill.flawedSnippet ? 'rgba(22, 163, 74, 0.08)' : 'rgba(220, 38, 38, 0.08)',
              border: `1px solid ${selectedDrillOption === activeDrill.flawedSnippet ? '#16A34A' : '#DC2626'}`,
              borderRadius: 6,
              padding: 16
            }}>
              <div style={{ fontWeight: 800, fontSize: '0.85rem', color: selectedDrillOption === activeDrill.flawedSnippet ? '#16A34A' : '#DC2626', marginBottom: 4 }}>
                {selectedDrillOption === activeDrill.flawedSnippet
                  ? '✓ FLAW SPOTTED IN TIME!'
                  : '✗ WRONG SELECTION!'}
              </div>
              <p style={{ margin: '0 0 12px 0', fontSize: '0.88rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>
                {activeDrill.flawExplanation}
              </p>

              <button
                type="button"
                onClick={() => {
                  setShowDrillFeedback(false);
                  setSelectedDrillOption(null);
                  setDrillSecondsLeft(30);
                  setDrillTimerActive(true);
                  setDrillIndex((prev) => (prev + 1) % SPOT_THE_FLAW_DRILLS.length);
                }}
                style={{
                  padding: '8px 16px',
                  borderRadius: 6,
                  background: '#1D4ED8',
                  color: '#fff',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer'
                }}
              >
                Next Drill ({drillIndex + 1}/{SPOT_THE_FLAW_DRILLS.length}) →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
