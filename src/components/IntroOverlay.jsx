import { ArrowRight, Compass, Film, Sparkles, Briefcase } from 'lucide-react';
import { CAREER_TRACKS, getCareerTrack } from '../data/careerTracks';

export function IntroOverlay({
  visible,
  completedCount,
  selectedTrackId = 'full-stack',
  onSelectTrack,
  onStartGuided,
  onStartStory,
  onStartTour,
  onStartSandbox,
}) {
  const hasProgress = completedCount > 0;
  const activeTrack = getCareerTrack(selectedTrackId);

  return (
    <div
      id="intro-overlay"
      className={`intro-overlay ${visible ? '' : 'is-leaving'}`}
      aria-hidden={!visible}
    >
      <div className="intro-content">
        <p className="intro-kicker">Interactive 3D Microchip Studio · Project AURORA-130</p>
        <h1 className="intro-title">SILICA</h1>
        <p className="intro-subtitle">
          Step into a real silicon engineering role and learn how microchips work from the ground
          up — one calm 3D experiment and interactive 2D checkpoint at a time.
        </p>

        {/* Clean, Low-Noise Career Role Selector */}
        <div className="intro-track-picker" role="radiogroup" aria-label="Choose your engineering career track">
          <div className="intro-track-kicker mono">
            <Briefcase size={11} color="#4fd1e5" />
            <span>CHOOSE YOUR ENGINEERING ROLE</span>
          </div>
          <div className="intro-track-pills">
            {CAREER_TRACKS.map((tr) => {
              const isSelected = tr.id === activeTrack.id;
              return (
                <button
                  key={tr.id}
                  id={`btn-intro-track-${tr.id}`}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`intro-track-pill ${isSelected ? 'is-active' : ''}`}
                  onClick={() => onSelectTrack?.(tr.id)}
                >
                  <span className="intro-track-code mono">{tr.ticketPrefix}</span>
                  <span>{tr.shortTitle}</span>
                </button>
              );
            })}
          </div>
          <p id="intro-track-summary" className="intro-track-summary">
            <strong>{activeTrack.title}</strong> ({activeTrack.labIds.length} tickets · Mentor:{' '}
            {activeTrack.mentor.name}) — {activeTrack.tagline}
          </p>
        </div>

        <div className="intro-actions">
          <button
            id="btn-start-guided"
            type="button"
            className="btn-primary"
            onClick={onStartGuided}
          >
            <span>
              {hasProgress ? `Continue as ${activeTrack.shortTitle}` : `Start ${activeTrack.shortTitle}`}
            </span>
            <ArrowRight size={15} strokeWidth={2.2} />
          </button>

          <button
            id="btn-start-story"
            type="button"
            className="btn-secondary"
            onClick={onStartStory}
          >
            <Film size={15} strokeWidth={1.9} />
            <span>Watch 3D Chip Story</span>
          </button>
        </div>

        <div className="intro-quiet-links">
          <button
            id="btn-start-tour"
            type="button"
            className="intro-quiet-link"
            onClick={onStartTour}
          >
            <Sparkles size={13} strokeWidth={1.9} />
            <span>Quick Spotlight Tour</span>
          </button>
          <span className="intro-quiet-sep" aria-hidden="true">
            ·
          </span>
          <button
            id="btn-start-sandbox"
            type="button"
            className="intro-quiet-link"
            onClick={onStartSandbox}
          >
            <Compass size={13} strokeWidth={1.9} />
            <span>Free Play (Pro Studio)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
