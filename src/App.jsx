import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { getFirstLabForWorkbench, getLabById, LABS } from './data/curriculum';
import { createInverterMask } from './data/maskPresets';
import { analyzeMaskGrid, solveCmos, solveDie, solveMosfet } from './engine/physics';
import { RTL_TEMPLATES, solveTiming, synthesizeVerilog } from './engine/sky130';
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
import { MiniProbe } from './components/MiniProbe';
import { InspectorPopover } from './components/InspectorPopover';

const STORAGE_KEY = 'silica_sky130_bootcamp_v2';

function loadSavedProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { completed: [], lastLabId: 'd1-l1' };
    const parsed = JSON.parse(raw);
    return {
      completed: Array.isArray(parsed.completed) ? parsed.completed : [],
      lastLabId: typeof parsed.lastLabId === 'string' ? parsed.lastLabId : 'd1-l1',
    };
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

function buildInitialState() {
  const saved = loadSavedProgress();
  const base = {
    chapter: 'mosfet',
    mode: 'guided',
    activeLabId: saved.lastLabId,
    sliceEnabled: false,
    sliceValue: 0.48,
    edaInspected: new Set(),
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
      drives: [1, 1, 1, 1],
      holdBuffers: 0,
      fastPathMode: false,
      corner: 'ss',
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

  const tpl = snap.rtl?.templateId && RTL_TEMPLATES[snap.rtl.templateId] ? RTL_TEMPLATES[snap.rtl.templateId] : RTL_TEMPLATES.half_adder;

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

  // Strict mutual-exclusion overlay state (NEVER more than 1 drawer open at once!)
  const [activeDrawer, setActiveDrawer] = useState(null); // null | 'curriculum' | 'eda' | 'mask'
  const [deepDiveOpen, setDeepDiveOpen] = useState(false);
  const [guideCollapsed, setGuideCollapsed] = useState(false);
  const [probeOpen, setProbeOpen] = useState(false);
  const [sizingExpanded, setSizingExpanded] = useState(false);
  const [fabPlaying, setFabPlaying] = useState(false);
  const [inspectData, setInspectData] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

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
  const timingSolved = useMemo(() => solveTiming(state.timing), [state.timing]);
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
      timingSolved,
      dieMetrics,
    });
  }, [activeLab, state, mosfetPhysics, cmosSolved, maskAnalysis, rtlSynth, timingSolved, dieMetrics]);

  const labPassedNow = activeSpecs.length > 0 && activeSpecs.every((s) => s.ok);
  const labCompleted = completedLabIds.has(activeLab.id) || labPassedNow;

  // Compute completed workbenches for green dots in TopBar
  const completedWorkbenches = useMemo(() => {
    const done = new Set();
    ['mosfet', 'cmos', 'fab', 'rtl', 'timing', 'die'].forEach((wb) => {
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
    (nextState) => {
      if (nextState.mode !== 'guided') return;
      const lab = getLabById(nextState.activeLabId);
      if (!lab) return;
      const ctx = {
        state: nextState,
        mosfetPhys: solveMosfet(nextState.mosfet),
        cmosSolved: solveCmos(nextState.cmos),
        maskAnalysis: analyzeMaskGrid(nextState.fab.grid, nextState.fab.presetId),
        rtlSynth: synthesizeVerilog(nextState.rtl.code, nextState.rtl.inputs, nextState.rtl.regState),
        timingSolved: solveTiming(nextState.timing),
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
    (updater) => {
      setState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        queueMicrotask(() => evaluateLabSignOff(next));
        return next;
      });
    },
    [evaluateLabSignOff]
  );

  // Jump cleanly into any of the 28 Bootcamp Labs (auto-loads scenario + minimizes clutter)
  const handleSelectLab = useCallback(
    (labId) => {
      const lab = getLabById(labId);
      setInspectData(null);
      setFabPlaying(false);
      setDeepDiveOpen(false);
      if (activeDrawer === 'mask' && lab.workbench !== 'fab') {
        setActiveDrawer(null);
      }

      // Auto-expand sizing subdock ONLY for W/L, PVT, and Skew sizing labs!
      const needsSizing = ['d2-l1', 'd2-l2', 'd3-l2', 'd4-l1', 'd4-l2'].includes(lab.id);
      setSizingExpanded(needsSizing);

      const patch = lab.setup ? lab.setup() : {};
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
    },
    [activeDrawer, completedLabIds]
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
        const needsSizing = ['d2-l1', 'd2-l2', 'd3-l2', 'd4-l1', 'd4-l2'].includes(targetLab.id);
        setSizingExpanded(needsSizing);
        return {
          ...prev,
          chapter: chapterId,
          activeLabId: prev.mode === 'guided' ? targetLab.id : prev.activeLabId,
        };
      });
    },
    [activeDrawer]
  );

  const handleNextLab = useCallback(() => {
    const idx = LABS.findIndex((l) => l.id === state.activeLabId);
    if (idx >= 0 && idx < LABS.length - 1) {
      handleSelectLab(LABS[idx + 1].id);
    }
  }, [state.activeLabId, handleSelectLab]);

  // Toggle mutual-exclusion drawers
  const toggleDrawer = useCallback(
    (name) => {
      setInspectData(null);
      setActiveDrawer((cur) => {
        const next = cur === name ? null : name;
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
  const handleUpdateRtl = useCallback(
    (patch) => commitState((prev) => ({ ...prev, rtl: { ...prev.rtl, ...patch } })),
    [commitState]
  );
  const handlePulseRtlClock = useCallback(() => {
    commitState((prev) => {
      const s = synthesizeVerilog(prev.rtl.code, prev.rtl.inputs, prev.rtl.regState);
      return {
        ...prev,
        rtl: {
          ...prev.rtl,
          regState: s.nextRegValues,
          clockTick: (prev.rtl.clockTick || 0) + 1,
        },
      };
    });
  }, [commitState]);
  const handleUpdateTiming = useCallback(
    (patch) => commitState((prev) => ({ ...prev, timing: { ...prev.timing, ...patch } })),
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

  // Tactile keyboard shortcuts (1-6 workbenches, S slice, R reset, E EDA, C curriculum, Esc close)
  useEffect(() => {
    if (showIntro) return;
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === '1') handleSelectChapter('mosfet');
      else if (e.key === '2') handleSelectChapter('cmos');
      else if (e.key === '3') handleSelectChapter('fab');
      else if (e.key === '4') handleSelectChapter('rtl');
      else if (e.key === '5') handleSelectChapter('timing');
      else if (e.key === '6') handleSelectChapter('die');
      else if (e.key === 's' || e.key === 'S') {
        setState((p) => ({ ...p, sliceEnabled: !p.sliceEnabled }));
      } else if (e.key === 'r' || e.key === 'R') {
        engineRef.current?.resetCamera();
      } else if (e.key === 'e' || e.key === 'E') {
        toggleDrawer('eda');
      } else if (e.key === 'c' || e.key === 'C') {
        toggleDrawer('curriculum');
      } else if (e.key === 'Escape') {
        setInspectData(null);
        setActiveDrawer(null);
        setDeepDiveOpen(false);
        setProbeOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIntro, handleSelectChapter, toggleDrawer]);

  return (
    <main className="app-shell">
      {/* Full-Bleed Live Photorealistic 3D WebGL Stage */}
      <div id="silica-canvas-stage" ref={mountRef} className="canvas-stage" />

      {/* 1-Tap Opening Title over Live Orbiting Silicon Wafer */}
      <IntroOverlay
        visible={showIntro}
        completedCount={completedLabIds.size}
        totalCount={LABS.length}
        onStartGuided={() => {
          handleSelectLab(state.activeLabId || 'd1-l1');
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

        {/* Whisper interaction hint (only shown when all drawers are closed) */}
        {!showIntro && !inspectData && !toastMsg && !state.sliceEnabled && !activeDrawer && (
          <div className="hint-whisper">
            Drag to orbit · Click any silicon layer to inspect · Press E for Industry EDA files
          </div>
        )}

        {/* Mutual-Exclusion Left Drawer: 14-Day SkyWater 130nm Curriculum */}
        {!showIntro && (
          <CurriculumDrawer
            open={activeDrawer === 'curriculum'}
            activeLabId={state.activeLabId}
            completedLabIds={completedLabIds}
            mode={state.mode}
            onSelectLab={handleSelectLab}
            onToggleSandbox={() =>
              setState((p) => ({ ...p, mode: p.mode === 'sandbox' ? 'guided' : 'sandbox' }))
            }
            onResetProgress={() => {
              const empty = new Set();
              setCompletedLabIds(empty);
              saveProgress(empty, 'd1-l1');
              handleSelectLab('d1-l1');
              triggerToast('Bootcamp progress reset');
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
            timingSolved={timingSolved}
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

        {/* Bottom Spatial Region: Calm Lab Card + Tactile Control Dock + Optional Curve */}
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
            onOpenDeepDive={() => {
              setActiveDrawer(null);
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
            dieMetrics={dieMetrics}
            probeOpen={probeOpen}
            onToggleProbe={() => setProbeOpen((v) => !v)}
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
            onUpdateDie={handleUpdateDie}
          />

          <MiniProbe
            open={probeOpen && !activeDrawer}
            chapter={state.chapter}
            mosfetPhysics={mosfetPhysics}
            cmosSolved={cmosSolved}
            onClose={() => setProbeOpen(false)}
          />
        </div>
      </div>

      {/* On-Demand Concept Deep-Dive Reading Modal */}
      <DeepDiveModal
        open={deepDiveOpen}
        lab={activeLab}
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
