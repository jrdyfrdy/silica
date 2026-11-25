import { useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  Minimize2,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { CHAPTERS } from '../data/chapters';

export function MissionCard({
  chapterId,
  mode,
  stepIndex,
  stepCompleted,
  onNextStep,
  onNextChapter,
  collapsed,
  onToggleCollapse,
  onToggleMode,
}) {
  const [expandedWhyKey, setExpandedWhyKey] = useState(null);

  const chapterIdx = CHAPTERS.findIndex((c) => c.id === chapterId);
  const chapter = CHAPTERS[chapterIdx] || CHAPTERS[0];
  const step = chapter.steps[Math.min(stepIndex, chapter.steps.length - 1)];
  const isLastStep = stepIndex >= chapter.steps.length - 1;
  const hasNextChapter = chapterIdx < CHAPTERS.length - 1;

  const currentWhyKey = `${chapterId}:${stepIndex}`;
  const showWhy = expandedWhyKey === currentWhyKey;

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
          <span>{mode === 'sandbox' ? 'Sandbox · Guided Off' : `Guide · ${chapter.index}`}</span>
        </button>
      </div>
    );
  }

  return (
    <aside className="mission-anchor" aria-label="Current guided step">
      <div id="mission-card" className="mission-card glass-surface">
        <div className="mission-header">
          <div className={`mission-step-meta ${stepCompleted ? 'is-complete' : ''}`}>
            {stepCompleted ? (
              <>
                <CheckCircle2 size={13} strokeWidth={2.2} />
                <span>STEP COMPLETE</span>
              </>
            ) : (
              <>
                <Sparkles size={12} strokeWidth={2} />
                <span>
                  STEP {stepIndex + 1} / {chapter.steps.length}
                </span>
              </>
            )}
          </div>
          <button
            id="btn-collapse-guide"
            type="button"
            className="mission-icon-btn"
            onClick={() => onToggleCollapse(true)}
            title="Minimize guide"
            aria-label="Minimize guide"
          >
            <Minimize2 size={13} />
          </button>
        </div>

        <h2 className="mission-title">{step.title}</h2>
        <p className="mission-prompt">{step.prompt}</p>

        {showWhy && <p className="mission-why">{step.why}</p>}

        <div className="mission-footer">
          <div className="mission-progress-dots" aria-hidden="true">
            {chapter.steps.map((st, idx) => (
              <span
                key={st.id}
                className={`progress-dot ${
                  idx < stepIndex || (idx === stepIndex && stepCompleted)
                    ? 'is-done'
                    : idx === stepIndex
                      ? 'is-current'
                      : ''
                }`}
              />
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              id="btn-toggle-why"
              type="button"
              className="text-link-btn"
              onClick={() => setExpandedWhyKey(showWhy ? null : currentWhyKey)}
            >
              <HelpCircle size={13} />
              <span>{showWhy ? 'Hide' : 'Why?'}</span>
            </button>

            {stepCompleted && !isLastStep && (
              <button
                id="btn-next-step"
                type="button"
                className="text-link-btn accent"
                onClick={onNextStep}
              >
                <span>Next</span>
                <ChevronRight size={13} />
              </button>
            )}

            {stepCompleted && isLastStep && hasNextChapter && (
              <button
                id="btn-next-chapter"
                type="button"
                className="text-link-btn accent"
                onClick={onNextChapter}
              >
                <span>Ch {CHAPTERS[chapterIdx + 1].index}</span>
                <ChevronRight size={13} />
              </button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
