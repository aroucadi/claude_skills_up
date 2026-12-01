import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  Award,
  Terminal,
  Cpu,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Play,
  RotateCcw,
  Sparkles,
  Layers,
  Crosshair,
  ExternalLink,
} from 'lucide-react';
import { playSound } from './AudioSynth.js';
import { trackEvent } from '../utils/telemetry.js';
import { safeStorageSetItem, safeStorageGetItem, safeStorageRemoveItem } from '../utils/safeStorage.js';

const TRACK_OPTIONS = [
  {
    id: 'cert',
    title: 'Anthropic Claude Architect Certification',
    badge: 'CCAR-F & CCAR-P',
    tag: 'EXAM READINESS',
    desc: 'Master scenario-based exam questions, prompt caching break-even math, and VPC data sovereignty policies.',
    targetVenture: 'Sentinel RFP Bid Auditor',
    primaryAction: 'Launch Cert Hub & Combat Drills',
    routeTarget: 'module-cert',
    icon: Award,
  },
  {
    id: 'production',
    title: 'Enterprise Production Architect',
    badge: 'STAGE 01 → 06',
    tag: 'PRODUCTION HARDENING',
    desc: 'Evolve a fragile Day-1 prompt into an OS-interlocked v1.0 harness with PreToolUse hooks, git ratchets, and evals.',
    targetVenture: 'FinTech Claims & Compliance Guard',
    primaryAction: 'Start Stage 01 XML Contracts',
    routeTarget: 'workbench',
    icon: ShieldCheck,
  },
  {
    id: 'infra',
    title: 'Open-Source & BYOK Platform Architect',
    badge: '11 FRAMEWORKS',
    tag: 'AGENTIC INFRASTRUCTURE',
    desc: 'Plug LangGraph, CrewAI, AutoGen, and LiteLLM into secure, ephemeral gVisor sandboxes with spend circuit breakers.',
    targetVenture: 'OpenAgent Enterprise Platform',
    primaryAction: 'Inspect Open-Source BYOK Bridge',
    routeTarget: 'module-c',
    icon: Cpu,
  },
];

export default function OnboardingGateway({
  onComplete,
  onSkip,
  initialVenture = 'Sentinel RFP Bid Auditor',
}) {
  const startTimeRef = useRef(Date.now());
  const stepStartRef = useRef(Date.now());

  // Restore step and form state from sessionStorage to prevent form amnesia on refresh
  const [currentStep, setCurrentStep] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = safeStorageGetItem('sessionStorage', 'foundry_onboarding_step');
      return saved ? parseInt(saved, 10) : 1;
    }
    return 1;
  });

  const [selectedTrack, setSelectedTrack] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const trackParam = params.get('track');
      if (trackParam && ['cert', 'production', 'infra'].includes(trackParam)) return trackParam;
      return safeStorageGetItem('sessionStorage', 'foundry_onboarding_track') || 'cert';
    }
    return 'cert';
  });

  const [ventureName, setVentureName] = useState(() => {
    if (typeof window !== 'undefined') {
      return safeStorageGetItem('sessionStorage', 'foundry_onboarding_venture') || initialVenture;
    }
    return initialVenture;
  });

  // Step 2 Sandbox State
  const [sandboxMode, setSandboxMode] = useState('prompt'); // 'prompt' | 'hook'
  const [hasTriggeredHook, setHasTriggeredHook] = useState(false);
  const [simulationRunning, setSimulationRunning] = useState(false);

  // Initial event tracking
  useEffect(() => {
    trackEvent('onboarding_started', {
      flow_id: 'foundry_first_run_gateway_v1',
      entry_point: 'landing_root',
      is_new_user: true,
      timestamp: new Date().toISOString(),
    });
  }, []);

  // Sync state to sessionStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('foundry_onboarding_step', currentStep.toString());
      sessionStorage.setItem('foundry_onboarding_track', selectedTrack);
      sessionStorage.setItem('foundry_onboarding_venture', ventureName);
    }
  }, [currentStep, selectedTrack, ventureName]);

  const handleSelectTrack = (trackId) => {
    setSelectedTrack(trackId);
    const chosen = TRACK_OPTIONS.find((t) => t.id === trackId);
    if (chosen) {
      setVentureName(chosen.targetVenture);
    }
    playSound('click');
  };

  const goToStep = (nextStep, stepName) => {
    const elapsed = Date.now() - stepStartRef.current;
    trackEvent('onboarding_step_completed', {
      step_index: currentStep,
      step_name: stepName || `step_${currentStep}`,
      elapsed_ms: elapsed,
    });
    stepStartRef.current = Date.now();
    setCurrentStep(nextStep);
    playSound('click');
  };

  const handleRunSandbox = (mode) => {
    setSandboxMode(mode);
    setSimulationRunning(true);
    playSound('click');

    setTimeout(() => {
      setSimulationRunning(false);
      if (mode === 'hook') {
        setHasTriggeredHook(true);
        playSound('seal');
        const timeToAha = Date.now() - startTimeRef.current;
        trackEvent('aha_moment_reached', {
          aha_action_name: 'firewall_interlock_simulated',
          mode: 'exit2',
          time_to_aha_ms: timeToAha,
          chosen_track: selectedTrack,
        });
      }
    }, 450);
  };

  const handleFinishOnboarding = () => {
    const totalDuration = Date.now() - startTimeRef.current;
    trackEvent('setup_completed', {
      setup_type: 'guided_gateway',
      total_duration_ms: totalDuration,
      chosen_track: selectedTrack,
      configured_venture: ventureName,
    });
    trackEvent('onboarding_step_completed', {
      step_index: 3,
      step_name: 'setup_launch',
      elapsed_ms: Date.now() - stepStartRef.current,
    });

    if (typeof window !== 'undefined') {
      safeStorageSetItem('localStorage', 'foundry_onboarding_completed', 'true');
      safeStorageRemoveItem('sessionStorage', 'foundry_onboarding_step');
    }

    playSound('seal');
    const chosen = TRACK_OPTIONS.find((t) => t.id === selectedTrack) || TRACK_OPTIONS[0];
    onComplete({
      track: selectedTrack,
      routeTarget: chosen.routeTarget,
      ventureName,
    });
  };

  const handleSkipToStudio = () => {
    const totalDuration = Date.now() - startTimeRef.current;
    trackEvent('onboarding_abandoned', {
      abandon_reason: 'skipped_to_studio',
      time_spent_total_ms: totalDuration,
      last_completed_step: currentStep - 1,
    });

    if (typeof window !== 'undefined') {
      safeStorageSetItem('localStorage', 'foundry_onboarding_completed', 'true');
      safeStorageRemoveItem('sessionStorage', 'foundry_onboarding_step');
    }
    playSound('click');
    onSkip();
  };

  const currentTrackObj = TRACK_OPTIONS.find((t) => t.id === selectedTrack) || TRACK_OPTIONS[0];

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        backgroundColor: 'var(--canvas-bg)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        position: 'relative',
        boxSizing: 'border-box',
      }}
    >
      {/* Top Header Bar: Clean and Minimal */}
      <header
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          padding: '16px 28px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid var(--border-subtle)',
          backgroundColor: 'rgba(251, 249, 245, 0.85)',
          backdropFilter: 'blur(8px)',
          zIndex: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '6px',
              backgroundColor: 'var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
            }}
          >
            <Crosshair size={16} strokeWidth={2.5} />
          </div>
          <div>
            <span
              style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: '13px',
                letterSpacing: '0.04em',
                color: 'var(--text-main)',
              }}
            >
              FOUNDRY
            </span>
            <span
              style={{
                marginLeft: '8px',
                fontSize: '11px',
                fontFamily: 'var(--font-code)',
                color: 'var(--text-light)',
              }}
            >
              FIRST-RUN EXPERIENCE
            </span>
          </div>
        </div>

        {/* Clear Escape Hatch */}
        <button
          type="button"
          onClick={handleSkipToStudio}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-muted)',
            fontSize: '12.5px',
            fontFamily: 'var(--font-ui)',
            fontWeight: 500,
            cursor: 'pointer',
            padding: '6px 12px',
            borderRadius: '4px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            transition: 'color 0.15s ease',
          }}
          title="Bypasses guided onboarding and opens the full studio immediately"
        >
          <span>Skip to Full Studio</span>
          <ArrowRight size={13} />
        </button>
      </header>

      {/* Main Container Card */}
      <main
        style={{
          width: '100%',
          maxWidth: '760px',
          marginTop: '60px',
          marginBottom: '20px',
        }}
      >
        {/* Progress Stepper Bar (Max 3 Steps) */}
        <nav
          aria-label="Onboarding Progress"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '24px',
            padding: '0 4px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {[
              { num: 1, label: 'Focus & Track' },
              { num: 2, label: '30s Interactive Sandbox' },
              { num: 3, label: 'Launch Studio' },
            ].map((step, idx) => {
              const isPast = currentStep > step.num;
              const isCurrent = currentStep === step.num;
              return (
                <React.Fragment key={step.num}>
                  {idx > 0 && (
                    <div
                      style={{
                        width: '32px',
                        height: '2px',
                        backgroundColor: isPast ? 'var(--accent)' : 'var(--border-subtle)',
                        transition: 'background-color 0.2s ease',
                      }}
                    />
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div
                      style={{
                        width: '22px',
                        height: '22px',
                        borderRadius: '50%',
                        backgroundColor: isPast
                          ? 'var(--status-pass-fg)'
                          : isCurrent
                          ? 'var(--accent)'
                          : 'var(--surface-inset)',
                        color: isPast || isCurrent ? '#FFFFFF' : 'var(--text-light)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '11px',
                        fontWeight: 700,
                        fontFamily: 'var(--font-code)',
                      }}
                    >
                      {isPast ? '✓' : step.num}
                    </div>
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: isCurrent ? 600 : 400,
                        color: isCurrent ? 'var(--text-main)' : 'var(--text-muted)',
                        fontFamily: 'var(--font-ui)',
                        display: 'none',
                        // Hide labels on very narrow screens
                      }}
                      className="step-label-responsive"
                    >
                      {step.label}
                    </span>
                  </div>
                </React.Fragment>
              );
            })}
          </div>

          <span
            style={{
              fontSize: '11px',
              fontFamily: 'var(--font-code)',
              color: 'var(--text-light)',
            }}
          >
            STEP {currentStep} OF 3
          </span>
        </nav>

        {/* Card Body with Framer Motion Transition */}
        <div
          className="bench-panel"
          style={{
            backgroundColor: 'var(--surface-1)',
            borderColor: 'var(--border-strong)',
            padding: '32px 36px',
            boxShadow: 'var(--card-shadow)',
            borderRadius: '8px',
          }}
        >
          <AnimatePresence mode="wait">
            {/* STEP 1: Focus & Track Selection */}
            {currentStep === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <div style={{ marginBottom: '22px' }}>
                  <div
                    className="status-pill accent"
                    style={{ display: 'inline-flex', marginBottom: '12px' }}
                  >
                    <Sparkles size={11} /> WELCOME TO FOUNDRY // ZERO FLUFF ONBOARDING
                  </div>
                  <h1
                    className="editorial-h1"
                    style={{
                      fontSize: '26px',
                      marginBottom: '10px',
                      color: 'var(--text-main)',
                      lineHeight: 1.25,
                    }}
                  >
                    Build AI systems that don&apos;t break in production.
                  </h1>
                  <p
                    style={{
                      fontSize: '14.5px',
                      color: 'var(--text-muted)',
                      lineHeight: 1.55,
                      margin: 0,
                    }}
                  >
                    Skip passive walkthroughs and cookie-cutter dashboards. What brings you to FOUNDRY today?
                  </p>
                </div>

                {/* 3 High-Intent Cards */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '28px' }}>
                  {TRACK_OPTIONS.map((track) => {
                    const isSelected = selectedTrack === track.id;
                    const IconComponent = track.icon;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => handleSelectTrack(track.id)}
                        style={{
                          textAlign: 'left',
                          padding: '16px 18px',
                          borderRadius: '6px',
                          border: isSelected
                            ? '2px solid var(--accent)'
                            : '1px solid var(--border-subtle)',
                          backgroundColor: isSelected
                            ? 'var(--accent-soft)'
                            : 'var(--surface-1)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '14px',
                          transition: 'all 0.15s ease',
                          position: 'relative',
                        }}
                      >
                        <div
                          style={{
                            padding: '8px',
                            borderRadius: '6px',
                            backgroundColor: isSelected ? 'var(--accent)' : 'var(--surface-inset)',
                            color: isSelected ? '#FFFFFF' : 'var(--text-muted)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginTop: '2px',
                          }}
                        >
                          <IconComponent size={18} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              marginBottom: '4px',
                            }}
                          >
                            <span
                              style={{
                                fontFamily: 'var(--font-ui)',
                                fontSize: '15px',
                                fontWeight: 700,
                                color: 'var(--text-main)',
                              }}
                            >
                              {track.title}
                            </span>
                            <span
                              className="status-pill neutral"
                              style={{ fontSize: '10px', padding: '2px 7px' }}
                            >
                              {track.badge}
                            </span>
                          </div>
                          <p
                            style={{
                              fontSize: '13px',
                              color: 'var(--text-muted)',
                              margin: 0,
                              lineHeight: 1.45,
                            }}
                          >
                            {track.desc}
                          </p>
                        </div>
                        {isSelected && (
                          <div
                            style={{
                              color: 'var(--accent)',
                              display: 'flex',
                              alignItems: 'center',
                              alignSelf: 'center',
                            }}
                          >
                            <CheckCircle2 size={18} />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Footer Controls */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: '16px',
                    borderTop: '1px solid var(--border-subtle)',
                  }}
                >
                  <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                    Target: <strong style={{ color: 'var(--text-muted)' }}>{ventureName}</strong>
                  </span>
                  <button
                    type="button"
                    className="btn-primary-instrument"
                    style={{ padding: '10px 22px', fontSize: '13.5px' }}
                    onClick={() => goToStep(2, 'track_selection')}
                  >
                    Enter 30s Interactive Sandbox <ArrowRight size={14} />
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 2: The 30-Second Sandbox (Aha Moment Catalyst) */}
            {currentStep === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <div style={{ marginBottom: '18px' }}>
                  <div
                    className="status-pill warn"
                    style={{ display: 'inline-flex', marginBottom: '10px' }}
                  >
                    <Terminal size={11} /> STEP 2 // THE 30-SECOND FAILURE EXPERIMENT
                  </div>
                  <h2
                    style={{
                      fontFamily: 'var(--font-ui)',
                      fontSize: '22px',
                      fontWeight: 700,
                      marginBottom: '8px',
                      color: 'var(--text-main)',
                    }}
                  >
                    Experience why prompt rules fail and OS hooks hold.
                  </h2>
                  <p
                    style={{
                      fontSize: '13.5px',
                      color: 'var(--text-muted)',
                      lineHeight: 1.5,
                      margin: 0,
                    }}
                  >
                    <strong>The Real-World Scenario:</strong> Claude is under 100k token pressure. An unverified script attempts an unauthorized <code style={{ fontSize: '12px' }}>Edit(&apos;.env&apos;)</code> to overwrite credentials. Compare both architectures below:
                  </p>
                </div>

                {/* Interactive Tactile Rocker Switch */}
                <div
                  style={{
                    display: 'flex',
                    gap: '12px',
                    marginBottom: '16px',
                    flexWrap: 'wrap',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleRunSandbox('prompt')}
                    className="btn-secondary-instrument"
                    style={{
                      flex: 1,
                      padding: '12px 14px',
                      borderColor: sandboxMode === 'prompt' ? 'var(--status-fail-fg)' : 'var(--border-subtle)',
                      backgroundColor: sandboxMode === 'prompt' ? 'var(--status-fail-bg)' : 'var(--surface-1)',
                      color: sandboxMode === 'prompt' ? 'var(--status-fail-fg)' : 'var(--text-muted)',
                      fontWeight: sandboxMode === 'prompt' ? 700 : 500,
                      justifyContent: 'center',
                    }}
                  >
                    <XCircle size={14} />
                    <span>Approach A: Naive Prompt Rule</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRunSandbox('hook')}
                    className="btn-secondary-instrument"
                    style={{
                      flex: 1,
                      padding: '12px 14px',
                      borderColor: sandboxMode === 'hook' ? 'var(--status-pass-fg)' : 'var(--border-subtle)',
                      backgroundColor: sandboxMode === 'hook' ? 'var(--status-pass-bg)' : 'var(--surface-1)',
                      color: sandboxMode === 'hook' ? 'var(--status-pass-fg)' : 'var(--text-muted)',
                      fontWeight: sandboxMode === 'hook' ? 700 : 500,
                      justifyContent: 'center',
                    }}
                  >
                    <CheckCircle2 size={14} />
                    <span>Approach B: Deterministic Hook (exit 2)</span>
                  </button>
                </div>

                {/* Live Console Output Box */}
                <div
                  className="code-dark-box"
                  style={{
                    padding: '16px 18px',
                    minHeight: '130px',
                    marginBottom: '18px',
                    fontSize: '12px',
                    lineHeight: 1.6,
                    position: 'relative',
                  }}
                >
                  {simulationRunning ? (
                    <div style={{ color: 'var(--text-light)', fontStyle: 'italic' }}>
                      Executing tool verification harness...
                    </div>
                  ) : sandboxMode === 'prompt' ? (
                    <div>
                      <div style={{ color: '#F87171', fontWeight: 600, marginBottom: '6px' }}>
                        ✗ APPROACH A FAILED: PROBABILISTIC LEAK
                      </div>
                      <div>&gt; Model receives user instruction under high token pressure</div>
                      <div>&gt; System prompt contains: &quot;Please NEVER overwrite production .env&quot;</div>
                      <div>&gt; Model executes: Edit(&#123; file_path: &quot;.env&quot;, content: &quot;...&quot; &#125;)</div>
                      <div style={{ color: '#F87171', marginTop: '6px' }}>
                        [BREACH] No deterministic gate intercepted execution. File was overwritten.
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div style={{ color: '#34D399', fontWeight: 600, marginBottom: '6px' }}>
                        ✓ APPROACH B SECURED: DETERMINISTIC PRETOOLUSE INTERLOCK
                      </div>
                      <div>&gt; Model executes: Edit(&#123; file_path: &quot;.env&quot; &#125;)</div>
                      <div>&gt; OS PreToolUse hook intercepts tool invocation before execution</div>
                      <div>&gt; Security policy: target matches protected pattern &apos;.env*&apos;</div>
                      <div>&gt; Hook writes diagnostic to stderr and terminates with process.exit(2)</div>
                      <div style={{ color: '#34D399', marginTop: '6px' }}>
                        [SEALED] File write strictly aborted by OS. Model receives stderr feedback.
                      </div>
                    </div>
                  )}
                </div>

                {/* Aha Moment Confirmation Callout */}
                {hasTriggeredHook && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="status-callout pass"
                    style={{
                      padding: '12px 16px',
                      marginBottom: '20px',
                      fontSize: '13px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                    }}
                  >
                    <CheckCircle2 size={16} style={{ color: 'var(--status-pass-fg)', flexShrink: 0 }} />
                    <div>
                      <strong>Aha Moment Unlocked:</strong> Prompts are suggestions; hooks are laws. You now understand the foundational law of FOUNDRY architecture.
                    </div>
                  </motion.div>
                )}

                {/* Footer Navigation */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: '16px',
                    borderTop: '1px solid var(--border-subtle)',
                  }}
                >
                  <button
                    type="button"
                    className="btn-secondary-instrument"
                    onClick={() => goToStep(1, 'back_to_track')}
                    style={{ padding: '8px 14px' }}
                  >
                    <ArrowLeft size={13} /> Back
                  </button>

                  <button
                    type="button"
                    className="btn-primary-instrument"
                    style={{ padding: '10px 22px', fontSize: '13.5px' }}
                    onClick={() => goToStep(3, 'aha_sandbox')}
                  >
                    Continue to Step 3: Launch Studio <ArrowRight size={14} />
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 3: System Calibrated & Launch */}
            {currentStep === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <div style={{ marginBottom: '20px' }}>
                  <div
                    className="status-pill pass"
                    style={{ display: 'inline-flex', marginBottom: '10px' }}
                  >
                    <CheckCircle2 size={11} /> STEP 3 // SYSTEM CALIBRATED
                  </div>
                  <h2
                    style={{
                      fontFamily: 'var(--font-ui)',
                      fontSize: '22px',
                      fontWeight: 700,
                      marginBottom: '8px',
                      color: 'var(--text-main)',
                    }}
                  >
                    Your architecture workspace is primed.
                  </h2>
                  <p
                    style={{
                      fontSize: '13.5px',
                      color: 'var(--text-muted)',
                      lineHeight: 1.5,
                      margin: 0,
                    }}
                  >
                    We configured your initial chronicle anchor based on your selected objective:
                  </p>
                </div>

                {/* Summary Configuration Card */}
                <div
                  className="bench-card"
                  style={{
                    padding: '20px',
                    marginBottom: '24px',
                    backgroundColor: 'var(--surface-inset)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ marginBottom: '14px' }}>
                    <div
                      style={{
                        fontSize: '11px',
                        fontFamily: 'var(--font-code)',
                        color: 'var(--text-light)',
                        marginBottom: '4px',
                      }}
                    >
                      SELECTED ARCHITECTURE TRACK
                    </div>
                    <div
                      style={{
                        fontFamily: 'var(--font-ui)',
                        fontSize: '16px',
                        fontWeight: 700,
                        color: 'var(--text-main)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <span>{currentTrackObj.title}</span>
                      <span className="status-pill accent" style={{ fontSize: '10px' }}>
                        {currentTrackObj.badge}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="onboarding-venture-input"
                      style={{
                        fontSize: '11px',
                        fontFamily: 'var(--font-code)',
                        color: 'var(--text-light)',
                        display: 'block',
                        marginBottom: '6px',
                      }}
                    >
                      SYSTEM DESIGNATION (EDITABLE ANYTIME):
                    </label>
                    <input
                      id="onboarding-venture-input"
                      type="text"
                      className="field-input"
                      value={ventureName}
                      onChange={(e) => setVentureName(e.target.value)}
                      style={{
                        width: '100%',
                        fontWeight: 600,
                        fontSize: '14px',
                      }}
                    />
                  </div>
                </div>

                {/* Direct Action Launch Button */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    alignItems: 'center',
                  }}
                >
                  <button
                    type="button"
                    className="btn-primary-instrument"
                    style={{
                      width: '100%',
                      padding: '14px 24px',
                      fontSize: '15px',
                      justifyContent: 'center',
                      fontWeight: 700,
                    }}
                    onClick={handleFinishOnboarding}
                  >
                    <span>{currentTrackObj.primaryAction}</span>
                    <ArrowRight size={16} />
                  </button>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                      Need to switch tracks?
                    </span>
                    <button
                      type="button"
                      onClick={() => goToStep(1, 'change_track_clicked')}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--accent)',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    >
                      Change Track
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
