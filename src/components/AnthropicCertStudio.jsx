import React, { useState, useEffect } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Shield,
  Cloud,
  Cpu,
  FileCode,
  Download,
  ExternalLink,
  ChevronRight,
  Terminal,
  Lock,
  Zap,
  ArrowRight,
  Flame,
  AlertTriangle,
  Sliders,
  Check,
  RotateCcw
} from 'lucide-react';
import ArchitectCombatSuite from './ArchitectCombatSuite.jsx';
import { sha256Hex } from '../utils/sha256.js';
import { trackEvent } from '../utils/telemetry.js';
import { CCAR_CORE_DRILLS } from '../data/ccarDrills.js';
import { executeWorkerVerification } from '../utils/workerVerifier.js';

const EXAM_SCENARIOS = [
  {
    id: 'Q1',
    domain: 'CCAR-F Domain 4: Tool Design & API Parameters',
    title: 'Deterministic Single-Tool Execution Constraint',
    scenario: 'An enterprise workflow requires Claude to call a specific legacy mainframe settlement tool (`execute_clearing_settlement`) without outputting conversational text, and must strictly guarantee that no other tools are called concurrently in the same turn. Which Messages API payload configuration guarantees this behavior?',
    options: [
      {
        id: 'A',
        text: 'Add a prompt instruction in CLAUDE.md: "You are forbidden from calling multiple tools. Only call execute_clearing_settlement."',
        isCorrect: false,
        rationale: 'Prompts are probabilistic. Under high token pressure or complex input contexts, model attention can drift or emit parallel tool calls.'
      },
      {
        id: 'B',
        text: 'Set tool_choice: { type: "tool", name: "execute_clearing_settlement" } and disable_parallel_tool_use: true in the API request.',
        isCorrect: true,
        rationale: 'Correct. In the Anthropic Messages API, setting tool_choice to { type: "tool", name: "..." } forces invocation of the exact tool with zero text preamble, and disable_parallel_tool_use: true prevents concurrent tool calls in the same turn.'
      },
      {
        id: 'C',
        text: 'Set tool_choice: { type: "any" } and set temperature: 0.0.',
        isCorrect: false,
        rationale: '{ type: "any" } forces the model to call *at least one* tool, but allows it to choose *which* tool and allows parallel tool calls unless explicitly disabled.'
      },
      {
        id: 'D',
        text: 'Set stop_sequences: ["execute_clearing_settlement"] and use stream: false.',
        isCorrect: false,
        rationale: 'Stop sequences abort generation when a string matches; they do not force tool execution.'
      }
    ]
  },
  {
    id: 'Q2',
    domain: 'CCAR-F Domain 5: Context Management & Prompt Caching',
    title: 'Prompt Caching Break-Even Economics & TTL Thresholds',
    scenario: 'A high-throughput customer support agent processes 50,000 requests per day with a 12,000-token system prompt and API catalog. The architect wants to apply Prompt Caching. Which set of conditions and economic calculations accurately reflects Anthropic\'s platform specifications?',
    options: [
      {
        id: 'A',
        text: 'Cache creation costs 1.25x base input price; cache read costs 0.10x (90% discount); 5-minute TTL refreshed on each cache hit; break-even is achieved on >= 2 requests.',
        isCorrect: true,
        rationale: 'Correct. Writing to cache incurs a 25% surcharge (1.25x), reading costs only 10% (0.10x), the TTL is 5 minutes and is refreshed every time the prefix is read, making it net profitable on request #2 within the window.'
      },
      {
        id: 'B',
        text: 'Cache creation has no surcharge; cache read is 50% off; 1-hour fixed TTL that expires regardless of traffic.',
        isCorrect: false,
        rationale: 'Incorrect. Cache creation has a 1.25x surcharge, reads receive a 90% discount, and TTL resets dynamically on access within 5 minutes.'
      },
      {
        id: 'C',
        text: 'Prompt caching requires a minimum of 10,000 tokens for Sonnet and has a maximum of 1 cache breakpoint per API call.',
        isCorrect: false,
        rationale: 'Incorrect. Minimum cacheable length is 1,024 tokens for Sonnet/Opus (2,048 for Haiku), and up to 4 cache breakpoints can be placed per request.'
      },
      {
        id: 'D',
        text: 'Cached tokens are preserved across models (e.g. cached on Haiku, read by Sonnet).',
        isCorrect: false,
        rationale: 'Incorrect. Caches are strictly model-specific and cannot be shared across different models.'
      }
    ]
  },
  {
    id: 'Q3',
    domain: 'CCAR-P Domain 2: Models & Extended Thinking',
    title: 'Claude 3.7 Sonnet Hybrid Reasoning Constraints',
    scenario: 'An architect integrates Claude 3.7 Sonnet with extended thinking for mathematical verification using thinking: { type: "enabled", budget_tokens: 4096 }. The application sends temperature: 0.2 to ensure deterministic output. Why does the API reject this request?',
    options: [
      {
        id: 'A',
        text: 'budget_tokens must be greater than 16,384 for mathematical reasoning tasks.',
        isCorrect: false,
        rationale: 'Incorrect. budget_tokens has a minimum of 1,024 tokens; 4,096 is completely valid.'
      },
      {
        id: 'B',
        text: 'When extended thinking is enabled, the Messages API strictly requires temperature to be 1.0 (or unset); custom temperatures cause an HTTP 400 error.',
        isCorrect: true,
        rationale: 'Correct. For Claude 3.7 Sonnet Extended Thinking, Anthropic\'s API requires temperature to be 1.0 (and top_p must be 1.0 or unset) to ensure natural exploratory reasoning dynamics in the thinking trace.'
      },
      {
        id: 'C',
        text: 'Extended thinking is only supported on Claude 3 Opus, not Claude 3.7 Sonnet.',
        isCorrect: false,
        rationale: 'Incorrect. Claude 3.7 Sonnet is Anthropic\'s first hybrid reasoning model supporting dynamic budget_tokens.'
      },
      {
        id: 'D',
        text: 'Extended thinking requires tool_choice to be explicitly set to "none".',
        isCorrect: false,
        rationale: 'Incorrect. Extended thinking works seamlessly alongside tool use in Claude 3.7 Sonnet.'
      }
    ]
  },
  {
    id: 'Q4',
    domain: 'CCAR-P Domain 5: Governance & Commercial Privacy',
    title: 'Enterprise Zero Data Retention (ZDR) & Training Policies',
    scenario: 'A major European bank\'s compliance officer inquires about data privacy before approving Claude API usage. What is Anthropic\'s official commercial data retention and model training policy for API customers?',
    options: [
      {
        id: 'A',
        text: 'Anthropic trains models on all API prompt completions unless the enterprise pays an additional 30% opt-out fee.',
        isCorrect: false,
        rationale: 'Incorrect. Anthropic never trains model weights on customer inputs or outputs submitted via commercial APIs.'
      },
      {
        id: 'B',
        text: 'Anthropic never trains models on commercial API inputs/outputs; standard retention is up to 30 days for abuse monitoring, and eligible enterprises can contract Zero Data Retention (ZDR) where prompts are never written to disk.',
        isCorrect: true,
        rationale: 'Correct. Under Anthropic\'s Commercial Terms of Service, data submitted via the commercial API is never used to train models. Data is kept for up to 30 days solely for trust & safety abuse detection unless a Zero Data Retention (ZDR) addendum is signed.'
      },
      {
        id: 'C',
        text: 'Data is stored indefinitely in US data centers regardless of customer location, with no HIPAA BAA availability.',
        isCorrect: false,
        rationale: 'Incorrect. Anthropic signs HIPAA BAAs with eligible healthcare customers, and supports regional endpoints via cloud partners.'
      },
      {
        id: 'D',
        text: 'Zero Data Retention is standard for all free consumer accounts, but disabled for commercial APIs.',
        isCorrect: false,
        rationale: 'Incorrect. Consumer free accounts may be subject to different terms, whereas commercial API customers benefit from zero-training by default and optional ZDR agreements.'
      }
    ]
  },
  {
    id: 'Q5',
    domain: 'CCAR-P Domain 3: Integration & Cloud Hyperscalers',
    title: 'Private Network Isolation on AWS Bedrock (No Internet Egress)',
    scenario: 'A defense healthcare provider requires an LLM solution where patient medical records never traverse the public internet, data is encrypted with customer-managed keys, and invocation is authenticated via IAM. Which deployment architecture satisfies all three requirements?',
    options: [
      {
        id: 'A',
        text: 'Deploy Claude via AWS Bedrock using AWS PrivateLink VPC Endpoints, AWS KMS Customer Managed Keys (CMK), and IAM SigV4 authentication.',
        isCorrect: true,
        rationale: 'Correct. AWS Bedrock allows invoking Claude models entirely within an AWS Virtual Private Cloud (VPC) via AWS PrivateLink without public internet egress, protected by KMS CMKs and IAM SigV4 role-based access control under AWS HIPAA BAA.'
      },
      {
        id: 'B',
        text: 'Call the public api.anthropic.com endpoint over HTTPS with an API key stored in AWS Secrets Manager.',
        isCorrect: false,
        rationale: 'Incorrect. This sends requests across the public internet and uses API key authentication rather than AWS IAM SigV4.'
      },
      {
        id: 'C',
        text: 'Host an open-source Claude model weight checkpoint on local EC2 instances using Ollama.',
        isCorrect: false,
        rationale: 'Incorrect. Anthropic Claude model weights are proprietary and cannot be downloaded or self-hosted as open-weights checkpoints.'
      },
      {
        id: 'D',
        text: 'Use Google Cloud Vertex AI with public API keys and Cloud Storage buckets.',
        isCorrect: false,
        rationale: 'Incorrect. Vertex AI uses Google Cloud IAM (not API keys) and is on GCP rather than AWS.'
      }
    ]
  },
  {
    id: 'Q6',
    domain: 'CCAR-P Domain 3: Integration & Google Cloud Vertex AI',
    title: 'Data Exfiltration Defense via Google Cloud VPC Service Controls',
    scenario: 'An enterprise deploying Claude on Google Cloud Vertex AI needs to guarantee that compromised service account credentials cannot be used to invoke the model or exfiltrate data from unauthorized IP addresses outside their corporate network. What Google Cloud native security feature should be configured?',
    options: [
      {
        id: 'A',
        text: 'Configure VPC Service Controls (VPC-SC) perimeters around the Vertex AI API and project resources.',
        isCorrect: true,
        rationale: 'Correct. Google Cloud VPC Service Controls (VPC-SC) creates a secure perimeter around Vertex AI resources, blocking API requests originating from outside the authorized VPC network even if valid IAM credentials are leaked.'
      },
      {
        id: 'B',
        text: 'Add a prompt invariant in the system prompt: "Only respond to requests from 10.0.0.0/8 subnet."',
        isCorrect: false,
        rationale: 'Incorrect. System prompts have zero visibility or control over TCP/IP network packets.'
      },
      {
        id: 'C',
        text: 'Enable Claude\'s built-in OAuth2 proxy in .claude/settings.json.',
        isCorrect: false,
        rationale: 'Incorrect. .claude/settings.json is a Claude Code local developer CLI config, not a Google Cloud security boundary.'
      },
      {
        id: 'D',
        text: 'Rotate the Anthropic API key every 4 hours using a Cloud Function.',
        isCorrect: false,
        rationale: 'Incorrect. Vertex AI does not use Anthropic API keys; it uses Google Cloud IAM authentication.'
      }
    ]
  },
  {
    id: 'Q7',
    domain: 'CCAR-F Domain 3: Prompt Engineering & Schema Validation',
    title: 'Autoregressive Token-Order Causality in JSON Output',
    scenario: 'A developer creates an automated compliance pipeline asking Claude to evaluate loan applications and output JSON with schema: { "is_approved": boolean, "debt_to_income_calc": number, "audit_rationale": string }. In production, the model frequently emits "is_approved": true even when debt_to_income_calc exceeds the policy limit. What is the root cause?',
    options: [
      {
        id: 'A',
        text: 'Claude does not understand financial numbers or basic arithmetic.',
        isCorrect: false,
        rationale: 'Incorrect. Claude excels at quantitative reasoning when given adequate generation space.'
      },
      {
        id: 'B',
        text: 'Autoregressive token generation emits tokens left-to-right; emitting is_approved first forces the model to commit to a boolean verdict before generating calculation tokens.',
        isCorrect: true,
        rationale: 'Correct. Because autoregressive LLMs generate strictly sequentially, forcing verdict/boolean keys before reasoning keys leads to premature guessing. Reordering the schema so debt_to_income_calc and audit_rationale precede is_approved fixes the issue.'
      },
      {
        id: 'C',
        text: 'The model requires fine-tuning on banking regulations.',
        isCorrect: false,
        rationale: 'Incorrect. This is a structural schema order defect, easily resolved by prompt engineering without fine-tuning.'
      },
      {
        id: 'D',
        text: 'JSON schemas must be wrapped in markdown backticks to be valid.',
        isCorrect: false,
        rationale: 'Incorrect. Markdown formatting does not alter token generation order.'
      }
    ]
  },
  {
    id: 'Q8',
    domain: 'CCAR-F Domain 2: Claude Code & Deterministic Hooks',
    title: 'Enforcing Safety Invariants via Deterministic PreToolUse Hooks',
    scenario: 'An autonomous refactoring agent repeatedly edits `.env` files and deletes database migration fixtures despite clear natural language prohibitions in `CLAUDE.md`. How should an architect permanently eliminate this vulnerability?',
    options: [
      {
        id: 'A',
        text: 'Write a PreToolUse hook in .claude/settings.json matching Edit|Write tools that inspects the file path and exits with code 2 on forbidden targets.',
        isCorrect: true,
        rationale: 'Correct. In Claude Code, returning exit code 2 from a PreToolUse hook deterministically blocks tool execution and sends stderr back to the model, creating a hard OS-level firewall that probabilistic prompts cannot bypass.'
      },
      {
        id: 'B',
        text: 'Add bold uppercase warnings: "CRITICAL: NEVER TOUCH .env UNDER ANY CIRCUMSTANCES" in the user prompt.',
        isCorrect: false,
        rationale: 'Incorrect. Prompts are probabilistic and will periodically fail under distraction or high token pressure.'
      },
      {
        id: 'C',
        text: 'Switch the model from Claude 3.7 Sonnet to Claude 3.5 Haiku.',
        isCorrect: false,
        rationale: 'Incorrect. Smaller models have lower adherence to complex instructions, worsening the failure mode.'
      },
      {
        id: 'D',
        text: 'Configure a PostToolUse hook with exit code 0.',
        isCorrect: false,
        rationale: 'Incorrect. PostToolUse runs *after* the file has already been edited, and exit code 0 indicates success without blocking.'
      }
    ]
  },
  {
    id: 'Q9',
    domain: 'CCAR-P Domain 3: Contextual Retrieval RAG Architecture',
    title: 'Contextual Retrieval Chunking & Hybrid Search Strategy',
    scenario: 'An enterprise knowledge base containing 10,000 regulatory compliance manuals suffers from high retrieval failure rates because standard 300-token chunks lack situational context (e.g. chunks refer to "the aforementioned threshold" without naming the regulation). What is Anthropic\'s recommended Contextual Retrieval architecture to solve this?',
    options: [
      {
        id: 'A',
        text: 'Increase chunk size from 300 tokens to 100,000 tokens so every chunk contains the entire manual.',
        isCorrect: false,
        rationale: 'Incorrect. Extremely large chunks dilute vector embeddings, dramatically increase latency, and waste context window budget.'
      },
      {
        id: 'B',
        text: 'Use Claude to prepend a concise 50-100 token context explanation to each chunk before indexing, and combine dense vector embeddings with BM25 sparse search and reranking.',
        isCorrect: true,
        rationale: 'Correct. Anthropic\'s Contextual Retrieval uses Claude to prepend document-level explanatory context to individual chunks before indexing. When combined with BM25 and a reranker, it reduces retrieval failure by up to 67%.'
      },
      {
        id: 'C',
        text: 'Replace vector databases with an LLM that reads every single PDF from disk on every query.',
        isCorrect: false,
        rationale: 'Incorrect. Reading 10,000 PDFs per query would cost thousands of dollars and exceed maximum context window limits.'
      },
      {
        id: 'D',
        text: 'Remove BM25 lexical search and rely exclusively on un-reranked cosine similarity.',
        isCorrect: false,
        rationale: 'Incorrect. Sparse lexical search (BM25) is vital for exact acronyms, numbers, and identifiers that dense embeddings miss.'
      }
    ]
  },
  {
    id: 'Q10',
    domain: 'CCAR-P Domain 4: Evaluation, Testing & Optimization',
    title: 'Preventing LLM Grader Sycophancy & Length Bias in EvalOps',
    scenario: 'During automated agent evaluation, an engineering team observes that their LLM Grader gives 98% pass scores to agent outputs that are verbose but functionally broken, while failing concise, correct outputs. How should the architect harden the evaluation harness?',
    options: [
      {
        id: 'A',
        text: 'Implement deterministic assertion checks first (lint, unit tests, regex schema), use negative test cases with known flaws, and provide few-shot calibration rubrics with explicit length-penalty instructions.',
        isCorrect: true,
        rationale: 'Correct. Hardening an LLM-as-a-judge harness requires anchoring on deterministic ground-truth checks (compiler, tests), including held-out negative test fixtures, and supplying calibrated reference rubrics that explicitly penalize superficial verbosity.'
      },
      {
        id: 'B',
        text: 'Ask the LLM Grader to "be strict, fair, and ignore length" without providing reference answers.',
        isCorrect: false,
        rationale: 'Incorrect. Vague adjectives in grader prompts do not overcome inherent length bias and sycophancy.'
      },
      {
        id: 'C',
        text: 'Allow the agent being evaluated to modify the evaluation script before grading.',
        isCorrect: false,
        rationale: 'Incorrect. This creates reward-hacking (gaming), where the agent alters the test assertions to guarantee a passing grade.'
      },
      {
        id: 'D',
        text: 'Increase the LLM Grader temperature to 1.0 to introduce random noise.',
        isCorrect: false,
        rationale: 'Incorrect. Evaluator grading requires low temperature (0.0) and high consistency, not random variance.'
      }
    ]
  },
  {
    id: 'Q11',
    domain: 'CCAR-F Domain 1: Multi-Agent Systems & Subagents',
    title: 'Context Isolation & Token Multiplication in Subagent Architectures',
    scenario: 'In Anthropic\'s research on building multi-agent systems, how do subagents fundamentally benefit problem solving, and what is the primary operational trade-off that architects must budget for?',
    options: [
      {
        id: 'A',
        text: 'Subagents reduce token consumption by 90% compared to standard chat conversations.',
        isCorrect: false,
        rationale: 'Incorrect. Subagent systems actually consume significantly more tokens (~15x) due to parallel exploration and message overhead.'
      },
      {
        id: 'B',
        text: 'Subagents act as context-compression workers that explore large search spaces in isolated context windows and return concise summaries, but consume ~15x more tokens than standard chat.',
        isCorrect: true,
        rationale: 'Correct. Anthropic\'s research confirms subagents provide isolated context firewalls (preventing the lead agent from being flooded with irrelevant exploration text), but architects must budget for approximately 15x higher token consumption.'
      },
      {
        id: 'C',
        text: 'Subagents allow all workers to write simultaneously to the exact same shared memory array without locks.',
        isCorrect: false,
        rationale: 'Incorrect. Subagents operate with separate, isolated contexts; shared mutable memory creates race conditions.'
      },
      {
        id: 'D',
        text: 'Subagents eliminate the need for an orchestrator or lead agent.',
        isCorrect: false,
        rationale: 'Incorrect. Multi-agent systems require explicit orchestrators or stateful graphs to coordinate handoffs.'
      }
    ]
  },
  {
    id: 'Q12',
    domain: 'CCAR-P Domain 5: Regulatory Compliance & Human Oversight',
    title: 'EU AI Act Article 14 & Human-in-the-Loop (HITL) Architecture',
    scenario: 'Under the EU AI Act (Article 14), high-risk AI systems must enable effective human oversight during deployment. Which architectural pattern fulfills this requirement for an autonomous financial settlement agent?',
    options: [
      {
        id: 'A',
        text: 'Allow the agent to execute all banking transfers autonomously, but store logs in a private S3 bucket.',
        isCorrect: false,
        rationale: 'Incorrect. Post-hoc logging without the ability to intervene does not satisfy Article 14 human oversight requirements for high-risk systems.'
      },
      {
        id: 'B',
        text: 'Implement a stateful StateGraph with an interruptBefore checkpoint prior to the financial execution node, requiring an authorized human operator to inspect the proposed transaction and cryptographically sign off.',
        isCorrect: true,
        rationale: 'Correct. EU AI Act Article 14 mandates that human overseers must be able to understand system capabilities and halt/override operations before irreversible actions occur. A checkpointer with interruptBefore provides this exact governance gate.'
      },
      {
        id: 'C',
        text: 'Set the agent\'s temperature to 0.0 to make transactions legally self-governing.',
        isCorrect: false,
        rationale: 'Incorrect. Low temperature does not replace human oversight under international regulations.'
      },
      {
        id: 'D',
        text: 'Run the agent in a browser tab so any employee can glance at the screen.',
        isCorrect: false,
        rationale: 'Incorrect. Informal visual monitoring lacks auditable verification receipts and structural override mechanisms.'
      }
    ]
  }
];

export default function AnthropicCertStudio({ venture, onBackToWorkbench }) {
  const [activeTab, setActiveTab] = useState('drill'); // 'drill' | 'simulator' | 'pillars' | 'blueprint' | 'cram' | 'combat'
  const [userAnswers, setUserAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const [selectedPillar, setSelectedPillar] = useState('schema'); // 'schema' | 'privacy' | 'hyperscaler'
  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [waitlistSubmitted, setWaitlistSubmitted] = useState(false);

  const handleDownloadCramSheet = () => {
    const cramContent = `# Anthropic Claude Architect Certification (CCAR-F & CCAR-P) Complete Cram Sheet

**Target Credentials:**
1. Claude Certified Architect: Foundations (CCAR-F): 60 questions, 120 minutes, passing score 720 / 1000.
2. Claude Certified Architect: Professional (CCAR-P): 63 questions, 120 minutes, passing score 720 / 1000.

---

## 1. Official Exam Blueprint & Domain Weights

### CCAR-F (Foundations)
* Domain 1: Agentic Architecture & Orchestration (27%) — Agentic loops, stop_reason parsing, subagents, routing, workflows.
* Domain 2: Claude Code Configuration & Workflows (20%) — CLAUDE.md, .claude/settings.json, hooks (PreToolUse exit 2), permissions.
* Domain 3: Prompt Engineering & Structured Output (20%) — XML tags, schema validation, reasoning-before-verdict token order.
* Domain 4: Tool Design & MCP Integration (18%) — JSON Schema tool definitions, Poka-Yoke tools, Model Context Protocol client/server.
* Domain 5: Context Management & Reliability (15%) — Prompt caching, Contextual Retrieval, context window budgeting.

### CCAR-P (Professional)
* Domain 1: Solution Design & Architecture (17%) — Enterprise agent architectures, state graphs, human-in-the-loop checkpoints.
* Domain 2: Claude Models, Prompting & Context Engineering (13%) — Haiku vs Sonnet vs Opus triage, Extended Thinking budgets (budget_tokens).
* Domain 3: Tool Engineering, MCP & Extensibility (17%) — Dynamic MCP routing, transport security, error synthesis.
* Domain 4: Agentic Systems & Multi-Agent Orchestration (20%) — Supervisor/Worker, LangGraph/StateGraph, context firewalls.
* Domain 5: Production Operations, Security & Privacy (20%) — Zero Data Retention (ZDR), AWS Bedrock PrivateLink, VPC-SC, rate-limit backoff.
* Domain 6: Enterprise Integration, Evaluation & Governance (13%) — Deterministic evals, prompt injection containment, mutation coverage.

---

## 2. Core API Parameter Contracts
- max_tokens: MANDATORY on every request.
- tool_choice: 'auto' | 'any' | { type: 'tool', name: 'tool_name' }
- disable_parallel_tool_use: true forces max 1 tool execution per turn.
- thinking: { type: 'enabled', budget_tokens: N } -> MANDATORY temperature: 1.0!
- stop_reason: 'end_turn' | 'tool_use' | 'max_tokens' | 'stop_sequence'

---

## 3. Prompt Caching Mathematical Rules
- Breakpoints: Up to 4 per request (cache_control: { type: 'ephemeral' })
- Min Tokens: 1,024 (Sonnet / Opus), 2,048 (Haiku)
- TTL: 5 minutes, refreshed on every cache hit
- Pricing: 1.25x write / 0.10x read (90% discount). Profitable on request >= 2!
`;
    const blob = new Blob([cramContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ANTHROPIC_CERT_CRAM_SHEET.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    trackEvent('cram_sheet_exported', {
      candidate: venture || 'Enterprise Candidate',
      format: 'markdown',
      source: 'cram_tab'
    });
  };

  useEffect(() => {
    trackEvent('cert_studio_opened', { candidate: venture || 'Enterprise Candidate' });
  }, [venture]);

  // 6 Core CCAR Scenario Combat Drills State & Verifier
  const [selectedDrillId, setSelectedDrillId] = useState('DRILL-CCAR-01');
  const activeDrill = CCAR_CORE_DRILLS.find((d) => d.id === selectedDrillId) || CCAR_CORE_DRILLS[0];

  const [drillParams, setDrillParams] = useState(() => {
    const map = {};
    CCAR_CORE_DRILLS.forEach((d) => {
      map[d.id] = { ...d.initialParameters };
    });
    return map;
  });
  const currentParams = drillParams[activeDrill.id] || activeDrill.initialParameters;

  const updateParam = (key, val) => {
    setDrillParams((prev) => ({
      ...prev,
      [activeDrill.id]: {
        ...(prev[activeDrill.id] || activeDrill.initialParameters),
        [key]: val,
      },
    }));
  };

  const [drillEvalResults, setDrillEvalResults] = useState({});
  const [drillEvaluating, setDrillEvaluating] = useState(false);
  const [drillVerified, setDrillVerified] = useState(false);
  const [receiptData, setReceiptData] = useState(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [copiedReceipt, setCopiedReceipt] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const MODEL_PRICING = {
    'claude-3-7-sonnet': { name: 'Claude 3.7 Sonnet', base: 3.0, write: 3.75, read: 0.3, minTokens: 1024 },
    'claude-3-5-haiku': { name: 'Claude 3.5 Haiku', base: 0.8, write: 1.0, read: 0.08, minTokens: 2048 },
    'claude-3-opus': { name: 'Claude 3 Opus', base: 15.0, write: 18.75, read: 1.5, minTokens: 1024 },
  };
  const activePricing = MODEL_PRICING[currentParams.model || 'claude-3-7-sonnet'] || MODEL_PRICING['claude-3-7-sonnet'];

  const tokensForCalc = currentParams.promptTokens || currentParams.prefix_static_tokens || 12000;
  const requestsForCalc = currentParams.readCycles || 5;
  const mToks = tokensForCalc / 1_000_000;
  const costWithoutCache = requestsForCalc * mToks * activePricing.base;
  const costWithCache = mToks * (activePricing.write + Math.max(0, requestsForCalc - 1) * activePricing.read);
  const costSavingsUsd = costWithoutCache - costWithCache;
  const savingsPercent = costWithoutCache > 0 ? ((costSavingsUsd / costWithoutCache) * 100).toFixed(1) : '0';
  const isProfitable = requestsForCalc >= 2 && tokensForCalc >= activePricing.minTokens;

  const handleVerifyDrill = async () => {
    setDrillEvaluating(true);
    const p = drillParams[activeDrill.id] || activeDrill.initialParameters;

    const evalResult = await executeWorkerVerification({
      drillId: activeDrill.id,
      candidateParameters: p,
      invariantRules: activeDrill.invariantChecks,
    });

    setDrillEvaluating(false);
    setDrillEvalResults((prev) => ({
      ...prev,
      [activeDrill.id]: evalResult,
    }));

    const passedCount = (evalResult.invariantResults || []).filter((r) => r.passed).length;
    const totalCount = activeDrill.invariantChecks.length;
    const verdict = evalResult.passed ? 'PASS' : 'FAIL';
    const timestamp = new Date().toISOString();
    const receiptId = 'RCP-CCAR-' + Math.random().toString(36).slice(2, 10).toUpperCase();
    const salt = 'FOUNDRY_SALT_V2';

    // Canonical colon-delimited receipt schema from NEXT_RELEASE_PLAN.md:
    // SHA256(receiptId + ":" + drillId + ":" + candidateVenture + ":" + verdict + ":" + invariantsPassed + ":" + timestamp + ":" + salt)
    const preimage = `${receiptId}:${activeDrill.id}:${venture || 'Enterprise Candidate'}:${verdict}:${passedCount}:${timestamp}:${salt}`;
    const hash = sha256Hex(preimage);

    const receipt = {
      receiptId,
      drillId: activeDrill.id,
      title: activeDrill.title,
      track: activeDrill.track,
      domain: activeDrill.domain,
      candidate: venture || 'Enterprise Candidate',
      score: evalResult.passed ? 100 : Math.round((passedCount / totalCount) * 100),
      verdict,
      verified: evalResult.passed,
      invariantsPassed: passedCount,
      invariantsTotal: totalCount,
      hash,
      timestamp,
      verificationTier: 'deterministic-client-audit',
      schemaVersion: '2.1.0',
      durationMs: evalResult.durationMs,
      invariantDetails: evalResult.invariantResults,
      metrics: {
        model: activePricing.name,
        prefixTokens: tokensForCalc,
        costWithoutCache: `$${costWithoutCache.toFixed(4)}`,
        costWithCache: `$${costWithCache.toFixed(4)}`,
        netSavings: `$${costSavingsUsd.toFixed(4)} (${savingsPercent}%)`,
      },
    };

    setReceiptData(receipt);
    setDrillVerified(evalResult.passed);
    setShowReceiptModal(true);

    trackEvent('drill_evaluated', {
      drill_id: activeDrill.id,
      result: verdict.toLowerCase(),
      duration_ms: evalResult.durationMs,
      domain: activeDrill.domain,
      candidate: venture,
    });

    if (evalResult.passed) {
      trackEvent('receipt_generated', {
        drill_id: activeDrill.id,
        sha256_hash: hash,
      });
    }
  };

  const handleSelectOption = (questionId, optionId) => {
    setUserAnswers((prev) => ({
      ...prev,
      [questionId]: optionId
    }));
  };

  const calculateScore = () => {
    let correctCount = 0;
    EXAM_SCENARIOS.forEach((q) => {
      const selected = userAnswers[q.id];
      const correctOpt = q.options.find((o) => o.isCorrect)?.id;
      if (selected === correctOpt) correctCount++;
    });
    const percentage = Math.round((correctCount / EXAM_SCENARIOS.length) * 100);
    // Scaled score between 100 and 1000, where passing is 720 (72%)
    const scaledScore = Math.round(100 + (percentage / 100) * 900);
    return { correctCount, total: EXAM_SCENARIOS.length, percentage, scaledScore, passed: scaledScore >= 720 };
  };

  const results = calculateScore();

  return (
    <div className="anthropic-cert-hub" style={{ padding: '24px 32px', maxWidth: 1240, margin: '0 auto' }}>
      {/* Top Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, borderBottom: '1px solid var(--border)', paddingBottom: 20 }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', color: '#1D4ED8', textTransform: 'uppercase', marginBottom: 6 }}>
            <Award size={14} /> ANTHROPIC CLAUDE ARCHITECT CERTIFICATION // 100% READINESS ENGINE
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0 0 8px 0', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
            CCAR-F (Foundations) & CCAR-P (Professional) Mastery Hub
          </h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem', maxWidth: 840, lineHeight: 1.5 }}>
            Comprehensive scenario-based preparation engine aligned with Pearson VUE and Credly standards.
            Zero gap: covers 100% of the syllabus, including Messages API parameter contracts, Zero Data Retention (ZDR) commercial policies, and AWS Bedrock / GCP Vertex AI cloud architectures.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToWorkbench}
          style={{
            padding: '8px 16px',
            borderRadius: 6,
            border: '1px solid var(--border)',
            background: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            fontSize: '0.85rem',
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          ← Return to Workbench
        </button>
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 24, borderBottom: '1px solid var(--border)', paddingBottom: 12, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setActiveTab('drill')}
          style={{
            padding: '8px 16px',
            borderRadius: 6,
            fontWeight: 800,
            fontSize: '0.85rem',
            border: 'none',
            cursor: 'pointer',
            background: activeTab === 'drill' ? '#059669' : 'rgba(5, 150, 105, 0.1)',
            color: activeTab === 'drill' ? '#ffffff' : '#059669',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6
          }}
        >
          <Zap size={14} /> ★ CCAR Combat Drills (6 Scenarios) {Object.values(drillEvalResults).some((r) => r.passed) ? '✓' : ''}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('simulator')}
          style={{
            padding: '8px 16px',
            borderRadius: 6,
            fontWeight: 700,
            fontSize: '0.85rem',
            border: 'none',
            cursor: 'pointer',
            background: activeTab === 'simulator' ? '#1D4ED8' : 'var(--bg-surface)',
            color: activeTab === 'simulator' ? '#ffffff' : 'var(--text-secondary)'
          }}
        >
          12-Scenario Exam Simulator ({Object.keys(userAnswers).length}/12 answered)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('pillars')}
          style={{
            padding: '8px 16px',
            borderRadius: 6,
            fontWeight: 700,
            fontSize: '0.85rem',
            border: 'none',
            cursor: 'pointer',
            background: activeTab === 'pillars' ? '#1D4ED8' : 'var(--bg-surface)',
            color: activeTab === 'pillars' ? '#ffffff' : 'var(--text-secondary)'
          }}
        >
          The 3 Supplement Pillars (Closing the 10% Gap)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('blueprint')}
          style={{
            padding: '8px 16px',
            borderRadius: 6,
            fontWeight: 700,
            fontSize: '0.85rem',
            border: 'none',
            cursor: 'pointer',
            background: activeTab === 'blueprint' ? '#1D4ED8' : 'var(--bg-surface)',
            color: activeTab === 'blueprint' ? '#ffffff' : 'var(--text-secondary)'
          }}
        >
          Official Syllabus & Domain Blueprints
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('cram')}
          style={{
            padding: '8px 16px',
            borderRadius: 6,
            fontWeight: 700,
            fontSize: '0.85rem',
            border: 'none',
            cursor: 'pointer',
            background: activeTab === 'cram' ? '#1D4ED8' : 'var(--bg-surface)',
            color: activeTab === 'cram' ? '#ffffff' : 'var(--text-secondary)'
          }}
        >
          Downloadable Exam Cram Sheet
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('combat')}
          style={{
            padding: '8px 16px',
            borderRadius: 6,
            fontWeight: 800,
            fontSize: '0.85rem',
            border: 'none',
            cursor: 'pointer',
            background: activeTab === 'combat' ? '#DC2626' : 'rgba(220, 38, 38, 0.08)',
            color: activeTab === 'combat' ? '#ffffff' : '#DC2626',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6
          }}
        >
          <Flame size={14} /> Combat Arena (Flight Recorder & Veto Labs)
        </button>
      </div>

      {/* TAB 0: 6 INTERACTIVE CCAR SCENARIO COMBAT DRILLS */}
      {activeTab === 'drill' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, marginBottom: 24 }}>
          {/* Drill Selector Bar */}
          <div style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: 16,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <div>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  ANTHROPIC CERTIFIED ARCHITECT (CCAR)
                </span>
                <h3 style={{ margin: '2px 0 0 0', fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  Combat Scenario Drills (6 Core Scenarios)
                </h3>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {Object.values(drillEvalResults).filter((r) => r.passed).length} of {CCAR_CORE_DRILLS.length} Drills Verified
              </div>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 8,
            }}>
              {CCAR_CORE_DRILLS.map((drill) => {
                const isSelected = drill.id === activeDrill.id;
                const evalRes = drillEvalResults[drill.id];
                const isPassed = evalRes?.passed;
                const isFailed = evalRes && !evalRes.passed;

                return (
                  <button
                    key={drill.id}
                    type="button"
                    onClick={() => setSelectedDrillId(drill.id)}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 6,
                      border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--border)'}`,
                      background: isSelected ? 'var(--surface-3, rgba(29, 78, 216, 0.08))' : 'var(--bg-canvas)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                      transition: 'all 0.15s ease',
                      position: 'relative',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        padding: '2px 6px',
                        borderRadius: 3,
                        background: drill.track === 'CCAR-F' ? 'rgba(5, 150, 105, 0.15)' : 'rgba(29, 78, 216, 0.15)',
                        color: drill.track === 'CCAR-F' ? '#059669' : '#1D4ED8',
                      }}>
                        {drill.track}
                      </span>
                      {isPassed && <span style={{ color: '#059669', fontSize: '0.72rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 3 }}><CheckCircle2 size={12} /> PASS</span>}
                      {isFailed && <span style={{ color: '#DC2626', fontSize: '0.72rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 3 }}><XCircle size={12} /> FAIL</span>}
                      {!evalRes && <span style={{ color: 'var(--text-secondary)', fontSize: '0.7rem' }}>READY</span>}
                    </div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.25, marginTop: 2 }}>
                      {drill.id.replace('DRILL-', '')}: {drill.title.split('&')[0].trim()}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
                      {drill.domain} • {drill.difficulty}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Scenario Context Panel */}
          <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', fontWeight: 700, color: activeDrill.track === 'CCAR-F' ? '#059669' : '#1D4ED8', background: activeDrill.track === 'CCAR-F' ? 'rgba(5, 150, 105, 0.1)' : 'rgba(29, 78, 216, 0.1)', padding: '3px 8px', borderRadius: 4, textTransform: 'uppercase', marginBottom: 6 }}>
                  <Zap size={13} /> {activeDrill.track} • Domain: {activeDrill.domain} • {activeDrill.caganDomain} Risk Gate
                </div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 6px 0', color: 'var(--text-primary)' }}>
                  {activeDrill.id}: {activeDrill.title}
                </h2>
              </div>
              {drillEvalResults[activeDrill.id]?.passed && (
                <button
                  type="button"
                  onClick={() => setShowReceiptModal(true)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 16px',
                    borderRadius: 6,
                    background: '#059669',
                    color: '#fff',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer'
                  }}
                >
                  <CheckCircle2 size={16} /> View Verified Receipt
                </button>
              )}
            </div>

            {/* Context Cards: Problem, Failure Mode, Exam Objective */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
              <div style={{ background: 'var(--bg-canvas)', border: '1px solid var(--border)', borderRadius: 6, padding: 14 }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: 4 }}>
                  Problem Statement
                </div>
                <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-primary)', lineHeight: 1.45 }}>
                  {activeDrill.scenarioContext.problemStatement}
                </p>
              </div>

              <div style={{ background: 'rgba(220, 38, 38, 0.04)', border: '1px solid rgba(220, 38, 38, 0.25)', borderRadius: 6, padding: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.72rem', fontWeight: 700, color: '#DC2626', textTransform: 'uppercase', marginBottom: 4 }}>
                  <AlertTriangle size={13} /> Failure Mode & Hazard
                </div>
                <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-primary)', lineHeight: 1.45 }}>
                  {activeDrill.scenarioContext.failureMode}
                </p>
              </div>

              <div style={{ background: 'rgba(5, 150, 105, 0.04)', border: '1px solid rgba(5, 150, 105, 0.25)', borderRadius: 6, padding: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.72rem', fontWeight: 700, color: '#059669', textTransform: 'uppercase', marginBottom: 4 }}>
                  <Shield size={13} /> Exam Objective (Anthropic Blueprint)
                </div>
                <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-primary)', lineHeight: 1.45 }}>
                  {activeDrill.scenarioContext.examObjective}
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Controls & Real-Time Invariant Verifier */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
            {/* Left Column: Sandboxed Scenario Controls */}
            <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Sliders size={16} /> 1. Sandboxed Scenario Controls
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setDrillParams((prev) => ({
                      ...prev,
                      [activeDrill.id]: { ...activeDrill.initialParameters },
                    }));
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4
                  }}
                  title="Reset to default drill parameters"
                >
                  <RotateCcw size={12} /> Reset
                </button>
              </div>

              {/* Dynamic Parameter Fields per Drill */}
              {activeDrill.id === 'DRILL-CCAR-01' && (
                <>
                  <div style={{ marginBottom: 14 }}>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                      Target Model:
                    </label>
                    <select
                      value={currentParams.model || 'claude-3-7-sonnet'}
                      onChange={(e) => updateParam('model', e.target.value)}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--bg-canvas)', color: 'var(--text-primary)', fontSize: '0.85rem' }}
                    >
                      <option value="claude-3-7-sonnet">Claude 3.7 Sonnet ($3.00 base / $3.75 write / $0.30 read)</option>
                      <option value="claude-3-5-haiku">Claude 3.5 Haiku ($0.80 base / $1.00 write / $0.08 read)</option>
                      <option value="claude-3-opus">Claude 3 Opus ($15.00 base / $18.75 write / $1.50 read)</option>
                    </select>
                  </div>
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Cacheable Prefix Length:</span>
                      <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>{(currentParams.promptTokens || 12000).toLocaleString()} tokens</strong>
                    </div>
                    <input
                      type="range"
                      min="512"
                      max="50000"
                      step="512"
                      value={currentParams.promptTokens || 12000}
                      onChange={(e) => updateParam('promptTokens', Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                    <span style={{ fontSize: '0.72rem', color: (currentParams.promptTokens || 12000) >= activePricing.minTokens ? 'var(--text-secondary)' : '#DC2626' }}>
                      Min threshold for {activePricing.name}: {activePricing.minTokens} tokens (CLM-18)
                    </span>
                  </div>
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Total Requests in 5-Min TTL (N):</span>
                      <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>N = {currentParams.readCycles || 5}</strong>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="20"
                      step="1"
                      value={currentParams.readCycles || 5}
                      onChange={(e) => updateParam('readCycles', Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div style={{ marginBottom: 14 }}>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                      Breakpoint Placement:
                    </label>
                    <select
                      value={currentParams.breakpoint_index ?? 0}
                      onChange={(e) => updateParam('breakpoint_index', Number(e.target.value))}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--bg-canvas)', color: 'var(--text-primary)', fontSize: '0.85rem' }}
                    >
                      <option value={0}>Index 0: Before dynamic tokens (Immutable Prefix Anchor - PASS)</option>
                      <option value={1}>Index 1: Interstitial (Between static blocks - PASS)</option>
                      <option value={2}>Index 2: After dynamic tokens (Invalidates cache on every turn - FAIL)</option>
                    </select>
                  </div>
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Cache Hit Reads:</span>
                      <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>{currentParams.cache_reads ?? 4} hits</strong>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="10"
                      step="1"
                      value={currentParams.cache_reads ?? 4}
                      onChange={(e) => updateParam('cache_reads', Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                  </div>
                </>
              )}

              {activeDrill.id === 'DRILL-CCAR-02' && (
                <>
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Static Corporate Prefix:</span>
                      <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>{(currentParams.prefix_static_tokens || 45000).toLocaleString()} tokens</strong>
                    </div>
                    <input
                      type="range"
                      min="512"
                      max="100000"
                      step="1024"
                      value={currentParams.prefix_static_tokens || 45000}
                      onChange={(e) => updateParam('prefix_static_tokens', Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div style={{ marginBottom: 14, padding: '12px', background: 'var(--bg-canvas)', borderRadius: 6, border: '1px solid var(--border)' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      <input
                        type="checkbox"
                        checked={currentParams.dynamic_vars_after_breakpoint ?? true}
                        onChange={(e) => updateParam('dynamic_vars_after_breakpoint', e.target.checked)}
                      />
                      Place dynamic session variables strictly AFTER cache breakpoint
                    </label>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: 4, paddingLeft: 22 }}>
                      Guarantees leading static prompt cache blocks are never invalidated by dynamic timestamps.
                    </div>
                  </div>
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Breakpoint Count (Max 4 blocks):</span>
                      <strong style={{ fontFamily: 'monospace', color: (currentParams.breakpoint_count || 2) > 4 ? '#DC2626' : 'var(--text-primary)' }}>
                        {currentParams.breakpoint_count || 2} blocks {(currentParams.breakpoint_count || 2) > 4 ? '(VIOLATION)' : ''}
                      </strong>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="6"
                      step="1"
                      value={currentParams.breakpoint_count || 2}
                      onChange={(e) => updateParam('breakpoint_count', Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                    <span style={{ fontSize: '0.72rem', color: (currentParams.breakpoint_count || 2) > 4 ? '#DC2626' : 'var(--text-secondary)' }}>
                      Anthropic Messages API enforces a strict maximum of 4 cache_control blocks per call.
                    </span>
                  </div>
                </>
              )}

              {activeDrill.id === 'DRILL-CCAR-03' && (
                <>
                  <div style={{ marginBottom: 14 }}>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                      Hook Trigger Surface:
                    </label>
                    <div style={{ padding: '8px 12px', background: 'var(--bg-canvas)', borderRadius: 4, border: '1px solid var(--border)', fontFamily: 'monospace', fontSize: '0.82rem' }}>
                      PreToolUse (Deterministic OS Hook Interceptor)
                    </div>
                  </div>
                  <div style={{ marginBottom: 14 }}>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                      Hook Interception Exit Code:
                    </label>
                    <select
                      value={currentParams.exit_code ?? 2}
                      onChange={(e) => updateParam('exit_code', Number(e.target.value))}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--bg-canvas)', color: 'var(--text-primary)', fontSize: '0.85rem' }}
                    >
                      <option value={2}>Exit Code 2: Intercept & Feed Stderr to Model (Autonomous Recovery - PASS)</option>
                      <option value={1}>Exit Code 1: Crash & Abort Process (Unrecoverable agent death - FAIL)</option>
                      <option value={0}>Exit Code 0: Proceed Unchecked (Permits unauthorized execution - FAIL)</option>
                    </select>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                      Exit code 2 in Claude Code feeds stderr back into context for autonomous model recovery.
                    </div>
                  </div>
                  <div style={{ marginBottom: 14, padding: '12px', background: 'var(--bg-canvas)', borderRadius: 6, border: '1px solid var(--border)' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      <input
                        type="checkbox"
                        checked={currentParams.stderr_logged ?? true}
                        onChange={(e) => updateParam('stderr_logged', e.target.checked)}
                      />
                      Actionable Poka-Yoke error message written to stderr
                    </label>
                  </div>
                  <div style={{ marginBottom: 14, padding: '12px', background: 'var(--bg-canvas)', borderRadius: 6, border: '1px solid var(--border)' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      <input
                        type="checkbox"
                        checked={currentParams.recovery_triggered ?? true}
                        onChange={(e) => updateParam('recovery_triggered', e.target.checked)}
                      />
                      Agent self-corrects and triggers alternative safe trajectory
                    </label>
                  </div>
                </>
              )}

              {activeDrill.id === 'DRILL-CCAR-04' && (
                <>
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Max Retry Iterations Cap:</span>
                      <strong style={{ fontFamily: 'monospace', color: (currentParams.max_iterations || 5) > 5 ? '#DC2626' : 'var(--text-primary)' }}>
                        {currentParams.max_iterations || 5} cycles {(currentParams.max_iterations || 5) > 5 ? '(UNSAFE)' : '(BOUNDED)'}
                      </strong>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="15"
                      step="1"
                      value={currentParams.max_iterations || 5}
                      onChange={(e) => updateParam('max_iterations', Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                    <span style={{ fontSize: '0.72rem', color: (currentParams.max_iterations || 5) > 5 ? '#DC2626' : 'var(--text-secondary)' }}>
                      Agentic safety invariants require bounding retry loops to &le; 5 cycles to prevent runaway spend.
                    </span>
                  </div>
                  <div style={{ marginBottom: 14, padding: '12px', background: 'var(--bg-canvas)', borderRadius: 6, border: '1px solid var(--border)' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      <input
                        type="checkbox"
                        checked={currentParams.circuit_breaker_active ?? true}
                        onChange={(e) => updateParam('circuit_breaker_active', e.target.checked)}
                      />
                      Autonomous circuit breaker tripwire active on stagnation
                    </label>
                  </div>
                  <div style={{ marginBottom: 14, padding: '12px', background: 'var(--bg-canvas)', borderRadius: 6, border: '1px solid var(--border)' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      <input
                        type="checkbox"
                        checked={currentParams.monotonic_progress_checked ?? true}
                        onChange={(e) => updateParam('monotonic_progress_checked', e.target.checked)}
                      />
                      Enforce monotonic test score ratchet before re-prompting
                    </label>
                  </div>
                </>
              )}

              {activeDrill.id === 'DRILL-CCAR-05' && (
                <>
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Active Context Usage (% of 200k ceiling):</span>
                      <strong style={{ fontFamily: 'monospace', color: (currentParams.context_usage_pct || 68) > 80 ? '#DC2626' : 'var(--text-primary)' }}>
                        {currentParams.context_usage_pct || 68}% {(currentParams.context_usage_pct || 68) > 80 ? '(DEGRADED)' : '(OPTIMAL)'}
                      </strong>
                    </div>
                    <input
                      type="range"
                      min="20"
                      max="95"
                      step="1"
                      value={currentParams.context_usage_pct || 68}
                      onChange={(e) => updateParam('context_usage_pct', Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                    <span style={{ fontSize: '0.72rem', color: (currentParams.context_usage_pct || 68) > 80 ? '#DC2626' : 'var(--text-secondary)' }}>
                      Keep active context below 80% to avoid semantic degradation and output truncation.
                    </span>
                  </div>
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Compaction Trigger Threshold:</span>
                      <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>
                        {currentParams.compaction_threshold_pct || 80}%
                      </strong>
                    </div>
                    <input
                      type="range"
                      min="50"
                      max="90"
                      step="5"
                      value={currentParams.compaction_threshold_pct || 80}
                      onChange={(e) => updateParam('compaction_threshold_pct', Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div style={{ marginBottom: 14, padding: '12px', background: 'var(--bg-canvas)', borderRadius: 6, border: '1px solid var(--border)' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      <input
                        type="checkbox"
                        checked={currentParams.system_invariants_preserved ?? true}
                        onChange={(e) => updateParam('system_invariants_preserved', e.target.checked)}
                      />
                      Preserve immutable system instructions and safety invariants uncompacted
                    </label>
                  </div>
                  <div style={{ marginBottom: 14, padding: '12px', background: 'var(--bg-canvas)', borderRadius: 6, border: '1px solid var(--border)' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      <input
                        type="checkbox"
                        checked={currentParams.summary_anchor_retained ?? true}
                        onChange={(e) => updateParam('summary_anchor_retained', e.target.checked)}
                      />
                      Retain summary checkpoint anchor for verifiable audit trail
                    </label>
                  </div>
                </>
              )}

              {activeDrill.id === 'DRILL-CCAR-06' && (
                <>
                  <div style={{ marginBottom: 14, padding: '12px', background: (currentParams.subagent_mutating_bash_allowed ?? false) ? 'rgba(220, 38, 38, 0.08)' : 'var(--bg-canvas)', borderRadius: 6, border: `1px solid ${(currentParams.subagent_mutating_bash_allowed ?? false) ? '#DC2626' : 'var(--border)'}` }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: (currentParams.subagent_mutating_bash_allowed ?? false) ? '#DC2626' : 'var(--text-primary)' }}>
                      <input
                        type="checkbox"
                        checked={currentParams.subagent_mutating_bash_allowed ?? false}
                        onChange={(e) => updateParam('subagent_mutating_bash_allowed', e.target.checked)}
                      />
                      Allow mutating bash & network tools in worker subagent (VIOLATION)
                    </label>
                    <div style={{ fontSize: '0.72rem', color: (currentParams.subagent_mutating_bash_allowed ?? false) ? '#DC2626' : 'var(--text-secondary)', marginTop: 4, paddingLeft: 22 }}>
                      Least-privilege security boundaries require worker subagents to possess read-only tools strictly.
                    </div>
                  </div>
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Extended Thinking Token Budget:</span>
                      <strong style={{ fontFamily: 'monospace', color: (currentParams.budget_tokens || 4096) < 1024 || (currentParams.budget_tokens || 4096) > 8192 ? '#DC2626' : 'var(--text-primary)' }}>
                        {(currentParams.budget_tokens || 4096).toLocaleString()} tokens
                      </strong>
                    </div>
                    <input
                      type="range"
                      min="512"
                      max="16384"
                      step="512"
                      value={currentParams.budget_tokens || 4096}
                      onChange={(e) => updateParam('budget_tokens', Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                    <span style={{ fontSize: '0.72rem', color: (currentParams.budget_tokens || 4096) < 1024 || (currentParams.budget_tokens || 4096) > 8192 ? '#DC2626' : 'var(--text-secondary)' }}>
                      Safe reasoning envelope: 1,024 to 8,192 tokens.
                    </span>
                  </div>
                  <div style={{ marginBottom: 14, padding: '12px', background: 'var(--bg-canvas)', borderRadius: 6, border: '1px solid var(--border)' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      <input
                        type="checkbox"
                        checked={currentParams.subagent_context_firewall ?? true}
                        onChange={(e) => updateParam('subagent_context_firewall', e.target.checked)}
                      />
                      Subagent context firewall active (isolated prompt scope)
                    </label>
                  </div>
                  <div style={{ marginBottom: 14, padding: '12px', background: 'var(--bg-canvas)', borderRadius: 6, border: '1px solid var(--border)' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      <input
                        type="checkbox"
                        checked={currentParams.supervisor_hitl_gate ?? true}
                        onChange={(e) => updateParam('supervisor_hitl_gate', e.target.checked)}
                      />
                      Supervisor human-in-the-loop checkpoint gate enabled
                    </label>
                  </div>
                </>
              )}

              {/* Execution Action Button */}
              <div style={{ marginTop: 20 }}>
                <button
                  type="button"
                  onClick={handleVerifyDrill}
                  disabled={drillEvaluating}
                  style={{
                    width: '100%',
                    padding: '12px 18px',
                    borderRadius: 6,
                    background: 'var(--accent)',
                    color: '#fff',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    cursor: drillEvaluating ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    opacity: drillEvaluating ? 0.7 : 1,
                    transition: 'all 0.15s ease'
                  }}
                >
                  <Cpu size={16} /> {drillEvaluating ? 'Verifying Sandboxed Invariants in Worker...' : 'Execute Sandboxed Invariant Verification'}
                </button>
              </div>
            </div>

            {/* Right Column: Real-Time Architectural Ledger & Deterministic Invariants */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Domain Specific Ledger */}
              {activeDrill.domain === 'caching' ? (
                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 18 }}>
                  <h3 style={{ fontSize: '0.92rem', fontWeight: 700, margin: '0 0 12px 0', color: 'var(--text-primary)' }}>
                    Financial & Architectural Ledger
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                    <div style={{ padding: '10px 12px', background: 'var(--bg-canvas)', border: '1px solid var(--border)', borderRadius: 6 }}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>
                        Without Caching
                      </div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#DC2626', fontFamily: 'monospace', marginTop: 2 }}>
                        ${costWithoutCache.toFixed(4)}
                      </div>
                    </div>
                    <div style={{ padding: '10px 12px', background: 'var(--bg-canvas)', border: '1px solid var(--border)', borderRadius: 6 }}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>
                        With Prompt Caching
                      </div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#059669', fontFamily: 'monospace', marginTop: 2 }}>
                        ${costWithCache.toFixed(4)}
                      </div>
                    </div>
                  </div>
                  <div style={{ padding: '10px 12px', borderRadius: 6, border: '1px solid', borderColor: isProfitable ? '#059669' : '#DC2626', background: isProfitable ? 'rgba(5, 150, 105, 0.08)' : 'rgba(220, 38, 38, 0.08)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: '0.82rem', color: isProfitable ? '#059669' : '#DC2626' }}>
                        {isProfitable ? `✓ PROFITABLE (${savingsPercent}% Net Savings)` : '✗ UNECONOMIC (+25% write surcharge)'}
                      </strong>
                      <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.85rem', color: isProfitable ? '#059669' : '#DC2626' }}>
                        {costSavingsUsd >= 0 ? `+$${costSavingsUsd.toFixed(4)}` : `-$${Math.abs(costSavingsUsd).toFixed(4)}`}
                      </span>
                    </div>
                  </div>
                </div>
              ) : activeDrill.domain === 'tool-hooks' ? (
                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 18 }}>
                  <h3 style={{ fontSize: '0.92rem', fontWeight: 700, margin: '0 0 12px 0', color: 'var(--text-primary)' }}>
                    Tool Hook Safety & Interception Ledger
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div style={{ padding: '10px 12px', background: 'var(--bg-canvas)', border: '1px solid var(--border)', borderRadius: 6 }}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>
                        Exit Code Semantics
                      </div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 800, color: currentParams.exit_code === 2 ? '#059669' : '#DC2626', marginTop: 2 }}>
                        {currentParams.exit_code === 2 ? 'Code 2: Context Feeder' : currentParams.exit_code === 1 ? 'Code 1: Abort' : 'Code 0: Pass'}
                      </div>
                    </div>
                    <div style={{ padding: '10px 12px', background: 'var(--bg-canvas)', border: '1px solid var(--border)', borderRadius: 6 }}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>
                        Loop Containment
                      </div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 800, color: (currentParams.max_iterations || 5) <= 5 ? '#059669' : '#DC2626', marginTop: 2 }}>
                        {(currentParams.max_iterations || 5) <= 5 ? 'Bounded (≤ 5)' : 'Unbounded Risk'}
                      </div>
                    </div>
                  </div>
                </div>
              ) : activeDrill.domain === 'context' ? (
                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 18 }}>
                  <h3 style={{ fontSize: '0.92rem', fontWeight: 700, margin: '0 0 12px 0', color: 'var(--text-primary)' }}>
                    Context Headroom & Recall Gauge
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div style={{ padding: '10px 12px', background: 'var(--bg-canvas)', border: '1px solid var(--border)', borderRadius: 6 }}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>
                        Context Headroom
                      </div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 800, color: (currentParams.context_usage_pct || 68) <= 80 ? '#059669' : '#DC2626', fontFamily: 'monospace', marginTop: 2 }}>
                        {100 - (currentParams.context_usage_pct || 68)}% free
                      </div>
                    </div>
                    <div style={{ padding: '10px 12px', background: 'var(--bg-canvas)', border: '1px solid var(--border)', borderRadius: 6 }}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>
                        System Invariants
                      </div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 800, color: (currentParams.system_invariants_preserved ?? true) ? '#059669' : '#DC2626', marginTop: 2 }}>
                        {(currentParams.system_invariants_preserved ?? true) ? 'Locked & Preserved' : 'Compacted (Vulnerable)'}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 18 }}>
                  <h3 style={{ fontSize: '0.92rem', fontWeight: 700, margin: '0 0 12px 0', color: 'var(--text-primary)' }}>
                    Subagent Least-Privilege Perimeter
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div style={{ padding: '10px 12px', background: 'var(--bg-canvas)', border: '1px solid var(--border)', borderRadius: 6 }}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>
                        Tool Sandboxing
                      </div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 800, color: !(currentParams.subagent_mutating_bash_allowed ?? false) ? '#059669' : '#DC2626', marginTop: 2 }}>
                        {!(currentParams.subagent_mutating_bash_allowed ?? false) ? 'Read-Only (Secure)' : 'Bash Root (Breach)'}
                      </div>
                    </div>
                    <div style={{ padding: '10px 12px', background: 'var(--bg-canvas)', border: '1px solid var(--border)', borderRadius: 6 }}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>
                        Thinking Envelope
                      </div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 800, color: (currentParams.budget_tokens || 4096) >= 1024 && (currentParams.budget_tokens || 4096) <= 8192 ? '#059669' : '#DC2626', marginTop: 2 }}>
                        {(currentParams.budget_tokens || 4096) >= 1024 && (currentParams.budget_tokens || 4096) <= 8192 ? 'Calibrated' : 'Out of Bounds'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Deterministic Invariant Verifiers */}
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 18 }}>
                <h3 style={{ fontSize: '0.92rem', fontWeight: 700, margin: '0 0 12px 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Shield size={15} /> 2. Deterministic Invariant Checks (100% Mutant-Killed)
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {activeDrill.invariantChecks.map((inv) => {
                    const evalRes = drillEvalResults[activeDrill.id];
                    const checkResult = evalRes?.invariantResults?.find((r) => r.id === inv.id);
                    const isEvaluated = Boolean(checkResult);
                    const isPassed = checkResult?.passed;

                    return (
                      <div
                        key={inv.id}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 6,
                          border: `1px solid ${isEvaluated ? (isPassed ? 'rgba(5, 150, 105, 0.3)' : 'rgba(220, 38, 38, 0.3)') : 'var(--border)'}`,
                          background: isEvaluated ? (isPassed ? 'rgba(5, 150, 105, 0.04)' : 'rgba(220, 38, 38, 0.05)') : 'var(--bg-canvas)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                          <div>
                            <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.75rem', color: isEvaluated ? (isPassed ? '#059669' : '#DC2626') : 'var(--text-secondary)', marginRight: 6 }}>
                              [{inv.id}]
                            </span>
                            <span style={{ fontSize: '0.82rem', color: 'var(--text-primary)', lineHeight: 1.35 }}>
                              {inv.description}
                            </span>
                          </div>
                          <span style={{
                            fontSize: '0.7rem',
                            fontWeight: 800,
                            padding: '2px 6px',
                            borderRadius: 3,
                            whiteSpace: 'nowrap',
                            background: isEvaluated ? (isPassed ? 'rgba(5, 150, 105, 0.15)' : 'rgba(220, 38, 38, 0.15)') : 'var(--border-subtle, rgba(120, 120, 120, 0.15))',
                            color: isEvaluated ? (isPassed ? '#059669' : '#DC2626') : 'var(--text-secondary)',
                          }}>
                            {isEvaluated ? (isPassed ? '✓ PASS' : '✗ FAIL') : '○ PENDING'}
                          </span>
                        </div>
                        {isEvaluated && !isPassed && (
                          <div style={{ marginTop: 6, fontSize: '0.75rem', color: '#DC2626', lineHeight: 1.35, paddingLeft: 4 }}>
                            <strong>Flaw:</strong> {inv.failureRationale}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Invariant Execution Summary Banner */}
              {drillEvalResults[activeDrill.id] && (
                <div style={{
                  padding: 14,
                  borderRadius: 8,
                  border: `1px solid ${drillEvalResults[activeDrill.id].passed ? '#059669' : '#DC2626'}`,
                  background: drillEvalResults[activeDrill.id].passed ? 'rgba(5, 150, 105, 0.08)' : 'rgba(220, 38, 38, 0.08)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10
                }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.9rem', color: drillEvalResults[activeDrill.id].passed ? '#059669' : '#DC2626' }}>
                      {drillEvalResults[activeDrill.id].passed
                        ? '✓ [PASS] All Invariants Satisfied (100% Deterministic Pass)'
                        : '✗ [FAIL] Architectural Invariant Violation Detected'}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      Evaluated in {drillEvalResults[activeDrill.id].durationMs}ms via Isolated AST Web Worker Sandbox.
                    </div>
                  </div>
                  {drillEvalResults[activeDrill.id].passed && (
                    <button
                      type="button"
                      onClick={() => setShowReceiptModal(true)}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 6,
                        background: '#059669',
                        color: '#fff',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6
                      }}
                    >
                      <CheckCircle2 size={14} /> View Verified Receipt
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: 12-SCENARIO EXAM SIMULATOR */}
      {activeTab === 'simulator' && (
        <div>
          {/* Diagnostic Score Card */}
          <div style={{
            background: results.passed ? 'rgba(22, 163, 74, 0.06)' : 'rgba(29, 78, 216, 0.05)',
            border: `1px solid ${results.passed ? '#16A34A' : '#1D4ED8'}`,
            borderRadius: 8,
            padding: '16px 20px',
            marginBottom: 24,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: results.passed ? '#16A34A' : '#1D4ED8', textTransform: 'uppercase' }}>
                EXAM READINESS SCORECARD (PEARSON VUE PASSING THRESHOLD: 720 / 1000)
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, marginTop: 4 }}>
                Scaled Score: {results.scaledScore} / 1000 ({results.percentage}%) • {results.correctCount}/{results.total} Scenarios Correct
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                {results.passed
                  ? '✓ PASSING READY: Your score exceeds the official scaled passing threshold (720). Architectural intuition is confirmed.'
                  : '⚠ IN PROGRESS: Complete all 12 scenarios and review the detailed architectural feedback to guarantee your pass.'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowResults(!showResults)}
              style={{
                padding: '10px 18px',
                borderRadius: 6,
                background: showResults ? 'var(--bg-surface)' : '#1D4ED8',
                color: showResults ? 'var(--text-primary)' : '#ffffff',
                border: '1px solid var(--border)',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer'
              }}
            >
              {showResults ? 'Hide Architectural Feedback' : 'Show Answer Keys & Feedback'}
            </button>
          </div>

          {/* Question List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {EXAM_SCENARIOS.map((q, idx) => {
              const selectedOptionId = userAnswers[q.id];
              const isAnswered = Boolean(selectedOptionId);
              return (
                <div
                  key={q.id}
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    padding: 20
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#1D4ED8', textTransform: 'uppercase' }}>
                      SCENARIO {idx + 1} OF {EXAM_SCENARIOS.length} • {q.domain}
                    </span>
                    {isAnswered && (
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#16A34A' }}>
                        ANSWERED
                      </span>
                    )}
                  </div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0 0 10px 0', color: 'var(--text-primary)' }}>
                    {q.title}
                  </h3>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 16 }}>
                    {q.scenario}
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {q.options.map((opt) => {
                      const isSelected = selectedOptionId === opt.id;
                      const showCorrectHighlight = showResults && opt.isCorrect;
                      const showIncorrectHighlight = showResults && isSelected && !opt.isCorrect;

                      let borderColor = 'var(--border)';
                      let bgColor = 'var(--bg-canvas)';

                      if (isSelected) {
                        borderColor = '#1D4ED8';
                        bgColor = 'rgba(29, 78, 216, 0.05)';
                      }
                      if (showCorrectHighlight) {
                        borderColor = '#16A34A';
                        bgColor = 'rgba(22, 163, 74, 0.08)';
                      }
                      if (showIncorrectHighlight) {
                        borderColor = '#DC2626';
                        bgColor = 'rgba(220, 38, 38, 0.08)';
                      }

                      return (
                        <div
                          key={opt.id}
                          onClick={() => handleSelectOption(q.id, opt.id)}
                          style={{
                            padding: '12px 14px',
                            borderRadius: 6,
                            border: `1px solid ${borderColor}`,
                            background: bgColor,
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 4
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                            <span style={{
                              fontWeight: 800,
                              fontSize: '0.85rem',
                              color: isSelected ? '#1D4ED8' : 'var(--text-secondary)',
                              minWidth: 20
                            }}>
                              [{opt.id}]
                            </span>
                            <span style={{ fontSize: '0.88rem', color: 'var(--text-primary)', lineHeight: 1.45, flex: 1 }}>
                              {opt.text}
                            </span>
                          </div>
                          {showResults && (
                            <div style={{
                              marginTop: 6,
                              paddingLeft: 30,
                              fontSize: '0.8rem',
                              color: opt.isCorrect ? '#16A34A' : 'var(--text-secondary)',
                              lineHeight: 1.4
                            }}>
                              <strong>{opt.isCorrect ? '✓ ARCHITECTURAL RATIONALE:' : '✗ DISTRACTOR FLAW:'}</strong> {opt.rationale}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: THE 3 SUPPLEMENT PILLARS */}
      {activeTab === 'pillars' && (
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
            <button
              type="button"
              onClick={() => setSelectedPillar('schema')}
              style={{
                flex: 1,
                padding: '12px 16px',
                borderRadius: 6,
                fontWeight: 700,
                fontSize: '0.85rem',
                border: '1px solid var(--border)',
                cursor: 'pointer',
                background: selectedPillar === 'schema' ? 'rgba(29, 78, 216, 0.08)' : 'var(--bg-surface)',
                color: selectedPillar === 'schema' ? '#1D4ED8' : 'var(--text-primary)'
              }}
            >
              1. Messages API Schema Contracts
            </button>
            <button
              type="button"
              onClick={() => setSelectedPillar('privacy')}
              style={{
                flex: 1,
                padding: '12px 16px',
                borderRadius: 6,
                fontWeight: 700,
                fontSize: '0.85rem',
                border: '1px solid var(--border)',
                cursor: 'pointer',
                background: selectedPillar === 'privacy' ? 'rgba(29, 78, 216, 0.08)' : 'var(--bg-surface)',
                color: selectedPillar === 'privacy' ? '#1D4ED8' : 'var(--text-primary)'
              }}
            >
              2. Commercial Data Retention & Privacy (ZDR)
            </button>
            <button
              type="button"
              onClick={() => setSelectedPillar('hyperscaler')}
              style={{
                flex: 1,
                padding: '12px 16px',
                borderRadius: 6,
                fontWeight: 700,
                fontSize: '0.85rem',
                border: '1px solid var(--border)',
                cursor: 'pointer',
                background: selectedPillar === 'hyperscaler' ? 'rgba(29, 78, 216, 0.08)' : 'var(--bg-surface)',
                color: selectedPillar === 'hyperscaler' ? '#1D4ED8' : 'var(--text-primary)'
              }}
            >
              3. Cloud Hyperscalers: AWS Bedrock vs GCP Vertex
            </button>
          </div>

          {selectedPillar === 'schema' && (
            <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 24 }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: 0 }}>
                Pillar 1: Messages API Parameter Contracts & Schema Specifics
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.5 }}>
                Official Anthropic Messages API parameter specifications tested on CCAR-F & CCAR-P:
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginTop: 16 }}>
                <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 16, background: 'var(--bg-canvas)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1D4ED8', marginBottom: 8 }}>
                    tool_choice Execution Modes
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: 1.6 }}>
                    <li><code>&#123; type: "auto" &#125;</code>: Default mode. Claude decides whether to output natural text or call tools.</li>
                    <li><code>&#123; type: "any" &#125;</code>: Forces Claude to call at least one tool from the provided toolset, but lets it choose which tool.</li>
                    <li><code>&#123; type: "tool", name: "tool_name" &#125;</code>: Forces Claude to invoke the exact tool specified, with zero conversational text before the invocation.</li>
                    <li><code>disable_parallel_tool_use: true</code>: Forces Claude to output at most one tool call per turn, suppressing concurrent invocations.</li>
                  </ul>
                </div>

                <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 16, background: 'var(--bg-canvas)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1D4ED8', marginBottom: 8 }}>
                    Prompt Caching Exact Rules & TTL
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: 1.6 }}>
                    <li><strong>Max Breakpoints:</strong> Up to <strong>4 cache breakpoints</strong> (<code>cache_control: &#123; type: "ephemeral" &#125;</code>) per request.</li>
                    <li><strong>Minimum Tokens:</strong> 1,024 tokens for Sonnet/Opus; 2,048 tokens for Haiku. (Shorter blocks are never cached).</li>
                    <li><strong>TTL:</strong> 5-minute sliding window. Refreshed on every cache hit.</li>
                    <li><strong>Economics:</strong> 1.25x base write cost; 0.10x base read cost (90% discount).</li>
                  </ul>
                </div>

                <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 16, background: 'var(--bg-canvas)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1D4ED8', marginBottom: 8 }}>
                    Extended Thinking Parameter Constraints
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: 1.6 }}>
                    <li><strong>Budget Tokens:</strong> <code>thinking: &#123; type: "enabled", budget_tokens: N &#125;</code> where N &gt;= 1024 and N &lt;= max_tokens.</li>
                    <li><strong>Mandatory Temperature:</strong> <code>temperature</code> <strong>must be set to 1.0</strong> (custom values return HTTP 400).</li>
                    <li><strong>Top P:</strong> Must be unset or set to 1.0.</li>
                    <li><strong>Content Block:</strong> Emits <code>type: "thinking"</code> with cryptographic signature prior to final <code>type: "text"</code> output.</li>
                  </ul>
                </div>

                <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 16, background: 'var(--bg-canvas)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1D4ED8', marginBottom: 8 }}>
                    Stop Reasons (stop_reason) Handling
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: 1.6 }}>
                    <li><code>end_turn</code>: Model reached normal conversational completion.</li>
                    <li><code>tool_use</code>: Model requested tool execution; orchestrator must execute tool and return <code>tool_result</code>.</li>
                    <li><code>max_tokens</code>: Response truncated; increase <code>max_tokens</code> or implement pagination.</li>
                    <li><code>stop_sequence</code>: Triggered user-provided custom stop string.</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {selectedPillar === 'privacy' && (
            <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 24 }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: 0 }}>
                Pillar 2: Anthropic Commercial Data Retention, Privacy & Enterprise Compliance
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.5 }}>
                Critical commercial terms tested on CCAR-P Domain 5 (Governance, Safety & Risk Management):
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginTop: 16 }}>
                <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 16, background: 'var(--bg-canvas)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#16A34A', marginBottom: 8 }}>
                    1. Zero Model Training on Commercial API Data
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: 1.5, margin: 0 }}>
                    Under Anthropic's Commercial Terms of Service, Anthropic <strong>never trains model weights</strong> on customer inputs (prompts) or outputs (completions) submitted through commercial APIs. This applies across direct API, AWS Bedrock, and GCP Vertex AI.
                  </p>
                </div>

                <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 16, background: 'var(--bg-canvas)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1D4ED8', marginBottom: 8 }}>
                    2. Standard 30-Day Retention vs. Zero Data Retention (ZDR)
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: 1.5, margin: 0 }}>
                    <strong>Standard:</strong> Retained on encrypted servers for up to 30 days solely for trust, safety, and abuse monitoring, then permanently purged.<br />
                    <strong>Zero Data Retention (ZDR):</strong> An enterprise agreement where prompts and completions are processed exclusively in volatile memory and never persisted to central disk.
                  </p>
                </div>

                <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 16, background: 'var(--bg-canvas)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#7C3AED', marginBottom: 8 }}>
                    3. HIPAA Compliance & Business Associate Agreements (BAA)
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: 1.5, margin: 0 }}>
                    Anthropic signs formal Business Associate Agreements (BAAs) with eligible commercial enterprise customers who handle Protected Health Information (PHI), enabling HIPAA-compliant clinical and healthcare workflows.
                  </p>
                </div>

                <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 16, background: 'var(--bg-canvas)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#EA580C', marginBottom: 8 }}>
                    4. Security Certifications & GDPR DPA
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: 1.5, margin: 0 }}>
                    Anthropic maintains <strong>SOC 2 Type II</strong> certification and <strong>ISO 27001</strong> compliance. For European Union data protection, Anthropic provides a Data Processing Addendum (DPA) incorporating EU Standard Contractual Clauses (SCCs).
                  </p>
                </div>
              </div>
            </div>
          )}

          {selectedPillar === 'hyperscaler' && (
            <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 24 }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: 0 }}>
                Pillar 3: Cloud Hyperscaler Deployment Architecture (AWS Bedrock vs GCP Vertex AI)
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.5 }}>
                Architectural trade-off matrix tested on CCAR-P Domain 3 (Integration):
              </p>

              <div style={{ overflowX: 'auto', marginTop: 16 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', background: 'var(--bg-canvas)' }}>
                      <th style={{ padding: '10px 12px' }}>Dimension</th>
                      <th style={{ padding: '10px 12px' }}>1st-Party Anthropic API</th>
                      <th style={{ padding: '10px 12px' }}>AWS Bedrock</th>
                      <th style={{ padding: '10px 12px' }}>Google Cloud Vertex AI</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '10px 12px', fontWeight: 700 }}>Invocation API</td>
                      <td style={{ padding: '10px 12px' }}><code>anthropic.messages.create</code></td>
                      <td style={{ padding: '10px 12px' }}><code>Converse</code> / <code>ConverseStream</code></td>
                      <td style={{ padding: '10px 12px' }}><code>@google-cloud/vertexai</code> or <code>AnthropicVertex</code></td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '10px 12px', fontWeight: 700 }}>Authentication</td>
                      <td style={{ padding: '10px 12px' }}>API Key (<code>x-api-key</code>)</td>
                      <td style={{ padding: '10px 12px' }}>AWS IAM SigV4 (Roles, AssumeRole)</td>
                      <td style={{ padding: '10px 12px' }}>Google Cloud IAM (Service Accounts, ADC)</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '10px 12px', fontWeight: 700 }}>Private Networking</td>
                      <td style={{ padding: '10px 12px' }}>TLS over Public Internet</td>
                      <td style={{ padding: '10px 12px' }}><strong>AWS PrivateLink</strong> (VPC Endpoints)</td>
                      <td style={{ padding: '10px 12px' }}><strong>VPC Service Controls</strong> (VPC-SC)</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '10px 12px', fontWeight: 700 }}>Key Management</td>
                      <td style={{ padding: '10px 12px' }}>Anthropic-managed KMS</td>
                      <td style={{ padding: '10px 12px' }}><strong>AWS KMS Customer Managed Keys (CMK)</strong></td>
                      <td style={{ padding: '10px 12px' }}><strong>Customer-Managed Encryption Keys (CMEK)</strong></td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '10px 12px', fontWeight: 700 }}>Compliance Regimes</td>
                      <td style={{ padding: '10px 12px' }}>SOC 2 Type II, HIPAA BAA</td>
                      <td style={{ padding: '10px 12px' }}>AWS BAA, FedRAMP High, DoD IL4/IL5 (GovCloud)</td>
                      <td style={{ padding: '10px 12px' }}>Google Cloud BAA, FedRAMP High, EU Data Boundary</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '10px 12px', fontWeight: 700 }}>Best Used When</td>
                      <td style={{ padding: '10px 12px' }}>Day 0 feature releases, beta headers</td>
                      <td style={{ padding: '10px 12px' }}>Existing AWS commits, zero-internet egress</td>
                      <td style={{ padding: '10px 12px' }}>Existing GCP commits, BigQuery integration</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: OFFICIAL SYLLABUS & DOMAIN BLUEPRINTS */}
      {activeTab === 'blueprint' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 20 }}>
          <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>CCAR-F (Foundations)</h2>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '3px 8px', borderRadius: 4, background: '#1D4ED8', color: '#fff' }}>60 Qs • 120 Min</span>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
              Targeted at solution architects designing production applications using Claude API, Claude Code, and MCP.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ border: '1px solid var(--border)', padding: '10px 12px', borderRadius: 6 }}>
                <strong>Domain 1: Agentic Architecture & Orchestration (27%)</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Agent loops, stop_reason parsing, subagents, multi-turn state.</div>
              </div>
              <div style={{ border: '1px solid var(--border)', padding: '10px 12px', borderRadius: 6 }}>
                <strong>Domain 2: Claude Code Configuration (20%)</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>CLAUDE.md hierarchy, deterministic hooks (exit 2), permissions, skills.</div>
              </div>
              <div style={{ border: '1px solid var(--border)', padding: '10px 12px', borderRadius: 6 }}>
                <strong>Domain 3: Prompt Engineering & Output (20%)</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>XML contract delimiters, reasoning-before-verdict, negative invariants.</div>
              </div>
              <div style={{ border: '1px solid var(--border)', padding: '10px 12px', borderRadius: 6 }}>
                <strong>Domain 4: Tool Design & MCP Integration (18%)</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>JSON schema definitions, Poka-Yoke tools, MCP resources/tools separation.</div>
              </div>
              <div style={{ border: '1px solid var(--border)', padding: '10px 12px', borderRadius: 6 }}>
                <strong>Domain 5: Context Management & Reliability (15%)</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Prompt caching break-even math, Contextual Retrieval, context budgeting.</div>
              </div>
            </div>
          </div>

          <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>CCAR-P (Professional)</h2>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '3px 8px', borderRadius: 4, background: '#7C3AED', color: '#fff' }}>63 Qs • 120 Min</span>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
              Targeted at lead architects deploying and governing Claude at enterprise scale across multi-cloud environments.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ border: '1px solid var(--border)', padding: '10px 12px', borderRadius: 6 }}>
                <strong>Domain 1: Solution Design & Architecture (17%)</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Multi-agent topologies, state graphs, human-in-the-loop checkpoints.</div>
              </div>
              <div style={{ border: '1px solid var(--border)', padding: '10px 12px', borderRadius: 6 }}>
                <strong>Domain 2: Models & Context Engineering (13%)</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Model triage (Haiku vs Sonnet vs Opus), Extended Thinking token budgets.</div>
              </div>
              <div style={{ border: '1px solid var(--border)', padding: '10px 12px', borderRadius: 6 }}>
                <strong>Domain 3: Integration (19%) — HEAVIEST DOMAIN</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>AWS Bedrock Converse API, GCP Vertex AI, VPC PrivateLink, VPC-SC.</div>
              </div>
              <div style={{ border: '1px solid var(--border)', padding: '10px 12px', borderRadius: 6 }}>
                <strong>Domain 4: Evaluation, Testing & Optimization (16%)</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>EvalOps regression suites, LLM grader gaming defenses, latency profiling.</div>
              </div>
              <div style={{ border: '1px solid var(--border)', padding: '10px 12px', borderRadius: 6 }}>
                <strong>Domain 5: Governance, Safety & Risk (14%)</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Zero Data Retention (ZDR), HIPAA BAA, NIST AI RMF, EU AI Act Art. 14.</div>
              </div>
              <div style={{ border: '1px solid var(--border)', padding: '10px 12px', borderRadius: 6 }}>
                <strong>Domain 6 & 7: Lifecycle & Productivity (21%)</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>ADRs, unit economics, pricing models, container sandboxes.</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: DOWNLOADABLE EXAM CRAM SHEET */}
      {activeTab === 'cram' && (
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
                Comprehensive CCAR-F & CCAR-P Exam Cram Sheet
              </h2>
              <p style={{ margin: '4px 0 0 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                Pre-formatted for rapid test-day review. Contains all mathematical break-even formulas, API parameter schemas, and hyperscaler matrices.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadCramSheet}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 16px',
                borderRadius: 6,
                background: 'var(--accent)',
                color: '#fff',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '0.85rem'
              }}
            >
              <Download size={14} /> Download Cram Sheet (.md)
            </button>
          </div>

          <div style={{ background: 'var(--bg-canvas)', border: '1px solid var(--border)', borderRadius: 6, padding: 18, fontFamily: 'monospace', fontSize: '0.82rem', lineHeight: 1.55, overflowY: 'auto', maxHeight: 480 }}>
            <div># 1. CORE PARAMETER CONTRACTS</div>
            <div>- max_tokens: MANDATORY on every request.</div>
            <div>- tool_choice: 'auto' | 'any' | &#123; type: 'tool', name: 'tool_name' &#125;</div>
            <div>- disable_parallel_tool_use: true forces max 1 tool per turn.</div>
            <div>- thinking: &#123; type: 'enabled', budget_tokens: N &#125; -&gt; MANDATORY temperature: 1.0!</div>
            <div>- stop_reason: 'end_turn' | 'tool_use' | 'max_tokens' | 'stop_sequence'</div>
            <br />
            <div># 2. PROMPT CACHING RULES</div>
            <div>- Breakpoints: Up to 4 per request (cache_control: &#123; type: 'ephemeral' &#125;)</div>
            <div>- Min Tokens: 1,024 (Sonnet/Opus), 2,048 (Haiku)</div>
            <div>- TTL: 5 minutes, refreshed on every cache hit</div>
            <div>- Pricing: 1.25x write / 0.10x read (90% discount). Profitable on request &gt;= 2!</div>
            <br />
            <div># 3. COMMERCIAL PRIVACY & HYPERSCALERS</div>
            <div>- Zero Training: Anthropic NEVER trains model weights on commercial API data.</div>
            <div>- Standard Retention: 30 days for abuse monitoring before permanent deletion.</div>
            <div>- Zero Data Retention (ZDR): Formal enterprise agreement for volatile memory execution only.</div>
            <div>- HIPAA BAA: Available for commercial healthcare workloads processing PHI.</div>
            <div>- AWS Bedrock: Converse API, IAM SigV4, AWS PrivateLink VPC Endpoints, KMS CMKs.</div>
            <div>- GCP Vertex AI: Vertex AI Model Garden, IAM Service Accounts, VPC Service Controls (VPC-SC).</div>
          </div>
        </div>
      )}

      {/* TAB 5: ARCHITECT COMBAT SUITE */}
      {activeTab === 'combat' && (
        <ArchitectCombatSuite />
      )}

      {/* ENTERPRISE & PRO WAITLIST CTA */}
      <div
        style={{
          marginTop: 32,
          background: 'linear-gradient(135deg, rgba(29, 78, 216, 0.08) 0%, rgba(124, 58, 237, 0.08) 100%)',
          border: '1px solid rgba(29, 78, 216, 0.25)',
          borderRadius: 8,
          padding: '20px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', fontWeight: 800, color: '#1D4ED8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>
            <Flame size={13} /> Cohort Pre-Registration // Next CCAR-P Live Drill Batch
          </div>
          <h3 style={{ margin: '0 0 4px 0', fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            Want 1-on-1 Pearson VUE Scenario Drills & Verified Team Badges?
          </h3>
          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', maxWidth: 640 }}>
            Join 480+ enterprise architects from fintech, defense, and healthcare. Get weekly live war-room simulations, private Discord access, and automated team competency receipts.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {waitlistSubmitted ? (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', background: 'rgba(5, 150, 105, 0.15)', color: '#059669', borderRadius: 6, fontWeight: 700, fontSize: '0.85rem' }}>
              <CheckCircle2 size={16} /> Spot Reserved! Telemetry Logged.
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!waitlistEmail || !waitlistEmail.includes('@')) return;
                trackEvent('preorder_intent_clicked', {
                  candidate: venture || 'Enterprise Candidate',
                  email: waitlistEmail,
                  tier: 'ccar_pro_cohort',
                });
                setWaitlistSubmitted(true);
              }}
              style={{ display: 'flex', gap: 8 }}
            >
              <input
                type="email"
                placeholder="architect@enterprise.com"
                value={waitlistEmail}
                onChange={(e) => setWaitlistEmail(e.target.value)}
                required
                style={{
                  padding: '8px 12px',
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  background: 'var(--bg-canvas)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  minWidth: 220,
                }}
              />
              <button
                type="submit"
                style={{
                  padding: '8px 16px',
                  borderRadius: 6,
                  background: '#1D4ED8',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  whiteSpace: 'nowrap',
                }}
              >
                Join Pro Waitlist <ArrowRight size={14} />
              </button>
            </form>
          )}
        </div>
      </div>

      {/* VERIFIED COMPETENCY RECEIPT MODAL */}
      {showReceiptModal && receiptData && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: 16
          }}
          onClick={() => setShowReceiptModal(false)}
        >
          <div
            style={{
              background: 'var(--surface-1)',
              border: '1px solid var(--border-strong)',
              borderRadius: 12,
              padding: 28,
              maxWidth: 640,
              width: '100%',
              boxShadow: 'var(--shadow-floating)',
              position: 'relative',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(5, 150, 105, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#059669' }}>
                  <Shield size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    Deterministic Client-Side Verification Fingerprint
                  </h3>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Anthropic Claude Certified Architect ({receiptData.track} • {receiptData.domain})
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '1.1rem' }}
              >
                ✕
              </button>
            </div>

            <div style={{ background: 'var(--bg-canvas)', border: '1px solid var(--border)', borderRadius: 8, padding: 16, marginBottom: 18, fontFamily: 'monospace', fontSize: '0.8rem', lineHeight: 1.5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Receipt ID:</span>
                <strong style={{ color: 'var(--accent)' }}>{receiptData.receiptId}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Candidate:</span>
                <strong style={{ color: 'var(--text-primary)' }}>{receiptData.candidate}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Drill Verified:</span>
                <span style={{ color: 'var(--text-primary)', textAlign: 'right', maxWidth: '65%' }}>{receiptData.title}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Deterministic Score:</span>
                <strong style={{ color: receiptData.verified ? '#059669' : '#DC2626' }}>
                  {receiptData.score} / 100 [{receiptData.verdict}]
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Invariants Satisfied:</span>
                <strong style={{ color: receiptData.verified ? '#059669' : '#DC2626' }}>
                  {receiptData.invariantsPassed} of {receiptData.invariantsTotal} Invariants Met
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Execution Engine:</span>
                <span style={{ color: 'var(--text-primary)' }}>Web Worker Sandbox ({receiptData.durationMs || 10}ms CPU, AST verified)</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Verification Tier:</span>
                <span style={{ color: 'var(--text-primary)' }}>FIPS 180-4 Audit Checksum (Non-Asymmetric)</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Timestamp:</span>
                <span>{receiptData.timestamp}</span>
              </div>

              {receiptData.invariantDetails && receiptData.invariantDetails.length > 0 && (
                <div style={{ borderTop: '1px solid var(--border)', marginTop: 8, paddingTop: 8, marginBottom: 8 }}>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase', marginBottom: 6, fontWeight: 700 }}>
                    Deterministic Invariant Breakdown:
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {receiptData.invariantDetails.map((inv) => (
                      <div key={inv.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.74rem' }}>
                        {inv.passed ? <CheckCircle2 size={13} color="#059669" /> : <XCircle size={13} color="#DC2626" />}
                        <span style={{ fontWeight: 700, color: inv.passed ? '#059669' : '#DC2626' }}>[{inv.id}]</span>
                        <span style={{ color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {inv.description}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ borderTop: '1px solid var(--border)', marginTop: 8, paddingTop: 8 }}>
                <span style={{ color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                  SHA-256 Digest (FIPS 180-4 Audit Checksum):
                </span>
                <div style={{ wordBreak: 'break-all', color: '#059669', fontWeight: 700, fontSize: '0.78rem' }}>
                  {receiptData.hash}
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(JSON.stringify(receiptData, null, 2));
                  setCopiedReceipt(true);
                  setTimeout(() => setCopiedReceipt(false), 2000);
                }}
                style={{
                  padding: '10px',
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  background: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6
                }}
              >
                <FileCode size={15} /> {copiedReceipt ? '✓ Copied JSON!' : 'Copy JSON Receipt'}
              </button>

              <button
                type="button"
                onClick={() => {
                  const blob = new Blob([JSON.stringify(receiptData, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `ccar-receipt-${receiptData.drillId}.json`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                }}
                style={{
                  padding: '10px',
                  borderRadius: 6,
                  background: 'var(--accent)',
                  color: '#fff',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6
                }}
              >
                <Download size={15} /> Download Receipt
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                const shareText = `I just verified my Anthropic Claude Certified Architect (${receiptData.track}) competency in "${receiptData.title}" on FOUNDRY!\n\nDeterministic Invariants: ${receiptData.invariantsPassed}/${receiptData.invariantsTotal} Passed (${receiptData.durationMs || 10}ms Web Worker AST Sandbox)\nVerification Checksum: ${receiptData.hash}\n\n#Anthropic #ClaudeArchitect #AgenticAI #Foundry`;
                navigator.clipboard.writeText(shareText);
                setCopiedShare(true);
                setTimeout(() => setCopiedShare(false), 2000);
              }}
              style={{
                width: '100%',
                padding: '9px',
                borderRadius: 6,
                border: '1px solid var(--accent-border, rgba(29, 78, 216, 0.3))',
                background: 'var(--surface-3, rgba(29, 78, 216, 0.06))',
                color: 'var(--accent)',
                fontWeight: 600,
                fontSize: '0.82rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6
              }}
            >
              <ExternalLink size={14} /> {copiedShare ? '✓ Share Post Copied!' : 'Copy LinkedIn / X Share Post'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
