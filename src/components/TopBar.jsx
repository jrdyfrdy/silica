import { useState, useRef, useEffect } from 'react';
import {
  Scissors,
  Share2,
  SlidersHorizontal,
  RotateCcw,
  Check,
  BookOpen,
  Code2,
  HelpCircle,
} from 'lucide-react';
import { WORKBENCHES } from '../data/chapters';
import { NarratorMenuButton } from './NarratorControl';

const QUALITY_OPTIONS = [
  { id: 'balanced', name: 'Balanced', desc: 'Crisp PBR · Fast on laptops' },
  { id: 'high', name: 'High', desc: 'HDR Bloom · 1.65x DPR' },
  { id: 'ultra', name: 'Ultra', desc: '4x MSAA · Optical Finish · Max Particles' },
];

export function TopBar({
  chapter,
  onSelectChapter,
  completedWorkbenches,
  activeDay,
  completedLabCount,
  totalLabCount,
  curriculumOpen,
  onToggleCurriculum,
  edaOpen,
  onToggleEda,
  helpOpen,
  onOpenHelp,
  sliceEnabled,
  onToggleSlice,
  audioState,
  voices,
  onToggleVoice,
  onToggleSfx,
  onChangeSpeechRate,
  onSelectVoice,
  onReplayNarration,
  onStopNarration,
  onStartStory,
  onShare,
  onResetCamera,
  quality,
  onChangeQuality,
  fps,
}) {
  const [qualityOpen, setQualityOpen] = useState(false);
  const popRef = useRef(null);

  useEffect(() => {
    if (!qualityOpen) return;
    const handleOutside = (e) => {
      if (popRef.current && !popRef.current.contains(e.target)) {
        setQualityOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [qualityOpen]);

  return (
    <header className="top-bar" aria-label="SILICA navigation">
      <div className="brand-cluster">
        <button
          id="btn-brand-reset"
          type="button"
          className="brand-mark glass-surface"
          onClick={onResetCamera}
          title="Re-center the 3D camera view (R)"
        >
          <span className="brand-glyph" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="3" width="18" height="18" rx="4" stroke="#e08a4b" strokeWidth="1.8" />
              <rect
                x="7.5"
                y="7.5"
                width="9"
                height="9"
                rx="1.8"
                stroke="#4fd1e5"
                strokeWidth="1.8"
              />
              <circle cx="12" cy="12" r="1.8" fill="#eef3f8" />
            </svg>
          </span>
          <span className="brand-name">SILICA</span>
        </button>

        <button
          id="btn-toggle-curriculum"
          type="button"
          className={`util-btn glass-surface ${curriculumOpen ? 'is-active' : ''}`}
          onClick={onToggleCurriculum}
          title="Browse all 21 days (42 step-by-step lessons) and track your progress (C)"
        >
          <BookOpen size={14} strokeWidth={1.9} />
          <span className="mono" style={{ fontSize: 11.5 }}>
            Day {String(activeDay).padStart(2, '0')}
          </span>
          <span className="util-sub-pill mono">
            {completedLabCount}/{totalLabCount}
          </span>
        </button>
      </div>

      <nav className="chapter-nav glass-surface" aria-label="VLSI workbenches">
        {WORKBENCHES.map((wb) => {
          const isActive = wb.id === chapter;
          const isDone = completedWorkbenches.has(wb.id);
          return (
            <button
              key={wb.id}
              id={`nav-chapter-${wb.id}`}
              type="button"
              className={`chapter-tab ${isActive ? 'is-active' : ''}`}
              onClick={() => onSelectChapter(wb.id)}
              title={`${wb.fullTitle} — ${wb.subtitle}`}
            >
              <span className="chapter-num">{wb.index}</span>
              <span className="chapter-label">{wb.title}</span>
              {isDone && <span className="chapter-done-dot" aria-label="Module complete" />}
            </button>
          );
        })}
      </nav>

      <div className="utility-cluster" ref={popRef}>
        <button
          id="btn-toggle-eda"
          type="button"
          className={`util-btn glass-surface ${edaOpen ? 'is-active' : ''}`}
          onClick={onToggleEda}
          title="Industry Blueprints (EDA): View & export real chip factory files (.spice, .v, .mag, .sdc) (E)"
        >
          <Code2 size={14} strokeWidth={1.9} />
          <span className="util-label">EDA</span>
        </button>

        <button
          id="btn-toggle-slice"
          type="button"
          className={`util-btn glass-surface ${sliceEnabled ? 'is-active' : ''}`}
          onClick={onToggleSlice}
          title="3D X-Ray Cross-Section: Cut open the chip like an MRI scan to see inside hidden layers (S)"
        >
          <Scissors size={14} strokeWidth={1.9} />
          <span className="util-label">Slice</span>
        </button>

        <NarratorMenuButton
          audioState={audioState}
          voices={voices}
          onToggleVoice={onToggleVoice}
          onToggleSfx={onToggleSfx}
          onChangeRate={onChangeSpeechRate}
          onSelectVoice={onSelectVoice}
          onReplay={onReplayNarration}
          onStop={onStopNarration}
          onStartStory={onStartStory}
        />

        <button
          id="btn-help-tour"
          type="button"
          className={`util-btn util-icon-only glass-surface ${helpOpen ? 'is-active' : ''}`}
          onClick={onOpenHelp}
          title="Beginner Guide, Plain-English Glossary & Interactive UI Tour (?)"
          aria-label="Open Beginner Guide and Glossary"
        >
          <HelpCircle size={15} strokeWidth={1.9} />
        </button>

        <button
          id="btn-share-snapshot"
          type="button"
          className="util-btn util-icon-only glass-surface"
          onClick={onShare}
          title="Copy a shareable link of your exact circuit, settings, and 3D view"
          aria-label="Share snapshot"
        >
          <Share2 size={14} strokeWidth={1.9} />
        </button>

        <button
          id="btn-reset-view"
          type="button"
          className="util-btn util-icon-only glass-surface"
          onClick={onResetCamera}
          title="Re-center 3D camera angle (R)"
          aria-label="Reset camera view"
        >
          <RotateCcw size={14} strokeWidth={1.9} />
        </button>

        <button
          id="btn-graphics-menu"
          type="button"
          className={`util-btn glass-surface ${qualityOpen ? 'is-active' : ''}`}
          onClick={() => setQualityOpen((v) => !v)}
          title="Tune 3D graphics detail (Balanced / High / Ultra) for your computer"
        >
          <SlidersHorizontal size={14} strokeWidth={1.9} />
          <span className="util-label" style={{ textTransform: 'capitalize' }}>
            {quality}
          </span>
        </button>

        {qualityOpen && (
          <div id="quality-popover" className="quality-popover glass-surface" role="menu">
            <div className="quality-head">
              <span className="quality-title">Graphics Engine</span>
              <span className="fps-chip">{fps} FPS</span>
            </div>
            {QUALITY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                id={`btn-quality-${opt.id}`}
                type="button"
                className={`quality-option ${quality === opt.id ? 'is-active' : ''}`}
                onClick={() => {
                  onChangeQuality(opt.id);
                  setQualityOpen(false);
                }}
              >
                <div>
                  <div className="quality-opt-name">{opt.name}</div>
                  <div className="quality-opt-desc">{opt.desc}</div>
                </div>
                {quality === opt.id && <Check size={14} color="#4fd1e5" strokeWidth={2.4} />}
              </button>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}
