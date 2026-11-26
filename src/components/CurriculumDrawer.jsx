import { X, CheckCircle2, Circle, Compass, RotateCcw } from 'lucide-react';
import { LABS, MODULES } from '../data/curriculum';

export function CurriculumDrawer({
  open,
  activeLabId,
  completedLabIds,
  mode,
  onSelectLab,
  onToggleSandbox,
  onResetProgress,
  onClose,
}) {
  if (!open) return null;

  const doneCount = completedLabIds.size;
  const totalCount = LABS.length;
  const pct = Math.round((doneCount / totalCount) * 100);

  return (
    <aside
      id="curriculum-drawer"
      className="side-drawer side-drawer-left glass-surface"
      aria-label="21-Day SkyWater 130nm VLSI Curriculum"
    >
      <div className="drawer-header">
        <div>
          <div className="drawer-kicker">SkyWater 130nm · 42 Labs</div>
          <h2 className="drawer-title">21-Day Silicon Curriculum</h2>
        </div>
        <button
          id="btn-close-curriculum"
          type="button"
          className="mission-icon-btn"
          onClick={onClose}
          aria-label="Close curriculum"
        >
          <X size={15} />
        </button>
      </div>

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

      <div className="drawer-scroll">
        {MODULES.map((mod) => {
          const modLabs = LABS.filter((l) => l.moduleId === mod.id);
          const modDone = modLabs.filter((l) => completedLabIds.has(l.id)).length;
          return (
            <div key={mod.id} className="curr-module">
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

              <div className="curr-lab-list">
                {modLabs.map((lab) => {
                  const isActive = lab.id === activeLabId && mode === 'guided';
                  const isDone = completedLabIds.has(lab.id);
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
                        <span className="curr-lab-title">{lab.title}</span>
                        <span className="curr-lab-meta mono">
                          Day {String(lab.day).padStart(2, '0')} · {lab.duration}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="drawer-footer-bar">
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
          <span>{mode === 'sandbox' ? 'Back to Guided' : 'Free Sandbox'}</span>
        </button>

        {doneCount > 0 && (
          <button
            id="btn-reset-progress"
            type="button"
            className="text-link-btn"
            onClick={onResetProgress}
            title="Reset saved bootcamp progress"
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>
        )}
      </div>
    </aside>
  );
}
