import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { CHAPTERS } from './data/chapters';
import { createInverterMask } from './data/maskPresets';
import { solveCmos, solveDie, solveMosfet } from './engine/physics';
import { detectRecommendedQuality, SiliconEngine } from './engine/SiliconEngine';
import { parseSnapshotFromHash, serializeSnapshot } from './engine/urlState';

import { IntroOverlay } from './components/IntroOverlay';
import { TopBar } from './components/TopBar';
import { MissionCard } from './components/MissionCard';
import { ControlDock } from './components/ControlDock';
import { MaskEditorDrawer } from './components/MaskEditorDrawer';
import { MiniProbe } from './components/MiniProbe';
import { InspectorPopover } from './components/InspectorPopover';

function buildInitialState() {
  const base = {
    chapter: 'mosfet',
    mode: 'guided',
    sliceEnabled: false,
    sliceValue: 0.45,
    mosfet: { vGate: 0.25, vDrain: 1.2, polarity: 'nmos' },
    cmos: { gateType: 'inv', inputA: 0, inputB: 0, slowMo: false },
    fab: { step: 5, presetId: 'inv', grid: createInverterMask(), editedOrSwitched: false },
    die: { explode: 0.28, viewMode: 'silicon', clockGhz: 2.8 },
  };

  const snap = parseSnapshotFromHash(window.location.hash);
  if (!snap) return { state: base, fromSnapshot: false, cameraPose: null };

  return {
    fromSnapshot: true,
    cameraPose: snap.cameraPose,
    state: {
      ...base,
      chapter: snap.chapter,
      mode: snap.mode,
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
      die: snap.die ? { ...base.die, ...snap.die } : base.die,
    },
  };
}

export default function App() {
  const initial = useMemo(() => buildInitialState(), []);

  const [state, setState] = useState(initial.state);
  const [showIntro, setShowIntro] = useState(!initial.fromSnapshot);
  const [quality, setQuality] = useState(() => detectRecommendedQuality());
  const [fps, setFps] = useState(60);

  const [guideCollapsed, setGuideCollapsed] = useState(false);
  const [probeOpen, setProbeOpen] = useState(false);
  const [maskEditorOpen, setMaskEditorOpen] = useState(false);
  const [fabPlaying, setFabPlaying] = useState(false);
  const [inspectData, setInspectData] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  // Per-chapter current guided step index & completed step tracking
  const [stepIndices, setStepIndices] = useState({ mosfet: 0, cmos: 0, fab: 0, die: 0 });
  const [completedStepIds, setCompletedStepIds] = useState(() => new Set());

  const mountRef = useRef(null);
  const engineRef = useRef(null);
  const toastTimerRef = useRef(null);

  const triggerToast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2800);
  }, []);

  // Derived real-time physics metrics
  const mosfetPhysics = useMemo(() => solveMosfet(state.mosfet), [state.mosfet]);
  const cmosSolved = useMemo(() => solveCmos(state.cmos), [state.cmos]);
  const dieMetrics = useMemo(() => solveDie({ clockGhz: state.die.clockGhz }), [state.die.clockGhz]);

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

  // Sync simulation state to 3D engine smoothly
  useEffect(() => {
    engineRef.current?.syncState(state);
  }, [state]);

  // Sync intro orbit mode
  useEffect(() => {
    engineRef.current?.setIntroMode(showIntro);
  }, [showIntro]);

  // Sync graphics quality changes
  const handleChangeQuality = useCallback(
    (nextQuality) => {
      setQuality(nextQuality);
      engineRef.current?.setQuality(nextQuality);
      triggerToast(`Graphics preset: ${nextQuality[0].toUpperCase()}${nextQuality.slice(1)}`);
    },
    [triggerToast]
  );

  // Automatic evaluation of the active guided micro-step cleanly during state transitions
  const activeChapterObj = useMemo(
    () => CHAPTERS.find((c) => c.id === state.chapter) || CHAPTERS[0],
    [state.chapter]
  );
  const activeStepIndex = stepIndices[state.chapter] || 0;
  const activeStep = activeChapterObj.steps[Math.min(activeStepIndex, activeChapterObj.steps.length - 1)];

  const evaluateProgress = useCallback(
    (nextState) => {
      if (nextState.mode !== 'guided') return;
      const ch = CHAPTERS.find((c) => c.id === nextState.chapter);
      if (!ch) return;
      const idx = stepIndices[nextState.chapter] || 0;
      const st = ch.steps[Math.min(idx, ch.steps.length - 1)];
      if (st && st.check(nextState)) {
        setCompletedStepIds((prev) => {
          if (prev.has(st.id)) return prev;
          const next = new Set(prev);
          next.add(st.id);
          return next;
        });
      }
    },
    [stepIndices]
  );

  const commitState = useCallback(
    (updater) => {
      setState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        queueMicrotask(() => evaluateProgress(next));
        return next;
      });
    },
    [evaluateProgress]
  );

  const completedChapters = useMemo(() => {
    const set = new Set();
    CHAPTERS.forEach((ch) => {
      if (ch.steps.every((st) => completedStepIds.has(st.id))) {
        set.add(ch.id);
      }
    });
    return set;
  }, [completedStepIds]);

  // Animated 6-stage Photolithography Cleanroom Sequence playback (Chapter 3)
  useEffect(() => {
    if (!fabPlaying || state.chapter !== 'fab') return;
    const timer = setInterval(() => {
      commitState((prev) => {
        const nextStep = prev.fab.step >= 5 ? 0 : prev.fab.step + 1;
        if (nextStep === 5) {
          setFabPlaying(false);
        }
        return { ...prev, fab: { ...prev.fab, step: nextStep } };
      });
    }, 1550);
    return () => clearInterval(timer);
  }, [fabPlaying, state.chapter, commitState]);

  // State updater helpers
  const handleSelectChapter = useCallback(
    (chapterId) => {
      setInspectData(null);
      setFabPlaying(false);
      if (chapterId !== 'fab') setMaskEditorOpen(false);
      commitState((prev) => ({
        ...prev,
        chapter: chapterId,
        fab:
          chapterId === 'fab' && prev.chapter !== 'fab' && prev.mode === 'guided' && prev.fab.step === 5
            ? { ...prev.fab, step: 1 }
            : prev.fab,
      }));
    },
    [commitState]
  );

  const handleUpdateMosfet = useCallback(
    (patch) => {
      commitState((prev) => ({ ...prev, mosfet: { ...prev.mosfet, ...patch } }));
    },
    [commitState]
  );

  const handleUpdateCmos = useCallback(
    (patch) => {
      commitState((prev) => ({ ...prev, cmos: { ...prev.cmos, ...patch } }));
    },
    [commitState]
  );

  const handleUpdateFab = useCallback(
    (patch, stopPlayback = false) => {
      if (stopPlayback) setFabPlaying(false);
      commitState((prev) => ({ ...prev, fab: { ...prev.fab, ...patch } }));
    },
    [commitState]
  );

  const handleUpdateDie = useCallback(
    (patch) => {
      commitState((prev) => ({ ...prev, die: { ...prev.die, ...patch } }));
    },
    [commitState]
  );

  const handleShare = useCallback(async () => {
    const camPose = engineRef.current?.getCameraPose();
    const hash = serializeSnapshot(state, camPose);
    window.history.replaceState(null, '', hash);
    const fullUrl = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      triggerToast('Snapshot link copied — friends will open this exact view');
    } catch {
      triggerToast('URL updated in address bar — copy to share');
    }
  }, [state, triggerToast]);

  const handleNextStep = useCallback(() => {
    setStepIndices((prev) => ({
      ...prev,
      [state.chapter]: Math.min(activeChapterObj.steps.length - 1, (prev[state.chapter] || 0) + 1),
    }));
  }, [state.chapter, activeChapterObj.steps.length]);

  // Tactile keyboard shortcuts (1-4 chapters, S slice, R reset camera, Esc dismiss)
  useEffect(() => {
    if (showIntro) return;
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === '1') handleSelectChapter('mosfet');
      else if (e.key === '2') handleSelectChapter('cmos');
      else if (e.key === '3') handleSelectChapter('fab');
      else if (e.key === '4') handleSelectChapter('die');
      else if (e.key === 's' || e.key === 'S') {
        setState((p) => ({ ...p, sliceEnabled: !p.sliceEnabled }));
      } else if (e.key === 'r' || e.key === 'R') {
        engineRef.current?.resetCamera();
      } else if (e.key === 'Escape') {
        setInspectData(null);
        setMaskEditorOpen(false);
        setProbeOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIntro, handleSelectChapter]);

  const handleNextChapter = useCallback(() => {
    const idx = CHAPTERS.findIndex((c) => c.id === state.chapter);
    if (idx >= 0 && idx < CHAPTERS.length - 1) {
      handleSelectChapter(CHAPTERS[idx + 1].id);
    }
  }, [state.chapter, handleSelectChapter]);

  return (
    <main className="app-shell">
      {/* Full-Bleed Live Photorealistic 3D WebGL Stage */}
      <div id="silica-canvas-stage" ref={mountRef} className="canvas-stage" />

      {/* 1-Tap Opening Title over Live Orbiting Silicon Wafer */}
      <IntroOverlay
        visible={showIntro}
        onStartGuided={() => {
          setState((p) => ({ ...p, mode: 'guided', chapter: 'mosfet' }));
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
          completedChapters={completedChapters}
          sliceEnabled={state.sliceEnabled}
          onToggleSlice={() => setState((p) => ({ ...p, sliceEnabled: !p.sliceEnabled }))}
          onShare={handleShare}
          onResetCamera={() => engineRef.current?.resetCamera()}
          quality={quality}
          onChangeQuality={handleChangeQuality}
          fps={fps}
        />

        {/* Quiet inline Cross-Section Slicer Strip (appears ONLY when Slice is toggled ON) */}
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

        {/* Whisper interaction hint (only shown subtly until first inspect) */}
        {!showIntro && !inspectData && !toastMsg && !state.sliceEnabled && !maskEditorOpen && (
          <div className="hint-whisper">Drag to orbit · Scroll to zoom · Click any layer to inspect</div>
        )}

        {/* On-Demand Chapter 3 Mask Layout Editor */}
        {state.chapter === 'fab' && !showIntro && (
          <MaskEditorDrawer
            open={maskEditorOpen}
            grid={state.fab.grid}
            presetId={state.fab.presetId}
            onSelectPreset={(presetId, nextGrid) =>
              handleUpdateFab({ presetId, grid: nextGrid, editedOrSwitched: true })
            }
            onChangeGrid={(nextGrid) =>
              handleUpdateFab({ presetId: 'custom', grid: nextGrid, editedOrSwitched: true })
            }
            onClose={() => setMaskEditorOpen(false)}
          />
        )}

        {/* Bottom Spatial Region: Calm Single-Step Guide + Tactile Control Dock + Optional Curve */}
        <div className="bottom-region">
          <MissionCard
            chapterId={state.chapter}
            mode={state.mode}
            stepIndex={activeStepIndex}
            stepCompleted={Boolean(activeStep && completedStepIds.has(activeStep.id))}
            onNextStep={handleNextStep}
            onNextChapter={handleNextChapter}
            collapsed={guideCollapsed}
            onToggleCollapse={setGuideCollapsed}
            onToggleMode={(nextMode) => {
              setState((p) => ({ ...p, mode: nextMode }));
              setGuideCollapsed(false);
            }}
          />

          <ControlDock
            chapter={state.chapter}
            state={state}
            mosfetPhysics={mosfetPhysics}
            cmosSolved={cmosSolved}
            dieMetrics={dieMetrics}
            probeOpen={probeOpen}
            onToggleProbe={() => setProbeOpen((v) => !v)}
            maskEditorOpen={maskEditorOpen}
            onToggleMaskEditor={() => setMaskEditorOpen((v) => !v)}
            fabPlaying={fabPlaying}
            onToggleFabPlay={() => {
              setState((prev) =>
                prev.fab.step >= 5 ? { ...prev, fab: { ...prev.fab, step: 0 } } : prev
              );
              setFabPlaying((v) => !v);
            }}
            onUpdateMosfet={handleUpdateMosfet}
            onUpdateCmos={handleUpdateCmos}
            onUpdateFab={handleUpdateFab}
            onUpdateDie={handleUpdateDie}
          />

          <MiniProbe
            open={probeOpen}
            chapter={state.chapter}
            mosfetPhysics={mosfetPhysics}
            cmosSolved={cmosSolved}
            onClose={() => setProbeOpen(false)}
          />
        </div>
      </div>

      {/* Click-Any-Layer Spatial Inspector Popover */}
      <InspectorPopover inspectData={inspectData} onClose={() => setInspectData(null)} />

      {/* Quiet Share / Quality Toast */}
      {toastMsg && (
        <div id="toast-banner" className="toast-banner glass-surface" role="status">
          {toastMsg}
        </div>
      )}
    </main>
  );
}
