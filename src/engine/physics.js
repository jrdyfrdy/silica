/**
 * SILICA — Real-Time Analytical VLSI Physics & Layout Kernel
 *
 * Implements:
 * 1. Shichman-Hodges MOSFET analytical model (NMOS & PMOS) with smooth
 *    subthreshold conduction, pinch-off tapering, and channel-length modulation.
 * 2. Complementary CMOS gate network solver (INV, NAND2, NOR2) & VTC curve.
 * 3. Grid-based VLSI mask Design Rule Checker (DRC) & transistor extractor.
 * 4. Full-die dynamic power (P = a*C*V^2*f) & per-block thermal solver.
 */

export const VDD = 1.8;
export const VTH = 0.65;

export const MASK_COLS = 14;
export const MASK_ROWS = 10;

export const LAYER = {
  NWELL: 1,
  PACT: 2,
  NACT: 4,
  POLY: 8,
  VIA: 16,
  METAL1: 32,
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/**
 * Solve a single MOSFET operating point.
 * - NMOS: Source tied to GND (0V). Gate = vGate, Drain = vDrain.
 *         Conduction turns on when vGate > VTH (0.65V).
 * - PMOS: Source tied to VDD (1.8V). Gate = vGate, Drain = vDrain.
 *         vSG = VDD - vGate, vSD = VDD - vDrain.
 *         Conduction turns on when vGate < VDD - VTH (1.15V).
 */
export function solveMosfet({ vGate = 0.0, vDrain = 1.2, polarity = 'nmos' }) {
  const isPmos = polarity === 'pmos';
  const vgsEff = isPmos ? VDD - vGate : vGate;
  const vdsEff = isPmos ? VDD - vDrain : vDrain;

  const kPrime = isPmos ? 1.15 : 2.1; // Mobility ratio (electrons ~2x faster than holes)
  const lambda = 0.08;
  const vov = vgsEff - VTH;

  let region = 'Cutoff';
  let ids = 0;
  let pinchOffRatio = 0;

  if (vov <= 0) {
    region = 'Cutoff';
    // Realistic exponential subthreshold tail (tiny nanoamp-scale leakage)
    const sub = Math.exp((vgsEff - VTH) / 0.08) * (1 - Math.exp(-vdsEff / 0.04));
    ids = 0.015 * sub;
    pinchOffRatio = 0;
  } else if (vdsEff < vov) {
    region = 'Linear';
    ids = kPrime * (vov * vdsEff - 0.5 * vdsEff * vdsEff) * (1 + lambda * vdsEff);
    pinchOffRatio = clamp(vdsEff / Math.max(vov, 0.001), 0, 0.92);
  } else {
    region = 'Saturation';
    ids = 0.5 * kPrime * vov * vov * (1 + lambda * vdsEff);
    pinchOffRatio = clamp(0.92 + 0.08 * clamp((vdsEff - vov) / 1.0, 0, 1), 0.92, 1.0);
  }

  // Visual physics fields normalized [0, 1]
  const gateField = clamp(vgsEff / VDD, 0, 1);
  const depletionDepth = clamp(0.1 + 0.52 * Math.pow(gateField, 0.72), 0.08, 0.65);
  const channelStrength = vov <= -0.12
    ? 0
    : clamp((vgsEff - (VTH - 0.12)) / (VDD - VTH + 0.12), 0, 1);

  const maxIds = 0.5 * 2.1 * Math.pow(VDD - VTH, 2) * (1 + lambda * VDD);
  const normalizedCurrent = clamp(ids / maxIds, 0, 1);
  const carrierSpeed = channelStrength > 0.05
    ? clamp(Math.pow(normalizedCurrent, 0.55) * 1.15, 0, 1)
    : 0;

  // Generate smooth I-V curve at current gate bias
  const ivCurve = [];
  const steps = 32;
  for (let i = 0; i <= steps; i++) {
    const vd = (i / steps) * VDD;
    const vdsLoop = vd;
    let idLoop = 0;
    if (vov <= 0) {
      idLoop = 0.015 * Math.exp((vgsEff - VTH) / 0.08) * (1 - Math.exp(-vdsLoop / 0.04));
    } else if (vdsLoop < vov) {
      idLoop = kPrime * (vov * vdsLoop - 0.5 * vdsLoop * vdsLoop) * (1 + lambda * vdsLoop);
    } else {
      idLoop = 0.5 * kPrime * vov * vov * (1 + lambda * vdsLoop);
    }
    ivCurve.push({ v: vd, i: idLoop });
  }

  return {
    polarity,
    vGate,
    vDrain,
    vgsEff,
    vdsEff,
    vov: Math.max(0, vov),
    region,
    ids_mA: ids,
    maxIds_mA: maxIds,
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
 * Solve a 3D CMOS Logic Gate (Inverter, 2-input NAND, 2-input NOR).
 */
export function solveCmos({ gateType = 'inv', inputA = 0, inputB = 0 }) {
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
    // PMOS in parallel (conducts if A=0 OR B=0)
    // NMOS in series (conducts if A=1 AND B=1)
    p1On = a === 0;
    p2On = b === 0;
    n1On = a === 1;
    n2On = b === 1;
    pullUpPath = p1On || p2On;
    pullDownPath = n1On && n2On;
    output = pullDownPath ? 0 : 1;
  } else {
    // NOR2: PMOS in series (conducts if A=0 AND B=0)
    // NMOS in parallel (conducts if A=1 OR B=1)
    p1On = a === 0;
    p2On = b === 0;
    n1On = a === 1;
    n2On = b === 1;
    pullUpPath = p1On && p2On;
    pullDownPath = n1On || n2On;
    output = pullUpPath ? 1 : 0;
  }

  // Smooth Voltage Transfer Characteristic (VTC) for single-input sweep (with B held active)
  const vtcCurve = [];
  const gain = 14.0;
  const vMid = gateType === 'nand' ? 0.96 : gateType === 'nor' ? 0.84 : 0.90;
  for (let i = 0; i <= 36; i++) {
    const vin = (i / 36) * VDD;
    const vout = VDD / (1 + Math.exp(gain * (vin - vMid)));
    // Short-circuit crowbar current peaks right near V_mid
    const iShort = Math.exp(-Math.pow((vin - vMid) / 0.16, 2));
    vtcCurve.push({ vin, vout, iShort });
  }

  return {
    gateType,
    inputA: a,
    inputB: b,
    output,
    vOut: output ? VDD : 0.0,
    pullUpPath,
    pullDownPath,
    transistors: { p1On, p2On, n1On, n2On },
    staticPower_nW: 0.04,
    vtcCurve,
  };
}

/**
 * Analyze a 2D VLSI mask grid (14x10 bitmask array) to perform:
 * - Transistor extraction (Poly overlapping P+ or N+ Active)
 * - Real-time Design Rule Checks (DRC)
 */
export function analyzeMaskGrid(grid) {
  const visitedPmos = new Set();
  const visitedNmos = new Set();
  const transistors = [];
  const activeGateCells = [];
  const drcIssues = [];

  const getCell = (r, c) => {
    if (r < 0 || r >= MASK_ROWS || c < 0 || c >= MASK_COLS) return 0;
    return grid[r * MASK_COLS + c] || 0;
  };

  // Flood-fill contiguous gate islands to accurately count unique transistors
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
      transistors.push({ type, cells, r: avgR, c: avgC });
      cells.forEach((p) => activeGateCells.push({ ...p, type }));
    }
  }

  let hasNwell = false;
  let hasMetal = false;
  let viaCount = 0;

  for (let r = 0; r < MASK_ROWS; r++) {
    for (let c = 0; c < MASK_COLS; c++) {
      const v = getCell(r, c);
      if (v & LAYER.NWELL) hasNwell = true;
      if (v & LAYER.METAL1) hasMetal = true;
      if (v & LAYER.VIA) viaCount++;

      // DRC Rule 1: P+ and N+ Active cannot overlap
      if ((v & LAYER.PACT) && (v & LAYER.NACT)) {
        drcIssues.push({
          r,
          c,
          severity: 'error',
          code: 'ACT-SHORT',
          message: 'P+ and N+ diffusion overlap — keep wells separated.',
        });
      }

      // DRC Rule 2: P+ Active must reside inside an N-Well
      if ((v & LAYER.PACT) && !(v & LAYER.NWELL)) {
        drcIssues.push({
          r,
          c,
          severity: 'warn',
          code: 'WELL-ENC',
          message: 'P+ Active should sit inside an N-Well.',
        });
      }

      // DRC Rule 3: Contact Via must connect Metal 1 to Active or Poly
      if (v & LAYER.VIA) {
        const hasBottom = (v & LAYER.PACT) || (v & LAYER.NACT) || (v & LAYER.POLY);
        const hasTop = (v & LAYER.METAL1);
        if (!hasBottom || !hasTop) {
          drcIssues.push({
            r,
            c,
            severity: 'warn',
            code: 'VIA-OPEN',
            message: 'Contact via needs Metal 1 above and silicon/poly below.',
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

  const pmosCount = transistors.filter((t) => t.type === 'PMOS').length;
  const nmosCount = transistors.filter((t) => t.type === 'NMOS').length;
  const errorCount = drcIssues.filter((i) => i.severity === 'error').length;
  const warnCount = drcIssues.filter((i) => i.severity === 'warn').length;

  return {
    transistors,
    pmosCount,
    nmosCount,
    totalTransistors: pmosCount + nmosCount,
    viaCount,
    hasNwell,
    hasMetal,
    activeGateCells,
    drcIssues,
    errorCount,
    warnCount,
    drcClean: errorCount === 0 && warnCount === 0,
  };
}

/**
 * Full-Chip Die Power & Thermal Model (Chapter 4).
 * Uses P_dynamic = alpha * C * V^2 * f with realistic DVFS voltage scaling.
 */
export function solveDie({ clockGhz = 2.8 }) {
  const f = clamp(clockGhz, 0.5, 5.0);
  // DVFS curve: higher frequencies require higher supply voltage
  const vCore = 0.72 + 0.115 * Math.pow((f - 0.5) / 4.5, 1.35) * 4.5;
  const vClamped = clamp(vCore, 0.72, 1.28);

  // Dynamic power scales with V^2 * f; leakage scales exponentially with temperature
  const dynamicW = 14.5 * Math.pow(vClamped, 2) * f;
  const staticW = 3.2 * Math.exp((f - 1.0) * 0.28);
  const totalPowerW = dynamicW + staticW;

  const ambientC = 32;
  const normalizedLoad = clamp((totalPowerW - 10) / 115, 0, 1);

  // Per-functional-block thermal intensity (0..1) and temperature (°C)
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
    if (t > peakTempC) peakTempC = t;
  }

  return {
    clockGhz: f,
    vCore: vClamped,
    dynamicW,
    staticW,
    totalPowerW,
    peakTempC,
    normalizedLoad,
    blocks,
  };
}
