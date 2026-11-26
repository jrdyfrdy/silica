import { useState, useRef, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  Film,
  Play,
  Pause,
  Square,
  RotateCcw,
} from 'lucide-react';

const SPEECH_RATES = [
  { value: 0.85, label: '0.85×', id: 'btn-rate-0.85' },
  { value: 1.0, label: '1.0×', id: 'btn-rate-1.0' },
  { value: 1.15, label: '1.15×', id: 'btn-rate-1.15' },
  { value: 1.3, label: '1.3×', id: 'btn-rate-1.3' },
];

function formatVoiceName(voice) {
  if (!voice) return 'Studio Voice';
  const raw = String(voice.label || voice.name || voice.voiceURI || 'Studio Voice').trim();
  const lang = voice.lang ? String(voice.lang).trim() : '';

  let short = raw
    .replace(/^Microsoft\s+/i, '')
    .replace(/^Apple\s+/i, '')
    .replace(/\s+Online\s*\(Natural\)/i, ' · Natural')
    .replace(/\s*\(Natural\)/i, ' · Natural')
    .replace(/\s*-\s*English\s*\([^)]+\)/i, '')
    .replace(/\s+Desktop$/i, '')
    .trim();

  if (short.length > 26) {
    short = `${short.slice(0, 25).trim()}…`;
  }

  if (lang && !short.toLowerCase().includes(lang.toLowerCase())) {
    return `${short} (${lang})`;
  }
  return short;
}

function getVoiceKey(voice, preferURI) {
  if (!voice) return '';
  if (preferURI) return voice.voiceURI || voice.uri || voice.name || voice.id || '';
  return voice.name || voice.voiceURI || voice.uri || voice.id || '';
}

const SHARED_EQ_CSS = `
  @keyframes silicaEqPulseA {
    0%, 100% { transform: scaleY(0.32); }
    45% { transform: scaleY(1); }
    72% { transform: scaleY(0.55); }
  }
  @keyframes silicaEqPulseB {
    0%, 100% { transform: scaleY(0.85); }
    35% { transform: scaleY(0.34); }
    75% { transform: scaleY(1); }
  }
  @keyframes silicaEqPulseC {
    0%, 100% { transform: scaleY(0.45); }
    50% { transform: scaleY(0.95); }
    82% { transform: scaleY(0.28); }
  }
  @keyframes silicaDotPulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.45; transform: scale(0.8); }
  }
  :where(.eq-bars) {
    display: inline-flex;
    align-items: flex-end;
    gap: 2px;
    height: 12px;
    width: 10px;
    flex-shrink: 0;
  }
  :where(.eq-bar) {
    width: 2px;
    height: 100%;
    border-radius: 1px;
    background: var(--accent-silicon, #4fd1e5);
    transform-origin: bottom center;
    will-change: transform;
  }
  :where(.eq-bars .eq-bar:nth-child(1)) {
    animation: silicaEqPulseA 0.82s ease-in-out infinite;
  }
  :where(.eq-bars .eq-bar:nth-child(2)) {
    animation: silicaEqPulseB 0.68s ease-in-out infinite;
  }
  :where(.eq-bars .eq-bar:nth-child(3)) {
    animation: silicaEqPulseC 0.92s ease-in-out infinite;
  }
  :where(.eq-bars.is-paused .eq-bar) {
    animation: none;
    background: var(--accent-amber, #f59e42);
    opacity: 0.82;
  }
  :where(.eq-bars.is-paused .eq-bar:nth-child(1)) { transform: scaleY(0.42); }
  :where(.eq-bars.is-paused .eq-bar:nth-child(2)) { transform: scaleY(0.72); }
  :where(.eq-bars.is-paused .eq-bar:nth-child(3)) { transform: scaleY(0.5); }
`;

const NARRATOR_MENU_CSS = `
  ${SHARED_EQ_CSS}
  .narrator-menu-wrap {
    position: relative;
    display: inline-flex;
    align-items: center;
  }
  .util-btn.narrator-trigger.is-speaking {
    color: var(--accent-silicon, #4fd1e5);
    border-color: rgba(79, 209, 229, 0.44);
    background: rgba(79, 209, 229, 0.13);
    box-shadow:
      var(--inset-light, inset 0 1px 0 rgba(255, 255, 255, 0.08)),
      0 0 0 1px rgba(79, 209, 229, 0.22),
      0 0 20px -4px rgba(79, 209, 229, 0.48),
      var(--shadow-float, 0 16px 42px -12px rgba(0, 0, 0, 0.65));
  }
  .util-btn.narrator-trigger.is-muted {
    color: var(--text-muted, hsl(213 13% 48%));
  }
  .quality-popover.narrator-popover {
    width: 272px;
    max-width: calc(100vw - 24px);
    padding: 12px;
    z-index: 28;
    border: 1px solid var(--hairline-strong, rgba(255, 255, 255, 0.14));
  }
  :where(.narrator-pop-head) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 0 2px 10px;
    margin-bottom: 8px;
    border-bottom: 1px solid var(--hairline, rgba(255, 255, 255, 0.085));
  }
  :where(.narrator-pop-title) {
    font-family: var(--font-display, 'Space Grotesk', system-ui, sans-serif);
    font-size: 12.5px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--text-primary, hsl(210 33% 95%));
  }
  :where(.narrator-status-pill) {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 8px;
    border-radius: var(--radius-pill, 999px);
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    border: 1px solid transparent;
  }
  :where(.narrator-status-dot) {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: currentColor;
    flex-shrink: 0;
  }
  :where(.narrator-status-pill.is-speaking) {
    color: var(--accent-silicon, #4fd1e5);
    background: var(--accent-silicon-soft, rgba(79, 209, 229, 0.14));
    border-color: rgba(79, 209, 229, 0.28);
  }
  :where(.narrator-status-pill.is-speaking .narrator-status-dot) {
    animation: silicaDotPulse 1.2s ease-in-out infinite;
  }
  :where(.narrator-status-pill.is-paused) {
    color: var(--accent-amber, #f59e42);
    background: rgba(245, 158, 66, 0.13);
    border-color: rgba(245, 158, 66, 0.28);
  }
  :where(.narrator-status-pill.is-ready) {
    color: var(--accent-jade, #3ec99a);
    background: var(--accent-jade-soft, rgba(62, 201, 154, 0.14));
    border-color: rgba(62, 201, 154, 0.26);
  }
  :where(.narrator-status-pill.is-muted) {
    color: var(--text-muted, hsl(213 13% 48%));
    background: rgba(255, 255, 255, 0.05);
    border-color: var(--hairline, rgba(255, 255, 255, 0.085));
  }
  :where(.narrator-toggles) {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-bottom: 10px;
  }
  :where(.narrator-toggle-row) {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 9px;
    border-radius: var(--radius-sm, 8px);
    background: rgba(255, 255, 255, 0.025);
    border: 1px solid transparent;
    text-align: left;
    transition: background-color 0.16s ease, border-color 0.16s ease;
  }
  :where(.narrator-toggle-row:hover) {
    background: var(--surface-hover, rgba(255, 255, 255, 0.06));
    border-color: var(--hairline, rgba(255, 255, 255, 0.085));
  }
  :where(.narrator-toggle-copy) {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }
  :where(.narrator-toggle-title) {
    font-size: 12.2px;
    font-weight: 500;
    color: var(--text-primary, hsl(210 33% 95%));
    line-height: 1.3;
  }
  :where(.narrator-toggle-sub) {
    font-size: 10.6px;
    color: var(--text-muted, hsl(213 13% 48%));
    line-height: 1.3;
  }
  :where(.narrator-pill-switch) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 38px;
    height: 22px;
    padding: 0 8px;
    border-radius: var(--radius-pill, 999px);
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.05em;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid var(--hairline, rgba(255, 255, 255, 0.085));
    color: var(--text-muted, hsl(213 13% 48%));
    flex-shrink: 0;
    transition: background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease;
  }
  :where(.narrator-pill-switch.is-on) {
    background: var(--accent-silicon-soft, rgba(79, 209, 229, 0.16));
    border-color: rgba(79, 209, 229, 0.36);
    color: var(--accent-silicon, #4fd1e5);
  }
  :where(.narrator-pill-switch.is-on-jade) {
    background: var(--accent-jade-soft, rgba(62, 201, 154, 0.16));
    border-color: rgba(62, 201, 154, 0.34);
    color: var(--accent-jade, #3ec99a);
  }
  :where(.narrator-section) {
    padding-top: 9px;
    margin-top: 9px;
    border-top: 1px solid var(--hairline, rgba(255, 255, 255, 0.085));
  }
  :where(.narrator-section-head) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 6px;
    padding: 0 2px;
  }
  :where(.narrator-kicker) {
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 10px;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--text-muted, hsl(213 13% 48%));
  }
  :where(.narrator-rate-readout) {
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 10.5px;
    color: var(--accent-silicon, #4fd1e5);
  }
  :where(.narrator-rate-group) {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    width: 100%;
    padding: 2px;
    gap: 2px;
  }
  :where(.narrator-rate-btn) {
    height: 26px;
    padding: 0 4px;
    font-size: 11px;
    justify-content: center;
    text-align: center;
  }
  :where(.narrator-select-wrap) {
    position: relative;
    width: 100%;
  }
  :where(.narrator-select) {
    width: 100%;
    height: 32px;
    padding: 0 28px 0 10px;
    border-radius: var(--radius-sm, 8px);
    background: rgba(7, 10, 15, 0.78);
    border: 1px solid var(--hairline-strong, rgba(255, 255, 255, 0.14));
    color: var(--text-primary, hsl(210 33% 95%));
    font-family: var(--font-sans, 'Inter', system-ui, sans-serif);
    font-size: 11.8px;
    appearance: none;
    -webkit-appearance: none;
    cursor: pointer;
    outline: none;
    text-overflow: ellipsis;
    transition: border-color 0.16s ease, background-color 0.16s ease;
  }
  :where(.narrator-select:hover) {
    border-color: rgba(255, 255, 255, 0.24);
    background: rgba(10, 14, 21, 0.88);
  }
  :where(.narrator-select:focus) {
    border-color: rgba(79, 209, 229, 0.55);
  }
  :where(.narrator-select option) {
    background: #0d1218;
    color: #eef3f8;
  }
  :where(.narrator-select-chevron) {
    position: absolute;
    right: 9px;
    top: 50%;
    transform: translateY(-50%);
    pointer-events: none;
    color: var(--text-muted, hsl(213 13% 48%));
  }
  :where(.narrator-action-row) {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 8px;
  }
  :where(.narrator-mini-btn) {
    flex: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 30px;
    padding: 0 10px;
    border-radius: var(--radius-sm, 8px);
    background: rgba(255, 255, 255, 0.055);
    border: 1px solid var(--hairline, rgba(255, 255, 255, 0.085));
    font-size: 11.5px;
    font-weight: 500;
    color: var(--text-secondary, hsl(212 16% 68%));
    transition: background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease;
  }
  :where(.narrator-mini-btn:hover) {
    background: rgba(255, 255, 255, 0.11);
    color: var(--text-primary, hsl(210 33% 95%));
    border-color: var(--hairline-strong, rgba(255, 255, 255, 0.14));
  }
  :where(.narrator-mini-btn.is-stop:hover) {
    background: rgba(224, 138, 75, 0.14);
    border-color: rgba(224, 138, 75, 0.34);
    color: var(--accent-copper, #e08a4b);
  }
  :where(.narrator-story-btn) {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 9px 11px;
    border-radius: var(--radius-md, 12px);
    background:
      linear-gradient(135deg, rgba(224, 138, 75, 0.14) 0%, rgba(79, 209, 229, 0.12) 100%),
      rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(224, 138, 75, 0.32);
    text-align: left;
    transition: transform 0.16s var(--ease-out, ease), border-color 0.16s ease, background-color 0.16s ease;
  }
  :where(.narrator-story-btn:hover) {
    transform: translateY(-1px);
    border-color: rgba(79, 209, 229, 0.48);
    background:
      linear-gradient(135deg, rgba(224, 138, 75, 0.2) 0%, rgba(79, 209, 229, 0.18) 100%),
      rgba(255, 255, 255, 0.05);
  }
  :where(.narrator-story-btn:active) {
    transform: translateY(0);
  }
  :where(.narrator-story-icon) {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    display: grid;
    place-items: center;
    background: rgba(224, 138, 75, 0.16);
    border: 1px solid rgba(224, 138, 75, 0.3);
    color: var(--accent-copper, #e08a4b);
    flex-shrink: 0;
  }
  :where(.narrator-story-copy) {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
    flex: 1;
  }
  :where(.narrator-story-title) {
    font-family: var(--font-display, 'Space Grotesk', system-ui, sans-serif);
    font-size: 12.2px;
    font-weight: 600;
    color: var(--text-primary, hsl(210 33% 95%));
    line-height: 1.25;
  }
  :where(.narrator-story-meta) {
    font-size: 10px;
    color: var(--accent-silicon, #4fd1e5);
    letter-spacing: 0.02em;
  }
  :where(.narrator-story-play) {
    color: var(--text-primary, hsl(210 33% 95%));
    opacity: 0.85;
    flex-shrink: 0;
  }
`;

const CAPTION_BAR_CSS = `
  ${SHARED_EQ_CSS}
  @keyframes silicaCaptionSlideIn {
    from {
      opacity: 0;
      transform: translate(-50%, -6px);
    }
    to {
      opacity: 1;
      transform: translate(-50%, 0);
    }
  }
  .narration-caption.glass-surface {
    position: fixed;
    top: 66px;
    left: 50%;
    transform: translateX(-50%);
    max-width: min(620px, calc(100vw - 380px));
    z-index: 24;
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 8px 10px 8px 14px;
    border-radius: var(--radius-pill, 999px);
    border: 1px solid rgba(79, 209, 229, 0.22);
    background:
      linear-gradient(180deg, rgba(79, 209, 229, 0.045) 0%, rgba(255, 255, 255, 0) 100%),
      var(--surface-glass-strong, rgba(13, 17, 23, 0.88));
    animation: silicaCaptionSlideIn 0.22s var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
  }
  .narration-caption.glass-surface.is-paused {
    border-color: rgba(245, 158, 66, 0.28);
  }
  :where(.narration-caption-body) {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
    flex: 1;
  }
  :where(.narration-caption-kicker) {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 9.5px;
    font-weight: 500;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--accent-copper, #e08a4b);
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  :where(.narration-caption-paused-tag) {
    color: var(--accent-amber, #f59e42);
  }
  :where(.narration-caption-text) {
    font-family: var(--font-sans, 'Inter', system-ui, sans-serif);
    font-size: 12.5px;
    line-height: 1.38;
    color: var(--text-primary, hsl(210 33% 95%));
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  :where(.narration-caption-controls) {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    flex-shrink: 0;
    padding-left: 4px;
    border-left: 1px solid var(--hairline, rgba(255, 255, 255, 0.085));
  }
  :where(.narration-caption-btn) {
    width: 26px;
    height: 26px;
    border-radius: var(--radius-pill, 999px);
    display: grid;
    place-items: center;
    color: var(--text-secondary, hsl(212 16% 68%));
    transition: background-color 0.16s ease, color 0.16s ease;
  }
  :where(.narration-caption-btn:hover) {
    background: rgba(255, 255, 255, 0.1);
    color: var(--text-primary, hsl(210 33% 95%));
  }
  :where(.narration-caption-btn.is-stop:hover) {
    background: rgba(224, 138, 75, 0.16);
    color: var(--accent-copper, #e08a4b);
  }
  @media (max-width: 900px) {
    :where(.narration-caption) {
      top: 58px;
      max-width: calc(100vw - 24px);
      border-radius: var(--radius-lg, 16px);
    }
  }
`;

export function NarratorMenuButton({
  audioState,
  voices = [],
  onToggleVoice,
  onToggleSfx,
  onChangeRate,
  onSelectVoice,
  onReplay,
  onStop,
  onStartStory,
}) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (anchorRef.current && !anchorRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const state = audioState || {};
  const voiceEnabled = state.voiceEnabled !== undefined ? Boolean(state.voiceEnabled) : true;
  const sfxEnabled = state.sfxEnabled !== undefined ? Boolean(state.sfxEnabled) : true;
  const speaking = Boolean(state.speaking);
  const paused = Boolean(state.paused);
  const isActivelySpeaking = speaking && !paused;
  const currentRate = Number(state.rate) || 1.0;

  let statusText = 'Ready';
  let statusClass = 'is-ready';
  if (isActivelySpeaking) {
    statusText = 'Speaking';
    statusClass = 'is-speaking';
  } else if (paused) {
    statusText = 'Paused';
    statusClass = 'is-paused';
  } else if (!voiceEnabled) {
    statusText = 'Muted';
    statusClass = 'is-muted';
  }

  const voiceList = Array.isArray(voices) ? voices : [];
  const preferURI = Object.prototype.hasOwnProperty.call(state, 'voiceURI');
  const activeVoiceRaw = preferURI
    ? state.voiceURI ?? ''
    : state.voiceName ?? state.voice ?? '';
  const selectedVoiceVal = voiceList.some((v) => getVoiceKey(v, preferURI) === activeVoiceRaw)
    ? activeVoiceRaw
    : '';

  const showReplay = Boolean(onReplay && state.canReplay !== false);
  const showStop = Boolean(onStop && (speaking || paused));

  return (
    <div className="narrator-menu-wrap" ref={anchorRef}>
      <style>{NARRATOR_MENU_CSS}</style>

      <button
        id="btn-narrator-menu"
        type="button"
        className={`util-btn glass-surface narrator-trigger ${
          open || isActivelySpeaking ? 'is-active' : ''
        } ${isActivelySpeaking ? 'is-speaking' : ''} ${!voiceEnabled ? 'is-muted' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? 'narrator-popover' : undefined}
        aria-label={`Studio Narrator (${statusText})`}
        title={`Studio Narrator (${statusText}) — Voice guidance, cleanroom sound FX & 3D Chip Story`}
      >
        {voiceEnabled ? (
          <Volume2 size={14} strokeWidth={1.9} />
        ) : (
          <VolumeX size={14} strokeWidth={1.9} />
        )}
        {isActivelySpeaking && (
          <span className="eq-bars" aria-hidden="true">
            <span className="eq-bar" />
            <span className="eq-bar" />
            <span className="eq-bar" />
          </span>
        )}
        <span className="util-label">{voiceEnabled ? 'Voice' : 'Muted'}</span>
      </button>

      {open && (
        <div
          id="narrator-popover"
          className="quality-popover narrator-popover glass-surface"
          role="dialog"
          aria-label="Studio Narrator settings"
        >
          <div className="narrator-pop-head">
            <span className="narrator-pop-title">Studio Narrator</span>
            <span className={`narrator-status-pill ${statusClass}`}>
              <span className="narrator-status-dot" aria-hidden="true" />
              <span>{statusText}</span>
            </span>
          </div>

          <div className="narrator-toggles">
            <button
              id="btn-toggle-voice"
              type="button"
              className="narrator-toggle-row"
              aria-pressed={voiceEnabled}
              onClick={() => onToggleVoice?.()}
            >
              <span className="narrator-toggle-copy">
                <span className="narrator-toggle-title">Voice Narration</span>
                <span className="narrator-toggle-sub">Spoken guides &amp; chapter intros</span>
              </span>
              <span className={`narrator-pill-switch ${voiceEnabled ? 'is-on' : ''}`}>
                {voiceEnabled ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              id="btn-toggle-sfx"
              type="button"
              className="narrator-toggle-row"
              aria-pressed={sfxEnabled}
              onClick={() => onToggleSfx?.()}
            >
              <span className="narrator-toggle-copy">
                <span className="narrator-toggle-title">Cleanroom Sound FX</span>
                <span className="narrator-toggle-sub">Subtle switch &amp; probe acoustics</span>
              </span>
              <span className={`narrator-pill-switch ${sfxEnabled ? 'is-on-jade' : ''}`}>
                {sfxEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          <div className="narrator-section">
            <div className="narrator-section-head">
              <span className="narrator-kicker">Speech Speed</span>
              <span className="narrator-rate-readout">{currentRate.toFixed(currentRate === 1 || currentRate === 1.3 ? 1 : 2)}×</span>
            </div>
            <div className="seg-group narrator-rate-group" role="group" aria-label="Speech speed">
              {SPEECH_RATES.map((opt) => {
                const isSelected = Math.abs(currentRate - opt.value) < 0.03;
                return (
                  <button
                    key={opt.id}
                    id={opt.id}
                    type="button"
                    aria-pressed={isSelected}
                    className={`seg-btn narrator-rate-btn mono ${
                      isSelected ? 'is-active-silicon' : ''
                    }`}
                    onClick={() => onChangeRate?.(opt.value)}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {voiceList.length > 0 && (
            <div className="narrator-section">
              <div className="narrator-section-head">
                <label htmlFor="select-narrator-voice" className="narrator-kicker">
                  Narrator Voice
                </label>
              </div>
              <div className="narrator-select-wrap">
                <select
                  id="select-narrator-voice"
                  className="narrator-select"
                  value={selectedVoiceVal}
                  onChange={(e) => onSelectVoice?.(e.target.value)}
                >
                  <option value="">Auto · Studio Best</option>
                  {voiceList.map((v, idx) => {
                    const keyVal = getVoiceKey(v, preferURI);
                    return (
                      <option key={`${keyVal}-${idx}`} value={keyVal}>
                        {formatVoiceName(v)}
                      </option>
                    );
                  })}
                </select>
                <svg
                  className="narrator-select-chevron"
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </div>
            </div>
          )}

          <div className="narrator-section">
            {(showReplay || showStop) && (
              <div className="narrator-action-row">
                {showReplay && (
                  <button
                    id="btn-narrator-replay"
                    type="button"
                    className="narrator-mini-btn"
                    onClick={() => onReplay?.()}
                  >
                    <RotateCcw size={12} strokeWidth={2} />
                    <span>Replay</span>
                  </button>
                )}
                {showStop && (
                  <button
                    id="btn-narrator-stop"
                    type="button"
                    className="narrator-mini-btn is-stop"
                    onClick={() => onStop?.()}
                  >
                    <Square size={11} strokeWidth={2.2} />
                    <span>Stop</span>
                  </button>
                )}
              </div>
            )}

            <button
              id="btn-launch-chip-story"
              type="button"
              className="narrator-story-btn"
              onClick={() => {
                setOpen(false);
                onStartStory?.();
              }}
            >
              <span className="narrator-story-icon" aria-hidden="true">
                <Film size={15} strokeWidth={2} />
              </span>
              <span className="narrator-story-copy">
                <span className="narrator-story-title">Watch 3D Chip Story</span>
                <span className="narrator-story-meta mono">7-Chapter 3D Documentary</span>
              </span>
              <Play size={13} strokeWidth={2.3} className="narrator-story-play" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function NarrationCaptionBar({ audioState, visible, offsetTop, onPauseResume, onStop }) {
  const state = audioState || {};
  const speaking = Boolean(state.speaking);
  const paused = Boolean(state.paused);
  const caption = typeof state.caption === 'string' ? state.caption.trim() : '';

  if (!visible || (!speaking && !paused) || !caption) {
    return null;
  }

  const label = typeof state.label === 'string' ? state.label.trim() : '';

  return (
    <div
      id="narration-caption-bar"
      className={`narration-caption glass-surface ${paused ? 'is-paused' : ''}`}
      style={typeof offsetTop === 'number' ? { top: offsetTop } : undefined}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <style>{CAPTION_BAR_CSS}</style>

      <span className={`eq-bars ${paused ? 'is-paused' : ''}`} aria-hidden="true">
        <span className="eq-bar" />
        <span className="eq-bar" />
        <span className="eq-bar" />
      </span>

      <div className="narration-caption-body">
        {(label || paused) && (
          <div className="narration-caption-kicker">
            {label && <span>{label}</span>}
            {paused && <span className="narration-caption-paused-tag">{label ? '· Paused' : 'Paused'}</span>}
          </div>
        )}
        <p className="narration-caption-text">{caption}</p>
      </div>

      <div className="narration-caption-controls">
        <button
          id="btn-caption-pause"
          type="button"
          className="narration-caption-btn"
          onClick={() => onPauseResume?.()}
          title={paused ? 'Resume narration' : 'Pause narration'}
          aria-label={paused ? 'Resume narration' : 'Pause narration'}
        >
          {paused ? <Play size={13} strokeWidth={2.2} /> : <Pause size={13} strokeWidth={2.2} />}
        </button>
        <button
          id="btn-caption-stop"
          type="button"
          className="narration-caption-btn is-stop"
          onClick={() => onStop?.()}
          title="Stop narration"
          aria-label="Stop narration"
        >
          <Square size={11} strokeWidth={2.2} />
        </button>
      </div>
    </div>
  );
}
