/**
 * FOUNDRY v2.1 // Bring-Your-Own-Keys (BYOK) & Hosted Infrastructure Client Utility
 *
 * Provides a clean, production-grade ES module interface for:
 * 1. Multi-provider LLM execution (Anthropic Direct, OpenAI, LiteLLM Proxy, Ollama Local, Custom Endpoint).
 * 2. Zero-retention ephemeral key management (In-Memory volatile store & Web Crypto AES-GCM encrypted sessionStorage).
 * 3. Request payload normalization and direct SSE streaming response handling with zero token markup.
 * 4. Hosted managed infrastructure spend tracking, credit deduction, and runaway circuit breakers.
 * 5. Connection ping & health-check verification utilities.
 */

// ============================================================================
// 1. PROVIDER DEFINITIONS & CONFIGURATIONS
// ============================================================================

export const PROVIDERS = {
  ANTHROPIC: 'anthropic',
  OPENAI: 'openai',
  LITELLM: 'litellm',
  OLLAMA: 'ollama',
  CUSTOM: 'custom',
};

export const STORAGE_TYPES = {
  MEMORY: 'memory',
  SESSION: 'session',
  LOCAL: 'local',
};

export const RUNTIME_MODES = {
  BYOK: 'byok',
  HOSTED: 'hosted',
};

export const DEFAULT_PROVIDER_CONFIGS = {
  [PROVIDERS.ANTHROPIC]: {
    id: PROVIDERS.ANTHROPIC,
    name: 'Anthropic Direct',
    baseUrl: 'https://api.anthropic.com/v1',
    endpoint: '/messages',
    defaultModel: 'claude-3-7-sonnet-20250219',
    models: [
      'claude-3-7-sonnet-20250219',
      'claude-3-5-sonnet-20241022',
      'claude-3-5-haiku-20241022',
      'claude-3-opus-20240229',
    ],
    authHeader: 'x-api-key',
    authPrefix: '',
    extraHeaders: {
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    supportsStreaming: true,
    supportsThinking: true,
    supportsPromptCaching: true,
  },
  [PROVIDERS.OPENAI]: {
    id: PROVIDERS.OPENAI,
    name: 'OpenAI Direct',
    baseUrl: 'https://api.openai.com/v1',
    endpoint: '/chat/completions',
    defaultModel: 'gpt-4o',
    models: ['gpt-4o', 'gpt-4o-mini', 'o1', 'o3-mini'],
    authHeader: 'Authorization',
    authPrefix: 'Bearer ',
    extraHeaders: {},
    supportsStreaming: true,
    supportsThinking: false,
    supportsPromptCaching: false,
  },
  [PROVIDERS.LITELLM]: {
    id: PROVIDERS.LITELLM,
    name: 'LiteLLM Proxy Gateway',
    baseUrl: 'http://localhost:4000',
    endpoint: '/chat/completions',
    defaultModel: 'anthropic/claude-3-7-sonnet',
    models: [
      'anthropic/claude-3-7-sonnet',
      'anthropic/claude-3-5-sonnet',
      'openai/gpt-4o',
      'ollama/llama3.2',
    ],
    authHeader: 'Authorization',
    authPrefix: 'Bearer ',
    extraHeaders: {},
    supportsStreaming: true,
    supportsThinking: true,
    supportsPromptCaching: true,
  },
  [PROVIDERS.OLLAMA]: {
    id: PROVIDERS.OLLAMA,
    name: 'Ollama Local Sovereign',
    baseUrl: 'http://localhost:11434',
    endpoint: '/api/chat',
    defaultModel: 'llama3.2',
    models: ['llama3.2', 'deepseek-r1:8b', 'qwen2.5-coder:7b', 'mistral'],
    authHeader: null,
    authPrefix: '',
    extraHeaders: {},
    supportsStreaming: true,
    supportsThinking: false,
    supportsPromptCaching: false,
  },
  [PROVIDERS.CUSTOM]: {
    id: PROVIDERS.CUSTOM,
    name: 'Custom OpenAI-Compatible',
    baseUrl: 'https://api.custom-gateway.internal/v1',
    endpoint: '/chat/completions',
    defaultModel: 'custom-model',
    models: ['custom-model'],
    authHeader: 'Authorization',
    authPrefix: 'Bearer ',
    extraHeaders: {},
    supportsStreaming: true,
    supportsThinking: false,
    supportsPromptCaching: false,
  },
};

// Rates in USD per 1,000,000 tokens
export const MODEL_PRICING_TABLE = {
  'claude-3-7-sonnet-20250219': { input: 3.0, output: 15.0, cacheWrite: 3.75, cacheRead: 0.3 },
  'claude-3-5-sonnet-20241022': { input: 3.0, output: 15.0, cacheWrite: 3.75, cacheRead: 0.3 },
  'claude-3-5-haiku-20241022': { input: 0.8, output: 4.0, cacheWrite: 1.0, cacheRead: 0.08 },
  'claude-3-opus-20240229': { input: 15.0, output: 75.0, cacheWrite: 18.75, cacheRead: 1.5 },
  'gpt-4o': { input: 2.5, output: 10.0, cacheWrite: 0, cacheRead: 0 },
  'gpt-4o-mini': { input: 0.15, output: 0.6, cacheWrite: 0, cacheRead: 0 },
  'o1': { input: 15.0, output: 60.0, cacheWrite: 0, cacheRead: 0 },
  'o3-mini': { input: 1.1, output: 4.4, cacheWrite: 0, cacheRead: 0 },
  'llama3.2': { input: 0.0, output: 0.0, cacheWrite: 0, cacheRead: 0 },
  'deepseek-r1:8b': { input: 0.0, output: 0.0, cacheWrite: 0, cacheRead: 0 },
  'default': { input: 2.0, output: 8.0, cacheWrite: 0, cacheRead: 0 },
};

// ============================================================================
// 2. STORAGE KEYS & CONSTANTS
// ============================================================================

export const BYOK_CONFIG_STORAGE_KEY = 'afm_byok_config_v2_1';
export const HOSTED_WALLET_STORAGE_KEY = 'afm_hosted_wallet_v2_1';
const SESSION_VAULT_KEY = 'afm_byok_session_vault_v2_1';

// In-Memory volatile store (strictly non-persistent, zero-retention)
const memoryVault = new Map();

// Ephemeral AES-GCM session key stored exclusively in volatile memory
let sessionEncryptionKey = null;

// Purge any deprecated tab vault key on module initialization
if (typeof window !== 'undefined' && window.sessionStorage) {
  try {
    window.sessionStorage.removeItem('__afm_tab_vault_key');
  } catch {}
}

// ============================================================================
// 3. CRYPTOGRAPHIC HELPERS (AES-GCM ZERO-RETENTION CLIENT SECURITY)
// ============================================================================

async function getOrCreateSessionKey() {
  if (sessionEncryptionKey) return sessionEncryptionKey;
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) {
    // Retain AES key strictly in volatile closure memory; never persist raw key in sessionStorage
    const rawKey = globalThis.crypto.getRandomValues(new Uint8Array(32));
    sessionEncryptionKey = await globalThis.crypto.subtle.importKey(
      'raw',
      rawKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
    return sessionEncryptionKey;
  }
  return null;
}

async function encryptSecret(plainText) {
  if (!plainText) return '';
  const key = await getOrCreateSessionKey();
  if (!key || !globalThis.crypto?.subtle) {
    throw new Error('Web Crypto API required for secure key storage. Plaintext fallback is disabled.');
  }
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const encoder = new TextEncoder();
  const encoded = encoder.encode(plainText);
  const cipherBuffer = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );
  const cipherArray = Array.from(new Uint8Array(cipherBuffer));
  const ivArray = Array.from(iv);
  return JSON.stringify({
    scheme: 'aes-gcm-256',
    iv: ivArray,
    data: cipherArray,
  });
}

async function decryptSecret(cipherPayload) {
  if (!cipherPayload) return '';
  try {
    const key = await getOrCreateSessionKey();
    const parsed = JSON.parse(cipherPayload);
    if (parsed.scheme === 'aes-gcm-256' && key && globalThis.crypto?.subtle) {
      const iv = new Uint8Array(parsed.iv);
      const data = new Uint8Array(parsed.data);
      const decrypted = await globalThis.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        key,
        data
      );
      const decoder = new TextDecoder();
      return decoder.decode(decrypted);
    }
  } catch {
    // Decryption failed (e.g. volatile session key reset after page reload) - purge stale ciphertext
    if (typeof window !== 'undefined' && window.sessionStorage) {
      try {
        window.sessionStorage.removeItem(SESSION_VAULT_KEY);
      } catch {}
    }
  }
  return '';
}

// ============================================================================
// 4. EPHEMERAL KEY MANAGEMENT
// ============================================================================

/**
 * Stores an API key for a specified provider.
 * Default is in-memory only (volatile Map, scrubs on reload).
 */
export async function setApiKey(provider, apiKey, storageType = STORAGE_TYPES.MEMORY) {
  const p = String(provider || '').trim().toLowerCase();
  const key = String(apiKey || '').trim();

  if (!key) {
    purgeApiKey(p);
    return;
  }

  if (storageType === STORAGE_TYPES.MEMORY) {
    memoryVault.set(p, key);
  } else {
    // Both SESSION and LOCAL are routed strictly to encrypted sessionStorage
    if (storageType === STORAGE_TYPES.LOCAL) {
      console.warn('LocalStorage persistence for API keys is disabled for security. Storing in session storage.');
    }
    const encrypted = await encryptSecret(key);
    if (typeof window !== 'undefined' && window.sessionStorage) {
      try {
        const currentVault = JSON.parse(window.sessionStorage.getItem(SESSION_VAULT_KEY) || '{}');
        currentVault[p] = encrypted;
        window.sessionStorage.setItem(SESSION_VAULT_KEY, JSON.stringify(currentVault));
      } catch {
        // Fallback to memory on quota error
        memoryVault.set(p, key);
      }
    } else {
      memoryVault.set(p, key);
    }
  }
}

/**
 * Retrieves an active API key for a provider across configured storage layers.
 */
export async function getApiKey(provider, preferredStorage = null) {
  const p = String(provider || '').trim().toLowerCase();

  // Check in-memory store first
  if (memoryVault.has(p)) {
    return memoryVault.get(p) || '';
  }

  // Check sessionStorage
  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      const sessionRaw = window.sessionStorage.getItem(SESSION_VAULT_KEY);
      if (sessionRaw) {
        const sessionVault = JSON.parse(sessionRaw);
        if (sessionVault[p]) {
          const decrypted = await decryptSecret(sessionVault[p]);
          if (decrypted) {
            // Cache in memory for instant reuse
            memoryVault.set(p, decrypted);
            return decrypted;
          }
        }
      }
    } catch {
      // Ignore sessionStorage read errors
    }
  }

  // Check Vite environment variables (from local .env file)
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    if (p === 'anthropic' && import.meta.env.VITE_ANTHROPIC_API_KEY) {
      return String(import.meta.env.VITE_ANTHROPIC_API_KEY).trim();
    }
    if (p === 'openai' && import.meta.env.VITE_OPENAI_API_KEY) {
      return String(import.meta.env.VITE_OPENAI_API_KEY).trim();
    }
  }

  return '';
}

/**
 * Synchronous check if key is loaded in memory or exists in session storage.
 */
export function hasApiKey(provider) {
  const p = String(provider || '').trim().toLowerCase();
  if (memoryVault.has(p) && Boolean(memoryVault.get(p))) return true;

  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      const sessionRaw = window.sessionStorage.getItem(SESSION_VAULT_KEY);
      if (sessionRaw) {
        const parsed = JSON.parse(sessionRaw);
        return Boolean(parsed[p]);
      }
    } catch {
      return false;
    }
  }

  if (typeof import.meta !== 'undefined' && import.meta.env) {
    if (p === 'anthropic' && Boolean(import.meta.env.VITE_ANTHROPIC_API_KEY)) return true;
    if (p === 'openai' && Boolean(import.meta.env.VITE_OPENAI_API_KEY)) return true;
  }

  return false;
}

/**
 * Purges key for a specific provider across memory and session storage.
 */
export function purgeApiKey(provider) {
  const p = String(provider || '').trim().toLowerCase();
  memoryVault.delete(p);

  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      const sessionRaw = window.sessionStorage.getItem(SESSION_VAULT_KEY);
      if (sessionRaw) {
        const sessionVault = JSON.parse(sessionRaw);
        delete sessionVault[p];
        window.sessionStorage.setItem(SESSION_VAULT_KEY, JSON.stringify(sessionVault));
      }
    } catch {
      // Ignore error
    }
  }

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const localRaw = window.localStorage.getItem(SESSION_VAULT_KEY);
      if (localRaw) {
        const localVault = JSON.parse(localRaw);
        delete localVault[p];
        window.localStorage.setItem(SESSION_VAULT_KEY, JSON.stringify(localVault));
      }
    } catch {
      // Ignore error
    }
  }
}

/**
 * Complete zero-retention memory and storage wipe.
 */
export function clearAllApiKeys() {
  memoryVault.clear();
  sessionEncryptionKey = null;

  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      window.sessionStorage.removeItem(SESSION_VAULT_KEY);
    } catch {
      // Ignore
    }
  }

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(SESSION_VAULT_KEY);
    } catch {
      // Ignore
    }
  }
}

// ============================================================================
// 5. CONFIGURATION STATE MANAGEMENT
// ============================================================================

export function getDefaultByokConfig() {
  return {
    version: '2.1.0',
    mode: RUNTIME_MODES.BYOK, // 'byok' | 'hosted'
    provider: PROVIDERS.ANTHROPIC,
    baseUrl: DEFAULT_PROVIDER_CONFIGS[PROVIDERS.ANTHROPIC].baseUrl,
    model: DEFAULT_PROVIDER_CONFIGS[PROVIDERS.ANTHROPIC].defaultModel,
    apiKeyStorage: STORAGE_TYPES.MEMORY,
    customHeaders: {},
    spendLimits: {
      maxTokensPerRun: 8192,
      maxCostPerExecution: 0.5, // 50 cents max per single run
      hardRunawayAbort: true,
    },
    thinkingBudget: 0, // 0 = disabled, >0 = enabled (e.g. 2048)
    promptCaching: true,
    lastTestedAt: null,
    lastTestStatus: null,
  };
}

export function loadByokConfig() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return getDefaultByokConfig();
    }
    const raw = window.localStorage.getItem(BYOK_CONFIG_STORAGE_KEY);
    if (!raw) return getDefaultByokConfig();
    const parsed = JSON.parse(raw);
    return {
      ...getDefaultByokConfig(),
      ...parsed,
      spendLimits: {
        ...getDefaultByokConfig().spendLimits,
        ...(parsed.spendLimits || {}),
      },
    };
  } catch {
    return getDefaultByokConfig();
  }
}

export function saveByokConfig(config) {
  const merged = {
    ...loadByokConfig(),
    ...config,
  };
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(BYOK_CONFIG_STORAGE_KEY, JSON.stringify(merged));
    }
  } catch {
    // Ignore storage quota error
  }
  return merged;
}

export function resetByokConfig() {
  const fresh = getDefaultByokConfig();
  saveByokConfig(fresh);
  return fresh;
}

// ============================================================================
// 6. REQUEST PAYLOAD NORMALIZER
// ============================================================================

/**
 * Normalizes input messages and system prompts into provider-specific request schemas.
 */
export function normalizeRequestPayload({
  provider = PROVIDERS.ANTHROPIC,
  model = null,
  systemPrompt = '',
  messages = [],
  userPrompt = '',
  maxTokens = 1024,
  temperature = 0.2,
  stream = true,
  thinkingBudget = 0,
  promptCaching = true,
}) {
  const p = String(provider).toLowerCase();
  const providerMeta = DEFAULT_PROVIDER_CONFIGS[p] || DEFAULT_PROVIDER_CONFIGS[PROVIDERS.CUSTOM];
  const targetModel = model || providerMeta.defaultModel;

  // Build uniform message list
  const normalizedMessages = [];
  if (Array.isArray(messages) && messages.length > 0) {
    for (const m of messages) {
      if (m && typeof m === 'object' && m.content) {
        normalizedMessages.push({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: String(m.content),
        });
      }
    }
  } else if (userPrompt) {
    normalizedMessages.push({
      role: 'user',
      content: String(userPrompt),
    });
  }

  // 1. Anthropic Messages API format
  if (p === PROVIDERS.ANTHROPIC) {
    const body = {
      model: targetModel,
      max_tokens: thinkingBudget > 0 ? Math.max(maxTokens, thinkingBudget + 1024) : maxTokens,
      messages: normalizedMessages,
      stream: Boolean(stream),
    };

    if (systemPrompt) {
      if (promptCaching) {
        body.system = [
          {
            type: 'text',
            text: systemPrompt,
            cache_control: { type: 'ephemeral' },
          },
        ];
      } else {
        body.system = systemPrompt;
      }
    }

    if (thinkingBudget > 0 && providerMeta.supportsThinking) {
      body.thinking = {
        type: 'enabled',
        budget_tokens: Math.min(Math.max(thinkingBudget, 1024), 32000),
      };
      // When thinking is enabled, temperature must be set to 1.0 or omitted in Claude 3.7
      body.temperature = 1.0;
    } else {
      body.temperature = temperature;
    }

    return {
      endpoint: providerMeta.endpoint,
      method: 'POST',
      body,
    };
  }

  // 2. Ollama format (/api/chat)
  if (p === PROVIDERS.OLLAMA) {
    const ollamaMessages = [];
    if (systemPrompt) {
      ollamaMessages.push({ role: 'system', content: systemPrompt });
    }
    ollamaMessages.push(...normalizedMessages);

    return {
      endpoint: providerMeta.endpoint,
      method: 'POST',
      body: {
        model: targetModel,
        messages: ollamaMessages,
        stream: Boolean(stream),
        options: {
          temperature,
          num_predict: maxTokens,
        },
      },
    };
  }

  // 3. OpenAI, LiteLLM & Custom OpenAI-compatible format
  const chatMessages = [];
  if (systemPrompt) {
    chatMessages.push({ role: 'system', content: systemPrompt });
  }
  chatMessages.push(...normalizedMessages);

  const body = {
    model: targetModel,
    messages: chatMessages,
    max_tokens: maxTokens,
    temperature,
    stream: Boolean(stream),
  };

  // LiteLLM passthrough options
  if (p === PROVIDERS.LITELLM) {
    body.drop_params = true;
    if (thinkingBudget > 0) {
      body.thinking = { type: 'enabled', budget_tokens: thinkingBudget };
    }
  }

  return {
    endpoint: providerMeta.endpoint,
    method: 'POST',
    body,
  };
}

// ============================================================================
// 7. DIRECT STREAMING RESPONSE HANDLER (SSE)
// ============================================================================

export class CircuitBreakerError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'CircuitBreakerError';
    this.details = details;
  }
}

/**
 * Streams model responses via Server-Sent Events (SSE) or NDJSON.
 * Enforces zero token markup, per-execution spend limits, and runaway circuit breakers.
 */
export async function streamModelResponse({
  provider = PROVIDERS.ANTHROPIC,
  config = {},
  apiKey = null,
  payload = null,
  onChunk = () => {},
  onError = () => {},
  onDone = () => {},
  signal = null,
}) {
  const p = String(provider).toLowerCase();
  const providerMeta = DEFAULT_PROVIDER_CONFIGS[p] || DEFAULT_PROVIDER_CONFIGS[PROVIDERS.CUSTOM];
  const baseUrl = (config.baseUrl || providerMeta.baseUrl).replace(/\/+$/, '');
  const finalApiKey = apiKey || (await getApiKey(p));

  const normalized = payload || normalizeRequestPayload({ provider: p, ...config });
  const targetUrl = `${baseUrl}${normalized.endpoint}`;

  const headers = {
    'Content-Type': 'application/json',
    ...(providerMeta.extraHeaders || {}),
    ...(config.customHeaders || {}),
  };

  if (providerMeta.authHeader && finalApiKey) {
    headers[providerMeta.authHeader] = `${providerMeta.authPrefix || ''}${finalApiKey}`;
  }

  const spendLimits = config.spendLimits || loadByokConfig().spendLimits;
  let accumulatedTokens = 0;
  let estimatedCost = 0.0;
  let accumulatedText = '';
  let accumulatedThinking = '';
  let modelUsed = normalized.body?.model || providerMeta.defaultModel;

  const pricing = MODEL_PRICING_TABLE[modelUsed] || MODEL_PRICING_TABLE.default;

  try {
    const res = await fetch(targetUrl, {
      method: normalized.method || 'POST',
      headers,
      body: JSON.stringify(normalized.body),
      signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Provider HTTP ${res.status} [${res.statusText}]: ${errText.slice(0, 200)}`);
    }

    if (!res.body) {
      throw new Error('Response body stream is not available in current environment.');
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || ''; // keep the trailing partial line

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        let deltaText = '';
        let deltaThinking = '';
        let chunkUsage = null;

        // Anthropic SSE Events
        if (p === PROVIDERS.ANTHROPIC) {
          if (trimmed.startsWith('data: ')) {
            const dataStr = trimmed.slice(6).trim();
            if (dataStr === '[DONE]') continue;
            try {
              const evt = JSON.parse(dataStr);
              if (evt.type === 'message_start' && evt.message) {
                modelUsed = evt.message.model || modelUsed;
                if (evt.message.usage) chunkUsage = evt.message.usage;
              } else if (evt.type === 'content_block_delta') {
                if (evt.delta?.type === 'text_delta') {
                  deltaText = evt.delta.text || '';
                } else if (evt.delta?.type === 'thinking_delta') {
                  deltaThinking = evt.delta.thinking || '';
                }
              } else if (evt.type === 'message_delta') {
                if (evt.usage) chunkUsage = evt.usage;
              }
            } catch {
              // Ignore partial JSON parse error
            }
          }
        } else if (p === PROVIDERS.OLLAMA) {
          // Ollama NDJSON format
          try {
            const evt = JSON.parse(trimmed);
            if (evt.message?.content) deltaText = evt.message.content;
            if (evt.model) modelUsed = evt.model;
            if (evt.eval_count) {
              accumulatedTokens = evt.eval_count;
            }
          } catch {
            // Ignore partial NDJSON error
          }
        } else {
          // OpenAI, LiteLLM & Custom SSE
          if (trimmed.startsWith('data: ')) {
            const dataStr = trimmed.slice(6).trim();
            if (dataStr === '[DONE]') continue;
            try {
              const evt = JSON.parse(dataStr);
              deltaText = evt.choices?.[0]?.delta?.content || '';
              if (evt.model) modelUsed = evt.model;
              if (evt.usage) chunkUsage = evt.usage;
            } catch {
              // Ignore partial JSON parse error
            }
          }
        }

        if (deltaText || deltaThinking) {
          accumulatedText += deltaText;
          accumulatedThinking += deltaThinking;

          // Estimate token count (~4 characters per token heuristic if usage not emitted in stream)
          const approximateDeltaTokens = Math.max(1, Math.ceil((deltaText.length + deltaThinking.length) / 4));
          accumulatedTokens += approximateDeltaTokens;

          estimatedCost = (accumulatedTokens / 1_000_000) * pricing.output;

          // Circuit Breaker: Check runaway spend & token limiters
          if (spendLimits.hardRunawayAbort) {
            if (accumulatedTokens > spendLimits.maxTokensPerRun) {
              reader.cancel();
              throw new CircuitBreakerError(
                `Runaway token limit exceeded: ${accumulatedTokens} tokens generated (limit: ${spendLimits.maxTokensPerRun}). Halted by circuit breaker.`,
                { tokens: accumulatedTokens, limit: spendLimits.maxTokensPerRun }
              );
            }
            if (estimatedCost > spendLimits.maxCostPerExecution) {
              reader.cancel();
              throw new CircuitBreakerError(
                `Runaway execution cost exceeded: $${estimatedCost.toFixed(4)} (limit: $${spendLimits.maxCostPerExecution.toFixed(2)}). Halted by circuit breaker.`,
                { cost: estimatedCost, limit: spendLimits.maxCostPerExecution }
              );
            }
          }

          onChunk({
            deltaText,
            deltaThinking,
            accumulatedText,
            accumulatedThinking,
            tokensEstimate: accumulatedTokens,
            costEstimateUsd: estimatedCost,
            model: modelUsed,
          });
        }

        if (chunkUsage?.output_tokens) {
          accumulatedTokens = chunkUsage.output_tokens;
        }
      }
    }

    const completionResult = {
      fullText: accumulatedText,
      fullThinking: accumulatedThinking,
      tokensUsed: accumulatedTokens,
      costEstimateUsd: estimatedCost,
      modelUsed,
      provider: p,
      completedAt: new Date().toISOString(),
    };

    onDone(completionResult);
    return completionResult;
  } catch (err) {
    onError(err);
    throw err;
  }
}

// ============================================================================
// 8. NON-STREAMING EXECUTION FALLBACK
// ============================================================================

export async function executeModelRequest({
  provider = PROVIDERS.ANTHROPIC,
  config = {},
  apiKey = null,
  payload = null,
  signal = null,
}) {
  let result = null;
  await streamModelResponse({
    provider,
    config: { ...config, stream: false },
    apiKey,
    payload,
    onDone: (res) => {
      result = res;
    },
    signal,
  });
  return result;
}

// ============================================================================
// 9. CONNECTION PING & HEALTH-CHECK UTILITY
// ============================================================================

/**
 * Pings a provider endpoint with the active or provided API key.
 * Verifies endpoint connectivity, authentication, and round-trip latency.
 */
export async function pingProvider(providerId, customConfig = {}, apiKeyOverride = null) {
  const p = String(providerId || '').toLowerCase();
  const providerMeta = DEFAULT_PROVIDER_CONFIGS[p] || DEFAULT_PROVIDER_CONFIGS[PROVIDERS.CUSTOM];
  const baseUrl = (customConfig.baseUrl || providerMeta.baseUrl).replace(/\/+$/, '');
  const key = apiKeyOverride || (await getApiKey(p));

  const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();

  try {
    if (p === PROVIDERS.OLLAMA) {
      // Test Ollama tags endpoint
      const res = await fetch(`${baseUrl}/api/tags`, { method: 'GET' });
      const latencyMs = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startTime);
      if (!res.ok) {
        return {
          ok: false,
          status: res.status,
          latencyMs,
          message: `Ollama service unreachable (HTTP ${res.status})`,
        };
      }
      const data = await res.json().catch(() => ({}));
      const modelCount = data.models?.length || 0;
      return {
        ok: true,
        status: res.status,
        latencyMs,
        message: `Ollama online (${modelCount} local model${modelCount === 1 ? '' : 's'} available)`,
        models: (data.models || []).map((m) => m.name),
      };
    }

    if (p === PROVIDERS.ANTHROPIC) {
      if (!key) {
        return {
          ok: false,
          status: 401,
          latencyMs: 0,
          message: 'Missing Anthropic API key.',
        };
      }
      // Issue a minimal token ping (max_tokens: 1)
      const res = await fetch(`${baseUrl}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: customConfig.model || providerMeta.defaultModel,
          max_tokens: 1,
          messages: [{ role: 'user', content: 'ping' }],
        }),
      });
      const latencyMs = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startTime);
      if (res.ok) {
        return {
          ok: true,
          status: res.status,
          latencyMs,
          message: 'Anthropic Direct connection verified.',
        };
      }
      const errText = await res.text().catch(() => '');
      return {
        ok: false,
        status: res.status,
        latencyMs,
        message: `Anthropic error (HTTP ${res.status}): ${errText.slice(0, 100)}`,
      };
    }

    // OpenAI, LiteLLM or Custom
    if (!key && p !== PROVIDERS.CUSTOM) {
      return {
        ok: false,
        status: 401,
        latencyMs: 0,
        message: `Missing API key for ${providerMeta.name}.`,
      };
    }

    const testUrl = `${baseUrl}/models`;
    const headers = {
      'Content-Type': 'application/json',
    };
    if (key) {
      headers.Authorization = `Bearer ${key}`;
    }

    const res = await fetch(testUrl, { method: 'GET', headers });
    const latencyMs = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startTime);

    if (res.ok) {
      return {
        ok: true,
        status: res.status,
        latencyMs,
        message: `${providerMeta.name} endpoint online and authorized.`,
      };
    }

    // If /models is forbidden or unsupported on proxy, fallback to minimal chat completion
    const fallbackRes = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: customConfig.model || providerMeta.defaultModel,
        max_tokens: 1,
        messages: [{ role: 'user', content: 'ping' }],
      }),
    });
    const fallbackLatency = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startTime);
    if (fallbackRes.ok) {
      return {
        ok: true,
        status: fallbackRes.status,
        latencyMs: fallbackLatency,
        message: `${providerMeta.name} verified via chat ping.`,
      };
    }

    const errText = await fallbackRes.text().catch(() => '');
    return {
      ok: false,
      status: fallbackRes.status,
      latencyMs: fallbackLatency,
      message: `${providerMeta.name} error (HTTP ${fallbackRes.status}): ${errText.slice(0, 100)}`,
    };
  } catch (err) {
    const latencyMs = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startTime);
    return {
      ok: false,
      status: 0,
      latencyMs,
      message: `Network failure or CORS restriction: ${err.message}`,
    };
  }
}

// ============================================================================
// 10. HOSTED MODE SPEND TRACKING & CREDIT METERING
// ============================================================================

export const HOSTED_TIERS = {
  COMMUNITY_BYOK: {
    id: 'community_byok',
    name: 'Community BYOK',
    priceMonthlyUsd: 0,
    creditsIncluded: 0,
    sandboxIsolation: 'local_process',
    markupRate: 0.0,
    features: ['Zero-retention client keys', 'Direct provider streaming', 'Local MCP bridge'],
  },
  PRO_MANAGED: {
    id: 'pro_managed',
    name: 'Pro Managed Sandbox',
    priceMonthlyUsd: 49,
    creditsIncluded: 10000, // 10,000 credits = $100 value
    sandboxIsolation: 'ephemeral_docker_gvisor',
    markupRate: 0.1, // 10% infrastructure buffer
    features: ['gVisor isolated execution', 'Automated PR runner', 'Stripe metered refills', 'Hard spend circuit breakers'],
  },
  ENTERPRISE_AIRGAPPED: {
    id: 'enterprise_airgapped',
    name: 'Enterprise Air-Gapped',
    priceMonthlyUsd: 499,
    creditsIncluded: 100000,
    sandboxIsolation: 'dedicated_vpc_microvm',
    markupRate: 0.05,
    features: ['On-premise appliance', 'SAML SSO & audit trail', 'Custom vLLM routing', '99.99% uptime SLA'],
  },
};

export function getDefaultHostedWallet() {
  return {
    balanceCredits: 5000, // 5,000 initial credits ($50 value)
    totalSpentUsd: 0.0,
    totalTokensConsumed: 0,
    currentTier: 'pro_managed',
    transactions: [],
  };
}

export function loadHostedWallet() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return getDefaultHostedWallet();
    }
    const raw = window.localStorage.getItem(HOSTED_WALLET_STORAGE_KEY);
    if (!raw) return getDefaultHostedWallet();
    return { ...getDefaultHostedWallet(), ...JSON.parse(raw) };
  } catch {
    return getDefaultHostedWallet();
  }
}

export function saveHostedWallet(wallet) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(HOSTED_WALLET_STORAGE_KEY, JSON.stringify(wallet));
    }
  } catch {
    // Ignore quota error
  }
  return wallet;
}

/**
 * Calculates raw token cost in USD based on model pricing table.
 */
export function calculateTokenCost(modelId, { inputTokens = 0, outputTokens = 0, cacheWriteTokens = 0, cacheReadTokens = 0 }) {
  const rates = MODEL_PRICING_TABLE[modelId] || MODEL_PRICING_TABLE.default;
  const inputCost = (inputTokens / 1_000_000) * rates.input;
  const outputCost = (outputTokens / 1_000_000) * rates.output;
  const cacheWriteCost = (cacheWriteTokens / 1_000_000) * (rates.cacheWrite || 0);
  const cacheReadCost = (cacheReadTokens / 1_000_000) * (rates.cacheRead || 0);
  return inputCost + outputCost + cacheWriteCost + cacheReadCost;
}

/**
 * Deducts hosted usage credits (1 credit = $0.01 USD).
 */
export function deductHostedCredits({
  tokensUsed = 0,
  modelId = 'claude-3-7-sonnet-20250219',
  executionId = null,
  description = 'Agent task execution',
}) {
  const wallet = loadHostedWallet();
  const tier = HOSTED_TIERS.PRO_MANAGED;
  const rawCostUsd = calculateTokenCost(modelId, { outputTokens: tokensUsed });
  const markedUpCostUsd = rawCostUsd * (1 + tier.markupRate);

  // Convert USD to credits (1 credit = $0.01 USD)
  const creditsToDeduct = Math.max(1, Math.ceil(markedUpCostUsd * 100));

  wallet.balanceCredits = Math.max(0, wallet.balanceCredits - creditsToDeduct);
  wallet.totalSpentUsd += markedUpCostUsd;
  wallet.totalTokensConsumed += tokensUsed;

  const transaction = {
    id: executionId || `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    tokensUsed,
    modelId,
    costUsd: markedUpCostUsd,
    creditsDeducted: creditsToDeduct,
    remainingCredits: wallet.balanceCredits,
    description,
  };

  wallet.transactions = [transaction, ...(wallet.transactions || [])].slice(0, 50);
  saveHostedWallet(wallet);

  return {
    success: wallet.balanceCredits > 0,
    creditsDeducted: creditsToDeduct,
    remainingCredits: wallet.balanceCredits,
    costUsd: markedUpCostUsd,
    transaction,
  };
}

export function resetHostedWallet() {
  const fresh = getDefaultHostedWallet();
  saveHostedWallet(fresh);
  return fresh;
}
