import React, { useState, useEffect } from 'react';
import {
  X,
  Key,
  Shield,
  CheckCircle2,
  AlertTriangle,
  Server,
  Cpu,
  Eye,
  EyeOff,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import {
  PROVIDERS,
  STORAGE_TYPES,
  RUNTIME_MODES,
  DEFAULT_PROVIDER_CONFIGS,
  loadByokConfig,
  saveByokConfig,
  setApiKey,
  getApiKey,
  hasApiKey,
  pingProvider,
} from '../utils/byokClient.js';
import { playSound } from './AudioSynth.js';

export default function KeySettingsModal({ isOpen, onClose }) {
  const [config, setConfig] = useState(() => loadByokConfig());
  const [selectedProvider, setSelectedProvider] = useState(() => loadByokConfig().provider || PROVIDERS.ANTHROPIC);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [pingStatus, setPingStatus] = useState(null); // { success: bool, message: string }
  const [isTesting, setIsTesting] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);

    // Load active key for current provider
    getApiKey(selectedProvider).then((k) => {
      setApiKeyInput(k || '');
    });

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedProvider, onClose]);

  if (!isOpen) return null;

  const handleProviderChange = async (provider) => {
    setSelectedProvider(provider);
    setPingStatus(null);
    setSaveSuccess(false);
    playSound('click');
    const existing = await getApiKey(provider);
    setApiKeyInput(existing || '');
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setPingStatus(null);
    try {
      if (apiKeyInput.trim()) {
        await setApiKey(selectedProvider, apiKeyInput.trim(), STORAGE_TYPES.MEMORY);
      }
      const res = await pingProvider(selectedProvider);
      if (res.success) {
        setPingStatus({ success: true, message: `Connected to ${res.model} (${res.latencyMs}ms)` });
        playSound('success');
      } else {
        setPingStatus({ success: false, message: res.error || 'Connection failed' });
        playSound('failure');
      }
    } catch (err) {
      setPingStatus({ success: false, message: err.message || 'Ping failed' });
      playSound('failure');
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = async () => {
    if (apiKeyInput.trim()) {
      await setApiKey(selectedProvider, apiKeyInput.trim(), STORAGE_TYPES.SESSION);
    }
    saveByokConfig({
      provider: selectedProvider,
      baseUrl: DEFAULT_PROVIDER_CONFIGS[selectedProvider]?.baseUrl || config.baseUrl,
      model: DEFAULT_PROVIDER_CONFIGS[selectedProvider]?.defaultModel || config.model,
    });
    setSaveSuccess(true);
    playSound('relay');
    setTimeout(() => {
      onClose?.();
    }, 600);
  };

  const providerList = [
    {
      id: PROVIDERS.ANTHROPIC,
      name: 'Anthropic Direct',
      model: 'Claude 3.7 Sonnet',
      badge: 'Recommended',
      badgeColor: 'var(--brand-accent)',
      requiresKey: true,
      docsUrl: 'https://console.anthropic.com/settings/keys',
    },
    {
      id: PROVIDERS.OPENAI,
      name: 'OpenAI Direct',
      model: 'GPT-4o / o3-mini',
      badge: 'Popular',
      badgeColor: 'var(--status-pass-fg)',
      requiresKey: true,
      docsUrl: 'https://platform.openai.com/api-keys',
    },
    {
      id: PROVIDERS.OLLAMA,
      name: 'Ollama Local Sovereign',
      model: 'llama3.2 / deepseek-r1',
      badge: 'Free & Offline',
      badgeColor: '#10b981',
      requiresKey: false,
      endpoint: 'http://localhost:11434',
    },
    {
      id: PROVIDERS.LITELLM,
      name: 'LiteLLM Gateway',
      model: 'Custom Proxy',
      badge: 'Enterprise',
      badgeColor: '#8b5cf6',
      requiresKey: true,
      endpoint: 'http://localhost:4000',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className="card-surface"
        style={{
          width: '100%',
          maxWidth: '560px',
          borderRadius: '12px',
          boxShadow: '0 24px 48px -12px rgba(0, 0, 0, 0.4)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '90vh',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-secondary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Key size={20} style={{ color: 'var(--brand-accent)' }} />
            <div>
              <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>
                Bring Your Own Key (BYOK) & Model Setup
              </h2>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Zero retention: keys stored strictly in volatile memory or encrypted session
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-icon"
            style={{ cursor: 'pointer', padding: '6px', borderRadius: '6px' }}
            title="Close (Esc)"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Free Simulation Notice */}
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '8px',
              background: 'rgba(16, 185, 129, 0.08)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
            }}
          >
            <CheckCircle2 size={18} style={{ color: '#10b981', flexShrink: 0, marginTop: '2px' }} />
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              <strong>100% Free Simulated Mode Active:</strong> All 6 certification labs, code verifiers, and
              cryptographic receipts run client-side without any API key. Live keys are only needed if you want live
              generative model testing.
            </div>
          </div>

          {/* Provider Selection */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)' }}>
              Select AI Model Provider:
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
              {providerList.map((p) => {
                const isSelected = selectedProvider === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleProviderChange(p.id)}
                    style={{
                      padding: '12px',
                      borderRadius: '8px',
                      textAlign: 'left',
                      border: isSelected ? '2px solid var(--brand-accent)' : '1px solid var(--border-subtle)',
                      background: isSelected ? 'var(--bg-active, rgba(59, 130, 246, 0.08))' : 'var(--bg-primary)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>{p.name}</span>
                      <span
                        style={{
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          padding: '2px 6px',
                          borderRadius: '4px',
                          background: 'rgba(255, 255, 255, 0.08)',
                          color: p.badgeColor,
                        }}
                      >
                        {p.badge}
                      </span>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.model}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* API Key Input */}
          {selectedProvider !== PROVIDERS.OLLAMA ? (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {selectedProvider === PROVIDERS.ANTHROPIC ? 'Anthropic API Key' : 'API Key'}:
                </label>
                {selectedProvider === PROVIDERS.ANTHROPIC && (
                  <a
                    href="https://console.anthropic.com/settings/keys"
                    target="_blank"
                    rel="noreferrer"
                    style={{ fontSize: '0.75rem', color: 'var(--brand-accent)', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                  >
                    Get Key <ExternalLink size={12} />
                  </a>
                )}
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  type={showKey ? 'text' : 'password'}
                  placeholder={
                    selectedProvider === PROVIDERS.ANTHROPIC
                      ? 'sk-ant-api03-...'
                      : 'sk-...'
                  }
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 40px 10px 12px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-primary)',
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-code)',
                    fontSize: '0.85rem',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-muted)',
                  }}
                  title={showKey ? 'Hide key' : 'Show key'}
                >
                  {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                Tip: You can also define <code>VITE_ANTHROPIC_API_KEY</code> in a local <code>.env</code> file.
              </span>
            </div>
          ) : (
            <div
              style={{
                padding: '12px',
                borderRadius: '6px',
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.8rem',
              }}
            >
              <span style={{ fontWeight: 700, display: 'block', marginBottom: '4px' }}>Ollama Local Endpoint:</span>
              <code>http://localhost:11434</code>
              <p style={{ margin: '6px 0 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                No API key required. Make sure Ollama is running locally (<code>ollama serve</code>).
              </p>
            </div>
          )}

          {/* Test Status Feedback */}
          {pingStatus && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: '6px',
                background: pingStatus.success ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                border: pingStatus.success ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(239, 68, 68, 0.3)',
                fontSize: '0.8rem',
                color: pingStatus.success ? '#10b981' : '#ef4444',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              {pingStatus.success ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
              <span>{pingStatus.message}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '14px 20px',
            borderTop: '1px solid var(--border-subtle)',
            background: 'var(--bg-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <button
            type="button"
            onClick={handleTestConnection}
            disabled={isTesting}
            className="btn-secondary-instrument"
            style={{ padding: '8px 14px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCw size={14} className={isTesting ? 'spin' : ''} />
            <span>{isTesting ? 'Testing...' : 'Test Connection'}</span>
          </button>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary-instrument"
              style={{ padding: '8px 14px', fontSize: '0.8rem' }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="btn-primary-instrument"
              style={{ padding: '8px 18px', fontSize: '0.8rem', fontWeight: 700 }}
            >
              {saveSuccess ? '✓ Saved!' : 'Save & Use'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
