import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { getFirstLabForWorkbench, getLabById, LABS } from './data/curriculum';
import { createInverterMask } from './data/maskPresets';
import { analyzeMaskGrid, solveCmos, solveDie, solveMosfet } from './engine/physics';
import { RTL_TEMPLATES, solveTiming, synthesizeVerilog } from './engine/sky130';
import { solveSram6T } from './engine/sramPhysics';
import { runRtlTestbench } from './engine/rtlTestbench';
import { detectRecommendedQuality, SiliconEngine } from './engine/SiliconEngine';
import { parseSnapshotFromHash, serializeSnapshot } from './engine/urlState';
import { narrator } from './engine/narrator';
import {
  TOUR_NARRATIONS,
  WORKBENCH_NARRATIONS,
  EVENT_NARRATIONS,
  CHIP_STORY_SCENES,
} from './data/narrationScripts';
import { TOUR_STEPS } from './data/beginnerGuide';
import { FRIENDLY_WORKBENCHES, SCENE_HOTSPOTS, getDiscoveryGuide } from './data/discoveryGuides';
import {
  computeCareerProfile,
  getCareerTrack,
  getNextTrackLab,
  getRecommendedTrackLab,
  getTicketCode,
} from './data/careerTracks';
import { buildQuizDrill, getQuizForLab } from './data/quizCatalog';

import { IntroOverlay } from './components/IntroOverlay';
import { TopBar } from './components/TopBar';
import { MissionCard } from './components/MissionCard';
import { ControlDock } from './components/ControlDock';
import { MaskEditorDrawer } from './components/MaskEditorDrawer';
import { CurriculumDrawer } from './components/CurriculumDrawer';
import { EdaWorkbenchDrawer } from './components/EdaWorkbenchDrawer';
import { DeepDiveModal } from './components/DeepDiveModal';
import { PrecisionInstruments } from './components/PrecisionInstruments';
import { InspectorPopover } from './components/InspectorPopover';
import { OnboardingTour } from './components/OnboardingTour';
import { BeginnerGuideModal } from './components/BeginnerGuideModal';
import { NarrationCaptionBar } from './components/NarratorControl';
import { ChipStoryPlayer } from './components/ChipStoryPlayer';
import { SpotlightPinOverlay } from './components/SpotlightPinOverlay';
import { QuizPopupModal } from './components/QuizPopupModal';
import { CareerHubModal } from './components/CareerHubModal';

const STORAGE_KEY = 'silica_sky130_bootcamp_v3';
const LEGACY_STORAGE_KEY = 'silica_sky130_bootcamp_v2';
const ONBOARDING_KEY = 'silica_onboarding_v1';
const UI_MODE_KEY = 'silica_ui_mode_v4';
const CAREER_KEY = 'silica_career_v5';

const SUBDOCK_LABS = new Set([
  'd2-l1',
  'd2-l2',
  'd3-l1',
  'd3-l2',
  'd4-l2',
  'd5-l1',
  'd5-l2',
  'd6-l1',
  'd6-l2',
  'd14-l2',
  'd15-l1',
  'd15-l2',
]);

const WORKBENCH_IDS = ['mosfet', 'cmos', 'fab', 'rtl', 'timing', 'sram', 'die'];

const TOUR_CAMERA_POSES = {
  welcome: { pos: [5.4, 3.6, 5.8], target: [0, 0.95, 0] },
  spotlight_3d: { pos: [4.6, 3.1, 5.1], target: [0, 1.15, 0.2] },
  discovery_card: { pos: [5.4, 3.6, 5.8], target: [-0.2, 0.95, 0] },
  controls: { pos: [3.95, 2.75, 4.55], target: [0, 0.92, 0.08] },
  studio_voice: { pos: [5.4, 3.6, 5.8], target: [0, 0.95, 0] },
};

function loadUiMode() {
  try {
    const raw = localStorage.getItem(UI_MODE_KEY);
    return raw === 'studio' ? 'studio' : 'focus';
  } catch {
    return 'focus';
  }
}

function saveUiMode(mode) {
  try {
    localStorage.setItem(UI_MODE_KEY, mode);
  } catch {
    // Ignore storage errors
  }
}

function loadCareerState() {
  try {
    const raw = localStorage.getItem(CAREER_KEY);
    if (!raw) {
      return {
        trackId: 'full-stack',
        passedQuizIds: [],
        firstTryQuizIds: [],
        exploredHotspotIds: [],
      };
    }
    const p = JSON.parse(raw);
    return {
      trackId: getCareerTrack(p.trackId).id,
      passedQuizIds: Array.isArray(p.passedQuizIds) ? p.passedQuizIds : [],
      firstTryQuizIds: Array.isArray(p.firstTryQuizIds) ? p.firstTryQuizIds : [],
      exploredHotspotIds: Array.isArray(p.exploredHotspotIds) ? p.exploredHotspotIds : [],
    };
  } catch {
    return {
      trackId: 'full-stack',
      passedQuizIds: [],
      firstTryQuizIds: [],
      exploredHotspotIds: [],
    };
  }
}

function saveCareerState(career) {
  try {
    localStorage.setItem(CAREER_KEY, JSON.stringify(career));
  } catch {
    // Ignore storage errors
  }
}

function loadOnboardingPrefs() {
  try {
    const raw = localStorage.getItem(ONBOARDING_KEY);
    if (!raw) {
      return {
        tourCompleted: false,
        autoWorkbenchIntros: true,
        seenWorkbenches: ['mosfet'],
      };
    }
    const parsed = JSON.parse(raw);
    return {
      tourCompleted: Boolean(parsed.tourCompleted),
      autoWorkbenchIntros: parsed.autoWorkbenchIntros !== false,
      seenWorkbenches: Array.isArray(parsed.seenWorkbenches) ? parsed.seenWorkbenches : ['mosfet'],
    };
  } catch {
    return { tourCompleted: false, autoWorkbenchIntros: true, seenWorkbenches: ['mosfet'] };
  }
}

function saveOnboardingPrefs(prefs) {
  try {
    localStorage.setItem(ONBOARDING_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

function loadSavedProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return { completed: [], lastLabId: 'd1-l1' };
    const parsed = JSON.parse(raw);
    const validIds = new Set(LABS.map((l) => l.id));
    const completed = Array.isArray(parsed.completed)
      ? parsed.completed.filter((id) => validIds.has(id))
      : [];
    const lastLabId =
      typeof parsed.lastLabId === 'string' && validIds.has(parsed.lastLabId)
        ? parsed.lastLabId
        : 'd1-l1';
    return { completed, lastLabId };
  } catch {
    return { completed: [], lastLabId: 'd1-l1' };
  }
}

function saveProgress(completedSet, lastLabId) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ completed: Array.from(completedSet), lastLabId })
    );
  } catch {
    // Ignore private-mode storage errors
  }
}

function buildRtlSample(rtlState, synth, tickIndex) {
  return {
    tick: tickIndex,
    a: rtlState.inputs.a ? 1 : 0,
    b: rtlState.inputs.b ? 1 : 0,
    c: rtlState.inputs.c ? 1 : 0,
    sel: rtlState.inputs.sel ? 1 : 0,
    outputs: { ...(synth?.outputs || {}) },
  };
}

function buildInitialState() {
  const saved = loadSavedProgress();
  const base = {
    chapter: 'mosfet',
    mode: 'guided',
    activeLabId: saved.lastLabId,
    sliceEnabled: false,
    sliceValue: 0.48,
    edaInspected: new Set(),
    instrumentsInspected: new Set(),
    mosfet: { vGate: 0.25, vDrain: 1.2, polarity: 'nmos', widthNm: 650, lengthNm: 150, corner: 'tt' },
    cmos: { gateType: 'inv', inputA: 0, inputB: 0, slowMo: false, wpNm: 1000, wnNm: 420, loadFf: 25, corner: 'tt' },
    fab: { step: 5, presetId: 'inv', grid: createInverterMask(), editedOrSwitched: false },
    rtl: {
      templateId: 'half_adder',
      code: RTL_TEMPLATES.half_adder.code,
      inputs: { a: 1, b: 0, c: 1, sel: 0 },
      regState: {},
      clockTick: 0,
    },
    timing: {
      clockPeriodPs: 1450,
      clockSkewPs: 0,
      clockJitterPs: 0,
      drives: [1, 1, 1, 1],
      holdBuffers: 0,
      fastPathMode: false,
      corner: 'ss',
    },
    sram: {
      op: 'hold',
      storedBit: 1,
      cellRatio: 1.6,
      pullUpRatio: 0.85,
      corner: 'tt',
    },
    die: { explode: 0.28, viewMode: 'silicon', clockGhz: 2.8, pdnLevel: 'standard' },
  };

  const snap = parseSnapshotFromHash(window.location.hash);
  if (!snap) {
    return {
      state: base,
      savedCompleted: new Set(saved.completed),
      fromSnapshot: false,
      cameraPose: null,
    };
  }

  const tpl =
    snap.rtl?.templateId && RTL_TEMPLATES[snap.rtl.templateId]
      ? RTL_TEMPLATES[snap.rtl.templateId]
      : RTL_TEMPLATES.half_adder;

  return {
    fromSnapshot: true,
    savedCompleted: new Set(saved.completed),
    cameraPose: snap.cameraPose,
    state: {
      ...base,
      chapter: snap.chapter,
      mode: snap.mode,
      activeLabId: snap.activeLabId || base.activeLabId,
      sliceEnabled: snap.sliceEnabled,
      sliceValue: snap.sliceValue,
      mosfet: snap.mosfet ? { ...base.mosfet, ...snap.mosfet } : base.mosfet,
      cmos: snap.cmos ? { ...base.cmos, ...snap.cmos } : base.cmos,
      fab: snap.fab
        ? {
            ...base.fab,
            step: snap.fab.step,
            presetId: snap.fab.presetId,
            grid: snap.fab.grid || base.fab.grid,
          }
        : base.fab,
      rtl: snap.rtl
        ? {
            ...base.rtl,
            templateId: tpl.id,
            code: tpl.code,
            inputs: snap.rtl.inputs || base.rtl.inputs,
          }
        : base.rtl,
      timing: snap.timing ? { ...base.timing, ...snap.timing } : base.timing,
      sram: snap.sram ? { ...base.sram, ...snap.sram } : base.sram,
      die: snap.die ? { ...base.die, ...snap.die } : base.die,
    },
  };
}

export default function App() {
  const initial = useMemo(() => buildInitialState(), []);

  const [state, setState] = useState(initial.state);
  const [completedLabIds, setCompletedLabIds] = useState(initial.savedCompleted);
  const [showIntro, setShowIntro] = useState(!initial.fromSnapshot);
  const [quality, setQuality] = useState(() => detectRecommendedQuality());
  const [fps, setFps] = useState(60);

  // Live GTKWave-style VCD rolling waveform capture for RTL workbench (last 10 cycles)
  const [rtlHistory, setRtlHistory] = useState(() => {
    const s = synthesizeVerilog(
      initial.state.rtl.code,
      initial.state.rtl.inputs,
      initial.state.rtl.regState
    );
    return [buildRtlSample(initial.state.rtl, s, 0)];
  });
  const rtlHistoryRef = useRef(rtlHistory);

  // Strict mutual-exclusion overlay state (NEVER more than 1 drawer/panel open at once!)
  const [activeDrawer, setActiveDrawer] = useState(null); // null | 'curriculum' | 'eda' | 'mask'
  const [deepDiveOpen, setDeepDiveOpen] = useState(false);
  const [guideCollapsed, setGuideCollapsed] = useState(false);
  const [probeOpen, setProbeOpen] = useState(false);
  const [sizingExpanded, setSizingExpanded] = useState(false);
  const [fabPlaying, setFabPlaying] = useState(false);
  const [inspectData, setInspectData] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  // Zero-knowledge beginner onboarding tour & per-workbench plain-English primer state
  const [onboardingPrefs, setOnboardingPrefs] = useState(() => loadOnboardingPrefs());
  const [tourActive, setTourActive] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpTab, setHelpTab] = useState('workbench'); // 'workbench' | 'glossary'
  const [helpIsAutoWelcome, setHelpIsAutoWelcome] = useState(false);

  // Calm Focus Mode (default) vs Full Pro Studio Mode + Self-Paced 3-Beat Discovery & 3D Spotlights
  const [uiMode, setUiMode] = useState(() => loadUiMode());
  const [discoveryBeat, setDiscoveryBeat] = useState(0); // 0=Understand, 1=Explore, 2=Takeaway
  const [showAllControls, setShowAllControls] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState(null);
  const [hotspotScreenPos, setHotspotScreenPos] = useState(null);

  // Studio Voice Narration Engine & 7-Chapter Cinematic 3D Chip Story state
  const [audioState, setAudioState] = useState(() => narrator.getState());
  const [voices, setVoices] = useState(() => narrator.getAvailableVoices());
  const [storyActive, setStoryActive] = useState(false);
  const [storySceneIndex, setStorySceneIndex] = useState(0);
  const [storyPaused, setStoryPaused] = useState(false);
  const [storyAutoAdvance, setStoryAutoAdvance] = useState(false);

  // SILICA v5: Semiconductor Career Tracks, 2D Interactive Checkpoints & Foundry Stamps
  const [careerState, setCareerState] = useState(() => loadCareerState());
  const [careerHubOpen, setCareerHubOpen] = useState(false);
  const [careerHubTab, setCareerHubTab] = useState('track');
  const [quizModal, setQuizModal] = useState({ open: false, quizzes: [], title: '2D Engineering Check' });
  const [rewardBanner, setRewardBanner] = useState('');
  const rewardTimerRef = useRef(null);

  const careerStateRef = useRef(careerState);
  useEffect(() => {
    careerStateRef.current = careerState;
  }, [careerState]);

  const triggerRewardBanner = useCallback((msg) => {
    setRewardBanner(msg);
    clearTimeout(rewardTimerRef.current);
    rewardTimerRef.current = setTimeout(() => setRewardBanner(''), 3800);
  }, []);

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const uiModeRef = useRef(uiMode);
  useEffect(() => {
    uiModeRef.current = uiMode;
  }, [uiMode]);

  const discoveryBeatRef = useRef(discoveryBeat);
  useEffect(() => {
    discoveryBeatRef.current = discoveryBeat;
  }, [discoveryBeat]);

  const onboardingRef = useRef(onboardingPrefs);
  useEffect(() => {
    onboardingRef.current = onboardingPrefs;
  }, [onboardingPrefs]);

  const completedIdsRef = useRef(completedLabIds);
  useEffect(() => {
    completedIdsRef.current = completedLabIds;
  }, [completedLabIds]);

  const storyActiveRef = useRef(storyActive);
  useEffect(() => {
    storyActiveRef.current = storyActive;
  }, [storyActive]);

  const storyPausedRef = useRef(storyPaused);
  useEffect(() => {
    storyPausedRef.current = storyPaused;
  }, [storyPaused]);

  const storyAutoAdvanceRef = useRef(storyAutoAdvance);
  useEffect(() => {
    storyAutoAdvanceRef.current = storyAutoAdvance;
  }, [storyAutoAdvance]);

  const tourActiveRef = useRef(tourActive);
  useEffect(() => {
    tourActiveRef.current = tourActive;
  }, [tourActive]);

  const activeHotspotRef = useRef(activeHotspot);
  useEffect(() => {
    activeHotspotRef.current = activeHotspot;
  }, [activeHotspot]);

  const mountRef = useRef(null);
  const engineRef = useRef(null);
  const toastTimerRef = useRef(null);
  const storyTimerRef = useRef(null);
  const pendingCameraPoseRef = useRef(null);
  const seenEventsRef = useRef(new Set());

  const triggerToast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2800);
  }, []);

  // Subscribe cleanly to the SILICA studio narrator & voice list
  useEffect(() => {
    const unsub = narrator.subscribe((next) => {
      setAudioState(next);
      setVoices(narrator.getAvailableVoices());
    });
    return () => {
      unsub();
      clearTimeout(storyTimerRef.current);
      narrator.stop();
    };
  }, []);

  // Speak one-time milestone discovery commentary (never repeats annoyingly)
  const triggerMilestoneEvent = useCallback((eventKey, label, sfxType = null) => {
    if (sfxType) narrator.playSfx(sfxType);
    if (storyActiveRef.current || tourActiveRef.current) return;
    if (seenEventsRef.current.has(eventKey)) return;
    seenEventsRef.current.add(eventKey);
    const script = EVENT_NARRATIONS[eventKey];
    if (script) {
      narrator.speak(script, { label });
    }
  }, []);

  // Audio control handlers
  const handleToggleVoice = useCallback(() => {
    const next = !narrator.getState().voiceEnabled;
    narrator.setVoiceEnabled(next);
    narrator.playSfx('click');
    triggerToast(next ? 'Voice narration enabled' : 'Voice narration muted');
  }, [triggerToast]);

  const handleToggleSfx = useCallback(() => {
    const next = !narrator.getState().sfxEnabled;
    narrator.setSfxEnabled(next);
    if (next) narrator.playSfx('click');
  }, []);

  const handleChangeSpeechRate = useCallback((rate) => {
    narrator.setRate(rate);
    narrator.playSfx('click');
  }, []);

  const handleSelectVoice = useCallback((uri) => {
    narrator.setVoiceURI(uri);
    narrator.playSfx('click');
  }, []);

  const handleReplayNarration = useCallback(() => {
    narrator.replay();
  }, []);

  const handleStopNarration = useCallback(() => {
    narrator.stop();
  }, []);

  const handlePauseResumeNarration = useCallback(() => {
    const s = narrator.getState();
    if (s.paused) narrator.resume();
    else narrator.pause();
  }, []);

  const handleSpeakText = useCallback((text, label = 'SILICA Narrator') => {
    if (!text) return;
    narrator.speak(text, { label, force: true });
  }, []);

  // Derived real-time SkyWater 130nm engineering models
  const mosfetPhysics = useMemo(() => solveMosfet(state.mosfet), [state.mosfet]);
  const cmosSolved = useMemo(() => solveCmos(state.cmos), [state.cmos]);
  const maskAnalysis = useMemo(
    () => analyzeMaskGrid(state.fab.grid, state.fab.presetId),
    [state.fab.grid, state.fab.presetId]
  );
  const rtlSynth = useMemo(
    () => synthesizeVerilog(state.rtl.code, state.rtl.inputs, state.rtl.regState),
    [state.rtl.code, state.rtl.inputs, state.rtl.regState]
  );
  const rtlTb = useMemo(
    () => runRtlTestbench(state.rtl.templateId, state.rtl.code),
    [state.rtl.templateId, state.rtl.code]
  );
  const timingSolved = useMemo(() => solveTiming(state.timing), [state.timing]);
  const sramSolved = useMemo(() => solveSram6T(state.sram), [state.sram]);
  const dieMetrics = useMemo(
    () => solveDie({ clockGhz: state.die.clockGhz, pdnLevel: state.die.pdnLevel }),
    [state.die.clockGhz, state.die.pdnLevel]
  );

  const activeLab = useMemo(() => getLabById(state.activeLabId), [state.activeLabId]);

  const activeSpecs = useMemo(() => {
    return activeLab.specs({
      state,
      mosfetPhys: mosfetPhysics,
      cmosSolved,
      maskAnalysis,
      rtlSynth,
      rtlTb,
      rtlHistory,
      timingSolved,
      sramSolved,
      dieMetrics,
    });
  }, [
    activeLab,
    state,
    mosfetPhysics,
    cmosSolved,
    maskAnalysis,
    rtlSynth,
    rtlTb,
    rtlHistory,
    timingSolved,
    sramSolved,
    dieMetrics,
  ]);

  const labPassedNow = activeSpecs.length > 0 && activeSpecs.every((s) => s.ok);
  const labCompleted = completedLabIds.has(activeLab.id) || labPassedNow;

  const activeDiscoveryGuide = useMemo(() => getDiscoveryGuide(activeLab), [activeLab]);
  const liveFeedbackText = useMemo(() => {
    try {
      return activeDiscoveryGuide.liveFeedback({
        state,
        mosfetPhys: mosfetPhysics,
        cmosSolved,
        maskAnalysis,
        rtlSynth,
        rtlTb,
        rtlHistory,
        timingSolved,
        sramSolved,
        dieMetrics,
        labPassed: labCompleted,
      });
    } catch {
      return activeLab.prompt;
    }
  }, [
    activeDiscoveryGuide,
    activeLab.prompt,
    state,
    mosfetPhysics,
    cmosSolved,
    maskAnalysis,
    rtlSynth,
    rtlTb,
    rtlHistory,
    timingSolved,
    sramSolved,
    dieMetrics,
    labCompleted,
  ]);

  const activeSceneHotspots = useMemo(
    () => SCENE_HOTSPOTS[state.chapter] || [],
    [state.chapter]
  );

  // Compute completed workbenches for green dots in TopBar
  const completedWorkbenches = useMemo(() => {
    const done = new Set();
    WORKBENCH_IDS.forEach((wb) => {
      const wbLabs = LABS.filter((l) => l.workbench === wb);
      if (wbLabs.length && wbLabs.every((l) => completedLabIds.has(l.id))) {
        done.add(wb);
      }
    });
    return done;
  }, [completedLabIds]);

  const passedQuizSet = useMemo(
    () => new Set(careerState.passedQuizIds),
    [careerState.passedQuizIds]
  );

  const careerProfile = useMemo(
    () =>
      computeCareerProfile({
        trackId: careerState.trackId,
        completedLabIds,
        passedQuizIds: careerState.passedQuizIds,
        firstTryQuizIds: careerState.firstTryQuizIds,
        exploredHotspotIds: careerState.exploredHotspotIds,
      }),
    [careerState, completedLabIds]
  );

  // 3D Part Spotlight selector: smoothly glides camera to exact layer & tracks live screen coords
  const selectHotspotRef = useRef(null);
  const handleSelectHotspot = useCallback((hotspot, { speak = true } = {}) => {
    if (!hotspot) {
      activeHotspotRef.current = null;
      setActiveHotspot(null);
      setHotspotScreenPos(null);
      engineRef.current?.setSpotlightTarget(null, null);
      return;
    }
    setInspectData(null);
    activeHotspotRef.current = hotspot;
    setActiveHotspot(hotspot);
    narrator.playSfx('whoosh');
    // Quietly credit 3D part inspection XP (+15 XP per unique spotlight)
    const hsKey = `${stateRef.current.chapter}:${hotspot.id}`;
    setCareerState((prev) => {
      if (prev.exploredHotspotIds.includes(hsKey)) return prev;
      const next = { ...prev, exploredHotspotIds: [...prev.exploredHotspotIds, hsKey] };
      saveCareerState(next);
      return next;
    });
    if (hotspot.cameraPose) {
      engineRef.current?.flyToCamera(hotspot.cameraPose, 0.9);
    }
    engineRef.current?.setSpotlightTarget(hotspot.worldPos, (pos) => {
      setHotspotScreenPos(pos);
    });
    if (speak && hotspot.spoken) {
      narrator.speak(hotspot.spoken, { label: hotspot.label });
    }
  }, []);

  useEffect(() => {
    selectHotspotRef.current = handleSelectHotspot;
  }, [handleSelectHotspot]);

  // Mount Three.js SiliconEngine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const FOCUS_INSPECTOR_BY_CHAPTER = {
      mosfet: {
        gate: 'gate',
        oxide: 'oxide',
        channel: 'channel',
        substrate: 'channel',
        source: 'terminals',
        drain: 'terminals',
      },
      cmos: {
        nwell: 'pmos',
        pmos: 'pmos',
        gate: 'pmos',
        oxide: 'pmos',
        nmos: 'nmos',
        substrate: 'nmos',
        channel: 'nmos',
        outputNode: 'output',
        via: 'output',
        vddRail: 'rails',
        gndRail: 'rails',
      },
      fab: {
        reticle: 'lens',
        uvLens: 'lens',
        substrate: 'wafer',
        oxide: 'wafer',
        nwell: 'wafer',
        gate: 'poly',
        poly: 'poly',
        metal1: 'metal',
        via: 'metal',
      },
      rtl: {
        rtlCell: 'cells',
        dffCell: 'cells',
        metal1: 'wires',
        rtlRow: 'power',
        nwell: 'power',
        vddRail: 'power',
        gndRail: 'power',
      },
      timing: {
        dffCell: 'capture',
        holdBuffer: 'capture',
        staPath: 'gates',
        pll: 'clock',
      },
      sram: {
        sramCell: 'latch',
        sramPullDown: 'latch',
        sramPullUp: 'latch',
        sramAccess: 'wordline',
        wordline: 'wordline',
        bitline: 'bitlines',
      },
      die: {
        wafer: 'silicon',
        alu: 'silicon',
        sram: 'silicon',
        cache: 'silicon',
        gpu: 'silicon',
        npu: 'silicon',
        io: 'silicon',
        metalStack: 'stack',
        pll: 'stack',
        ihs: 'stack',
        bondWire: 'wires',
      },
    };

    const engine = new SiliconEngine(container, {
      quality,
      onInspect: (id, pos) => {
        if (storyActiveRef.current) return;
        if (id) {
          // In Calm Focus Mode, unify direct 3D clicks with the warm 3D Part Spotlight experience across all 7 chapters
          if (uiModeRef.current === 'focus') {
            const chapter = stateRef.current.chapter;
            const hsList = SCENE_HOTSPOTS[chapter] || [];
            const mappedId = FOCUS_INSPECTOR_BY_CHAPTER[chapter]?.[id] || id;
            const matched = hsList.find((h) => h.id === mappedId);
            if (matched) {
              selectHotspotRef.current?.(matched);
              return;
            }
          }
          narrator.playSfx('click');
          if (activeHotspotRef.current) {
            selectHotspotRef.current?.(null);
          }
        }
        setInspectData(id ? { id, pos } : null);
      },
      onFps: (val) => setFps(val),
      onContextLost: () => triggerToast('GPU context paused — restoring 3D silicon stage…'),
      onContextRestored: () => triggerToast('3D silicon stage restored'),
    });

    engine.setUiMode(uiModeRef.current);
    engine.setIntroMode(!initial.fromSnapshot);
    engine.syncState(initial.state, true);
    if (initial.cameraPose) {
      engine.setCameraPose(initial.cameraPose);
    }

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync simulation state to 3D engine (plus deterministic Story/Tour camera override)
  useEffect(() => {
    engineRef.current?.syncState(state);
    if (pendingCameraPoseRef.current) {
      engineRef.current?.flyToCamera(pendingCameraPoseRef.current, 1.15);
      pendingCameraPoseRef.current = null;
    }
  }, [state]);

  // Sync intro orbit mode
  useEffect(() => {
    engineRef.current?.setIntroMode(showIntro);
  }, [showIntro]);

  // Sync Calm Focus vs Pro Studio 3D scene terminal labels
  useEffect(() => {
    engineRef.current?.setUiMode(uiMode);
  }, [uiMode]);

  const handleStepHotspot = useCallback(
    (delta) => {
      const list = SCENE_HOTSPOTS[stateRef.current.chapter] || [];
      if (!list.length) return;
      const curIdx = activeHotspotRef.current
        ? list.findIndex((h) => h.id === activeHotspotRef.current.id)
        : 0;
      const nextIdx = (curIdx + delta + list.length) % list.length;
      handleSelectHotspot(list[nextIdx]);
    },
    [handleSelectHotspot]
  );

  const handleChangeBeat = useCallback(
    (nextBeat) => {
      narrator.playSfx('click');
      setDiscoveryBeat(nextBeat);
      if (nextBeat !== 0 && activeHotspotRef.current) {
        handleSelectHotspot(null);
        narrator.stop();
        engineRef.current?.resetCamera();
      }
    },
    [handleSelectHotspot]
  );

  const handleToggleUiMode = useCallback(() => {
    const next = uiModeRef.current === 'focus' ? 'studio' : 'focus';
    uiModeRef.current = next;
    setUiMode(next);
    saveUiMode(next);
    setShowAllControls(false);
    narrator.playSfx('click');
    triggerToast(
      next === 'studio'
        ? 'Pro Studio active — all 7 workbenches, EDA tools & controls unlocked'
        : 'Calm Focus Mode active — distraction-free self-paced learning'
    );
  }, [triggerToast]);

  // Helper to evaluate and persist lab progress quietly (no rushing exam banner in Calm Focus Mode!)
  const evaluateLabSignOff = useCallback(
    (nextState, nextRtlHistory = null) => {
      if (nextState.mode !== 'guided' || storyActiveRef.current) return;
      const lab = getLabById(nextState.activeLabId);
      if (!lab || completedIdsRef.current.has(lab.id)) return;
      const ctx = {
        state: nextState,
        mosfetPhys: solveMosfet(nextState.mosfet),
        cmosSolved: solveCmos(nextState.cmos),
        maskAnalysis: analyzeMaskGrid(nextState.fab.grid, nextState.fab.presetId),
        rtlSynth: synthesizeVerilog(nextState.rtl.code, nextState.rtl.inputs, nextState.rtl.regState),
        rtlTb: runRtlTestbench(nextState.rtl.templateId, nextState.rtl.code),
        rtlHistory: nextRtlHistory || rtlHistoryRef.current,
        timingSolved: solveTiming(nextState.timing),
        sramSolved: solveSram6T(nextState.sram),
        dieMetrics: solveDie({ clockGhz: nextState.die.clockGhz, pdnLevel: nextState.die.pdnLevel }),
      };
      const specs = lab.specs(ctx);
      if (specs.length > 0 && specs.every((s) => s.ok)) {
        const prevCompleted = completedIdsRef.current;
        const c = careerStateRef.current;
        const before = computeCareerProfile({
          trackId: c.trackId,
          completedLabIds: prevCompleted,
          passedQuizIds: c.passedQuizIds,
          firstTryQuizIds: c.firstTryQuizIds,
          exploredHotspotIds: c.exploredHotspotIds,
        });
        const next = new Set(prevCompleted);
        next.add(lab.id);
        completedIdsRef.current = next;
        saveProgress(next, lab.id);
        setCompletedLabIds(next);

        const after = computeCareerProfile({
          trackId: c.trackId,
          completedLabIds: next,
          passedQuizIds: c.passedQuizIds,
          firstTryQuizIds: c.firstTryQuizIds,
          exploredHotspotIds: c.exploredHotspotIds,
        });
        if (after.rank.level > before.rank.level) {
          triggerRewardBanner(`Promoted to ${after.rank.title} · ${after.xp} XP`);
        } else if (after.earnedStampCount > before.earnedStampCount) {
          const newlyEarned = after.stamps.find(
            (st, idx) => st.earned && !before.stamps[idx]?.earned
          );
          if (newlyEarned) {
            triggerRewardBanner(`Foundry Stamp Unlocked: ${newlyEarned.title} (+120 XP)`);
          }
        }

        if (uiModeRef.current === 'studio') {
          triggerToast(`Signed off: Day ${String(lab.day).padStart(2, '0')} · ${lab.title}`);
        }
        if (narrator.getState().speaking) {
          narrator.playSfx('chime');
        } else {
          triggerMilestoneEvent('firstSignOff', 'Discovery Reached', 'chime');
        }
      }
    },
    [triggerToast, triggerRewardBanner, triggerMilestoneEvent]
  );

  const commitState = useCallback(
    (updater, nextRtlHistory = null) => {
      // In Calm Focus Mode, gently open Beat 2 (Explore) the instant a learner touches a control
      // so they see live cause-and-effect feedback respond immediately to their hand!
      if (
        uiModeRef.current === 'focus' &&
        discoveryBeatRef.current === 0 &&
        !tourActiveRef.current &&
        !storyActiveRef.current
      ) {
        discoveryBeatRef.current = 1;
        setDiscoveryBeat(1);
        if (activeHotspotRef.current) {
          handleSelectHotspot(null);
        }
      }
      setState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        queueMicrotask(() => evaluateLabSignOff(next, nextRtlHistory));
        return next;
      });
    },
    [evaluateLabSignOff, handleSelectHotspot]
  );

  // In Calm Focus Mode, Beat 1 IS the non-intrusive plain-English chapter welcome (never hijack with a modal!)
  const maybeShowWorkbenchWelcome = useCallback((chapterId) => {
    if (uiModeRef.current === 'focus') return;
    const prefs = onboardingRef.current;
    if (!prefs.autoWorkbenchIntros) return;
    if (prefs.seenWorkbenches.includes(chapterId)) return;
    const nextPrefs = {
      ...prefs,
      seenWorkbenches: [...prefs.seenWorkbenches, chapterId],
    };
    onboardingRef.current = nextPrefs;
    setOnboardingPrefs(nextPrefs);
    saveOnboardingPrefs(nextPrefs);
    setActiveDrawer(null);
    setProbeOpen(false);
    setDeepDiveOpen(false);
    setHelpTab('workbench');
    setHelpIsAutoWelcome(true);
    setHelpOpen(true);

    const script = WORKBENCH_NARRATIONS[chapterId];
    if (script && !storyActiveRef.current && !tourActiveRef.current) {
      narrator.speak(script, { label: 'Chapter Welcome' });
    }
  }, []);

  const handleOpenHelp = useCallback(
    (requestedTab = 'workbench') => {
      handleSelectHotspot(null);
      setInspectData(null);
      setActiveDrawer(null);
      setProbeOpen(false);
      setDeepDiveOpen(false);
      setHelpTab(requestedTab);
      setHelpIsAutoWelcome(false);
      setHelpOpen(true);
    },
    [handleSelectHotspot]
  );

  const handleToggleAutoIntros = useCallback((enabled) => {
    setOnboardingPrefs((prev) => {
      const next = { ...prev, autoWorkbenchIntros: enabled };
      onboardingRef.current = next;
      saveOnboardingPrefs(next);
      return next;
    });
  }, []);

  // Jump cleanly into any of the 42 Career Academy Labs (auto-loads scenario + starts gently on Beat 1!)
  const handleSelectLab = useCallback(
    (labId, { suppressWelcome = false } = {}) => {
      const lab = getLabById(labId);
      narrator.stop();
      handleSelectHotspot(null);
      setInspectData(null);
      setFabPlaying(false);
      setDeepDiveOpen(false);
      setDiscoveryBeat(0);
      setShowAllControls(false);
      if (activeDrawer === 'mask' && lab.workbench !== 'fab') {
        setActiveDrawer(null);
      }

      setSizingExpanded(SUBDOCK_LABS.has(lab.id));

      const patch = lab.setup ? lab.setup() : {};
      if (patch.rtl) {
        const s = synthesizeVerilog(patch.rtl.code, patch.rtl.inputs, patch.rtl.regState || {});
        const seed = [buildRtlSample(patch.rtl, s, 0)];
        rtlHistoryRef.current = seed;
        setRtlHistory(seed);
      }

      setState((prev) => {
        const next = {
          ...prev,
          mode: 'guided',
          chapter: lab.workbench,
          activeLabId: lab.id,
          ...patch,
        };
        saveProgress(completedIdsRef.current, lab.id);
        return next;
      });

      if (!suppressWelcome) {
        maybeShowWorkbenchWelcome(lab.workbench);
      }
    },
    [activeDrawer, handleSelectHotspot, maybeShowWorkbenchWelcome]
  );

  // Switch top-level workbench pill cleanly
  const handleSelectChapter = useCallback(
    (chapterId) => {
      narrator.stop();
      narrator.playSfx('whoosh');
      handleSelectHotspot(null);
      setInspectData(null);
      setFabPlaying(false);
      setDiscoveryBeat(0);
      setShowAllControls(false);
      if (activeDrawer === 'mask' && chapterId !== 'fab') {
        setActiveDrawer(null);
      }
      setState((prev) => {
        const currentLab = getLabById(prev.activeLabId);
        const targetLab =
          currentLab.workbench === chapterId ? currentLab : getFirstLabForWorkbench(chapterId);
        setSizingExpanded(SUBDOCK_LABS.has(targetLab.id));
        return {
          ...prev,
          chapter: chapterId,
          activeLabId: prev.mode === 'guided' ? targetLab.id : prev.activeLabId,
        };
      });
      if (!tourActive) {
        maybeShowWorkbenchWelcome(chapterId);
      }
    },
    [activeDrawer, tourActive, handleSelectHotspot, maybeShowWorkbenchWelcome]
  );

  // Launch calm 5-step interactive spotlight tour on the Device workbench
  const handleStartTour = useCallback(() => {
    clearTimeout(storyTimerRef.current);
    handleSelectHotspot(null);
    storyActiveRef.current = false;
    setStoryActive(false);
    setStoryPaused(false);
    setShowIntro(false);
    setInspectData(null);
    setActiveDrawer(null);
    setProbeOpen(false);
    setDeepDiveOpen(false);
    setHelpOpen(false);
    setGuideCollapsed(false);
    setSizingExpanded(false);
    handleSelectLab('d1-l1', { suppressWelcome: true });
    setTourStep(0);
    setTourActive(true);
    narrator.playSfx('whoosh');
  }, [handleSelectHotspot, handleSelectLab]);

  const handleFinishTour = useCallback(
    (skipped = false) => {
      setTourActive(false);
      handleSelectHotspot(null);
      narrator.stop();
      setState((prev) => (prev.sliceEnabled ? { ...prev, sliceEnabled: false } : prev));
      setOnboardingPrefs((prev) => {
        const next = { ...prev, tourCompleted: true };
        onboardingRef.current = next;
        saveOnboardingPrefs(next);
        return next;
      });
      handleSelectLab('d1-l1', { suppressWelcome: true });
      engineRef.current?.resetCamera();
      if (!skipped) {
        narrator.playSfx('chime');
      }
    },
    [handleSelectHotspot, handleSelectLab]
  );

  // Guided Tour live camera choreography & synchronized voice narration per step
  useEffect(() => {
    if (!tourActive || showIntro) return;
    const step = TOUR_STEPS[tourStep];
    if (!step) return;

    const pose = TOUR_CAMERA_POSES[step.id];
    if (pose) {
      engineRef.current?.flyToCamera(pose, 0.85);
    }

    const script = TOUR_NARRATIONS[step.id];
    if (script) {
      narrator.speak(script, { label: `Tour · ${step.kicker}` });
    }
  }, [tourActive, tourStep, showIntro]);

  const handleTourStepChange = useCallback(
    (nextIdx) => {
      const nextStep = TOUR_STEPS[nextIdx];
      if (nextStep && nextStep.id !== 'spotlight_3d' && activeHotspotRef.current) {
        handleSelectHotspot(null);
      }
      setTourStep(nextIdx);
    },
    [handleSelectHotspot]
  );

  const handleReplayTourVoice = useCallback(() => {
    const step = TOUR_STEPS[tourStep];
    if (!step) return;
    const script = TOUR_NARRATIONS[step.id];
    if (script) {
      narrator.speak(script, { label: `Tour · ${step.kicker}`, force: true });
    }
  }, [tourStep]);

  const handleTryTourSpotlightDemo = useCallback(() => {
    if (activeHotspotRef.current) {
      handleSelectHotspot(null);
      engineRef.current?.flyToCamera(TOUR_CAMERA_POSES.spotlight_3d, 0.75);
      return;
    }
    const mosfetHotspots = SCENE_HOTSPOTS.mosfet || [];
    const glassSpot = mosfetHotspots.find((h) => h.id === 'oxide') || mosfetHotspots[0];
    if (glassSpot) {
      handleSelectHotspot(glassSpot, { speak: true });
    }
  }, [handleSelectHotspot]);

  const handleTryTourMosfetDemo = useCallback(() => {
    const turningOn = stateRef.current.mosfet.vGate < 0.9;
    narrator.playSfx(turningOn ? 'ignite' : 'click');
    setState((prev) => ({
      ...prev,
      mosfet: {
        ...prev.mosfet,
        polarity: 'nmos',
        vGate: turningOn ? 1.45 : 0.2,
        vDrain: 1.2,
      },
    }));
  }, []);

  // 7-Chapter Cinematic 3D Chip Story ("From Beach Sand to Supercomputer" — Self-Paced by default!)
  const storySceneIndexRef = useRef(0);

  const activateStoryScene = useCallback(function activateScene(idx) {
    const clamped = Math.max(0, Math.min(CHIP_STORY_SCENES.length - 1, idx));
    const scene = CHIP_STORY_SCENES[clamped];
    if (!scene) return;

    clearTimeout(storyTimerRef.current);
    storySceneIndexRef.current = clamped;
    setStorySceneIndex(clamped);
    setStoryPaused(false);
    storyPausedRef.current = false;

    pendingCameraPoseRef.current = scene.cameraPose || null;
    setState((prev) => ({
      ...prev,
      chapter: scene.chapter,
      sliceEnabled: false,
      ...scene.statePatch,
    }));

    narrator.playSfx('whoosh');

    const scheduleAdvance = (delayMs) => {
      clearTimeout(storyTimerRef.current);
      if (!storyAutoAdvanceRef.current) return;
      if (clamped >= CHIP_STORY_SCENES.length - 1) return;
      storyTimerRef.current = setTimeout(() => {
        if (
          storyAutoAdvanceRef.current &&
          !storyPausedRef.current &&
          storyActiveRef.current &&
          storySceneIndexRef.current === clamped
        ) {
          activateScene(clamped + 1);
        }
      }, delayMs);
    };

    const started = narrator.speak(scene.script, {
      label: scene.kicker,
      onEnd: () => {
        if (
          storyAutoAdvanceRef.current &&
          !storyPausedRef.current &&
          storyActiveRef.current &&
          storySceneIndexRef.current === clamped
        ) {
          scheduleAdvance(950);
        }
      },
    });

    if (!started && storyAutoAdvanceRef.current && !storyPausedRef.current) {
      scheduleAdvance(scene.durationMs || 12000);
    }
  }, []);

  const handleToggleStoryAutoAdvance = useCallback(() => {
    const next = !storyAutoAdvanceRef.current;
    storyAutoAdvanceRef.current = next;
    setStoryAutoAdvance(next);
    narrator.playSfx('click');
    if (!next) {
      clearTimeout(storyTimerRef.current);
    }
  }, []);

  const handleStartStory = useCallback(() => {
    clearTimeout(storyTimerRef.current);
    handleSelectHotspot(null);
    narrator.stop();
    setShowIntro(false);
    setTourActive(false);
    setInspectData(null);
    setActiveDrawer(null);
    setProbeOpen(false);
    setDeepDiveOpen(false);
    setHelpOpen(false);
    setFabPlaying(false);
    storyActiveRef.current = true;
    setStoryActive(true);
    activateStoryScene(0);
  }, [activateStoryScene, handleSelectHotspot]);

  const handleExitStory = useCallback(
    (startDayOne = false) => {
      clearTimeout(storyTimerRef.current);
      narrator.stop();
      storyActiveRef.current = false;
      setStoryActive(false);
      setStoryPaused(false);
      storyPausedRef.current = false;
      if (startDayOne) {
        handleSelectLab('d1-l1', { suppressWelcome: true });
        engineRef.current?.resetCamera();
      } else {
        engineRef.current?.resetCamera();
      }
    },
    [handleSelectLab]
  );

  const handleJumpStoryScene = useCallback(
    (idx) => {
      activateStoryScene(idx);
    },
    [activateStoryScene]
  );

  const handleToggleStoryPause = useCallback(() => {
    const next = !storyPausedRef.current;
    storyPausedRef.current = next;
    setStoryPaused(next);
    clearTimeout(storyTimerRef.current);
    if (next) {
      narrator.pause();
    } else {
      const s = narrator.getState();
      if (s.paused) {
        narrator.resume();
      } else if (!s.speaking && storyAutoAdvanceRef.current) {
        const curIdx = storySceneIndexRef.current;
        const scene = CHIP_STORY_SCENES[curIdx];
        if (scene && curIdx < CHIP_STORY_SCENES.length - 1) {
          storyTimerRef.current = setTimeout(() => {
            if (
              storyAutoAdvanceRef.current &&
              !storyPausedRef.current &&
              storyActiveRef.current &&
              storySceneIndexRef.current === curIdx
            ) {
              activateStoryScene(curIdx + 1);
            }
          }, Math.min(6000, scene.durationMs || 8000));
        }
      }
    }
  }, [activateStoryScene]);

  const handleToggleSlice = useCallback(() => {
    const turningOn = !stateRef.current.sliceEnabled;
    setState((p) => ({ ...p, sliceEnabled: !p.sliceEnabled }));
    if (turningOn) {
      triggerMilestoneEvent('firstSlice', '3D X-Ray Cross-Section', 'whoosh');
    } else {
      narrator.playSfx('whoosh');
    }
  }, [triggerMilestoneEvent]);

  const handleNextLab = useCallback(() => {
    const nextId = getNextTrackLab(careerState.trackId, state.activeLabId);
    if (nextId) {
      handleSelectLab(nextId);
    }
  }, [careerState.trackId, state.activeLabId, handleSelectLab]);

  const handleSelectTrack = useCallback(
    (nextTrackId, { jumpToLab = false } = {}) => {
      const validTrack = getCareerTrack(nextTrackId);
      narrator.playSfx('click');
      setCareerState((prev) => {
        if (prev.trackId === validTrack.id) return prev;
        const next = { ...prev, trackId: validTrack.id };
        saveCareerState(next);
        return next;
      });
      if (jumpToLab) {
        const targetLab = getRecommendedTrackLab(validTrack.id, completedIdsRef.current);
        handleSelectLab(targetLab, { suppressWelcome: true });
        triggerToast(`Role active: ${validTrack.title}`);
      }
    },
    [handleSelectLab, triggerToast]
  );

  const handleOpenCareerHub = useCallback(
    (tab = 'track') => {
      narrator.playSfx('click');
      handleSelectHotspot(null);
      setActiveDrawer(null);
      setProbeOpen(false);
      setHelpOpen(false);
      setDeepDiveOpen(false);
      setInspectData(null);
      setCareerHubTab(tab);
      setCareerHubOpen(true);
    },
    [handleSelectHotspot]
  );

  const handleOpenLabQuiz = useCallback(
    (labId) => {
      const targetId = labId || stateRef.current.activeLabId;
      const quiz = getQuizForLab(targetId);
      const code = getTicketCode(careerState.trackId, targetId);
      narrator.playSfx('click');
      handleSelectHotspot(null);
      setActiveDrawer(null);
      setProbeOpen(false);
      setHelpOpen(false);
      setDeepDiveOpen(false);
      setCareerHubOpen(false);
      setInspectData(null);
      setQuizModal({
        open: true,
        quizzes: [quiz],
        title: `${code} · 2D Visual Checkpoint`,
      });
    },
    [careerState.trackId, handleSelectHotspot]
  );

  const handleLaunchRoleDrill = useCallback(() => {
    const track = getCareerTrack(careerState.trackId);
    const drill = buildQuizDrill(track.labIds, new Set(careerState.passedQuizIds), 3);
    if (!drill.length) return;
    narrator.playSfx('click');
    handleSelectHotspot(null);
    setCareerHubOpen(false);
    setQuizModal({
      open: true,
      quizzes: drill,
      title: `${track.shortTitle} · 2D Role Sprint`,
    });
  }, [careerState.trackId, careerState.passedQuizIds, handleSelectHotspot]);

  const handleLaunchDomainDrill = useCallback(
    (workbenchId) => {
      const wbLabIds = LABS.filter((l) => l.workbench === workbenchId).map((l) => l.id);
      const drill = buildQuizDrill(wbLabIds, new Set(careerState.passedQuizIds), 3);
      if (!drill.length) return;
      const fw = FRIENDLY_WORKBENCHES[workbenchId];
      narrator.playSfx('click');
      handleSelectHotspot(null);
      setCareerHubOpen(false);
      setQuizModal({
        open: true,
        quizzes: drill,
        title: `${fw?.friendlyName || workbenchId} · 2D Drill`,
      });
    },
    [careerState.passedQuizIds, handleSelectHotspot]
  );

  const handleQuizPassed = useCallback(
    (labId, { firstTry = false, alreadyPassed = false } = {}) => {
      if (alreadyPassed) return;
      setCareerState((prev) => {
        if (prev.passedQuizIds.includes(labId)) return prev;
        const before = computeCareerProfile({
          trackId: prev.trackId,
          completedLabIds: completedIdsRef.current,
          passedQuizIds: prev.passedQuizIds,
          firstTryQuizIds: prev.firstTryQuizIds,
          exploredHotspotIds: prev.exploredHotspotIds,
        });
        const nextPassed = [...prev.passedQuizIds, labId];
        const nextFirst =
          firstTry && !prev.firstTryQuizIds.includes(labId)
            ? [...prev.firstTryQuizIds, labId]
            : prev.firstTryQuizIds;
        const next = { ...prev, passedQuizIds: nextPassed, firstTryQuizIds: nextFirst };
        saveCareerState(next);

        const after = computeCareerProfile({
          trackId: next.trackId,
          completedLabIds: completedIdsRef.current,
          passedQuizIds: next.passedQuizIds,
          firstTryQuizIds: next.firstTryQuizIds,
          exploredHotspotIds: next.exploredHotspotIds,
        });
        if (after.rank.level > before.rank.level) {
          triggerRewardBanner(`Promoted to ${after.rank.title} · ${after.xp} XP`);
        } else if (after.earnedStampCount > before.earnedStampCount) {
          const newlyEarned = after.stamps.find(
            (s, i) => s.earned && !before.stamps[i]?.earned
          );
          if (newlyEarned) {
            triggerRewardBanner(`Foundry Stamp Unlocked: ${newlyEarned.title} (+120 XP)`);
          }
        }
        return next;
      });
    },
    [triggerRewardBanner]
  );

  // Toggle mutual-exclusion drawers (never overlaps PrecisionInstruments!)
  const toggleDrawer = useCallback(
    (name) => {
      narrator.playSfx('click');
      setInspectData(null);
      setHelpOpen(false);
      setActiveDrawer((cur) => {
        const next = cur === name ? null : name;
        if (next) setProbeOpen(false);
        if (next === 'eda') {
          commitState((prev) => {
            const set = new Set(prev.edaInspected);
            set.add(prev.chapter);
            return { ...prev, edaInspected: set };
          });
        }
        return next;
      });
    },
    [commitState]
  );

  // Toggle Precision Instruments oscilloscope (strictly mutually exclusive with drawers)
  const handleToggleProbe = useCallback(() => {
    narrator.playSfx('click');
    setInspectData(null);
    setHelpOpen(false);
    setProbeOpen((cur) => {
      const next = !cur;
      if (next) {
        setActiveDrawer(null);
        commitState((prev) => {
          const set = new Set(prev.instrumentsInspected);
          set.add(prev.chapter);
          return { ...prev, instrumentsInspected: set };
        });
      }
      return next;
    });
  }, [commitState]);

  // Chapter 3 animated Photolithography Cleanroom sequence
  useEffect(() => {
    if (!fabPlaying || state.chapter !== 'fab') return;
    const timer = setInterval(() => {
      const curStep = stateRef.current.fab.step;
      const nextStep = curStep >= 5 ? 0 : curStep + 1;
      if (nextStep === 2) {
        triggerMilestoneEvent('firstUvLitho', 'Deep-UV Lithography', 'litho');
      } else {
        narrator.playSfx('click');
      }
      if (nextStep === 5) setFabPlaying(false);
      commitState((prev) => ({ ...prev, fab: { ...prev.fab, step: nextStep } }));
    }, 1550);
    return () => clearInterval(timer);
  }, [fabPlaying, state.chapter, commitState, triggerMilestoneEvent]);

  // Workbench state updaters with subtle cleanroom tactile SFX + one-time milestone narrations
  const handleUpdateMosfet = useCallback(
    (patch) => {
      const prev = stateRef.current.mosfet;
      const next = { ...prev, ...patch };
      const prevPhys = solveMosfet(prev);
      const nextPhys = solveMosfet(next);
      if (patch.polarity && patch.polarity !== prev.polarity) {
        narrator.playSfx('click');
      }
      if (prevPhys.region === 'Cutoff' && nextPhys.region !== 'Cutoff') {
        triggerMilestoneEvent('firstMosfetOn', 'First Transistor Turn-On', 'ignite');
      }
      commitState((cur) => ({ ...cur, mosfet: { ...cur.mosfet, ...patch } }));
    },
    [commitState, triggerMilestoneEvent]
  );

  const handleUpdateCmos = useCallback(
    (patch) => {
      if (
        patch.inputA !== undefined ||
        patch.inputB !== undefined ||
        patch.gateType !== undefined ||
        patch.slowMo !== undefined
      ) {
        narrator.playSfx('click');
      }
      commitState((prev) => ({ ...prev, cmos: { ...prev.cmos, ...patch } }));
    },
    [commitState]
  );

  const handleUpdateFab = useCallback(
    (patch, stopPlayback = false) => {
      if (stopPlayback) setFabPlaying(false);
      if (patch.step === 2 && stateRef.current.fab.step !== 2) {
        triggerMilestoneEvent('firstUvLitho', 'Deep-UV Lithography', 'litho');
      } else if (patch.step !== undefined || patch.presetId !== undefined) {
        narrator.playSfx('click');
      }
      commitState((prev) => ({ ...prev, fab: { ...prev.fab, ...patch } }));
    },
    [commitState, triggerMilestoneEvent]
  );

  const handleUpdateRtl = useCallback(
    (patch) => {
      const prev = stateRef.current;
      if (patch.inputs || patch.templateId) {
        narrator.playSfx('click');
      }
      const nextRtl = { ...prev.rtl, ...patch };
      const synth = synthesizeVerilog(nextRtl.code, nextRtl.inputs, nextRtl.regState);
      let nextHist = rtlHistoryRef.current;

      if (patch.templateId && patch.templateId !== prev.rtl.templateId) {
        nextHist = [buildRtlSample(nextRtl, synth, 0)];
      } else if (patch.inputs) {
        const lastTick = nextHist.length ? nextHist[nextHist.length - 1].tick : 0;
        nextHist = [...nextHist.slice(-9), buildRtlSample(nextRtl, synth, lastTick + 1)];
      }
      rtlHistoryRef.current = nextHist;
      setRtlHistory(nextHist);
      commitState((cur) => ({ ...cur, rtl: { ...cur.rtl, ...patch } }), nextHist);
    },
    [commitState]
  );

  const handlePulseRtlClock = useCallback(() => {
    narrator.playSfx('click');
    const prev = stateRef.current;
    const preSynth = synthesizeVerilog(prev.rtl.code, prev.rtl.inputs, prev.rtl.regState);
    const nextRtl = {
      ...prev.rtl,
      regState: preSynth.nextRegValues,
      clockTick: (prev.rtl.clockTick || 0) + 1,
    };
    const postSynth = synthesizeVerilog(nextRtl.code, nextRtl.inputs, nextRtl.regState);
    const prevHist = rtlHistoryRef.current;
    const lastTick = prevHist.length ? prevHist[prevHist.length - 1].tick : 0;
    const nextHist = [...prevHist.slice(-9), buildRtlSample(nextRtl, postSynth, lastTick + 1)];
    rtlHistoryRef.current = nextHist;
    setRtlHistory(nextHist);
    commitState((cur) => ({ ...cur, rtl: nextRtl }), nextHist);
  }, [commitState]);

  const handleUpdateTiming = useCallback(
    (patch) => {
      const prevTiming = stateRef.current.timing;
      const nextTiming = { ...prevTiming, ...patch };
      const prevSolved = solveTiming(prevTiming);
      const nextSolved = solveTiming(nextTiming);
      if (!prevSolved.holdViol && nextSolved.holdViol) {
        triggerMilestoneEvent('firstHoldViol', 'OpenSTA Hold Violation', 'warn');
      } else if (patch.drives || patch.corner || patch.holdBuffers !== undefined || patch.fastPathMode !== undefined) {
        narrator.playSfx('click');
      }
      commitState((prev) => ({ ...prev, timing: { ...prev.timing, ...patch } }));
    },
    [commitState, triggerMilestoneEvent]
  );

  const handleUpdateSram = useCallback(
    (patch) => {
      const prevSram = stateRef.current.sram;
      const nextSram = { ...prevSram, ...patch };
      const prevSolved = solveSram6T(prevSram);
      const nextSolved = solveSram6T(nextSram);
      if (!prevSolved.readUpset && nextSolved.readUpset) {
        triggerMilestoneEvent('firstSramUpset', '6T SRAM Read Upset', 'warn');
      } else if (patch.op || patch.storedBit !== undefined || patch.corner) {
        narrator.playSfx('click');
      }
      commitState((prev) => ({ ...prev, sram: { ...prev.sram, ...patch } }));
    },
    [commitState, triggerMilestoneEvent]
  );

  const handleUpdateDie = useCallback(
    (patch) => {
      if (patch.viewMode || patch.pdnLevel) {
        narrator.playSfx('click');
      }
      commitState((prev) => ({ ...prev, die: { ...prev.die, ...patch } }));
    },
    [commitState]
  );

  const handleChangeQuality = useCallback(
    (nextQuality) => {
      narrator.playSfx('click');
      setQuality(nextQuality);
      engineRef.current?.setQuality(nextQuality);
      triggerToast(`Graphics preset: ${nextQuality[0].toUpperCase()}${nextQuality.slice(1)}`);
    },
    [triggerToast]
  );

  const handleShare = useCallback(async () => {
    narrator.playSfx('click');
    const camPose = engineRef.current?.getCameraPose();
    const hash = serializeSnapshot(state, camPose);
    window.history.replaceState(null, '', hash);
    const fullUrl = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      triggerToast('Snapshot link copied — friends will open this exact build');
    } catch {
      triggerToast('URL updated in address bar — copy to share');
    }
  }, [state, triggerToast]);

  // Tactile keyboard shortcuts (1-7 workbenches, W scope, S slice, M mute, R reset, E EDA, C curriculum, ? guide, Esc close)
  useEffect(() => {
    if (
      showIntro ||
      tourActive ||
      storyActive ||
      quizModal.open ||
      careerHubOpen ||
      helpOpen ||
      deepDiveOpen
    ) {
      return;
    }
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === '1') handleSelectChapter('mosfet');
      else if (e.key === '2') handleSelectChapter('cmos');
      else if (e.key === '3') handleSelectChapter('fab');
      else if (e.key === '4') handleSelectChapter('rtl');
      else if (e.key === '5') handleSelectChapter('timing');
      else if (e.key === '6') handleSelectChapter('sram');
      else if (e.key === '7') handleSelectChapter('die');
      else if (e.key === 'w' || e.key === 'W') {
        handleToggleProbe();
      } else if (e.key === 's' || e.key === 'S') {
        handleToggleSlice();
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleVoice();
      } else if (e.key === 'r' || e.key === 'R') {
        engineRef.current?.resetCamera();
      } else if (e.key === 'e' || e.key === 'E') {
        toggleDrawer('eda');
      } else if (e.key === 'c' || e.key === 'C') {
        toggleDrawer('curriculum');
      } else if (e.key === '?') {
        handleOpenHelp('workbench');
      } else if (e.key === 'Escape') {
        handleSelectHotspot(null);
        setInspectData(null);
        setActiveDrawer(null);
        setDeepDiveOpen(false);
        setHelpOpen(false);
        setCareerHubOpen(false);
        setQuizModal((q) => ({ ...q, open: false }));
        setProbeOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showIntro,
    tourActive,
    storyActive,
    quizModal.open,
    careerHubOpen,
    helpOpen,
    deepDiveOpen,
    handleSelectChapter,
    toggleDrawer,
    handleToggleProbe,
    handleToggleSlice,
    handleToggleVoice,
    handleOpenHelp,
    handleSelectHotspot,
  ]);

  const activeHotspotIndex = activeHotspot
    ? activeSceneHotspots.findIndex((h) => h.id === activeHotspot.id)
    : -1;

  return (
    <main className="app-shell">
      {/* Full-Bleed Live Photorealistic 3D WebGL Stage */}
      <div id="silica-canvas-stage" ref={mountRef} className="canvas-stage" />

      {/* Calm Opening Title + Engineering Role Selector over Live Orbiting Silicon Wafer */}
      <IntroOverlay
        visible={showIntro}
        completedCount={completedLabIds.size}
        selectedTrackId={careerState.trackId}
        onSelectTrack={(trId) => handleSelectTrack(trId, { jumpToLab: false })}
        onStartTour={handleStartTour}
        onStartStory={handleStartStory}
        onStartGuided={() => {
          const track = getCareerTrack(careerState.trackId);
          const curInTrack = track.labIds.includes(state.activeLabId);
          const targetLab = curInTrack
            ? state.activeLabId
            : getRecommendedTrackLab(track.id, completedLabIds);
          handleSelectLab(targetLab || 'd1-l1', { suppressWelcome: true });
          setShowIntro(false);
          engineRef.current?.resetCamera();
        }}
        onStartSandbox={() => {
          uiModeRef.current = 'studio';
          setUiMode('studio');
          saveUiMode('studio');
          setState((p) => ({ ...p, mode: 'sandbox' }));
          setShowIntro(false);
          engineRef.current?.resetCamera();
        }}
      />

      {/* Ultra-Clean Floating HUD (auto-hides during Intro & 3D Chip Story cinema mode) */}
      <div className={`hud-layer ${showIntro || storyActive ? 'hud-hidden' : ''}`}>
        <TopBar
          uiMode={uiMode}
          onToggleUiMode={handleToggleUiMode}
          chapter={state.chapter}
          onSelectChapter={handleSelectChapter}
          completedWorkbenches={completedWorkbenches}
          activeDay={activeLab.day}
          completedLabCount={completedLabIds.size}
          totalLabCount={LABS.length}
          curriculumOpen={activeDrawer === 'curriculum'}
          onToggleCurriculum={() => toggleDrawer('curriculum')}
          careerProfile={careerProfile}
          careerOpen={careerHubOpen}
          onOpenCareerHub={() => handleOpenCareerHub('track')}
          edaOpen={activeDrawer === 'eda'}
          onToggleEda={() => toggleDrawer('eda')}
          helpOpen={helpOpen}
          onOpenHelp={() => handleOpenHelp('workbench')}
          sliceEnabled={state.sliceEnabled}
          onToggleSlice={handleToggleSlice}
          audioState={audioState}
          voices={voices}
          onToggleVoice={handleToggleVoice}
          onToggleSfx={handleToggleSfx}
          onChangeSpeechRate={handleChangeSpeechRate}
          onSelectVoice={handleSelectVoice}
          onReplayNarration={handleReplayNarration}
          onStopNarration={handleStopNarration}
          onStartStory={handleStartStory}
          onShare={handleShare}
          onResetCamera={() => engineRef.current?.resetCamera()}
          quality={quality}
          onChangeQuality={handleChangeQuality}
          fps={fps}
        />

        {/* Quiet Cross-Section Slicer Strip (appears ONLY when Slice is ON outside Tour/Story) */}
        {state.sliceEnabled && !showIntro && !storyActive && !tourActive && (
          <div id="slice-bar" className="slice-bar glass-surface">
            <span className="slice-bar-label">Cut Plane</span>
            <input
              id="slider-slice-depth"
              className="tactile-slider"
              style={{ width: 138 }}
              type="range"
              min="0.05"
              max="0.95"
              step="0.01"
              value={state.sliceValue}
              onChange={(e) => setState((p) => ({ ...p, sliceValue: parseFloat(e.target.value) }))}
            />
          </div>
        )}

        {/* Whisper interaction hint (only shown when stage is completely clear) */}
        {!showIntro &&
          !storyActive &&
          !tourActive &&
          !helpOpen &&
          !careerHubOpen &&
          !quizModal.open &&
          !inspectData &&
          !activeHotspot &&
          !toastMsg &&
          !state.sliceEnabled &&
          !activeDrawer &&
          !probeOpen &&
          !audioState.speaking && (
            <div className="hint-whisper">
              Drag to orbit · Scroll to zoom · Click any layer to spotlight · Press R to re-center
            </div>
          )}

        {/* Mutual-Exclusion Left Drawer: Self-Paced Silicon Journey / 21-Day Curriculum */}
        {!showIntro && !storyActive && (
          <CurriculumDrawer
            open={activeDrawer === 'curriculum'}
            uiMode={uiMode}
            onToggleUiMode={handleToggleUiMode}
            trackId={careerState.trackId}
            onOpenCareerHub={() => handleOpenCareerHub('track')}
            passedQuizIds={passedQuizSet}
            activeLabId={state.activeLabId}
            completedLabIds={completedLabIds}
            mode={state.mode}
            onSelectLab={(labId) => handleSelectLab(labId)}
            onToggleSandbox={() =>
              setState((p) => ({ ...p, mode: p.mode === 'sandbox' ? 'guided' : 'sandbox' }))
            }
            onResetProgress={() => {
              const empty = new Set();
              completedIdsRef.current = empty;
              setCompletedLabIds(empty);
              saveProgress(empty, 'd1-l1');
              const resetCareer = {
                trackId: careerState.trackId,
                passedQuizIds: [],
                firstTryQuizIds: [],
                exploredHotspotIds: [],
              };
              setCareerState(resetCareer);
              saveCareerState(resetCareer);
              handleSelectLab(getRecommendedTrackLab(careerState.trackId, empty), {
                suppressWelcome: true,
              });
              triggerToast('Progress reset cleanly');
            }}
            onClose={() => setActiveDrawer(null)}
          />
        )}

        {/* Mutual-Exclusion Right Drawer: Industry EDA Workbench */}
        {!showIntro && !storyActive && (
          <EdaWorkbenchDrawer
            open={activeDrawer === 'eda'}
            chapter={state.chapter}
            state={state}
            mosfetPhys={mosfetPhysics}
            cmosSolved={cmosSolved}
            maskAnalysis={maskAnalysis}
            rtlSynth={rtlSynth}
            rtlTb={rtlTb}
            timingSolved={timingSolved}
            sramSolved={sramSolved}
            dieMetrics={dieMetrics}
            completedLabCount={completedLabIds.size}
            totalLabCount={LABS.length}
            onUpdateRtl={handleUpdateRtl}
            onClose={() => setActiveDrawer(null)}
          />
        )}

        {/* Mutual-Exclusion Right Drawer: Sky130A 2D Mask Layout Editor */}
        {state.chapter === 'fab' && !showIntro && !storyActive && (
          <MaskEditorDrawer
            open={activeDrawer === 'mask'}
            uiMode={uiMode}
            grid={state.fab.grid}
            presetId={state.fab.presetId}
            onSelectPreset={(presetId, nextGrid) =>
              handleUpdateFab({ presetId, grid: nextGrid, editedOrSwitched: true })
            }
            onChangeGrid={(nextGrid) =>
              handleUpdateFab({ grid: nextGrid, editedOrSwitched: true })
            }
            onClose={() => setActiveDrawer(null)}
          />
        )}

        {/* Bottom Spatial Region: Calm 3-Beat Discovery Card + Focused Control Dock + Optional Oscilloscope */}
        <div className="bottom-region">
          <MissionCard
            uiMode={uiMode}
            trackId={careerState.trackId}
            quizPassed={passedQuizSet.has(activeLab.id)}
            onOpenQuiz={() => handleOpenLabQuiz(activeLab.id)}
            onOpenCareerHub={(tab = 'track') => handleOpenCareerHub(tab)}
            activeLab={activeLab}
            specs={activeSpecs}
            liveFeedbackText={liveFeedbackText}
            labPassed={labCompleted}
            mode={state.mode}
            beat={discoveryBeat}
            onChangeBeat={handleChangeBeat}
            activeHotspotId={activeHotspot?.id || null}
            onSelectHotspot={handleSelectHotspot}
            collapsed={guideCollapsed || activeDrawer === 'curriculum'}
            onToggleCollapse={setGuideCollapsed}
            onToggleMode={(nextMode) => {
              setState((p) => ({ ...p, mode: nextMode }));
              setGuideCollapsed(false);
            }}
            onSpeakLab={handleSpeakText}
            onOpenBeginnerGuide={() => handleOpenHelp('workbench')}
            onOpenDeepDive={() => {
              handleSelectHotspot(null);
              setActiveDrawer(null);
              setProbeOpen(false);
              setHelpOpen(false);
              setCareerHubOpen(false);
              setDeepDiveOpen(true);
            }}
            onNextLab={handleNextLab}
          />

          <ControlDock
            uiMode={uiMode}
            focusControls={activeDiscoveryGuide.focusControls}
            highlightControl={
              uiMode === 'focus' && discoveryBeat === 1 && !labCompleted
                ? activeDiscoveryGuide.highlightControl
                : null
            }
            hiddenForTour={tourActive && !TOUR_STEPS[tourStep]?.target}
            showAllControls={showAllControls}
            onToggleShowAllControls={() => {
              narrator.playSfx('click');
              setShowAllControls((v) => !v);
            }}
            chapter={state.chapter}
            state={state}
            mosfetPhysics={mosfetPhysics}
            cmosSolved={cmosSolved}
            rtlSynth={rtlSynth}
            timingSolved={timingSolved}
            sramSolved={sramSolved}
            dieMetrics={dieMetrics}
            probeOpen={probeOpen}
            onToggleProbe={handleToggleProbe}
            sizingExpanded={sizingExpanded}
            onToggleSizing={() => setSizingExpanded((v) => !v)}
            maskEditorOpen={activeDrawer === 'mask'}
            onToggleMaskEditor={() => toggleDrawer('mask')}
            fabPlaying={fabPlaying}
            onToggleFabPlay={() => {
              narrator.playSfx('click');
              setState((prev) =>
                prev.fab.step >= 5 ? { ...prev, fab: { ...prev.fab, step: 0 } } : prev
              );
              setFabPlaying((v) => !v);
            }}
            onOpenEda={() => toggleDrawer('eda')}
            onUpdateMosfet={handleUpdateMosfet}
            onUpdateCmos={handleUpdateCmos}
            onUpdateFab={handleUpdateFab}
            onUpdateRtl={handleUpdateRtl}
            onPulseRtlClock={handlePulseRtlClock}
            onUpdateTiming={handleUpdateTiming}
            onUpdateSram={handleUpdateSram}
            onUpdateDie={handleUpdateDie}
          />

          <PrecisionInstruments
            open={probeOpen && !activeDrawer}
            chapter={state.chapter}
            mosfetPhysics={mosfetPhysics}
            cmosSolved={cmosSolved}
            sramSolved={sramSolved}
            timingSolved={timingSolved}
            rtlHistory={rtlHistory}
            onClose={() => setProbeOpen(false)}
          />
        </div>
      </div>

      {/* Live 3D-Tracked Part Spotlight Beacon & Plain-English Right-Rail Callout */}
      <SpotlightPinOverlay
        hotspot={!showIntro && !storyActive ? activeHotspot : null}
        screenPos={hotspotScreenPos}
        index={activeHotspotIndex >= 0 ? activeHotspotIndex : 0}
        total={activeSceneHotspots.length}
        tourActive={tourActive}
        isSpeaking={audioState.speaking && !audioState.paused}
        onPrev={() => handleStepHotspot(-1)}
        onNext={() => handleStepHotspot(1)}
        onSpeak={handleSpeakText}
        onClose={() => handleSelectHotspot(null)}
      />

      {/* Slim Floating Studio Narration Subtitles (never duplicates active Spotlight card; mounts cleanly top-center in Focus Mode!) */}
      <NarrationCaptionBar
        audioState={audioState}
        visible={!showIntro && !storyActive && !tourActive && !activeHotspot && !careerHubOpen && !quizModal.open}
        offsetTop={state.sliceEnabled ? 116 : uiMode === 'focus' ? 16 : 66}
        onPauseResume={handlePauseResumeNarration}
        onStop={handleStopNarration}
      />

      {/* 7-Chapter Cinematic Narrated 3D Chip Story Documentary (Self-Paced by default) */}
      <ChipStoryPlayer
        active={storyActive && !showIntro}
        sceneIndex={storySceneIndex}
        scenes={CHIP_STORY_SCENES}
        audioState={audioState}
        paused={storyPaused}
        autoAdvance={storyAutoAdvance}
        onToggleAutoAdvance={handleToggleStoryAutoAdvance}
        onReplay={() => activateStoryScene(storySceneIndex)}
        onPrev={() => handleJumpStoryScene(storySceneIndex - 1)}
        onNext={() => {
          if (storySceneIndex >= CHIP_STORY_SCENES.length - 1) {
            handleExitStory(true);
          } else {
            handleJumpStoryScene(storySceneIndex + 1);
          }
        }}
        onJumpScene={handleJumpStoryScene}
        onTogglePause={handleToggleStoryPause}
        onExit={() => handleExitStory(false)}
      />

      {/* Calm 5-Step Interactive Spotlight Tour */}
      <OnboardingTour
        active={tourActive && !showIntro}
        stepIndex={tourStep}
        mosfetGateV={state.mosfet.vGate}
        spotlightDemoActive={Boolean(activeHotspot)}
        voiceEnabled={audioState.voiceEnabled}
        isSpeaking={audioState.speaking && !audioState.paused}
        onToggleVoice={handleToggleVoice}
        onReplayVoice={handleReplayTourVoice}
        onStepChange={handleTourStepChange}
        onTrySpotlightDemo={handleTryTourSpotlightDemo}
        onTryMosfetDemo={handleTryTourMosfetDemo}
        onComplete={() => handleFinishTour(false)}
        onSkip={() => handleFinishTour(true)}
      />

      {/* Plain-English Workbench Primer & Searchable A-Z Glossary */}
      <BeginnerGuideModal
        open={helpOpen && !showIntro && !tourActive && !storyActive}
        uiMode={uiMode}
        chapter={state.chapter}
        activeTab={helpTab}
        onTabChange={setHelpTab}
        isAutoWelcome={helpIsAutoWelcome}
        autoWorkbenchIntros={onboardingPrefs.autoWorkbenchIntros}
        onToggleAutoIntros={handleToggleAutoIntros}
        onSpeakPrimer={() => {
          const script = WORKBENCH_NARRATIONS[state.chapter];
          if (script) handleSpeakText(script, 'Chapter Intro');
        }}
        onStartStory={handleStartStory}
        onStartTour={handleStartTour}
        onClose={() => setHelpOpen(false)}
      />

      {/* On-Demand Concept Deep-Dive Reading Modal */}
      <DeepDiveModal
        open={deepDiveOpen && !storyActive}
        lab={activeLab}
        onSpeakDeepDive={handleSpeakText}
        onOpenGlossary={() => {
          setDeepDiveOpen(false);
          handleOpenHelp('glossary');
        }}
        onClose={() => setDeepDiveOpen(false)}
      />

      {/* SILICA v5: Semiconductor Career Studio, Role Tracks, 2D Drills & Foundry Stamps */}
      <CareerHubModal
        open={careerHubOpen && !showIntro && !storyActive}
        tab={careerHubTab}
        onTabChange={setCareerHubTab}
        profile={careerProfile}
        activeLabId={state.activeLabId}
        completedLabIds={completedLabIds}
        passedQuizIds={passedQuizSet}
        onSelectTrack={(nextId) => handleSelectTrack(nextId, { jumpToLab: false })}
        onSelectLab={(labId) => handleSelectLab(labId)}
        onLaunchLabQuiz={(labId) => handleOpenLabQuiz(labId)}
        onLaunchRoleDrill={handleLaunchRoleDrill}
        onLaunchDomainDrill={handleLaunchDomainDrill}
        onClose={() => setCareerHubOpen(false)}
      />

      {/* SILICA v5: Interactive 2D Visual Checkpoint & Engineering Diagnostic Popup */}
      <QuizPopupModal
        open={quizModal.open && !showIntro && !storyActive}
        quizzes={quizModal.quizzes}
        title={quizModal.title}
        mentor={careerProfile.track.mentor}
        alreadyPassedIds={passedQuizSet}
        onQuizPassed={handleQuizPassed}
        onSpeak={handleSpeakText}
        onPlaySfx={(name) => narrator.playSfx(name)}
        onClose={() => setQuizModal((q) => ({ ...q, open: false }))}
      />

      {/* Click-Any-Layer Spatial Inspector Popover */}
      <InspectorPopover
        inspectData={storyActive ? null : inspectData}
        onSpeak={handleSpeakText}
        onOpenGlossary={() => handleOpenHelp('glossary')}
        onClose={() => setInspectData(null)}
      />

      {/* Quiet Share / Sign-Off Toast */}
      {toastMsg && (
        <div id="toast-banner" className="toast-banner glass-surface" role="status">
          {toastMsg}
        </div>
      )}

      {/* Calm Bottom-Right Foundry Stamp / Rank Promotion Pill */}
      {rewardBanner && !showIntro && !storyActive && (
        <button
          id="reward-toast"
          type="button"
          className="reward-toast glass-surface"
          role="status"
          onClick={() => {
            setRewardBanner('');
            handleOpenCareerHub('badges');
          }}
        >
          <span className="reward-toast-dot" aria-hidden="true" />
          <span>{rewardBanner}</span>
        </button>
      )}
    </main>
  );
}
