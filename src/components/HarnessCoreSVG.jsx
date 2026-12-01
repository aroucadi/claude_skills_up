import React, { useState } from 'react';
import { motion } from 'framer-motion';

const LAYER_META = [
  { id: 1, code: 'L01', name: 'XML Contracts', radius: 34 },
  { id: 2, code: 'L02', name: '3-Tier Context & Tools', radius: 52 },
  { id: 3, code: 'L03', name: 'Git Reset Ratchet', radius: 70 },
  { id: 4, code: 'L04', name: 'Subagent Firewall', radius: 88 },
  { id: 5, code: 'L05', name: 'Exit-2 Hooks & Evals', radius: 106 },
  { id: 6, code: 'L06', name: 'Sovereign Audit', radius: 124 },
];

export function computeSystemMaturity(competencySummary) {
  if (!competencySummary) {
    return { version: 'v0.0', label: 'UNGUARDED PROTOTYPE', evidencedStages: 0, attemptedStages: 0 };
  }
  let evidencedStages = 0;
  let attemptedStages = 0;
  for (let s = 1; s <= 6; s++) {
    const info = competencySummary[s];
    if (!info) continue;
    if (info.evidenced > 0 || info.transferred > 0 || info.retained > 0) evidencedStages++;
    else if (info.attempted > 0) attemptedStages++;
  }
  const labels = [
    'UNGUARDED PROTOTYPE',
    'CONTRACT-BOUNDED',
    'CONTEXT-TUNED',
    'RATCHET-HARDENED',
    'TOPOLOGY-ISOLATED',
    'ZERO-TRUST INTERLOCKED',
    'SOVEREIGN SYSTEM',
  ];
  const version = evidencedStages === 6 ? 'v1.0' : `v0.${evidencedStages}`;
  return {
    version,
    label: labels[evidencedStages] || 'IN CALIBRATION',
    evidencedStages,
    attemptedStages,
  };
}

export default function HarnessCoreSVG({
  venture,
  competencySummary,
  activeStageId = null,
  onSelectStage,
}) {
  const [hoveredId, setHoveredId] = useState(null);
  const maturity = computeSystemMaturity(competencySummary);

  const getLayerState = (id) => {
    const info = competencySummary?.[id];
    if (!info) return 'unseen';
    if (info.retained > 0 || info.transferred > 0 || info.evidenced > 0) return 'verified';
    if (info.attempted > 0) return 'attempted';
    if (info.seen > 0) return 'seen';
    return 'unseen';
  };

  const inspectedId = hoveredId || activeStageId || 5;
  const inspectedMeta = LAYER_META.find((l) => l.id === inspectedId) || LAYER_META[4];
  const inspectedState = getLayerState(inspectedMeta.id);

  return (
    <div
      className="bench-panel"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '18px 20px',
        gap: '12px',
      }}
    >
      <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <span className="tech-kicker" style={{ color: 'var(--accent)', fontSize: '10.5px', display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
          <span className={`soul-dot ${maturity.evidencedStages > 0 ? 'is-alive' : ''}`} />
          ORGANISM SCHEMATIC // {venture}
        </span>
        <span className={`status-pill ${maturity.evidencedStages >= 5 ? 'pass' : maturity.evidencedStages > 0 ? 'info' : 'warn'}`}>
          {maturity.version} • {maturity.label}
        </span>
      </div>

      <svg
        viewBox="0 0 280 280"
        style={{ width: '100%', maxWidth: '248px', height: 'auto', overflow: 'visible' }}
        role="img"
        aria-label={`Six-layer harness schematic for ${venture}, currently ${maturity.version} ${maturity.label}`}
      >
        {/* Crosshair registration lines */}
        <line x1="140" y1="6" x2="140" y2="274" stroke="var(--border-subtle)" strokeWidth="1" strokeDasharray="3 4" />
        <line x1="6" y1="140" x2="274" y2="140" stroke="var(--border-subtle)" strokeWidth="1" strokeDasharray="3 4" />

        {/* Concentric Harness Rings (Outer to Inner for clean pointer hover) */}
        {[...LAYER_META].reverse().map((layer) => {
          const st = getLayerState(layer.id);
          const isHovered = hoveredId === layer.id || activeStageId === layer.id;
          const stroke =
            st === 'verified'
              ? 'var(--status-pass-fg)'
              : st === 'attempted'
              ? 'var(--status-warn-fg)'
              : layer.id === 5
              ? 'var(--accent)'
              : 'var(--border-strong)';
          const strokeOpacity = st === 'verified' ? 0.92 : st === 'attempted' ? 0.85 : isHovered ? 0.9 : 0.42;

          return (
            <g
              key={layer.id}
              style={{ cursor: onSelectStage ? 'pointer' : 'default' }}
              onMouseEnter={() => setHoveredId(layer.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => onSelectStage && onSelectStage(layer.id)}
            >
              <circle
                cx="140"
                cy="140"
                r={layer.radius}
                fill="none"
                stroke={stroke}
                strokeWidth={isHovered ? 4 : st === 'verified' ? 3 : 1.75}
                strokeOpacity={strokeOpacity}
                strokeDasharray={st === 'verified' ? undefined : st === 'attempted' ? '6 4' : '2 5'}
              />
              {/* Orbit marker dot */}
              <circle
                cx={140 + layer.radius * Math.cos((-90 + layer.id * 48) * (Math.PI / 180))}
                cy={140 + layer.radius * Math.sin((-90 + layer.id * 48) * (Math.PI / 180))}
                r={isHovered ? 4.5 : 3}
                fill={stroke}
              />
            </g>
          );
        })}

        {/* Living Core */}
        <motion.circle
          cx="140"
          cy="140"
          r="20"
          fill={maturity.evidencedStages > 0 ? 'var(--status-pass-bg)' : 'var(--accent-soft)'}
          stroke={maturity.evidencedStages > 0 ? 'var(--status-pass-fg)' : 'var(--accent)'}
          strokeWidth="1.5"
          animate={{ scale: [1, 1.07, 1], opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '140px 140px' }}
        />
        <text
          x="140"
          y="137"
          textAnchor="middle"
          fill="var(--text-main)"
          style={{ fontFamily: 'var(--font-code)', fontSize: '10px', fontWeight: 800 }}
        >
          {maturity.version}
        </text>
        <text
          x="140"
          y="149"
          textAnchor="middle"
          fill="var(--text-muted)"
          style={{ fontFamily: 'var(--font-code)', fontSize: '7.5px', fontWeight: 600 }}
        >
          {maturity.evidencedStages}/6 LOCKED
        </text>
      </svg>

      {/* Live Layer Inspector Footer */}
      <div
        className="bench-card"
        style={{
          width: '100%',
          padding: '10px 12px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div className="tech-kicker" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
            {inspectedMeta.code} // {inspectedState.toUpperCase()}
          </div>
          <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-main)' }}>
            {inspectedMeta.name}
          </div>
        </div>
        {onSelectStage && (
          <button
            type="button"
            className="btn-secondary-instrument"
            style={{ padding: '4px 10px', fontSize: '10.5px' }}
            onClick={() => onSelectStage(inspectedMeta.id)}
          >
            Inspect {inspectedMeta.code} →
          </button>
        )}
      </div>
    </div>
  );
}
