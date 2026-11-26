import { useState } from 'react';
import {
  X,
  CheckCircle2,
  Circle,
  Compass,
  RotateCcw,
  Layers,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { LABS, MODULES } from '../data/curriculum';
import { FRIENDLY_WORKBENCHES, getDiscoveryGuide } from '../data/discoveryGuides';

export function CurriculumDrawer({
  open,
  uiMode = 'focus',
  onToggleUiMode,
  activeLabId,
  completedLabIds,
  mode,
  onSelectLab,
  onToggleSandbox,
  onResetProgress,
  onClose,
}) {
  const activeLab = LABS.find((l) => l.id === activeLabId) || LABS[0];
  const [userToggle, setUserToggle] = useState({ forLabId: null, modId: null });

  if (!open) return null;

  const isFocus = uiMode === 'focus';
  const doneCount = completedLabIds.size;
  const totalCount = LABS.length;
  const pct = Math.round((doneCount / totalCount) * 100);
  const openModuleId =
    userToggle.forLabId === activeLabId && userToggle.modId !== null
      ? userToggle.modId
      : activeLab.moduleId;

  return (
    <aside
      id="curriculum-drawer"
      className="side-drawer side-drawer-left glass-surface"
      aria-label={isFocus ? 'Your Silicon Journey' : '21-Day SkyWater 130nm VLSI Curriculum'}
    >
      <div className="drawer-header">
        <div>
          <div className="drawer-kicker">
            {isFocus ? 'Self-Paced · Take As Long As You Like' : 'SkyWater 130nm · 42 Labs'}
          </div>
          <h2 className="drawer-title">
            {isFocus ? 'Your Silicon Journey' : '21-Day Silicon Curriculum'}
          </h2>
        </div>
        <button
          id="btn-close-curriculum"
          type="button"
          className="mission-icon-btn"
          onClick={onClose}
          aria-label="Close chapters"
        >
          <X size={15} />
        </button>
      </div>

      {/* Zero-pressure calm reassurance in Focus Mode; Full 42-lab engineering mastery strip in Pro Studio */}
      {isFocus ? (
        <div className="journey-calm-banner">
          <p>
            Start anywhere, linger as long as you want, and come back across days. Open any chapter
            below to pick a topic at your own pace.
          </p>
        </div>
      ) : (
        <div className="mastery-strip">
          <div className="mastery-head">
            <span className="mono">
              {doneCount} / {totalCount} Labs Signed Off
            </span>
            <span className="mono" style={{ color: 'var(--accent-jade)' }}>
              {pct}%
            </span>
          </div>
          <div className="mastery-bar-track">
            <div className="mastery-bar-fill" style={{ width: `${pct}%` }} />
          </div>
          <div className="skill-domains-row" aria-label="7-domain silicon engineering mastery">
            {MODULES.map((mod) => {
              const modLabs = LABS.filter((l) => l.moduleId === mod.id);
              const modDone = modLabs.filter((l) => completedLabIds.has(l.id)).length;
              const modPct = modLabs.length ? Math.round((modDone / modLabs.length) * 100) : 0;
              const shortNames = {
                m1: 'Dev',
                m2: 'CMOS',
                m3: 'Mask',
                m4: 'RTL',
                m5: 'STA',
                m6: 'SRAM',
                m7: 'Die',
              };
              return (
                <div
                  key={mod.id}
                  className="skill-domain-cell"
                  title={`${mod.title}: ${modDone}/${modLabs.length} labs (${modPct}%)`}
                >
                  <div className="skill-domain-track">
                    <div className="skill-domain-fill" style={{ width: `${modPct}%` }} />
                  </div>
                  <span className="skill-domain-lbl mono">{shortNames[mod.id] || mod.number}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="drawer-scroll">
        {MODULES.map((mod) => {
          const modLabs = LABS.filter((l) => l.moduleId === mod.id);
          const modDone = modLabs.filter((l) => completedLabIds.has(l.id)).length;
          const friendly = FRIENDLY_WORKBENCHES[mod.workbench];
          const isExpanded = !isFocus || openModuleId === mod.id;

          return (
            <div key={mod.id} className="curr-module">
              {isFocus ? (
                <button
                  id={`btn-chapter-acc-${mod.workbench}`}
                  type="button"
                  className={`curr-module-accordion ${isExpanded ? 'is-open' : ''}`}
                  aria-expanded={isExpanded}
                  onClick={() =>
                    setUserToggle((cur) => {
                      const effective =
                        cur.forLabId === activeLabId && cur.modId !== null
                          ? cur.modId
                          : activeLab.moduleId;
                      return {
                        forLabId: activeLabId,
                        modId: effective === mod.id ? '__none__' : mod.id,
                      };
                    })
                  }
                >
                  <span className="curr-module-acc-body">
                    <span className="curr-module-acc-kicker mono">
                      {friendly?.num || `Chapter ${mod.number}`}
                      {modDone > 0 ? ` · ${modDone} explored` : ''}
                    </span>
                    <span className="curr-module-acc-title">
                      {friendly?.friendlyName || mod.title}
                    </span>
                    {friendly?.tagline && (
                      <span className="curr-module-tagline">{friendly.tagline}</span>
                    )}
                  </span>
                  <span className="curr-module-acc-chevron" aria-hidden="true">
                    {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </span>
                </button>
              ) : (
                <>
                  <div className="curr-module-head">
                    <span className="curr-module-days mono">{mod.days}</span>
                    <span className="curr-module-count mono">
                      {modDone}/{modLabs.length}
                    </span>
                  </div>
                  <div className="curr-module-title">
                    <span className="curr-module-num mono">{mod.number}</span>
                    {mod.title}
                  </div>
                </>
              )}

              {isExpanded && (
                <div className="curr-lab-list">
                  {modLabs.map((lab, idx) => {
                    const isActive = lab.id === activeLabId && mode === 'guided';
                    const isDone = completedLabIds.has(lab.id);
                    const guide = getDiscoveryGuide(lab);
                    return (
                      <button
                        key={lab.id}
                        id={`btn-lab-${lab.id}`}
                        type="button"
                        className={`curr-lab-row ${isActive ? 'is-active' : ''}`}
                        onClick={() => {
                          onSelectLab(lab.id);
                          onClose();
                        }}
                      >
                        <span className={`curr-lab-check ${isDone ? 'is-done' : ''}`}>
                          {isDone ? <CheckCircle2 size={14} /> : <Circle size={13} />}
                        </span>
                        <span className="curr-lab-body">
                          <span className="curr-lab-title">
                            {isFocus ? guide.friendlyTitle || lab.title : lab.title}
                          </span>
                          <span className="curr-lab-meta mono">
                            {isFocus
                              ? `Topic ${idx + 1}${isDone ? ' · Explored' : ''}`
                              : `Day ${String(lab.day).padStart(2, '0')} · ${lab.duration}`}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="drawer-footer-bar">
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          {onToggleUiMode && (
            <button
              id="btn-drawer-uimode"
              type="button"
              className="dock-action-btn"
              onClick={onToggleUiMode}
              title={isFocus ? 'Unlock all 7 Pro Studio tabs & controls' : 'Return to Calm Focus Mode'}
            >
              {isFocus ? <Layers size={13} /> : <Sparkles size={13} />}
              <span>{isFocus ? 'Pro Studio' : 'Calm Focus'}</span>
            </button>
          )}
          <button
            id="btn-drawer-sandbox"
            type="button"
            className={`dock-action-btn ${mode === 'sandbox' ? 'is-active' : ''}`}
            onClick={() => {
              onToggleSandbox();
              onClose();
            }}
          >
            <Compass size={13} />
            <span>
              {mode === 'sandbox' ? 'Guided' : isFocus ? 'Free Explore' : 'Sandbox'}
            </span>
          </button>
        </div>

        {doneCount > 0 && (
          <button
            id="btn-reset-progress"
            type="button"
            className="text-link-btn"
            onClick={onResetProgress}
            title="Reset saved progress"
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>
        )}
      </div>
    </aside>
  );
}
