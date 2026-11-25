import { ArrowRight, Compass, GraduationCap } from 'lucide-react';

export function IntroOverlay({ visible, completedCount, totalCount, onStartGuided, onStartSandbox }) {
  const hasProgress = completedCount > 0;

  return (
    <div
      id="intro-overlay"
      className={`intro-overlay ${visible ? '' : 'is-leaving'}`}
      aria-hidden={!visible}
    >
      <div className="intro-content">
        <p className="intro-kicker">SkyWater 130nm · 14-Day Interactive VLSI Studio</p>
        <h1 className="intro-title">SILICA</h1>
        <p className="intro-subtitle">
          Master real silicon engineering from doped MOSFETs and CMOS sizing through sky130A
          mask DRC/LVS, Verilog RTL synthesis, OpenSTA timing closure, and GDSII tapeout.
        </p>
        <div className="intro-actions">
          <button
            id="btn-start-guided"
            type="button"
            className="btn-primary"
            onClick={onStartGuided}
          >
            {hasProgress ? (
              <>
                <GraduationCap size={16} strokeWidth={2.1} />
                Continue Bootcamp ({completedCount}/{totalCount})
              </>
            ) : (
              <>
                Start Day 01 Bootcamp
                <ArrowRight size={16} strokeWidth={2.2} />
              </>
            )}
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
