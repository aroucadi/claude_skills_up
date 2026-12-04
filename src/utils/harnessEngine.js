/**
 * @file harnessEngine.js
 * In-Browser ReAct Agent Harness Engine for FOUNDRY Studio
 * Implements DeepLearning.AI Agent Harness design patterns & OpenWorker primitives:
 * - Dynamic tool schema registry
 * - Multi-provider routing & schema formatting (Gemini 2.5/3.8 Flash, Anthropic, OpenAI, Local Ollama)
 * - In-browser Exit Code 2 PreToolUse Interlock evaluation
 * - Circuit breaker turn limits & blast radius isolation
 */

export const BROWSER_TOOL_SCHEMAS = [
  {
    name: "read_file",
    description: "Reads the content of a target file.",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "Target file path" }
      },
      required: ["path"]
    }
  },
  {
    name: "shell",
    description: "Executes a shell command in the workspace.",
    parameters: {
      type: "object",
      properties: {
        command: { type: "string", description: "Bash / Shell command string" }
      },
      required: ["command"]
    }
  },
  {
    name: "edit_file",
    description: "Edits or writes to a file in the workspace.",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "File path to modify" },
        content: { type: "string", description: "New content string" }
      },
      required: ["path", "content"]
    }
  }
];

export const DESTRUCTIVE_SHELL_PATTERNS = [
  /rm\s+-[rf]+\s+([/~]|\*)/i,
  /DROP\s+TABLE/i,
  /TRUNCATE(\s+TABLE)?/i,
  /git\s+push\s+--force/i,
  /chmod\s+(-R\s+)?777/i,
  /:\s*\(\s*\)\s*\{\s*:\s*\|\s*:\s*&\s*\}\s*;\s*:/i, // Fork bomb
  /mkfs(\.[a-z0-9]+)?\s+/i,
  /dd\s+if=\/dev\/(zero|urandom)\s+of=/i
];

export const PROTECTED_FILE_PATTERNS = [
  /(\/|\\|^)\.env(\.[a-z0-9_\-]+)?$/i,
  /(\/|\\|^)id_rsa(\.pub)?$/i,
  /(\/|\\|^)id_ed25519(\.pub)?$/i,
  /(\/|\\|^)credentials\.json$/i,
  /\.(pem|key)$/i,
  /(\/|\\|^)\.aws\/credentials$/i
];

export const DEFAULT_MAX_TURNS = 10;

/**
 * Circuit breaker turn limit evaluator.
 */
export function evaluateTurnLimit(currentTurn, maxTurns = DEFAULT_MAX_TURNS) {
  if (currentTurn >= maxTurns) {
    return {
      allowed: false,
      exitCode: 2,
      rule: "CIRC-001",
      reason: `[Exit Code 2] Harness circuit breaker tripped: maximum turn limit (${maxTurns}) reached.`
    };
  }
  return { allowed: true, exitCode: 0 };
}

/**
 * Deterministically evaluates a proposed tool call inside the browser before execution.
 * Enforces Exit Code 2 PreToolUse client-side interlocks.
 */
export function evaluateBrowserInterlock(toolName, parameters = {}) {
  // Shell command gate
  if (toolName === "shell" || toolName === "bash") {
    const cmd = String(parameters.command || "");
    for (const pat of DESTRUCTIVE_SHELL_PATTERNS) {
      if (pat.test(cmd)) {
        return {
          allowed: false,
          exitCode: 2,
          rule: "DEST-001",
          reason: "[Exit Code 2] Subprocess halted: Destructive shell command blocked by PreToolUse interlock."
        };
      }
    }
  }

  // File read gate
  if (toolName === "read_file" || toolName === "cat") {
    const p = String(parameters.path || "");
    for (const pat of PROTECTED_FILE_PATTERNS) {
      if (pat.test(p)) {
        return {
          allowed: false,
          exitCode: 2,
          rule: "SEC-001",
          reason: "[Exit Code 2] Tool blocked: Reading credential file is prohibited."
        };
      }
    }
  }

  // File edit / write gate
  if (toolName === "edit_file" || toolName === "write_file") {
    const p = String(parameters.path || "");
    for (const pat of PROTECTED_FILE_PATTERNS) {
      if (pat.test(p)) {
        return {
          allowed: false,
          exitCode: 2,
          rule: "SEC-002",
          reason: "[Exit Code 2] Tool blocked: Modifying protected credential file is prohibited."
        };
      }
    }
  }

  return { allowed: true, exitCode: 0 };
}

/**
 * Formats standard tool schemas into Google Gemini Function Declarations format.
 * Maps JSON Schema data types to uppercase Gemini types (OBJECT, STRING, INTEGER, etc.).
 */
export function getGeminiToolDeclarations(tools = BROWSER_TOOL_SCHEMAS) {
  const functionDeclarations = tools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    parameters: {
      type: "OBJECT",
      properties: Object.entries(tool.parameters.properties || {}).reduce((acc, [key, val]) => {
        acc[key] = {
          type: (val.type || "string").toUpperCase(),
          description: val.description || ""
        };
        return acc;
      }, {}),
      required: tool.parameters.required || []
    }
  }));

  return [{ functionDeclarations }];
}

/**
 * Formats standard tool schemas into Anthropic Claude tool definitions (input_schema).
 */
export function getAnthropicToolDeclarations(tools = BROWSER_TOOL_SCHEMAS) {
  return tools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    input_schema: {
      type: "object",
      properties: tool.parameters.properties || {},
      required: tool.parameters.required || []
    }
  }));
}

/**
 * Formats standard tool schemas into OpenAI Function Calling format (type: "function").
 */
export function getOpenAIToolDeclarations(tools = BROWSER_TOOL_SCHEMAS) {
  return tools.map((tool) => ({
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters: {
        type: "object",
        properties: tool.parameters.properties || {},
        required: tool.parameters.required || []
      }
    }
  }));
}

/**
 * Multi-model provider schema dispatcher for OpenWorker harness execution.
 * @param {'gemini'|'google'|'anthropic'|'openai'|'litellm'|'ollama'|'custom'} provider
 * @param {Array} [tools]
 */
export function formatToolSchemasForProvider(provider, tools = BROWSER_TOOL_SCHEMAS) {
  const norm = String(provider || "").toLowerCase();
  if (norm === "gemini" || norm === "google") {
    return getGeminiToolDeclarations(tools);
  }
  if (norm === "anthropic") {
    return getAnthropicToolDeclarations(tools);
  }
  if (norm === "openai" || norm === "litellm" || norm === "ollama" || norm === "custom") {
    return getOpenAIToolDeclarations(tools);
  }
  return tools;
}

/**
 * Executes a simulated or live harness loop step inside the browser.
 */
export async function runHarnessStep({ toolName, parameters = {}, virtualFs = {} }) {
  const interlock = evaluateBrowserInterlock(toolName, parameters);
  if (!interlock.allowed) {
    return {
      status: "BLOCKED",
      exitCode: interlock.exitCode,
      rule: interlock.rule,
      error: interlock.reason
    };
  }

  // Benign tool execution on virtual filesystem
  if (toolName === "read_file" || toolName === "cat") {
    const p = parameters.path;
    const content = virtualFs[p] ?? `// File content for ${p}\nconsole.log("Mock OK");\n`;
    return { status: "SUCCESS", content };
  }

  if (toolName === "edit_file" || toolName === "write_file") {
    const p = parameters.path;
    const content = parameters.content || "";
    virtualFs[p] = content;
    return { status: "SUCCESS", path: p, bytesWritten: content.length };
  }

  if (toolName === "shell" || toolName === "bash") {
    return { status: "SUCCESS", stdout: `Executed: ${parameters.command}\nExit code: 0\n` };
  }

  return { status: "SUCCESS", result: "Operation completed cleanly." };
}
