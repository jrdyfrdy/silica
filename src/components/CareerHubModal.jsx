import { useEffect } from 'react';
import {
  X,
  Briefcase,
  Award,
  CheckCircle2,
  Circle,
  ArrowRight,
  Crosshair,
  Sparkles,
  Play,
  Cpu,
} from 'lucide-react';
import {
  CAREER_TRACKS,
  getTicketCode,
  getWorkplaceBrief,
  getRecommendedTrackLab,
} from '../data/careerTracks';
import { LABS } from '../data/curriculum';
import { FRIENDLY_WORKBENCHES, getDiscoveryGuide } from '../data/discoveryGuides';

const DOMAIN_DRILLS = [
  { id: 'mosfet', title: 'Inside a Switch', sub: 'Transistor cross-section & PVT checks' },
  { id: 'cmos', title: 'Logic Gates', sub: 'CMOS pull-up/down & noise margin checks' },
  { id: 'fab', title: 'Mask Layout & DRC', sub: 'Spot poly.8, Latch-Up & Graph LVS faults' },
  { id: 'rtl', title: 'Verilog & DV', sub: 'Waveform triage, DFF edges & logic depth' },
  { id: 'timing', title: 'Static Timing (STA)', sub: 'Setup/Hold race, delay pads & useful skew' },
  { id: 'sram', title: '6T SRAM Memory', sub: 'Read Disturb (M1), Write Margin (M2) & SNM' },
  { id: 'die', title: 'Full Chip & Tapeout', sub: 'M5 Power Grid, IR Drop, EM & GDSII' },
];

export function CareerHubModal({
  open,
  tab = 'track',
  onTabChange,
  profile,
  activeLabId,
  completedLabIds,
  passedQuizIds,
  onSelectTrack,
  onSelectLab,
  onLaunchLabQuiz,
  onLaunchRoleDrill,
  onLaunchDomainDrill,
  onClose,
}) {
  const setTab = (next) => onTabChange?.(next);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !profile) return null;

  const { track, xp, rank, nextRank, rankProgressPct, xpToNextRank, stamps } = profile;
  const recommendedLabId = getRecommendedTrackLab(track.id, completedLabIds);
  const recommendedTicket = getTicketCode(track.id, recommendedLabId);

  return (
    <div
      id="career-hub-backdrop"
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="SILICA Career Studio & Foundry Badges"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div id="career-hub-modal" className="career-modal glass-surface">
        {/* Top Rank & XP Header */}
        <div className="career-head">
          <div>
            <div className="career-kicker mono">
              PROJECT AURORA-130 · LEVEL {rank.level} · {xp} XP
            </div>
            <h2 className="career-title">{rank.title}</h2>
          </div>

          <div className="career-head-right">
            <div className="career-xp-block">
              <div className="career-xp-label mono">
                {nextRank ? `${xpToNextRank} XP to ${nextRank.shortTitle}` : 'MAX FOUNDRY RANK'}
              </div>
              <div className="career-xp-bar" aria-hidden="true">
                <div className="career-xp-fill" style={{ width: `${rankProgressPct}%` }} />
              </div>
            </div>
            <button
              id="btn-close-career-hub"
              type="button"
              className="mission-icon-btn"
              onClick={onClose}
              aria-label="Close Career Studio"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* 3 Clean Studio Tabs */}
        <div className="career-tabs" role="tablist" aria-label="Career studio views">
          <button
            id="tab-career-track"
            type="button"
            role="tab"
            aria-selected={tab === 'track'}
            className={`career-tab ${tab === 'track' ? 'is-active' : ''}`}
            onClick={() => setTab('track')}
          >
            <Briefcase size={13} />
            <span>My Role &amp; Tickets</span>
          </button>
          <button
            id="tab-career-drills"
            type="button"
            role="tab"
            aria-selected={tab === 'drills'}
            className={`career-tab ${tab === 'drills' ? 'is-active' : ''}`}
            onClick={() => setTab('drills')}
          >
            <Crosshair size={13} />
            <span>2D Quiz Drills</span>
          </button>
          <button
            id="tab-career-badges"
            type="button"
            role="tab"
            aria-selected={tab === 'badges'}
            className={`career-tab ${tab === 'badges' ? 'is-active' : ''}`}
            onClick={() => setTab('badges')}
          >
            <Award size={13} />
            <span>
              Foundry Stamps ({profile.earnedStampCount}/{stamps.length})
            </span>
          </button>
        </div>

        {/* ==================== TAB 1: ROLE TRACKS & WORKPLACE TICKETS ==================== */}
        {tab === 'track' && (
          <div className="career-body">
            {/* 4-Role Track Picker */}
            <div className="career-role-grid" role="radiogroup" aria-label="Choose your semiconductor career track">
              {CAREER_TRACKS.map((tr) => {
                const isActive = tr.id === track.id;
                const done = tr.labIds.filter((id) => completedLabIds.has(id)).length;
                return (
                  <button
                    key={tr.id}
                    id={`btn-select-track-${tr.id}`}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    className={`career-role-card ${isActive ? 'is-active' : ''}`}
                    onClick={() => onSelectTrack?.(tr.id)}
                  >
                    <div className="career-role-top">
                      <span className="career-role-prefix mono">{tr.ticketPrefix}</span>
                      <span className="career-role-count mono">
                        {done}/{tr.labIds.length}
                      </span>
                    </div>
                    <div className="career-role-name">{tr.shortTitle}</div>
                    <div className="career-role-mentor">{tr.mentor.name}</div>
                  </button>
                );
              })}
            </div>

            {/* Active Mentor Workplace Assignment Strip */}
            <div className="career-mentor-strip">
              <div className="career-mentor-avatar mono" aria-hidden="true">
                {track.mentor.initials}
              </div>
              <div className="career-mentor-copy">
                <div className="career-mentor-meta">
                  <strong>{track.title}</strong>
                  <span className="career-mentor-role mono">
                    Mentor: {track.mentor.name} · {track.mentor.role}
                  </span>
                </div>
                <p>{track.dayToDay}</p>
              </div>
              <button
                id="btn-career-resume-ticket"
                type="button"
                className="discovery-step-btn is-ready"
                onClick={() => {
                  onSelectLab?.(recommendedLabId);
                  onClose?.();
                }}
              >
                <span>Open {recommendedTicket}</span>
                <ArrowRight size={13} />
              </button>
            </div>

            {/* Curated Role Sprint Queue */}
            <div className="career-ticket-list">
              {track.labIds.map((labId) => {
                const lab = LABS.find((l) => l.id === labId);
                if (!lab) return null;
                const guide = getDiscoveryGuide(lab);
                const brief = getWorkplaceBrief(labId);
                const code = getTicketCode(track.id, labId);
                const isDone = completedLabIds.has(labId);
                const quizDone = passedQuizIds.has(labId);
                const isCurrent = labId === activeLabId;

                return (
                  <div
                    key={labId}
                    className={`career-ticket-row ${isCurrent ? 'is-current' : ''} ${
                      isDone ? 'is-done' : ''
                    }`}
                  >
                    <button
                      id={`btn-ticket-${labId}`}
                      type="button"
                      className="career-ticket-main"
                      onClick={() => {
                        onSelectLab?.(labId);
                        onClose?.();
                      }}
                    >
                      <span className="career-ticket-icon" aria-hidden="true">
                        {isDone ? (
                          <CheckCircle2 size={14} color="#3ec99a" />
                        ) : (
                          <Circle size={13} color="rgba(166,182,199,0.5)" />
                        )}
                      </span>
                      <span className="career-ticket-code mono">{code}</span>
                      <span className="career-ticket-text">
                        <span className="career-ticket-title">{guide.friendlyTitle || lab.title}</span>
                        <span className="career-ticket-team">{brief.team} · {brief.deliverable}</span>
                      </span>
                    </button>

                    <button
                      id={`btn-ticket-quiz-${labId}`}
                      type="button"
                      className={`career-ticket-quiz-btn mono ${quizDone ? 'is-passed' : ''}`}
                      onClick={() => onLaunchLabQuiz?.(labId)}
                      title={quizDone ? 'Replay 2D visual check' : 'Take 2D visual checkpoint (+75 XP)'}
                    >
                      {quizDone ? '2D ✓' : '2D Check'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== TAB 2: INTERACTIVE 2D QUIZ DRILLS ==================== */}
        {tab === 'drills' && (
          <div className="career-body">
            <div className="career-drill-hero">
              <div>
                <div className="career-kicker mono">
                  {track.shortTitle.toUpperCase()} · 3-QUESTION SPRINT
                </div>
                <h3 className="career-drill-title">Interactive 2D Engineering Review</h3>
                <p className="career-drill-desc">
                  Spot layers, diagnose DRC/LVS bugs, read VCD waveforms, and verify timing paths
                  on crisp 2D schematics. Zero timer, calm mentor hints, +75–100 XP per check.
                </p>
              </div>
              <button
                id="btn-launch-role-drill"
                type="button"
                className="btn-primary"
                onClick={() => onLaunchRoleDrill?.()}
              >
                <Play size={14} fill="currentColor" />
                <span>Start Role Sprint</span>
              </button>
            </div>

            <div className="career-domain-grid">
              {DOMAIN_DRILLS.map((d) => {
                const wbLabs = LABS.filter((l) => l.workbench === d.id);
                const passedCount = wbLabs.filter((l) => passedQuizIds.has(l.id)).length;
                const fw = FRIENDLY_WORKBENCHES[d.id];
                return (
                  <button
                    key={d.id}
                    id={`btn-drill-domain-${d.id}`}
                    type="button"
                    className="career-domain-card"
                    onClick={() => onLaunchDomainDrill?.(d.id)}
                  >
                    <div className="career-domain-top">
                      <span className="career-domain-ch mono">{fw?.num || d.id}</span>
                      <span className="career-domain-stat mono">
                        {passedCount}/{wbLabs.length} passed
                      </span>
                    </div>
                    <div className="career-domain-title">{d.title}</div>
                    <div className="career-domain-sub">{d.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== TAB 3: FOUNDRY SIGN-OFF STAMPS ==================== */}
        {tab === 'badges' && (
          <div className="career-body">
            <div className="career-stats-row">
              <div className="career-stat-cell">
                <span className="career-stat-val mono">{profile.totalLabsDone}/42</span>
                <span className="career-stat-lbl">Tickets Signed Off</span>
              </div>
              <div className="career-stat-cell">
                <span className="career-stat-val mono">{profile.totalQuizzesDone}/42</span>
                <span className="career-stat-lbl">2D Checks Passed</span>
              </div>
              <div className="career-stat-cell">
                <span className="career-stat-val mono">
                  {profile.totalQuizzesDone > 0 ? `${profile.firstTryAccuracy}%` : '—'}
                </span>
                <span className="career-stat-lbl">First-Try Mastery</span>
              </div>
              <div className="career-stat-cell">
                <span className="career-stat-val mono">{profile.hotspotsExplored}/25</span>
                <span className="career-stat-lbl">3D Parts Inspected</span>
              </div>
            </div>

            <div className="career-stamps-grid">
              {stamps.map((st) => (
                <div
                  key={st.id}
                  id={`stamp-${st.id}`}
                  className={`foundry-stamp ${st.earned ? `is-earned accent-${st.accent}` : ''}`}
                >
                  <div className="foundry-stamp-head">
                    <span className="foundry-stamp-code mono">{st.code}</span>
                    {st.earned ? (
                      <span className="foundry-stamp-status mono">
                        <Sparkles size={11} />
                        <span>VERIFIED</span>
                      </span>
                    ) : (
                      <span className="foundry-stamp-status is-locked mono">
                        <Cpu size={11} />
                        <span>LOCKED</span>
                      </span>
                    )}
                  </div>
                  <div className="foundry-stamp-title">{st.title}</div>
                  <p className="foundry-stamp-desc">{st.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
