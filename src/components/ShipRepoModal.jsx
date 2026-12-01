import React, { useState, useMemo, useEffect } from 'react';
import { X, Download, Copy, CheckCircle2, AlertTriangle, PackageCheck, FileCode2 } from 'lucide-react';
import { STAGE_FILE_SPECS, loadAllSandboxState } from '../utils/browserLabVerifier.js';
import { computeSystemMaturity } from './HarnessCoreSVG.jsx';
import { playSound } from './AudioSynth.js';

function slugifyVenture(venture) {
  return (
    String(venture || 'sentinel-harness')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'sentinel-harness'
  );
}

export default function ShipRepoModal({ venture, competencySummary, onClose, onJumpToStage }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const sandboxState = useMemo(() => loadAllSandboxState(), []);
  const maturity = computeSystemMaturity(competencySummary);

  const repoFiles = useMemo(() => {
    const items = [];
    for (let s = 1; s <= 6; s++) {
      const specs = STAGE_FILE_SPECS[s] || [];
      const savedStageFiles = sandboxState.filesByStage?.[String(s)] || {};
      const stageVerified = Boolean(sandboxState.verifiedStages?.[String(s)]?.passed);
      const cliVerified = Boolean(competencySummary?.[s]?.evidenced > 0);
      for (const spec of specs) {
        const content = savedStageFiles[spec.key] ?? spec.starter;
        const isEdited = content !== spec.starter;
        items.push({
          stageId: s,
          key: spec.key,
          repoPath: spec.repoPath,
          content,
          isEdited,
          stageVerified,
          cliVerified,
          statusLabel: cliVerified
            ? 'CLI VERIFIED'
            : stageVerified
            ? 'SANDBOX HARDENED'
            : isEdited
            ? 'EDITED DRAFT'
            : 'BROKEN STARTER',
        });
      }
    }
    return items;
  }, [sandboxState, competencySummary]);

  const [selectedPath, setSelectedPath] = useState(() => repoFiles[0]?.repoPath || 'contracts/prompt-contract.xml');
  const [copied, setCopied] = useState(false);

  const hardenedCount = repoFiles.filter((f) => f.cliVerified || f.stageVerified).length;
  const slug = slugifyVenture(venture);

  const generatedReadme = useMemo(() => {
    let marginNote = 'Pending Stage 06 portfolio-audit.json unit economics calibration.';
    const auditFile = repoFiles.find((f) => f.repoPath === 'governance/portfolio-audit.json');
    if (auditFile) {
      try {
        const parsed = JSON.parse(auditFile.content);
        const ue = parsed?.unitEconomics;
        if (ue && Number(ue.subscriptionPriceUsd ?? ue.pricePerOutcomeUsd) > 0 && Number(ue.includedRunsPerMonth) > 0) {
          const price = Number(ue.subscriptionPriceUsd ?? ue.pricePerOutcomeUsd);
          const cost = Number(ue.costPerRunUsd || 0) * Number(ue.includedRunsPerMonth);
          const pct = (((price - cost) / price) * 100).toFixed(1);
          marginNote = `$${price}/mo for ${ue.includedRunsPerMonth} runs ($${ue.costPerRunUsd}/run) -> ${pct}% Gross Margin (Unbounded plan rejected: ${Boolean(ue.unboundedFlatPlanRejected)})`;
        }
      } catch {}
    }

    const rows = repoFiles.map((f) => `| Stage 0${f.stageId} | \`${f.repoPath}\` | **${f.statusLabel}** |`).join('\n');
    return `# ${venture} — Agentic Engineering Harness (${maturity.version})

> Generated from Foundry Field Manual v2.1 (${hardenedCount}/${repoFiles.length} harness files verified at export time)

## Architecture Inventory

| Stage | Target Path | Verification Status |
| --- | --- | --- |
${rows}

## Economic & Governance Snapshot
- **Maturity Version:** \`${maturity.version}\` — ${maturity.label}
- **Unit Economics:** ${marginNote}

## Installation in Any Repository
\`\`\`bash
chmod +x install-${slug}-harness.sh
./install-${slug}-harness.sh
\`\`\`
`;
  }, [venture, maturity, repoFiles, hardenedCount, slug]);

  const inspectorFiles = useMemo(
    () => [
      ...repoFiles,
      {
        stageId: 'DOC',
        key: 'readme',
        repoPath: 'HARNESS-README.md',
        content: generatedReadme,
        isEdited: true,
        stageVerified: true,
        cliVerified: false,
        statusLabel: 'GENERATED DOC',
      },
    ],
    [repoFiles, generatedReadme]
  );

  const activeFile = inspectorFiles.find((f) => f.repoPath === selectedPath) || inspectorFiles[0];

  const buildInstallerScript = () => {
    function toBase64Utf8(str) {
      try {
        return btoa(unescape(encodeURIComponent(str || '')));
      } catch {
        return '';
      }
    }

    const b64Readme = toBase64Utf8(generatedReadme);
    const lines = [
      '#!/usr/bin/env bash',
      `# GENERATED HARNESS STARTER KIT FOR: ${venture}`,
      `# MATURITY AT EXPORT: ${maturity.version} (${maturity.label})`,
      `# NOTE: Files still marked "BROKEN STARTER" should be fixed in the interactive lab before production deployment.`,
      'set -euo pipefail',
      '',
      `echo "Materializing agentic harness files for ${venture}..."`,
      '',
      '# Auto-generated architecture manifest (safe base64 stream without heredocs)',
      `echo "${b64Readme}" | base64 -d > "HARNESS-README.md"`,
      '',
    ];

    for (const f of repoFiles) {
      const dir = f.repoPath.includes('/') ? f.repoPath.split('/').slice(0, -1).join('/') : '.';
      lines.push(`# Stage 0${f.stageId} — Status: ${f.statusLabel}`);
      if (dir !== '.') lines.push(`mkdir -p "${dir}"`);
      const b64Content = toBase64Utf8(f.content);
      lines.push(`echo "${b64Content}" | base64 -d > "${f.repoPath}"`);
      lines.push('');
    }
    lines.push(`echo "Done! Written HARNESS-README.md + ${repoFiles.length} harness files (${hardenedCount}/${repoFiles.length} verified)."`);
    return lines.join('\n');
  };

  const handleDownloadBundle = () => {
    playSound('seal');
    const content = buildInstallerScript();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `install-${slug}-harness.sh`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyFile = () => {
    if (!activeFile) return;
    playSound('click');
    navigator.clipboard.writeText(activeFile.content).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ship-repo-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 250,
        background: 'rgba(5, 7, 11, 0.78)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div
        className="manual-frame"
        style={{
          width: '100%',
          maxWidth: '1040px',
          maxHeight: '90vh',
          overflowY: 'auto',
          margin: 0,
          padding: '24px',
          background: 'var(--surface-1)',
          border: '1px solid var(--border-strong)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '12px',
            marginBottom: '16px',
            paddingBottom: '12px',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
              <span className="status-pill accent">
                <PackageCheck size={12} /> PORTABLE HARNESS REPOSITORY EXPORT
              </span>
              <span className={`status-pill ${hardenedCount === repoFiles.length ? 'pass' : 'warn'}`}>
                {hardenedCount}/{repoFiles.length} ARTIFACTS HARDENED
              </span>
            </div>
            <h2 id="ship-repo-title" className="editorial-h2">
              {venture} — Production Harness Kit ({maturity.version})
            </h2>
          </div>

          <button
            type="button"
            className="btn-icon-square"
            aria-label="Close Export Repo Kit"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', marginBottom: '16px', lineHeight: 1.55 }}>
          Every artifact you harden inside Stages 01–06 assembles here automatically into a portable{' '}
          <code>.claude/</code> + contracts + evals repository installer. Files you haven&apos;t fixed yet are clearly
          marked <strong>BROKEN STARTER</strong> so you never accidentally deploy an unguarded starter into production.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
            gap: '16px',
            marginBottom: '18px',
          }}
        >
          {/* File Tree List */}
          <div className="bench-card" style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '380px', overflowY: 'auto' }}>
            <div className="tech-kicker" style={{ fontSize: '10px', color: 'var(--text-light)', marginBottom: '4px' }}>
              HARNESS FILE TREE ({inspectorFiles.length} FILES)
            </div>
            {inspectorFiles.map((f) => {
              const isSelected = f.repoPath === activeFile?.repoPath;
              const isGood = f.cliVerified || f.stageVerified;
              return (
                <button
                  key={f.repoPath}
                  type="button"
                  onClick={() => {
                    setSelectedPath(f.repoPath);
                    playSound('click');
                  }}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                    width: '100%',
                    textAlign: 'left',
                    padding: '8px 10px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    background: isSelected ? 'var(--surface-1)' : 'transparent',
                    border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--border-subtle)'}`,
                    color: 'var(--text-main)',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontFamily: 'var(--font-code)', fontSize: '11px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <FileCode2 size={12} style={{ color: isGood ? 'var(--status-pass-fg)' : 'var(--text-light)', flexShrink: 0 }} />
                    {f.repoPath}
                  </span>
                  <span
                    className={`status-pill ${isGood ? 'pass' : f.isEdited ? 'info' : 'warn'}`}
                    style={{ fontSize: '9px', padding: '2px 6px', flexShrink: 0 }}
                  >
                    {f.statusLabel}
                  </span>
                </button>
              );
            })}
          </div>

          {/* File Content Preview */}
          {activeFile && (
            <div className="bench-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '380px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontFamily: 'var(--font-code)', fontSize: '12px', fontWeight: 800 }}>
                  {activeFile.stageId === 'DOC' ? 'MANIFEST' : `CH0${activeFile.stageId}`} // {activeFile.repoPath}
                </span>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  {activeFile.stageId !== 'DOC' && !activeFile.stageVerified && !activeFile.cliVerified && onJumpToStage && (
                    <button
                      type="button"
                      className="btn-secondary-instrument"
                      style={{ padding: '4px 9px', fontSize: '10.5px' }}
                      onClick={() => {
                        onJumpToStage(activeFile.stageId);
                        onClose();
                      }}
                    >
                      Fix in Stage 0{activeFile.stageId} IDE →
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-secondary-instrument"
                    style={{ padding: '4px 9px', fontSize: '10.5px' }}
                    onClick={handleCopyFile}
                  >
                    <Copy size={11} /> {copied ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>

              {activeFile.statusLabel === 'BROKEN STARTER' && (
                <div className="status-callout warn" style={{ padding: '7px 10px', fontSize: '11.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <AlertTriangle size={13} />
                  <span>Still untouched broken starter — fix it inside the Stage 0{activeFile.stageId} Browser IDE first!</span>
                </div>
              )}

              {activeFile.stageId === 'DOC' && (
                <div className="status-callout info" style={{ padding: '7px 10px', fontSize: '11.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={13} />
                  <span>Auto-generated manifest updated live from your sandbox artifacts &amp; unit economics.</span>
                </div>
              )}

              {activeFile.stageId !== 'DOC' && (activeFile.stageVerified || activeFile.cliVerified) && (
                <div className="status-callout pass" style={{ padding: '7px 10px', fontSize: '11.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={13} />
                  <span>Hardened &amp; verified ({activeFile.statusLabel}). Ready for repository export.</span>
                </div>
              )}

              <div className="code-dark-box" style={{ flex: 1, maxHeight: '235px', fontSize: '11px' }}>
                {activeFile.content}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <span style={{ fontFamily: 'var(--font-code)', fontSize: '11px', color: 'var(--text-muted)' }}>
            RUN EXPORTER: <code>bash install-{slug}-harness.sh</code> inside any clean target project directory
          </span>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button type="button" className="btn-secondary-instrument" onClick={onClose}>
              Back to Workbench
            </button>
            <button type="button" className="btn-primary-instrument" onClick={handleDownloadBundle}>
              <Download size={14} /> Download install-{slug}-harness.sh ({repoFiles.length} Files)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
