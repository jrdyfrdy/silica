/**
 * SILICA — Studio-Grade Voice Narration Engine & Procedural Web Audio Cleanroom Soundscape.
 *
 * Zero external dependencies, 100% SSR / Node-safe.
 * - Converts dense VLSI/SkyWater 130nm notation into natural spoken English
 * - Ranks neural/natural English speechSynthesis voices and chunks utterances (<= 190 chars)
 *   to avoid Chrome's ~15-second speechSynthesis freeze bug
 * - Generates whisper-subtle, museum-grade procedural tactile SFX via Web Audio API
 */

const STORAGE_KEY = 'silica_audio_v1';
const MAX_CHUNK_CHARS = 190;
const MASTER_SFX_GAIN = 0.08;

const DEFAULT_PREFS = {
  voiceEnabled: true,
  sfxEnabled: true,
  rate: 1.0,
  voiceURI: '',
};

const SPEECH_REPLACEMENTS = [
  // Strip markdown backticks first so wrapped tokens match cleanly
  [/`/g, ''],

  // SkyWater 130nm PDK identifiers (most specific first)
  [/\bsky130_fd_pr__nfet_01v8\b/g, 'SkyWater 1.8 volt N-FET'],
  [/\bsky130_fd_pr__pfet_01v8\b/g, 'SkyWater 1.8 volt P-FET'],
  [/\bsky130_fd_sc_hd\b/g, 'SkyWater 130 high-density standard cell library'],
  [/\bsky130A\b/g, 'SkyWater 130 nanometer'],
  [/\bsky130\b/g, 'SkyWater 130 nanometer'],

  // Chemical & silicon device notation
  [/(?<![A-Za-z0-9])SiO[₂2](?![A-Za-z0-9])/g, 'silicon dioxide'],
  [/\bV_GS\b/g, 'gate-to-source voltage'],
  [/\bV_DS\b/g, 'drain-to-source voltage'],
  [/\bV_th\b/g, 'threshold voltage'],
  [/\bV_ov\b/g, 'overdrive voltage'],
  [/\bV_DD\b/g, 'V-D-D power supply'],
  [/\bVDD\b/g, 'V-D-D power supply'],
  [/\bGND\b/g, 'ground'],
  [/(?<![A-Za-z0-9])Q[\u0304\u0305](?![A-Za-z0-9])/g, 'Q-bar'],
  [/\bNM_H\b/g, 'high noise margin'],
  [/\bNM_L\b/g, 'low noise margin'],
  [/\bT_clk\b/g, 'clock period'],
  [/\bt_skew\b/g, 'clock skew'],
  [/\bt_p(?:LH|HL)\b/g, 'propagation delay'],
  [/\bt_p\b/g, 'propagation delay'],
  [/\bW_p\b/g, 'P-MOS width'],
  [/\bW_n\b/g, 'N-MOS width'],
  [/\bC_gate\b/g, 'capacitance'],
  [/\bC_L\b/g, 'capacitance'],
  [/\bR_poly\b/g, 'poly resistance'],
  [/\bR_on\b/g, 'on-resistance'],

  // Compound units before simple units (support both digit-attached and standalone forms)
  [/(\d)\s*mV\/dec\b/g, '$1 millivolts per decade'],
  [/\bmV\/dec\b/g, 'millivolts per decade'],
  [/(\d)\s*mA\/[µμ]m\b/g, '$1 milliamps per micrometer'],
  [/\bmA\/[µμ]m\b/g, 'milliamps per micrometer'],
  [/(\d)\s*[µμ]m(?:²|\^2)/g, '$1 square micrometers'],
  [/(?<![A-Za-z])[µμ]m(?:²|\^2)/g, 'square micrometers'],
  [/(\d)\s*[µμ]m\b/g, '$1 micrometers'],
  [/(?<![A-Za-z])[µμ]m\b/g, 'micrometers'],

  // Simple physical units
  [/(\d)\s*mV\b/g, '$1 millivolts'],
  [/\bmV\b/g, 'millivolts'],
  [/(\d)\s*mA\b/g, '$1 milliamps'],
  [/\bmA\b/g, 'milliamps'],
  [/(\d)\s*ps\b/g, '$1 picoseconds'],
  [/\bps\b/g, 'picoseconds'],
  [/(\d)\s*fF\b/g, '$1 femtofarads'],
  [/\bfF\b/g, 'femtofarads'],
  [/(\d)\s*fJ\b/g, '$1 femtojoules'],
  [/\bfJ\b/g, 'femtojoules'],
  [/(\d)\s*GHz\b/g, '$1 gigahertz'],
  [/\bGHz\b/g, 'gigahertz'],
  [/(\d)\s*nm\b/g, '$1 nanometers'],
  [/\bnm\b/g, 'nanometers'],
  [/[ΩΩ]/g, ' ohms '],

  // Mathematical & comparison operators
  [/≥/g, ' at least '],
  [/≤/g, ' at most '],
  [/≈/g, ' approximately '],
  [/→/g, ' to '],
  [/↔/g, ' and '],
  [/×/g, ' times '],

  // VLSI acronyms & industry terms
  [/\bMOSFETs\b/g, 'MOS-fets'],
  [/\bMOSFET\b/g, 'MOS-fet'],
  [/\bCMOS\b/g, 'C-MOS'],
  [/\bNMOS\b/g, 'N-MOS'],
  [/\bPMOS\b/g, 'P-MOS'],
  [/\bSRAM\b/g, 'S-RAM'],
  [/\bOpenSTA\b/g, 'Open S-T-A'],
  [/\bGDSII\b/g, 'G-D-S-2'],
  [/\bDRC\b/g, 'D-R-C'],
  [/\bLVS\b/g, 'L-V-S'],
  [/\bPEX\b/g, 'parasitic extraction'],
  [/\bPVT\b/g, 'P-V-T'],
  [/\bDIBL\b/g, 'dibble'],
  [/\bEDA\b/g, 'E-D-A'],
  [/\bVCD\b/g, 'V-C-D'],
  [/\bRTL\b/g, 'R-T-L'],
  [/\bPDN\b/g, 'power delivery network'],
  [/\bPLL\b/g, 'P-L-L'],
  [/\bECO\b/g, 'E-C-O'],
];

/**
 * Convert technical VLSI notation into natural spoken English for speechSynthesis.
 * @param {string} text
 * @returns {string}
 */
export function sanitizeForSpeech(text) {
  if (text == null) return '';
  let out = String(text);

  for (const [pattern, replacement] of SPEECH_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }

  return out
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?)}\]])/g, '$1')
    .replace(/([([{])\s+/g, '$1')
    .trim();
}

/**
 * Split sanitized narration text into natural sentence/clause chunks <= maxLen characters
 * so Chrome's speechSynthesis engine never triggers its ~15-second utterance freeze.
 * @param {string} text
 * @param {number} [maxLen=190]
 * @returns {string[]}
 */
export function splitIntoSpeechChunks(text, maxLen = MAX_CHUNK_CHARS) {
  const cleaned = String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return [];

  const limit = Math.max(40, Number(maxLen) || MAX_CHUNK_CHARS);
  const sentences = cleaned.split(/(?<=[.!?])\s+/).filter(Boolean);
  const chunks = [];

  const pushOversizedClause = (segment) => {
    const words = segment.split(/\s+/).filter(Boolean);
    let current = '';
    for (const word of words) {
      if (!current) {
        if (word.length <= limit) {
          current = word;
        } else {
          for (let i = 0; i < word.length; i += limit) {
            chunks.push(word.slice(i, i + limit));
          }
        }
      } else if (current.length + 1 + word.length <= limit) {
        current = `${current} ${word}`;
      } else {
        chunks.push(current);
        if (word.length <= limit) {
          current = word;
        } else {
          current = '';
          for (let i = 0; i < word.length; i += limit) {
            chunks.push(word.slice(i, i + limit));
          }
        }
      }
    }
    if (current) chunks.push(current);
  };

  for (const sentence of sentences) {
    if (sentence.length <= limit) {
      chunks.push(sentence);
      continue;
    }

    // Break long sentences along natural clause boundaries (em-dash, semicolon, colon, comma)
    const clauses = sentence.split(/(?<=[,;:\u2014\u2013])\s+|\s+(?=[\u2014\u2013]\s)/).filter(Boolean);
    let buffer = '';
    for (const clause of clauses) {
      const candidate = buffer ? `${buffer} ${clause}` : clause;
      if (candidate.length <= limit) {
        buffer = candidate;
      } else {
        if (buffer) {
          chunks.push(buffer);
          buffer = '';
        }
        if (clause.length <= limit) {
          buffer = clause;
        } else {
          pushOversizedClause(clause);
        }
      }
    }
    if (buffer) chunks.push(buffer);
  }

  return chunks;
}

const LEGACY_ROBOTIC_VOICE_RE =
  /\b(espeak|fred|zarvox|trinoids|bells|boing|albert|bad news|bahh|bubbles|cellos|good news|jester|organ|superstar|whisper|wobble|ralph|kathy|junior|hysterical|deranged)\b/i;

function scoreVoice(voice) {
  const name = String(voice?.name || '');
  const uri = String(voice?.voiceURI || '');
  const lang = String(voice?.lang || '').replace('_', '-');
  const combined = `${name} ${uri}`;

  let score = 0;
  const isEnglish = /^en(-|$)/i.test(lang);
  if (!isEnglish) {
    return -1000;
  }

  score += 100;
  if (/^en-US$/i.test(lang)) score += 28;
  else if (/^en-GB$/i.test(lang)) score += 24;
  else score += 12;

  if (/\bNatural\b/i.test(combined)) score += 62;
  if (/\bNeural\b/i.test(combined)) score += 58;
  if (/\bPremium\b/i.test(combined)) score += 52;
  if (/\bGoogle US English\b/i.test(combined)) score += 50;
  if (/\bOnline\b/i.test(combined)) score += 46;
  if (/\bEnhanced\b/i.test(combined)) score += 42;

  if (/\bAria\b/i.test(name)) score += 30;
  if (/\bAva\b/i.test(name)) score += 30;
  if (/\bAndrew\b/i.test(name)) score += 28;
  if (/\bSamantha\b/i.test(name)) score += 26;
  if (/\bDaniel\b/i.test(name)) score += 24;
  if (/\bKaren\b/i.test(name)) score += 22;

  if (voice?.default) score += 4;
  if (LEGACY_ROBOTIC_VOICE_RE.test(name)) score -= 90;

  return score;
}

function clampRate(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_PREFS.rate;
  return Math.round(Math.min(1.75, Math.max(0.65, n)) * 100) / 100;
}

function loadPrefs() {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return { ...DEFAULT_PREFS };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw);
    return {
      voiceEnabled: parsed.voiceEnabled !== false,
      sfxEnabled: parsed.sfxEnabled !== false,
      rate: clampRate(parsed.rate),
      voiceURI: typeof parsed.voiceURI === 'string' ? parsed.voiceURI : '',
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function savePrefs(prefs) {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore private-mode or quota errors
  }
}

/**
 * SILICA Voice Narration Engine & Procedural Cleanroom SFX Synthesizer.
 */
export class SiliconNarrator {
  constructor() {
    this.prefs = loadPrefs();
    this._state = {
      speaking: false,
      paused: false,
      caption: '',
      label: '',
      chunkIndex: 0,
      chunkTotal: 0,
    };
    this._listeners = new Set();
    this._utteranceToken = 0;
    this._activeUtterance = null;
    this._lastUtterance = null;
    this._voices = [];

    // Lazy-initialized Web Audio resources (allocated on first user-driven playSfx)
    this._audioCtx = null;
    this._masterGain = null;
    this._pinkNoiseBuffer = null;

    this._onVoicesChanged = () => {
      this._refreshVoices();
      this._emit();
    };

    if (this.isSpeechSupported()) {
      this._refreshVoices();
      const synth = window.speechSynthesis;
      if (typeof synth.addEventListener === 'function') {
        synth.addEventListener('voiceschanged', this._onVoicesChanged);
      } else {
        synth.onvoiceschanged = this._onVoicesChanged;
      }
    }
  }

  isSpeechSupported() {
    return (
      typeof window !== 'undefined' &&
      typeof window.speechSynthesis !== 'undefined' &&
      typeof window.SpeechSynthesisUtterance !== 'undefined'
    );
  }

  _refreshVoices() {
    if (!this.isSpeechSupported()) {
      this._voices = [];
      return this._voices;
    }
    try {
      const raw = window.speechSynthesis.getVoices() || [];
      const seen = new Set();
      const deduped = [];
      for (const v of raw) {
        const key = v.voiceURI || `${v.name}::${v.lang}`;
        if (seen.has(key)) continue;
        seen.add(key);
        deduped.push(v);
      }

      const english = deduped.filter((v) => /^en([-_]|$)/i.test(String(v.lang || '')));
      const pool = english.length > 0 ? english : deduped;

      pool.sort((a, b) => {
        const diff = scoreVoice(b) - scoreVoice(a);
        if (diff !== 0) return diff;
        return String(a.name || '').localeCompare(String(b.name || ''));
      });

      this._voices = pool.slice(0, 24);
    } catch {
      this._voices = [];
    }
    return this._voices;
  }

  /**
   * Sorted list of top natural English speechSynthesis voices.
   * @returns {SpeechSynthesisVoice[]}
   */
  getAvailableVoices() {
    if (!this.isSpeechSupported()) return [];
    if (this._voices.length === 0) {
      this._refreshVoices();
    }
    return [...this._voices];
  }

  _resolveVoice() {
    const voices = this.getAvailableVoices();
    if (voices.length === 0) return null;
    if (this.prefs.voiceURI) {
      const matched = voices.find((v) => v.voiceURI === this.prefs.voiceURI);
      if (matched) return matched;
    }
    return voices[0];
  }

  /**
   * Snapshot of live playback and audio preferences.
   */
  getState() {
    return {
      speaking: this._state.speaking,
      paused: this._state.paused,
      caption: this._state.caption,
      label: this._state.label,
      chunkIndex: this._state.chunkIndex,
      chunkTotal: this._state.chunkTotal,
      voiceEnabled: this.prefs.voiceEnabled,
      sfxEnabled: this.prefs.sfxEnabled,
      rate: this.prefs.rate,
      voiceURI: this.prefs.voiceURI,
      supported: this.isSpeechSupported(),
    };
  }

  /**
   * Subscribe to narration state & audio preference updates.
   * @param {(state: ReturnType<SiliconNarrator['getState']>) => void} fn
   * @returns {() => void} unsubscribe
   */
  subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    this._listeners.add(fn);
    return () => {
      this._listeners.delete(fn);
    };
  }

  _emit() {
    const snapshot = this.getState();
    for (const listener of this._listeners) {
      try {
        listener(snapshot);
      } catch {
        // Isolate subscriber errors from audio engine
      }
    }
  }

  _resetPlaybackState() {
    this._state = {
      speaking: false,
      paused: false,
      caption: '',
      label: '',
      chunkIndex: 0,
      chunkTotal: 0,
    };
  }

  /**
   * Speak sanitized text in natural sentence chunks <= 190 chars.
   * @param {string} text
   * @param {{ label?: string, force?: boolean, onEnd?: () => void, invokeEndIfMuted?: boolean }} [options]
   * @returns {boolean} true if playback started
   */
  speak(text, { label = '', force = false, onEnd, invokeEndIfMuted = false } = {}) {
    const rawText = typeof text === 'string' ? text.trim() : String(text ?? '').trim();
    if (rawText) {
      this._lastUtterance = { text: rawText, label: String(label || '') };
    }

    if (!this.prefs.voiceEnabled && !force) {
      if (invokeEndIfMuted && typeof onEnd === 'function') {
        onEnd();
      }
      return false;
    }

    const sanitized = sanitizeForSpeech(rawText);
    const chunks = splitIntoSpeechChunks(sanitized, MAX_CHUNK_CHARS);
    if (chunks.length === 0) {
      if (typeof onEnd === 'function') onEnd();
      return false;
    }

    if (!this.isSpeechSupported()) {
      if (invokeEndIfMuted && typeof onEnd === 'function') {
        onEnd();
      }
      return false;
    }

    const synth = window.speechSynthesis;
    this._utteranceToken += 1;
    const token = this._utteranceToken;

    try {
      if (synth.speaking || synth.pending || synth.paused) {
        synth.cancel();
      }
    } catch {
      // Ignore synthesis cancel errors on unsupported mobile WebViews
    }

    const voice = this._resolveVoice();
    const rate = this.prefs.rate;
    const safeLabel = String(label || '');

    const speakChunk = (index) => {
      if (token !== this._utteranceToken) return;

      if (index >= chunks.length) {
        this._activeUtterance = null;
        this._resetPlaybackState();
        this._emit();
        if (typeof onEnd === 'function') onEnd();
        return;
      }

      const chunk = chunks[index];
      this._state = {
        speaking: true,
        paused: false,
        caption: chunk,
        label: safeLabel,
        chunkIndex: index,
        chunkTotal: chunks.length,
      };
      this._emit();

      try {
        const utterance = new window.SpeechSynthesisUtterance(chunk);
        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang || 'en-US';
        } else {
          utterance.lang = 'en-US';
        }
        utterance.rate = rate;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;

        // Retain strong reference so Chrome never GC-drops onend mid-utterance
        this._activeUtterance = utterance;

        utterance.onend = () => {
          if (token !== this._utteranceToken) return;
          speakChunk(index + 1);
        };

        utterance.onerror = (event) => {
          if (token !== this._utteranceToken) return;
          const errCode = event?.error;
          if (errCode === 'canceled' || errCode === 'interrupted') {
            return;
          }
          this._activeUtterance = null;
          this._resetPlaybackState();
          this._emit();
          if (typeof onEnd === 'function') onEnd();
        };

        synth.speak(utterance);
      } catch {
        this._activeUtterance = null;
        this._resetPlaybackState();
        this._emit();
        if (typeof onEnd === 'function') onEnd();
      }
    };

    speakChunk(0);
    return true;
  }

  pause() {
    if (!this._state.speaking || this._state.paused || !this.isSpeechSupported()) return;
    try {
      window.speechSynthesis.pause();
      this._state = { ...this._state, paused: true };
      this._emit();
    } catch {
      // Ignore browser pause errors
    }
  }

  resume() {
    if (!this._state.speaking || !this._state.paused || !this.isSpeechSupported()) return;
    try {
      window.speechSynthesis.resume();
      this._state = { ...this._state, paused: false };
      this._emit();
    } catch {
      // Ignore browser resume errors
    }
  }

  stop() {
    this._utteranceToken += 1;
    this._activeUtterance = null;
    if (this.isSpeechSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser cancel errors
      }
    }
    const wasActive = this._state.speaking || this._state.paused || this._state.caption !== '';
    this._resetPlaybackState();
    if (wasActive) {
      this._emit();
    }
  }

  replay() {
    if (!this._lastUtterance?.text) return false;
    return this.speak(this._lastUtterance.text, {
      label: this._lastUtterance.label,
      force: true,
    });
  }

  setVoiceEnabled(enabled) {
    const next = Boolean(enabled);
    if (this.prefs.voiceEnabled === next) return;
    this.prefs = { ...this.prefs, voiceEnabled: next };
    savePrefs(this.prefs);
    if (!next) {
      this.stop();
    }
    this._emit();
  }

  setSfxEnabled(enabled) {
    const next = Boolean(enabled);
    if (this.prefs.sfxEnabled === next) return;
    this.prefs = { ...this.prefs, sfxEnabled: next };
    savePrefs(this.prefs);
    this._emit();
  }

  setRate(rate) {
    const next = clampRate(rate);
    if (this.prefs.rate === next) return;
    this.prefs = { ...this.prefs, rate: next };
    savePrefs(this.prefs);
    this._emit();
  }

  setVoiceURI(uri) {
    const next = typeof uri === 'string' ? uri : '';
    if (this.prefs.voiceURI === next) return;
    this.prefs = { ...this.prefs, voiceURI: next };
    savePrefs(this.prefs);
    this._emit();
  }

  /* ============================================================================
   * Procedural Web Audio Cleanroom SFX Synthesizer (zero external audio assets)
   * ============================================================================ */

  _ensureAudioContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this._audioCtx) {
      try {
        this._audioCtx = new AudioCtx();
        this._masterGain = this._audioCtx.createGain();
        this._masterGain.gain.setValueAtTime(MASTER_SFX_GAIN, this._audioCtx.currentTime);
        this._masterGain.connect(this._audioCtx.destination);
      } catch {
        this._audioCtx = null;
        this._masterGain = null;
        return null;
      }
    }

    if (this._audioCtx.state === 'suspended') {
      this._audioCtx.resume().catch(() => {});
    }

    return this._audioCtx;
  }

  _getPinkNoiseBuffer(ctx) {
    if (this._pinkNoiseBuffer && this._pinkNoiseBuffer.sampleRate === ctx.sampleRate) {
      return this._pinkNoiseBuffer;
    }
    const durationSec = 0.5;
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Paul Kellet 7-pole pink noise filter for velvety cleanroom airflow texture
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
      b6 = white * 0.115926;
    }

    this._pinkNoiseBuffer = buffer;
    return buffer;
  }

  /**
   * Play a whisper-subtle procedural cleanroom tactile sound effect.
   * @param {'click'|'chime'|'ignite'|'warn'|'whoosh'|'litho'} type
   */
  playSfx(type) {
    if (!this.prefs.sfxEnabled) return;
    const ctx = this._ensureAudioContext();
    if (!ctx || !this._masterGain) return;

    try {
      const now = ctx.currentTime;
      switch (type) {
        case 'click':
          this._playClick(ctx, now);
          break;
        case 'chime':
          this._playChime(ctx, now);
          break;
        case 'ignite':
          this._playIgnite(ctx, now);
          break;
        case 'warn':
          this._playWarn(ctx, now);
          break;
        case 'whoosh':
          this._playWhoosh(ctx, now);
          break;
        case 'litho':
          this._playLitho(ctx, now);
          break;
        default:
          break;
      }
    } catch {
      // Never propagate audio errors to UI interactions
    }
  }

  _playClick(ctx, now) {
    // 22ms filtered woody/glass hardware detent click
    const glassOsc = ctx.createOscillator();
    const glassFilter = ctx.createBiquadFilter();
    const glassGain = ctx.createGain();

    glassOsc.type = 'triangle';
    glassOsc.frequency.setValueAtTime(1480, now);
    glassOsc.frequency.exponentialRampToValueAtTime(560, now + 0.022);

    glassFilter.type = 'bandpass';
    glassFilter.frequency.setValueAtTime(1650, now);
    glassFilter.Q.setValueAtTime(1.6, now);

    glassGain.gain.setValueAtTime(0.0001, now);
    glassGain.gain.linearRampToValueAtTime(0.55, now + 0.002);
    glassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

    glassOsc.connect(glassFilter);
    glassFilter.connect(glassGain);
    glassGain.connect(this._masterGain);
    glassOsc.start(now);
    glassOsc.stop(now + 0.025);

    // Subtle warm woody body transient
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(420, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(220, now + 0.018);

    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(0.32, now + 0.002);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.019);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(this._masterGain);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.022);
  }

  _playChime(ctx, now) {
    // Warm Cmaj9 glassy harmonic arpeggio bell (C5-E5-G5-B5-D6, ~0.65s)
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(4600, now);
    lp.connect(this._masterGain);

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.055;
      const stop = start + 0.42;

      const fund = ctx.createOscillator();
      const fundGain = ctx.createGain();
      fund.type = 'sine';
      fund.frequency.setValueAtTime(freq, start);

      fundGain.gain.setValueAtTime(0.0001, start);
      fundGain.gain.linearRampToValueAtTime(0.34, start + 0.014);
      fundGain.gain.exponentialRampToValueAtTime(0.0001, stop);

      fund.connect(fundGain);
      fundGain.connect(lp);
      fund.start(start);
      fund.stop(stop + 0.01);

      // Delicate upper octave triangle shimmer
      const shimmer = ctx.createOscillator();
      const shimmerGain = ctx.createGain();
      shimmer.type = 'triangle';
      shimmer.frequency.setValueAtTime(freq * 2, start);

      shimmerGain.gain.setValueAtTime(0.0001, start);
      shimmerGain.gain.linearRampToValueAtTime(0.075, start + 0.01);
      shimmerGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.26);

      shimmer.connect(shimmerGain);
      shimmerGain.connect(lp);
      shimmer.start(start);
      shimmer.stop(start + 0.28);
    });
  }

  _playIgnite(ctx, now) {
    // Gentle rising warm sine sweep (180Hz -> 420Hz over 0.28s)
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1600, now);
    lp.connect(this._masterGain);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.28);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.62, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain);
    gain.connect(lp);
    osc.start(now);
    osc.stop(now + 0.295);

    // Subtle fifth harmonic bloom
    const overtone = ctx.createOscillator();
    const overtoneGain = ctx.createGain();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(270, now);
    overtone.frequency.exponentialRampToValueAtTime(630, now + 0.28);

    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.linearRampToValueAtTime(0.14, now + 0.06);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);

    overtone.connect(overtoneGain);
    overtoneGain.connect(lp);
    overtone.start(now);
    overtone.stop(now + 0.285);
  }

  _playWarn(ctx, now) {
    // Calm soft low double-thrum (220Hz -> 165Hz, ~0.22s total)
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(680, now);
    lp.connect(this._masterGain);

    const pulses = [
      { start: now, dur: 0.095, f0: 220, f1: 198, peak: 0.56 },
      { start: now + 0.105, dur: 0.115, f0: 182, f1: 165, peak: 0.52 },
    ];

    for (const p of pulses) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.f0, p.start);
      osc.frequency.exponentialRampToValueAtTime(p.f1, p.start + p.dur);

      gain.gain.setValueAtTime(0.0001, p.start);
      gain.gain.linearRampToValueAtTime(p.peak, p.start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, p.start + p.dur);

      osc.connect(gain);
      gain.connect(lp);
      osc.start(p.start);
      osc.stop(p.start + p.dur + 0.01);

      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(p.f0 * 0.5, p.start);
      sub.frequency.exponentialRampToValueAtTime(p.f1 * 0.5, p.start + p.dur);

      subGain.gain.setValueAtTime(0.0001, p.start);
      subGain.gain.linearRampToValueAtTime(0.18, p.start + 0.015);
      subGain.gain.exponentialRampToValueAtTime(0.0001, p.start + p.dur);

      sub.connect(subGain);
      subGain.connect(lp);
      sub.start(p.start);
      sub.stop(p.start + p.dur + 0.01);
    }
  }

  _playWhoosh(ctx, now) {
    // Subtle band-pass filtered pink noise breeze (~0.24s, effective gain ~0.03)
    const src = ctx.createBufferSource();
    src.buffer = this._getPinkNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(1620, now + 0.11);
    bp.frequency.exponentialRampToValueAtTime(640, now + 0.24);
    bp.Q.setValueAtTime(1.35, now);

    // 0.375 * MASTER_SFX_GAIN (0.08) = 0.03 effective peak gain
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.375, now + 0.055);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this._masterGain);
    src.start(now);
    src.stop(now + 0.255);
  }

  _playLitho(ctx, now) {
    // Shimmering high actinic harmonic wash (~0.45s) for UV Photolithography exposure
    const harmonics = [1046.5, 1567.98, 2093.0, 2637.02];
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(5200, now);
    lp.connect(this._masterGain);

    harmonics.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.018, now + 0.45);

      const peak = 0.22 / (idx + 1);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.075);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

      osc.connect(gain);
      gain.connect(lp);
      osc.start(now);
      osc.stop(now + 0.465);
    });

    // Whisper-thin optical shimmer noise veil
    const veil = ctx.createBufferSource();
    veil.buffer = this._getPinkNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3100, now);
    bp.frequency.exponentialRampToValueAtTime(4400, now + 0.42);
    bp.Q.setValueAtTime(2.6, now);

    const veilGain = ctx.createGain();
    veilGain.gain.setValueAtTime(0.0001, now);
    veilGain.gain.linearRampToValueAtTime(0.16, now + 0.08);
    veilGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);

    veil.connect(bp);
    bp.connect(veilGain);
    veilGain.connect(this._masterGain);
    veil.start(now);
    veil.stop(now + 0.46);
  }
}

export const narrator = new SiliconNarrator();
