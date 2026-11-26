import { useEffect } from 'react';
import {
  Film,
  X,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  ArrowRight,
  VolumeX,
} from 'lucide-react';

function getSceneShortTitle(scene, idx) {
  if (!scene) return `Chapter ${idx + 1}`;
  if (scene.shortTitle) return scene.shortTitle;
  if (scene.short) return scene.short;
  if (scene.label) return scene.label;
  if (typeof scene.kicker === 'string' && scene.kicker.includes('·')) {
    const part = scene.kicker.split('·').slice(1).join('·').trim();
    if (part) return part;
  }
  return scene.chapterTitle || scene.title || `Chapter ${idx + 1}`;
}

const CHIP_STORY_CSS = `
  @keyframes silicaStoryHeaderIn {
    from {
      opacity: 0;
      transform: translate(-50%, -8px);
    }
    to {
      opacity: 1;
      transform: translate(-50%, 0);
    }
  }
  @keyframes silicaStoryBarIn {
    from {
      opacity: 0;
      transform: translate(-50%, 12px);
    }
    to {
      opacity: 1;
      transform: translate(-50%, 0);
    }
  }
  @keyframes silicaStorySubtitleFade {
    from {
      opacity: 0;
      transform: translateY(3px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  @keyframes silicaStorySweep {
    0% {
      transform: translateX(-100%);
    }
    100% {
      transform: translateX(220%);
    }
  }
  @keyframes silicaStoryEqA {
    0%, 100% { transform: scaleY(0.32); }
    45% { transform: scaleY(1); }
    72% { transform: scaleY(0.55); }
  }
  @keyframes silicaStoryEqB {
    0%, 100% { transform: scaleY(0.85); }
    35% { transform: scaleY(0.34); }
    75% { transform: scaleY(1); }
  }
  @keyframes silicaStoryEqC {
    0%, 100% { transform: scaleY(0.45); }
    50% { transform: scaleY(0.95); }
    82% { transform: scaleY(0.28); }
  }
  @keyframes silicaLiveDot {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.42; }
  }
  .story-overlay {
    position: fixed;
    inset: 0;
    z-index: 36;
    pointer-events: none;
  }
  .story-edge-top {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 82px;
    pointer-events: none;
    background: linear-gradient(
      180deg,
      rgba(7, 10, 15, 0.56) 0%,
      rgba(7, 10, 15, 0.16) 55%,
      rgba(7, 10, 15, 0) 100%
    );
  }
  .story-edge-bottom {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    height: 112px;
    pointer-events: none;
    background: linear-gradient(
      0deg,
      rgba(7, 10, 15, 0.64) 0%,
      rgba(7, 10, 15, 0.18) 58%,
      rgba(7, 10, 15, 0) 100%
    );
  }
  .story-header-pill.glass-surface {
    position: fixed;
    top: 18px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 37;
    pointer-events: auto;
    display: inline-flex;
    align-items: center;
    gap: 12px;
    height: 42px;
    max-width: calc(100vw - 32px);
    padding: 0 8px 0 15px;
    border-radius: var(--radius-pill, 999px);
    border: 1px solid var(--hairline-strong, rgba(255, 255, 255, 0.14));
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0) 100%),
      var(--surface-glass-strong, rgba(13, 17, 23, 0.88));
    animation: silicaStoryHeaderIn 0.3s var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
  }
  :where(.story-header-meta) {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .story-live-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--accent-silicon, #4fd1e5);
    flex-shrink: 0;
  }
  .story-live-dot.is-paused {
    background: var(--accent-amber, #f59e42);
  }
  .story-kicker {
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 10.5px;
    font-weight: 500;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--accent-copper, #e08a4b);
    white-space: nowrap;
  }
  .story-kicker-sep {
    color: var(--text-muted, hsl(213 15% 62%));
    margin: 0 5px;
  }
  .story-kicker-chapter {
    color: var(--accent-silicon, #4fd1e5);
  }
  .story-header-divider {
    width: 1px;
    height: 16px;
    background: var(--hairline-strong, rgba(255, 255, 255, 0.14));
    flex-shrink: 0;
  }
  .story-scene-title {
    font-family: var(--font-display, 'Space Grotesk', system-ui, sans-serif);
    font-size: 13px;
    font-weight: 600;
    letter-spacing: -0.012em;
    color: var(--text-primary, hsl(210 33% 95%));
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 350px;
  }
  .story-exit-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 28px;
    padding: 0 11px;
    border-radius: var(--radius-pill, 999px);
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid var(--hairline, rgba(255, 255, 255, 0.085));
    font-size: 11.8px;
    font-weight: 500;
    color: var(--text-secondary, hsl(212 18% 74%));
    white-space: nowrap;
    flex-shrink: 0;
    transition: background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease;
  }
  .story-exit-btn:hover {
    background: rgba(255, 255, 255, 0.12);
    border-color: rgba(255, 255, 255, 0.2);
    color: var(--text-primary, hsl(210 33% 95%));
  }
  .story-kbd {
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 9.8px;
    color: var(--text-muted, hsl(213 15% 62%));
  }
  .story-bar.glass-surface {
    position: fixed;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 37;
    pointer-events: auto;
    width: min(680px, calc(100vw - 36px));
    padding: 13px 18px 13px;
    border-radius: 20px;
    border: 1px solid rgba(255, 255, 255, 0.11);
    background:
      linear-gradient(180deg, rgba(79, 209, 229, 0.045) 0%, rgba(255, 255, 255, 0) 42%),
      var(--surface-glass-strong, rgba(13, 17, 23, 0.9));
    animation: silicaStoryBarIn 0.34s var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
  }
  :where(.story-scrubber) {
    display: grid;
    gap: 6px;
    margin-bottom: 10px;
  }
  :where(.story-seg-btn) {
    position: relative;
    display: flex;
    align-items: center;
    padding: 7px 0;
    cursor: pointer;
    outline: none;
  }
  :where(.story-seg-track) {
    position: relative;
    width: 100%;
    height: 4px;
    border-radius: var(--radius-pill, 999px);
    background: rgba(255, 255, 255, 0.13);
    overflow: hidden;
    transition: background-color 0.2s ease, height 0.16s ease;
  }
  :where(.story-seg-btn:hover .story-seg-track),
  :where(.story-seg-btn:focus-visible .story-seg-track) {
    background: rgba(255, 255, 255, 0.28);
    height: 5px;
  }
  :where(.story-seg-fill) {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    transform-origin: left center;
    transition: background-color 0.25s ease, opacity 0.25s ease;
  }
  :where(.story-seg-btn.is-done .story-seg-fill) {
    background: rgba(62, 201, 154, 0.78);
  }
  :where(.story-seg-btn.is-active .story-seg-track) {
    height: 5px;
    background: rgba(79, 209, 229, 0.24);
    box-shadow: 0 0 12px rgba(79, 209, 229, 0.34);
  }
  :where(.story-seg-btn.is-active .story-seg-fill) {
    background: var(--accent-silicon, #4fd1e5);
  }
  :where(.story-seg-btn.is-active.is-paused .story-seg-fill) {
    background: var(--accent-amber, #f59e42);
  }
  :where(.story-seg-sheen) {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 44%;
    background: linear-gradient(
      90deg,
      rgba(255, 255, 255, 0) 0%,
      rgba(255, 255, 255, 0.65) 50%,
      rgba(255, 255, 255, 0) 100%
    );
    animation: silicaStorySweep 2.4s ease-in-out infinite;
  }
  :where(.story-seg-tooltip) {
    position: absolute;
    bottom: calc(100% + 4px);
    left: 50%;
    transform: translate(-50%, 4px);
    padding: 4px 9px;
    border-radius: var(--radius-sm, 8px);
    background: rgba(9, 12, 18, 0.96);
    border: 1px solid var(--hairline-strong, rgba(255, 255, 255, 0.14));
    box-shadow: 0 10px 26px -6px rgba(0, 0, 0, 0.7);
    font-family: var(--font-sans, 'Inter', system-ui, sans-serif);
    font-size: 11px;
    font-weight: 500;
    color: var(--text-primary, hsl(210 33% 95%));
    white-space: nowrap;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.16s ease, transform 0.16s var(--ease-out, ease);
    z-index: 4;
  }
  :where(.story-seg-btn:first-child .story-seg-tooltip) {
    left: 0;
    transform: translate(0, 4px);
  }
  :where(.story-seg-btn:last-child .story-seg-tooltip) {
    left: auto;
    right: 0;
    transform: translate(0, 4px);
  }
  :where(.story-seg-btn:hover .story-seg-tooltip),
  :where(.story-seg-btn:focus-visible .story-seg-tooltip) {
    opacity: 1;
    transform: translate(-50%, 0);
  }
  :where(.story-seg-btn:first-child:hover .story-seg-tooltip),
  :where(.story-seg-btn:first-child:focus-visible .story-seg-tooltip),
  :where(.story-seg-btn:last-child:hover .story-seg-tooltip),
  :where(.story-seg-btn:last-child:focus-visible .story-seg-tooltip) {
    transform: translate(0, 0);
  }
  :where(.story-seg-tip-num) {
    font-family: var(--font-mono, ui-monospace, monospace);
    color: var(--accent-silicon, #4fd1e5);
    margin-right: 5px;
  }
  :where(.story-subtitle-wrap) {
    min-height: 46px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 4px;
    margin-bottom: 12px;
  }
  :where(.story-telemetry-line) {
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 10.5px;
    letter-spacing: 0.04em;
    color: var(--text-muted, hsl(213 13% 48%));
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  :where(.story-subtitle-text) {
    font-family: var(--font-sans, 'Inter', system-ui, sans-serif);
    font-size: 14.5px;
    font-weight: 400;
    line-height: 1.54;
    letter-spacing: -0.005em;
    color: var(--text-primary, hsl(210 33% 95%));
    animation: silicaStorySubtitleFade 0.24s var(--ease-out, ease);
  }
  :where(.story-footer) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding-top: 10px;
    border-top: 1px solid var(--hairline, rgba(255, 255, 255, 0.085));
  }
  :where(.story-status-cluster) {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
  }
  :where(.story-status-badge) {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 10.8px;
    color: var(--text-secondary, hsl(212 16% 68%));
    white-space: nowrap;
  }
  :where(.story-status-badge.is-speaking) {
    color: var(--accent-silicon, #4fd1e5);
  }
  :where(.story-status-badge.is-paused) {
    color: var(--accent-amber, #f59e42);
  }
  :where(.story-status-badge.is-muted) {
    color: var(--text-muted, hsl(213 13% 48%));
  }
  :where(.story-eq) {
    display: inline-flex;
    align-items: flex-end;
    gap: 2px;
    height: 11px;
    width: 10px;
  }
  :where(.story-eq-bar) {
    width: 2px;
    height: 100%;
    border-radius: 1px;
    background: var(--accent-silicon, #4fd1e5);
    transform-origin: bottom center;
  }
  :where(.story-eq .story-eq-bar:nth-child(1)) { animation: silicaStoryEqA 0.82s ease-in-out infinite; }
  :where(.story-eq .story-eq-bar:nth-child(2)) { animation: silicaStoryEqB 0.68s ease-in-out infinite; }
  :where(.story-eq .story-eq-bar:nth-child(3)) { animation: silicaStoryEqC 0.92s ease-in-out infinite; }
  :where(.story-shortcut-hint) {
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 10.5px;
    color: var(--text-muted, hsl(213 13% 48%));
    white-space: nowrap;
  }
  :where(.story-transport) {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    flex-shrink: 0;
  }
  .story-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 34px;
    padding: 0 13px;
    border-radius: var(--radius-pill, 999px);
    background: rgba(255, 255, 255, 0.07);
    border: 1px solid var(--hairline-strong, rgba(255, 255, 255, 0.13));
    font-size: 12.5px;
    font-weight: 500;
    color: var(--text-primary, hsl(210 33% 95%));
    white-space: nowrap;
    transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease, transform 0.15s ease;
  }
  .story-btn:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.13);
    border-color: rgba(255, 255, 255, 0.22);
  }
  .story-btn:disabled {
    opacity: 0.48;
    cursor: not-allowed;
  }
  .story-btn.is-playpause {
    min-width: 88px;
    background: var(--accent-silicon-soft, rgba(79, 209, 229, 0.14));
    border-color: rgba(79, 209, 229, 0.28);
    color: var(--accent-silicon, #4fd1e5);
  }
  .story-btn.is-playpause:hover {
    background: rgba(79, 209, 229, 0.22);
    border-color: rgba(79, 209, 229, 0.44);
  }
  .story-btn.is-playpause.is-paused {
    background: rgba(245, 158, 66, 0.14);
    border-color: rgba(245, 158, 66, 0.34);
    color: var(--accent-amber, #f59e42);
  }
  .story-btn.is-primary {
    background: var(--text-primary, hsl(210 33% 95%));
    border-color: transparent;
    color: #0b0e13;
    font-family: var(--font-display, 'Space Grotesk', system-ui, sans-serif);
    font-weight: 600;
    padding: 0 16px;
  }
  .story-btn.is-primary:hover {
    background: #ffffff;
    transform: translateY(-1px);
  }
  .story-btn.is-primary:active {
    transform: translateY(0);
  }
  @media (max-width: 720px) {
    .story-header-pill.glass-surface {
      top: 12px;
      gap: 8px;
      padding: 0 6px 0 12px;
    }
    .story-header-divider,
    .story-scene-title,
    .story-shortcut-hint,
    .story-kbd {
      display: none;
    }
    .story-bar.glass-surface {
      bottom: 14px;
      padding: 12px 14px;
      border-radius: var(--radius-lg, 16px);
    }
    .story-subtitle-text {
      font-size: 13.5px;
    }
    .story-btn {
      height: 32px;
      padding: 0 10px;
      font-size: 12px;
    }
    .story-btn.is-playpause {
      min-width: 76px;
    }
  }
`;

export function ChipStoryPlayer({
  active,
  sceneIndex,
  scenes,
  audioState,
  paused,
  autoAdvance = false,
  onToggleAutoAdvance,
  onReplay,
  onPrev,
  onNext,
  onJumpScene,
  onTogglePause,
  onExit,
}) {
  const totalScenes = Array.isArray(scenes) ? scenes.length : 0;
  const isActive = Boolean(active && totalScenes > 0);
  const safeIndex = totalScenes > 0 ? Math.max(0, Math.min(totalScenes - 1, Number(sceneIndex) || 0)) : 0;
  const isFirst = safeIndex === 0;
  const isLast = safeIndex === totalScenes - 1;

  useEffect(() => {
    if (!isActive) return;

    const handleKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        onTogglePause?.();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        if (onNext) onNext();
        else if (isLast) onExit?.();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        if (!isFirst) onPrev?.();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onExit?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isActive, isFirst, isLast, onTogglePause, onNext, onPrev, onExit]);

  if (!isActive) return null;

  const scene = scenes[safeIndex] || scenes[0];
  const state = audioState || {};
  const isPaused = Boolean(paused ?? state.paused);
  const isSpeaking = Boolean(state.speaking) && !isPaused;
  const isMuted = state.voiceEnabled === false;

  const liveCaption = typeof state.caption === 'string' ? state.caption.trim() : '';
  const scriptText = typeof scene?.script === 'string' ? scene.script.trim() : '';
  const sceneSubtitle = typeof scene?.subtitle === 'string' ? scene.subtitle.trim() : '';
  const subtitleText =
    liveCaption || scriptText || sceneSubtitle || scene?.narration || scene?.text || '';
  const telemetryLine =
    sceneSubtitle && sceneSubtitle !== subtitleText ? sceneSubtitle : '';
  const sceneTitle = scene?.title || getSceneShortTitle(scene, safeIndex);

  return (
    <div
      id="chip-story-overlay"
      className="story-overlay"
      role="region"
      aria-label={`SILICA 3D Chip Story — Chapter ${safeIndex + 1} of ${totalScenes}: ${sceneTitle}`}
    >
      <style>{CHIP_STORY_CSS}</style>

      {/* Ultra-light edge scrims keep >85% of the viewport pure 3D WebGL silicon */}
      <div className="story-edge-top" aria-hidden="true" />
      <div className="story-edge-bottom" aria-hidden="true" />

      {/* Top-Center Cinema Header Pill */}
      <header id="story-header-pill" className="story-header-pill glass-surface">
        <div className="story-header-meta">
          <span
            className={`story-live-dot ${isPaused ? 'is-paused' : ''}`}
            aria-hidden="true"
          />
          <Film size={13} strokeWidth={2} color="#e08a4b" aria-hidden="true" />
          <span className="story-kicker">
            SILICA DOCUMENTARY
            <span className="story-kicker-sep">·</span>
            <span className="story-kicker-chapter">
              CHAPTER {safeIndex + 1} OF {totalScenes}
            </span>
          </span>
          <span className="story-header-divider" aria-hidden="true" />
          <span className="story-scene-title" title={sceneTitle}>
            {sceneTitle}
          </span>
        </div>

        <button
          id="btn-story-exit"
          type="button"
          className="story-exit-btn"
          onClick={() => onExit?.()}
          title="Exit 3D Chip Story (Esc)"
        >
          <X size={13} strokeWidth={2.2} />
          <span>Exit Story</span>
          <span className="story-kbd">(Esc)</span>
        </button>
      </header>

      {/* Bottom-Center Documentary Subtitle & 7-Chapter Scrubber Bar */}
      <section
        id="chip-story-bar"
        className="story-bar glass-surface"
        aria-label="Documentary controls and subtitles"
      >
        <div
          className="story-scrubber"
          style={{ gridTemplateColumns: `repeat(${totalScenes}, minmax(0, 1fr))` }}
          role="tablist"
          aria-label="Story chapters"
        >
          {scenes.map((item, idx) => {
            const shortTitle = getSceneShortTitle(item, idx);
            const isCurrent = idx === safeIndex;
            const isDone = idx < safeIndex;
            return (
              <button
                key={item?.id ?? idx}
                id={`btn-story-scene-${idx}`}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                aria-label={`Chapter ${idx + 1}: ${shortTitle}`}
                title={`Chapter ${idx + 1}: ${shortTitle}`}
                className={`story-seg-btn ${isCurrent ? 'is-active' : ''} ${
                  isDone ? 'is-done' : ''
                } ${isCurrent && isPaused ? 'is-paused' : ''}`}
                onClick={() => onJumpScene?.(idx)}
              >
                <span className="story-seg-tooltip" aria-hidden="true">
                  <span className="story-seg-tip-num">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{shortTitle}</span>
                </span>
                <span className="story-seg-track">
                  {(isDone || isCurrent) && (
                    <span className="story-seg-fill">
                      {isCurrent && autoAdvance && !isPaused && (
                        <span className="story-seg-sheen" aria-hidden="true" />
                      )}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div className="story-subtitle-wrap" aria-live="polite" aria-atomic="true">
          {telemetryLine && (
            <div className="story-telemetry-line">{telemetryLine}</div>
          )}
          <p key={safeIndex} className="story-subtitle-text">
            {subtitleText}
          </p>
        </div>

        <div className="story-footer">
          <div className="story-status-cluster">
            {isSpeaking ? (
              <span className="story-status-badge is-speaking">
                <span className="story-eq" aria-hidden="true">
                  <span className="story-eq-bar" />
                  <span className="story-eq-bar" />
                  <span className="story-eq-bar" />
                </span>
                <span>Narrating</span>
              </span>
            ) : isPaused ? (
              <span className="story-status-badge is-paused">
                <Pause size={11} strokeWidth={2.2} />
                <span>Paused</span>
              </span>
            ) : isMuted ? (
              <span className="story-status-badge is-muted">
                <VolumeX size={12} strokeWidth={2} />
                <span>Subtitles · Muted</span>
              </span>
            ) : (
              <span className="story-status-badge">
                <span>{autoAdvance ? 'Ready' : 'Ready when you are'}</span>
              </span>
            )}
            {onToggleAutoAdvance && (
              <button
                id="btn-story-autoadvance"
                type="button"
                className={`story-pace-btn ${autoAdvance ? 'is-auto' : ''}`}
                onClick={onToggleAutoAdvance}
                title={
                  autoAdvance
                    ? 'Auto-Play ON: advances after each chapter. Click for Self-Paced mode.'
                    : 'Self-Paced: waits patiently for you to click Next. Click for Auto-Play.'
                }
              >
                {autoAdvance ? 'Auto-Play' : 'Self-Paced'}
              </button>
            )}
            <span className="story-shortcut-hint">Space · ← / →</span>
          </div>

          <div className="story-transport">
            <button
              id="btn-story-prev"
              type="button"
              className="story-btn"
              disabled={isFirst}
              onClick={() => {
                if (!isFirst) onPrev?.();
              }}
              title="Previous chapter (Left Arrow)"
            >
              <ChevronLeft size={14} strokeWidth={2.1} />
              <span>Prev</span>
            </button>

            {onReplay && !isSpeaking && !isPaused ? (
              <button
                id="btn-story-replay"
                type="button"
                className="story-btn is-playpause"
                onClick={() => onReplay()}
                title="Replay this chapter narration"
              >
                <Play size={13} strokeWidth={2.3} />
                <span>Replay</span>
              </button>
            ) : (
              <button
                id="btn-story-playpause"
                type="button"
                className={`story-btn is-playpause ${isPaused ? 'is-paused' : ''}`}
                onClick={() => onTogglePause?.()}
                aria-pressed={isPaused}
                title={isPaused ? 'Resume story (Space)' : 'Pause story (Space)'}
              >
                {isPaused ? (
                  <>
                    <Play size={13} strokeWidth={2.3} />
                    <span>Play</span>
                  </>
                ) : (
                  <>
                    <Pause size={13} strokeWidth={2.3} />
                    <span>Pause</span>
                  </>
                )}
              </button>
            )}

            <button
              id="btn-story-next"
              type="button"
              className="story-btn is-primary"
              onClick={() => {
                if (onNext) onNext();
                else if (isLast) onExit?.();
              }}
              title={isLast ? 'Finish story and start Chapter 1 (Right Arrow)' : 'Next chapter (Right Arrow)'}
            >
              <span>{isLast ? 'Start Chapter 1' : 'Next'}</span>
              {isLast ? (
                <ArrowRight size={14} strokeWidth={2.3} />
              ) : (
                <ChevronRight size={14} strokeWidth={2.3} />
              )}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
