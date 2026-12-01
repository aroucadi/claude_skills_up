# Anthropic Claude Architect Certification (CCAR-F & CCAR-P) Complete Cram Sheet

**Target Credentials:**
1. **Claude Certified Architect: Foundations (CCAR-F)**: 60 questions, 120 minutes, passing score 720 / 1000.
2. **Claude Certified Architect: Professional (CCAR-P)**: 63 questions, 120 minutes, passing score 720 / 1000.

---

## 1. Official Exam Blueprint & Domain Weights

### CCAR-F (Foundations)
* **Domain 1: Agentic Architecture & Orchestration (27%)** — Agentic loops, `stop_reason` parsing, subagents, routing, workflows.
* **Domain 2: Claude Code Configuration & Workflows (20%)** — `CLAUDE.md`, `.claude/settings.json`, hooks (`PreToolUse` exit 2), permissions.
* **Domain 3: Prompt Engineering & Structured Output (20%)** — XML tags, schema validation, reasoning-before-verdict token order.
* **Domain 4: Tool Design & MCP Integration (18%)** — JSON Schema tool definitions, Poka-Yoke tools, Model Context Protocol client/server.
* **Domain 5: Context Management & Reliability (15%)** — Prompt caching, Contextual Retrieval, context window budgeting.

### CCAR-P (Professional)
* **Domain 1: Solution Design & Architecture (17%)** — Enterprise agent architectures, state graphs, human-in-the-loop checkpoints.
* **Domain 2: Claude Models, Prompting & Context Engineering (13%)** — Haiku vs Sonnet vs Opus triage, Extended Thinking budgets (`budget_tokens`).
* **Domain 3: Integration (19%)** — RAG pipelines, AWS Bedrock Converse API, GCP Vertex AI, VPC PrivateLink, VPC-SC, unified SSE streaming.
* **Domain 4: Evaluation, Testing & Optimization (16%)** — EvalOps, regression suites, LLM grader anti-gaming, latency & cost profiling.
* **Domain 5: Governance, Safety & Risk Management (14%)** — Zero Data Retention (ZDR), HIPAA BAA, NIST AI RMF, EU AI Act Art. 14, SOC 2.
* **Domain 6: Stakeholder Communication & Lifecycle Management (14%)** — Architectural Decision Records (ADRs), unit economics, pricing.
* **Domain 7: Developer Productivity & Operational Enablement (7%)** — Team configs, ephemeral container sandboxing, CI/CD gates.

---

## 2. Messages API Parameter Schema & Strict Contract Rules

### Core Parameters
```typescript
interface MessagesRequest {
  model: "claude-3-7-sonnet-20250219" | "claude-3-5-sonnet-20241022" | "claude-3-5-haiku-20241022" | "claude-3-opus-20240229";
  max_tokens: number; // MANDATORY: Required on every single request
  messages: Array<{
    role: "user" | "assistant";
    content: string | Array<ContentBlock>;
  }>;
  system?: string | Array<{
    type: "text";
    text: string;
    cache_control?: { type: "ephemeral" };
  }>;
  temperature?: number; // 0.0 to 1.0 (MUST BE SET TO 1.0 when thinking is enabled)
  top_p?: number;       // 0.0 to 1.0 (MUST BE UNSET OR 1.0 when thinking is enabled)
  top_k?: number;       // Optional integer sample count
  tools?: Array<ToolDefinition>;
  tool_choice?: 
    | { type: "auto" }                          // Default: Model decides text vs tool
    | { type: "any" }                           // Model MUST call at least one tool
    | { type: "tool"; name: string };           // Model MUST call the exact specified tool
  disable_parallel_tool_use?: boolean;          // If true, model calls at most 1 tool per turn
  thinking?: {
    type: "enabled";
    budget_tokens: number;                      // Minimum: 1,024 tokens. Maximum: <= max_tokens
  };
  stop_sequences?: string[];
  stream?: boolean;
}
```

### Stop Reasons (`stop_reason`)
| `stop_reason` Value | Architectural Meaning | Next Orchestrator Action |
| :--- | :--- | :--- |
| `end_turn` | Model finished its natural output turn. | Return response to user or terminate workflow. |
| `tool_use` | Model produced one or more tool calls in content blocks. | Extract tool calls, execute handlers, and append `role: "user"` with `type: "tool_result"`. |
| `max_tokens` | Model hit `max_tokens` limit before finishing. | Handle truncation; increase `max_tokens` or implement pagination/continuation. |
| `stop_sequence`| Model encountered an entry in `stop_sequences`. | Process prefix prior to the stop token. |

---

## 3. Prompt Caching Economics & Technical Specifications

* **Header Required (Beta)**: `anthropic-beta: prompt-caching-2024-07-31` (integrated natively in current SDKs).
* **Cache Control Syntax**: Insert `cache_control: { type: "ephemeral" }` on content blocks inside `system`, `messages`, or `tools`.
* **Maximum Breakpoints**: Up to **4 cache breakpoints** per request.
* **Minimum Cacheable Length**:
  * **Claude 3.7 Sonnet, 3.5 Sonnet & 3 Opus**: **1,024 tokens**.
  * **Claude 3.5 Haiku**: **2,048 tokens**.
  * Any block below this minimum is NOT cached and billed at regular input rate.
* **Time-to-Live (TTL)**: **5 minutes**.
  * Every successful cache hit automatically **resets the 5-minute TTL timer**.
* **Financial Model & Pricing Multipliers**:
  * **Cache Write (Creation)**: $1.25\times$ base input token price (+25% surcharge).
  * **Cache Read (Hit)**: $0.10\times$ base input token price (**90% discount**).
  * **Break-Even Threshold**: Profitable on just **2 requests** within the 5-minute window:
    $$\text{Cost}_{\text{uncached}} = 2 \times C_{\text{base}} = 2.00\, C_{\text{base}}$$
    $$\text{Cost}_{\text{cached}} = 1.25\, C_{\text{base}} + 0.10\, C_{\text{base}} = 1.35\, C_{\text{base}} \quad (\text{32.5\% net savings on request 2})$$

---

## 4. Extended Thinking (Claude 3.7 Sonnet) Mechanics

* **Parameter Configuration**:
  ```json
  "thinking": {
    "type": "enabled",
    "budget_tokens": 4096
  }
  ```
* **Strict Parameter Rules**:
  1. `budget_tokens` must be $\ge 1,024$ and $\le$ `max_tokens`.
  2. `temperature` **must be set to 1.0**. Setting any other temperature causes API validation error (400 Bad Request).
  3. `top_p` must be unset or set to 1.0.
* **Content Block Structure**:
  * The response emits content blocks of `type: "thinking"` containing the raw reasoning steps and a cryptographic `signature` string, followed by `type: "text"` content blocks containing the final output.
  * In multi-turn conversations, previously generated `thinking` blocks must be preserved in the message history or stripped according to client policy, but their signatures must not be forged.

---

## 5. Anthropic Commercial Data Retention, Privacy & Enterprise Governance

* **Zero Training Guarantee**: Anthropic **never trains model weights** on customer prompts or completions submitted through commercial APIs (including direct Anthropic API, AWS Bedrock, and GCP Vertex AI).
* **Standard Data Retention**: Retained for **up to 30 days** on secure, encrypted storage solely for trust, safety, and abuse monitoring, after which data is permanently deleted.
* **Zero Data Retention (ZDR)**:
  * Formal enterprise agreement addendum.
  * Prompts and completions are held **only in volatile memory** during generation and discarded immediately with **zero disk storage**.
* **HIPAA Compliance & BAA**:
  * Anthropic signs Business Associate Agreements (BAAs) with eligible commercial enterprise customers processing Protected Health Information (PHI).
* **Security & Compliance Standards**:
  * **SOC 2 Type II** certified annually.
  * **ISO 27001** certified.
  * **GDPR Compliance**: Standard Data Processing Addendum (DPA) incorporating EU Standard Contractual Clauses (SCCs).

---

## 6. Cloud Hyperscaler Deployment Architecture: AWS Bedrock vs GCP Vertex AI

| Architectural Dimension | 1st-Party Anthropic API | AWS Bedrock | GCP Vertex AI |
| :--- | :--- | :--- | :--- |
| **Primary Invocation API** | `anthropic.messages.create` | `Converse` / `ConverseStream` or `InvokeModel` | Vertex AI SDK / `AnthropicVertex` adapter |
| **Authentication Mechanism** | API Key (`x-api-key`) | AWS IAM SigV4 (IAM Roles, Instance Profiles) | Google Cloud IAM (Service Accounts, ADC) |
| **Private Network Isolation** | Direct TLS over public internet | **AWS PrivateLink** (VPC Endpoints, no internet) | **VPC Service Controls** (VPC-SC perimeters) |
| **Encryption at Rest** | Anthropic-managed KMS | **AWS KMS Customer Managed Keys (CMK)** | **Customer-Managed Encryption Keys (CMEK)** |
| **Compliance Umbrella** | Anthropic SOC 2 / HIPAA BAA | AWS BAA, FedRAMP High, DoD IL4/IL5 (GovCloud) | Google Cloud BAA, FedRAMP High, EU Data Boundary |
| **Feature Velocity** | **Earliest (Day 0 access to betas)** | Fast follow (weeks to months) | Fast follow (weeks to months) |
| **Commercial Commitment** | Direct Anthropic billing | Billed against AWS EDP / Enterprise Commitments | Billed against Google Cloud Commitments |
| **Cross-Region Inference** | Automatic globally | `us.anthropic.claude-3-5-sonnet-...` profiles | Regional endpoints (`us-east5`, `europe-west1`) |

---

## 7. Contextual Retrieval RAG & Agentic Tool Design

* **Contextual Retrieval Formula**:
  1. For each 200–300 token chunk, feed the chunk + full document to Claude with a prompt: *"Provide a concise 50-100 token context situating this chunk within the overall document."*
  2. Prepend this generated context string to the chunk text.
  3. Index the contextualized chunk in **both** Dense Vector Embeddings and BM25 Sparse Lexical index.
  4. At query time, perform hybrid search and rerank top results using a cross-encoder reranker.
  5. **Evaluated Impact**: Reduces retrieval failure by **49%** (Contextual Embedding + BM25) and **67%** (with reranking).
* **Tool Design (Poka-Yoke)**:
  * Use absolute filepaths rather than relative paths.
  * Provide descriptive names (`search_company_filings` instead of `search`).
  * Truncate/paginate responses to protect context.
  * Return actionable self-correction hints in error payloads.

---

## 8. Pearson VUE Scenario Decision Rules (Instant Architectural Heuristics)

1. **"The model repeatedly ignores negative constraints in prompt text when context gets large."**
   * $\to$ **Answer**: Move the negative constraint to a **deterministic `PreToolUse` shell hook in `.claude/settings.json` that exits with code `2`**. (Never rely on probabilistic prompt text for safety invariants).
2. **"Customer operates under strict HIPAA or financial data sovereignty mandates."**
   * $\to$ **Answer**: Execute an **Anthropic Zero Data Retention (ZDR) agreement** or deploy through **AWS Bedrock with VPC PrivateLink and AWS KMS Customer Managed Keys**.
3. **"High-volume repetitive RAG queries have high input costs and slow TTFT."**
   * $\to$ **Answer**: Structure prompts with static system instructions and knowledge base documents at the top, and apply `cache_control: { type: "ephemeral" }` to leverage **Prompt Caching (90% read discount)**.
4. **"Multi-turn agent loop hangs or runs up unexpected compute charges."**
   * $\to$ **Answer**: Implement a **runaway spend circuit breaker** tracking cumulative tokens/dollars, enforce `max_tokens`, and configure human-in-the-loop interruption gates for state-mutating actions.
5. **"Need Claude to call a specific tool without outputting conversational pleasantries."**
   * $\to$ **Answer**: Set `tool_choice: { type: "tool", name: "target_tool_name" }`.
