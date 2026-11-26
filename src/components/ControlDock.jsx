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
  Plus,
  Minus,
} from 'lucide-react';
import { FAB_STAGES } from '../data/chapters';

const DRIVE_CYCLE = { 1: 2, 2: 4, 4: 1 };

export function ControlDock({
  uiMode = 'focus',
  focusControls = null,
  highlightControl = null,
  hiddenForTour = false,
  showAllControls = false,
  onToggleShowAllControls,
  chapter,
  state,
  mosfetPhysics,
  cmosSolved,
  rtlSynth,
  timingSolved,
  sramSolved,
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
  onUpdateSram,
  onUpdateDie,
}) {
  const isFocus = uiMode === 'focus' && !showAllControls && Array.isArray(focusControls);
  const focusTone = uiMode === 'focus';
  const focusSet = isFocus ? new Set(focusControls) : null;
  const has = (key) => !focusSet || focusSet.has(key);
  const hl = (id) => (highlightControl === id ? 'is-spotlight-pulse' : '');
  const canRevealMore = uiMode === 'focus' && Array.isArray(focusControls);

  const FAB_FOCUS_LABELS = ['Wafer', 'Wells', 'UV Light', 'Gates', 'Pins', 'Copper'];
  const RTL_USED_INPUTS = {
    half_adder: ['a', 'b'],
    mux2: ['a', 'b', 'sel'],
    full_adder: ['a', 'b', 'c'],
    pipelined_alu: ['a', 'b', 'c', 'sel'],
  };
  const visibleRtlInputs = isFocus
    ? RTL_USED_INPUTS[state.rtl.templateId] || ['a', 'b', 'c', 'sel']
    : ['a', 'b', 'c', 'sel'];

  const mosfetPlainStatus =
    mosfetPhysics.region === 'Cutoff'
      ? 'Switch OFF'
      : mosfetPhysics.region === 'Linear'
        ? 'Switch ON · Flowing'
        : 'Switch ON · Full Flow';

  return (
    <div className={`dock-stack ${hiddenForTour ? 'is-tour-hidden' : ''}`}>
      {/* Progressive Secondary Sizing Strip (ONLY shown on demand / W-L, PVT, Skew & Jitter labs) */}
      {chapter === 'mosfet' && sizingExpanded && (
        <div id="mosfet-sizing-strip" className="control-subdock glass-surface">
          <div id="field-mosfet-w" className={`dock-field ${hl('field-mosfet-w')}`} style={{ minWidth: 132 }}>
            <div className="dock-field-head">
              <label htmlFor="slider-mosfet-w" className="dock-label">
                {focusTone ? 'Channel Width' : 'Width (W)'}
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

          <div id="field-mosfet-l" className={`dock-field ${hl('field-mosfet-l')}`} style={{ minWidth: 122 }}>
            <div className="dock-field-head">
              <label htmlFor="slider-mosfet-l" className="dock-label">
                {focusTone ? 'Gate Length' : 'Length (L)'}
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

          <div className="seg-group" role="group" aria-label="Temperature and factory silicon speed">
            {[
              { id: 'tt', focus: 'Normal', pro: 'TT' },
              { id: 'ss', focus: 'Hot · Slow', pro: 'SS' },
              { id: 'ff', focus: 'Cold · Fast', pro: 'FF' },
            ].map((c) => (
              <button
                key={c.id}
                id={`btn-mosfet-corner-${c.id}`}
                type="button"
                className={`seg-btn ${state.mosfet.corner === c.id ? 'is-active' : ''} ${hl(`btn-mosfet-corner-${c.id}`)}`}
                onClick={() => onUpdateMosfet({ corner: c.id })}
                title={`${c.pro}: ${c.focus}`}
              >
                {focusTone ? c.focus : c.pro}
              </button>
            ))}
          </div>

          <span className="dock-divider" aria-hidden="true" />

          <div className="dock-stat">
            <span className="dock-stat-value">
              {Math.round(mosfetPhysics.dibl_mV)} mV · {Math.round(mosfetPhysics.subthresholdSlope_mVdec)} mV/dec
            </span>
            <span className="dock-stat-label">
              {focusTone ? 'Barrier Tug · Leakage Slope' : 'DIBL · Subth Slope'}
            </span>
          </div>
        </div>
      )}

      {chapter === 'cmos' && sizingExpanded && (
        <div id="cmos-sizing-strip" className="control-subdock glass-surface">
          <div id="field-cmos-wp" className={`dock-field ${hl('field-cmos-wp')}`} style={{ minWidth: 128 }}>
            <div className="dock-field-head">
              <label htmlFor="slider-cmos-wp" className="dock-label">
                {focusTone ? 'Top Switch (Wp)' : 'PMOS Wp'}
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

          <div id="field-cmos-wn" className={`dock-field ${hl('field-cmos-wn')}`} style={{ minWidth: 128 }}>
            <div className="dock-field-head">
              <label htmlFor="slider-cmos-wn" className="dock-label">
                {focusTone ? 'Bottom Switch (Wn)' : 'NMOS Wn'}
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

          <div id="field-cmos-cl" className={`dock-field ${hl('field-cmos-cl')}`} style={{ minWidth: 112 }}>
            <div className="dock-field-head">
              <label htmlFor="slider-cmos-cl" className="dock-label">
                {focusTone ? 'Wire Weight' : 'Load CL'}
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
              {Math.round(cmosSolved.tpAvg_ps)} ps · {Math.round(cmosSolved.switchingEnergy_fJ)} fJ
            </span>
            <span className="dock-stat-label">
              {focusTone
                ? `Speed · Energy · Cushion ${Math.min(cmosSolved.nmL_V, cmosSolved.nmH_V).toFixed(2)}V`
                : `Delay · Energy · NM ${Math.min(cmosSolved.nmL_V, cmosSolved.nmH_V).toFixed(2)}V`}
            </span>
          </div>
        </div>
      )}

      {chapter === 'timing' && sizingExpanded && (
        <div id="timing-clock-strip" className="control-subdock glass-surface">
          <div id="field-sta-period" className={`dock-field ${hl('field-sta-period')}`} style={{ minWidth: 124 }}>
            <div className="dock-field-head">
              <label htmlFor="slider-sta-period" className="dock-label">
                {focusTone ? 'Clock Pace' : 'Period Tclk'}
              </label>
              <span className="dock-readout silicon">{state.timing.clockPeriodPs} ps</span>
            </div>
            <input
              id="slider-sta-period"
              className="tactile-slider"
              type="range"
              min="1050"
              max="1800"
              step="10"
              value={state.timing.clockPeriodPs}
              onChange={(e) => onUpdateTiming({ clockPeriodPs: parseInt(e.target.value, 10) })}
            />
          </div>

          <div id="field-sta-skew" className={`dock-field ${hl('field-sta-skew')}`} style={{ minWidth: 124 }}>
            <div className="dock-field-head">
              <label htmlFor="slider-sta-skew" className="dock-label">
                {focusTone ? 'Clock Detour' : 'Clock Skew'}
              </label>
              <span
                className={`dock-readout ${state.timing.clockSkewPs >= 0 ? 'copper' : 'silicon'}`}
              >
                {state.timing.clockSkewPs >= 0 ? '+' : ''}
                {state.timing.clockSkewPs} ps
              </span>
            </div>
            <input
              id="slider-sta-skew"
              className="tactile-slider"
              type="range"
              min="-150"
              max="240"
              step="10"
              value={state.timing.clockSkewPs}
              onChange={(e) => onUpdateTiming({ clockSkewPs: parseInt(e.target.value, 10) })}
            />
          </div>

          <div id="field-sta-jitter" className={`dock-field ${hl('field-sta-jitter')}`} style={{ minWidth: 112 }}>
            <div className="dock-field-head">
              <label htmlFor="slider-sta-jitter" className="dock-label">
                {focusTone ? 'Clock Wobble' : 'PLL Jitter'}
              </label>
              <span className="dock-readout">{state.timing.clockJitterPs || 0} ps</span>
            </div>
            <input
              id="slider-sta-jitter"
              className="tactile-slider"
              type="range"
              min="0"
              max="120"
              step="10"
              value={state.timing.clockJitterPs || 0}
              onChange={(e) => onUpdateTiming({ clockJitterPs: parseInt(e.target.value, 10) })}
            />
          </div>

          <span className="dock-divider" aria-hidden="true" />

          <button
            id="btn-sta-fastpath"
            type="button"
            className={`dock-action-btn ${state.timing.fastPathMode ? 'is-active' : ''} ${hl('btn-sta-fastpath')}`}
            onClick={() => onUpdateTiming({ fastPathMode: !state.timing.fastPathMode })}
            title="Toggle Short/Fast Path mode to stress Hold violations"
          >
            <Zap size={13} />
            <span>{focusTone ? 'Short Race' : 'Fast-Path'}</span>
          </button>
        </div>
      )}

      {/* Primary Slim Hardware Dock (Progressively Disclosed in Focus Mode!) */}
      <section
        id="control-dock"
        className={`control-dock glass-surface ${isFocus ? 'is-focus-dock' : ''}`}
        aria-label="Simulation controls"
      >
        {chapter === 'mosfet' && (
          <>
            {has('polarity') && (
              <>
                <div className="seg-group" role="group" aria-label="Transistor polarity">
                  <button
                    id="btn-mosfet-nmos"
                    type="button"
                    className={`seg-btn ${state.mosfet.polarity === 'nmos' ? 'is-active-silicon' : ''}`}
                    onClick={() => onUpdateMosfet({ polarity: 'nmos' })}
                    title="NMOS switch: turns ON when Gate Voltage is HIGH (carries negative electrons)"
                  >
                    NMOS
                  </button>
                  <button
                    id="btn-mosfet-pmos"
                    type="button"
                    className={`seg-btn ${state.mosfet.polarity === 'pmos' ? 'is-active-copper' : ''} ${hl('btn-mosfet-pmos')}`}
                    onClick={() => onUpdateMosfet({ polarity: 'pmos' })}
                    title="PMOS switch: turns ON when Gate Voltage is LOW (carries positive holes)"
                  >
                    PMOS
                  </button>
                </div>
                <span className="dock-divider" aria-hidden="true" />
              </>
            )}

            {has('vGate') && (
              <div
                id="field-vgate"
                className={`dock-field ${hl('field-vgate')}`}
                style={isFocus && !has('vDrain') ? { minWidth: 210 } : undefined}
                title="The electrical 'faucet handle' — raise Gate Voltage past ~0.6 V (NMOS) to open the switch"
              >
                <div className="dock-field-head">
                  <label htmlFor="slider-vgate" className="dock-label">
                    {isFocus ? 'Gate Voltage (Valve)' : 'Gate Voltage'}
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
            )}

            {has('vDrain') && (
              <div
                id="field-vdrain"
                className={`dock-field ${hl('field-vdrain')}`}
                title="The electrical pressure pulling electrons from Source across the channel to Drain"
              >
                <div className="dock-field-head">
                  <label htmlFor="slider-vdrain" className="dock-label">
                    {isFocus ? 'Drain Voltage (Push)' : 'Drain Voltage'}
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
            )}

            <span className="dock-divider" aria-hidden="true" />

            <div
              className="dock-stat"
              title="Live Drain Current in milliamps (mA) and current operating mode (Cutoff = OFF, Linear = Resistor, Saturation = Full Flow)"
            >
              <span
                className="dock-stat-value"
                style={{
                  color:
                    mosfetPhysics.region === 'Cutoff'
                      ? 'var(--text-secondary)'
                      : 'var(--accent-silicon)',
                }}
              >
                {isFocus
                  ? mosfetPhysics.ids_mA < 0.01
                    ? 'No Flow'
                    : `Flow · ${mosfetPhysics.ids_mA.toFixed(2)} mA`
                  : `${mosfetPhysics.ids_mA < 0.01 ? '0.00' : mosfetPhysics.ids_mA.toFixed(2)} mA`}
              </span>
              <span className="dock-stat-label">
                {isFocus ? mosfetPlainStatus : mosfetPhysics.region}
              </span>
            </div>

            {has('sizing') && (
              <button
                id="btn-toggle-sizing"
                type="button"
                className={`dock-action-btn ${sizingExpanded ? 'is-active' : ''} ${hl('btn-toggle-sizing')}`}
                onClick={onToggleSizing}
                title="Change physical transistor size (Width W, Length L) and test Hot/Slow (SS) vs Cold/Fast (FF) silicon"
              >
                <Sliders size={13} strokeWidth={1.9} />
                <span>{isFocus ? 'Size & Temp' : 'W/L · PVT'}</span>
              </button>
            )}

            {has('probe') && (
              <button
                id="btn-toggle-probe"
                type="button"
                className={`dock-action-btn ${probeOpen ? 'is-active' : ''} ${hl('btn-toggle-probe')}`}
                onClick={onToggleProbe}
                title="Open live I–V & Subthreshold Oscilloscope to watch current curves bend in real time (W)"
              >
                <Activity size={14} strokeWidth={1.9} />
                <span>{isFocus ? 'Graph' : 'I–V'}</span>
              </button>
            )}
          </>
        )}

        {chapter === 'cmos' && (
          <>
            {has('gateType') && (
              <>
                <div className="seg-group" role="group" aria-label="CMOS gate type">
                  {[
                    { id: 'inv', label: 'INV', tip: 'Inverter (NOT gate): flips 0 → 1 and 1 → 0' },
                    { id: 'nand', label: 'NAND2', tip: 'NAND gate: outputs 0 only when BOTH A and B are 1' },
                    { id: 'nor', label: 'NOR2', tip: 'NOR gate: outputs 1 only when BOTH A and B are 0' },
                  ].map((g) => (
                    <button
                      key={g.id}
                      id={`btn-cmos-${g.id}`}
                      type="button"
                      className={`seg-btn ${state.cmos.gateType === g.id ? 'is-active' : ''} ${hl(`btn-cmos-${g.id}`)}`}
                      onClick={() => onUpdateCmos({ gateType: g.id })}
                      title={g.tip}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
                <span className="dock-divider" aria-hidden="true" />
              </>
            )}

            {has('inputA') && (
              <button
                id="btn-cmos-input-a"
                type="button"
                className={`logic-toggle ${state.cmos.inputA ? 'is-high' : ''} ${hl('btn-cmos-input-a')}`}
                onClick={() => onUpdateCmos({ inputA: state.cmos.inputA ? 0 : 1 })}
                title="Flip binary Input A between 0 (0V) and 1 (1.8V)"
              >
                <span>{isFocus ? 'Input A' : 'A'}</span>
                <span className="logic-bit">{state.cmos.inputA}</span>
              </button>
            )}

            {has('inputB') && state.cmos.gateType !== 'inv' && (
              <button
                id="btn-cmos-input-b"
                type="button"
                className={`logic-toggle ${state.cmos.inputB ? 'is-high' : ''} ${hl('btn-cmos-input-b')}`}
                onClick={() => onUpdateCmos({ inputB: state.cmos.inputB ? 0 : 1 })}
                title="Flip binary Input B between 0 (0V) and 1 (1.8V)"
              >
                <span>{isFocus ? 'Input B' : 'B'}</span>
                <span className="logic-bit">{state.cmos.inputB}</span>
              </button>
            )}

            <span className="dock-divider" aria-hidden="true" />

            <div
              className="dock-stat"
              title="Live output logic bit, voltage, and switch state"
            >
              <span
                className="dock-stat-value"
                style={{
                  color: cmosSolved.output ? 'var(--accent-copper)' : 'var(--accent-silicon)',
                }}
              >
                OUT {cmosSolved.output} · {cmosSolved.vOut.toFixed(1)}V
              </span>
              <span className="dock-stat-label">
                {isFocus
                  ? has('sizing')
                    ? `Rise/Fall ${cmosSolved.skewRatio.toFixed(2)}×`
                    : cmosSolved.output
                      ? 'Top Switch ON · Power'
                      : 'Bottom Switch ON · Ground'
                  : `Skew ${cmosSolved.skewRatio.toFixed(2)}×`}
              </span>
            </div>

            {has('sizing') && (
              <button
                id="btn-cmos-sizing"
                type="button"
                className={`dock-action-btn ${sizingExpanded ? 'is-active' : ''} ${hl('btn-cmos-sizing')}`}
                onClick={onToggleSizing}
                title="Physically widen PMOS and NMOS transistors in 3D and adjust downstream wire load capacitance"
              >
                <Sliders size={13} />
                <span>Size</span>
              </button>
            )}

            {has('slowMo') && (
              <button
                id="btn-cmos-slowmo"
                type="button"
                className={`dock-action-btn ${state.cmos.slowMo ? 'is-active' : ''} ${hl('btn-cmos-slowmo')}`}
                onClick={() => onUpdateCmos({ slowMo: !state.cmos.slowMo })}
                title="Slow-Mo 0.2x switching inspection to watch electrons charge or discharge the output"
              >
                <Clock size={14} strokeWidth={1.9} />
                <span>{isFocus ? 'Slow-Mo' : '0.2×'}</span>
              </button>
            )}

            {has('probe') && (
              <button
                id="btn-toggle-vtc"
                type="button"
                className={`dock-action-btn ${probeOpen ? 'is-active' : ''} ${hl('btn-toggle-vtc')}`}
                onClick={onToggleProbe}
                title="Open live Transient & Noise Margin Oscilloscope (W)"
              >
                <Activity size={14} strokeWidth={1.9} />
                <span>Wave</span>
              </button>
            )}
          </>
        )}

        {chapter === 'fab' && (
          <>
            {has('play') && (
              <>
                <button
                  id="btn-fab-play"
                  type="button"
                  className={`dock-action-btn ${fabPlaying ? 'is-active' : ''} ${hl('btn-fab-play')}`}
                  onClick={onToggleFabPlay}
                  title="Auto-play all 6 microchip factory fabrication steps in sequence"
                >
                  {fabPlaying ? <Pause size={14} /> : <Play size={14} />}
                  <span>{fabPlaying ? 'Pause' : isFocus ? 'Play Steps' : 'Play Fab'}</span>
                </button>
                <span className="dock-divider" aria-hidden="true" />
              </>
            )}

            {has('stages') && (
              <div className="fab-steps-row" role="group" aria-label="Fabrication stages">
                {FAB_STAGES.map((st) => (
                  <button
                    key={st.step}
                    id={`btn-fab-stage-${st.step}`}
                    type="button"
                    className={`fab-step-btn ${state.fab.step === st.step ? 'is-active' : ''} ${
                      st.step <= state.fab.step ? 'is-reached' : ''
                    } ${hl(`btn-fab-stage-${st.step}`)}`}
                    onClick={() => onUpdateFab({ step: st.step }, true)}
                    title={`Factory Step ${st.step + 1}: ${st.title}`}
                  >
                    <span>{isFocus ? FAB_FOCUS_LABELS[st.step] || st.short : st.short}</span>
                    <span className="fab-step-bar" />
                  </button>
                ))}
              </div>
            )}

            {has('maskEditor') && (
              <>
                <span className="dock-divider" aria-hidden="true" />
                <button
                  id="btn-toggle-mask-editor"
                  type="button"
                  className={`dock-action-btn ${maskEditorOpen ? 'is-active' : ''} ${hl('btn-toggle-mask-editor')}`}
                  onClick={onToggleMaskEditor}
                  title="Open the 2D Mask Blueprint Painter to draw real silicon layers and fix factory DRC/LVS rules"
                >
                  <PenTool size={14} strokeWidth={1.9} />
                  <span>Edit Mask</span>
                </button>
              </>
            )}

            {has('eda') && isFocus && (
              <button
                id="btn-fab-open-eda"
                type="button"
                className={`dock-action-btn ${hl('btn-fab-open-eda')}`}
                onClick={onOpenEda}
                title="Inspect live DRC, Graph LVS, and extracted SPICE / Magic blueprints"
              >
                <Code2 size={14} />
                <span>Inspect Blueprints</span>
              </button>
            )}
          </>
        )}

        {chapter === 'rtl' && (
          <>
            {has('inputs') &&
              visibleRtlInputs.map((sig) => (
                <button
                  key={sig}
                  id={`btn-rtl-in-${sig}`}
                  type="button"
                  className={`logic-toggle ${state.rtl.inputs[sig] ? 'is-high' : ''} ${hl(`btn-rtl-in-${sig}`)}`}
                  onClick={() =>
                    onUpdateRtl({
                      inputs: { ...state.rtl.inputs, [sig]: state.rtl.inputs[sig] ? 0 : 1 },
                    })
                  }
                  title={`Flip binary input wire ${sig.toUpperCase()} between 0 and 1`}
                >
                  <span style={{ textTransform: 'uppercase' }}>{sig}</span>
                  <span className="logic-bit">{state.rtl.inputs[sig]}</span>
                </button>
              ))}

            {has('clock') && rtlSynth.hasSequential && (
              <>
                <span className="dock-divider" aria-hidden="true" />
                <button
                  id="btn-rtl-pulse-clk"
                  type="button"
                  className={`dock-action-btn is-active ${hl('btn-rtl-pulse-clk')}`}
                  onClick={onPulseRtlClock}
                  title="Send one rising clock tick so the D-Flip-Flop (DFF) captures and saves the current value"
                >
                  <Zap size={13} />
                  <span>Pulse CLK</span>
                </button>
              </>
            )}

            <span className="dock-divider" aria-hidden="true" />

            <div
              className="dock-stat"
              title="Physical SkyWater 130nm logic blocks generated from your Verilog code, pipeline depth, and silicon area"
            >
              <span className="dock-stat-value">
                {isFocus
                  ? `${rtlSynth.gateCount} Logic Block${rtlSynth.gateCount === 1 ? '' : 's'}`
                  : `${rtlSynth.gateCount} Cells · Depth ${rtlSynth.maxDepth}`}
              </span>
              <span className="dock-stat-label">
                {isFocus
                  ? `${rtlSynth.maxDepth} Stage${rtlSynth.maxDepth === 1 ? '' : 's'} Deep`
                  : `${rtlSynth.totalAreaUm2.toFixed(1)} µm² sky130`}
              </span>
            </div>

            {has('probe') && (
              <button
                id="btn-toggle-rtl-wave"
                type="button"
                className={`dock-action-btn ${probeOpen ? 'is-active' : ''} ${hl('btn-toggle-rtl-wave')}`}
                onClick={onToggleProbe}
                title="Open GTKWave Digital VCD Waveform to see every wire over clock ticks (W)"
              >
                <Activity size={14} strokeWidth={1.9} />
                <span>Wave</span>
              </button>
            )}

            {has('eda') && (
              <button
                id="btn-rtl-edit-verilog"
                type="button"
                className={`dock-action-btn ${hl('btn-rtl-edit-verilog')}`}
                onClick={onOpenEda}
                title="Open live Verilog Code Editor & Automated Testbench Verification Table (E)"
              >
                <Code2 size={14} />
                <span>Verilog</span>
              </button>
            )}
          </>
        )}

        {chapter === 'timing' && (
          <>
            {has('drives') && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }} role="group" aria-label="Gate drive sizing">
                {['U1', 'U2', 'U3', 'U4'].map((lbl, idx) => {
                  const drv = state.timing.drives[idx] || 1;
                  return (
                    <button
                      key={lbl}
                      id={`btn-sta-drive-${idx}`}
                      type="button"
                      className={`drive-pill mono ${drv === 4 ? 'is-x4' : drv === 2 ? 'is-x2' : ''} ${hl(`btn-sta-drive-${idx}`)}`}
                      onClick={() => {
                        const nextDrives = state.timing.drives.slice();
                        nextDrives[idx] = DRIVE_CYCLE[drv] || 1;
                        onUpdateTiming({ drives: nextDrives });
                      }}
                      title={`Click to make logic stage ${lbl} physically stronger & faster (×1 → ×2 → ×4)`}
                    >
                      <span>{isFocus ? `G${idx + 1}` : lbl}</span>
                      <strong>×{drv}</strong>
                    </button>
                  );
                })}
              </div>
            )}

            {has('holdBuf') && (
              <>
                <span className="dock-divider" aria-hidden="true" />
                <button
                  id="btn-sta-hold-buf"
                  type="button"
                  className={`dock-action-btn ${state.timing.holdBuffers > 0 ? 'is-active' : ''} ${hl('btn-sta-hold-buf')}`}
                  onClick={() =>
                    onUpdateTiming({ holdBuffers: (state.timing.holdBuffers + 1) % 3 })
                  }
                  title="Add slow Hold-Fix delay buffers to stop fast signals from arriving too early"
                >
                  <span>{isFocus ? `Delay Pad: ${state.timing.holdBuffers}` : `Hold Buf: ${state.timing.holdBuffers}`}</span>
                </button>
              </>
            )}

            {has('corner') && (
              <div className="seg-group" role="group" aria-label="Timing corner">
                {[
                  { id: 'ss', focus: 'Hot', tip: 'Slow-Hot corner (100°C, 1.6V) — worst case for Setup violations' },
                  { id: 'tt', focus: 'Norm', tip: 'Typical room-temperature silicon (25°C, 1.8V)' },
                  { id: 'ff', focus: 'Cold', tip: 'Fast-Cold corner (-40°C, 1.95V) — worst case for Hold violations' },
                ].map((c) => (
                  <button
                    key={c.id}
                    id={`btn-sta-corner-${c.id}`}
                    type="button"
                    className={`seg-btn ${state.timing.corner === c.id ? 'is-active' : ''} ${hl(`btn-sta-corner-${c.id}`)}`}
                    onClick={() => onUpdateTiming({ corner: c.id })}
                    title={c.tip}
                  >
                    {isFocus ? c.focus : c.id.toUpperCase()}
                  </button>
                ))}
              </div>
            )}

            <span className="dock-divider" aria-hidden="true" />

            <div
              className="dock-stat"
              title="Setup Slack (S) and Hold Slack (H) in picoseconds — both must be >= 0 ps for a chip to work reliably!"
            >
              <span
                className="dock-stat-value"
                style={{
                  color:
                    timingSolved.setupMet && timingSolved.holdMet
                      ? 'var(--accent-jade)'
                      : 'var(--accent-amber)',
                }}
              >
                {isFocus
                  ? timingSolved.setupMet && timingSolved.holdMet
                    ? 'On Time'
                    : timingSolved.holdViol
                      ? 'Too Early (Hold)'
                      : 'Too Late (Setup)'
                  : `S:${timingSolved.setupSlackPs >= 0 ? '+' : ''}${timingSolved.setupSlackPs} · H:${timingSolved.holdSlackPs >= 0 ? '+' : ''}${timingSolved.holdSlackPs} ps`}
              </span>
              <span className="dock-stat-label">
                {isFocus
                  ? timingSolved.holdViol
                    ? `Hold Margin ${timingSolved.holdSlackPs >= 0 ? '+' : ''}${timingSolved.holdSlackPs} ps`
                    : `Margin ${timingSolved.setupSlackPs >= 0 ? '+' : ''}${timingSolved.setupSlackPs} ps`
                  : `Tclk ${state.timing.clockPeriodPs}ps · ${timingSolved.totalAreaUm2.toFixed(0)}µm²`}
              </span>
            </div>

            {has('clockPanel') && (
              <button
                id="btn-sta-timing-strip"
                type="button"
                className={`dock-action-btn ${sizingExpanded ? 'is-active' : ''} ${hl('btn-sta-timing-strip')}`}
                onClick={onToggleSizing}
                title="Adjust Clock Period, Useful Clock Skew serpentine coil, PLL Jitter, and Fast-Path mode"
              >
                <Sliders size={13} strokeWidth={1.9} />
                <span>{isFocus ? 'Clock Detour' : 'Skew'}</span>
              </button>
            )}

            {has('probe') && (
              <button
                id="btn-toggle-timing-wave"
                type="button"
                className={`dock-action-btn ${probeOpen ? 'is-active' : ''} ${hl('btn-toggle-timing-wave')}`}
                onClick={onToggleProbe}
                title="Open OpenSTA Setup & Hold Launch-to-Capture Timing Diagram (W)"
              >
                <Activity size={14} strokeWidth={1.9} />
                <span>Wave</span>
              </button>
            )}

            {has('eda') && isFocus && (
              <button
                id="btn-sta-open-eda"
                type="button"
                className={`dock-action-btn ${hl('btn-sta-open-eda')}`}
                onClick={onOpenEda}
                title="Inspect your OpenSTA timing report and .sdc constraints file"
              >
                <Code2 size={14} />
                <span>Inspect Blueprints</span>
              </button>
            )}
          </>
        )}

        {chapter === 'sram' && sramSolved && (
          <>
            {has('op') && (
              <div className="seg-group" role="group" aria-label="6T SRAM operating mode">
                {[
                  { id: 'hold', label: 'HOLD', tip: 'Hold mode: Wordline OFF, memory cell safely retains its stored bit' },
                  { id: 'read', label: 'READ', tip: 'Read mode: Wordline ON, bitlines sense the stored bit (watch for Read Upset if CR is too small!)' },
                  { id: 'write', label: 'WRITE', tip: 'Write mode: Bitlines overpower the cell to flip its stored bit (fails if PR is too large!)' },
                ].map((m) => (
                  <button
                    key={m.id}
                    id={`btn-sram-op-${m.id}`}
                    type="button"
                    className={`seg-btn ${
                      state.sram.op === m.id
                        ? m.id === 'write'
                          ? 'is-active-copper'
                          : m.id === 'read'
                            ? 'is-active-silicon'
                            : 'is-active'
                        : ''
                    } ${hl(`btn-sram-op-${m.id}`)}`}
                    onClick={() => onUpdateSram({ op: m.id })}
                    title={m.tip}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}

            {has('storedBit') && (
              <button
                id="btn-sram-bit"
                type="button"
                className={`logic-toggle ${state.sram.storedBit ? 'is-high' : ''} ${hl('btn-sram-bit')}`}
                onClick={() => onUpdateSram({ storedBit: state.sram.storedBit ? 0 : 1 })}
                title="Flip the binary bit stored inside this 6-transistor memory cell (Q = 0 or 1)"
              >
                <span>{isFocus ? 'Bit Q' : 'Q'}</span>
                <span className="logic-bit">{state.sram.storedBit}</span>
              </button>
            )}

            {(has('cr') || has('pr')) && <span className="dock-divider" aria-hidden="true" />}

            {has('cr') && (
              <div
                id="field-sram-cr"
                className={`dock-field ${hl('field-sram-cr')}`}
                style={{ minWidth: 118 }}
                title="Cell Ratio (Pull-Down / Access width): higher CR prevents accidental Read Upsets"
              >
                <div className="dock-field-head">
                  <label htmlFor="slider-sram-cr" className="dock-label">
                    {isFocus ? 'Read Guard (CR)' : 'Cell Ratio (CR)'}
                  </label>
                  <span className="dock-readout silicon">{state.sram.cellRatio.toFixed(2)}×</span>
                </div>
                <input
                  id="slider-sram-cr"
                  className="tactile-slider"
                  type="range"
                  min="0.8"
                  max="2.4"
                  step="0.05"
                  value={state.sram.cellRatio}
                  onChange={(e) => onUpdateSram({ cellRatio: parseFloat(e.target.value) })}
                />
              </div>
            )}

            {has('pr') && (
              <div
                id="field-sram-pr"
                className={`dock-field ${hl('field-sram-pr')}`}
                style={{ minWidth: 118 }}
                title="Pull-Up Ratio (PMOS / Access width): lower PR makes it easier to Write a new bit into the cell"
              >
                <div className="dock-field-head">
                  <label htmlFor="slider-sram-pr" className="dock-label">
                    {isFocus ? 'Write Ease (PR)' : 'Pull-Up (PR)'}
                  </label>
                  <span className="dock-readout copper">{state.sram.pullUpRatio.toFixed(2)}×</span>
                </div>
                <input
                  id="slider-sram-pr"
                  className="tactile-slider"
                  type="range"
                  min="0.5"
                  max="1.6"
                  step="0.05"
                  value={state.sram.pullUpRatio}
                  onChange={(e) => onUpdateSram({ pullUpRatio: parseFloat(e.target.value) })}
                />
              </div>
            )}

            {has('corner') && (
              <div className="seg-group" role="group" aria-label="SRAM PVT corner">
                {[
                  { id: 'tt', focus: 'Norm' },
                  { id: 'ss', focus: 'Hot' },
                  { id: 'ff', focus: 'Cold' },
                ].map((c) => (
                  <button
                    key={c.id}
                    id={`btn-sram-corner-${c.id}`}
                    type="button"
                    className={`seg-btn ${state.sram.corner === c.id ? 'is-active' : ''} ${hl(`btn-sram-corner-${c.id}`)}`}
                    onClick={() => onUpdateSram({ corner: c.id })}
                    title={`Test 6T SRAM stability at ${c.id.toUpperCase()} factory & temperature corner`}
                  >
                    {isFocus ? c.focus : c.id.toUpperCase()}
                  </button>
                ))}
              </div>
            )}

            <span className="dock-divider" aria-hidden="true" />

            <div
              className="dock-stat"
              title="Read Static Noise Margin (R) and Write Margin (W) in millivolts — larger values mean rock-solid memory!"
            >
              <span
                className="dock-stat-value"
                style={{
                  color:
                    !sramSolved.readUpset && !sramSolved.writeFailed
                      ? 'var(--accent-jade)'
                      : 'var(--accent-amber)',
                }}
              >
                {isFocus
                  ? sramSolved.readUpset
                    ? 'Read Upset'
                    : sramSolved.writeFailed
                      ? 'Write Blocked'
                      : 'Bit Safe'
                  : `R:${Math.round(sramSolved.readSnm_mV)} · W:${Math.round(sramSolved.writeMargin_mV)} mV`}
              </span>
              <span className="dock-stat-label">
                {isFocus
                  ? state.sram.op === 'write'
                    ? `Write Margin ${Math.round(sramSolved.writeMargin_mV)} mV`
                    : `Read Cushion ${Math.round(sramSolved.readSnm_mV)} mV`
                  : `Area ${sramSolved.cellAreaUm2.toFixed(2)} µm² · ${
                      sramSolved.readUpset ? 'READ UPSET' : sramSolved.writeFailed ? 'WRITE FAIL' : 'STABLE'
                    }`}
              </span>
            </div>

            {has('probe') && (
              <button
                id="btn-toggle-sram-eye"
                type="button"
                className={`dock-action-btn ${probeOpen ? 'is-active' : ''} ${hl('btn-toggle-sram-eye')}`}
                onClick={onToggleProbe}
                title="Toggle 6T SRAM Butterfly SNM Oscilloscope (W)"
              >
                <Activity size={14} strokeWidth={1.9} />
                <span>Butterfly</span>
              </button>
            )}

            {has('eda') && isFocus && (
              <button
                id="btn-sram-open-eda"
                type="button"
                className={`dock-action-btn ${hl('btn-sram-open-eda')}`}
                onClick={onOpenEda}
                title="Inspect your 6T SRAM SPICE netlist blueprint"
              >
                <Code2 size={14} />
                <span>Inspect Blueprints</span>
              </button>
            )}
          </>
        )}

        {chapter === 'die' && (
          <>
            {has('explode') && (
              <div id="field-die-explode" className={`dock-field ${hl('field-die-explode')}`} style={{ minWidth: 128 }}>
                <div className="dock-field-head">
                  <label htmlFor="slider-die-explode" className="dock-label">
                    {isFocus ? 'Separate Layers' : 'Explode'}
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
            )}

            {has('viewMode') && (
              <>
                <span className="dock-divider" aria-hidden="true" />
                <div className="seg-group" role="group" aria-label="Die view mode">
                  {[
                    { id: 'silicon', label: 'Silicon', focus: 'Silicon' },
                    { id: 'signals', label: 'Signals', focus: 'Signals' },
                    { id: 'irDrop', label: 'IR Drop', focus: 'Voltage Sag' },
                    { id: 'thermal', label: 'Thermal', focus: 'Heat' },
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
                      } ${hl(`btn-die-view-${v.id}`)}`}
                      onClick={() => onUpdateDie({ viewMode: v.id })}
                    >
                      {isFocus ? v.focus : v.label}
                    </button>
                  ))}
                </div>
              </>
            )}

            {has('clock') && (
              <>
                <span className="dock-divider" aria-hidden="true" />
                <div id="field-die-clock" className={`dock-field ${hl('field-die-clock')}`} style={{ minWidth: 116 }}>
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
              </>
            )}

            {has('pdn') && (
              <button
                id="btn-die-pdn"
                type="button"
                className={`dock-action-btn ${state.die.pdnLevel === 'reinforced' ? 'is-active' : ''} ${hl('btn-die-pdn')}`}
                onClick={() =>
                  onUpdateDie({
                    pdnLevel: state.die.pdnLevel === 'reinforced' ? 'standard' : 'reinforced',
                  })
                }
                title="Toggle Reinforced Metal 5 PDN power straps to reduce IR Drop & Electromigration"
              >
                <Shield size={13} />
                <span>
                  {isFocus
                    ? state.die.pdnLevel === 'reinforced'
                      ? 'Power Grid 2×'
                      : 'Power Grid 1×'
                    : state.die.pdnLevel === 'reinforced'
                      ? 'PDN 2×'
                      : 'PDN 1×'}
                </span>
              </button>
            )}

            <span className="dock-divider" aria-hidden="true" />

            <div className="dock-stat">
              <span className="dock-stat-value">
                {isFocus
                  ? `${Math.round(dieMetrics.peakTempC)}°C · ${dieMetrics.irDropMv} mV sag`
                  : `${dieMetrics.irDropMv} mV · ${dieMetrics.emDensity_mAum.toFixed(2)} mA/µm`}
              </span>
              <span className="dock-stat-label">
                {isFocus
                  ? `${Math.round(dieMetrics.totalPowerW)} W Chip Power`
                  : `${Math.round(dieMetrics.peakTempC)}°C · ${Math.round(dieMetrics.totalPowerW)}W · Vcore ${dieMetrics.vCore.toFixed(2)}V`}
              </span>
            </div>

            {has('eda') && isFocus && (
              <button
                id="btn-die-open-eda"
                type="button"
                className={`dock-action-btn ${hl('btn-die-open-eda')}`}
                onClick={onOpenEda}
                title="Open final Tapeout Audit & OpenLane 2 config.json"
              >
                <Code2 size={14} />
                <span>Tapeout Audit</span>
              </button>
            )}
          </>
        )}

        {/* Quiet "+ All Controls" / "Focus Controls" toggle in Focus Mode so curious learners are never locked out */}
        {canRevealMore && onToggleShowAllControls && (
          <>
            <span className="dock-divider" aria-hidden="true" />
            <button
              id="btn-dock-more"
              type="button"
              className={`dock-more-btn ${showAllControls ? 'is-expanded' : ''}`}
              onClick={onToggleShowAllControls}
              title={
                showAllControls
                  ? 'Hide extra knobs and show only the controls for this lesson'
                  : 'Reveal all hardware controls on this workbench'
              }
            >
              {showAllControls ? <Minus size={12} /> : <Plus size={12} />}
              <span>{showAllControls ? 'Less' : 'More'}</span>
            </button>
          </>
        )}
      </section>
    </div>
  );
}
