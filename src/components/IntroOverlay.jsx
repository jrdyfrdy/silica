import { ArrowRight, Compass, Film, Sparkles } from 'lucide-react';

export function IntroOverlay({
  visible,
  completedCount,
  onStartGuided,
  onStartStory,
  onStartTour,
  onStartSandbox,
}) {
  const hasProgress = completedCount > 0;

  return (
    <div
      id="intro-overlay"
      className={`intro-overlay ${visible ? '' : 'is-leaving'}`}
      aria-hidden={!visible}
    >
      <div className="intro-content">
        <p className="intro-kicker">Interactive 3D Microchip Studio · Self-Paced</p>
        <h1 className="intro-title">SILICA</h1>
        <p className="intro-subtitle">
          Understand how microchips work from the ground up — one calm step at a time. No background
          needed, no timer, and take as long as you want on every part.
        </p>

        <div className="intro-actions">
          <button
            id="btn-start-guided"
            type="button"
            className="btn-primary"
            onClick={onStartGuided}
          >
            <span>{hasProgress ? 'Continue Learning' : 'Start Learning Slowly'}</span>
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
