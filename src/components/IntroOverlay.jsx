import { ArrowRight, Compass, Film, GraduationCap, Sparkles } from 'lucide-react';

export function IntroOverlay({
  visible,
  completedCount,
  totalCount,
  onStartTour,
  onStartStory,
  onStartGuided,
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
        <p className="intro-kicker">Interactive 3D Microchip Academy · Zero Experience Needed</p>
        <h1 className="intro-title">SILICA</h1>
        <p className="intro-subtitle">
          Learn how modern microchips work from scratch — narrated step by step in plain English.
          Start with a single silicon switch and build all the way to real SkyWater 130nm chip design.
        </p>
        <div className="intro-actions">
          {!hasProgress ? (
            <>
              <button
                id="btn-start-tour"
                type="button"
                className="btn-primary"
                onClick={onStartTour}
              >
                <Sparkles size={15} strokeWidth={2.2} />
                <span>Start Guided Tour</span>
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
              <button
                id="btn-start-guided"
                type="button"
                className="btn-secondary"
                onClick={onStartGuided}
              >
                <GraduationCap size={15} strokeWidth={1.9} />
                <span>Day 01</span>
              </button>
            </>
          ) : (
            <>
              <button
                id="btn-start-guided"
                type="button"
                className="btn-primary"
                onClick={onStartGuided}
              >
                <GraduationCap size={16} strokeWidth={2.1} />
                <span>
                  Continue Academy ({completedCount}/{totalCount})
                </span>
              </button>
              <button
                id="btn-start-story"
                type="button"
                className="btn-secondary"
                onClick={onStartStory}
              >
                <Film size={15} strokeWidth={1.9} />
                <span>3D Chip Story</span>
              </button>
              <button
                id="btn-start-tour"
                type="button"
                className="btn-secondary"
                onClick={onStartTour}
              >
                <Sparkles size={14} strokeWidth={1.9} />
                <span>Replay Tour</span>
              </button>
            </>
          )}
          <button
            id="btn-start-sandbox"
            type="button"
            className="btn-secondary"
            onClick={onStartSandbox}
            style={{ height: 44, padding: '0 16px' }}
          >
            <Compass size={15} strokeWidth={1.9} />
            <span>Sandbox</span>
          </button>
        </div>
        <p className="intro-reassure">
          Audio narration included — pick <strong>Start Guided Tour</strong> to learn every screen control, or{' '}
          <strong>Watch 3D Chip Story</strong> for a narrated fly-through from sand to processor.
        </p>
      </div>
    </div>
  );
}
