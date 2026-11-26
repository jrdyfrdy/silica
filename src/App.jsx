import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { getFirstLabForWorkbench, getLabById, LABS } from './data/curriculum';
import { createInverterMask } from './data/maskPresets';
import { analyzeMaskGrid, solveCmos, solveDie, solveMosfet } from './engine/physics';
import { RTL_TEMPLATES, solveTiming, synthesizeVerilog } from './engine/sky130';
import { solveSram6T } from './engine/sramPhysics';
import { runRtlTestbench } from './engine/rtlTestbench';
import { detectRecommendedQuality, SiliconEngine } from './engine/SiliconEngine';
import { parseSnapshotFromHash, serializeSnapshot } from './engine/urlState';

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

const STORAGE_KEY = 'silica_sky130_bootcamp_v3';
const LEGACY_STORAGE_KEY = 'silica_sky130_bootcamp_v2';
const ONBOARDING_KEY = 'silica_onboarding_v1';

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

  const onboardingRef = useRef(onboardingPrefs);
  useEffect(() => {
    onboardingRef.current = onboardingPrefs;
  }, [onboardingPrefs]);

  const mountRef = useRef(null);
  const engineRef = useRef(null);
  const toastTimerRef = useRef(null);

  const triggerToast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2800);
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

  // Mount Three.js SiliconEngine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new SiliconEngine(container, {
      quality,
      onInspect: (id, pos) => {
        setInspectData(id ? { id, pos } : null);
      },
      onFps: (val) => setFps(val),
      onContextLost: () => triggerToast('GPU context paused — restoring 3D silicon stage…'),
      onContextRestored: () => triggerToast('3D silicon stage restored'),
    });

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

  // Sync simulation state to 3D engine
  useEffect(() => {
    engineRef.current?.syncState(state);
  }, [state]);

  // Sync intro orbit mode
  useEffect(() => {
    engineRef.current?.setIntroMode(showIntro);
  }, [showIntro]);

  // Helper to evaluate and persist lab sign-off cleanly on user interactions
  const evaluateLabSignOff = useCallback(
    (nextState, nextRtlHistory = null) => {
      if (nextState.mode !== 'guided') return;
      const lab = getLabById(nextState.activeLabId);
      if (!lab) return;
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
        setCompletedLabIds((prev) => {
          if (prev.has(lab.id)) return prev;
          const next = new Set(prev);
          next.add(lab.id);
          saveProgress(next, lab.id);
          triggerToast(`Signed off: Day ${String(lab.day).padStart(2, '0')} · ${lab.title}`);
          return next;
        });
      }
    },
    [triggerToast]
  );

  const commitState = useCallback(
    (updater, nextRtlHistory = null) => {
      setState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        queueMicrotask(() => evaluateLabSignOff(next, nextRtlHistory));
        return next;
      });
    },
    [evaluateLabSignOff]
  );

  // Gentle 1-time plain-English welcome card when a beginner first enters a new workbench
  const maybeShowWorkbenchWelcome = useCallback((chapterId) => {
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
  }, []);

  const handleOpenHelp = useCallback((requestedTab = 'workbench') => {
    setInspectData(null);
    setActiveDrawer(null);
    setProbeOpen(false);
    setDeepDiveOpen(false);
    setHelpTab(requestedTab);
    setHelpIsAutoWelcome(false);
    setHelpOpen(true);
  }, []);

  const handleToggleAutoIntros = useCallback((enabled) => {
    setOnboardingPrefs((prev) => {
      const next = { ...prev, autoWorkbenchIntros: enabled };
      onboardingRef.current = next;
      saveOnboardingPrefs(next);
      return next;
    });
  }, []);

  // Jump cleanly into any of the 42 Career Academy Labs (auto-loads scenario + minimizes clutter)
  const handleSelectLab = useCallback(
    (labId, { suppressWelcome = false } = {}) => {
      const lab = getLabById(labId);
      setInspectData(null);
      setFabPlaying(false);
      setDeepDiveOpen(false);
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
        saveProgress(completedLabIds, lab.id);
        return next;
      });

      if (!suppressWelcome) {
        maybeShowWorkbenchWelcome(lab.workbench);
      }
    },
    [activeDrawer, completedLabIds, maybeShowWorkbenchWelcome]
  );

  // Switch top-level workbench pill cleanly
  const handleSelectChapter = useCallback(
    (chapterId) => {
      setInspectData(null);
      setFabPlaying(false);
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
    [activeDrawer, tourActive, maybeShowWorkbenchWelcome]
  );

  // Launch step-by-step interactive UI + Microchip orientation tour on Day 01 Device workbench
  const handleStartTour = useCallback(() => {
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
    engineRef.current?.resetCamera();
  }, [handleSelectLab]);

  const handleFinishTour = useCallback(
    (skipped = false) => {
      setTourActive(false);
      setOnboardingPrefs((prev) => {
        const next = { ...prev, tourCompleted: true };
        onboardingRef.current = next;
        saveOnboardingPrefs(next);
        return next;
      });
      // Reset Day 01 Lab 1 cleanly so user gets to perform the very first switch-on themselves!
      handleSelectLab('d1-l1', { suppressWelcome: true });
      if (!skipped) {
        triggerToast('Tour complete — slide Gate Voltage above 0.85 V to turn on your first transistor!');
      }
    },
    [handleSelectLab, triggerToast]
  );

  const handleTryTourMosfetDemo = useCallback(() => {
    setState((prev) => ({
      ...prev,
      mosfet: {
        ...prev.mosfet,
        polarity: 'nmos',
        vGate: prev.mosfet.vGate >= 0.9 ? 0.2 : 1.45,
        vDrain: 1.2,
      },
    }));
  }, []);

  const handleNextLab = useCallback(() => {
    const idx = LABS.findIndex((l) => l.id === state.activeLabId);
    if (idx >= 0 && idx < LABS.length - 1) {
      handleSelectLab(LABS[idx + 1].id);
    }
  }, [state.activeLabId, handleSelectLab]);

  // Toggle mutual-exclusion drawers (never overlaps PrecisionInstruments!)
  const toggleDrawer = useCallback(
    (name) => {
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
      commitState((prev) => {
        const nextStep = prev.fab.step >= 5 ? 0 : prev.fab.step + 1;
        if (nextStep === 5) setFabPlaying(false);
        return { ...prev, fab: { ...prev.fab, step: nextStep } };
      });
    }, 1550);
    return () => clearInterval(timer);
  }, [fabPlaying, state.chapter, commitState]);

  // Workbench state updaters
  const handleUpdateMosfet = useCallback(
    (patch) => commitState((prev) => ({ ...prev, mosfet: { ...prev.mosfet, ...patch } })),
    [commitState]
  );
  const handleUpdateCmos = useCallback(
    (patch) => commitState((prev) => ({ ...prev, cmos: { ...prev.cmos, ...patch } })),
    [commitState]
  );
  const handleUpdateFab = useCallback(
    (patch, stopPlayback = false) => {
      if (stopPlayback) setFabPlaying(false);
      commitState((prev) => ({ ...prev, fab: { ...prev.fab, ...patch } }));
    },
    [commitState]
  );
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const handleUpdateRtl = useCallback(
    (patch) => {
      const prev = stateRef.current;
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
    (patch) => commitState((prev) => ({ ...prev, timing: { ...prev.timing, ...patch } })),
    [commitState]
  );
  const handleUpdateSram = useCallback(
    (patch) => commitState((prev) => ({ ...prev, sram: { ...prev.sram, ...patch } })),
    [commitState]
  );
  const handleUpdateDie = useCallback(
    (patch) => commitState((prev) => ({ ...prev, die: { ...prev.die, ...patch } })),
    [commitState]
  );

  const handleChangeQuality = useCallback(
    (nextQuality) => {
      setQuality(nextQuality);
      engineRef.current?.setQuality(nextQuality);
      triggerToast(`Graphics preset: ${nextQuality[0].toUpperCase()}${nextQuality.slice(1)}`);
    },
    [triggerToast]
  );

  const handleShare = useCallback(async () => {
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

  // Tactile keyboard shortcuts (1-7 workbenches, W scope, S slice, R reset, E EDA, C curriculum, ? guide, Esc close)
  useEffect(() => {
    if (showIntro || tourActive) return;
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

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
        setState((p) => ({ ...p, sliceEnabled: !p.sliceEnabled }));
      } else if (e.key === 'r' || e.key === 'R') {
        engineRef.current?.resetCamera();
      } else if (e.key === 'e' || e.key === 'E') {
        toggleDrawer('eda');
      } else if (e.key === 'c' || e.key === 'C') {
        toggleDrawer('curriculum');
      } else if (e.key === '?') {
        handleOpenHelp('workbench');
      } else if (e.key === 'Escape') {
        setInspectData(null);
        setActiveDrawer(null);
        setDeepDiveOpen(false);
        setHelpOpen(false);
        setProbeOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIntro, tourActive, handleSelectChapter, toggleDrawer, handleToggleProbe, handleOpenHelp]);

  return (
    <main className="app-shell">
      {/* Full-Bleed Live Photorealistic 3D WebGL Stage */}
      <div id="silica-canvas-stage" ref={mountRef} className="canvas-stage" />

      {/* 1-Tap Opening Title over Live Orbiting Silicon Wafer */}
      <IntroOverlay
        visible={showIntro}
        completedCount={completedLabIds.size}
        totalCount={LABS.length}
        onStartTour={handleStartTour}
        onStartGuided={() => {
          handleSelectLab(state.activeLabId || 'd1-l1', { suppressWelcome: true });
          setShowIntro(false);
          engineRef.current?.resetCamera();
        }}
        onStartSandbox={() => {
          setState((p) => ({ ...p, mode: 'sandbox' }));
          setShowIntro(false);
          engineRef.current?.resetCamera();
        }}
      />

      {/* Ultra-Clean Floating HUD */}
      <div className={`hud-layer ${showIntro ? 'hud-hidden' : ''}`}>
        <TopBar
          chapter={state.chapter}
          onSelectChapter={handleSelectChapter}
          completedWorkbenches={completedWorkbenches}
          activeDay={activeLab.day}
          completedLabCount={completedLabIds.size}
          totalLabCount={LABS.length}
          curriculumOpen={activeDrawer === 'curriculum'}
          onToggleCurriculum={() => toggleDrawer('curriculum')}
          edaOpen={activeDrawer === 'eda'}
          onToggleEda={() => toggleDrawer('eda')}
          helpOpen={helpOpen}
          onOpenHelp={() => handleOpenHelp('workbench')}
          sliceEnabled={state.sliceEnabled}
          onToggleSlice={() => setState((p) => ({ ...p, sliceEnabled: !p.sliceEnabled }))}
          onShare={handleShare}
          onResetCamera={() => engineRef.current?.resetCamera()}
          quality={quality}
          onChangeQuality={handleChangeQuality}
          fps={fps}
        />

        {/* Quiet Cross-Section Slicer Strip (appears ONLY when Slice is ON) */}
        {state.sliceEnabled && !showIntro && (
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

        {/* Whisper interaction hint (only shown when all drawers, tour & instruments are closed) */}
        {!showIntro &&
          !tourActive &&
          !helpOpen &&
          !inspectData &&
          !toastMsg &&
          !state.sliceEnabled &&
          !activeDrawer &&
          !probeOpen && (
            <div className="hint-whisper">
              Drag to orbit · Click any silicon layer to inspect · Press ? for Plain-English Guide &amp; Tour
            </div>
          )}

        {/* Mutual-Exclusion Left Drawer: 21-Day SkyWater 130nm Career Academy */}
        {!showIntro && (
          <CurriculumDrawer
            open={activeDrawer === 'curriculum'}
            activeLabId={state.activeLabId}
            completedLabIds={completedLabIds}
            mode={state.mode}
            onSelectLab={(labId) => handleSelectLab(labId)}
            onToggleSandbox={() =>
              setState((p) => ({ ...p, mode: p.mode === 'sandbox' ? 'guided' : 'sandbox' }))
            }
            onResetProgress={() => {
              const empty = new Set();
              setCompletedLabIds(empty);
              saveProgress(empty, 'd1-l1');
              handleSelectLab('d1-l1', { suppressWelcome: true });
              triggerToast('Academy progress reset');
            }}
            onClose={() => setActiveDrawer(null)}
          />
        )}

        {/* Mutual-Exclusion Right Drawer: Industry EDA Workbench */}
        {!showIntro && (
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
        {state.chapter === 'fab' && !showIntro && (
          <MaskEditorDrawer
            open={activeDrawer === 'mask'}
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

        {/* Bottom Spatial Region: Calm Lab Card + Tactile Control Dock + Optional Oscilloscope */}
        <div className="bottom-region">
          <MissionCard
            activeLab={activeLab}
            specs={activeSpecs}
            labPassed={labCompleted}
            mode={state.mode}
            collapsed={guideCollapsed || activeDrawer === 'curriculum'}
            onToggleCollapse={setGuideCollapsed}
            onToggleMode={(nextMode) => {
              setState((p) => ({ ...p, mode: nextMode }));
              setGuideCollapsed(false);
            }}
            onOpenBeginnerGuide={() => handleOpenHelp('workbench')}
            onOpenDeepDive={() => {
              setActiveDrawer(null);
              setProbeOpen(false);
              setHelpOpen(false);
              setDeepDiveOpen(true);
            }}
            onNextLab={handleNextLab}
          />

          <ControlDock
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

      {/* Step-by-Step Zero-Knowledge Interactive Spotlight Tour */}
      <OnboardingTour
        active={tourActive && !showIntro}
        stepIndex={tourStep}
        mosfetGateV={state.mosfet.vGate}
        onStepChange={setTourStep}
        onTryMosfetDemo={handleTryTourMosfetDemo}
        onComplete={() => handleFinishTour(false)}
        onSkip={() => handleFinishTour(true)}
      />

      {/* Plain-English Workbench Primer & Searchable A-Z Glossary */}
      <BeginnerGuideModal
        open={helpOpen && !showIntro && !tourActive}
        chapter={state.chapter}
        activeTab={helpTab}
        onTabChange={setHelpTab}
        isAutoWelcome={helpIsAutoWelcome}
        autoWorkbenchIntros={onboardingPrefs.autoWorkbenchIntros}
        onToggleAutoIntros={handleToggleAutoIntros}
        onStartTour={handleStartTour}
        onClose={() => setHelpOpen(false)}
      />

      {/* On-Demand Concept Deep-Dive Reading Modal */}
      <DeepDiveModal
        open={deepDiveOpen}
        lab={activeLab}
        onOpenGlossary={() => {
          setDeepDiveOpen(false);
          handleOpenHelp('glossary');
        }}
        onClose={() => setDeepDiveOpen(false)}
      />

      {/* Click-Any-Layer Spatial Inspector Popover */}
      <InspectorPopover inspectData={inspectData} onClose={() => setInspectData(null)} />

      {/* Quiet Share / Sign-Off Toast */}
      {toastMsg && (
        <div id="toast-banner" className="toast-banner glass-surface" role="status">
          {toastMsg}
        </div>
      )}
    </main>
  );
}
