import { useState, useRef, useEffect } from 'react';
import {
  Scissors,
  Share2,
  RotateCcw,
  Check,
  BookOpen,
  Code2,
  HelpCircle,
  Sparkles,
  Layers,
  ChevronDown,
  Award,
} from 'lucide-react';
import { WORKBENCHES } from '../data/chapters';
import { FRIENDLY_WORKBENCHES } from '../data/discoveryGuides';
import { NarratorMenuButton } from './NarratorControl';

const QUALITY_OPTIONS = [
  {
    id: 'balanced',
    name: 'Balanced',
    focusDesc: 'Smooth and crisp on any laptop',
    proDesc: 'Crisp PBR · Fast on laptops',
  },
  {
    id: 'high',
    name: 'High',
    focusDesc: 'Richer glow and sharper detail',
    proDesc: 'HDR Bloom · 1.65x DPR',
  },
  {
    id: 'ultra',
    name: 'Ultra',
    focusDesc: 'Maximum 3D lighting and particles',
    proDesc: '4x MSAA · Optical Finish · Max Particles',
  },
];

export function TopBar({
  uiMode = 'focus',
  onToggleUiMode,
  chapter,
  onSelectChapter,
  completedWorkbenches,
  activeDay,
  completedLabCount,
  totalLabCount,
  curriculumOpen,
  onToggleCurriculum,
  careerProfile,
  careerOpen,
  onOpenCareerHub,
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
  const [menuOpen, setMenuOpen] = useState(false);
  const popRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e) => {
      if (popRef.current && !popRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  const isFocus = uiMode === 'focus';
  const friendlyWb = FRIENDLY_WORKBENCHES[chapter] || FRIENDLY_WORKBENCHES.mosfet;
  const fpsColor =
    fps >= 45 ? 'var(--accent-jade)' : fps >= 25 ? 'var(--accent-amber)' : 'var(--text-muted)';

  return (
    <header className={`top-bar ${isFocus ? 'is-focus-mode' : ''}`} aria-label="SILICA navigation">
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
          title={
            isFocus
              ? 'Open all 7 self-paced learning chapters (C)'
              : 'Browse all 21 days (42 step-by-step labs) and track your progress (C)'
          }
        >
          <BookOpen size={14} strokeWidth={1.9} />
          {isFocus ? (
            <span className="focus-chapter-pill">
              <span className="focus-chapter-num mono">{friendlyWb.num}</span>
              <span className="focus-chapter-sep" aria-hidden="true">
                ·
              </span>
              <span>{friendlyWb.friendlyName}</span>
              <ChevronDown size={13} strokeWidth={2} style={{ opacity: 0.72, marginLeft: 2 }} />
            </span>
          ) : (
            <>
              <span className="mono" style={{ fontSize: 11.5 }}>
                Day {String(activeDay).padStart(2, '0')}
              </span>
              <span className="util-sub-pill mono">
                {completedLabCount}/{totalLabCount}
              </span>
            </>
          )}
        </button>
      </div>

      {/* Center 7-Workbench Strip appears ONLY in Pro Studio mode — keeping Focus Mode serene */}
      {!isFocus && (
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
                title={`${wb.fullTitle}`}
              >
                <span className="chapter-num">{wb.index}</span>
                <span className="chapter-label">{wb.title}</span>
                {isDone && <span className="chapter-done-dot" aria-label="Module complete" />}
              </button>
            );
          })}
        </nav>
      )}

      <div className="utility-cluster" ref={popRef}>
        {!isFocus && (
          <>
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
          </>
        )}

        {onOpenCareerHub && careerProfile && (
          <button
            id="btn-career-hub"
            type="button"
            className={`util-btn util-career-pill glass-surface ${careerOpen ? 'is-active' : ''}`}
            onClick={onOpenCareerHub}
            title={`${careerProfile.track.title} · ${careerProfile.rank.title} (${careerProfile.xp} XP) — Switch roles, run 2D Quiz Drills & view Foundry Stamps`}
          >
            <Award size={14} strokeWidth={1.9} color="#e08a4b" />
            <span className="util-label">{careerProfile.rank.shortTitle}</span>
            <span className="util-xp-badge mono">{careerProfile.xp} XP</span>
          </button>
        )}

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
          className={`util-btn ${isFocus ? '' : 'util-icon-only'} glass-surface ${helpOpen ? 'is-active' : ''}`}
          onClick={onOpenHelp}
          title="Plain-English Guide, A–Z Glossary & Spotlight Tour (?)"
          aria-label="Open Beginner Guide and Glossary"
        >
          <HelpCircle size={15} strokeWidth={1.9} />
          {isFocus && <span className="util-label">Guide</span>}
        </button>

        <button
          id="btn-graphics-menu"
          type="button"
          className={`util-btn glass-surface ${menuOpen ? 'is-active' : ''}`}
          onClick={() => setMenuOpen((v) => !v)}
          title={
            isFocus
              ? 'Studio Tools, Pro Mode switch, X-Ray Slice & Graphics detail'
              : 'Return to Calm Focus, Reset View, Share link & Graphics detail'
          }
        >
          <Layers size={14} strokeWidth={1.9} />
          <span className="util-label">{isFocus ? 'Studio' : 'Pro'}</span>
        </button>

        {menuOpen && (
          <div id="quality-popover" className="quality-popover tools-popover glass-surface" role="menu">
            {/* Workspace Mode Toggle: Calm Focus vs Pro Studio */}
            <div className="tools-section">
              <div className="quality-head" style={{ marginBottom: 6 }}>
                <span className="quality-title">Workspace Mode</span>
                {!isFocus && (
                  <span className="fps-chip" style={{ color: fpsColor }}>
                    {fps} FPS
                  </span>
                )}
              </div>
              <button
                id="btn-toggle-uimode"
                type="button"
                className="tools-mode-card"
                onClick={() => {
                  onToggleUiMode?.();
                  setMenuOpen(false);
                }}
              >
                <span className="tools-mode-icon">
                  {isFocus ? <Layers size={14} color="#4fd1e5" /> : <Sparkles size={14} color="#3ec99a" />}
                </span>
                <span className="tools-mode-copy">
                  <span className="quality-opt-name">
                    {isFocus ? 'Switch to Pro Studio' : 'Switch to Calm Focus'}
                  </span>
                  <span className="quality-opt-desc">
                    {isFocus
                      ? 'Show all 7 chapters, all dock controls & live EDA metrics'
                      : 'Return to peaceful, distraction-free self-paced learning'}
                  </span>
                </span>
              </button>
            </div>

            <div className="tools-section">
              <div className="tools-section-kicker mono">
                {isFocus ? 'Cleanroom Tools' : 'View & Share'}
              </div>
              <div className="tools-quick-grid">
                {isFocus && (
                  <>
                    <button
                      id="btn-toggle-slice"
                      type="button"
                      className={`tools-quick-btn ${sliceEnabled ? 'is-active' : ''}`}
                      onClick={() => {
                        onToggleSlice();
                        setMenuOpen(false);
                      }}
                    >
                      <Scissors size={13} />
                      <span>{sliceEnabled ? 'Close X-Ray' : '3D X-Ray Slice'}</span>
                    </button>
                    <button
                      id="btn-toggle-eda"
                      type="button"
                      className={`tools-quick-btn ${edaOpen ? 'is-active' : ''}`}
                      onClick={() => {
                        onToggleEda();
                        setMenuOpen(false);
                      }}
                    >
                      <Code2 size={13} />
                      <span>Chip Blueprints</span>
                    </button>
                  </>
                )}
                <button
                  id="btn-reset-view"
                  type="button"
                  className="tools-quick-btn"
                  onClick={() => {
                    onResetCamera();
                    setMenuOpen(false);
                  }}
                >
                  <RotateCcw size={13} />
                  <span>Reset View</span>
                </button>
                <button
                  id="btn-share-snapshot"
                  type="button"
                  className="tools-quick-btn"
                  onClick={() => {
                    onShare();
                    setMenuOpen(false);
                  }}
                >
                  <Share2 size={13} />
                  <span>Share Link</span>
                </button>
              </div>
            </div>

            <div className="tools-section">
              <div className="tools-section-kicker mono">Graphics Detail</div>
              {QUALITY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  id={`btn-quality-${opt.id}`}
                  type="button"
                  className={`quality-option ${quality === opt.id ? 'is-active' : ''}`}
                  onClick={() => {
                    onChangeQuality(opt.id);
                    setMenuOpen(false);
                  }}
                >
                  <div>
                    <div className="quality-opt-name">{opt.name}</div>
                    <div className="quality-opt-desc">{isFocus ? opt.focusDesc : opt.proDesc}</div>
                  </div>
                  {quality === opt.id && <Check size={14} color="#4fd1e5" strokeWidth={2.4} />}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
