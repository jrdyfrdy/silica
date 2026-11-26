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
import { generateSramSpice } from '../engine/sramPhysics';

function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatSignalMap(obj) {
  if (!obj || typeof obj !== 'object') return '—';
  const entries = Object.entries(obj);
  if (!entries.length) return '—';
  return entries.map(([k, v]) => `${k}=${v === undefined ? 'x' : v}`).join(' ');
}

export function EdaWorkbenchDrawer({
  open,
  chapter,
  state,
  mosfetPhys,
  cmosSolved,
  maskAnalysis,
  rtlSynth,
  rtlTb,
  timingSolved,
  sramSolved,
  dieMetrics,
  completedLabCount,
  totalLabCount,
  onUpdateRtl,
  onClose,
}) {
  const [copied, setCopied] = useState(false);
  const [timingTab, setTimingTab] = useState('sta'); // 'sta' | 'sdc'
  const [fabTab, setFabTab] = useState('spice'); // 'spice' | 'mag'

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
    title = 'Magic & Netgen · DRC / Graph LVS';
    subtitle = 'tech sky130A · Union-Find Extractor';
    if (fabTab === 'spice') {
      exportFilename = `silica_${state.fab.presetId || 'custom'}_extracted.spice`;
      exportContent = maskAnalysis.netlist?.extractedSpice || '';
    } else {
      exportFilename = `silica_${state.fab.presetId || 'custom'}_sky130.mag`;
      exportContent = generateMagicMag(state.fab.grid, state.fab.presetId || 'custom');
    }
  } else if (chapter === 'rtl') {
    title = 'Yosys · Verilog RTL & Testbench';
    subtitle = 'Live Synthesis → sky130_fd_sc_hd';
    exportFilename = `silica_${state.rtl.templateId || 'design'}.v`;
    exportContent = state.rtl.code;
  } else if (chapter === 'timing') {
    title = 'OpenSTA · Timing Sign-Off';
    subtitle = `${timingSolved.corner.cornerName} · sky130_fd_sc_hd`;
    exportFilename = timingTab === 'sdc' ? 'silica_constraints.sdc' : 'opensta_report.txt';
    exportContent =
      timingTab === 'sdc' ? generateSdcFile(state.timing) : generateOpenStaReport(timingSolved);
  } else if (chapter === 'sram') {
    title = 'ngspice · sky130_sram_6t';
    subtitle = `${state.sram.op.toUpperCase()} · ${(state.sram.corner || 'tt').toUpperCase()} · CR ${state.sram.cellRatio.toFixed(2)} / PR ${state.sram.pullUpRatio.toFixed(2)}`;
    exportFilename = 'silica_sram_6t_sky130.spice';
    exportContent = generateSramSpice(state.sram, sramSolved);
  } else {
    title = 'OpenLane 2 · GDSII Tapeout';
    subtitle = 'SkyWater 130nm · Multi-Discipline Sign-Off';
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

  const tapeoutAudit = [
    {
      name: 'sky130A DRC',
      ok: maskAnalysis.drcClean,
      val: maskAnalysis.drcClean ? '0 errors' : `${maskAnalysis.drcIssues.length} issue(s)`,
    },
    {
      name: 'Graph LVS (Netgen)',
      ok: maskAnalysis.lvs.match,
      val: maskAnalysis.netlist?.vddGndShort
        ? 'VDD-GND SHORT'
        : maskAnalysis.lvs.match
          ? 'MATCH'
          : 'MISMATCH',
    },
    {
      name: 'OpenSTA (SS+FF)',
      ok: timingSolved.multiCorner.signOffClean,
      val: `S:${timingSolved.multiCorner.ssSetupSlackPs >= 0 ? '+' : ''}${timingSolved.multiCorner.ssSetupSlackPs} · H:${timingSolved.multiCorner.ffHoldSlackPs >= 0 ? '+' : ''}${timingSolved.multiCorner.ffHoldSlackPs}ps`,
    },
    {
      name: '6T SRAM Stability',
      ok: Boolean(sramSolved && sramSolved.readStable && sramSolved.writeStable),
      val: sramSolved
        ? `R:${Math.round(sramSolved.readSnm_mV)} · W:${Math.round(sramSolved.writeMargin_mV)}mV`
        : '—',
    },
    {
      name: 'PDN IR Drop',
      ok: dieMetrics.irSignOffPass,
      val: `${dieMetrics.irDropMv} mV (≤60)`,
    },
    {
      name: 'Electromigration',
      ok: dieMetrics.emPass,
      val: `${dieMetrics.emDensity_mAum.toFixed(2)} mA/µm (≤1.8)`,
    },
    {
      name: 'Thermal Envelope',
      ok: dieMetrics.thermalPass,
      val: `${Math.round(dieMetrics.peakTempC)} °C (≤85)`,
    },
  ];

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
        {/* MOSFET live metrics summary */}
        {chapter === 'mosfet' && (
          <div className="eda-metrics-grid">
            <div className="eda-metric">
              <span className="eda-metric-k">W / L</span>
              <span className="eda-metric-v mono">
                {state.mosfet.widthNm}/{state.mosfet.lengthNm} nm
              </span>
            </div>
            <div className="eda-metric">
              <span className="eda-metric-k">g_m / C_g</span>
              <span className="eda-metric-v mono">
                {mosfetPhys.gm_mS.toFixed(2)} mS · {mosfetPhys.cGate_fF.toFixed(1)} fF
              </span>
            </div>
            <div className="eda-metric">
              <span className="eda-metric-k">DIBL Roll-Off</span>
              <span className="eda-metric-v mono">{Math.round(mosfetPhys.dibl_mV)} mV</span>
            </div>
            <div className="eda-metric">
              <span className="eda-metric-k">Subth Slope</span>
              <span className="eda-metric-v mono">
                {Math.round(mosfetPhys.subthresholdSlope_mVdec)} mV/dec
              </span>
            </div>
          </div>
        )}

        {/* CMOS live metrics summary */}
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
              <span className="eda-metric-k">NM_L / NM_H</span>
              <span className="eda-metric-v mono">
                {cmosSolved.nmL_V.toFixed(2)} / {cmosSolved.nmH_V.toFixed(2)} V
              </span>
            </div>
            <div className="eda-metric">
              <span className="eda-metric-k">Energy · EDP</span>
              <span className="eda-metric-v mono">
                {Math.round(cmosSolved.switchingEnergy_fJ)} fJ · {(cmosSolved.edp_fJps / 1000).toFixed(1)}k
              </span>
            </div>
          </div>
        )}

        {/* LAYOUT DRC + True Union-Find Graph LVS + PEX + Extracted SPICE / Magic .mag */}
        {chapter === 'fab' && (
          <div className="eda-section-stack">
            <div className="eda-status-row">
              <span className={`drc-badge ${maskAnalysis.drcClean ? 'clean' : 'warn'}`}>
                {maskAnalysis.drcClean ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                {maskAnalysis.drcClean ? 'sky130 DRC Clean' : `${maskAnalysis.drcIssues.length} DRC Issue(s)`}
              </span>
              <span className={`drc-badge ${maskAnalysis.lvs.match ? 'clean' : 'warn'}`}>
                {maskAnalysis.lvs.match ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                {maskAnalysis.netlist?.vddGndShort
                  ? 'VDD–GND SHORT'
                  : maskAnalysis.lvs.match
                    ? 'Graph LVS Match'
                    : 'Graph LVS Fail'}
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
                <span className="eda-metric-k">Extracted Nets</span>
                <span className="eda-metric-v mono">
                  {maskAnalysis.netlist?.nets.length ?? 0} nets · {maskAnalysis.netlist?.devices.length ?? 0} FETs
                </span>
              </div>
              <div className="eda-metric">
                <span className="eda-metric-k">R_poly / R_met1</span>
                <span className="eda-metric-v mono">
                  {maskAnalysis.parasitics.rPoly_ohm} / {maskAnalysis.parasitics.rMetal_ohm} Ω
                </span>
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

            <div className="seg-group" style={{ width: '100%', justifyContent: 'space-between' }}>
              <button
                id="btn-eda-tab-spice"
                type="button"
                className={`seg-btn ${fabTab === 'spice' ? 'is-active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => setFabTab('spice')}
              >
                Extracted (.spice)
              </button>
              <button
                id="btn-eda-tab-mag"
                type="button"
                className={`seg-btn ${fabTab === 'mag' ? 'is-active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => setFabTab('mag')}
              >
                Magic Layout (.mag)
              </button>
            </div>
          </div>
        )}

        {/* RTL Live Editable Verilog Code + Synthesis Stats + Exhaustive Testbench Table */}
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
              <>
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

                {rtlTb && (
                  <div id="rtl-testbench-card" className="tb-card">
                    <div className="tb-head">
                      <span className="tb-title">Exhaustive Testbench</span>
                      <span className={`drc-badge ${rtlTb.passed ? 'clean' : 'warn'}`}>
                        {rtlTb.passed ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
                        {rtlTb.passedVectors}/{rtlTb.totalVectors} PASS · {rtlTb.coveragePct}%
                      </span>
                    </div>
                    <table className="tb-table">
                      <thead>
                        <tr>
                          <th>Inputs</th>
                          <th>Expected</th>
                          <th>Actual</th>
                          <th>Result</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rtlTb.rows.slice(0, 8).map((row) => (
                          <tr key={row.index} className={row.pass ? '' : 'is-fail'}>
                            <td>{formatSignalMap(row.inputs)}</td>
                            <td>{formatSignalMap(row.expected)}</td>
                            <td>{formatSignalMap(row.actual)}</td>
                            <td className={row.pass ? 'tb-status-pass' : 'tb-status-fail'}>
                              {row.pass ? 'PASS' : 'FAIL'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TIMING OpenSTA vs SDC Switcher + Multi-Corner Status */}
        {chapter === 'timing' && (
          <div className="eda-section-stack">
            <div className="eda-status-row">
              <span className={`drc-badge ${timingSolved.multiCorner.ssSetupMet ? 'clean' : 'warn'}`}>
                {timingSolved.multiCorner.ssSetupMet ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                SS Setup {timingSolved.multiCorner.ssSetupSlackPs >= 0 ? '+' : ''}
                {timingSolved.multiCorner.ssSetupSlackPs}ps
              </span>
              <span className={`drc-badge ${timingSolved.multiCorner.ffHoldMet ? 'clean' : 'warn'}`}>
                {timingSolved.multiCorner.ffHoldMet ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                FF Hold {timingSolved.multiCorner.ffHoldSlackPs >= 0 ? '+' : ''}
                {timingSolved.multiCorner.ffHoldSlackPs}ps
              </span>
            </div>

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

        {/* 6T SRAM Telemetry + Subcircuit */}
        {chapter === 'sram' && sramSolved && (
          <div className="eda-section-stack">
            <div className="eda-status-row">
              <span className={`drc-badge ${sramSolved.readStable ? 'clean' : 'warn'}`}>
                {sramSolved.readStable ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                {sramSolved.readUpset ? 'READ UPSET' : sramSolved.readStable ? 'Read Stable' : 'Read Marginal'}
              </span>
              <span className={`drc-badge ${sramSolved.writeStable ? 'clean' : 'warn'}`}>
                {sramSolved.writeStable ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                {sramSolved.writeFailed ? 'WRITE FAIL' : sramSolved.writeStable ? 'Write Stable' : 'Write Marginal'}
              </span>
            </div>

            <div className="eda-metrics-grid">
              <div className="eda-metric">
                <span className="eda-metric-k">Hold SNM</span>
                <span className="eda-metric-v mono">{Math.round(sramSolved.holdSnm_mV)} mV</span>
              </div>
              <div className="eda-metric">
                <span className="eda-metric-k">Read SNM</span>
                <span className="eda-metric-v mono">{Math.round(sramSolved.readSnm_mV)} mV</span>
              </div>
              <div className="eda-metric">
                <span className="eda-metric-k">Write Margin</span>
                <span className="eda-metric-v mono">{Math.round(sramSolved.writeMargin_mV)} mV</span>
              </div>
              <div className="eda-metric">
                <span className="eda-metric-k">Bitcell Area</span>
                <span className="eda-metric-v mono">{sramSolved.cellAreaUm2.toFixed(2)} µm²</span>
              </div>
            </div>
          </div>
        )}

        {/* TAPEOUT Multi-Discipline Sign-Off Audit & OpenLane Guide */}
        {chapter === 'die' && (
          <div className="eda-section-stack">
            <div id="tapeout-audit-checklist" className="audit-checklist">
              {tapeoutAudit.map((gate) => (
                <div key={gate.name} className={`audit-row ${gate.ok ? 'is-pass' : 'is-fail'}`}>
                  <span className="audit-row-name">
                    {gate.ok ? (
                      <CheckCircle2 size={13} color="#3ec99a" />
                    ) : (
                      <AlertTriangle size={13} color="#f59e42" />
                    )}
                    {gate.name}
                  </span>
                  <span className="audit-row-val">{gate.val}</span>
                </div>
              ))}
            </div>

            <div className="eda-metrics-grid" style={{ marginBottom: 0 }}>
              <div className="eda-metric">
                <span className="eda-metric-k">Total Power</span>
                <span className="eda-metric-v mono">{Math.round(dieMetrics.totalPowerW)} W</span>
              </div>
              <div className="eda-metric">
                <span className="eda-metric-k">Academy Mastery</span>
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
