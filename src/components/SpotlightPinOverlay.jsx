import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Volume2, X } from 'lucide-react';

const CARD_WIDTH = 288;
const CARD_OFFSET_X = 90;
const CARD_DEFAULT_H = 244;
const DESKTOP_MIN_VW = 1024;
const DESKTOP_MIN_LEFT = 344;
const DESKTOP_MIN_TOP = 76;
const DESKTOP_BOTTOM_RESERVE = 112;
const NARROW_MARGIN_X = 16;
const NARROW_MIN_TOP = 68;
const DOCK_CLEARANCE = 104;
const EDGE_CORNER_INSET = 24;

const SPOTLIGHT_PIN_CSS = `
  @keyframes silicaBeaconPulse {
    0% {
      transform: translate(-50%, -50%) scale(0.92);
      opacity: 0.46;
    }
    70% {
      transform: translate(-50%, -50%) scale(1.68);
      opacity: 0;
    }
    100% {
      transform: translate(-50%, -50%) scale(1.68);
      opacity: 0;
    }
  }

  @keyframes silicaBeaconBreath {
    0%, 100% {
      transform: translate(-50%, -50%) scale(1);
      opacity: 0.82;
    }
    50% {
      transform: translate(-50%, -50%) scale(1.06);
      opacity: 1;
    }
  }

  @keyframes silicaSpotlightCardIn {
    from {
      opacity: 0;
      transform: scale(0.985);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes silicaSpotlightContentIn {
    from {
      opacity: 0;
      transform: translateY(3px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .spotlight-overlay {
    position: fixed;
    inset: 0;
    z-index: 36;
    pointer-events: none;
    overflow: hidden;
  }

  .spotlight-leader-svg {
    position: fixed;
    top: 0;
    left: 0;
    z-index: 1;
    pointer-events: none;
    overflow: visible;
  }

  .spotlight-beacon {
    position: fixed;
    top: 0;
    left: 0;
    z-index: 2;
    width: 0;
    height: 0;
    pointer-events: none;
    will-change: transform;
  }

  .spotlight-beacon-pulse {
    position: absolute;
    top: 0;
    left: 0;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 1px solid rgba(79, 209, 229, 0.44);
    transform: translate(-50%, -50%);
    animation: silicaBeaconPulse 2.8s cubic-bezier(0.22, 1, 0.36, 1) infinite;
  }

  .spotlight-beacon-ring {
    position: absolute;
    top: 0;
    left: 0;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 1.25px solid rgba(79, 209, 229, 0.54);
    background: rgba(79, 209, 229, 0.065);
    box-shadow:
      0 0 0 1px rgba(15, 19, 25, 0.48),
      0 0 12px rgba(79, 209, 229, 0.16);
    transform: translate(-50%, -50%);
    animation: silicaBeaconBreath 2.8s ease-in-out infinite;
  }

  .spotlight-beacon-dot {
    position: absolute;
    top: 0;
    left: 0;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    transform: translate(-50%, -50%);
    background: radial-gradient(
      circle at 36% 34%,
      #eefcff 0%,
      #4fd1e5 62%,
      #27a3b8 100%
    );
    box-shadow:
      0 0 0 2px rgba(15, 19, 25, 0.8),
      0 0 10px rgba(79, 209, 229, 0.56);
  }

  .spotlight-card.glass-surface {
    position: fixed;
    z-index: 3;
    pointer-events: auto;
    width: 288px;
    padding: 14px 15px 13px;
    border-radius: var(--radius-lg, 16px);
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.038) 0%, rgba(255, 255, 255, 0) 40%),
      rgba(15, 19, 25, 0.9);
    backdrop-filter: blur(22px) saturate(1.22);
    -webkit-backdrop-filter: blur(22px) saturate(1.22);
    border: 1px solid var(--hairline-strong, rgba(255, 255, 255, 0.14));
    box-shadow:
      var(--inset-light, inset 0 1px 0 rgba(255, 255, 255, 0.07)),
      var(--shadow-float, 0 16px 42px -12px rgba(0, 0, 0, 0.65), 0 4px 14px -4px rgba(0, 0, 0, 0.45));
    color: var(--text-primary, hsl(210 33% 95%));
    animation: silicaSpotlightCardIn 0.22s var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
  }

  .spotlight-body {
    animation: silicaSpotlightContentIn 0.2s var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
  }

  .spotlight-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 8px;
  }

  .spotlight-kicker {
    font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace);
    font-variant-numeric: tabular-nums;
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 0.075em;
    text-transform: uppercase;
    color: var(--accent-silicon, #4fd1e5);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .spotlight-header-actions {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    flex-shrink: 0;
  }

  .spotlight-icon-btn {
    width: 26px;
    height: 26px;
    border-radius: var(--radius-sm, 8px);
    display: inline-grid;
    place-items: center;
    color: var(--text-secondary, hsl(212 16% 68%));
    background: transparent;
    border: 1px solid transparent;
    transition:
      color 0.18s ease,
      background-color 0.18s ease,
      border-color 0.18s ease;
  }

  .spotlight-icon-btn:hover {
    color: var(--text-primary, hsl(210 33% 95%));
    background: var(--surface-hover, rgba(255, 255, 255, 0.06));
  }

  .spotlight-icon-btn.is-listen:hover {
    color: var(--accent-silicon, #4fd1e5);
    background: var(--accent-silicon-soft, rgba(79, 209, 229, 0.14));
  }

  .spotlight-icon-btn:focus-visible,
  .spotlight-nav-btn:focus-visible,
  .spotlight-done-btn:focus-visible {
    outline: 2px solid rgba(79, 209, 229, 0.65);
    outline-offset: 2px;
  }

  .spotlight-title {
    font-family: var(--font-display, 'Space Grotesk', system-ui, -apple-system, sans-serif);
    font-size: 15px;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.015em;
    color: var(--text-primary, hsl(210 33% 95%));
    margin: 0 0 6px;
  }

  .spotlight-summary {
    font-family: var(--font-sans, 'Inter', system-ui, -apple-system, sans-serif);
    font-size: 12.8px;
    line-height: 1.54;
    color: rgba(218, 227, 238, 0.85);
    margin: 0 0 11px;
  }

  .spotlight-analogy {
    background: rgba(224, 138, 75, 0.065);
    border: 1px solid rgba(255, 255, 255, 0.065);
    border-radius: 10px;
    padding: 9px 11px;
    margin-bottom: 12px;
  }

  .spotlight-analogy-label {
    font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace);
    font-size: 9.8px;
    font-weight: 500;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--accent-copper, #e08a4b);
    margin-bottom: 3px;
  }

  .spotlight-analogy-text {
    font-family: var(--font-sans, 'Inter', system-ui, -apple-system, sans-serif);
    font-size: 12.2px;
    line-height: 1.48;
    color: rgba(235, 240, 246, 0.88);
    margin: 0;
  }

  .spotlight-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding-top: 10px;
    border-top: 1px solid var(--hairline, rgba(255, 255, 255, 0.085));
  }

  .spotlight-nav {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  .spotlight-nav-btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 28px;
    padding: 0 9px;
    border-radius: var(--radius-sm, 8px);
    font-family: var(--font-sans, 'Inter', system-ui, -apple-system, sans-serif);
    font-size: 12px;
    font-weight: 500;
    color: var(--text-secondary, hsl(212 16% 68%));
    background: transparent;
    white-space: nowrap;
    transition:
      color 0.18s ease,
      background-color 0.18s ease;
  }

  .spotlight-nav-btn:hover {
    color: var(--text-primary, hsl(210 33% 95%));
    background: var(--surface-hover, rgba(255, 255, 255, 0.06));
  }

  .spotlight-nav-btn.is-next {
    color: var(--accent-silicon, #4fd1e5);
    background: rgba(79, 209, 229, 0.085);
    padding: 0 10px;
  }

  .spotlight-nav-btn.is-next:hover {
    color: #82e3f2;
    background: rgba(79, 209, 229, 0.16);
  }

  .spotlight-esc-hint {
    font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace);
    font-size: 10.5px;
    color: var(--text-muted, hsl(213 13% 48%));
    letter-spacing: 0.02em;
  }

  .spotlight-done-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 28px;
    padding: 0 12px;
    border-radius: var(--radius-pill, 999px);
    background: rgba(255, 255, 255, 0.085);
    border: 1px solid rgba(255, 255, 255, 0.13);
    font-family: var(--font-sans, 'Inter', system-ui, -apple-system, sans-serif);
    font-size: 12px;
    font-weight: 500;
    color: var(--text-primary, hsl(210 33% 95%));
    white-space: nowrap;
    flex-shrink: 0;
    transition:
      color 0.18s ease,
      background-color 0.18s ease,
      border-color 0.18s ease;
  }

  .spotlight-done-btn:hover {
    color: var(--accent-jade, #3ec99a);
    background: var(--accent-jade-soft, rgba(62, 201, 154, 0.14));
    border-color: rgba(62, 201, 154, 0.34);
  }

  @media (prefers-reduced-motion: reduce) {
    .spotlight-beacon-pulse,
    .spotlight-beacon-ring,
    .spotlight-card.glass-surface,
    .spotlight-body {
      animation: none;
    }
  }
`;

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function buildSpeechText(hotspot) {
  const parts = [];
  if (hotspot.label) {
    parts.push(String(hotspot.label).trim().replace(/[.!?]+$/, ''));
  }
  if (hotspot.summary) {
    parts.push(String(hotspot.summary).trim().replace(/[.!?]+$/, ''));
  }
  if (hotspot.analogy) {
    const cleanAnalogy = String(hotspot.analogy)
      .trim()
      .replace(/^think of it like\s+/i, '')
      .replace(/[.!?]+$/, '');
    if (cleanAnalogy) {
      parts.push(`Think of it like ${cleanAnalogy}`);
    }
  }
  return parts.length > 0 ? `${parts.join('. ')}.` : '';
}

function computeCardLayout(bx, by, vw, vh, cardH, tourActive = false) {
  const isDesktop = vw >= DESKTOP_MIN_VW;
  const cardW = Math.min(CARD_WIDTH, Math.max(240, vw - NARROW_MARGIN_X * 2));
  const minLeft = isDesktop ? DESKTOP_MIN_LEFT : NARROW_MARGIN_X;
  const maxLeft = Math.max(minLeft, vw - cardW - NARROW_MARGIN_X);

  const minTop = isDesktop ? DESKTOP_MIN_TOP : NARROW_MIN_TOP;
  const rawMaxTop = isDesktop
    ? Math.min(vh - DESKTOP_BOTTOM_RESERVE - cardH, vh - cardH - DOCK_CLEARANCE)
    : Math.min(vh - cardH - 88, vh - 220);
  const maxTop = Math.max(minTop, rawMaxTop);

  // On desktop, always dock the 3D Spotlight cleanly in the right cleanroom rail
  // so the center 3D silicon hero stays 100% unobstructed and the Tour Card never overlaps.
  if (isDesktop) {
    const rightRailLeft = Math.round(Math.max(minLeft, vw - cardW - 22));
    const preferredTop = tourActive ? minTop : clamp(Math.round(by - cardH * 0.44), minTop, maxTop);
    return {
      cardLeft: rightRailLeft,
      cardTop: preferredTop,
      cardW,
      cardH,
    };
  }

  // Narrow / mobile fallback: offset smoothly away from beacon
  const rightLeft = clamp(bx + CARD_OFFSET_X, minLeft, maxLeft);
  const leftLeft = clamp(bx - CARD_OFFSET_X - cardW, minLeft, maxLeft);
  const placeRight = bx <= vw / 2;
  const cardLeft = Math.round(placeRight ? rightLeft : leftLeft);

  const overlapsHoriz = bx >= cardLeft - 24 && bx <= cardLeft + cardW + 24;
  let idealTop = by - cardH * 0.42;
  if (overlapsHoriz) {
    const canFitBelow = by + 42 + cardH <= vh - 80;
    idealTop = canFitBelow ? by + 42 : by - cardH - 42;
  }

  const cardTop = Math.round(clamp(idealTop, minTop, maxTop));
  return { cardLeft, cardTop, cardW, cardH };
}

function computeLeaderPath(bx, by, cardLeft, cardTop, cardW, cardH) {
  const cardRight = cardLeft + cardW;
  const cardBottom = cardTop + cardH;
  const yInset = Math.min(EDGE_CORNER_INSET, cardH / 2);
  const xInset = Math.min(EDGE_CORNER_INSET, cardW / 2);

  let anchorX;
  let anchorY;

  if (bx < cardLeft) {
    anchorX = cardLeft;
    // Prefer upper-third anchor so the elbow rises above foreground pads cleanly
    const targetY = by > cardTop + cardH * 0.65 ? Math.max(cardTop + yInset + 18, by - 56) : by;
    anchorY = clamp(targetY, cardTop + yInset, cardBottom - yInset);
  } else if (bx > cardRight) {
    anchorX = cardRight;
    anchorY = clamp(by, cardTop + yInset, cardBottom - yInset);
  } else if (by < cardTop) {
    anchorX = clamp(bx, cardLeft + xInset, cardRight - xInset);
    anchorY = cardTop;
  } else if (by > cardBottom) {
    anchorX = clamp(bx, cardLeft + xInset, cardRight - xInset);
    anchorY = cardBottom;
  } else {
    return null;
  }

  const dist = Math.hypot(anchorX - bx, anchorY - by);
  if (dist < 14) return null;

  // Build clean 2-segment technical drafting elbow (45-deg step + crisp horizontal landing)
  const dx = anchorX - bx;
  const dy = anchorY - by;
  if (bx < cardLeft && Math.abs(dx) > 54) {
    const elbowRise = Math.abs(dy) >= 16 ? dy : -Math.min(34, Math.max(0, by - (cardTop + yInset)));
    const stepX = Math.min(Math.abs(dx) * 0.32, Math.max(24, Math.abs(elbowRise)));
    const midX = Math.round(bx + stepX);
    const midY = Math.round(clamp(by + elbowRise, cardTop + yInset, cardBottom - yInset));
    return {
      points: `${bx},${by} ${midX},${midY} ${anchorX},${midY}`,
      anchor: { x: anchorX, y: midY },
    };
  }

  return {
    points: `${bx},${by} ${anchorX},${anchorY}`,
    anchor: { x: anchorX, y: anchorY },
  };
}

export function SpotlightPinOverlay({
  hotspot,
  screenPos,
  index = 0,
  total = 1,
  tourActive = false,
  isSpeaking = false,
  onPrev,
  onNext,
  onSpeak,
  onClose,
}) {
  const cardRef = useRef(null);
  const [cardHeight, setCardHeight] = useState(CARD_DEFAULT_H);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  const isVisible = Boolean(
    hotspot &&
      screenPos &&
      screenPos.visible &&
      Number.isFinite(screenPos.x) &&
      Number.isFinite(screenPos.y)
  );

  const safeTotal = Math.max(1, Number.isFinite(total) ? Math.floor(total) : 1);
  const safeIndex = clamp(Number.isFinite(index) ? Math.floor(index) : 0, 0, safeTotal - 1);
  const hotspotKey = hotspot?.id ?? hotspot?.label ?? String(safeIndex);

  useEffect(() => {
    if (!isVisible) return;
    const handleResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isVisible]);

  useLayoutEffect(() => {
    if (!isVisible) return;
    const el = cardRef.current;
    if (!el) return;

    const updateHeight = () => {
      const nextH = Math.round(el.getBoundingClientRect().height);
      if (nextH > 0) {
        setCardHeight((prev) => (prev === nextH ? prev : nextH));
      }
    };

    updateHeight();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isVisible, hotspotKey]);

  useEffect(() => {
    if (!isVisible) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isVisible, onClose]);

  if (!isVisible) return null;

  const bx = screenPos.x;
  const by = screenPos.y;
  const { cardLeft, cardTop, cardW, cardH } = computeCardLayout(
    bx,
    by,
    viewport.w,
    viewport.h,
    cardHeight,
    tourActive
  );
  const leader = computeLeaderPath(bx, by, cardLeft, cardTop, cardW, cardH);

  const handleSpeak = () => {
    if (!onSpeak) return;
    const spokenText = buildSpeechText(hotspot);
    onSpeak(spokenText, hotspot.label || '3D Part Spotlight');
  };

  return (
    <div
      id="spotlight-pin-overlay"
      className="spotlight-overlay"
      role="region"
      aria-label={`3D Part Spotlight: ${hotspot.label || 'Component'}`}
    >
      <style>{SPOTLIGHT_PIN_CSS}</style>

      {/* Delicate Precision Angled SVG Leader Line from 3D Beacon to Right-Rail Card */}
      {leader && (
        <svg
          className="spotlight-leader-svg"
          width={viewport.w}
          height={viewport.h}
          viewBox={`0 0 ${viewport.w} ${viewport.h}`}
          aria-hidden="true"
        >
          <polyline
            points={leader.points}
            fill="none"
            stroke="rgba(11, 14, 19, 0.45)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points={leader.points}
            fill="none"
            stroke="rgba(79, 209, 229, 0.56)"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx={leader.anchor.x}
            cy={leader.anchor.y}
            r="2.75"
            fill="#4fd1e5"
            stroke="rgba(15, 19, 25, 0.85)"
            strokeWidth="1.25"
          />
        </svg>
      )}

      {/* Precision 3D Target Beacon anchored at exact projected coordinates */}
      <div
        className="spotlight-beacon"
        style={{ transform: `translate3d(${bx}px, ${by}px, 0)` }}
        aria-hidden="true"
      >
        <span className="spotlight-beacon-pulse" />
        <span className="spotlight-beacon-ring" />
        <span className="spotlight-beacon-dot" />
      </div>

      {/* Clean Right-Rail Smoked-Graphite Glass Callout Card */}
      <section
        ref={cardRef}
        id="spotlight-pin-card"
        className="spotlight-card glass-surface"
        style={{ left: cardLeft, top: cardTop, width: cardW }}
        role="dialog"
        aria-modal="false"
        aria-label={hotspot.label || '3D Part Spotlight'}
      >
        <div className="spotlight-header">
          <span className="spotlight-kicker">
            3D PART SPOTLIGHT · {safeIndex + 1} OF {safeTotal}
          </span>
          <div className="spotlight-header-actions">
            <button
              id="btn-spotlight-listen"
              type="button"
              className="spotlight-icon-btn is-listen"
              style={
                isSpeaking
                  ? { color: '#4fd1e5', background: 'rgba(79, 209, 229, 0.14)' }
                  : undefined
              }
              onClick={handleSpeak}
              title={isSpeaking ? 'Speaking — click to replay' : 'Listen to explanation'}
              aria-label="Listen to explanation"
            >
              <Volume2 size={13} strokeWidth={2} />
            </button>
            <button
              id="btn-spotlight-close"
              type="button"
              className="spotlight-icon-btn"
              onClick={() => onClose?.()}
              title="Close spotlight (Esc)"
              aria-label="Close spotlight"
            >
              <X size={13} strokeWidth={2.1} />
            </button>
          </div>
        </div>

        <div key={hotspotKey} className="spotlight-body">
          {hotspot.label && <h3 className="spotlight-title">{hotspot.label}</h3>}
          {hotspot.summary && <p className="spotlight-summary">{hotspot.summary}</p>}

          {hotspot.analogy && (
            <div className="spotlight-analogy">
              <div className="spotlight-analogy-label">Think of it like</div>
              <p className="spotlight-analogy-text">{hotspot.analogy}</p>
            </div>
          )}
        </div>

        <div className="spotlight-footer">
          {safeTotal > 1 ? (
            <div className="spotlight-nav">
              <button
                id="btn-spotlight-prev"
                type="button"
                className="spotlight-nav-btn"
                onClick={() => onPrev?.()}
                title="Previous part"
              >
                ← Prev
              </button>
              <button
                id="btn-spotlight-next"
                type="button"
                className="spotlight-nav-btn is-next"
                onClick={() => onNext?.()}
                title="Next part"
              >
                Next Part →
              </button>
            </div>
          ) : (
            <span className="spotlight-esc-hint">Esc to close</span>
          )}

          <button
            id="btn-spotlight-done"
            type="button"
            className="spotlight-done-btn"
            onClick={() => onClose?.()}
          >
            Got it
          </button>
        </div>
      </section>
    </div>
  );
}
