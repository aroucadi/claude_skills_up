import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon, Volume2, VolumeX, Zap, Play, Pause, RotateCcw, Crosshair, PackageCheck, Sparkles, Key } from 'lucide-react';
import { computeSystemMaturity } from './HarnessCoreSVG.jsx';

export default function CommandBar({
  venture,
  activeFrame,
  onSelectFrame,
  theme,
  onToggleTheme,
  audio,
  onToggleAudio,
  blitzMode,
  onToggleBlitzMode,
  onOpenShipKit,
  onOpenKeyModal,
  onRestartOnboarding,
  extraFrames = [
    { id: 'module-c', label: 'Mod C // Infra', title: 'North Star C: Open-Source & Agentic Infrastructure' },
  ],
  competencySummary,
}) {
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [ateliersOpen, setAteliersOpen] = useState(false);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const maturity = computeSystemMaturity(competencySummary);

  useEffect(() => {
    if (!timerRunning) return undefined;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const navItems = [
    { id: 'landing', label: '01 Charter', keyHint: '1' },
    { id: 'flowchart', label: '02 Stack Map', keyHint: '2' },
    { id: 'workbench', label: '03 Workbench', keyHint: '3' },
    { id: 'module-cert', label: '★ CCAR Studio', keyHint: 'C', title: 'Anthropic Claude Architect Certification Hub (CCAR-F & CCAR-P)' },
    { id: 'resumption', label: '04 Ledger', keyHint: '4' },
  ];

  return (
    <div className="command-bar-wrap">
      <header className="command-bar" role="banner">
        <button
          type="button"
          className="brand-plate"
          onClick={() => onSelectFrame('landing')}
          title="Return to Charter Sheet (Key 1)"
        >
          <div className="brand-reticle" aria-hidden="true">
            <Crosshair size={18} strokeWidth={2.2} />
          </div>
          <div>
            <div className="brand-title">FOUNDRY // FIELD MANUAL v2.1</div>
            <div className="brand-venture-readout">
              <span className={`soul-dot ${maturity.evidencedStages > 0 ? 'is-alive' : ''}`} />
              <strong>{venture}</strong>
              <span style={{ opacity: 0.75 }}>({maturity.version})</span>
            </div>
          </div>
        </button>

        <nav className="nav-rail" aria-label="Primary Workspace Switcher">
          {navItems.map((item) => {
            const isActive = activeFrame === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-tab ${isActive ? 'active' : ''}`}
                onClick={() => onSelectFrame(item.id)}
                title={item.title || undefined}
              >
                {isActive && (
                  <motion.span
                    layoutId="command-nav-pill"
                    className="nav-tab-active-bg"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="nav-tab-label">
                  <span>{item.label}</span>
                  {item.keyHint && <span className="nav-hotkey">{item.keyHint}</span>}
                </span>
              </button>
            );
          })}

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className={`nav-tab ${['module-e', 'module-b', 'module-c'].includes(activeFrame) ? 'active' : ''}`}
              onClick={() => setAteliersOpen((o) => !o)}
              title="Specialized Extension Ateliers (Gov, Micro-SaaS, Infra)"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <span>Ateliers ▾</span>
            </button>
            {ateliersOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: 0,
                  background: 'var(--surface-1)',
                  border: '1px solid var(--border-strong)',
                  borderRadius: 6,
                  boxShadow: 'var(--card-shadow)',
                  padding: '6px',
                  zIndex: 100,
                  minWidth: 160,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <button
                  type="button"
                  className={`nav-tab ${activeFrame === 'module-e' ? 'active' : ''}`}
                  onClick={() => { onSelectFrame('module-e'); setAteliersOpen(false); }}
                  style={{ textAlign: 'left', width: '100%', padding: '6px 12px' }}
                >
                  Mod E // Gov
                </button>
                <button
                  type="button"
                  className={`nav-tab ${activeFrame === 'module-b' ? 'active' : ''}`}
                  onClick={() => { onSelectFrame('module-b'); setAteliersOpen(false); }}
                  style={{ textAlign: 'left', width: '100%', padding: '6px 12px' }}
                >
                  Mod B // SaaS
                </button>
                <button
                  type="button"
                  className={`nav-tab ${activeFrame === 'module-c' ? 'active' : ''}`}
                  onClick={() => { onSelectFrame('module-c'); setAteliersOpen(false); }}
                  style={{ textAlign: 'left', width: '100%', padding: '6px 12px' }}
                >
                  Mod C // Infra
                </button>
              </div>
            )}
          </div>
        </nav>

        <div className="utility-cluster">
          {onRestartOnboarding && (
            <button
              type="button"
              onClick={onRestartOnboarding}
              title="Restart 3-step First-Run Guided Experience"
              className="btn-utility-pill"
              style={{ borderColor: 'var(--accent-border)', color: 'var(--accent)' }}
            >
              <Sparkles size={13} />
              <span>Tour</span>
            </button>
          )}

          {onOpenShipKit && (
            <button
              type="button"
              onClick={onOpenShipKit}
              title="Inspect and export your assembled .claude + evals harness repository"
              className="btn-utility-pill"
              style={{ borderColor: 'var(--accent-border)', color: 'var(--accent)' }}
            >
              <PackageCheck size={13} />
              <span>Ship Kit</span>
            </button>
          )}

          {onOpenKeyModal && (
            <button
              type="button"
              onClick={onOpenKeyModal}
              title="Configure AI Model API Keys (Anthropic / OpenAI / Ollama)"
              className="btn-utility-pill"
              style={{ borderColor: 'var(--accent-border)', color: 'var(--brand-accent, #3b82f6)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
            >
              <Key size={13} />
              <span>Keys</span>
            </button>
          )}

          {onToggleBlitzMode && (
            <button
              type="button"
              onClick={onToggleBlitzMode}
              title="Toggle Blitz Scan (condensed view) vs Deep Flow"
              className={`btn-utility-pill ${blitzMode ? 'is-accent' : ''}`}
            >
              <Zap size={13} />
              <span>{blitzMode ? 'BLITZ SCAN' : 'DEEP FLOW'}</span>
            </button>
          )}

          <div className="timer-module" title="25-Minute Focus Sprint Timer (UI Time-Box)">
            <span>
              {mins}:{secs}
            </span>
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              aria-label={timerRunning ? 'Pause sprint timer' : 'Start sprint timer'}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: timerRunning ? 'var(--accent)' : 'var(--text-main)',
                display: 'inline-flex',
                padding: '2px',
              }}
            >
              {timerRunning ? <Pause size={12} /> : <Play size={12} />}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setSecondsLeft(25 * 60);
              }}
              aria-label="Reset sprint timer"
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-muted)',
                display: 'inline-flex',
                padding: '2px',
              }}
            >
              <RotateCcw size={12} />
            </button>
          </div>

          <button
            type="button"
            className="btn-icon-square"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to Luminous Architectural Studio (Daylight)' : 'Switch to Dark Slate Theme'}
            aria-label="Toggle Light or Dark Theme"
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <button
            type="button"
            className="btn-icon-square"
            onClick={onToggleAudio}
            title={audio ? 'Mute tactile audio feedback' : 'Enable tactile audio feedback'}
            aria-label="Toggle Audio Feedback"
          >
            {audio ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
        </div>

        {/* Mobile Tools Drawer Trigger (< 640px) */}
        <div className="mobile-tools-wrap">
          <button
            type="button"
            className="btn-utility-pill mobile-tools-btn"
            onClick={() => setToolsMenuOpen((o) => !o)}
            title="Toggle utility controls"
            aria-label="Toggle utility controls"
            style={{ borderColor: 'var(--accent-border)', color: 'var(--accent)' }}
          >
            <Sparkles size={13} />
            <span>Tools ▾</span>
          </button>
          {toolsMenuOpen && (
            <div className="mobile-tools-dropdown">
              {onRestartOnboarding && (
                <button
                  type="button"
                  onClick={() => {
                    onRestartOnboarding();
                    setToolsMenuOpen(false);
                  }}
                  className="mobile-tools-item"
                >
                  <Sparkles size={13} /> Guided Tour
                </button>
              )}
              {onOpenShipKit && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenShipKit();
                    setToolsMenuOpen(false);
                  }}
                  className="mobile-tools-item"
                >
                  <PackageCheck size={13} /> Ship Kit Export
                </button>
              )}
              {onOpenKeyModal && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenKeyModal();
                    setToolsMenuOpen(false);
                  }}
                  className="mobile-tools-item"
                >
                  <Key size={13} /> Model Keys (BYOK)
                </button>
              )}
              {onToggleBlitzMode && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleBlitzMode();
                    setToolsMenuOpen(false);
                  }}
                  className="mobile-tools-item"
                >
                  <Zap size={13} /> {blitzMode ? 'Switch to Deep Flow' : 'Switch to Blitz Scan'}
                </button>
              )}
              <div className="mobile-tools-row">
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="mobile-tools-item"
                  style={{ flex: 1 }}
                >
                  {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />} {theme === 'dark' ? 'Light' : 'Dark'}
                </button>
                <button
                  type="button"
                  onClick={onToggleAudio}
                  className="mobile-tools-item"
                  style={{ flex: 1 }}
                >
                  {audio ? <Volume2 size={13} /> : <VolumeX size={13} />} {audio ? 'Audio On' : 'Muted'}
                </button>
              </div>
            </div>
          )}
        </div>
      </header>
    </div>
  );
}
