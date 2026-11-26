/**
 * SILICA — SkyWater 130nm (sky130A) 6T SRAM Bitcell Analytical Physics Kernel.
 *
 * Solves coupled KCL equilibrium for the 6-transistor bitcell (M1/M3 + M2/M4
 * cross-coupled inverters and M5/M6 pass-gate access FETs) across Hold, Read,
 * and Write modes, extracts 45-degree rotated Seevinck Static Noise Margin
 * (SNM) with exact inscribed square geometry, and emits authentic ngspice decks.
 */

import { SKY130_PDK, SKY130_PVT } from './sky130.js';

const INV_SQRT2 = Math.SQRT1_2;
const CURVE_STEPS = 40; // 41 points [0..40]
const SNM_SAMPLES = 240;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/**
 * Smooth short-channel SkyWater 130nm BSIM-inspired analytical MOSFET I_DS model.
 * Captures subthreshold conduction, DIBL (Vth roll-off with Vds), carrier velocity
 * saturation (electrons saturate at lower Ec than holes), and channel-length
 * modulation lambda. Symmetric for positive and negative Vds (pass-gate safe).
 */
function mosCurrent(vgs, vds, kEff, vth0, { dibl, vSat, lambda, subSlope }) {
  if (vds < 0) {
    return -mosCurrent(vgs - vds, -vds, kEff, vth0, { dibl, vSat, lambda, subSlope });
  }
  const vth = vth0 - dibl * vds;
  const x = clamp((vgs - vth) / subSlope, -40, 40);
  const vov = subSlope * Math.log(1 + Math.exp(x));
  const vdsat = (vov * vSat) / (vov + vSat);
  const vdsEff = Math.min(vds, vdsat);
  return (
    ((kEff * (vov * vdsEff - 0.5 * vdsEff * vdsEff)) / (1 + vdsEff / vSat)) *
    (1 + lambda * vds)
  );
}

/**
 * Solve DC KCL equilibrium at one half-cell storage node:
 *   I_PU(vout) + I_AX(vout) - I_PD(vout) = 0
 * for vout in [0, vddEff] using monotone bisection.
 */
function solveHalfCellVout(vin, vddEff, model, blVoltage, wlActive) {
  const { vthN, vthP, kPd, kPu, kAx, gammaBody, nModel, pModel } = model;

  function kclNetCurrent(vout) {
    const iPd = mosCurrent(vin, vout, kPd, vthN, nModel);
    const iPu = mosCurrent(vddEff - vin, vddEff - vout, kPu, vthP, pModel);
    let iAx = 0;
    if (wlActive) {
      const vSource = Math.min(blVoltage, vout);
      const vthAx =
        vthN + gammaBody * (Math.sqrt(0.65 + Math.max(0, vSource)) - Math.sqrt(0.65));
      if (blVoltage >= vout) {
        // Access FET pulls storage node UP from precharged bitline (Read disturb)
        iAx = mosCurrent(vddEff - vout, blVoltage - vout, kAx, vthAx, nModel);
      } else {
        // Access FET pulls storage node DOWN toward driven low bitline (Write pull-down)
        iAx = -mosCurrent(vddEff - blVoltage, vout - blVoltage, kAx, vthAx, nModel);
      }
    }
    return iPu + iAx - iPd;
  }

  let lo = 0;
  let hi = vddEff;
  for (let iter = 0; iter < 42; iter++) {
    const mid = 0.5 * (lo + hi);
    if (kclNetCurrent(mid) > 0) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return 0.5 * (lo + hi);
}

/**
 * Rotate a 2D curve by 45 degrees into Seevinck coordinates:
 *   u = (x + y) / sqrt(2),  v = (y - x) / sqrt(2)
 * Because VTCs are monotonically decreasing, v is strictly monotonic along both
 * curves, yielding single-valued functions u_L(v) and u_R(v).
 */
function rotateToUv(points) {
  return points
    .map((p) => ({
      u: (p.x + p.y) * INV_SQRT2,
      v: (p.y - p.x) * INV_SQRT2,
    }))
    .sort((a, b) => a.v - b.v);
}

function interpolateUAtV(rotCurve, vTarget) {
  const n = rotCurve.length;
  if (vTarget <= rotCurve[0].v) return rotCurve[0].u;
  if (vTarget >= rotCurve[n - 1].v) return rotCurve[n - 1].u;

  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (rotCurve[mid].v <= vTarget) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const p0 = rotCurve[lo];
  const p1 = rotCurve[hi];
  const dv = p1.v - p0.v;
  const t = Math.abs(dv) > 1e-9 ? (vTarget - p0.v) / dv : 0;
  return p0.u + t * (p1.u - p0.u);
}

/**
 * Numerically compute exact Hold/Read Static Noise Margin (SNM) by finding the
 * largest axis-aligned square inscribed inside both upper and lower butterfly eyes.
 * Returns { snm_mV, upperSquare, lowerSquare, inscribedSquare }.
 */
function computeButterflySnm(curveL, curveR, preferredEye = 'lower') {
  const rotL = rotateToUv(curveL);
  const rotR = rotateToUv(curveR);
  const vMin = Math.max(rotL[0].v, rotR[0].v);
  const vMax = Math.min(rotL[rotL.length - 1].v, rotR[rotR.length - 1].v);

  let bestUpper = { size: 0, x0: 0, y0: 0 };
  let bestLower = { size: 0, x0: 0, y0: 0 };

  for (let i = 0; i <= SNM_SAMPLES; i++) {
    const v = vMin + (i / SNM_SAMPLES) * (vMax - vMin);
    const uL = interpolateUAtV(rotL, v);
    const uR = interpolateUAtV(rotR, v);
    const side = (uL - uR) * INV_SQRT2;

    // Upper-left eye: uL > uR -> bottom-left corner lies on curveR at (uR, v)
    if (side > bestUpper.size) {
      bestUpper = {
        size: side,
        x0: (uR - v) * INV_SQRT2,
        y0: (uR + v) * INV_SQRT2,
      };
    }

    // Lower-right eye: uR > uL -> bottom-left corner lies on curveL at (uL, v)
    if (-side > bestLower.size) {
      bestLower = {
        size: -side,
        x0: (uL - v) * INV_SQRT2,
        y0: (uL + v) * INV_SQRT2,
      };
    }
  }

  const snmVolts = Math.min(bestUpper.size, bestLower.size);
  let chosen;
  if (Math.abs(bestUpper.size - bestLower.size) < 1e-3) {
    chosen = preferredEye === 'upper' ? bestUpper : bestLower;
  } else {
    chosen = bestUpper.size <= bestLower.size ? bestUpper : bestLower;
  }

  return {
    snm_mV: Math.round(snmVolts * 1000),
    inscribedSquare: {
      x0: Number(chosen.x0.toFixed(4)),
      y0: Number(chosen.y0.toFixed(4)),
      size: Number(chosen.size.toFixed(4)),
    },
  };
}

/**
 * Numerically compute exact Write Static Noise Margin (WSNM) by finding the
 * smallest square fitting through the write transition throat between the
 * read-side VTC and write-side VTC in 45-degree rotated coordinates.
 */
function computeWriteSnm(curveL, curveR, writingZeroToQ) {
  const rotL = rotateToUv(curveL);
  const rotR = rotateToUv(curveR);
  const vMin = Math.max(rotL[0].v, rotR[0].v);
  const vMax = Math.min(rotL[rotL.length - 1].v, rotR[rotR.length - 1].v);

  const samples = [];
  for (let i = 0; i <= SNM_SAMPLES; i++) {
    const v = vMin + (i / SNM_SAMPLES) * (vMax - vMin);
    const uL = interpolateUAtV(rotL, v);
    const uR = interpolateUAtV(rotR, v);
    // When writing Q=0 (storedBit=1), open monostable channel has uL > uR.
    // When writing Q=1 (storedBit=0), open monostable channel has uR > uL.
    const diff = writingZeroToQ ? (uL - uR) * INV_SQRT2 : (uR - uL) * INV_SQRT2;
    samples.push({ v, uL, uR, diff });
  }

  let minSample = samples[0];
  if (writingZeroToQ) {
    // New stable point sits at upper-left (v > 0); scan from lower-right end up to main eye peak.
    let peakIdx = SNM_SAMPLES;
    let peakVal = -Infinity;
    for (let i = 0; i <= SNM_SAMPLES; i++) {
      if (samples[i].v > 0 && samples[i].diff > peakVal) {
        peakVal = samples[i].diff;
        peakIdx = i;
      }
    }
    minSample = samples[0];
    for (let i = 0; i <= peakIdx; i++) {
      if (samples[i].diff < minSample.diff) {
        minSample = samples[i];
      }
    }
  } else {
    // Symmetric mirror: new stable point sits at lower-right (v < 0); scan from peak to upper-left end.
    let peakIdx = 0;
    let peakVal = -Infinity;
    for (let i = 0; i <= SNM_SAMPLES; i++) {
      if (samples[i].v < 0 && samples[i].diff > peakVal) {
        peakVal = samples[i].diff;
        peakIdx = i;
      }
    }
    minSample = samples[peakIdx];
    for (let i = peakIdx; i <= SNM_SAMPLES; i++) {
      if (samples[i].diff < minSample.diff) {
        minSample = samples[i];
      }
    }
  }

  const size = Math.max(0, minSample.diff);
  const uBase = writingZeroToQ ? minSample.uR : minSample.uL;

  return {
    writeMargin_mV: Math.round(size * 1000),
    inscribedSquare: {
      x0: Number(((uBase - minSample.v) * INV_SQRT2).toFixed(4)),
      y0: Number(((uBase + minSample.v) * INV_SQRT2).toFixed(4)),
      size: Number(size.toFixed(4)),
    },
  };
}

/**
 * Find coupled DC steady-state node voltages (vQ, vQbar) via fixed-point iteration
 * starting from an initial state (qInit, qbInit).
 */
function solveCoupledOperatingPoint(vddEff, model, blQ, blQb, wlActive, qInit, qbInit) {
  let vQ = qInit;
  let vQb = qbInit;
  for (let iter = 0; iter < 36; iter++) {
    const nextQb = solveHalfCellVout(vQ, vddEff, model, blQb, wlActive);
    const nextQ = solveHalfCellVout(nextQb, vddEff, model, blQ, wlActive);
    if (Math.abs(nextQ - vQ) < 1e-4 && Math.abs(nextQb - vQb) < 1e-4) {
      vQ = nextQ;
      vQb = nextQb;
      break;
    }
    vQ = nextQ;
    vQb = nextQb;
  }
  return { vQ, vQbar: vQb };
}

/**
 * SkyWater 130nm 6T SRAM Bitcell Physics & Butterfly SNM Solver.
 */
export function solveSram6T({
  op = 'hold',
  storedBit = 1,
  cellRatio = 1.6,
  pullUpRatio = 0.85,
  corner = 'tt',
} = {}) {
  const pvt = SKY130_PVT[corner] || SKY130_PVT.tt;
  const vddEff = pvt.vdd;
  const cr = clamp(Number(cellRatio) || 1.6, 0.5, 3.5);
  const pr = clamp(Number(pullUpRatio) || 0.85, 0.35, 2.5);
  const bit = storedBit ? 1 : 0;

  // Sky130 6T transistor dimensions (L = 150nm minimum poly gate)
  const lMinNm = SKY130_PDK.lMinNm;
  const wAxNm = 420;
  const wPdNm = Math.round(wAxNm * cr);
  const wPuNm = Math.round(wAxNm * pr);

  // Thermal subthreshold swing scales with absolute junction temperature T (K)
  const subSlope = 0.07 * ((pvt.tempC + 273.15) / 298.15);

  const model = {
    vthN: 0.45 + pvt.vthShift,
    vthP: 0.45 + pvt.vthShift,
    kAx: 0.27 * (wAxNm / lMinNm) * pvt.muScale,
    kPd: 0.27 * (wPdNm / lMinNm) * pvt.muScale,
    kPu: 0.21 * (wPuNm / lMinNm) * pvt.muScale,
    gammaBody: 0.08,
    nModel: { dibl: 0.11, vSat: 1.5, lambda: 0.15, subSlope },
    pModel: { dibl: 0.08, vSat: 4.0, lambda: 0.15, subSlope },
  };

  // Column write-driver bitline pull-down residual IR drop (~0.12V across column mux)
  const vBlWriteLow = 0.12;

  // Sweep all 3 operating-mode butterfly curves (41 points each over [0, vddEff])
  const holdL = [];
  const holdR = [];
  const readL = [];
  const readR = [];
  const writeL = [];
  const writeR = [];

  const writingZeroToQ = bit === 1;

  for (let i = 0; i <= CURVE_STEPS; i++) {
    const xSweep = (i / CURVE_STEPS) * vddEff;
    const ySweep = ((CURVE_STEPS - i) / CURVE_STEPS) * vddEff;

    // Hold mode (WL = 0V)
    holdL.push({
      x: Number(xSweep.toFixed(4)),
      y: Number(solveHalfCellVout(xSweep, vddEff, model, vddEff, false).toFixed(4)),
    });
    holdR.push({
      x: Number(solveHalfCellVout(ySweep, vddEff, model, vddEff, false).toFixed(4)),
      y: Number(ySweep.toFixed(4)),
    });

    // Read mode (WL = VDD, BL = VDD, BLB = VDD)
    readL.push({
      x: Number(xSweep.toFixed(4)),
      y: Number(solveHalfCellVout(xSweep, vddEff, model, vddEff, true).toFixed(4)),
    });
    readR.push({
      x: Number(solveHalfCellVout(ySweep, vddEff, model, vddEff, true).toFixed(4)),
      y: Number(ySweep.toFixed(4)),
    });

    // Write mode (WL = VDD, driving complement onto BL/BLB to flip storedBit)
    if (writingZeroToQ) {
      // Writing Q=0, Qbar=1: BL = low, BLB = VDD
      writeL.push({
        x: Number(xSweep.toFixed(4)),
        y: Number(solveHalfCellVout(xSweep, vddEff, model, vddEff, true).toFixed(4)),
      });
      writeR.push({
        x: Number(solveHalfCellVout(ySweep, vddEff, model, vBlWriteLow, true).toFixed(4)),
        y: Number(ySweep.toFixed(4)),
      });
    } else {
      // Writing Q=1, Qbar=0: BL = VDD, BLB = low
      writeL.push({
        x: Number(xSweep.toFixed(4)),
        y: Number(solveHalfCellVout(xSweep, vddEff, model, vBlWriteLow, true).toFixed(4)),
      });
      writeR.push({
        x: Number(solveHalfCellVout(ySweep, vddEff, model, vddEff, true).toFixed(4)),
        y: Number(ySweep.toFixed(4)),
      });
    }
  }

  const preferredEye = bit === 1 ? 'lower' : 'upper';
  const holdRes = computeButterflySnm(holdL, holdR, preferredEye);
  const readRes = computeButterflySnm(readL, readR, preferredEye);
  const writeRes = computeWriteSnm(writeL, writeR, writingZeroToQ);

  // Read disturb voltage at the '0'-storing node when WL = VDD and BL = VDD
  const readEq = solveCoupledOperatingPoint(
    vddEff,
    model,
    vddEff,
    vddEff,
    true,
    bit ? vddEff : 0,
    bit ? 0 : vddEff
  );
  const vDisturbVolts = bit ? readEq.vQbar : readEq.vQ;
  const vDisturb_mV = Math.round(vDisturbVolts * 1000);

  const holdSnm_mV = holdRes.snm_mV;
  const readSnm_mV = readRes.snm_mV;
  const writeMargin_mV = writeRes.writeMargin_mV;

  const readUpset = readSnm_mV < 95 || vDisturb_mV > 420;
  const writeFailed = writeMargin_mV < 140;
  const readStable = readSnm_mV >= 165 && !readUpset;
  const writeStable = writeMargin_mV >= 220 && !writeFailed;

  // Active-mode outputs (curves, inscribed square, SNM, bias voltages, Q/Qbar)
  let butterflyL = holdL;
  let butterflyR = holdR;
  let inscribedSquare = holdRes.inscribedSquare;
  let snm_mV = holdSnm_mV;
  let vWL = 0;
  let vBL = vddEff;
  let vBLB = vddEff;
  let vQ = bit ? vddEff : 0;
  let vQbar = bit ? 0 : vddEff;

  if (op === 'read') {
    butterflyL = readL;
    butterflyR = readR;
    inscribedSquare = readRes.inscribedSquare;
    snm_mV = readSnm_mV;
    vWL = vddEff;
    vBL = vddEff;
    vBLB = vddEff;
    vQ = readEq.vQ;
    vQbar = readEq.vQbar;
  } else if (op === 'write') {
    butterflyL = writeL;
    butterflyR = writeR;
    inscribedSquare = writeRes.inscribedSquare;
    snm_mV = writeMargin_mV;
    vWL = vddEff;
    vBL = writingZeroToQ ? 0 : vddEff;
    vBLB = writingZeroToQ ? vddEff : 0;
    if (writeFailed) {
      // Cell resists write and remains stuck near the pre-write contested state
      if (writingZeroToQ) {
        vQ = solveHalfCellVout(0, vddEff, model, vBlWriteLow, true);
        vQbar = solveHalfCellVout(vQ, vddEff, model, vddEff, true);
      } else {
        vQbar = solveHalfCellVout(0, vddEff, model, vBlWriteLow, true);
        vQ = solveHalfCellVout(vQbar, vddEff, model, vddEff, true);
      }
    } else {
      const writeEq = solveCoupledOperatingPoint(
        vddEff,
        model,
        writingZeroToQ ? vBlWriteLow : vddEff,
        writingZeroToQ ? vddEff : vBlWriteLow,
        true,
        bit ? vddEff : 0,
        bit ? 0 : vddEff
      );
      vQ = writeEq.vQ;
      vQbar = writeEq.vQbar;
    }
  } else {
    const holdEq = solveCoupledOperatingPoint(
      vddEff,
      model,
      vddEff,
      vddEff,
      false,
      bit ? vddEff : 0,
      bit ? 0 : vddEff
    );
    vQ = holdEq.vQ;
    vQbar = holdEq.vQbar;
  }

  // Realistic sky130 push-rule 6T SRAM bitcell area scaling with transistor widths (um^2)
  const totalWidthUm = (2 * wPdNm + 2 * wPuNm + 2 * wAxNm) / 1000;
  const cellAreaUm2 = Number((1.15 + totalWidthUm * 0.42).toFixed(2));

  return {
    op,
    storedBit: bit,
    cellRatio: cr,
    pullUpRatio: pr,
    corner: pvt.id,
    vddEff,
    wAxNm,
    wPdNm,
    wPuNm,
    lMinNm,
    vWL: Number(vWL.toFixed(3)),
    vBL: Number(vBL.toFixed(3)),
    vBLB: Number(vBLB.toFixed(3)),
    vQ: Number(vQ.toFixed(3)),
    vQbar: Number(vQbar.toFixed(3)),
    butterflyL,
    butterflyR,
    inscribedSquare,
    snm_mV,
    holdSnm_mV,
    readSnm_mV,
    writeMargin_mV,
    vDisturb_mV,
    readUpset,
    writeFailed,
    readStable,
    writeStable,
    cellAreaUm2,
  };
}

/**
 * Generate an authentic ngspice SkyWater 130nm 6T SRAM bitcell SPICE netlist
 * with exact W/L sizing, PVT corner directives, and live SNM/WM telemetry.
 */
export function generateSramSpice(sramState = {}, solvedInput = null) {
  const solved = solvedInput || solveSram6T(sramState);
  const pvt = SKY130_PVT[solved.corner] || SKY130_PVT.tt;
  const wPdUm = (solved.wPdNm / 1000).toFixed(3);
  const wPuUm = (solved.wPuNm / 1000).toFixed(3);
  const wAxUm = (solved.wAxNm / 1000).toFixed(3);
  const lUm = ((solved.lMinNm || SKY130_PDK.lMinNm) / 1000).toFixed(3);

  const readStatus = solved.readUpset
    ? 'READ UPSET'
    : solved.readStable
      ? 'STABLE'
      : 'MARGINAL';
  const writeStatus = solved.writeFailed
    ? 'WRITE FAIL'
    : solved.writeStable
      ? 'STABLE'
      : 'MARGINAL';

  return `* SILICA -> ngspice SkyWater 130nm (sky130A) 6T SRAM Bitcell Deck
* Corner: ${pvt.cornerName} | Mode: ${solved.op.toUpperCase()} | Stored Bit: ${solved.storedBit}
* Ratios: CR (W_PD/W_AX) = ${solved.cellRatio.toFixed(2)} | PR (W_PU/W_AX) = ${solved.pullUpRatio.toFixed(2)} | Area = ${solved.cellAreaUm2.toFixed(2)} um^2
* Telemetry: Hold SNM = ${solved.holdSnm_mV} mV | Read SNM = ${solved.readSnm_mV} mV (${readStatus}) | V_disturb = ${solved.vDisturb_mV} mV
*            Write Margin = ${solved.writeMargin_mV} mV (${writeStatus}) | V(Q) = ${solved.vQ.toFixed(3)} V | V(QB) = ${solved.vQbar.toFixed(3)} V
.lib "sky130_fd_pr/models/sky130.lib.spice" ${pvt.id}
.temp ${pvt.tempC}

.subckt sky130_sram_6t_bitcell wl bl blb q qb vdd gnd
* Cross-coupled pull-down NMOS (M1/M2)
XMN1 q  qb gnd gnd sky130_fd_pr__nfet_01v8 W=${wPdUm}u L=${lUm}u nf=1 mult=1
XMN2 qb q  gnd gnd sky130_fd_pr__nfet_01v8 W=${wPdUm}u L=${lUm}u nf=1 mult=1
* Cross-coupled pull-up PMOS (M3/M4)
XMP1 q  qb vdd vdd sky130_fd_pr__pfet_01v8 W=${wPuUm}u L=${lUm}u nf=1 mult=1
XMP2 qb q  vdd vdd sky130_fd_pr__pfet_01v8 W=${wPuUm}u L=${lUm}u nf=1 mult=1
* Pass-gate access NMOS (M5/M6)
XMA1 bl  wl q  gnd sky130_fd_pr__nfet_01v8 W=${wAxUm}u L=${lUm}u nf=1 mult=1
XMA2 blb wl qb gnd sky130_fd_pr__nfet_01v8 W=${wAxUm}u L=${lUm}u nf=1 mult=1
.ends sky130_sram_6t_bitcell

Vdd  vdd 0 ${pvt.vdd.toFixed(2)}
Vwl  wl  0 ${solved.vWL.toFixed(2)}
Vbl  bl  0 ${solved.vBL.toFixed(2)}
Vblb blb 0 ${solved.vBLB.toFixed(2)}

XCELL wl bl blb q qb vdd 0 sky130_sram_6t_bitcell
.ic V(q)=${solved.storedBit ? pvt.vdd.toFixed(2) : '0.00'} V(qb)=${solved.storedBit ? '0.00' : pvt.vdd.toFixed(2)}

.op
.tran 2p 1n
.end`;
}
