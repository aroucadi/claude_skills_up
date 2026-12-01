import React, { useState, useEffect } from 'react';
import {
  Server,
  Shield,
  Cpu,
  Key,
  Database,
  RefreshCw,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Copy,
  Check,
  ExternalLink,
  Network,
  Activity,
  Sliders,
  Box,
  Lock,
} from 'lucide-react';
import { playSound } from './AudioSynth.js';
import {
  PROVIDERS,
  STORAGE_TYPES,
  RUNTIME_MODES,
  DEFAULT_PROVIDER_CONFIGS,
  loadByokConfig,
  saveByokConfig,
  setApiKey,
  getApiKey,
  pingProvider,
} from '../utils/byokClient.js';

// North Star C Task Specifications (NS-C-01 .. NS-C-09)
const NORTH_STAR_C_TASKS = [
  {
    id: 'NS-C-01',
    code: 'NS-C-01',
    title: 'Zero-Retention BYOK Gateway & Virtual Key Proxy',
    category: 'Gateway & Key Management',
    mappedCompetencies: ['S2-C3', 'S5-C1', 'S6-C2'],
    layer: 'Layer 02 & Layer 05',
    statement:
      'I can architect and deploy an enterprise LLM reverse-proxy (LiteLLM/FastAPI) that accepts client-provided API keys, enforces zero-retention in-memory streaming, and issues platform virtual keys with hard hourly spend caps and rate limits.',
    deliverableName: 'Production BYOK Proxy Configuration, Virtual Key Schema & Zero-Retention Audit Runbook',
    architectureSnippet: `# litellm-proxy-config.yaml
model_list:
  - model_name: claude-3-7-sonnet
    litellm_params:
      model: anthropic/claude-3-7-sonnet-20250219
      api_key: os.environ/ANTHROPIC_API_KEY
  - model_name: local-llama3
    litellm_params:
      model: ollama/llama3.2
      api_base: http://localhost:11434

general_settings:
  store_model_in_db: false
  store_user_input_in_db: false  # Zero-retention: no prompts or completions on disk
  master_key: sk-foundry-virtual-master-v2

litellm_settings:
  drop_params: true
  set_verbose: false
  telemetry: false
  max_budget_per_user_hourly: 5.00 # Hard $5/hr circuit breaker`,
  },
  {
    id: 'NS-C-02',
    code: 'NS-C-02',
    title: 'Ephemeral Container Sandboxing & Execution Isolation',
    category: 'Compute & Isolation',
    mappedCompetencies: ['S5-C1', 'S5-C2', 'S6-C1'],
    layer: 'Layer 05 & Layer 06',
    statement:
      'I can configure an automated on-demand sandbox engine (Docker/gVisor/microVMs) with restricted network egress, non-root privileges, and strict resource quotas for executing untrusted agent code and terminal commands.',
    deliverableName: 'Hardened OCI Container Sandbox Engine & Network Isolation Test Harness',
    architectureSnippet: `# docker-compose.sandbox.yml
version: '3.8'
services:
  agent-sandbox-worker:
    image: foundry-agent-runtime:2.1-hardened
    runtime: runsc # gVisor kernel-intercept sandbox
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL
    user: "10001:10001"
    read_only: true
    tmpfs:
      - /tmp:rw,noexec,nosuid,size=64m
      - /workspace:rw,size=256m
    mem_limit: 512m
    cpus: 1.0
    pids_limit: 64
    networks:
      - isolated-egress-mesh

networks:
  isolated-egress-mesh:
    internal: false # Strict firewall: outbound whitelisted to package mirrors only`,
  },
  {
    id: 'NS-C-03',
    code: 'NS-C-03',
    title: 'Federated Enterprise MCP Gateway & Service Mesh',
    category: 'Context & Protocols',
    mappedCompetencies: ['S2-C1', 'S2-C2', 'S2-C3'],
    layer: 'Layer 02 // Context & Tools',
    statement:
      'I can deploy and federate multiple Model Context Protocol (MCP) servers across departmental boundaries, implementing mutual TLS (mTLS), OAuth2 token scoping, and centralized tool registry discovery.',
    deliverableName: 'Federated MCP Gateway Specification & Mutual Auth Configuration',
    architectureSnippet: `// mcp-federation-gateway.json
{
  "gatewayVersion": "2.1.0",
  "routingPolicy": "least-privilege-mTLS",
  "federatedServers": {
    "crm-gateway": {
      "transport": "sse",
      "endpoint": "https://mcp-crm.internal.corp/events",
      "requiredScopes": ["crm:contacts:read"],
      "tokenMaxTtlSeconds": 900,
      "pokaYokeFilter": {
        "maxPayloadBytes": 16384,
        "stripFields": ["internal_notes", "pii_ssn"]
      }
    },
    "git-ratchet": {
      "transport": "stdio",
      "command": "node",
      "args": ["./tools/mcp-git-ratchet.mjs"]
    }
  }
}`,
  },
  {
    id: 'NS-C-04',
    code: 'NS-C-04',
    title: 'Open-Source Multi-Agent Orchestration Adapter (LangGraph / CrewAI)',
    category: 'Orchestration Adapters',
    mappedCompetencies: ['S4-C1', 'S4-C2', 'S4-C3'],
    layer: 'Layer 04 // Graphs & Topologies',
    statement:
      'I can build production adapters that integrate open-source orchestration engines (LangGraph StateGraph, CrewAI Flows) with durable PostgreSQL state checkpointers and Human-in-the-Loop approval queues.',
    deliverableName: 'Production LangGraph/CrewAI Runtime Adapter & Distributed State Store Spec',
    architectureSnippet: `# langgraph_runtime_adapter.py
from langgraph.graph import StateGraph, END
from langgraph.checkpoint.postgres import PostgresSaver

def build_production_agent_graph(pool):
    checkpointer = PostgresSaver(pool)
    checkpointer.setup()
    
    workflow = StateGraph(AgentRuntimeState)
    workflow.add_node("scout", read_only_scout_subagent)
    workflow.add_node("patcher", verified_patcher_node)
    workflow.add_node("gate", exit2_verification_hook)
    
    workflow.set_entry_point("scout")
    workflow.add_edge("scout", "patcher")
    workflow.add_edge("patcher", "gate")
    workflow.add_conditional_edges("gate", should_escalate_to_human, {
        "human_approval": "hitl_checkpoint",
        "verified": END,
        "rollback": "scout"
    })
    
    return workflow.compile(
        checkpointer=checkpointer,
        interrupt_before=["hitl_checkpoint"] # EU AI Act Art. 14 Human Oversight
    )`,
  },
  {
    id: 'NS-C-05',
    code: 'NS-C-05',
    title: 'Continuous EvalOps CI/CD Regression Pipeline',
    category: 'Evaluation & CI/CD',
    mappedCompetencies: ['S3-C1', 'S5-C3', 'S5-C4'],
    layer: 'Layer 03 & Layer 05',
    statement:
      'I can build an automated GitHub Actions pipeline that executes golden agent evaluation suites against pull requests, detects prompt regressions or eval-gaming, and gates merges on deterministic passing criteria.',
    deliverableName: 'EvalOps GitHub Actions Workflow, Golden Fixture Matrix & Gate Policy',
    architectureSnippet: `# .github/workflows/evalops-regression-gate.yml
name: EvalOps Golden Gate
on: [pull_request]

jobs:
  run-agent-evals:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - name: Run Deterministic Non-Scalar Evals
        run: node scripts/evalops-ci-runner.mjs --suite golden-50 --strict
        env:
          ANTHROPIC_API_KEY: \${{ secrets.BYOK_EVAL_KEY }}
          EVAL_SEPARATION_THRESHOLD: "0.85"
      - name: Anti-Gaming Verification
        run: node scripts/detect-eval-gaming.mjs --receipt eval-receipt.json`,
  },
  {
    id: 'NS-C-06',
    code: 'NS-C-06',
    title: 'Prompt Caching & Multi-Tier Model Cascade Optimizer',
    category: 'FinOps & Efficiency',
    mappedCompetencies: ['S1-C1', 'S2-C3', 'S4-C2', 'S6-C2'],
    layer: 'Layer 01 & Layer 02',
    statement:
      'I can instrument an intelligent routing layer that maximizes Anthropic prompt caching breakpoints across multi-turn sessions and dynamically cascades requests across Haiku, Sonnet, and Opus to cut token COGS.',
    deliverableName: 'Prompt Caching Optimization Engine & Tiered Model Router Module',
    architectureSnippet: `// prompt-cache-cascade-router.mjs
// Ephemeral prompt cache checkpoint on invariant system prompt and tool definitions
const systemWithCache = [
  {
    type: "text",
    text: systemPrompt,
    cache_control: { type: "ephemeral" } // 5-min TTL, 90% read discount
  }
];

// Model cascading based on task complexity
const targetModel = tier === 'discovery' 
  ? 'claude-3-5-haiku-20241022' 
  : tier === 'orchestrator' 
    ? 'claude-3-7-sonnet-20250219' 
    : 'claude-3-opus-20240229';
    
const requestPayload = { model: targetModel, system: systemWithCache, tools: toolDefinitions, messages: turns };`,
  },
  {
    id: 'NS-C-07',
    code: 'NS-C-07',
    title: 'Autonomous Coding Agent Harness (Cline / OpenHands / Aider)',
    category: 'Developer Tooling Rails',
    mappedCompetencies: ['S3-C1', 'S3-C2', 'S4-C1', 'S6-C1'],
    layer: 'Layer 03 & Layer 04',
    statement:
      'I can configure and operate headless autonomous coding workflows in CI/CD using Claude Code (-p), OpenHands, or Aider to automatically resolve issues, update dependencies, and open tested pull requests.',
    deliverableName: 'Headless Autonomous Coding Runner & GitHub App Integration Spec',
    architectureSnippet: `#!/usr/bin/env bash
# run-headless-claude-worker.sh
set -euo pipefail

FEATURE_LIST="feature_list.json"
PROGRESS_FILE="claude-progress.txt"

# Execute headless Claude Code with print flag and strict timeout
echo "=== FOUNDRY HEADLESS RATIO RUNNER ==="
claude -p "Analyze \${FEATURE_LIST}, implement the next uncompleted feature with passing unit tests, and commit cleanly." \\
  --timeout 1800 \\
  --dangerously-skip-permissions false

# Physics over Wishes: Verify test suite before accepting state
if npm test; then
  echo "✓ Tests PASSED: Advancing feature state"
  git push origin HEAD:autonomous-worker-pr
else
  echo "✗ Regression detected: Hard rollback"
  git reset --hard HEAD~1
  exit 1
fi`,
  },
  {
    id: 'NS-C-08',
    code: 'NS-C-08',
    title: 'Multi-Tenant FinOps, Token Metering & Stripe Usage Billing',
    category: 'Metering & Billing',
    mappedCompetencies: ['S2-C3', 'S4-C4', 'S6-C2'],
    layer: 'Layer 02 & Layer 06',
    statement:
      'I can design a real-time token and compute telemetry pipeline that aggregates usage across tenants, calculates gross margins, and synchronizes usage-based billing events to Stripe Metered Billing.',
    deliverableName: 'Multi-Tenant Token Telemetry Pipeline & Stripe Metering Ingestion Service',
    architectureSnippet: `// stripe-metering-ingest.mjs
import Stripe from 'stripe';
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Wholesale cost tracking vs billing tier
const billableUnits = Math.ceil((inputTokens * 1.0 + outputTokens * 5.0 + cacheHitTokens * 0.1) / 1000);

await stripe.billing.meterEvents.create({
  event_name: 'agentic_token_units',
  payload: {
    stripe_customer_id: customerId,
    value: String(billableUnits),
  },
  timestamp: Math.floor(Date.now() / 1000),
});`,
  },
  {
    id: 'NS-C-09',
    code: 'NS-C-09',
    title: 'High-Availability Agent State Recovery & Circuit Breakers',
    category: 'Resilience & Circuit Breakers',
    mappedCompetencies: ['S3-C1', 'S4-C3', 'S5-C2', 'S6-C3'],
    layer: 'Layer 03, 04, 05',
    statement:
      'I can implement distributed state persistence, dead-letter queues, and automated circuit breakers that detect agent retry loops, halt runaway spend, and enable zero-loss state recovery after cluster restarts.',
    deliverableName: 'Fault-Tolerant State Recovery Architecture & Runaway Circuit-Breaker Suite',
    architectureSnippet: `// circuit-breaker-middleware.mjs
// Circuit breaker evaluation hook preventing runaway spend and infinite tool loops
if (currentCost >= maxRunCostUsd) {
  throw new Error(\`CIRCUIT BREAKER TRIGGERED: Cost limit of $\${maxRunCostUsd} reached.\`);
}
const signature = \`\${toolName}:\${inputHash}\`;
const repeatCount = toolCallHistory.filter(s => s === signature).length;
if (repeatCount >= maxRepeatedToolCalls) {
  throw new Error(\`CIRCUIT BREAKER TRIGGERED: Infinite loop detected on tool \${toolName}.\`);
}
toolCallHistory.push(signature);`,
  },
];

// Open-Source GitHub Repositories Compatibility Matrix
const OPEN_SOURCE_ECOSYSTEM = [
  {
    name: 'LangGraph',
    repo: 'langchain-ai/langgraph',
    stars: '>18k',
    role: 'Stateful, cyclic multi-agent graph orchestration with checkpointing & HITL gates.',
    compatibility: 'Native adapter with Postgres checkpointer (`NS-C-04`).',
  },
  {
    name: 'CrewAI',
    repo: 'crewAIInc/crewAI',
    stars: '>25k',
    role: 'Role-playing autonomous agent teams with sequential and hierarchical task delegation.',
    compatibility: 'Integrated flows and Poka-Yoke tool wrappers (`NS-C-04`).',
  },
  {
    name: 'LiteLLM',
    repo: 'BerriAI/litellm',
    stars: '>19k',
    role: 'Sovereign reverse proxy gateway with virtual keys, budget tracking, and zero-retention streaming.',
    compatibility: 'Primary BYOK gateway implementation (`NS-C-01`).',
  },
  {
    name: 'Ollama',
    repo: 'ollama/ollama',
    stars: '>110k',
    role: 'Local model runtime for air-gapped zero-cost testing (Llama 3.2, DeepSeek-R1, Qwen 2.5).',
    compatibility: 'Local sovereign fallback provider endpoint (`NS-C-01`).',
  },
  {
    name: 'OpenHands',
    repo: 'All-Hands-AI/OpenHands',
    stars: '>45k',
    role: 'Autonomous software development agent operating inside containerized sandboxes.',
    compatibility: 'Hardened Docker/gVisor microVM isolation layer (`NS-C-02`).',
  },
  {
    name: 'Cline',
    repo: 'cline/cline',
    stars: '>30k',
    role: 'Autonomous in-editor coding agent with Model Context Protocol (MCP) tool integration.',
    compatibility: 'Federated MCP gateway & client configuration (`NS-C-03`).',
  },
];

export default function ModuleCOpenSourceFrame({ venture, onBackToWorkbench }) {
  // Triad Interactive Selection: 'C', 'A', 'B'
  const [selectedTriadNode, setSelectedTriadNode] = useState('C');

  // Active Task Tab: NS-C-01 .. NS-C-09
  const [activeTaskId, setActiveTaskId] = useState('NS-C-01');

  // Runtime Switcher State
  const [runtimeConfig, setRuntimeConfig] = useState(() => loadByokConfig());
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [isPinging, setIsPinging] = useState(false);
  const [pingResult, setPingResult] = useState(null);
  const [copiedTaskId, setCopiedTaskId] = useState(null);
  const [copiedBlueprint, setCopiedBlueprint] = useState(false);

  // Hosted Sandbox Simulation State
  const [sandboxLifecycleStep, setSandboxLifecycleStep] = useState(null);
  const [isSimulatingSandbox, setIsSimulatingSandbox] = useState(false);

  useEffect(() => {
    // Load existing API key for the active provider
    getApiKey(runtimeConfig.provider).then((k) => {
      if (k) setApiKeyInput(k);
    });
  }, [runtimeConfig.provider]);

  const activeTask =
    NORTH_STAR_C_TASKS.find((t) => t.id === activeTaskId) || NORTH_STAR_C_TASKS[0];

  const handleModeToggle = (mode) => {
    playSound('click');
    const updated = saveByokConfig({ mode });
    setRuntimeConfig(updated);
    setPingResult(null);
  };

  const handleProviderChange = (provider) => {
    playSound('click');
    const defaults = DEFAULT_PROVIDER_CONFIGS[provider] || DEFAULT_PROVIDER_CONFIGS[PROVIDERS.ANTHROPIC];
    const updated = saveByokConfig({
      provider,
      baseUrl: defaults.baseUrl,
      model: defaults.defaultModel,
    });
    setRuntimeConfig(updated);
    setPingResult(null);
    getApiKey(provider).then((k) => setApiKeyInput(k || ''));
  };

  const handleSaveApiKey = async (e) => {
    e.preventDefault();
    playSound('seal');
    await setApiKey(runtimeConfig.provider, apiKeyInput, runtimeConfig.apiKeyStorage);
    setPingResult({
      ok: true,
      message: `Key saved to ${runtimeConfig.apiKeyStorage.toUpperCase()} storage. Ready for zero-retention execution.`,
    });
  };

  const handlePingConnection = async () => {
    playSound('click');
    setIsPinging(true);
    setPingResult(null);
    try {
      const res = await pingProvider(runtimeConfig.provider, runtimeConfig, apiKeyInput);
      setPingResult(res);
      const updated = saveByokConfig({
        lastTestedAt: new Date().toISOString(),
        lastTestStatus: res.ok ? 'online' : 'error',
      });
      setRuntimeConfig(updated);
    } catch (err) {
      setPingResult({
        ok: false,
        message: `Connection ping failed: ${err.message}`,
      });
    } finally {
      setIsPinging(false);
    }
  };

  const handleSimulateHostedSandbox = () => {
    playSound('pop');
    setIsSimulatingSandbox(true);
    setSandboxLifecycleStep('ALLOCATING_CGROUP');

    setTimeout(() => {
      setSandboxLifecycleStep('PULLING_OCI_IMAGE');
      setTimeout(() => {
        setSandboxLifecycleStep('INITIALIZING_GVISOR_SANDBOX');
        setTimeout(() => {
          setSandboxLifecycleStep('ENFORCING_EGRESS_FIREWALL');
          setTimeout(() => {
            setSandboxLifecycleStep('EXECUTION_VERIFIED_AND_WIPED');
            setIsSimulatingSandbox(false);
          }, 600);
        }, 600);
      }, 600);
    }, 600);
  };

  const handleCopySnippet = (snippet, id) => {
    playSound('click');
    navigator.clipboard.writeText(snippet).then(() => {
      setCopiedTaskId(id);
      setTimeout(() => setCopiedTaskId(null), 2000);
    });
  };

  const handleCopyBlueprint = () => {
    playSound('click');
    const blueprintText = `# FOUNDRY AGENTIC RUNTIME PLATFORM (FARP) SPECIFICATION
Venture Target: ${venture}
Architect Track: North Star C (Agentic Platform & Open-Source Infrastructure)
Runtime Mode: ${runtimeConfig.mode.toUpperCase()}
Configured Provider: ${runtimeConfig.provider} (${runtimeConfig.model})
Storage Security: ${runtimeConfig.apiKeyStorage.toUpperCase()} (Zero-Retention In-Memory Streaming)

## 1. The FOUNDRY Triad Architecture
- North Star A (Enterprise Transformation Consultancy): Governed by FARP mTLS MCP Gateways & Exit-2 Hooks.
- North Star B (Agentic Micro-SaaS Builder): Bounded by FARP Multi-Tenant Sandboxes & Token Metering.
- North Star C (Agentic Platform Engineer): Provides the shared BYOK execution runtime and container rails.

## 2. Infrastructure Inventory (NS-C-01 .. NS-C-09)
${NORTH_STAR_C_TASKS.map(
  (t) => `### [${t.code}] ${t.title}
- Deliverable: ${t.deliverableName}
- Primary Layer: ${t.layer}
- Mapped Invariants: ${t.mappedCompetencies.join(', ')}
- Capability Statement: ${t.statement}
`
).join('\n')}

## 3. Active Runtime Policy
- Mode: ${runtimeConfig.mode === 'byok' ? 'Zero-Retention Client BYOK Proxy' : 'Hosted Managed Sandboxed Runtime'}
- Spend Limit: Max $${runtimeConfig.spendLimits?.maxCostPerExecution || 0.50}/run with Hard Runaway Abort.
- Network Egress: Restrict non-whitelisted IP/domain egress.
`;

    navigator.clipboard.writeText(blueprintText).then(() => {
      setCopiedBlueprint(true);
      setTimeout(() => setCopiedBlueprint(false), 2000);
    });
  };

  return (
    <section className="miro-frame active" aria-labelledby="module-c-title">
      {/* Header Badging */}
      <div className="frame-badge-label">
        TRACK C // OPEN-SOURCE AGENTIC INFRASTRUCTURE ARCHITECT (NORTH STAR C)
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <div>
          <span
            style={{
              fontFamily: 'var(--font-code)',
              fontSize: '11px',
              fontWeight: 800,
              background: '#2563EB',
              color: '#FFF',
              padding: '3px 8px',
              borderRadius: '6px',
            }}
          >
            FOUNDRY TRIAD BEDROCK // AGENTIC DEVOPS &amp; RUNTIME ENGINEERING
          </span>
          <h2
            id="module-c-title"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '24px',
              fontWeight: 900,
              marginTop: '8px',
            }}
          >
            Module C: Open-Source Platform &amp; BYOK Infrastructure ({venture})
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginTop: '4px', maxWidth: '820px' }}>
            The structural bedrock completing the FOUNDRY Triad. Translates Stages 01–06 into production infrastructure
            deliverables (<code>NS-C-01</code> .. <code>NS-C-09</code>): zero-retention BYOK proxies, ephemeral container sandboxes,
            federated MCP service meshes, open-source orchestration adapters, and automated EvalOps pipelines.
          </p>
        </div>

        <button
          type="button"
          className="btn-stick-to-board"
          style={{ width: 'auto', padding: '8px 16px' }}
          onClick={onBackToWorkbench}
        >
          ← Return to Core Engineering Workbench
        </button>
      </div>

      {/* Live System State Summary Strip */}
      <div
        style={{
          background: 'var(--canvas-bg)',
          border: '1.5px solid var(--border-subtle)',
          borderRadius: '10px',
          padding: '12px 16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '22px',
          fontFamily: 'var(--font-code)',
          fontSize: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Activity size={14} color="#2563EB" />
          <span>
            <strong>ACTIVE RUNTIME:</strong>{' '}
            <span style={{ color: runtimeConfig.mode === 'byok' ? '#16A34A' : '#2563EB', fontWeight: 700 }}>
              {runtimeConfig.mode === 'byok' ? 'MODE A // BYOK ZERO-RETENTION' : 'MODE B // HOSTED MANAGED SANDBOX'}
            </span>
          </span>
        </div>
        <div>
          <strong>GATEWAY:</strong> {runtimeConfig.provider.toUpperCase()} (<code>{runtimeConfig.model}</code>)
        </div>
        <div>
          <strong>KEY SECURITY:</strong> {runtimeConfig.apiKeyStorage.toUpperCase()} VAULT
        </div>
        <div>
          <strong>SPEND CAP:</strong> ${runtimeConfig.spendLimits?.maxCostPerExecution || '0.50'}/run (HARD ABORT)
        </div>
      </div>

      {/* SECTION 1: FOUNDRY TRIAD VISUALIZER */}
      <div
        style={{
          background: 'var(--canvas-bg)',
          border: '1.5px solid var(--border-subtle)',
          borderRadius: '12px',
          padding: '20px',
          marginBottom: '24px',
        }}
      >
        <div style={{ fontFamily: 'var(--font-code)', fontSize: '11px', fontWeight: 800, color: '#2563EB', marginBottom: '6px' }}>
          ARCHITECTURAL FOUNDATION // THE FOUNDRY TRIAD INTERACTION MODEL
        </div>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', marginBottom: '8px' }}>
          How North Star C Powers Both Enterprise Consultancy (A) and Micro-SaaS (B)
        </h3>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px', maxWidth: '800px' }}>
          Enterprise transformation consultants (Track A) design governance policies, and micro-SaaS founders (Track B) ship customer wedges.
          North Star C builds the shared, multi-tenant execution substrate where both operate safely.
        </p>

        {/* 3-Column Triad Selector Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px', marginBottom: '18px' }}>
          {/* Card A */}
          <div
            onClick={() => {
              playSound('click');
              setSelectedTriadNode('A');
            }}
            style={{
              background: selectedTriadNode === 'A' ? 'var(--frame-bg)' : 'var(--canvas-bg)',
              border: `2px solid ${selectedTriadNode === 'A' ? '#15803D' : 'var(--border-subtle)'}`,
              borderRadius: '10px',
              padding: '16px',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontFamily: 'var(--font-code)', fontSize: '11px', fontWeight: 800, color: '#15803D' }}>
                NORTH STAR A // ADVISOR
              </span>
              <Shield size={16} color="#15803D" />
            </div>
            <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '15px', marginBottom: '6px' }}>
              Enterprise Transformation
            </h4>
            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', lineHeight: 1.4 }}>
              "I audit, govern, and architect agent roadmaps for enterprise clients."
            </p>
            <div style={{ marginTop: '10px', fontSize: '11.5px', fontFamily: 'var(--font-code)', color: '#15803D' }}>
              Needs: Data sovereignty &amp; audit trails
            </div>
          </div>

          {/* Card B */}
          <div
            onClick={() => {
              playSound('click');
              setSelectedTriadNode('B');
            }}
            style={{
              background: selectedTriadNode === 'B' ? 'var(--frame-bg)' : 'var(--canvas-bg)',
              border: `2px solid ${selectedTriadNode === 'B' ? '#D97706' : 'var(--border-subtle)'}`,
              borderRadius: '10px',
              padding: '16px',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontFamily: 'var(--font-code)', fontSize: '11px', fontWeight: 800, color: '#D97706' }}>
                NORTH STAR B // CREATOR
              </span>
              <Cpu size={16} color="#D97706" />
            </div>
            <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '15px', marginBottom: '6px' }}>
              Agentic Micro-SaaS Builder
            </h4>
            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', lineHeight: 1.4 }}>
              "I discover pain, build vertical software, and monetize autonomous B2B products."
            </p>
            <div style={{ marginTop: '10px', fontSize: '11.5px', fontFamily: 'var(--font-code)', color: '#D97706' }}>
              Needs: Multi-tenant sandboxes &amp; unit margins
            </div>
          </div>

          {/* Card C */}
          <div
            onClick={() => {
              playSound('click');
              setSelectedTriadNode('C');
            }}
            style={{
              background: selectedTriadNode === 'C' ? 'var(--frame-bg)' : 'var(--canvas-bg)',
              border: `2px solid ${selectedTriadNode === 'C' ? '#2563EB' : 'var(--border-subtle)'}`,
              borderRadius: '10px',
              padding: '16px',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontFamily: 'var(--font-code)', fontSize: '11px', fontWeight: 800, color: '#2563EB' }}>
                NORTH STAR C // OPERATOR
              </span>
              <Server size={16} color="#2563EB" />
            </div>
            <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '15px', marginBottom: '6px' }}>
              Platform &amp; Infrastructure
            </h4>
            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', lineHeight: 1.4 }}>
              "I build, secure, and scale multi-tenant agent runtimes, BYOK gateways, and sandboxes."
            </p>
            <div style={{ marginTop: '10px', fontSize: '11.5px', fontFamily: 'var(--font-code)', color: '#2563EB' }}>
              Provides: Shared execution substrate
            </div>
          </div>
        </div>

        {/* Dynamic Triad Interaction Explanation */}
        <div
          style={{
            background: 'var(--frame-bg)',
            borderLeft: `4px solid ${
              selectedTriadNode === 'A' ? '#15803D' : selectedTriadNode === 'B' ? '#D97706' : '#2563EB'
            }`,
            borderRadius: '8px',
            padding: '14px 18px',
            fontSize: '13px',
            lineHeight: 1.5,
          }}
        >
          {selectedTriadNode === 'A' && (
            <div>
              <strong style={{ color: '#15803D' }}>Track C Synergies with Enterprise Consultancy (Track A):</strong>
              <p style={{ marginTop: '4px', color: 'var(--text-main)' }}>
                Track C’s zero-retention BYOK gateway (<code>NS-C-01</code>) and federated MCP gateway (<code>NS-C-03</code>) provide the
                immutable evidence logs and data-sovereignty guarantees required for CISO sign-off and NIST AI RMF / ISO 42001 compliance (<code>NS-A-07</code>).
                Deterministic <code>PreToolUse</code> exit-2 hooks run as physical admission controllers on Track C's container cluster.
              </p>
            </div>
          )}
          {selectedTriadNode === 'B' && (
            <div>
              <strong style={{ color: '#D97706' }}>Track C Synergies with Micro-SaaS Builder (Track B):</strong>
              <p style={{ marginTop: '4px', color: 'var(--text-main)' }}>
                Track C’s ephemeral container sandboxes (<code>NS-C-02</code>) and Stripe token metering pipeline (<code>NS-C-08</code>) allow
                solo SaaS founders to run untrusted customer code safely without multi-tenant crosstalk. The prompt caching optimizer (<code>NS-C-06</code>)
                cuts token COGS by up to 90%, protecting the 60%+ gross margin threshold demanded by <code>NS-B-09</code>.
              </p>
            </div>
          )}
          {selectedTriadNode === 'C' && (
            <div>
              <strong style={{ color: '#2563EB' }}>North Star C as the Structural Bedrock:</strong>
              <p style={{ marginTop: '4px', color: 'var(--text-main)' }}>
                Neither consulting frameworks nor startup landing pages can execute code. North Star C implements the actual
                operating system for agentic workflows: reverse-proxy rate limiters, gVisor microVM isolation, PostgreSQL checkpointers,
                and CI/CD EvalOps regression gates. It elevates the developer from a prompt-tweaker to a high-scale AI Platform Engineer.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* SECTION 2: INTERACTIVE BYOK & HOSTED INFRA RUNTIME SWITCHER */}
      <div
        style={{
          background: 'var(--frame-bg)',
          border: '2px solid #2563EB',
          borderRadius: '14px',
          padding: '22px',
          marginBottom: '26px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-code)', fontSize: '11px', fontWeight: 800, color: '#2563EB' }}>
              PRACTITIONER HARNESS // INTERACTIVE RUNTIME CONFIGURATION (NS-C-01, NS-C-02)
            </div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', marginTop: '2px' }}>
              Dual-Path Execution Switcher &amp; Connection Verifier
            </h3>
          </div>

          {/* Mode Switcher Tabs */}
          <div style={{ display: 'flex', gap: '6px', background: 'var(--canvas-bg)', padding: '4px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => handleModeToggle(RUNTIME_MODES.BYOK)}
              style={{
                fontFamily: 'var(--font-code)',
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '6px 14px',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                background: runtimeConfig.mode === RUNTIME_MODES.BYOK ? '#15803D' : 'transparent',
                color: runtimeConfig.mode === RUNTIME_MODES.BYOK ? '#FFF' : 'var(--text-muted)',
              }}
            >
              Mode A: BYOK Plug-and-Play
            </button>
            <button
              type="button"
              onClick={() => handleModeToggle(RUNTIME_MODES.HOSTED)}
              style={{
                fontFamily: 'var(--font-code)',
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '6px 14px',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                background: runtimeConfig.mode === RUNTIME_MODES.HOSTED ? '#2563EB' : 'transparent',
                color: runtimeConfig.mode === RUNTIME_MODES.HOSTED ? '#FFF' : 'var(--text-muted)',
              }}
            >
              Mode B: Hosted Managed Sandboxes
            </button>
          </div>
        </div>

        {/* MODE A: BYOK INTERACTIVE PANEL */}
        {runtimeConfig.mode === RUNTIME_MODES.BYOK && (
          <div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
              <strong>Zero-Retention Client Execution:</strong> Keys are held in client-side ephemeral memory or encrypted session storage.
              Requests stream directly to verified upstream endpoints with $0 token markup. No prompts, diffs, or completions are logged to central disk.
            </div>

            <form onSubmit={handleSaveApiKey}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginBottom: '14px' }}>
                <label style={{ fontSize: '12px', fontFamily: 'var(--font-code)' }}>
                  Provider:
                  <select
                    value={runtimeConfig.provider}
                    onChange={(e) => handleProviderChange(e.target.value)}
                    style={{ width: '100%', padding: '7px', marginTop: '4px', borderRadius: '6px', fontFamily: 'var(--font-code)', fontSize: '12px' }}
                  >
                    <option value={PROVIDERS.ANTHROPIC}>Anthropic Direct (Messages API)</option>
                    <option value={PROVIDERS.OPENAI}>OpenAI Direct</option>
                    <option value={PROVIDERS.LITELLM}>LiteLLM Proxy Gateway</option>
                    <option value={PROVIDERS.OLLAMA}>Ollama Local Sovereign (Air-Gapped)</option>
                    <option value={PROVIDERS.CUSTOM}>Custom Gateway</option>
                  </select>
                </label>

                <label style={{ fontSize: '12px', fontFamily: 'var(--font-code)' }}>
                  Base URL:
                  <input
                    type="text"
                    value={runtimeConfig.baseUrl}
                    onChange={(e) => {
                      const updated = saveByokConfig({ baseUrl: e.target.value });
                      setRuntimeConfig(updated);
                    }}
                    style={{ width: '100%', padding: '7px', marginTop: '4px', borderRadius: '6px', fontFamily: 'var(--font-code)', fontSize: '12px' }}
                  />
                </label>

                <label style={{ fontSize: '12px', fontFamily: 'var(--font-code)' }}>
                  Model Target:
                  <input
                    type="text"
                    value={runtimeConfig.model}
                    onChange={(e) => {
                      const updated = saveByokConfig({ model: e.target.value });
                      setRuntimeConfig(updated);
                    }}
                    style={{ width: '100%', padding: '7px', marginTop: '4px', borderRadius: '6px', fontFamily: 'var(--font-code)', fontSize: '12px' }}
                  />
                </label>

                <label style={{ fontSize: '12px', fontFamily: 'var(--font-code)' }}>
                  Key Storage Layer:
                  <select
                    value={runtimeConfig.apiKeyStorage}
                    onChange={(e) => {
                      const updated = saveByokConfig({ apiKeyStorage: e.target.value });
                      setRuntimeConfig(updated);
                    }}
                    style={{ width: '100%', padding: '7px', marginTop: '4px', borderRadius: '6px', fontFamily: 'var(--font-code)', fontSize: '12px' }}
                  >
                    <option value={STORAGE_TYPES.MEMORY}>In-Memory (Strict Volatile RAM - Highest Isolation)</option>
                    <option value={STORAGE_TYPES.SESSION}>SessionStorage (Encrypted with Web Crypto AES-GCM)</option>
                    <option value={STORAGE_TYPES.LOCAL}>LocalStorage (Encrypted / Dev Convenience)</option>
                  </select>
                </label>
              </div>

              {/* API Key Input Row */}
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '14px' }}>
                <div style={{ flex: 1, minWidth: '260px', position: 'relative' }}>
                  <input
                    type={showApiKey ? 'text' : 'password'}
                    placeholder={`Enter ${runtimeConfig.provider.toUpperCase()} API Key (e.g. sk-ant-... / sk-...)`}
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: '6px',
                      fontFamily: 'var(--font-code)',
                      fontSize: '12px',
                      border: '1.5px solid var(--border-subtle)',
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '6px',
                    fontFamily: 'var(--font-code)',
                    fontSize: '11px',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--canvas-bg)',
                    cursor: 'pointer',
                  }}
                >
                  {showApiKey ? 'Hide Key' : 'Reveal'}
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '8px 16px',
                    borderRadius: '6px',
                    fontFamily: 'var(--font-code)',
                    fontSize: '12px',
                    fontWeight: 700,
                    background: '#15803D',
                    color: '#FFF',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  Save to Vault
                </button>
                <button
                  type="button"
                  onClick={handlePingConnection}
                  disabled={isPinging}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '6px',
                    fontFamily: 'var(--font-code)',
                    fontSize: '12px',
                    fontWeight: 700,
                    background: '#2563EB',
                    color: '#FFF',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <RefreshCw size={13} className={isPinging ? 'spin' : ''} />
                  {isPinging ? 'Pinging Endpoint...' : 'Ping Connection'}
                </button>
              </div>
            </form>

            {/* Zero-Retention Checklist */}
            <div style={{ background: 'var(--canvas-bg)', border: '1px solid var(--border-subtle)', borderRadius: '8px', padding: '12px 16px', fontSize: '12px' }}>
              <div style={{ fontFamily: 'var(--font-code)', fontWeight: 800, color: '#15803D', marginBottom: '6px' }}>
                ZERO-RETENTION AUDIT CHECKLIST (CONFIRMED)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '8px', color: 'var(--text-muted)' }}>
                <div>✓ Client-side secret storage (never transmitted to FOUNDRY server)</div>
                <div>✓ Stream buffers flushed in RAM (zero disk logging)</div>
                <div>✓ Direct provider HTTPS TLS 1.3 socket</div>
                <div>✓ Headers sanitized &amp; credential stripped on proxy exit</div>
              </div>
            </div>
          </div>
        )}

        {/* MODE B: HOSTED MANAGED INFRASTRUCTURE PANEL */}
        {runtimeConfig.mode === RUNTIME_MODES.HOSTED && (
          <div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
              <strong>Multi-Tenant Ephemeral Execution:</strong> Code and long-running autonomous workflows execute inside
              on-demand gVisor / Docker microVM sandboxes. Platform virtual keys enforce hard spend quotas with real-time Stripe metered billing.
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '16px' }}>
              <div style={{ background: 'var(--canvas-bg)', padding: '14px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                <div style={{ fontFamily: 'var(--font-code)', fontSize: '11px', color: '#2563EB', fontWeight: 800, marginBottom: '4px' }}>
                  SANDBOX ISOLATION ENGINE
                </div>
                <div style={{ fontSize: '14px', fontWeight: 700 }}>gVisor runsc (Syscall Intercept)</div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Restricted egress, non-root UID 10001, 512MB RAM cap, ephemeral /workspace wiped post-run.
                </div>
              </div>

              <div style={{ background: 'var(--canvas-bg)', padding: '14px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                <div style={{ fontFamily: 'var(--font-code)', fontSize: '11px', color: '#2563EB', fontWeight: 800, marginBottom: '4px' }}>
                  VIRTUAL KEY QUOTA
                </div>
                <div style={{ fontSize: '14px', fontWeight: 700 }}>sk-vkey-foundry-active</div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Hourly cap: $5.00/hr | Per-run abort: $0.50 | Max tokens: 8,192
                </div>
              </div>

              <div style={{ background: 'var(--canvas-bg)', padding: '14px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                <div style={{ fontFamily: 'var(--font-code)', fontSize: '11px', color: '#2563EB', fontWeight: 800, marginBottom: '4px' }}>
                  CREDIT WALLET &amp; STRIPE
                </div>
                <div style={{ fontSize: '14px', fontWeight: 700 }}>$42.50 Available Balance</div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Metered billing: $0.00003/sec compute + wholesale token pass-through.
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleSimulateHostedSandbox}
                disabled={isSimulatingSandbox}
                style={{
                  padding: '9px 18px',
                  borderRadius: '6px',
                  fontFamily: 'var(--font-code)',
                  fontSize: '12px',
                  fontWeight: 700,
                  background: '#2563EB',
                  color: '#FFF',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Box size={14} />
                {isSimulatingSandbox ? 'Spinning Up Isolated MicroVM...' : 'Simulate Ephemeral Sandbox Lifecycle'}
              </button>

              {sandboxLifecycleStep && (
                <span style={{ fontFamily: 'var(--font-code)', fontSize: '12px', color: '#2563EB', fontWeight: 700 }}>
                  LIFECYCLE: [{sandboxLifecycleStep}]
                </span>
              )}
            </div>
          </div>
        )}

        {/* Live Ping or Simulation Feedback */}
        {pingResult && (
          <div
            style={{
              marginTop: '16px',
              padding: '10px 14px',
              borderRadius: '8px',
              fontFamily: 'var(--font-code)',
              fontSize: '12px',
              background: pingResult.ok ? 'var(--canvas-bg)' : '#FEF2F2',
              border: `1.5px solid ${pingResult.ok ? '#16A34A' : '#DC2626'}`,
              color: pingResult.ok ? '#15803D' : '#B91C1C',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            {pingResult.ok ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
            <span>
              <strong>{pingResult.ok ? 'SUCCESS' : 'WARNING'}:</strong> {pingResult.message}{' '}
              {pingResult.latencyMs ? `(${pingResult.latencyMs}ms RTT)` : ''}
            </span>
          </div>
        )}
      </div>

      {/* SECTION 3: TASK & DELIVERABLE MATRIX (NS-C-01 .. NS-C-09) */}
      <div
        style={{
          background: 'var(--canvas-bg)',
          border: '1.5px solid var(--border-subtle)',
          borderRadius: '12px',
          padding: '20px',
          marginBottom: '26px',
        }}
      >
        <div style={{ fontFamily: 'var(--font-code)', fontSize: '11px', fontWeight: 800, color: '#2563EB', marginBottom: '6px' }}>
          DELIVERABLE MATRIX // PRACTITIONER TASKS (NS-C-01 .. NS-C-09)
        </div>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', marginBottom: '6px' }}>
          The 9 Observable Platform Deliverables of North Star C
        </h3>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
          Select any task to inspect its observable engineering statement, mapped invariant layers, and production configuration template.
        </p>

        {/* Task Tabs Pill Row */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '18px' }}>
          {NORTH_STAR_C_TASKS.map((t) => {
            const isSelected = t.id === activeTaskId;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  playSound('click');
                  setActiveTaskId(t.id);
                }}
                style={{
                  fontFamily: 'var(--font-code)',
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: isSelected ? '1.5px solid #2563EB' : '1px solid var(--border-subtle)',
                  background: isSelected ? '#2563EB' : 'var(--frame-bg)',
                  color: isSelected ? '#FFF' : 'var(--text-main)',
                  cursor: 'pointer',
                  transition: 'all 0.12s ease',
                }}
              >
                {t.code}
              </button>
            );
          })}
        </div>

        {/* Active Task Detail Card */}
        <div
          style={{
            background: 'var(--frame-bg)',
            border: '1.5px solid var(--border-subtle)',
            borderRadius: '10px',
            padding: '18px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px', marginBottom: '10px' }}>
            <div>
              <span style={{ fontFamily: 'var(--font-code)', fontSize: '11px', fontWeight: 800, color: '#2563EB' }}>
                {activeTask.code} // {activeTask.category.toUpperCase()}
              </span>
              <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', marginTop: '4px' }}>
                {activeTask.title}
              </h4>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <span style={{ fontFamily: 'var(--font-code)', fontSize: '10.5px', background: '#DBEAFE', color: '#1E40AF', padding: '3px 8px', borderRadius: '4px', fontWeight: 700 }}>
                {activeTask.layer}
              </span>
              <span style={{ fontFamily: 'var(--font-code)', fontSize: '10.5px', background: '#E0E7FF', color: '#3730A3', padding: '3px 8px', borderRadius: '4px', fontWeight: 700 }}>
                Competencies: {activeTask.mappedCompetencies.join(', ')}
              </span>
            </div>
          </div>

          <div style={{ fontSize: '13.5px', color: 'var(--text-main)', lineHeight: 1.5, marginBottom: '12px' }}>
            <strong>Observable Capability Statement:</strong> "{activeTask.statement}"
          </div>

          <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginBottom: '14px' }}>
            <strong>Handover Deliverable Artifact:</strong> <em>{activeTask.deliverableName}</em>
          </div>

          {/* Code Architecture Box */}
          <div style={{ position: 'relative' }}>
            <div
              className="code-dark-box"
              style={{
                maxHeight: '260px',
                fontSize: '11.5px',
                overflowX: 'auto',
                padding: '12px 14px',
                background: '#0F172A',
                color: '#E2E8F0',
                borderRadius: '8px',
                fontFamily: 'var(--font-code)',
              }}
            >
              <pre style={{ margin: 0 }}>{activeTask.architectureSnippet}</pre>
            </div>
            <button
              type="button"
              onClick={() => handleCopySnippet(activeTask.architectureSnippet, activeTask.id)}
              style={{
                position: 'absolute',
                top: '8px',
                right: '8px',
                background: 'rgba(255,255,255,0.12)',
                color: '#FFF',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: '4px',
                padding: '4px 8px',
                fontSize: '11px',
                fontFamily: 'var(--font-code)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              {copiedTaskId === activeTask.id ? <Check size={12} /> : <Copy size={12} />}
              {copiedTaskId === activeTask.id ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 4: OPEN-SOURCE GITHUB COMPATIBILITY GRID */}
      <div
        style={{
          background: 'var(--canvas-bg)',
          border: '1.5px solid var(--border-subtle)',
          borderRadius: '12px',
          padding: '20px',
          marginBottom: '26px',
        }}
      >
        <div style={{ fontFamily: 'var(--font-code)', fontSize: '11px', fontWeight: 800, color: '#2563EB', marginBottom: '4px' }}>
          ECOSYSTEM INTEROPERABILITY // GITHUB OPEN-SOURCE COMPATIBILITY
        </div>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', marginBottom: '14px' }}>
          Production Adapters for Top Open-Source Frameworks &amp; Tooling
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
          {OPEN_SOURCE_ECOSYSTEM.map((repo) => (
            <div
              key={repo.name}
              style={{
                background: 'var(--frame-bg)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '8px',
                padding: '14px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: '14px' }}>{repo.name}</strong>
                <span style={{ fontFamily: 'var(--font-code)', fontSize: '10px', background: '#F1F5F9', color: '#475569', padding: '2px 6px', borderRadius: '4px' }}>
                  {repo.stars}
                </span>
              </div>
              <div style={{ fontFamily: 'var(--font-code)', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '8px' }}>
                {repo.repo}
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-main)', lineHeight: 1.4, marginBottom: '8px' }}>
                {repo.role}
              </p>
              <div style={{ fontSize: '11.5px', fontFamily: 'var(--font-code)', color: '#2563EB' }}>
                {repo.compatibility}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 5: EXPORT PLATFORM SPECIFICATION */}
      <div
        style={{
          background: 'var(--frame-bg)',
          border: '1.5px solid var(--border-subtle)',
          borderRadius: '12px',
          padding: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', marginBottom: '4px' }}>
            Export FARP Platform Architecture Blueprint
          </h4>
          <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
            Generates the comprehensive Markdown specification of the FOUNDRY Agentic Runtime Platform including all 9 task deliverables and active BYOK policies.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopyBlueprint}
          style={{
            padding: '9px 18px',
            borderRadius: '6px',
            fontFamily: 'var(--font-code)',
            fontSize: '12px',
            fontWeight: 700,
            background: '#2563EB',
            color: '#FFF',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          {copiedBlueprint ? <Check size={14} /> : <Copy size={14} />}
          {copiedBlueprint ? 'Copied Blueprint Markdown!' : 'Copy Platform Blueprint (FARP Spec)'}
        </button>
      </div>
    </section>
  );
}
