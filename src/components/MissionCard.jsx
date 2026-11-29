import { useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  BookOpen,
  Minimize2,
  Sparkles,
  Check,
  Circle,
  HelpCircle,
  Volume2,
  Crosshair,
  ChevronDown,
  ChevronUp,
  Briefcase,
  Award,
} from 'lucide-react';
import { LABS } from '../data/curriculum';
import { FRIENDLY_WORKBENCHES, SCENE_HOTSPOTS, getDiscoveryGuide } from '../data/discoveryGuides';
import {
  getCareerTrack,
  getTicketCode,
  getWorkplaceBrief,
  getNextTrackLab,
} from '../data/careerTracks';

const BEATS = [
  { id: 0, num: '1', label: 'Understand' },
  { id: 1, num: '2', label: 'Explore' },
  { id: 2, num: '3', label: 'Takeaway' },
];

export function MissionCard({
  uiMode = 'focus',
  trackId = 'full-stack',
  quizPassed = false,
  onOpenQuiz,
  onOpenCareerHub,
  activeLab,
  specs,
  liveFeedbackText,
  labPassed,
  mode,
  beat = 0,
  onChangeBeat,
  activeHotspotId,
  onSelectHotspot,
  collapsed,
  onToggleCollapse,
  onToggleMode,
  onSpeakLab,
  onOpenBeginnerGuide,
  onOpenDeepDive,
  onNextLab,
}) {
  const [techSpecsLabId, setTechSpecsLabId] = useState(null);
  const showTechSpecs = techSpecsLabId === activeLab.id;

  const track = getCareerTrack(trackId);
  const ticketCode = getTicketCode(trackId, activeLab.id);
  const workplaceBrief = getWorkplaceBrief(activeLab.id);
  const nextLabId = getNextTrackLab(trackId, activeLab.id);
  const nextLab = nextLabId ? LABS.find((l) => l.id === nextLabId) || null : null;
  const hasNext = Boolean(nextLab);

  const isFocus = uiMode === 'focus';
  const guide = getDiscoveryGuide(activeLab);
  const friendlyWb = FRIENDLY_WORKBENCHES[activeLab.workbench] || FRIENDLY_WORKBENCHES.mosfet;
  const hotspots = SCENE_HOTSPOTS[activeLab.workbench] || [];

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
              ? isFocus
                ? 'Free Explore · Resume Guide'
                : 'Sandbox · Resume Guided'
              : isFocus
                ? `${ticketCode} · ${guide.friendlyTitle || activeLab.title}`
                : `${ticketCode} · ${activeLab.title}`}
          </span>
        </button>
      </div>
    );
  }

  /* ==================== CALM FOCUS MODE: UNHURRIED 3-BEAT DISCOVERY CARD ==================== */
  if (isFocus) {
    const speakCurrentBeat = () => {
      if (!onSpeakLab) return;
      if (beat === 0) {
        onSpeakLab(`${guide.friendlyTitle}. ${guide.intuition}`, guide.friendlyTitle);
      } else if (beat === 1) {
        onSpeakLab(
          `${guide.tryPrompt} ${liveFeedbackText || ''}`.trim(),
          `Explore · ${guide.friendlyTitle}`
        );
      } else {
        onSpeakLab(
          `Key takeaway: ${guide.takeaway}`,
          `Takeaway · ${guide.friendlyTitle}`
        );
      }
    };

    return (
      <aside className="mission-anchor" aria-label="Self-paced discovery guide">
        <div id="mission-card" className="mission-card discovery-card glass-surface">
          {/* Calm Header: Ticket Code + Role/Chapter Kicker + Listen & Minimize */}
          <div className="mission-header">
            <button
              type="button"
              className="discovery-ticket-btn mono"
              onClick={onOpenCareerHub}
              title={`${track.title} · Switch role or view all track tickets`}
            >
              <span className="discovery-ticket-code">{ticketCode}</span>
              <span aria-hidden="true">·</span>
              <span>{friendlyWb.shortName}</span>
            </button>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
              {onSpeakLab && (
                <button
                  id="btn-narrate-lab"
                  type="button"
                  className="mission-icon-btn"
                  onClick={speakCurrentBeat}
                  title="Listen to this step read aloud"
                  aria-label="Listen to this step"
                >
                  <Volume2 size={13} />
                </button>
              )}
              <button
                id="btn-collapse-guide"
                type="button"
                className="mission-icon-btn"
                onClick={() => onToggleCollapse(true)}
                title="Tuck guide away to view pure 3D silicon"
                aria-label="Minimize guide"
              >
                <Minimize2 size={13} />
              </button>
            </div>
          </div>

          {/* Unhurried 3-Beat Stepper: Understand -> Explore -> Takeaway */}
          <div className="discovery-beats" role="tablist" aria-label="Lesson pace steps">
            {BEATS.map((b) => {
              const isCurrent = beat === b.id;
              const isDone = (b.id === 1 && labPassed) || beat > b.id;
              return (
                <button
                  key={b.id}
                  id={`btn-beat-${b.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  className={`discovery-beat-tab ${isCurrent ? 'is-active' : ''} ${
                    isDone && !isCurrent ? 'is-done' : ''
                  }`}
                  onClick={() => onChangeBeat?.(b.id)}
                >
                  <span className="discovery-beat-num mono">{b.num}</span>
                  <span>{b.label}</span>
                </button>
              );
            })}
          </div>

          <h2 className="mission-title">{guide.friendlyTitle || activeLab.title}</h2>

          {/* BEAT 1: UNDERSTAND — Calm Role Brief + Plain Intuition + Interactive 3D Part Spotlights */}
          {beat === 0 && (
            <div className="discovery-body">
              <div className="workplace-brief-strip">
                <span className="workplace-brief-lead mono">
                  <Briefcase size={10} color="#e08a4b" />
                  <span>{track.mentor.name} · {workplaceBrief.team}</span>
                </span>
                <p className="workplace-brief-text">{workplaceBrief.brief}</p>
              </div>
              <p className="mission-prompt">{guide.intuition}</p>

              {hotspots.length > 0 && onSelectHotspot && (
                <div className="hotspot-picker">
                  <div className="hotspot-picker-label mono">
                    <Crosshair size={11} color="#4fd1e5" />
                    <span>Highlight a part on the 3D chip</span>
                  </div>
                  <div className="hotspot-chip-row">
                    {hotspots.map((hs) => {
                      const active = activeHotspotId === hs.id;
                      const chipLabel = hs.shortLabel || hs.label.replace(/\s*\([^)]*\)/g, '');
                      return (
                        <button
                          key={hs.id}
                          id={`btn-hotspot-${hs.id}`}
                          type="button"
                          className={`hotspot-chip ${active ? 'is-active' : ''}`}
                          onClick={() => onSelectHotspot(active ? null : hs)}
                          title={hs.label}
                        >
                          {chipLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="discovery-actions">
                <button
                  id="btn-beat-ready"
                  type="button"
                  className="discovery-primary-btn"
                  onClick={() => onChangeBeat?.(1)}
                >
                  <span>I&apos;m ready to try it</span>
                  <ChevronRight size={14} strokeWidth={2.3} />
                </button>
              </div>
            </div>
          )}

          {/* BEAT 2: EXPLORE — One Gentle Hands-On Discovery + Live Cause-and-Effect Feedback */}
          {beat === 1 && (
            <div className="discovery-body">
              <p className="mission-prompt">{guide.tryPrompt}</p>

              <div
                id="discovery-live-feedback"
                className={`discovery-live-box ${labPassed ? 'is-discovered' : ''}`}
                role="status"
                aria-live="polite"
              >
                <div className="discovery-live-head">
                  {labPassed ? (
                    <>
                      <CheckCircle2 size={13} color="#3ec99a" strokeWidth={2.2} />
                      <span className="discovery-live-status is-done">You saw it happen</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={12} color="#4fd1e5" strokeWidth={2} />
                      <span className="discovery-live-status">Live observation</span>
                    </>
                  )}
                </div>
                <p className="discovery-live-text">{liveFeedbackText || activeLab.prompt}</p>
                {labPassed && (
                  <p className="discovery-linger-note">
                    Experiment here as long as you like — move on only when you feel ready.
                  </p>
                )}
              </div>

              {/* Optional numbers & mid-experiment 3D part spotlight */}
              <div className="discovery-beat2-tools">
                <button
                  id="btn-toggle-tech-specs"
                  type="button"
                  className="discovery-subtle-toggle"
                  onClick={() =>
                    setTechSpecsLabId((cur) => (cur === activeLab.id ? null : activeLab.id))
                  }
                >
                  <span>{showTechSpecs ? 'Hide numbers' : 'Engineering numbers'}</span>
                  {showTechSpecs ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>

                {hotspots.length > 0 && onSelectHotspot && (
                  <button
                    id="btn-beat2-spotlight"
                    type="button"
                    className="discovery-subtle-toggle"
                    onClick={() => onSelectHotspot(activeHotspotId ? null : hotspots[0])}
                    title="Highlight parts right on the 3D chip"
                  >
                    <Crosshair size={11} color="#4fd1e5" />
                    <span>{activeHotspotId ? 'Hide part pin' : 'Highlight a part'}</span>
                  </button>
                )}
              </div>

              {showTechSpecs && (
                <div className="spec-list" style={{ marginTop: 2 }}>
                  {specs.map((sp, i) => (
                    <div key={i} className={`spec-chip mono ${sp.ok ? 'is-pass' : ''}`}>
                      {sp.ok ? <Check size={11} strokeWidth={2.6} /> : <Circle size={9} strokeWidth={2} />}
                      <span>{sp.label}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="discovery-footer-row">
                <button
                  type="button"
                  className="text-link-btn"
                  onClick={() => onChangeBeat?.(0)}
                >
                  <ChevronLeft size={13} />
                  <span>Back</span>
                </button>
                <button
                  id="btn-to-takeaway"
                  type="button"
                  className={`discovery-step-btn ${labPassed ? 'is-ready' : ''}`}
                  onClick={() => onChangeBeat?.(2)}
                >
                  <span>{labPassed ? 'See What You Learned' : 'Peek at Takeaway'}</span>
                  <ChevronRight size={13} />
                </button>
              </div>
            </div>
          )}

          {/* BEAT 3: TAKEAWAY — Memorable Reflection + 2D Quiz Checkpoint + Zero-Rush Next */}
          {beat === 2 && (
            <div className="discovery-body">
              <div className="discovery-takeaway-box">
                <div className="discovery-takeaway-kicker mono">Why This Matters</div>
                <p className="discovery-takeaway-text">{guide.takeaway}</p>
              </div>

              {onOpenQuiz && (
                <button
                  id="btn-open-2d-quiz"
                  type="button"
                  className={`discovery-quiz-btn ${quizPassed ? 'is-passed' : ''}`}
                  onClick={onOpenQuiz}
                >
                  {quizPassed ? (
                    <>
                      <CheckCircle2 size={14} color="#3ec99a" strokeWidth={2.2} />
                      <span>2D Check Passed · Review Again</span>
                    </>
                  ) : (
                    <>
                      <Award size={14} color="#e08a4b" strokeWidth={2} />
                      <span>Quick 2D Check</span>
                      <span className="discovery-quiz-xp mono">+75 XP</span>
                    </>
                  )}
                </button>
              )}

              <div className="discovery-extra-links">
                <button
                  id="btn-open-deep-dive"
                  type="button"
                  className="text-link-btn"
                  onClick={onOpenDeepDive}
                  title="Read the real SkyWater 130nm physics, equations, and industry story"
                >
                  <BookOpen size={13} />
                  <span>Real Physics &amp; Math</span>
                </button>
                <button
                  id="btn-open-beginner-guide"
                  type="button"
                  className="text-link-btn"
                  onClick={onOpenBeginnerGuide}
                  title="Plain-English guide and A–Z glossary"
                >
                  <HelpCircle size={13} />
                  <span>Guide &amp; Glossary</span>
                </button>
              </div>

              <div className="discovery-footer-row">
                <button
                  type="button"
                  className="text-link-btn"
                  onClick={() => onChangeBeat?.(1)}
                >
                  <ChevronLeft size={13} />
                  <span>Explore</span>
                </button>
                {hasNext ? (
                  <button
                    id="btn-next-lab"
                    type="button"
                    className="discovery-primary-btn compact"
                    onClick={onNextLab}
                    title={`Continue when ready to ${getTicketCode(trackId, nextLab.id)}: ${getDiscoveryGuide(nextLab).friendlyTitle}`}
                  >
                    <span>Next when ready</span>
                    <ChevronRight size={14} strokeWidth={2.3} />
                  </button>
                ) : (
                  onOpenCareerHub && (
                    <button
                      id="btn-track-complete-stamps"
                      type="button"
                      className="discovery-primary-btn compact"
                      onClick={() => onOpenCareerHub('badges')}
                    >
                      <span>View Track Stamps</span>
                      <ChevronRight size={14} strokeWidth={2.3} />
                    </button>
                  )
                )}
              </div>
            </div>
          )}
        </div>
      </aside>
    );
  }

  /* ==================== PRO STUDIO MODE: FOUNDRY SIGN-OFF LAB CARD ==================== */
  return (
    <aside className="mission-anchor" aria-label="Current engineering lab">
      <div id="mission-card" className="mission-card glass-surface">
        <div className="mission-header">
          <div className={`mission-step-meta ${labPassed ? 'is-complete' : ''}`}>
            {labPassed ? (
              <>
                <CheckCircle2 size={13} strokeWidth={2.2} />
                <span>{ticketCode} · SIGN-OFF PASSED</span>
              </>
            ) : (
              <>
                <Sparkles size={12} strokeWidth={2} />
                <span>
                  {ticketCode} · DAY {String(activeLab.day).padStart(2, '0')}
                </span>
              </>
            )}
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
            {hotspots.length > 0 && onSelectHotspot && (
              <button
                id="btn-pro-spotlight"
                type="button"
                className="mission-icon-btn"
                onClick={() => onSelectHotspot(activeHotspotId ? null : hotspots[0])}
                title="Highlight parts on the 3D chip"
                aria-label="Highlight 3D chip parts"
              >
                <Crosshair size={13} />
              </button>
            )}
            {onSpeakLab && (
              <button
                id="btn-narrate-lab"
                type="button"
                className="mission-icon-btn"
                onClick={() =>
                  onSpeakLab(
                    `Day ${activeLab.day}: ${activeLab.title}. ${activeLab.prompt}`,
                    `Day ${String(activeLab.day).padStart(2, '0')} · ${activeLab.title}`
                  )
                }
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

        {onOpenQuiz && (
          <button
            id="btn-open-2d-quiz"
            type="button"
            className={`discovery-quiz-btn compact ${quizPassed ? 'is-passed' : ''}`}
            onClick={onOpenQuiz}
          >
            {quizPassed ? (
              <>
                <CheckCircle2 size={13} color="#3ec99a" strokeWidth={2.2} />
                <span>2D Review Passed ✓</span>
              </>
            ) : (
              <>
                <Award size={13} color="#e08a4b" strokeWidth={2} />
                <span>2D Checkpoint</span>
                <span className="discovery-quiz-xp mono">+75 XP</span>
              </>
            )}
          </button>
        )}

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
              title={`Advance to ${getTicketCode(trackId, nextLab.id)}: ${nextLab.title}`}
            >
              <span>
                {labPassed
                  ? `Next · ${getTicketCode(trackId, nextLab.id)}`
                  : 'Next'}
              </span>
              <ChevronRight size={13} />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
