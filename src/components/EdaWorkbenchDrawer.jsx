import { useState } from 'react';
import { X, Download, Copy, Check, CheckCircle2, AlertTriangle, Terminal } from 'lucide-react';
import {
  generateCmosSpice,
  generateMagicMag,
  generateMosfetSpice,
  generateOpenLaneConfig,
  generateOpenStaReport,
  generateSdcFile,
  RTL_TEMPLATES,
} from '../engine/sky130';

function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function EdaWorkbenchDrawer({
  open,
  chapter,
  state,
  mosfetPhys,
  cmosSolved,
  maskAnalysis,
  rtlSynth,
  timingSolved,
  dieMetrics,
  completedLabCount,
  totalLabCount,
  onUpdateRtl,
  onClose,
}) {
  const [copied, setCopied] = useState(false);
  const [timingTab, setTimingTab] = useState('sta'); // 'sta' | 'sdc'

  if (!open) return null;

  let title = 'Industry EDA Workbench';
  let subtitle = 'SkyWater 130nm · sky130A';
  let exportFilename = 'silica_export.txt';
  let exportContent = '';

  if (chapter === 'mosfet') {
    title = 'ngspice · sky130_fd_pr';
    subtitle = `${state.mosfet.polarity === 'pmos' ? 'pfet_01v8' : 'nfet_01v8'} · ${(state.mosfet.corner || 'tt').toUpperCase()}`;
    exportFilename = `silica_${state.mosfet.polarity}_sky130.spice`;
    exportContent = generateMosfetSpice(state.mosfet, mosfetPhys);
  } else if (chapter === 'cmos') {
    title = 'ngspice · sky130_fd_sc_hd';
    subtitle = `${state.cmos.gateType.toUpperCase()} Standard Cell Subcircuit`;
    exportFilename = `silica_${state.cmos.gateType}_sky130.spice`;
    exportContent = generateCmosSpice(state.cmos, cmosSolved);
  } else if (chapter === 'fab') {
    title = 'Magic VLSI · DRC / LVS / PEX';
    subtitle = 'tech sky130A · 150 nm pitch';
    exportFilename = `silica_${state.fab.presetId || 'custom'}_sky130.mag`;
    exportContent = generateMagicMag(state.fab.grid, state.fab.presetId || 'custom');
  } else if (chapter === 'rtl') {
    title = 'Yosys · Verilog RTL Editor';
    subtitle = 'Live Synthesis → sky130_fd_sc_hd';
    exportFilename = `silica_${state.rtl.templateId || 'design'}.v`;
    exportContent = state.rtl.code;
  } else if (chapter === 'timing') {
    title = 'OpenSTA · Timing Sign-Off';
    subtitle = `${timingSolved.corner.cornerName} · sky130_fd_sc_hd`;
    exportFilename = timingTab === 'sdc' ? 'silica_constraints.sdc' : 'opensta_report.txt';
    exportContent = timingTab === 'sdc' ? generateSdcFile(state.timing) : generateOpenStaReport(timingSolved);
  } else {
    title = 'OpenLane 2 · GDSII Tapeout';
    subtitle = 'SkyWater 130nm · Tiny Tapeout Ready';
    exportFilename = 'config.json';
    exportContent = generateOpenLaneConfig(state.die);
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Fallback silent
    }
  };

  return (
    <aside
      id="eda-workbench-drawer"
      className="side-drawer side-drawer-right glass-surface"
      aria-label="Industry EDA Workbench"
    >
      <div className="drawer-header">
        <div>
          <div className="drawer-kicker">{subtitle}</div>
          <h2 className="drawer-title">{title}</h2>
        </div>
        <button
          id="btn-close-eda"
          type="button"
          className="mission-icon-btn"
          onClick={onClose}
          aria-label="Close EDA workbench"
        >
          <X size={15} />
        </button>
      </div>

      <div className="drawer-scroll">
        {/* MOSFET & CMOS live metrics summary */}
        {chapter === 'mosfet' && (
          <div className="eda-metrics-grid">
            <div className="eda-metric">
              <span className="eda-metric-k">W / L</span>
              <span className="eda-metric-v mono">
                {state.mosfet.widthNm}/{state.mosfet.lengthNm} nm
              </span>
            </div>
            <div className="eda-metric">
              <span className="eda-metric-k">g_m</span>
              <span className="eda-metric-v mono">{mosfetPhys.gm_mS.toFixed(2)} mS</span>
            </div>
            <div className="eda-metric">
              <span className="eda-metric-k">C_gate</span>
              <span className="eda-metric-v mono">{mosfetPhys.cGate_fF.toFixed(2)} fF</span>
            </div>
            <div className="eda-metric">
              <span className="eda-metric-k">R_on</span>
              <span className="eda-metric-v mono">
                {Number.isFinite(mosfetPhys.rOn_ohm) ? `${Math.round(mosfetPhys.rOn_ohm)} Ω` : '∞'}
              </span>
            </div>
          </div>
        )}

        {chapter === 'cmos' && (
          <div className="eda-metrics-grid">
            <div className="eda-metric">
              <span className="eda-metric-k">t_pLH / t_pHL</span>
              <span className="eda-metric-v mono">
                {Math.round(cmosSolved.tpLH_ps)} / {Math.round(cmosSolved.tpHL_ps)} ps
              </span>
            </div>
            <div className="eda-metric">
              <span className="eda-metric-k">Rise/Fall Skew</span>
              <span className="eda-metric-v mono">{cmosSolved.skewRatio.toFixed(2)}×</span>
            </div>
            <div className="eda-metric">
              <span className="eda-metric-k">V_M Threshold</span>
              <span className="eda-metric-v mono">{cmosSolved.vMid.toFixed(2)} V</span>
            </div>
            <div className="eda-metric">
              <span className="eda-metric-k">Switch Energy</span>
              <span className="eda-metric-v mono">{cmosSolved.switchingEnergy_fJ.toFixed(0)} fJ</span>
            </div>
          </div>
        )}

        {/* LAYOUT DRC + LVS + PEX Report */}
        {chapter === 'fab' && (
          <div className="eda-section-stack">
            <div className="eda-status-row">
              <span className={`drc-badge ${maskAnalysis.drcClean ? 'clean' : 'warn'}`}>
                {maskAnalysis.drcClean ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                {maskAnalysis.drcClean ? 'sky130 DRC Clean' : `${maskAnalysis.drcIssues.length} DRC Issue(s)`}
              </span>
              <span className={`drc-badge ${maskAnalysis.lvs.match ? 'clean' : 'warn'}`}>
                {maskAnalysis.lvs.match ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                {maskAnalysis.lvs.match ? 'LVS Match' : 'LVS Mismatch'}
              </span>
            </div>

            {!maskAnalysis.drcClean && (
              <div className="eda-issue-list">
                {maskAnalysis.drcIssues.slice(0, 4).map((iss, i) => (
                  <div key={i} className="eda-issue-item">
                    <span className="mono" style={{ color: 'var(--accent-amber)' }}>
                      [{iss.code}]
                    </span>{' '}
                    {iss.message}
                  </div>
                ))}
              </div>
            )}

            <div className="eda-note-line">
              <strong>LVS ({maskAnalysis.lvs.targetLabel}):</strong> {maskAnalysis.lvs.summary}
            </div>

            <div className="eda-metrics-grid">
              <div className="eda-metric">
                <span className="eda-metric-k">R_poly</span>
                <span className="eda-metric-v mono">{maskAnalysis.parasitics.rPoly_ohm} Ω</span>
              </div>
              <div className="eda-metric">
                <span className="eda-metric-k">R_metal</span>
                <span className="eda-metric-v mono">{maskAnalysis.parasitics.rMetal_ohm} Ω</span>
              </div>
              <div className="eda-metric">
                <span className="eda-metric-k">C_gate</span>
                <span className="eda-metric-v mono">{maskAnalysis.parasitics.cGate_fF} fF</span>
              </div>
              <div className="eda-metric">
                <span className="eda-metric-k">C_wire</span>
                <span className="eda-metric-v mono">{maskAnalysis.parasitics.cWire_fF} fF</span>
              </div>
            </div>
          </div>
        )}

        {/* RTL Live Editable Verilog Code + Synthesis Stats */}
        {chapter === 'rtl' && (
          <div className="eda-section-stack">
            <div className="preset-strip">
              {Object.values(RTL_TEMPLATES).map((tpl) => (
                <button
                  key={tpl.id}
                  id={`btn-rtl-tpl-${tpl.id}`}
                  type="button"
                  className={`preset-chip ${state.rtl.templateId === tpl.id ? 'is-active' : ''}`}
                  onClick={() =>
                    onUpdateRtl({ templateId: tpl.id, code: tpl.code, regState: {}, clockTick: 0 })
                  }
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            <textarea
              id="verilog-code-editor"
              className="eda-code-editor mono"
              spellCheck={false}
              value={state.rtl.code}
              onChange={(e) => onUpdateRtl({ code: e.target.value })}
            />

            {!rtlSynth.ok ? (
              <div className="eda-issue-item">
                <AlertTriangle size={12} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                {rtlSynth.parseError}
              </div>
            ) : (
              <div className="eda-metrics-grid">
                <div className="eda-metric">
                  <span className="eda-metric-k">sky130 Cells</span>
                  <span className="eda-metric-v mono">{rtlSynth.gateCount}</span>
                </div>
                <div className="eda-metric">
                  <span className="eda-metric-k">Logic Depth</span>
                  <span className="eda-metric-v mono">{rtlSynth.maxDepth} stages</span>
                </div>
                <div className="eda-metric">
                  <span className="eda-metric-k">Cell Area</span>
                  <span className="eda-metric-v mono">{rtlSynth.totalAreaUm2.toFixed(1)} µm²</span>
                </div>
                <div className="eda-metric">
                  <span className="eda-metric-k">Est. Path</span>
                  <span className="eda-metric-v mono">{rtlSynth.criticalPathPs} ps</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TIMING OpenSTA vs SDC Switcher */}
        {chapter === 'timing' && (
          <div className="eda-section-stack">
            <div className="seg-group" style={{ width: '100%', justifyContent: 'space-between' }}>
              <button
                id="btn-eda-tab-sta"
                type="button"
                className={`seg-btn ${timingTab === 'sta' ? 'is-active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => setTimingTab('sta')}
              >
                OpenSTA Report
              </button>
              <button
                id="btn-eda-tab-sdc"
                type="button"
                className={`seg-btn ${timingTab === 'sdc' ? 'is-active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => setTimingTab('sdc')}
              >
                Constraints (.sdc)
              </button>
            </div>
          </div>
        )}

        {/* TAPEOUT Scorecard & OpenLane Guide */}
        {chapter === 'die' && (
          <div className="eda-section-stack">
            <div className="eda-metrics-grid">
              <div className="eda-metric">
                <span className="eda-metric-k">PDN IR Drop</span>
                <span
                  className="eda-metric-v mono"
                  style={{ color: dieMetrics.irSignOffPass ? 'var(--accent-jade)' : 'var(--accent-amber)' }}
                >
                  {dieMetrics.irDropMv} mV
                </span>
              </div>
              <div className="eda-metric">
                <span className="eda-metric-k">Peak Temp</span>
                <span
                  className="eda-metric-v mono"
                  style={{ color: dieMetrics.thermalPass ? 'var(--accent-jade)' : 'var(--accent-amber)' }}
                >
                  {Math.round(dieMetrics.peakTempC)} °C
                </span>
              </div>
              <div className="eda-metric">
                <span className="eda-metric-k">Total Power</span>
                <span className="eda-metric-v mono">{Math.round(dieMetrics.totalPowerW)} W</span>
              </div>
              <div className="eda-metric">
                <span className="eda-metric-k">Bootcamp</span>
                <span className="eda-metric-v mono">
                  {completedLabCount}/{totalLabCount} labs
                </span>
              </div>
            </div>

            <div className="eda-note-line">
              <Terminal size={12} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              <strong>Run on Real Silicon:</strong> Export <code>.v</code>, <code>.sdc</code>, and{' '}
              <code>config.json</code> below, then run <code>openlane --pdk sky130A config.json</code> or
              submit directly to <strong>Tiny Tapeout</strong>.
            </div>
          </div>
        )}

        {/* Code Preview Block (for all non-RTL views; RTL uses the live editable textarea above) */}
        {chapter !== 'rtl' && <pre className="eda-code-preview mono">{exportContent}</pre>}
      </div>

      <div className="drawer-footer-bar">
        <button
          id="btn-eda-copy"
          type="button"
          className="dock-action-btn"
          onClick={handleCopy}
        >
          {copied ? <Check size={13} color="#3ec99a" /> : <Copy size={13} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>

        <button
          id="btn-eda-download"
          type="button"
          className="dock-action-btn is-active"
          onClick={() => downloadTextFile(exportFilename, exportContent)}
        >
          <Download size={13} />
          <span>Export {exportFilename.split('.').pop().toUpperCase()}</span>
        </button>
      </div>
    </aside>
  );
}
