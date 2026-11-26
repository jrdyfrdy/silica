import {
  CheckCircle2,
  ChevronRight,
  BookOpen,
  Minimize2,
  Sparkles,
  Check,
  Circle,
  HelpCircle,
  Volume2,
} from 'lucide-react';
import { LABS } from '../data/curriculum';

export function MissionCard({
  activeLab,
  specs,
  labPassed,
  mode,
  collapsed,
  onToggleCollapse,
  onToggleMode,
  onSpeakLab,
  onOpenBeginnerGuide,
  onOpenDeepDive,
  onNextLab,
}) {
  const labIndex = LABS.findIndex((l) => l.id === activeLab.id);
  const hasNext = labIndex >= 0 && labIndex < LABS.length - 1;
  const nextLab = hasNext ? LABS[labIndex + 1] : null;

  if (mode === 'sandbox' || collapsed) {
    return (
      <div className="mission-anchor">
        <button
          id="btn-expand-guide"
          type="button"
          className="mission-collapsed-pill glass-surface"
          onClick={() => {
            if (mode === 'sandbox') {
              onToggleMode('guided');
            } else {
              onToggleCollapse(false);
            }
          }}
        >
          <BookOpen size={14} strokeWidth={1.9} />
          <span>
            {mode === 'sandbox'
              ? 'Sandbox · Resume Lab'
              : `Day ${String(activeLab.day).padStart(2, '0')} · ${activeLab.title}`}
          </span>
        </button>
      </div>
    );
  }

  return (
    <aside className="mission-anchor" aria-label="Current engineering lab">
      <div id="mission-card" className="mission-card glass-surface">
        <div className="mission-header">
          <div className={`mission-step-meta ${labPassed ? 'is-complete' : ''}`}>
            {labPassed ? (
              <>
                <CheckCircle2 size={13} strokeWidth={2.2} />
                <span>SIGN-OFF PASSED</span>
              </>
            ) : (
              <>
                <Sparkles size={12} strokeWidth={2} />
                <span>
                  DAY {String(activeLab.day).padStart(2, '0')} · LAB {labIndex + 1}/{LABS.length}
                </span>
              </>
            )}
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
            {onSpeakLab && (
              <button
                id="btn-narrate-lab"
                type="button"
                className="mission-icon-btn"
                onClick={onSpeakLab}
                title="Listen to this lab goal explained aloud"
                aria-label="Listen to lab narration"
              >
                <Volume2 size={13} />
              </button>
            )}
            <button
              id="btn-collapse-guide"
              type="button"
              className="mission-icon-btn"
              onClick={() => onToggleCollapse(true)}
              title="Minimize lab card"
              aria-label="Minimize lab card"
            >
              <Minimize2 size={13} />
            </button>
          </div>
        </div>

        <h2 className="mission-title">{activeLab.title}</h2>
        <p className="mission-prompt">{activeLab.prompt}</p>

        {/* Crisp Live Sign-Off Spec Chips */}
        <div className="spec-list">
          {specs.map((sp, i) => (
            <div key={i} className={`spec-chip mono ${sp.ok ? 'is-pass' : ''}`}>
              {sp.ok ? <Check size={11} strokeWidth={2.6} /> : <Circle size={9} strokeWidth={2} />}
              <span>{sp.label}</span>
            </div>
          ))}
        </div>

        <div className="mission-footer">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
            <button
              id="btn-open-beginner-guide"
              type="button"
              className="text-link-btn"
              onClick={onOpenBeginnerGuide}
              title="Plain-English explanation of this screen, its controls, and key terms"
            >
              <HelpCircle size={13} />
              <span>Explain</span>
            </button>

            <button
              id="btn-open-deep-dive"
              type="button"
              className="text-link-btn"
              onClick={onOpenDeepDive}
              title="Read the physics intuition, equations, and industry story"
            >
              <BookOpen size={13} />
              <span>Deep Dive</span>
            </button>
          </div>

          {hasNext && (
            <button
              id="btn-next-lab"
              type="button"
              className={`text-link-btn ${labPassed ? 'accent' : ''}`}
              onClick={onNextLab}
              title={`Advance to ${nextLab.title}`}
            >
              <span>{labPassed ? `Next · Day ${String(nextLab.day).padStart(2, '0')}` : 'Skip'}</span>
              <ChevronRight size={13} />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
