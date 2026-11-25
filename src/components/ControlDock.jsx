import {
  Activity,
  Pause,
  Play,
  PenTool,
  Clock,
  Sliders,
  Code2,
  Zap,
  Shield,
} from 'lucide-react';
import { FAB_STAGES } from '../data/chapters';

const DRIVE_CYCLE = { 1: 2, 2: 4, 4: 1 };

export function ControlDock({
  chapter,
  state,
  mosfetPhysics,
  cmosSolved,
  rtlSynth,
  timingSolved,
  dieMetrics,
  probeOpen,
  onToggleProbe,
  sizingExpanded,
  onToggleSizing,
  maskEditorOpen,
  onToggleMaskEditor,
  fabPlaying,
  onToggleFabPlay,
  onOpenEda,
  onUpdateMosfet,
  onUpdateCmos,
  onUpdateFab,
  onUpdateRtl,
  onPulseRtlClock,
  onUpdateTiming,
  onUpdateDie,
}) {
  return (
    <div className="dock-stack">
      {/* Progressive Secondary Sizing Strip (ONLY shown on demand / W-L & PVT labs — zero default clutter!) */}
      {chapter === 'mosfet' && sizingExpanded && (
        <div id="mosfet-sizing-strip" className="control-subdock glass-surface">
          <div className="dock-field" style={{ minWidth: 132 }}>
            <div className="dock-field-head">
              <label htmlFor="slider-mosfet-w" className="dock-label">
                Width (W)
              </label>
              <span className="dock-readout silicon">{state.mosfet.widthNm} nm</span>
            </div>
            <input
              id="slider-mosfet-w"
              className="tactile-slider"
              type="range"
              min="420"
              max="2400"
              step="40"
              value={state.mosfet.widthNm}
              onChange={(e) => onUpdateMosfet({ widthNm: parseInt(e.target.value, 10) })}
            />
          </div>

          <div className="dock-field" style={{ minWidth: 122 }}>
            <div className="dock-field-head">
              <label htmlFor="slider-mosfet-l" className="dock-label">
                Length (L)
              </label>
              <span className="dock-readout copper">{state.mosfet.lengthNm} nm</span>
            </div>
            <input
              id="slider-mosfet-l"
              className="tactile-slider"
              type="range"
              min="150"
              max="600"
              step="15"
              value={state.mosfet.lengthNm}
              onChange={(e) => onUpdateMosfet({ lengthNm: parseInt(e.target.value, 10) })}
            />
          </div>

          <span className="dock-divider" aria-hidden="true" />

          <div className="seg-group" role="group" aria-label="PVT corner">
            {['tt', 'ss', 'ff'].map((c) => (
              <button
                key={c}
                id={`btn-mosfet-corner-${c}`}
                type="button"
                className={`seg-btn ${state.mosfet.corner === c ? 'is-active' : ''}`}
                onClick={() => onUpdateMosfet({ corner: c })}
              >
                {c.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      )}

      {chapter === 'cmos' && sizingExpanded && (
        <div id="cmos-sizing-strip" className="control-subdock glass-surface">
          <div className="dock-field" style={{ minWidth: 124 }}>
            <div className="dock-field-head">
              <label htmlFor="slider-cmos-wp" className="dock-label">
                PMOS W_p
              </label>
              <span className="dock-readout copper">{state.cmos.wpNm} nm</span>
            </div>
            <input
              id="slider-cmos-wp"
              className="tactile-slider"
              type="range"
              min="420"
              max="2400"
              step="40"
              value={state.cmos.wpNm}
              onChange={(e) => onUpdateCmos({ wpNm: parseInt(e.target.value, 10) })}
            />
          </div>

          <div className="dock-field" style={{ minWidth: 124 }}>
            <div className="dock-field-head">
              <label htmlFor="slider-cmos-wn" className="dock-label">
                NMOS W_n
              </label>
              <span className="dock-readout silicon">{state.cmos.wnNm} nm</span>
            </div>
            <input
              id="slider-cmos-wn"
              className="tactile-slider"
              type="range"
              min="420"
              max="2000"
              step="40"
              value={state.cmos.wnNm}
              onChange={(e) => onUpdateCmos({ wnNm: parseInt(e.target.value, 10) })}
            />
          </div>

          <div className="dock-field" style={{ minWidth: 112 }}>
            <div className="dock-field-head">
              <label htmlFor="slider-cmos-cl" className="dock-label">
                Load C_L
              </label>
              <span className="dock-readout">{state.cmos.loadFf} fF</span>
            </div>
            <input
              id="slider-cmos-cl"
              className="tactile-slider"
              type="range"
              min="10"
              max="120"
              step="5"
              value={state.cmos.loadFf}
              onChange={(e) => onUpdateCmos({ loadFf: parseInt(e.target.value, 10) })}
            />
          </div>

          <span className="dock-divider" aria-hidden="true" />

          <div className="dock-stat">
            <span className="dock-stat-value">
              {Math.round(cmosSolved.tpAvg_ps)} ps · {cmosSolved.skewRatio.toFixed(2)}×
            </span>
            <span className="dock-stat-label">Avg Delay · Skew</span>
          </div>
        </div>
      )}

      {/* Primary Slim Hardware Dock */}
      <section id="control-dock" className="control-dock glass-surface" aria-label="Simulation controls">
        {chapter === 'mosfet' && (
          <>
            <div className="seg-group" role="group" aria-label="Transistor polarity">
              <button
                id="btn-mosfet-nmos"
                type="button"
                className={`seg-btn ${state.mosfet.polarity === 'nmos' ? 'is-active-silicon' : ''}`}
                onClick={() => onUpdateMosfet({ polarity: 'nmos' })}
              >
                NMOS
              </button>
              <button
                id="btn-mosfet-pmos"
                type="button"
                className={`seg-btn ${state.mosfet.polarity === 'pmos' ? 'is-active-copper' : ''}`}
                onClick={() => onUpdateMosfet({ polarity: 'pmos' })}
              >
                PMOS
              </button>
            </div>

            <span className="dock-divider" aria-hidden="true" />

            <div className="dock-field">
              <div className="dock-field-head">
                <label htmlFor="slider-vgate" className="dock-label">
                  Gate Voltage
                </label>
                <span className="dock-readout copper">{state.mosfet.vGate.toFixed(2)} V</span>
              </div>
              <input
                id="slider-vgate"
                className="tactile-slider"
                type="range"
                min="0"
                max="1.8"
                step="0.02"
                value={state.mosfet.vGate}
                onChange={(e) => onUpdateMosfet({ vGate: parseFloat(e.target.value) })}
              />
            </div>

            <div className="dock-field">
              <div className="dock-field-head">
                <label htmlFor="slider-vdrain" className="dock-label">
                  Drain Voltage
                </label>
                <span className="dock-readout silicon">{state.mosfet.vDrain.toFixed(2)} V</span>
              </div>
              <input
                id="slider-vdrain"
                className="tactile-slider"
                type="range"
                min="0"
                max="1.8"
                step="0.02"
                value={state.mosfet.vDrain}
                onChange={(e) => onUpdateMosfet({ vDrain: parseFloat(e.target.value) })}
              />
            </div>

            <span className="dock-divider" aria-hidden="true" />

            <div className="dock-stat">
              <span className="dock-stat-value">
                {mosfetPhysics.ids_mA < 0.01 ? '0.00' : mosfetPhysics.ids_mA.toFixed(2)} mA
              </span>
              <span className="dock-stat-label">{mosfetPhysics.region}</span>
            </div>

            <button
              id="btn-toggle-sizing"
              type="button"
              className={`dock-action-btn ${sizingExpanded ? 'is-active' : ''}`}
              onClick={onToggleSizing}
              title="Adjust sky130 W/L dimensions and PVT corner"
            >
              <Sliders size={13} strokeWidth={1.9} />
              <span>W/L · PVT</span>
            </button>

            <button
              id="btn-toggle-probe"
              type="button"
              className={`dock-action-btn ${probeOpen ? 'is-active' : ''}`}
              onClick={onToggleProbe}
              title="Toggle live I-V characteristic plot"
            >
              <Activity size={14} strokeWidth={1.9} />
              <span>I–V</span>
            </button>
          </>
        )}

        {chapter === 'cmos' && (
          <>
            <div className="seg-group" role="group" aria-label="CMOS gate type">
              {[
                { id: 'inv', label: 'INV' },
                { id: 'nand', label: 'NAND2' },
                { id: 'nor', label: 'NOR2' },
              ].map((g) => (
                <button
                  key={g.id}
                  id={`btn-cmos-${g.id}`}
                  type="button"
                  className={`seg-btn ${state.cmos.gateType === g.id ? 'is-active' : ''}`}
                  onClick={() => onUpdateCmos({ gateType: g.id })}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <span className="dock-divider" aria-hidden="true" />

            <button
              id="btn-cmos-input-a"
              type="button"
              className={`logic-toggle ${state.cmos.inputA ? 'is-high' : ''}`}
              onClick={() => onUpdateCmos({ inputA: state.cmos.inputA ? 0 : 1 })}
            >
              <span>A</span>
              <span className="logic-bit">{state.cmos.inputA}</span>
            </button>

            {state.cmos.gateType !== 'inv' && (
              <button
                id="btn-cmos-input-b"
                type="button"
                className={`logic-toggle ${state.cmos.inputB ? 'is-high' : ''}`}
                onClick={() => onUpdateCmos({ inputB: state.cmos.inputB ? 0 : 1 })}
              >
                <span>B</span>
                <span className="logic-bit">{state.cmos.inputB}</span>
              </button>
            )}

            <span className="dock-divider" aria-hidden="true" />

            <div className="dock-stat">
              <span
                className="dock-stat-value"
                style={{
                  color: cmosSolved.output ? 'var(--accent-copper)' : 'var(--accent-silicon)',
                }}
              >
                OUT {cmosSolved.output} · {cmosSolved.vOut.toFixed(1)}V
              </span>
              <span className="dock-stat-label">Skew {cmosSolved.skewRatio.toFixed(2)}×</span>
            </div>

            <button
              id="btn-cmos-sizing"
              type="button"
              className={`dock-action-btn ${sizingExpanded ? 'is-active' : ''}`}
              onClick={onToggleSizing}
            >
              <Sliders size={13} />
              <span>Size</span>
            </button>

            <button
              id="btn-cmos-slowmo"
              type="button"
              className={`dock-action-btn ${state.cmos.slowMo ? 'is-active' : ''}`}
              onClick={() => onUpdateCmos({ slowMo: !state.cmos.slowMo })}
              title="Slow-Mo 0.2x switching inspection"
            >
              <Clock size={14} strokeWidth={1.9} />
              <span>0.2×</span>
            </button>

            <button
              id="btn-toggle-vtc"
              type="button"
              className={`dock-action-btn ${probeOpen ? 'is-active' : ''}`}
              onClick={onToggleProbe}
            >
              <Activity size={14} strokeWidth={1.9} />
              <span>VTC</span>
            </button>
          </>
        )}

        {chapter === 'fab' && (
          <>
            <button
              id="btn-fab-play"
              type="button"
              className={`dock-action-btn ${fabPlaying ? 'is-active' : ''}`}
              onClick={onToggleFabPlay}
            >
              {fabPlaying ? <Pause size={14} /> : <Play size={14} />}
              <span>{fabPlaying ? 'Pause' : 'Play Fab'}</span>
            </button>

            <span className="dock-divider" aria-hidden="true" />

            <div className="fab-steps-row" role="group" aria-label="Fabrication stages">
              {FAB_STAGES.map((st) => (
                <button
                  key={st.step}
                  id={`btn-fab-stage-${st.step}`}
                  type="button"
                  className={`fab-step-btn ${state.fab.step === st.step ? 'is-active' : ''} ${
                    st.step <= state.fab.step ? 'is-reached' : ''
                  }`}
                  onClick={() => onUpdateFab({ step: st.step }, true)}
                  title={st.title}
                >
                  <span>{st.short}</span>
                  <span className="fab-step-bar" />
                </button>
              ))}
            </div>

            <span className="dock-divider" aria-hidden="true" />

            <button
              id="btn-toggle-mask-editor"
              type="button"
              className={`dock-action-btn ${maskEditorOpen ? 'is-active' : ''}`}
              onClick={onToggleMaskEditor}
            >
              <PenTool size={14} strokeWidth={1.9} />
              <span>Edit Mask</span>
            </button>
          </>
        )}

        {chapter === 'rtl' && (
          <>
            {['a', 'b', 'c', 'sel'].map((sig) => (
              <button
                key={sig}
                id={`btn-rtl-in-${sig}`}
                type="button"
                className={`logic-toggle ${state.rtl.inputs[sig] ? 'is-high' : ''}`}
                onClick={() =>
                  onUpdateRtl({
                    inputs: { ...state.rtl.inputs, [sig]: state.rtl.inputs[sig] ? 0 : 1 },
                  })
                }
              >
                <span style={{ textTransform: 'uppercase' }}>{sig}</span>
                <span className="logic-bit">{state.rtl.inputs[sig]}</span>
              </button>
            ))}

            {rtlSynth.hasSequential && (
              <>
                <span className="dock-divider" aria-hidden="true" />
                <button
                  id="btn-rtl-pulse-clk"
                  type="button"
                  className="dock-action-btn is-active"
                  onClick={onPulseRtlClock}
                >
                  <Zap size={13} />
                  <span>Pulse CLK</span>
                </button>
              </>
            )}

            <span className="dock-divider" aria-hidden="true" />

            <div className="dock-stat">
              <span className="dock-stat-value">
                {rtlSynth.gateCount} Cells · Depth {rtlSynth.maxDepth}
              </span>
              <span className="dock-stat-label">{rtlSynth.totalAreaUm2.toFixed(1)} µm² sky130</span>
            </div>

            <button
              id="btn-rtl-edit-verilog"
              type="button"
              className="dock-action-btn"
              onClick={onOpenEda}
            >
              <Code2 size={14} />
              <span>Verilog</span>
            </button>
          </>
        )}

        {chapter === 'timing' && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }} role="group" aria-label="Gate drive sizing">
              {['U1', 'U2', 'U3', 'U4'].map((lbl, idx) => {
                const drv = state.timing.drives[idx] || 1;
                return (
                  <button
                    key={lbl}
                    id={`btn-sta-drive-${idx}`}
                    type="button"
                    className={`drive-pill mono ${drv === 4 ? 'is-x4' : drv === 2 ? 'is-x2' : ''}`}
                    onClick={() => {
                      const nextDrives = state.timing.drives.slice();
                      nextDrives[idx] = DRIVE_CYCLE[drv] || 1;
                      onUpdateTiming({ drives: nextDrives });
                    }}
                    title={`Cycle ${lbl} drive strength (x1 → x2 → x4)`}
                  >
                    <span>{lbl}</span>
                    <strong>×{drv}</strong>
                  </button>
                );
              })}
            </div>

            <span className="dock-divider" aria-hidden="true" />

            <button
              id="btn-sta-hold-buf"
              type="button"
              className={`dock-action-btn ${state.timing.holdBuffers > 0 ? 'is-active' : ''}`}
              onClick={() =>
                onUpdateTiming({ holdBuffers: (state.timing.holdBuffers + 1) % 3 })
              }
              title="Insert/cycle Hold-Fix delay buffers (dlygate4sd3_1)"
            >
              <span>Hold Buf: {state.timing.holdBuffers}</span>
            </button>

            <div className="seg-group" role="group" aria-label="Timing corner">
              {['ss', 'tt', 'ff'].map((c) => (
                <button
                  key={c}
                  id={`btn-sta-corner-${c}`}
                  type="button"
                  className={`seg-btn ${state.timing.corner === c ? 'is-active' : ''}`}
                  onClick={() => onUpdateTiming({ corner: c })}
                >
                  {c.toUpperCase()}
                </button>
              ))}
            </div>

            <span className="dock-divider" aria-hidden="true" />

            <div className="dock-stat">
              <span
                className="dock-stat-value"
                style={{
                  color:
                    timingSolved.setupMet && timingSolved.holdMet
                      ? 'var(--accent-jade)'
                      : 'var(--accent-amber)',
                }}
              >
                S:{timingSolved.setupSlackPs >= 0 ? '+' : ''}
                {timingSolved.setupSlackPs} · H:{timingSolved.holdSlackPs >= 0 ? '+' : ''}
                {timingSolved.holdSlackPs} ps
              </span>
              <span className="dock-stat-label">
                T_clk {state.timing.clockPeriodPs}ps · {timingSolved.totalAreaUm2.toFixed(0)}µm²
              </span>
            </div>
          </>
        )}

        {chapter === 'die' && (
          <>
            <div className="dock-field" style={{ minWidth: 118 }}>
              <div className="dock-field-head">
                <label htmlFor="slider-die-explode" className="dock-label">
                  Explode
                </label>
                <span className="dock-readout silicon">
                  {Math.round(state.die.explode * 100)}%
                </span>
              </div>
              <input
                id="slider-die-explode"
                className="tactile-slider"
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={state.die.explode}
                onChange={(e) => onUpdateDie({ explode: parseFloat(e.target.value) })}
              />
            </div>

            <span className="dock-divider" aria-hidden="true" />

            <div className="seg-group" role="group" aria-label="Die view mode">
              {[
                { id: 'silicon', label: 'Silicon' },
                { id: 'signals', label: 'Signals' },
                { id: 'irDrop', label: 'IR Drop' },
                { id: 'thermal', label: 'Thermal' },
              ].map((v) => (
                <button
                  key={v.id}
                  id={`btn-die-view-${v.id}`}
                  type="button"
                  className={`seg-btn ${
                    state.die.viewMode === v.id
                      ? v.id === 'thermal' || v.id === 'irDrop'
                        ? 'is-active-copper'
                        : 'is-active-silicon'
                      : ''
                  }`}
                  onClick={() => onUpdateDie({ viewMode: v.id })}
                >
                  {v.label}
                </button>
              ))}
            </div>

            <span className="dock-divider" aria-hidden="true" />

            <div className="dock-field" style={{ minWidth: 116 }}>
              <div className="dock-field-head">
                <label htmlFor="slider-die-clock" className="dock-label">
                  Clock
                </label>
                <span className="dock-readout copper">{state.die.clockGhz.toFixed(1)} GHz</span>
              </div>
              <input
                id="slider-die-clock"
                className="tactile-slider"
                type="range"
                min="0.6"
                max="5.0"
                step="0.1"
                value={state.die.clockGhz}
                onChange={(e) => onUpdateDie({ clockGhz: parseFloat(e.target.value) })}
              />
            </div>

            <button
              id="btn-die-pdn"
              type="button"
              className={`dock-action-btn ${state.die.pdnLevel === 'reinforced' ? 'is-active' : ''}`}
              onClick={() =>
                onUpdateDie({
                  pdnLevel: state.die.pdnLevel === 'reinforced' ? 'standard' : 'reinforced',
                })
              }
              title="Toggle Reinforced Metal 5 PDN power straps to reduce IR voltage drop"
            >
              <Shield size={13} />
              <span>{state.die.pdnLevel === 'reinforced' ? 'PDN 2×' : 'PDN 1×'}</span>
            </button>

            <span className="dock-divider" aria-hidden="true" />

            <div className="dock-stat">
              <span className="dock-stat-value">
                {dieMetrics.irDropMv} mV · {Math.round(dieMetrics.peakTempC)}°C
              </span>
              <span className="dock-stat-label">{Math.round(dieMetrics.totalPowerW)} W · Vcore {dieMetrics.vCore.toFixed(2)}V</span>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
