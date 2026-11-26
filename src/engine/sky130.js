/**
 * SILICA — Authentic SkyWater 130nm (sky130A) PDK Kernel,
 * Verilog RTL Synthesizer, OpenSTA Timing Solver, and Industry File Exporters.
 */

import { LAYER, MASK_COLS, MASK_ROWS } from './physics.js';

export const SKY130_PDK = {
  name: 'SkyWater 130nm (sky130A)',
  library: 'sky130_fd_sc_hd',
  vddNominal: 1.8,
  lMinNm: 150, // poly.1a minimum gate length (0.15 um)
  wMinNm: 420, // minimum standard-cell FET width (0.42 um)
  gridPitchNm: 150, // 1 mask cell = 150 nm lambda pitch
  coxFfPerUm2: 8.4, // ~4.1 nm SiO2 gate oxide capacitance
  polySheetOhmSq: 48.2, // salicided polysilicon sheet R
  li1SheetOhmSq: 12.8, // titanium-nitride local interconnect R
  met1SheetOhmSq: 0.125, // aluminum/copper metal 1 R
};

export const SKY130_PVT = {
  tt: {
    id: 'tt',
    short: 'TT · 25°C',
    cornerName: 'tt_025C_1v80',
    vdd: 1.8,
    tempC: 25,
    muScale: 1.0,
    vthShift: 0.0,
    delayScale: 1.0,
    leakageScale: 1.0,
  },
  ss: {
    id: 'ss',
    short: 'SS · 100°C',
    cornerName: 'ss_100C_1v60',
    vdd: 1.6,
    tempC: 100,
    muScale: 0.68,
    vthShift: 0.08,
    delayScale: 1.44,
    leakageScale: 4.4,
  },
  ff: {
    id: 'ff',
    short: 'FF · -40°C',
    cornerName: 'ff_n40C_1v95',
    vdd: 1.95,
    tempC: -40,
    muScale: 1.32,
    vthShift: -0.07,
    delayScale: 0.71,
    leakageScale: 0.36,
  },
};

export const RTL_TEMPLATES = {
  half_adder: {
    id: 'half_adder',
    label: 'Half Adder',
    targetMaxDepth: 2,
    code: `// Sky130 Combinational Half-Adder
module half_adder (
  input  wire a,
  input  wire b,
  output wire sum,
  output wire carry
);
  assign sum   = a ^ b;
  assign carry = a & b;
endmodule`,
  },
  mux2_priority: {
    id: 'mux2_priority',
    label: '2:1 Mux & Gate',
    targetMaxDepth: 3,
    code: `// Sky130 2:1 Multiplexer + Mask
module mux_unit (
  input  wire a,
  input  wire b,
  input  wire sel,
  output wire out,
  output wire inv_sel
);
  assign inv_sel = ~sel;
  assign out     = sel ? b : a;
endmodule`,
  },
  pipelined_alu: {
    id: 'pipelined_alu',
    label: 'Registered ALU',
    targetMaxDepth: 3,
    code: `// Sky130 Sequential Datapath (dfxtp_1)
module alu_pipe (
  input  wire clk,
  input  wire a,
  input  wire b,
  input  wire sel,
  output wire comb_y,
  output reg  q_out
);
  assign comb_y = sel ? (a ^ b) : (a & b);
  always @(posedge clk) begin
    q_out <= comb_y;
  end
endmodule`,
  },
  deep_chain_opt: {
    id: 'deep_chain_opt',
    label: 'Optimize Depth',
    targetMaxDepth: 2,
    code: `// Challenge: Simplify redundant logic so Max Depth <= 2!
// Hint: (a & b) | (a & ~b) simplifies directly to a!
module slow_chain (
  input  wire a,
  input  wire b,
  input  wire c,
  output wire y
);
  assign y = ((a & b) | (a & ~b)) & c;
endmodule`,
  },
};

/* ============================================================================
 * 1. Real Synthesizable Verilog RTL Expression Parser -> sky130_fd_sc_hd Cells
 * ============================================================================ */

function tokenizeExpr(expr) {
  const tokens = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if ('~&|^?:()'.includes(ch)) {
      tokens.push({ type: ch, val: ch });
      i++;
      continue;
    }
    if (/[a-zA-Z_01]/.test(ch)) {
      let id = '';
      while (i < expr.length && /[a-zA-Z0-9_']/.test(expr[i])) {
        id += expr[i++];
      }
      tokens.push({ type: 'ID', val: id });
      continue;
    }
    throw new Error(`Unexpected token '${ch}' in Verilog expression`);
  }
  return tokens;
}

function parseVerilogExpr(expr) {
  const tokens = tokenizeExpr(expr);
  let pos = 0;
  const peek = () => tokens[pos];
  const consume = (t) => {
    const cur = tokens[pos];
    if (!cur || (t && cur.type !== t)) {
      throw new Error(`Expected '${t}' near '${cur?.val || 'end'}'`);
    }
    pos++;
    return cur;
  };

  function parseTernary() {
    let node = parseOr();
    if (peek()?.type === '?') {
      consume('?');
      const tBranch = parseTernary();
      consume(':');
      const fBranch = parseTernary();
      node = { op: 'MUX', sel: node, a: tBranch, b: fBranch };
    }
    return node;
  }

  function parseOr() {
    let left = parseXor();
    while (peek()?.type === '|') {
      consume('|');
      left = { op: 'OR', left, right: parseXor() };
    }
    return left;
  }

  function parseXor() {
    let left = parseAnd();
    while (peek()?.type === '^') {
      consume('^');
      left = { op: 'XOR', left, right: parseAnd() };
    }
    return left;
  }

  function parseAnd() {
    let left = parseUnary();
    while (peek()?.type === '&') {
      consume('&');
      left = { op: 'AND', left, right: parseUnary() };
    }
    return left;
  }

  function parseUnary() {
    if (peek()?.type === '~') {
      consume('~');
      return { op: 'INV', child: parseUnary() };
    }
    if (peek()?.type === '(') {
      consume('(');
      const inner = parseTernary();
      consume(')');
      return inner;
    }
    const tok = consume('ID');
    return { op: 'VAR', name: tok.val };
  }

  const ast = parseTernary();
  if (pos < tokens.length) {
    throw new Error(`Unexpected trailing token '${tokens[pos].val}'`);
  }
  return ast;
}

const CELL_CATALOG = {
  INV: { cell: 'sky130_fd_sc_hd__inv_1', areaUm2: 3.75, delayPs: 42 },
  AND: { cell: 'sky130_fd_sc_hd__and2_1', areaUm2: 6.26, delayPs: 68 },
  OR: { cell: 'sky130_fd_sc_hd__or2_1', areaUm2: 6.26, delayPs: 72 },
  XOR: { cell: 'sky130_fd_sc_hd__xor2_1', areaUm2: 8.76, delayPs: 96 },
  MUX: { cell: 'sky130_fd_sc_hd__mux2_1', areaUm2: 10.01, delayPs: 108 },
  DFF: { cell: 'sky130_fd_sc_hd__dfxtp_1', areaUm2: 20.02, delayPs: 245 },
  BUF: { cell: 'sky130_fd_sc_hd__buf_1', areaUm2: 5.0, delayPs: 56 },
};

/**
 * Synthesize Verilog RTL code into structural sky130_fd_sc_hd cells,
 * evaluate live signals given input values, and compute area/depth/delay.
 */
export function synthesizeVerilog(code, inputs = { a: 1, b: 0, c: 1, sel: 0 }, regState = {}) {
  const cleaned = code
    .replace(/\/\/[^\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');

  const cells = [];
  const outputs = {};
  const netValues = {
    a: inputs.a ? 1 : 0,
    b: inputs.b ? 1 : 0,
    c: inputs.c ? 1 : 0,
    sel: inputs.sel ? 1 : 0,
    "1'b0": 0,
    "1'b1": 1,
    '0': 0,
    '1': 1,
  };
  let nextId = 1;
  let maxDepth = 0;
  let parseError = null;
  let hasSequential = false;
  const nextRegValues = { ...regState };

  function lowerAst(node, outHint) {
    if (node.op === 'VAR') {
      const val = netValues[node.name] ?? regState[node.name] ?? 0;
      return { net: node.name, val, depth: 0, delayPs: 0 };
    }

    if (node.op === 'INV') {
      const ch = lowerAst(node.child);
      const val = ch.val ? 0 : 1;
      const spec = CELL_CATALOG.INV;
      const id = `U${nextId++}`;
      const depth = ch.depth + 1;
      maxDepth = Math.max(maxDepth, depth);
      cells.push({
        id,
        op: 'INV',
        cell: spec.cell,
        areaUm2: spec.areaUm2,
        delayPs: spec.delayPs,
        depth,
        inputs: [ch.net],
        output: outHint || `n${id}`,
        val,
      });
      return { net: outHint || `n${id}`, val, depth, delayPs: ch.delayPs + spec.delayPs };
    }

    if (node.op === 'MUX') {
      const s = lowerAst(node.sel);
      const t = lowerAst(node.a);
      const f = lowerAst(node.b);
      const val = s.val ? t.val : f.val;
      const spec = CELL_CATALOG.MUX;
      const id = `U${nextId++}`;
      const depth = Math.max(s.depth, t.depth, f.depth) + 1;
      maxDepth = Math.max(maxDepth, depth);
      cells.push({
        id,
        op: 'MUX',
        cell: spec.cell,
        areaUm2: spec.areaUm2,
        delayPs: spec.delayPs,
        depth,
        inputs: [s.net, t.net, f.net],
        output: outHint || `n${id}`,
        val,
      });
      return {
        net: outHint || `n${id}`,
        val,
        depth,
        delayPs: Math.max(s.delayPs, t.delayPs, f.delayPs) + spec.delayPs,
      };
    }

    // Binary gates: AND, OR, XOR
    const l = lowerAst(node.left);
    const r = lowerAst(node.right);
    const val =
      node.op === 'AND' ? l.val & r.val : node.op === 'OR' ? l.val | r.val : l.val ^ r.val;
    const spec = CELL_CATALOG[node.op];
    const id = `U${nextId++}`;
    const depth = Math.max(l.depth, r.depth) + 1;
    maxDepth = Math.max(maxDepth, depth);
    cells.push({
      id,
      op: node.op,
      cell: spec.cell,
      areaUm2: spec.areaUm2,
      delayPs: spec.delayPs,
      depth,
      inputs: [l.net, r.net],
      output: outHint || `n${id}`,
      val,
    });
    return {
      net: outHint || `n${id}`,
      val,
      depth,
      delayPs: Math.max(l.delayPs, r.delayPs) + spec.delayPs,
    };
  }

  let criticalPathPs = 0;

  try {
    // 1. Parse all continuous `assign lhs = rhs;` statements
    const assignRegex = /assign\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*([^;]+);/g;
    let m;
    while ((m = assignRegex.exec(cleaned)) !== null) {
      const lhs = m[1].trim();
      const rhs = m[2].trim();
      const ast = parseVerilogExpr(rhs);
      const res = lowerAst(ast, lhs);
      // Direct wire pass-through gets a clean buffer cell if zero gates were generated
      if (res.depth === 0) {
        const spec = CELL_CATALOG.BUF;
        const id = `U${nextId++}`;
        cells.push({
          id,
          op: 'BUF',
          cell: spec.cell,
          areaUm2: spec.areaUm2,
          delayPs: spec.delayPs,
          depth: 1,
          inputs: [res.net],
          output: lhs,
          val: res.val,
        });
        maxDepth = Math.max(maxDepth, 1);
        criticalPathPs = Math.max(criticalPathPs, spec.delayPs);
      } else {
        criticalPathPs = Math.max(criticalPathPs, res.delayPs);
      }
      netValues[lhs] = res.val;
      outputs[lhs] = res.val;
    }

    // 2. Parse sequential `always @(posedge clk) begin q <= expr; end` or single-statement blocks
    const seqRegex = /always\s*@\s*\(\s*posedge\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\)\s*(?:begin([\s\S]*?)\bend\b|([^;]+;))/g;
    let sm;
    while ((sm = seqRegex.exec(cleaned)) !== null) {
      hasSequential = true;
      const body = sm[2] || sm[3] || '';
      const nbRegex = /([a-zA-Z_][a-zA-Z0-9_]*)\s*<=\s*([^;]+);/g;
      let nm;
      while ((nm = nbRegex.exec(body)) !== null) {
        const qName = nm[1].trim();
        const dExpr = nm[2].trim();
        const ast = parseVerilogExpr(dExpr);
        const res = lowerAst(ast, `${qName}_d`);
        const spec = CELL_CATALOG.DFF;
        const id = `FF${nextId++}`;
        const qCur = regState[qName] ? 1 : 0;
        nextRegValues[qName] = res.val;
        const depth = Math.max(maxDepth, res.depth) + 1;
        maxDepth = Math.max(maxDepth, depth);
        cells.push({
          id,
          op: 'DFF',
          cell: spec.cell,
          areaUm2: spec.areaUm2,
          delayPs: spec.delayPs,
          depth,
          inputs: [res.net, sm[1]],
          output: qName,
          val: qCur,
          nextD: res.val,
        });
        outputs[qName] = qCur;
        criticalPathPs = Math.max(criticalPathPs, res.delayPs + spec.delayPs);
      }
    }

    if (cells.length === 0) {
      parseError = 'No synthesizable `assign` or `always @(posedge clk)` statements found.';
    }
  } catch (err) {
    parseError = err.message || 'Verilog syntax error';
  }

  const totalAreaUm2 = cells.reduce((s, c) => s + c.areaUm2, 0);

  return {
    ok: !parseError,
    parseError,
    cells,
    outputs,
    nextRegValues,
    gateCount: cells.length,
    maxDepth,
    totalAreaUm2,
    criticalPathPs,
    hasSequential,
  };
}

/* ============================================================================
 * 2. Real OpenSTA Static Timing Analysis (Setup & Hold Closure Engine)
 * ============================================================================ */

const STAGE_BASE_DELAY_PS = [215, 240, 195, 225]; // Base x1 sky130_fd_sc_hd stage delays (TT)
const STAGE_NAMES = [
  { base: 'nand2', label: 'U1 · NAND2' },
  { base: 'xor2', label: 'U2 · XOR2' },
  { base: 'mux2', label: 'U3 · MUX2' },
  { base: 'or2', label: 'U4 · OR2' },
];

const DRIVE_DELAY_FACTOR = { 1: 1.0, 2: 0.72, 4: 0.54 };
const DRIVE_AREA_FACTOR = { 1: 1.0, 2: 1.65, 4: 2.85 };

function evaluateTimingCorner({
  clockPeriodPs,
  clockSkewPs,
  clockJitterPs = 0,
  drives,
  holdBuffers,
  fastPathMode,
  cornerId,
}) {
  const pvt = SKY130_PVT[cornerId] || SKY130_PVT.tt;

  const tClkQMax = Math.round(295 * pvt.delayScale);
  const tClkQMin = Math.round(165 * pvt.delayScale);
  const tSetup = Math.round(115 * pvt.delayScale);
  const tHold = Math.round(58 * (2 - pvt.delayScale * 0.45));

  const stages = STAGE_BASE_DELAY_PS.map((base, idx) => {
    const drive = drives[idx] || 1;
    const scale = fastPathMode ? 0.34 : 1.0; // Short-path mode exposes real Hold violations!
    const dMax = Math.round(base * scale * (DRIVE_DELAY_FACTOR[drive] || 1) * pvt.delayScale);
    const dMin = Math.round(dMax * 0.56);
    return {
      index: idx,
      cell: `sky130_fd_sc_hd__${STAGE_NAMES[idx].base}_${drive}`,
      label: `${STAGE_NAMES[idx].label}_${drive}`,
      drive,
      delayMaxPs: dMax,
      delayMinPs: dMin,
      areaUm2: 7.5 * (DRIVE_AREA_FACTOR[drive] || 1),
    };
  });

  // Hold-fix delay cells (sky130_fd_sc_hd__dlygate4sd3_1)
  const bufDelayMax = Math.round(150 * pvt.delayScale);
  const bufDelayMin = Math.round(118 * pvt.delayScale);
  const totalBufMax = holdBuffers * bufDelayMax;
  const totalBufMin = holdBuffers * bufDelayMin;

  const combMaxPs = stages.reduce((s, st) => s + st.delayMaxPs, 0) + totalBufMax;
  const combMinPs = stages.reduce((s, st) => s + st.delayMinPs, 0) + totalBufMin;

  // Classic industry STA equations including PLL clock uncertainty (jitter):
  const dataArrivalSetupPs = tClkQMax + combMaxPs;
  const dataRequiredSetupPs = clockPeriodPs + clockSkewPs - clockJitterPs - tSetup;
  const setupSlackPs = dataRequiredSetupPs - dataArrivalSetupPs;

  const dataArrivalHoldPs = tClkQMin + combMinPs;
  const dataRequiredHoldPs = clockSkewPs + tHold;
  const holdSlackPs = dataArrivalHoldPs - dataRequiredHoldPs;

  const totalAreaUm2 =
    40.04 + stages.reduce((s, st) => s + st.areaUm2, 0) + holdBuffers * 11.26;

  return {
    corner: pvt,
    tClkQMax,
    tClkQMin,
    tSetup,
    tHold,
    clockJitterPs,
    stages,
    holdBuffers,
    bufDelayMax,
    bufDelayMin,
    combMaxPs,
    combMinPs,
    dataArrivalSetupPs,
    dataRequiredSetupPs,
    setupSlackPs,
    setupMet: setupSlackPs >= 0,
    dataArrivalHoldPs,
    dataRequiredHoldPs,
    holdSlackPs,
    holdMet: holdSlackPs >= 0,
    totalAreaUm2,
  };
}

export function solveTiming(timingState) {
  const {
    clockPeriodPs = 1350,
    clockSkewPs = 0,
    clockJitterPs = 0,
    drives = [1, 1, 1, 1],
    holdBuffers = 0,
    fastPathMode = false,
    corner = 'ss',
  } = timingState;

  const active = evaluateTimingCorner({
    clockPeriodPs,
    clockSkewPs,
    clockJitterPs,
    drives,
    holdBuffers,
    fastPathMode,
    cornerId: corner,
  });

  // Always check real multi-corner foundry sign-off: Setup at SS 100°C, Hold at FF -40°C!
  const ssCheck = evaluateTimingCorner({
    clockPeriodPs,
    clockSkewPs,
    clockJitterPs,
    drives,
    holdBuffers,
    fastPathMode,
    cornerId: 'ss',
  });
  const ffCheck = evaluateTimingCorner({
    clockPeriodPs,
    clockSkewPs,
    clockJitterPs,
    drives,
    holdBuffers,
    fastPathMode,
    cornerId: 'ff',
  });

  return {
    ...active,
    clockPeriodPs,
    clockSkewPs,
    clockJitterPs,
    fastPathMode,
    multiCorner: {
      ssSetupSlackPs: ssCheck.setupSlackPs,
      ssSetupMet: ssCheck.setupMet,
      ffHoldSlackPs: ffCheck.holdSlackPs,
      ffHoldMet: ffCheck.holdMet,
      signOffClean: ssCheck.setupMet && ffCheck.holdMet,
    },
  };
}

/* ============================================================================
 * 3. Authentic Industry File & Report Generators (.spice, .mag, .sdc, OpenSTA)
 * ============================================================================ */

export function generateMosfetSpice(mosfetState, mosfetPhys) {
  const pvt = SKY130_PVT[mosfetState.corner || 'tt'];
  const dev = mosfetState.polarity === 'pmos' ? 'sky130_fd_pr__pfet_01v8' : 'sky130_fd_pr__nfet_01v8';
  const wUm = ((mosfetState.widthNm || 650) / 1000).toFixed(3);
  const lUm = ((mosfetState.lengthNm || 150) / 1000).toFixed(3);
  const vSrc = mosfetState.polarity === 'pmos' ? pvt.vdd.toFixed(2) : '0.00';

  return `* SILICA -> ngspice SkyWater 130nm (sky130A) Deck
* Corner: ${pvt.cornerName} | Regime: ${mosfetPhys.region}
.lib "sky130_fd_pr/models/sky130.lib.spice" ${pvt.id}
.temp ${pvt.tempC}

Vdd  vdd  0  ${pvt.vdd.toFixed(2)}
Vgs  gate 0  ${mosfetState.vGate.toFixed(2)}
Vds  drain 0 ${mosfetState.vDrain.toFixed(2)}
Vsrc src  0  ${vSrc}

XM1 drain gate src ${mosfetState.polarity === 'pmos' ? 'vdd' : '0'} ${dev}
+ W=${wUm}u L=${lUm}u nf=1 mult=1

* Live Analytical Operating Point:
* I_D = ${mosfetPhys.ids_mA.toFixed(3)} mA | gm = ${mosfetPhys.gm_mS.toFixed(2)} mS | Cg = ${mosfetPhys.cGate_fF.toFixed(2)} fF
.dc Vds 0 ${pvt.vdd.toFixed(2)} 0.02
.end`;
}

export function generateCmosSpice(cmosState, cmosSolved) {
  const pvt = SKY130_PVT[cmosState.corner || 'tt'];
  const wpUm = ((cmosState.wpNm || 1000) / 1000).toFixed(3);
  const wnUm = ((cmosState.wnNm || 420) / 1000).toFixed(3);
  const gName = cmosState.gateType === 'inv' ? 'inv_custom' : `${cmosState.gateType}2_custom`;

  const body =
    cmosState.gateType === 'inv'
      ? `XMP1 out inA vdd vdd sky130_fd_pr__pfet_01v8 W=${wpUm}u L=0.15u
XMN1 out inA gnd gnd sky130_fd_pr__nfet_01v8 W=${wnUm}u L=0.15u`
      : cmosState.gateType === 'nand'
        ? `XMP1 out inA vdd vdd sky130_fd_pr__pfet_01v8 W=${wpUm}u L=0.15u
XMP2 out inB vdd vdd sky130_fd_pr__pfet_01v8 W=${wpUm}u L=0.15u
XMN1 out inA nmid gnd sky130_fd_pr__nfet_01v8 W=${wnUm}u L=0.15u
XMN2 nmid inB gnd gnd sky130_fd_pr__nfet_01v8 W=${wnUm}u L=0.15u`
        : `XMP1 pmid inA vdd vdd sky130_fd_pr__pfet_01v8 W=${wpUm}u L=0.15u
XMP2 out  inB pmid vdd sky130_fd_pr__pfet_01v8 W=${wpUm}u L=0.15u
XMN1 out  inA gnd gnd sky130_fd_pr__nfet_01v8 W=${wnUm}u L=0.15u
XMN2 out  inB gnd gnd sky130_fd_pr__nfet_01v8 W=${wnUm}u L=0.15u`;

  return `* SILICA -> ngspice SkyWater 130nm Standard Cell Netlist
* Corner: ${pvt.cornerName} | Load: ${cmosState.loadFf || 25} fF
* tpLH = ${cmosSolved.tpLH_ps.toFixed(1)} ps | tpHL = ${cmosSolved.tpHL_ps.toFixed(1)} ps | Skew = ${cmosSolved.skewRatio.toFixed(2)}x
.lib "sky130_fd_pr/models/sky130.lib.spice" ${pvt.id}
.temp ${pvt.tempC}

.subckt ${gName} inA ${cmosState.gateType !== 'inv' ? 'inB ' : ''}out vdd gnd
${body}
.ends ${gName}

CL out gnd ${cmosState.loadFf || 25}f
.tran 5p 2n
.end`;
}

export function generateMagicMag(grid, cellName = 'silica_sky130_cell') {
  const layerMap = [
    { bit: LAYER.NWELL, name: 'nwell' },
    { bit: LAYER.TAP, name: 'ntap' },
    { bit: LAYER.PACT, name: 'pdiffusion' },
    { bit: LAYER.NACT, name: 'ndiffusion' },
    { bit: LAYER.POLY, name: 'polysilicon' },
    { bit: LAYER.VIA, name: 'locali_contact' },
    { bit: LAYER.METAL1, name: 'metal1' },
  ];

  // Scale: 1 SILICA grid cell = 15 Magic lambda units (150 nm at 10 nm/lambda)
  const scale = 15;
  const lines = [
    'magic',
    'tech sky130A',
    `# Generated by SILICA Interactive VLSI Studio (${cellName})`,
    'timestamp 1764000000',
  ];

  for (const lm of layerMap) {
    const rects = [];
    for (let r = 0; r < MASK_ROWS; r++) {
      for (let c = 0; c < MASK_COLS; c++) {
        const v = grid[r * MASK_COLS + c] || 0;
        if (v & lm.bit) {
          const x0 = c * scale;
          const y0 = (MASK_ROWS - 1 - r) * scale;
          rects.push(`rect ${x0} ${y0} ${x0 + scale} ${y0 + scale}`);
        }
      }
    }
    if (rects.length) {
      lines.push(`<< ${lm.name} >>`);
      lines.push(...rects);
    }
  }
  lines.push('<< end >>');
  return lines.join('\n');
}

export function generateOpenStaReport(solved) {
  const fmt = (n) => String(Math.round(n)).padStart(5, ' ');
  const shortCell = (c) => c.replace('sky130_fd_sc_hd__', 'sky130::');
  const lines = [
    `# OpenSTA Report · ${solved.corner.cornerName}`,
    `Start: FF_launch  ->  End: FF_capture`,
    `----------------------------------------------`,
    `Point                           Incr    Path`,
    `----------------------------------------------`,
    `clock clk (rise edge)              0       0`,
    `${'FF_launch/Q (dfxtp_1)'.padEnd(30, ' ')} ${fmt(solved.tClkQMax)}   ${fmt(solved.tClkQMax)}`,
  ];

  let acc = solved.tClkQMax;
  solved.stages.forEach((st) => {
    acc += st.delayMaxPs;
    lines.push(`${shortCell(st.cell).padEnd(30, ' ')} ${fmt(st.delayMaxPs)}   ${fmt(acc)}`);
  });
  if (solved.holdBuffers > 0) {
    const bd = solved.holdBuffers * solved.bufDelayMax;
    acc += bd;
    lines.push(
      `${`sky130::dlygate4sd3 (x${solved.holdBuffers})`.padEnd(30, ' ')} ${fmt(bd)}   ${fmt(acc)}`
    );
  }
  lines.push(`${'data arrival time'.padEnd(38, ' ')} ${fmt(solved.dataArrivalSetupPs)}`);
  lines.push(`----------------------------------------------`);
  lines.push(`${'clock clk (rise edge)'.padEnd(30, ' ')} ${fmt(solved.clockPeriodPs)}   ${fmt(solved.clockPeriodPs)}`);
  lines.push(`${'clock network skew'.padEnd(30, ' ')} ${fmt(solved.clockSkewPs)}   ${fmt(solved.clockPeriodPs + solved.clockSkewPs)}`);
  if (solved.clockJitterPs > 0) {
    lines.push(`${'clock uncertainty (jitter)'.padEnd(30, ' ')} ${fmt(-solved.clockJitterPs)}   ${fmt(solved.clockPeriodPs + solved.clockSkewPs - solved.clockJitterPs)}`);
  }
  lines.push(`${'library setup time'.padEnd(30, ' ')} ${fmt(-solved.tSetup)}   ${fmt(solved.dataRequiredSetupPs)}`);
  lines.push(`${'data required time'.padEnd(38, ' ')} ${fmt(solved.dataRequiredSetupPs)}`);
  lines.push(`----------------------------------------------`);
  lines.push(
    `SETUP SLACK (${solved.setupMet ? 'MET     ' : 'VIOLATED'})              ${fmt(solved.setupSlackPs)} ps`
  );
  lines.push(
    `HOLD  SLACK (${solved.holdMet ? 'MET     ' : 'VIOLATED'})              ${fmt(solved.holdSlackPs)} ps`
  );
  lines.push(``);
  lines.push(
    `SS Setup: ${solved.multiCorner.ssSetupSlackPs >= 0 ? '+' : ''}${solved.multiCorner.ssSetupSlackPs}ps (${solved.multiCorner.ssSetupMet ? 'PASS' : 'FAIL'}) | FF Hold: ${solved.multiCorner.ffHoldSlackPs >= 0 ? '+' : ''}${solved.multiCorner.ffHoldSlackPs}ps (${solved.multiCorner.ffHoldMet ? 'PASS' : 'FAIL'})`
  );
  return lines.join('\n');
}

export function generateSdcFile(timingState) {
  const periodNs = ((timingState.clockPeriodPs || 1350) / 1000).toFixed(3);
  const uncNs = (Math.max(40, timingState.clockJitterPs || 80) / 1000).toFixed(3);
  return `# SILICA -> Synopsys Design Constraints (.sdc) for OpenLane / OpenSTA
# Target PDK: SkyWater 130nm (sky130_fd_sc_hd)

create_clock -name clk -period ${periodNs} [get_ports clk]
set_clock_uncertainty ${uncNs} [get_clocks clk]
set_clock_transition  0.060 [get_clocks clk]

set_input_delay  -clock clk 0.250 [all_inputs]
set_output_delay -clock clk 0.250 [all_outputs]
set_driving_cell -lib_cell sky130_fd_sc_hd__buf_2 [all_inputs]
set_load 0.025 [all_outputs]
`;
}

export function generateOpenLaneConfig(dieState) {
  const periodNs = (1 / Math.max(0.5, dieState.clockGhz || 2.8)).toFixed(3);
  return JSON.stringify(
    {
      DESIGN_NAME: 'silica_sky130_core',
      VERILOG_FILES: ['dir::src/*.v'],
      PDK: 'sky130A',
      STD_CELL_LIBRARY: 'sky130_fd_sc_hd',
      CLOCK_PORT: 'clk',
      CLOCK_PERIOD: Number(periodNs),
      FP_CORE_UTIL: 45,
      PL_TARGET_DENSITY_PCT: 55,
      PDN_VPITCH: dieState.pdnLevel === 'reinforced' ? 40 : 90,
      PDN_HPITCH: dieState.pdnLevel === 'reinforced' ? 40 : 90,
      RUN_KLAYOUT_DRC: true,
      RUN_MAGIC_DRC: true,
      RUN_LVS: true,
    },
    null,
    2
  );
}
