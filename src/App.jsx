import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'framer-motion';
import CommandBar from './components/CommandBar.jsx';
import LandingFrame from './components/LandingFrame.jsx';
import OnboardingGateway from './components/OnboardingGateway.jsx';

// Lazy-loaded heavy modules for optimized bundle splitting (< 500 kB target)
const FlowchartFrame = lazy(() => import('./components/FlowchartFrame.jsx'));
const WorkbenchFrame = lazy(() => import('./components/WorkbenchFrame.jsx'));
const ResumptionFrame = lazy(() => import('./components/ResumptionFrame.jsx'));
const ModuleEConsultancyFrame = lazy(() => import('./components/ModuleEConsultancyFrame.jsx'));
const ModuleBMicroSaasFrame = lazy(() => import('./components/ModuleBMicroSaasFrame.jsx'));
const ModuleCOpenSourceFrame = lazy(() => import('./components/ModuleCOpenSourceFrame.jsx'));
const AnthropicCertStudio = lazy(() => import('./components/AnthropicCertStudio.jsx'));
const ShipRepoModal = lazy(() => import('./components/ShipRepoModal.jsx'));
import KeySettingsModal from './components/KeySettingsModal.jsx';
import { computeSystemMaturity } from './components/HarnessCoreSVG.jsx';
import { playSound, setAudioEnabled } from './components/AudioSynth.js';
import { safeStorageGetItem, safeStorageSetItem } from './utils/safeStorage.js';
import {
  loadCompetencyState,
  markStageSeen,
  markStageAttempted,
  getStageSummaryMap,
} from './utils/competencyStore.js';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    if (typeof console !== 'undefined' && console.error) {
      console.error('[FOUNDRY_ERROR_BOUNDARY]', error, errorInfo);
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', padding: '32px', textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--status-fail-fg)', marginBottom: '8px' }}>
            Architectural Simulator Interlock Tripped
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '24px', maxWidth: '480px' }}>
            An unexpected exception halted frame execution. State has been isolated to prevent corruption.
          </p>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              className="btn-primary-instrument"
              style={{ padding: '8px 18px', cursor: 'pointer' }}
            >
              Reset Frame State
            </button>
            <button
              onClick={() => { if (typeof window !== 'undefined') window.location.reload(); }}
              className="btn-secondary-instrument"
              style={{ padding: '8px 18px', cursor: 'pointer' }}
            >
              Reload Studio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [venture, setVenture] = useState('Sentinel RFP Bid Auditor');
  const [activeFrame, setActiveFrame] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const track = params.get('track');
      if (track === 'cert' || track === 'ccar') return 'module-cert';
      const frame = params.get('frame');
      if (frame) return frame;
    }
    return 'module-cert';
  });
  const [activeStageId, setActiveStageId] = useState(5);
  const [onboardingCompleted, setOnboardingCompleted] = useState(() => {
    if (typeof window !== 'undefined') {
      return safeStorageGetItem('localStorage', 'foundry_onboarding_completed') === 'true';
    }
    return false;
  });
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return safeStorageGetItem('localStorage', 'field_manual_theme') || 'light';
    }
    return 'light';
  });
  const [audio, setAudio] = useState(true);
  const [blitzMode, setBlitzMode] = useState(false);
  const [showShipKit, setShowShipKit] = useState(false);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [competencyState, setCompetencyState] = useState(() => loadCompetencyState());
  const [soulToast, setSoulToast] = useState(null);
  const prevMaturityRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    if (typeof window !== 'undefined') {
      safeStorageSetItem('localStorage', 'field_manual_theme', theme);
    }
  }, [theme]);

  useEffect(() => {
    setAudioEnabled(audio);
  }, [audio]);

  useEffect(() => {
    if (activeFrame === 'workbench') {
      setCompetencyState((prev) => markStageSeen(prev, activeStageId));
    }
  }, [activeFrame, activeStageId]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) {
        return;
      }
      if (e.key === '1') {
        setActiveFrame('landing');
        playSound('click');
      }
      if (e.key === '2') {
        setActiveFrame('flowchart');
        playSound('click');
      }
      if (e.key === '3') {
        setActiveFrame('workbench');
        playSound('click');
      }
      if (e.key === '4') {
        setActiveFrame('resumption');
        playSound('click');
      }
      if (e.key === 'c' || e.key === 'C') {
        setActiveFrame('module-cert');
        playSound('click');
      }
      if (e.key === 'k' || e.key === 'K') {
        setShowKeyModal(true);
        playSound('click');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    playSound('click');
  };

  const handleToggleAudio = () => {
    setAudio((prev) => {
      const next = !prev;
      setAudioEnabled(next);
      if (next) playSound('seal');
      return next;
    });
  };

  const handleToggleBlitzMode = () => {
    setBlitzMode((prev) => !prev);
    playSound('click');
  };

  const handleOpenStage = (stageId) => {
    setActiveStageId(stageId);
    setActiveFrame('workbench');
    setCompetencyState((prev) => markStageSeen(prev, stageId));
    playSound('click');
  };

  const handleSimulatorInteract = (stageId) => {
    setCompetencyState((prev) => markStageAttempted(prev, stageId, 'browser_preview_simulator'));
  };

  const competencySummary = getStageSummaryMap(competencyState);
  const maturity = computeSystemMaturity(competencySummary);

  useEffect(() => {
    const currentCount = maturity.evidencedStages;
    const prevCount = prevMaturityRef.current;
    prevMaturityRef.current = currentCount;
    if (prevCount !== null && currentCount > prevCount) {
      setSoulToast(`${venture} evolved → ${maturity.version} (${maturity.label})`);
      const t = setTimeout(() => setSoulToast(null), 4200);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [maturity.evidencedStages, maturity.version, maturity.label, venture]);

  if (!onboardingCompleted) {
    return (
      <MotionConfig reducedMotion="user">
        <OnboardingGateway
          initialVenture={venture}
          onComplete={({ track, routeTarget, ventureName }) => {
            if (ventureName) setVenture(ventureName);
            if (routeTarget) {
              setActiveFrame(routeTarget);
              if (routeTarget === 'workbench') setActiveStageId(1);
            }
            setOnboardingCompleted(true);
          }}
          onSkip={() => {
            setOnboardingCompleted(true);
          }}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <CommandBar
          venture={venture}
          activeFrame={activeFrame}
          onSelectFrame={(frame) => {
            setActiveFrame(frame);
            playSound('click');
          }}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          audio={audio}
          onToggleAudio={handleToggleAudio}
          blitzMode={blitzMode}
          onToggleBlitzMode={handleToggleBlitzMode}
          onRestartOnboarding={() => {
            if (typeof window !== 'undefined') {
              localStorage.removeItem('foundry_onboarding_completed');
              sessionStorage.removeItem('foundry_onboarding_step');
            }
            setOnboardingCompleted(false);
          }}
          onOpenShipKit={() => {
            setShowShipKit(true);
            playSound('click');
          }}
          onOpenKeyModal={() => {
            setShowKeyModal(true);
            playSound('click');
          }}
          extraFrames={[
            { id: 'module-e', label: 'Mod E // Gov' },
            { id: 'module-b', label: 'Mod B // SaaS' },
            { id: 'module-c', label: 'Mod C // Infra', title: 'North Star C: Open-Source & Agentic Infrastructure' },
            { id: 'module-cert', label: 'Mod Cert // CCAR', title: 'Anthropic Claude Architect Certification Hub (CCAR-F & CCAR-P)' },
          ]}
          competencySummary={competencySummary}
        />

        <main className="bench-canvas" style={{ flex: 1, width: '100%' }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeFrame}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              <ErrorBoundary>
                <Suspense
                  fallback={
                    <div style={{ padding: '64px 24px', textAlign: 'center', fontFamily: 'var(--font-code)', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      <span>// LOADING MODULE RUNTIME...</span>
                    </div>
                  }
                >
                {activeFrame === 'landing' && (
                  <LandingFrame
                    venture={venture}
                    onUpdateVenture={(v) => setVenture(v)}
                    onExploreCurriculum={() => {
                      setActiveFrame('flowchart');
                      playSound('click');
                    }}
                    onOpenStage={handleOpenStage}
                    onOpenShipKit={() => {
                      setShowShipKit(true);
                      playSound('click');
                    }}
                    competencySummary={competencySummary}
                  />
                )}

                {activeFrame === 'flowchart' && (
                  <FlowchartFrame
                    venture={venture}
                    onOpenStage={handleOpenStage}
                    competencySummary={competencySummary}
                  />
                )}

                {activeFrame === 'workbench' && (
                  <WorkbenchFrame
                    activeStageId={activeStageId}
                    onSelectStage={(id) => {
                      setActiveStageId(id);
                      setCompetencyState((prev) => markStageSeen(prev, id));
                    }}
                    onSelectFrame={(frame) => {
                      setActiveFrame(frame);
                      playSound('click');
                    }}
                    venture={venture}
                    blitzMode={blitzMode}
                    competencyState={competencyState}
                    competencySummary={competencySummary}
                    onUpdateCompetencyState={setCompetencyState}
                    onSimulatorInteract={handleSimulatorInteract}
                    onOpenShipKit={() => {
                      setShowShipKit(true);
                      playSound('click');
                    }}
                  />
                )}

                {activeFrame === 'resumption' && (
                  <ResumptionFrame
                    venture={venture}
                    onResumeBench={handleOpenStage}
                    competencyState={competencyState}
                    onUpdateCompetencyState={setCompetencyState}
                    competencySummary={competencySummary}
                  />
                )}

                {activeFrame === 'module-e' && (
                  <ModuleEConsultancyFrame
                    venture={venture}
                    onBackToWorkbench={() => setActiveFrame('workbench')}
                  />
                )}

                {activeFrame === 'module-b' && (
                  <ModuleBMicroSaasFrame
                    venture={venture}
                    onBackToWorkbench={() => setActiveFrame('workbench')}
                  />
                )}

                {activeFrame === 'module-c' && (
                  <ModuleCOpenSourceFrame
                    venture={venture}
                    onBackToWorkbench={() => setActiveFrame('workbench')}
                  />
                )}

                {activeFrame === 'module-cert' && (
                  <AnthropicCertStudio
                    venture={venture}
                    onBackToWorkbench={() => setActiveFrame('workbench')}
                  />
                )}
                </Suspense>
              </ErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="bench-footer-strip" aria-label="Workspace Telemetry">
          <span>KEYS: [1] Charter • [2] Stack Map • [3] Workbench • [4] Evidence Ledger • [C] CCAR Studio • [K] API Keys</span>
          <span>STORAGE: LOCAL BROWSER ONLY • VERIFIER RECEIPTS: SELF-ATTESTED SHA-256</span>
        </footer>

        {showShipKit && (
          <Suspense fallback={null}>
            <ShipRepoModal
              venture={venture}
              competencySummary={competencySummary}
              onClose={() => setShowShipKit(false)}
              onJumpToStage={handleOpenStage}
            />
          </Suspense>
        )}

        <KeySettingsModal
          isOpen={showKeyModal}
          onClose={() => setShowKeyModal(false)}
        />

        <AnimatePresence>
          {soulToast && (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              style={{
                position: 'fixed',
                bottom: '22px',
                right: '24px',
                zIndex: 150,
                background: 'var(--surface-1)',
                border: '1px solid var(--status-pass-border)',
                color: 'var(--status-pass-fg)',
                borderRadius: '4px',
                padding: '10px 16px',
                fontFamily: 'var(--font-code)',
                fontSize: '12px',
                fontWeight: 700,
                boxShadow: 'var(--card-shadow)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <span className="soul-dot is-alive" />
              <span>SYSTEM EVOLUTION // {soulToast}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
