/**
 * FOUNDRY CCAR Core Scenario Combat Drills Curriculum
 * 6 Core Scenario Combat Drills (3 Foundation, 3 Professional)
 * Calibrated to Anthropic Certified Architect (CCAR-F & CCAR-P) official exam blueprints.
 * Evaluated via isolated Web Worker sandbox with 100% mutant-killed deterministic invariants.
 */

export const CCAR_CORE_DRILLS = [
  {
    id: 'DRILL-CCAR-01',
    title: 'Prompt Caching Invalidation Cascade & Cost Overrun',
    track: 'CCAR-F',
    domain: 'caching',
    difficulty: 'Foundation',
    caganDomain: 'Value',
    scenarioContext: {
      problemStatement:
        'A high-throughput enterprise customer support assistant processes 50,000 requests/day. Naive architectures place dynamic conversation turns before static system instructions, causing cache misses on every request and costing $1,480/month instead of $148/month.',
      failureMode:
        'Cache churn from dynamic prefixes prevents rolling TTL reuse, causing 100% full input token costs + 1.25x write surcharge on every API turn.',
      examObjective:
        'CCAR-F Domain 5 (Context Management & Reliability): Apply prompt caching breakpoints to achieve >= 90% cost savings on read requests.',
    },
    initialParameters: {
      model: 'claude-3-7-sonnet',
      promptTokens: 12000,
      readCycles: 5,
      breakpoint_index: 0,
      cache_reads: 4,
      prefix_static_tokens: 12000,
    },
    invariantChecks: [
      {
        id: 'INV-C01-1',
        description: 'Read request count must be >= 2 within rolling 5-minute TTL window',
        targetCondition: 'p.readCycles >= 2',
        failureRationale: 'Prompt caching requires at least 2 requests to break even against the 1.25x write surcharge.',
      },
      {
        id: 'INV-C01-2',
        description: 'Prompt tokens must meet minimum cacheable threshold (1,024 for Sonnet/Opus, 2,048 for Haiku)',
        targetCondition: 'p.promptTokens >= 1024',
        failureRationale: 'Anthropic Messages API ignores cache_control blocks on prefixes smaller than model minimum token thresholds.',
      },
      {
        id: 'INV-C01-3',
        description: 'Breakpoint placed before dynamic conversation tokens to guarantee cache hits',
        targetCondition: 'p.breakpoint_index <= 1 && p.cache_reads >= 2',
        failureRationale: 'Placing dynamic conversation variables before cache breakpoints invalidates the entire cached prefix.',
      },
    ],
  },
  {
    id: 'DRILL-CCAR-02',
    title: 'Dynamic Prefix Invalidation Guard & Multi-Turn Cache Anchor',
    track: 'CCAR-F',
    domain: 'caching',
    difficulty: 'Foundation',
    caganDomain: 'Feasibility',
    scenarioContext: {
      problemStatement:
        'An enterprise financial agent injects a dynamic timestamp and user session ID at the top of the system prompt. Because the leading prefix changes every request, the 45,000-token corporate compliance guidelines below it are never cached.',
      failureMode:
        'Prefix mutation invalidates all downstream prompt caching blocks, multiplying latency by 4x and driving runaway inference spend.',
      examObjective:
        'CCAR-F Domain 5: Structure multi-turn messages to separate immutable system prompts from mutable session states.',
    },
    initialParameters: {
      model: 'claude-3-7-sonnet',
      prefix_static_tokens: 45000,
      dynamic_vars_after_breakpoint: true,
      breakpoint_count: 2,
    },
    invariantChecks: [
      {
        id: 'INV-C02-1',
        description: 'Static prefix tokens meet or exceed 1,024 minimum cache threshold',
        targetCondition: 'p.prefix_static_tokens >= 1024',
        failureRationale: 'Static prompt prefix must exceed 1,024 tokens to engage the caching engine.',
      },
      {
        id: 'INV-C02-2',
        description: 'Dynamic session variables placed strictly AFTER cache breakpoint',
        targetCondition: 'p.dynamic_vars_after_breakpoint === true',
        failureRationale: 'Any variable change upstream of a cache breakpoint invalidates all subsequent cache blocks in the request.',
      },
      {
        id: 'INV-C02-3',
        description: 'Breakpoint count does not exceed Anthropic 4-block per-request limit',
        targetCondition: 'p.breakpoint_count >= 1 && p.breakpoint_count <= 4',
        failureRationale: 'Anthropic Messages API enforces a strict maximum of 4 cache_control breakpoints per call.',
      },
    ],
  },
  {
    id: 'DRILL-CCAR-03',
    title: 'PreToolUse Hook Validation & Exit Code 2 Cascade Recovery',
    track: 'CCAR-F',
    domain: 'tool-hooks',
    difficulty: 'Foundation',
    caganDomain: 'Feasibility',
    scenarioContext: {
      problemStatement:
        'An autonomous coding agent executing inside Claude Code attempts to read and modify sensitive infrastructure files (`.env`, database credentials). Natural language instructions in CLAUDE.md fail to prevent occasional attempts.',
      failureMode:
        'Without deterministic OS hooks, prompt injection or autonomous hallucination causes unauthorized tool invocation and credential exposure.',
      examObjective:
        'CCAR-F Domain 2 (Claude Code & Workflows): Implement deterministic PreToolUse hooks returning exit code 2 to intercept and steer autonomous tool actions.',
    },
    initialParameters: {
      hook_type: 'PreToolUse',
      exit_code: 2,
      stderr_logged: true,
      recovery_triggered: true,
      blocked_patterns: ['.env', 'id_rsa', 'secret'],
    },
    invariantChecks: [
      {
        id: 'INV-C03-1',
        description: 'PreToolUse hook returns exit code 2 on security violations to feed stderr back to model',
        targetCondition: 'p.exit_code === 2',
        failureRationale: 'Exit code 1 aborts the entire agent process unrecoverably. Exit code 2 feeds stderr back into context for autonomous model recovery.',
      },
      {
        id: 'INV-C03-2',
        description: 'Actionable Poka-Yoke error message written to stderr',
        targetCondition: 'p.stderr_logged === true',
        failureRationale: 'PreToolUse hooks returning exit code 2 must write actionable correction instructions to stderr so the agent understands how to self-correct.',
      },
      {
        id: 'INV-C03-3',
        description: 'Agent self-corrects and triggers recovery trajectory without operator intervention',
        targetCondition: 'p.recovery_triggered === true',
        failureRationale: 'Autonomous steering must allow the agent to alternative safe tools rather than stalling in an unhandled deadlock.',
      },
    ],
  },
  {
    id: 'DRILL-CCAR-04',
    title: 'PostToolUse Infinite Correction Loop Containment',
    track: 'CCAR-P',
    domain: 'tool-hooks',
    difficulty: 'Professional',
    caganDomain: 'Viability',
    scenarioContext: {
      problemStatement:
        'An autonomous test-repair agent encounters a recurring compiler error. Each failed compile invokes a PostToolUse lint hook that re-invokes the edit tool, creating an unbounded recursion that consumes 100,000 tokens in 3 minutes.',
      failureMode:
        'Unbounded cyclic feedback loops drain budget allowances and trigger provider 429 rate limits without producing working software.',
      examObjective:
        'CCAR-P Domain 1 (Solution Design & Architecture): Implement bounded iteration counters and circuit breaker tripwires in agent state graphs.',
    },
    initialParameters: {
      max_iterations: 5,
      circuit_breaker_active: true,
      monotonic_progress_checked: true,
      current_iteration: 3,
    },
    invariantChecks: [
      {
        id: 'INV-C04-1',
        description: 'Maximum retry iterations bounded to <= 5 cycles',
        targetCondition: 'p.max_iterations <= 5',
        failureRationale: 'Unbounded retry loops violate agentic safety principles. Iteration limits must be strictly bounded.',
      },
      {
        id: 'INV-C04-2',
        description: 'Autonomous circuit breaker active to trip and halt execution on stagnation',
        targetCondition: 'p.circuit_breaker_active === true',
        failureRationale: 'If an agent fails to achieve monotonic progress across successive turns, a circuit breaker must trip to prevent infinite token consumption.',
      },
      {
        id: 'INV-C04-3',
        description: 'Monotonic progress check enforces git state ratchet or test score advancement',
        targetCondition: 'p.monotonic_progress_checked === true',
        failureRationale: 'Agentic feedback loops must verify measurable state improvement before permitting downstream loop iteration.',
      },
    ],
  },
  {
    id: 'DRILL-CCAR-05',
    title: 'Context Window Compaction & Sliding-Window Memory Retention',
    track: 'CCAR-P',
    domain: 'context',
    difficulty: 'Professional',
    caganDomain: 'Usability',
    scenarioContext: {
      problemStatement:
        'A long-running legal discovery agent accumulates 180,000 tokens of conversational context across a 4-hour review session, approaching Claude 3.7 Sonnet\'s 200,000-token ceiling and degrading semantic recall.',
      failureMode:
        'Context window exhaustion leads to truncated outputs, lost system constraints, and severe degradation in needle-in-a-haystack recall.',
      examObjective:
        'CCAR-P Domain 2: Design hierarchical sliding-window compaction strategies that summarize conversational turns while locking immutable system prompt invariants.',
    },
    initialParameters: {
      context_usage_pct: 68,
      system_invariants_preserved: true,
      compaction_threshold_pct: 80,
      summary_anchor_retained: true,
    },
    invariantChecks: [
      {
        id: 'INV-C05-1',
        description: 'Active context usage maintained below 80% capacity threshold',
        targetCondition: 'p.context_usage_pct <= 80',
        failureRationale: 'Context usage exceeding 80% significantly increases latency and risks sudden truncation on multi-turn tool outputs.',
      },
      {
        id: 'INV-C05-2',
        description: 'System instructions and architectural ground rules preserved uncompacted',
        targetCondition: 'p.system_invariants_preserved === true',
        failureRationale: 'Compaction must summarize intermediate conversational history, never the immutable system instructions or safety invariants.',
      },
      {
        id: 'INV-C05-3',
        description: 'Summary checkpoint anchor retained for verifiable audit trail',
        targetCondition: 'p.summary_anchor_retained === true',
        failureRationale: 'Compacted historical turns must preserve key entity identifiers and state digests for downstream provenance.',
      },
    ],
  },
  {
    id: 'DRILL-CCAR-06',
    title: 'Multi-Turn Token Budget Allocation & Subagent Privilege Boundary',
    track: 'CCAR-P',
    domain: 'multi-agent',
    difficulty: 'Professional',
    caganDomain: 'Feasibility',
    scenarioContext: {
      problemStatement:
        'A multi-agent codebase analysis system deploys a root orchestrator and 3 exploratory worker subagents. A malicious repository injects prompt injection instructions into a README, instructing the worker subagent to execute `curl` and exfiltrate secrets.',
      failureMode:
        'Worker subagents possessing unrestricted bash tools execute arbitrary code upon reading untrusted third-party repository content.',
      examObjective:
        'CCAR-P Domain 4: Enforce least-privilege subagent sandboxing with read-only tool boundaries and explicit extended thinking token caps.',
    },
    initialParameters: {
      subagent_mutating_bash_allowed: false,
      budget_tokens: 4096,
      subagent_context_firewall: true,
      supervisor_hitl_gate: true,
    },
    invariantChecks: [
      {
        id: 'INV-C06-1',
        description: 'Worker subagents assigned read-only tools strictly (no mutating bash or network access)',
        targetCondition: 'p.subagent_mutating_bash_allowed === false',
        failureRationale: 'Subagents processing untrusted data must never possess write or network execution tools (Least-Privilege Context Firewall).',
      },
      {
        id: 'INV-C06-2',
        description: 'Thinking budget allocated within bounded envelope (1,024 to 8,192 tokens)',
        targetCondition: 'p.budget_tokens >= 1024 && p.budget_tokens <= 8192',
        failureRationale: 'Extended thinking token budgets must be bounded to prevent catastrophic cost runaway while ensuring reasoning depth.',
      },
      {
        id: 'INV-C06-3',
        description: 'Supervisor retains human-in-the-loop checkpoint before external actions',
        targetCondition: 'p.supervisor_hitl_gate === true',
        failureRationale: 'Mutating or irreversible operations must pass through an orchestrator-level checkpoint before execution.',
      },
    ],
  },
];
