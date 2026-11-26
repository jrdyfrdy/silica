/**
 * SILICA — Real-Time Analytical VLSI Physics, SkyWater 130nm Sizing,
 * DRC/LVS/RC Extraction, and Full-Die Power/IR-Drop/Thermal Kernel.
 */

import { SKY130_PDK, SKY130_PVT } from './sky130.js';
import { extractMaskNetlist } from './netExtractor.js';

export const VDD = 1.8;
export const VTH = 0.60;

export const MASK_COLS = 14;
export const MASK_ROWS = 10;

export const LAYER = {
  NWELL: 1,
  PACT: 2,
  NACT: 4,
  POLY: 8,
  VIA: 16,
  METAL1: 32,
  TAP: 64, // Sky130 Well & Substrate Latch-Up Tap (ntap / ptap)
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/**
 * SkyWater 130nm MOSFET Analytical Model (sky130_fd_pr__nfet_01v8 / pfet_01v8).
 * Responds live to W (420..2400 nm), L (150..600 nm), and PVT corner (TT/SS/FF).
 */
export function solveMosfet({
  vGate = 0.25,
  vDrain = 1.2,
  polarity = 'nmos',
  widthNm = 650,
  lengthNm = 150,
  corner = 'tt',
}) {
  const pvt = SKY130_PVT[corner] || SKY130_PVT.tt;
  const vddEff = pvt.vdd;
  const isPmos = polarity === 'pmos';

  const vgsEff = isPmos ? Math.max(0, vddEff - vGate) : vGate;
  const vdsEff = isPmos ? Math.max(0, vddEff - vDrain) : vDrain;

  // Real sky130 mobility ratio: mu_n (~270 uA/V^2) vs mu_p (~105 uA/V^2) -> 2.57x!
  const kBase = isPmos ? 0.105 : 0.27;
  const aspectRatio = clamp(widthNm, 420, 2600) / clamp(lengthNm, 150, 600);
  const kEff = kBase * aspectRatio * pvt.muScale;

  // Channel-length modulation lambda drops inversely with L (longer L -> flatter saturation -> higher r_o!)
  const lambda = 0.11 * (SKY130_PDK.lMinNm / clamp(lengthNm, 150, 600));
  const vthEff = (isPmos ? 0.58 : 0.55) + pvt.vthShift;
  const vov = vgsEff - vthEff;

  let region = 'Cutoff';
  let ids = 0;
  let gm_mS = 0;
  let pinchOffRatio = 0;

  if (vov <= 0) {
    region = 'Cutoff';
    const sub = Math.exp((vgsEff - vthEff) / 0.085) * (1 - Math.exp(-vdsEff / 0.04));
    ids = 0.008 * aspectRatio * sub * pvt.leakageScale;
    gm_mS = ids / 0.085;
    pinchOffRatio = 0;
  } else if (vdsEff < vov) {
    region = 'Linear';
    ids = kEff * (vov * vdsEff - 0.5 * vdsEff * vdsEff) * (1 + lambda * vdsEff);
    gm_mS = kEff * vdsEff * (1 + lambda * vdsEff);
    pinchOffRatio = clamp(vdsEff / Math.max(vov, 0.001), 0, 0.92);
  } else {
    region = 'Saturation';
    ids = 0.5 * kEff * vov * vov * (1 + lambda * vdsEff);
    gm_mS = kEff * vov * (1 + lambda * vdsEff);
    pinchOffRatio = clamp(0.92 + 0.08 * clamp((vdsEff - vov) / 1.0, 0, 1), 0.92, 1.0);
  }

  // Short-channel physics: DIBL (Drain-Induced Barrier Lowering) & thermal Subthreshold Slope (mV/dec)
  const lClamped = clamp(lengthNm, 150, 600);
  const dibl_mV = 64 * Math.pow(SKY130_PDK.lMinNm / lClamped, 1.42) * (vdsEff / 1.8);
  const tempK = pvt.tempC + 273.15;
  const subthresholdSlope_mVdec = 59.6 * (tempK / 300) * 1.24 * (1 + 0.14 * (SKY130_PDK.lMinNm / lClamped));

  // Gate capacitance C_g = W * L * C_ox (in fF)
  const wUm = widthNm / 1000;
  const lUm = lengthNm / 1000;
  const cGate_fF = wUm * lUm * SKY130_PDK.coxFfPerUm2;
  const rOn_ohm = ids > 0.01 ? (vdsEff / ids) * 1000 : Infinity;

  // Visual physics fields normalized [0, 1]
  const gateField = clamp(vgsEff / vddEff, 0, 1);
  const depletionDepth = clamp(0.1 + 0.52 * Math.pow(gateField, 0.72), 0.08, 0.65);
  const channelStrength =
    vov <= -0.12 ? 0 : clamp((vgsEff - (vthEff - 0.12)) / (vddEff - vthEff + 0.12), 0, 1);

  const refMaxIds = 0.5 * 0.27 * (2400 / 150) * Math.pow(1.8 - 0.55, 2) * 1.15;
  const plotMaxIds = Math.max(0.6, 0.5 * kEff * Math.pow(Math.max(0.7, vddEff - vthEff), 2) * 1.25);
  const normalizedCurrent = clamp(ids / Math.max(0.8, refMaxIds * 0.38), 0, 1);
  const carrierSpeed =
    channelStrength > 0.05 ? clamp(Math.pow(normalizedCurrent, 0.52) * 1.18, 0, 1) : 0;

  // Smooth I-V curve at current V_GS, W/L, and PVT corner
  const ivCurve = [];
  const steps = 32;
  for (let i = 0; i <= steps; i++) {
    const vd = (i / steps) * vddEff;
    let idLoop = 0;
    if (vov <= 0) {
      idLoop = 0.008 * aspectRatio * Math.exp((vgsEff - vthEff) / 0.085) * (1 - Math.exp(-vd / 0.04));
    } else if (vd < vov) {
      idLoop = kEff * (vov * vd - 0.5 * vd * vd) * (1 + lambda * vd);
    } else {
      idLoop = 0.5 * kEff * vov * vov * (1 + lambda * vd);
    }
    ivCurve.push({ v: vd, i: idLoop });
  }

  return {
    polarity,
    corner,
    vddEff,
    vthEff,
    vGate,
    vDrain,
    widthNm,
    lengthNm,
    aspectRatio,
    vgsEff,
    vdsEff,
    vov: Math.max(0, vov),
    region,
    ids_mA: ids,
    gm_mS,
    cGate_fF,
    rOn_ohm,
    dibl_mV,
    subthresholdSlope_mVdec,
    maxIds_mA: plotMaxIds,
    normalizedCurrent,
    gateField,
    depletionDepth,
    channelStrength,
    pinchOffRatio,
    carrierSpeed,
    ivCurve,
  };
}

/**
 * SkyWater 130nm CMOS Standard Cell Solver (INV, NAND2, NOR2).
 * Computes exact logic, Wp/Wn rise/fall timing skew, switching threshold VM, and energy.
 */
export function solveCmos({
  gateType = 'inv',
  inputA = 0,
  inputB = 0,
  wpNm = 1000,
  wnNm = 420,
  loadFf = 25,
  corner = 'tt',
}) {
  const pvt = SKY130_PVT[corner] || SKY130_PVT.tt;
  const vddEff = pvt.vdd;
  const a = inputA ? 1 : 0;
  const b = inputB ? 1 : 0;

  let output = 0;
  let pullUpPath = false;
  let pullDownPath = false;
  let p1On = false;
  let p2On = false;
  let n1On = false;
  let n2On = false;

  if (gateType === 'inv') {
    p1On = a === 0;
    n1On = a === 1;
    output = a === 0 ? 1 : 0;
    pullUpPath = p1On;
    pullDownPath = n1On;
  } else if (gateType === 'nand') {
    p1On = a === 0;
    p2On = b === 0;
    n1On = a === 1;
    n2On = b === 1;
    pullUpPath = p1On || p2On;
    pullDownPath = n1On && n2On;
    output = pullDownPath ? 0 : 1;
  } else {
    p1On = a === 0;
    p2On = b === 0;
    n1On = a === 1;
    n2On = b === 1;
    pullUpPath = p1On && p2On;
    pullDownPath = n1On || n2On;
    output = pullUpPath ? 1 : 0;
  }

  // Real Elmore RC timing under sky130 mobility ratio (~2.57x) and series-stack penalty!
  const pStack = gateType === 'nor' ? 2.0 : 1.0;
  const nStack = gateType === 'nand' ? 2.0 : 1.0;

  // Effective sheet resistances (kOhms) inversely proportional to transistor width
  const rPullUpKohm = (7.9 * pStack * (420 / clamp(wpNm, 420, 2600))) * pvt.delayScale;
  const rPullDownKohm = (3.1 * nStack * (420 / clamp(wnNm, 420, 2600))) * pvt.delayScale;

  // Intrinsic diffusion + gate capacitance scales with Wp + Wn
  const cSelfFf = ((wpNm + wnNm) / 1000) * (gateType === 'inv' ? 2.4 : 4.2);
  const cTotalFf = cSelfFf + clamp(loadFf, 5, 140);

  // 0.69 * R (kOhm) * C (fF) = delay in ps!
  const tpLH_ps = 0.69 * rPullUpKohm * cTotalFf;
  const tpHL_ps = 0.69 * rPullDownKohm * cTotalFf;
  const tpAvg_ps = 0.5 * (tpLH_ps + tpHL_ps);
  const skewRatio = Math.max(tpLH_ps, tpHL_ps) / Math.max(1, Math.min(tpLH_ps, tpHL_ps));

  // Switching threshold VM depends on sqrt(beta_p / beta_n)
  const betaRatio = (wpNm / (2.55 * pStack)) / (wnNm / nStack);
  const rSqrt = Math.sqrt(Math.max(0.08, betaRatio));
  const vthN = 0.55 + pvt.vthShift;
  const vthP = 0.58 + pvt.vthShift;
  const vMid = clamp((vthN + rSqrt * (vddEff - vthP)) / (1 + rSqrt), 0.35, vddEff - 0.35);

  // Dynamic switching energy E = C_tot * Vdd^2 (in fJ) & Noise Margins (NM_L / NM_H)
  const switchingEnergy_fJ = cTotalFf * vddEff * vddEff;
  const gain = 14.0;
  const transitionHalf = 0.14;
  const nmL_V = clamp(vMid - transitionHalf, 0.08, vddEff * 0.48);
  const nmH_V = clamp(vddEff - vMid - transitionHalf, 0.08, vddEff * 0.48);
  const edp_fJps = switchingEnergy_fJ * tpAvg_ps;

  // Smooth Voltage Transfer Characteristic (VTC)
  const vtcCurve = [];
  for (let i = 0; i <= 36; i++) {
    const vin = (i / 36) * vddEff;
    const vout = vddEff / (1 + Math.exp(gain * (vin - vMid)));
    const iShort = Math.exp(-Math.pow((vin - vMid) / 0.16, 2));
    vtcCurve.push({ vin, vout, iShort });
  }

  return {
    gateType,
    corner,
    vddEff,
    inputA: a,
    inputB: b,
    wpNm,
    wnNm,
    loadFf,
    output,
    vOut: output ? vddEff : 0.0,
    pullUpPath,
    pullDownPath,
    transistors: { p1On, p2On, n1On, n2On },
    tpLH_ps,
    tpHL_ps,
    tpAvg_ps,
    skewRatio,
    vMid,
    nmL_V,
    nmH_V,
    switchingEnergy_fJ,
    edp_fJps,
    staticPower_nW: Number((0.04 * pvt.leakageScale).toFixed(2)),
    vtcCurve,
  };
}

/**
 * SkyWater 130nm (sky130A) Layout Analyzer:
 * - Transistor extraction (Poly x P+ / N+ Active)
 * - Authentic sky130 DRC rules (difftap.short, nwell.5, poly.8 endcap, tap.latchup, licon.1)
 * - LVS (Layout vs Schematic) comparison against target cell topology
 * - Parasitic RC Extraction (R_poly, R_metal, C_gate, C_wire)
 */
export function analyzeMaskGrid(grid, targetSchematic = 'inv') {
  const visitedPmos = new Set();
  const visitedNmos = new Set();
  const transistors = [];
  const activeGateCells = [];
  const drcIssues = [];

  const getCell = (r, c) => {
    if (r < 0 || r >= MASK_ROWS || c < 0 || c >= MASK_COLS) return 0;
    return grid[r * MASK_COLS + c] || 0;
  };

  function floodGate(r, c, actBit, visited, type) {
    const stack = [[r, c]];
    const cells = [];
    while (stack.length) {
      const [cr, cc] = stack.pop();
      const key = `${cr},${cc}`;
      if (visited.has(key)) continue;
      const val = getCell(cr, cc);
      if (!((val & LAYER.POLY) && (val & actBit))) continue;
      visited.add(key);
      cells.push({ r: cr, c: cc });
      stack.push([cr + 1, cc], [cr - 1, cc], [cr, cc + 1], [cr, cc - 1]);
    }
    if (cells.length) {
      const avgR = cells.reduce((s, p) => s + p.r, 0) / cells.length;
      const avgC = cells.reduce((s, p) => s + p.c, 0) / cells.length;
      transistors.push({ type, cells, r: avgR, c: avgC, widthNm: cells.length * 150 });
      cells.forEach((p) => activeGateCells.push({ ...p, type }));
    }
  }

  let hasNwell = false;
  let hasNtap = false;
  let hasPtap = false;
  let hasVddRail = false;
  let hasGndRail = false;
  let polyCells = 0;
  let metalCells = 0;
  let viaCount = 0;

  for (let r = 0; r < MASK_ROWS; r++) {
    for (let c = 0; c < MASK_COLS; c++) {
      const v = getCell(r, c);
      if (v & LAYER.NWELL) hasNwell = true;
      if (v & LAYER.POLY) polyCells++;
      if (v & LAYER.METAL1) {
        metalCells++;
        if (r === 0) hasVddRail = true;
        if (r === MASK_ROWS - 1) hasGndRail = true;
      }
      if (v & LAYER.VIA) viaCount++;
      if (v & LAYER.TAP) {
        if (v & LAYER.NWELL) hasNtap = true;
        else hasPtap = true;
      }

      // DRC 1: difftap.short — P+ and N+ diffusion cannot occupy the same cell
      if ((v & LAYER.PACT) && (v & LAYER.NACT)) {
        drcIssues.push({
          r,
          c,
          severity: 'error',
          code: 'difftap.short',
          message: 'P+ and N+ diffusion overlap — keep wells separated.',
        });
      }

      // DRC 2: nwell.5 — P+ active must reside inside an N-Well
      if ((v & LAYER.PACT) && !(v & LAYER.NWELL)) {
        drcIssues.push({
          r,
          c,
          severity: 'error',
          code: 'nwell.5',
          message: 'P+ diff outside N-Well — enclose inside nwell.',
        });
      }

      // DRC 3: licon.1 — Contact via must connect Metal above to Active/Poly/Tap below
      if (v & LAYER.VIA) {
        const hasBottom = (v & LAYER.PACT) || (v & LAYER.NACT) || (v & LAYER.POLY) || (v & LAYER.TAP);
        const hasTop = v & LAYER.METAL1;
        if (!hasBottom || !hasTop) {
          drcIssues.push({
            r,
            c,
            severity: 'warn',
            code: 'licon.1',
            message: 'Floating licon contact — connect Metal 1 above and silicon/poly below.',
          });
        }
      }

      // Transistor extraction
      if ((v & LAYER.POLY) && (v & LAYER.PACT) && !visitedPmos.has(`${r},${c}`)) {
        floodGate(r, c, LAYER.PACT, visitedPmos, 'PMOS');
      }
      if ((v & LAYER.POLY) && (v & LAYER.NACT) && !visitedNmos.has(`${r},${c}`)) {
        floodGate(r, c, LAYER.NACT, visitedNmos, 'NMOS');
      }
    }
  }

  // DRC 4: poly.8 — Every transistor's polysilicon gate must extend >= 1 cell past the diffusion edge (endcap!)
  transistors.forEach((tr) => {
    const minR = Math.min(...tr.cells.map((p) => p.r));
    const maxR = Math.max(...tr.cells.map((p) => p.r));
    const sampleC = tr.cells[0].c;
    const aboveHasPoly = (getCell(minR - 1, sampleC) & LAYER.POLY) !== 0;
    const belowHasPoly = (getCell(maxR + 1, sampleC) & LAYER.POLY) !== 0;
    if (!aboveHasPoly || !belowHasPoly) {
      drcIssues.push({
        r: !aboveHasPoly ? minR : maxR,
        c: sampleC,
        severity: 'error',
        code: 'poly.8',
        message: 'sky130 poly.8 endcap violation — extend Poly >= 1 cell past Active edge.',
      });
    }
  });

  // DRC 5: tap.latchup — Every active CMOS cell needs an N-Well tap (ntap) & P-Sub tap (ptap) to prevent Latch-Up!
  const pmosCount = transistors.filter((t) => t.type === 'PMOS').length;
  const nmosCount = transistors.filter((t) => t.type === 'NMOS').length;

  if (pmosCount > 0 && !hasNtap) {
    drcIssues.push({
      r: 1,
      c: 2,
      severity: 'error',
      code: 'tap.latchup',
      message: 'Missing N-Well tap (Tap layer inside N-Well) — CMOS Latch-Up risk!',
    });
  }
  if (nmosCount > 0 && !hasPtap) {
    drcIssues.push({
      r: 8,
      c: 2,
      severity: 'error',
      code: 'tap.latchup',
      message: 'Missing P-Substrate tap (Tap layer outside N-Well) — CMOS Latch-Up risk!',
    });
  }

  // True Union-Find electrical connectivity & topological graph LVS extraction
  const netlist = extractMaskNetlist(grid, targetSchematic);

  if (netlist.vddGndShort) {
    drcIssues.push({
      r: 0,
      c: 6,
      severity: 'error',
      code: 'short.vdd_gnd',
      message: 'Catastrophic VDD-to-GND electrical short detected across extracted Metal/Diffusion net!',
    });
  }

  const errorCount = drcIssues.filter((i) => i.severity === 'error').length;
  const warnCount = drcIssues.filter((i) => i.severity === 'warn').length;
  const drcClean = errorCount === 0 && warnCount === 0;

  // LVS (Layout vs Schematic) Check powered by genuine topological graph extraction
  const expectedMap = {
    inv: { pmos: 1, nmos: 1, label: 'sky130_fd_sc_hd__inv_1' },
    nand2: { pmos: 2, nmos: 2, label: 'sky130_fd_sc_hd__nand2_1' },
    sram: { pmos: 2, nmos: 2, label: 'sky130_sram_4t_latch' },
    latchup_bug: { pmos: 1, nmos: 1, label: 'sky130_fd_sc_hd__inv_1' },
    blank: { pmos: 1, nmos: 1, label: 'custom_cmos_cell' },
    custom: { pmos: 1, nmos: 1, label: 'custom_cmos_cell' },
  };
  const exp = expectedMap[targetSchematic] || expectedMap.inv;
  const lvsMatch = Boolean(netlist.lvsMatch && !netlist.vddGndShort && errorCount === 0);
  const lvsSummary = !netlist.lvsMatch
    ? netlist.lvsSummary
    : errorCount > 0
      ? 'Topology matches — clear remaining sky130 DRC errors to sign off LVS'
      : netlist.lvsSummary;

  // Real Parasitic RC Extraction (from cell geometry & sky130 sheet resistances)
  const gateAreaUm2 = activeGateCells.length * 0.15 * 0.15;
  const cGate_fF = gateAreaUm2 * SKY130_PDK.coxFfPerUm2;
  const cWire_fF = metalCells * 0.14 + polyCells * 0.09;
  const rPoly_ohm = polyCells * (SKY130_PDK.polySheetOhmSq * 0.35);
  const rMetal_ohm = metalCells * SKY130_PDK.met1SheetOhmSq + viaCount * 4.5;

  return {
    transistors,
    pmosCount,
    nmosCount,
    totalTransistors: pmosCount + nmosCount,
    viaCount,
    hasNwell,
    hasNtap,
    hasPtap,
    hasVddRail,
    hasGndRail,
    activeGateCells,
    drcIssues,
    errorCount,
    warnCount,
    drcClean,
    netlist,
    lvs: {
      targetLabel: exp.label,
      expectedPmos: exp.pmos,
      expectedNmos: exp.nmos,
      match: lvsMatch,
      summary: lvsSummary,
    },
    parasitics: {
      cGate_fF: Number(cGate_fF.toFixed(2)),
      cWire_fF: Number(cWire_fF.toFixed(2)),
      rPoly_ohm: Math.round(rPoly_ohm),
      rMetal_ohm: Number(rMetal_ohm.toFixed(1)),
    },
  };
}

/**
 * Full-Chip Die Power, PDN IR Voltage Drop & Thermal Solver (Chapter 7 / Tapeout).
 */
export function solveDie({ clockGhz = 2.8, pdnLevel = 'standard' }) {
  const f = clamp(clockGhz, 0.5, 5.0);
  const vCore = 0.72 + 0.115 * Math.pow((f - 0.5) / 4.5, 1.35) * 4.5;
  const vClamped = clamp(vCore, 0.72, 1.28);

  const dynamicW = 14.5 * Math.pow(vClamped, 2) * f;
  const staticW = 3.2 * Math.exp((f - 1.0) * 0.28);
  const totalPowerW = dynamicW + staticW;

  // Peak transient current I = P / V -> IR Drop & Electromigration (EM) current density on Metal 5 PDN
  const peakCurrentA = totalPowerW / vClamped;
  const pdnResistanceMohm = pdnLevel === 'reinforced' ? 0.56 : 1.48;
  const irDropMv = Math.round(peakCurrentA * pdnResistanceMohm);
  const irSignOffPass = irDropMv <= 60;

  // Aggregate copper strap cross-section width (µm) -> current density in mA/µm (limit <= 1.80 mA/µm)
  const strapWidthUm = pdnLevel === 'reinforced' ? 54000 : 25000;
  const emDensity_mAum = Number(((peakCurrentA * 1000) / strapWidthUm).toFixed(2));
  const emPass = emDensity_mAum <= 1.8;

  const ambientC = 32;
  const normalizedLoad = clamp((totalPowerW - 10) / 115, 0, 1);

  const blocks = {
    alu0: { name: 'Execution ALU 0', load: clamp(normalizedLoad * 1.15, 0.08, 1.0) },
    alu1: { name: 'Execution ALU 1', load: clamp(normalizedLoad * 1.08, 0.08, 0.98) },
    regFile: { name: 'Vector Register File', load: clamp(normalizedLoad * 0.95, 0.06, 0.94) },
    l1Cache: { name: 'L1 SRAM Cache', load: clamp(normalizedLoad * 0.62, 0.05, 0.72) },
    l2Cache: { name: 'L2 Shared SRAM', load: clamp(normalizedLoad * 0.45, 0.04, 0.58) },
    pll: { name: 'Clock PLL & H-Tree', load: clamp(normalizedLoad * 0.86, 0.12, 0.88) },
    ioRing: { name: 'High-Speed I/O Ring', load: clamp(normalizedLoad * 0.34, 0.05, 0.46) },
  };

  let peakTempC = ambientC;
  for (const key of Object.keys(blocks)) {
    const t = ambientC + blocks[key].load * 66;
    blocks[key].tempC = t;
    blocks[key].irMv = Math.round(irDropMv * (0.45 + 0.55 * blocks[key].load));
    if (t > peakTempC) peakTempC = t;
  }

  return {
    clockGhz: f,
    pdnLevel,
    vCore: vClamped,
    dynamicW,
    staticW,
    totalPowerW,
    peakCurrentA,
    irDropMv,
    irSignOffPass,
    emDensity_mAum,
    emPass,
    peakTempC,
    thermalPass: peakTempC <= 85,
    normalizedLoad,
    blocks,
  };
}
