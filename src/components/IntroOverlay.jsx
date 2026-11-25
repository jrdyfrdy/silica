import { ArrowRight, Compass } from 'lucide-react';

export function IntroOverlay({ visible, onStartGuided, onStartSandbox }) {
  return (
    <div
      id="intro-overlay"
      className={`intro-overlay ${visible ? '' : 'is-leaving'}`}
      aria-hidden={!visible}
    >
      <div className="intro-content">
        <p className="intro-kicker">Interactive VLSI Studio</p>
        <h1 className="intro-title">SILICA</h1>
        <p className="intro-subtitle">
          From a single microscopic electron valve to a billion-transistor silicon die.
          Touch every layer, slice through solid silicon, and watch light carve logic in real time.
        </p>
        <div className="intro-actions">
          <button
            id="btn-start-guided"
            type="button"
            className="btn-primary"
            onClick={onStartGuided}
          >
            Start Chapter 01
            <ArrowRight size={16} strokeWidth={2.2} />
          </button>
          <button
            id="btn-start-sandbox"
            type="button"
            className="btn-secondary"
            onClick={onStartSandbox}
          >
            <Compass size={15} strokeWidth={1.9} />
            Open Sandbox
          </button>
        </div>
      </div>
    </div>
  );
}
