import { useState, useEffect, useCallback } from 'react';
import {
  X,
  CheckCircle2,
  Crosshair,
  HelpCircle,
  Volume2,
  ArrowRight,
  Award,
  Sparkles,
} from 'lucide-react';
import { Diagram2D } from './Diagram2D';
import { XP_VALUES } from '../data/careerTracks';
import { getOrderedOptions } from '../data/quizCatalog';

function renderInlineCode(text) {
  if (!text || !text.includes('`')) return text;
  // Glue immediately following punctuation (! . , ? ) ;) onto the code chip so it never orphans on a new line
  const parts = String(text).split(/(`[^`]+`[.,!?;:)]*)/g);
  return parts.map((part, idx) => {
    const m = part.match(/^`([^`]+)`([.,!?;:)]*)$/);
    if (m) {
      return (
        <span key={idx} className="quiz-code-nowrap">
          <code className="quiz-inline-code mono">{m[1]}</code>
          {m[2]}
        </span>
      );
    }
    return part;
  });
}

/**
 * SILICA v5 — Interactive 2D Visual Checkpoint & Engineering Review Popup.
 *
 * Supports:
 *  - Single-ticket 2D Checkpoints (from MissionCard Beat 3 / Pro Studio)
 *  - Multi-question Role Sprint Drills (from CareerHubModal)
 *  - Two formats: Direct click-on-2D-diagram ('hotspot') & Visual Multiple-Choice ('choice')
 *  - Retry-friendly calm mentor coaching with zero punishment
 */
export function QuizPopupModal(props) {
  if (!props.open || !props.quizzes?.length) return null;
  const sessionKey = `${props.title}|${props.quizzes.map((q) => q.labId).join(',')}`;
  return <QuizPopupSession key={sessionKey} {...props} />;
}

function QuizPopupSession({
  quizzes = [],
  title = '2D Engineering Check',
  mentor = null,
  alreadyPassedIds = new Set(),
  onQuizPassed,
  onSpeak,
  onPlaySfx,
  onClose,
}) {
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const [hadWrong, setHadWrong] = useState(false);
  const [solved, setSolved] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);
  const [hintText, setHintText] = useState('');
  const [sessionXp, setSessionXp] = useState(0);
  const [finished, setFinished] = useState(false);

  const quiz = quizzes[stepIdx] || null;
  const orderedOptions = quiz?.mode === 'choice' ? getOrderedOptions(quiz) : [];
  const total = quizzes.length;
  const isMulti = total > 1;

  const resetQuestionState = useCallback(() => {
    setSelectedId(null);
    setHadWrong(false);
    setSolved(false);
    setEarnedXp(0);
    setHintText('');
  }, []);

  const handleCorrect = useCallback(
    (pickedId) => {
      if (!quiz || solved) return;
      const isFirstTry = !hadWrong;
      const wasAlreadyPassed = alreadyPassedIds.has(quiz.labId);
      const earned = wasAlreadyPassed
        ? 0
        : XP_VALUES.quizPass + (isFirstTry ? XP_VALUES.quizFirstTryBonus : 0);

      setSelectedId(pickedId);
      setSolved(true);
      setEarnedXp(earned);
      setHintText('');
      if (earned > 0) {
        setSessionXp((x) => x + earned);
      }
      onPlaySfx?.('chime');
      onQuizPassed?.(quiz.labId, { firstTry: isFirstTry, alreadyPassed: wasAlreadyPassed });
    },
    [quiz, solved, hadWrong, alreadyPassedIds, onPlaySfx, onQuizPassed]
  );

  const handlePickChoice = useCallback(
    (optId) => {
      if (!quiz || solved) return;
      setSelectedId(optId);
      if (optId === quiz.correctId) {
        handleCorrect(optId);
      } else {
        setHadWrong(true);
        setHintText(quiz.hint || 'Take another look at the 2D diagram above and try again.');
        onPlaySfx?.('click');
      }
    },
    [quiz, solved, handleCorrect, onPlaySfx]
  );

  const handlePickHotspot = useCallback(
    (spotId) => {
      if (!quiz || solved) return;
      setSelectedId(spotId);
      if (spotId === quiz.targetHotspot) {
        handleCorrect(spotId);
      } else {
        setHadWrong(true);
        const specific = quiz.wrongHints?.[spotId];
        setHintText(specific || quiz.defaultHint || 'Not that region — inspect the highlighted cues and click again.');
        onPlaySfx?.('click');
      }
    },
    [quiz, solved, handleCorrect, onPlaySfx]
  );

  const handleAdvance = useCallback(() => {
    if (finished) {
      onClose?.();
    } else if (stepIdx < total - 1) {
      setStepIdx((i) => i + 1);
      resetQuestionState();
      onPlaySfx?.('click');
    } else if (isMulti) {
      setFinished(true);
    } else {
      onClose?.();
    }
  }, [finished, stepIdx, total, isMulti, resetQuestionState, onPlaySfx, onClose]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      } else if ((solved || finished) && e.key === 'Enter') {
        e.preventDefault();
        handleAdvance();
      } else if (!solved && !finished && quiz?.mode === 'choice' && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const opts = getOrderedOptions(quiz);
        if (opts[idx]) {
          e.preventDefault();
          handlePickChoice(opts[idx].id);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [solved, finished, quiz, handleAdvance, handlePickChoice, onClose]);

  if (!quiz) return null;

  const isHotspot = quiz.mode === 'hotspot';

  return (
    <div
      id="quiz-popup-backdrop"
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div id="quiz-popup-modal" className="quiz-modal glass-surface">
        {/* Header */}
        <div className="quiz-modal-head">
          <div className="quiz-head-left">
            <span className="quiz-badge mono">
              {isHotspot ? <Crosshair size={11} color="#4fd1e5" /> : <HelpCircle size={11} color="#e08a4b" />}
              <span>{quiz.badge}</span>
            </span>
            {isMulti && !finished && (
              <span className="quiz-step-pill mono">
                {stepIdx + 1} / {total}
              </span>
            )}
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            {onSpeak && !finished && (
              <button
                id="btn-quiz-speak"
                type="button"
                className="mission-icon-btn"
                onClick={() =>
                  onSpeak(
                    solved ? quiz.explanation : quiz.question,
                    solved ? 'Mentor Insight' : quiz.badge
                  )
                }
                title="Listen aloud"
                aria-label="Read quiz question aloud"
              >
                <Volume2 size={14} />
              </button>
            )}
            <button
              id="btn-close-quiz"
              type="button"
              className="mission-icon-btn"
              onClick={onClose}
              aria-label="Close 2D check"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Multi-Question Sprint Summary View */}
        {finished ? (
          <div className="quiz-summary-view">
            <div className="quiz-summary-icon">
              <Award size={26} color="#3ec99a" strokeWidth={1.8} />
            </div>
            <h2 className="quiz-summary-title">2D Role Sprint Complete</h2>
            <p className="quiz-summary-sub">
              You completed all {total} interactive 2D engineering reviews
              {mentor ? ` with ${mentor.name}` : ''}.
            </p>
            {sessionXp > 0 && (
              <div className="quiz-xp-earned mono">
                <Sparkles size={13} color="#3ec99a" />
                <span>+{sessionXp} XP earned</span>
              </div>
            )}
            <button
              id="btn-quiz-finish"
              type="button"
              className="btn-primary"
              onClick={onClose}
            >
              <span>Return to 3D Cleanroom</span>
              <ArrowRight size={14} />
            </button>
          </div>
        ) : (
          <>
            {/* Interactive 2D SVG Engineering Diagram */}
            <Diagram2D
              type={quiz.diagramType}
              variant={quiz.diagramVariant}
              interactive={isHotspot}
              selectedId={selectedId}
              targetId={quiz.targetHotspot || null}
              solved={solved}
              onPickHotspot={handlePickHotspot}
            />

            {/* Question Prompt */}
            <h2 className="quiz-question">{renderInlineCode(quiz.question)}</h2>

            {/* Format A: Direct Click-on-2D-Diagram Prompt */}
            {isHotspot && !solved && (
              <div className="quiz-hotspot-cue mono">
                <Crosshair size={12} color="#4fd1e5" />
                <span>Click the matching layer or fault directly on the 2D diagram above</span>
              </div>
            )}

            {/* Format B: Visual Multiple Choice Options */}
            {!isHotspot && (
              <div className="quiz-options" role="radiogroup" aria-label="Answer choices">
                {orderedOptions.map((opt, idx) => {
                  const isPicked = selectedId === opt.id;
                  const isCorrectOpt = solved && opt.id === quiz.correctId;
                  const isWrongOpt = !solved && isPicked && opt.id !== quiz.correctId;
                  return (
                    <button
                      key={opt.id}
                      id={`btn-quiz-opt-${opt.id}`}
                      type="button"
                      disabled={solved}
                      className={`quiz-option-btn ${isCorrectOpt ? 'is-correct' : ''} ${
                        isWrongOpt ? 'is-wrong' : ''
                      }`}
                      onClick={() => handlePickChoice(opt.id)}
                    >
                      <span className="quiz-opt-key mono">{idx + 1}</span>
                      <span className="quiz-opt-text">{renderInlineCode(opt.text)}</span>
                      {isCorrectOpt && <CheckCircle2 size={15} color="#3ec99a" />}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Calm Retry Coaching Hint (Zero Punishment) */}
            {hintText && !solved && (
              <div id="quiz-coaching-hint" className="quiz-hint-box" role="status">
                <span className="quiz-hint-kicker mono">MENTOR HINT · TRY AGAIN</span>
                <p>{renderInlineCode(hintText)}</p>
              </div>
            )}

            {/* Solved State: Plain-English Mentor Insight + XP */}
            {solved && (
              <div id="quiz-solved-box" className="quiz-solved-box" role="status">
                <div className="quiz-solved-head">
                  <span className="quiz-solved-tag mono">
                    <CheckCircle2 size={13} color="#3ec99a" />
                    <span>{hadWrong ? 'CHECK PASSED' : 'FIRST-TRY MASTERY'}</span>
                  </span>
                  {earnedXp > 0 && (
                    <span className="quiz-xp-pill mono">+{earnedXp} XP</span>
                  )}
                </div>
                <p className="quiz-explanation">{renderInlineCode(quiz.explanation)}</p>
              </div>
            )}

            {/* Footer */}
            <div className="quiz-modal-foot">
              <span className="quiz-foot-meta mono">
                {mentor ? `${mentor.name} · ${mentor.role}` : title}
              </span>
              {solved ? (
                <button
                  id="btn-quiz-continue"
                  type="button"
                  className="discovery-step-btn is-ready"
                  onClick={handleAdvance}
                >
                  <span>{stepIdx < total - 1 ? 'Next 2D Check' : 'Done'}</span>
                  <ArrowRight size={13} />
                </button>
              ) : (
                <button
                  type="button"
                  className="discovery-ghost-btn"
                  onClick={onClose}
                >
                  Skip for now
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
