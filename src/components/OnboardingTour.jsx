import { useEffect, useState, useCallback } from 'react';
import { ArrowLeft, ArrowRight, Crosshair, Sparkles, Volume2, VolumeX, X, Zap } from 'lucide-react';
import { TOUR_STEPS } from '../data/beginnerGuide';

const CARD_W = 396;
const CARD_EST_H = 248;
const PAD = 10;

function computeCardPosition(rect, placement, vw, vh) {
  const margin = 18;
  const maxLeft = Math.max(margin, vw - CARD_W - margin);
  const maxTop = Math.max(margin, vh - CARD_EST_H - margin);

  if (!rect || placement === 'bottom-center') {
    return {
      left: Math.round((vw - CARD_W) / 2),
      bottom: 26,
      top: 'auto',
    };
  }

  let left = rect.left + rect.width / 2 - CARD_W / 2;

  if (placement === 'top') {
    const bottomOffset = Math.max(margin, Math.round(vh - rect.top + 16));
    return {
      left: Math.round(Math.max(margin, Math.min(maxLeft, left))),
      top: 'auto',
      bottom: bottomOffset,
    };
  }

  let top = rect.bottom + 18;

  if (placement === 'right') {
    left = rect.right + 18;
    top = rect.top + 8;
    if (left + CARD_W > vw - margin) {
      left = Math.max(margin, rect.left);
      top = rect.bottom + 16;
    }
  } else if (placement === 'bottom-start') {
    left = rect.left;
    top = rect.bottom + 16;
  } else if (placement === 'bottom-end') {
    left = rect.right - CARD_W;
    top = rect.bottom + 16;
  } else {
    // 'bottom'
    left = rect.left + rect.width / 2 - CARD_W / 2;
    top = rect.bottom + 16;
  }

  return {
    left: Math.round(Math.max(margin, Math.min(maxLeft, left))),
    top: Math.round(Math.max(margin, Math.min(maxTop, top))),
    bottom: 'auto',
  };
}

export function OnboardingTour({
  active,
  stepIndex,
  mosfetGateV,
  spotlightDemoActive = false,
  voiceEnabled = true,
  isSpeaking = false,
  onToggleVoice,
  onReplayVoice,
  onStepChange,
  onTryMosfetDemo,
  onTrySpotlightDemo,
  onComplete,
  onSkip,
}) {
  const [rect, setRect] = useState(null);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1440,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  const step = TOUR_STEPS[stepIndex] || TOUR_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  const measure = useCallback(() => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    setViewport({ w, h });

    if (!step?.target) {
      setRect(null);
      return;
    }
    const el = document.querySelector(step.target);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) {
      setRect(null);
      return;
    }
    setRect({
      left: r.left - PAD,
      top: r.top - PAD,
      width: r.width + PAD * 2,
      height: r.height + PAD * 2,
      right: r.right + PAD,
      bottom: r.bottom + PAD,
    });
  }, [step]);

  useEffect(() => {
    if (!active) return;
    const id = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('resize', measure);
    };
  }, [active, measure]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onSkip();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        if (isLast) onComplete();
        else onStepChange(stepIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (!isFirst) onStepChange(stepIndex - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, isFirst, isLast, stepIndex, onStepChange, onComplete, onSkip]);

  if (!active || !step) return null;

  const cardPos = computeCardPosition(rect, step.placement, viewport.w, viewport.h);
  const switchIsOn = mosfetGateV >= 0.9;

  return (
    <div
      id="onboarding-tour-layer"
      className="tour-layer"
      role="dialog"
      aria-modal="false"
      aria-label={`SILICA Guided Tour: ${step.title}`}
    >
      {/* Soft spotlight backdrop with live rounded cutout around the target UI element */}
      {rect ? (
        <svg
          className="tour-spotlight-svg"
          width={viewport.w}
          height={viewport.h}
          viewBox={`0 0 ${viewport.w} ${viewport.h}`}
          aria-hidden="true"
        >
          <defs>
            <mask id="silica-tour-mask">
              <rect x="0" y="0" width={viewport.w} height={viewport.h} fill="white" />
              <rect
                x={Math.max(0, rect.left)}
                y={Math.max(0, rect.top)}
                width={rect.width}
                height={rect.height}
                rx="18"
                ry="18"
                fill="black"
              />
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width={viewport.w}
            height={viewport.h}
            fill="rgba(6, 9, 14, 0.68)"
            mask="url(#silica-tour-mask)"
          />
          <rect
            x={Math.max(0, rect.left)}
            y={Math.max(0, rect.top)}
            width={rect.width}
            height={rect.height}
            rx="18"
            ry="18"
            fill="none"
            stroke="rgba(79, 209, 229, 0.78)"
            strokeWidth="2"
          />
        </svg>
      ) : (
        <div className="tour-stage-vignette" aria-hidden="true" />
      )}

      {/* Calm, bite-sized Tour Card */}
      <section
        id="onboarding-tour-card"
        className="tour-card glass-surface"
        style={{
          left: cardPos.left,
          top: cardPos.top,
          bottom: cardPos.bottom,
          width: Math.min(CARD_W, viewport.w - 32),
        }}
      >
        <div className="tour-head">
          <span className="tour-kicker mono">
            <Sparkles size={11} strokeWidth={2.1} color="#4fd1e5" />
            {step.kicker}
          </span>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            {onReplayVoice && (
              <button
                id="btn-tour-voice"
                type="button"
                className={`tour-voice-pill ${isSpeaking ? 'is-speaking' : ''}`}
                onClick={() => (voiceEnabled ? onReplayVoice() : onToggleVoice?.())}
                title={voiceEnabled ? 'Replay voice narration for this step' : 'Enable voice narration'}
              >
                {voiceEnabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
                <span>{voiceEnabled ? (isSpeaking ? 'Speaking' : 'Listen') : 'Muted'}</span>
              </button>
            )}
            <button
              id="btn-tour-skip"
              type="button"
              className="mission-icon-btn"
              onClick={onSkip}
              title="Close tour (Esc)"
              aria-label="Close guided tour"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        <h2 className="tour-title">{step.title}</h2>
        <p className="tour-body">{step.body}</p>

        {step.interactiveDemo === 'spotlightGlass' && onTrySpotlightDemo && (
          <button
            id="btn-tour-try-spotlight"
            type="button"
            className={`tour-demo-btn ${spotlightDemoActive ? 'is-on' : ''}`}
            onClick={onTrySpotlightDemo}
          >
            <Crosshair size={14} strokeWidth={2.1} />
            <span>
              {spotlightDemoActive
                ? 'Glass Layer Highlighted — Click to Reset'
                : 'Try It: Highlight the Atomic Glass →'}
            </span>
          </button>
        )}

        {step.interactiveDemo === 'toggleMosfetSwitch' && (
          <button
            id="btn-tour-try-mosfet"
            type="button"
            className={`tour-demo-btn ${switchIsOn ? 'is-on' : ''}`}
            onClick={onTryMosfetDemo}
          >
            <Zap size={14} strokeWidth={2.2} />
            <span>
              {switchIsOn
                ? 'Switch is ON (1.45 V) — Click to Turn OFF'
                : 'Try It: Turn Switch ON (1.45 V) →'}
            </span>
          </button>
        )}

        <p className="tour-tip">
          {step.interactiveDemo === 'spotlightGlass' && spotlightDemoActive
            ? 'Look at the glowing cyan beacon and right-hand card explaining that exact glass layer — click Next whenever you are ready.'
            : step.interactiveDemo === 'toggleMosfetSwitch' && switchIsOn
              ? 'See the glowing cyan river of electrons light up under the Gate? Click Next to finish the quick tour.'
              : step.tip}
        </p>

        <div className="tour-footer">
          <div className="tour-dots" aria-hidden="true">
            {TOUR_STEPS.map((s, idx) => (
              <span
                key={s.id}
                className={`tour-dot ${
                  idx === stepIndex ? 'is-active' : idx < stepIndex ? 'is-done' : ''
                }`}
              />
            ))}
          </div>

          <div className="tour-nav-btns">
            {!isFirst && (
              <button
                id="btn-tour-prev"
                type="button"
                className="text-link-btn"
                onClick={() => onStepChange(stepIndex - 1)}
              >
                <ArrowLeft size={13} />
                <span>Back</span>
              </button>
            )}

            <button
              id="btn-tour-next"
              type="button"
              className="tour-next-btn"
              onClick={() => (isLast ? onComplete() : onStepChange(stepIndex + 1))}
            >
              <span>{isLast ? 'Start Exploring' : 'Next'}</span>
              <ArrowRight size={13} strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
