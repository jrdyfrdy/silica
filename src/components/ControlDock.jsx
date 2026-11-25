import { Activity, Pause, Play, PenTool, Clock } from 'lucide-react';
import { FAB_STAGES } from '../data/chapters';

export function ControlDock({
  chapter,
  state,
  mosfetPhysics,
  cmosSolved,
  dieMetrics,
  probeOpen,
  onToggleProbe,
  maskEditorOpen,
  onToggleMaskEditor,
  fabPlaying,
  onToggleFabPlay,
  onUpdateMosfet,
  onUpdateCmos,
  onUpdateFab,
  onUpdateDie,
}) {
  return (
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
              { id: 'inv', label: 'Inverter' },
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
            <span>Input A</span>
            <span className="logic-bit">{state.cmos.inputA}</span>
          </button>

          {state.cmos.gateType !== 'inv' && (
            <button
              id="btn-cmos-input-b"
              type="button"
              className={`logic-toggle ${state.cmos.inputB ? 'is-high' : ''}`}
              onClick={() => onUpdateCmos({ inputB: state.cmos.inputB ? 0 : 1 })}
            >
              <span>Input B</span>
              <span className="logic-bit">{state.cmos.inputB}</span>
            </button>
          )}

          <span className="dock-divider" aria-hidden="true" />

          <div className="dock-stat">
            <span
              className={`dock-stat-value ${cmosSolved.output ? 'copper' : 'silicon'}`}
              style={{
                color: cmosSolved.output ? 'var(--accent-copper)' : 'var(--accent-silicon)',
              }}
            >
              OUT {cmosSolved.output} · {cmosSolved.vOut.toFixed(1)}V
            </span>
            <span className="dock-stat-label">Static ~0.04 nW</span>
          </div>

          <button
            id="btn-cmos-slowmo"
            type="button"
            className={`dock-action-btn ${state.cmos.slowMo ? 'is-active' : ''}`}
            onClick={() => onUpdateCmos({ slowMo: !state.cmos.slowMo })}
            title="Slow down gate propagation & switching current burst"
          >
            <Clock size={14} strokeWidth={1.9} />
            <span>0.2×</span>
          </button>

          <button
            id="btn-toggle-vtc"
            type="button"
            className={`dock-action-btn ${probeOpen ? 'is-active' : ''}`}
            onClick={onToggleProbe}
            title="Toggle Voltage Transfer Characteristic"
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

      {chapter === 'die' && (
        <>
          <div className="dock-field">
            <div className="dock-field-head">
              <label htmlFor="slider-die-explode" className="dock-label">
                Explode Layers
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
              { id: 'thermal', label: 'Thermal' },
            ].map((v) => (
              <button
                key={v.id}
                id={`btn-die-view-${v.id}`}
                type="button"
                className={`seg-btn ${
                  state.die.viewMode === v.id
                    ? v.id === 'thermal'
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

          <div className="dock-field">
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

          <span className="dock-divider" aria-hidden="true" />

          <div className="dock-stat">
            <span className="dock-stat-value">
              {Math.round(dieMetrics.totalPowerW)} W · {Math.round(dieMetrics.peakTempC)}°C
            </span>
            <span className="dock-stat-label">Vcore {dieMetrics.vCore.toFixed(2)} V</span>
          </div>
        </>
      )}
    </section>
  );
}
