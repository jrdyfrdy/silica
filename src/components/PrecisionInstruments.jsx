import { useState, useMemo } from 'react';
import { X, CheckCircle2, AlertTriangle, Activity } from 'lucide-react';
import { VDD } from '../engine/physics';
import { SKY130_PDK, SKY130_PVT } from '../engine/sky130';

const CYAN = '#4fd1e5';
const COPPER = '#e08a4b';
const JADE = '#3ec99a';
const AMBER = '#f59e42';
const SLATE_MUTED = '#6b7988';
const SLATE_LIGHT = '#a3b0be';

const SUPPORTED_CHAPTERS = new Set(['mosfet', 'cmos', 'sram', 'timing', 'rtl']);

const FAMILY_VGS_STEPS = [0.8, 1.1, 1.4, 1.8];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function getPtXY(pt, swapIfVinVout = false) {
  if (!pt) return { x: 0, y: 0 };
  if (Array.isArray(pt)) return { x: Number(pt[0]) || 0, y: Number(pt[1]) || 0 };
  if (pt.x !== undefined && pt.y !== undefined) {
    return { x: Number(pt.x) || 0, y: Number(pt.y) || 0 };
  }
  if (pt.q !== undefined && pt.qb !== undefined) {
    return { x: Number(pt.q) || 0, y: Number(pt.qb) || 0 };
  }
  if (pt.vq !== undefined && pt.vqb !== undefined) {
    return { x: Number(pt.vq) || 0, y: Number(pt.vqb) || 0 };
  }
  if (pt.vin !== undefined && pt.vout !== undefined) {
    return swapIfVinVout
      ? { x: Number(pt.vout) || 0, y: Number(pt.vin) || 0 }
      : { x: Number(pt.vin) || 0, y: Number(pt.vout) || 0 };
  }
  return { x: Number(pt.v1 ?? pt.v ?? 0) || 0, y: Number(pt.v2 ?? pt.i ?? 0) || 0 };
}

function toMillivolts(val) {
  if (val == null || !Number.isFinite(val)) return null;
  return Math.abs(val) <= 2.5 ? val * 1000 : val;
}

function resolveInscribedSquare(sq, vddEff) {
  if (!sq) return null;

  if (Array.isArray(sq) && sq.length >= 4) {
    return { kind: 'poly', pts: sq.slice(0, 4).map((p) => getPtXY(p)) };
  }
  if (Array.isArray(sq.points) && sq.points.length >= 4) {
    return { kind: 'poly', pts: sq.points.slice(0, 4).map((p) => getPtXY(p)) };
  }
  if (Array.isArray(sq.corners) && sq.corners.length >= 4) {
    return { kind: 'poly', pts: sq.corners.slice(0, 4).map((p) => getPtXY(p)) };
  }

  let minX;
  let maxX;
  let minY;
  let maxY;

  if (sq.x0 != null && sq.x1 != null && sq.y0 != null && sq.y1 != null) {
    minX = Math.min(sq.x0, sq.x1);
    maxX = Math.max(sq.x0, sq.x1);
    minY = Math.min(sq.y0, sq.y1);
    maxY = Math.max(sq.y0, sq.y1);
  } else if (sq.x1 != null && sq.x2 != null && sq.y1 != null && sq.y2 != null) {
    minX = Math.min(sq.x1, sq.x2);
    maxX = Math.max(sq.x1, sq.x2);
    minY = Math.min(sq.y1, sq.y2);
    maxY = Math.max(sq.y1, sq.y2);
  } else if (sq.minX != null && sq.maxX != null && sq.minY != null && sq.maxY != null) {
    minX = sq.minX;
    maxX = sq.maxX;
    minY = sq.minY;
    maxY = sq.maxY;
  } else if ((sq.x ?? sq.x0 ?? sq.left ?? sq.q ?? sq.vq) != null) {
    const x = Number(sq.x ?? sq.x0 ?? sq.left ?? sq.q ?? sq.vq);
    const y = Number(sq.y ?? sq.y0 ?? sq.bottom ?? sq.qb ?? sq.vqb ?? 0);
    const w = Number(sq.size ?? sq.side ?? sq.width ?? sq.w ?? sq.snm ?? 0);
    const h = Number(sq.height ?? sq.h ?? w);
    minX = x;
    maxX = x + w;
    if (y + h > vddEff + 0.02 && y - h >= -0.02) {
      minY = y - h;
      maxY = y;
    } else {
      minY = y;
      maxY = y + h;
    }
  } else if ((sq.cx ?? sq.centerX) != null) {
    const cx = Number(sq.cx ?? sq.centerX);
    const cy = Number(sq.cy ?? sq.centerY);
    const half = Number(sq.size ?? sq.side ?? sq.snm ?? 0) * 0.5;
    minX = cx - half;
    maxX = cx + half;
    minY = cy - half;
    maxY = cy + half;
  } else {
    return null;
  }

  if (!Number.isFinite(minX) || !Number.isFinite(maxX) || maxX - minX <= 0.004 || maxY - minY <= 0.004) {
    return null;
  }

  return {
    kind: 'rect',
    minX: clamp(minX, 0, vddEff),
    maxX: clamp(maxX, 0, vddEff),
    minY: clamp(minY, 0, vddEff),
    maxY: clamp(maxY, 0, vddEff),
    side: Math.min(maxX - minX, maxY - minY),
  };
}

/* ============================================================================
 * 1. MOSFET Instrument (I–V Family & Subthreshold Slope)
 * ============================================================================ */
function MosfetInstrument({ mosfetPhysics, activeTab }) {
  const W = 286;
  const H = 148;

  const pvt = SKY130_PVT[mosfetPhysics.corner] || SKY130_PVT.tt;
  const isPmos = mosfetPhysics.polarity === 'pmos';
  const accent = isPmos ? COPPER : CYAN;
  const accentGhost = isPmos ? 'rgba(224, 138, 75, 0.25)' : 'rgba(79, 209, 229, 0.24)';
  const accentHalo = isPmos ? 'rgba(224, 138, 75, 0.26)' : 'rgba(79, 209, 229, 0.26)';
  const vddEff = mosfetPhysics.vddEff || pvt.vdd || VDD;
  const vthEff = mosfetPhysics.vthEff ?? (isPmos ? 0.58 : 0.55) + pvt.vthShift;
  const widthNm = mosfetPhysics.widthNm || 650;
  const lengthNm = mosfetPhysics.lengthNm || 150;
  const aspectRatio = mosfetPhysics.aspectRatio || clamp(widthNm, 420, 2600) / clamp(lengthNm, 150, 600);
  const kBase = isPmos ? 0.105 : 0.27;
  const kEff = kBase * aspectRatio * pvt.muScale;
  const lambda = 0.11 * (SKY130_PDK.lMinNm / clamp(lengthNm, 150, 600));

  const ivData = useMemo(() => {
    const steps = 32;
    const families = FAMILY_VGS_STEPS.map((vgsStep) => {
      const vovStep = vgsStep - vthEff;
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const vd = (i / steps) * vddEff;
        let id = 0;
        if (vovStep <= 0) {
          id =
            0.008 *
            aspectRatio *
            Math.exp(vovStep / 0.085) *
            (1 - Math.exp(-vd / 0.04)) *
            pvt.leakageScale;
        } else if (vd < vovStep) {
          id = kEff * (vovStep * vd - 0.5 * vd * vd) * (1 + lambda * vd);
        } else {
          id = 0.5 * kEff * vovStep * vovStep * (1 + lambda * vd);
        }
        pts.push({ v: vd, i: id });
      }
      return { vgs: vgsStep, pts, endI: pts[pts.length - 1].i };
    });

    const famPeak = families.reduce((m, f) => Math.max(m, f.endI), 0);
    const activePeak = (mosfetPhysics.ivCurve || []).reduce((m, p) => Math.max(m, p.i), 0);
    const maxI = Math.max(0.5, mosfetPhysics.maxIds_mA || 0, famPeak * 1.08, activePeak * 1.08);

    // Saturation pinch-off locus: V_DS = V_ov -> I_D = 0.5 * kEff * V_DS^2 * (1 + lambda * V_DS)
    const locus = [];
    for (let i = 0; i <= 24; i++) {
      const vd = (i / 24) * vddEff;
      const id = 0.5 * kEff * vd * vd * (1 + lambda * vd);
      if (id <= maxI * 1.05) {
        locus.push({ v: vd, i: Math.min(id, maxI) });
      }
    }

    // Pinch-off knee current on active curve at V_DS = V_ov
    const vov = mosfetPhysics.vov || 0;
    const kneeI = vov > 0 ? 0.5 * kEff * vov * vov * (1 + lambda * vov) : 0;

    return { families, maxI, locus, kneeI };
  }, [aspectRatio, kEff, lambda, mosfetPhysics.ivCurve, mosfetPhysics.maxIds_mA, mosfetPhysics.vov, pvt.leakageScale, vddEff, vthEff]);

  const subData = useMemo(() => {
    // Sync directly with physics.js short-channel + thermal subthreshold slope (mV/dec)
    const tempK = (pvt.tempC ?? 25) + 273.15;
    const ssMvDec =
      mosfetPhysics.subthresholdSlope_mVdec || 78 * (tempK / 298.15);
    const nVt = (ssMvDec / 1000) / Math.LN10;
    const vdPlot = Math.max(mosfetPhysics.vdsEff || 0, 0.12);

    const evalLogId = (vgs) => {
      const vovSmooth = 2 * nVt * Math.log(1 + Math.exp((vgs - vthEff) / (2 * nVt)));
      const drainFactor = 1 - Math.exp(-vdPlot / 0.026);
      let id;
      if (vdPlot < vovSmooth) {
        id = kEff * (vovSmooth * vdPlot - 0.5 * vdPlot * vdPlot) * (1 + lambda * vdPlot);
      } else {
        id = 0.5 * kEff * vovSmooth * vovSmooth * (1 + lambda * vdPlot) * drainFactor;
      }
      return Math.log10(Math.max(1e-8, id));
    };

    const curve = [];
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const vgs = (i / steps) * vddEff;
      curve.push({ vgs, logI: evalLogId(vgs) });
    }

    const opVgs = clamp(mosfetPhysics.vgsEff || 0, 0, vddEff);
    const opLogI = evalLogId(opVgs);

    // Pure exponential tangent line showing SS slope across subthreshold region
    const t0 = Math.max(0.06, vthEff - 0.36);
    const t1 = Math.max(t0 + 0.12, vthEff - 0.05);
    const y0 = evalLogId(t0);
    const y1 = y0 + ((t1 - t0) * 1000) / ssMvDec;

    return {
      ssMvDec,
      curve,
      opVgs,
      opLogI,
      slopeLine: { v0: t0, l0: y0, v1: t1, l1: y1 },
    };
  }, [kEff, lambda, mosfetPhysics.subthresholdSlope_mVdec, mosfetPhysics.vdsEff, mosfetPhysics.vgsEff, pvt.tempC, vddEff, vthEff]);

  if (activeTab === 0) {
    const padL = 32;
    const padR = 26;
    const padT = 10;
    const padB = 22;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const toX = (v) => padL + clamp(v / vddEff, 0, 1) * plotW;
    const toY = (id) => padT + plotH - clamp(id / ivData.maxI, 0, 1) * plotH;

    const activePts = (mosfetPhysics.ivCurve || [])
      .map((pt) => `${toX(pt.v).toFixed(1)},${toY(pt.i).toFixed(1)}`)
      .join(' ');
    const locusPts = ivData.locus
      .map((pt) => `${toX(pt.v).toFixed(1)},${toY(pt.i).toFixed(1)}`)
      .join(' ');

    const showKnee = mosfetPhysics.vov > 0.03 && mosfetPhysics.vov < vddEff - 0.02;
    const kneeX = toX(mosfetPhysics.vov);
    const kneeY = toY(ivData.kneeI);

    const opX = toX(mosfetPhysics.vdsEff || 0);
    const opY = toY(mosfetPhysics.ids_mA || 0);

    // De-collide family curve labels on right margin
    const placedLabels = [];
    const familyLabels = ivData.families
      .slice()
      .reverse()
      .map((f) => {
        const rawY = toY(f.endI);
        let y = clamp(rawY + 3, padT + 7, padT + plotH - 2);
        for (const prevY of placedLabels) {
          if (Math.abs(y - prevY) < 9.5) {
            y = prevY + 9.5;
          }
        }
        if (y <= padT + plotH) {
          placedLabels.push(y);
          return { vgs: f.vgs, y };
        }
        return null;
      })
      .filter(Boolean);

    const regimeCol =
      mosfetPhysics.region === 'Saturation'
        ? JADE
        : mosfetPhysics.region === 'Linear'
          ? accent
          : SLATE_LIGHT;

    return (
      <>
        <svg className="inst-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="MOSFET I-V family characteristic">
          {/* Subtle cleanroom grid */}
          {[0.25, 0.5, 0.75, 1].map((f) => {
            const y = padT + plotH * (1 - f);
            return (
              <line
                key={`hg-${f}`}
                x1={padL}
                y1={y}
                x2={padL + plotW}
                y2={y}
                stroke="rgba(255,255,255,0.06)"
                strokeWidth="1"
              />
            );
          })}
          {[0.333, 0.666, 1].map((f) => {
            const x = padL + plotW * f;
            return (
              <line
                key={`vg-${f}`}
                x1={x}
                y1={padT}
                x2={x}
                y2={padT + plotH}
                stroke="rgba(255,255,255,0.05)"
                strokeWidth="1"
              />
            );
          })}

          {/* Axes */}
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="rgba(255,255,255,0.2)" />
          <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="rgba(255,255,255,0.2)" />

          {/* Saturation parabolic boundary locus */}
          {locusPts && (
            <polyline
              fill="none"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="1.1"
              strokeDasharray="3 3"
              points={locusPts}
            />
          )}

          {/* 4 swept V_GS ghost family curves */}
          {ivData.families.map((fam) => {
            const pts = fam.pts
              .map((p) => `${toX(p.v).toFixed(1)},${toY(p.i).toFixed(1)}`)
              .join(' ');
            return (
              <polyline
                key={fam.vgs}
                fill="none"
                stroke={accentGhost}
                strokeWidth="1.25"
                points={pts}
              />
            );
          })}

          {/* Family labels */}
          {familyLabels.map((lbl) => (
            <text
              key={lbl.vgs}
              x={padL + plotW + 3}
              y={lbl.y}
              fill={SLATE_MUTED}
              fontSize="7.5"
              fontFamily="JetBrains Mono, monospace"
            >
              {lbl.vgs.toFixed(1)}V
            </text>
          ))}

          {/* Active V_GS curve */}
          {activePts && (
            <polyline
              fill="none"
              stroke={accent}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={activePts}
            />
          )}

          {/* Pinch-off knee (V_DS = V_ov) */}
          {showKnee && (
            <g>
              <line
                x1={kneeX}
                y1={kneeY}
                x2={kneeX}
                y2={padT + plotH}
                stroke="rgba(255,255,255,0.24)"
                strokeWidth="1"
                strokeDasharray="2.5 2.5"
              />
              <circle
                cx={kneeX}
                cy={kneeY}
                r="3.2"
                fill="#0b0e13"
                stroke={JADE}
                strokeWidth="1.5"
              />
              <text
                x={clamp(kneeX + 4, padL + 4, padL + plotW - 22)}
                y={padT + plotH - 4}
                fill={JADE}
                fontSize="7.5"
                fontFamily="JetBrains Mono, monospace"
              >
                V_ov
              </text>
            </g>
          )}

          {/* Glowing operating point */}
          <circle cx={opX} cy={opY} r="8.5" fill={accentHalo} />
          <circle cx={opX} cy={opY} r="4.2" fill={accent} stroke="#0b0e13" strokeWidth="1.5" />

          {/* Axis ticks & titles */}
          <text x={padL - 4} y={padT + 6} textAnchor="end" fill={SLATE_MUTED} fontSize="8" fontFamily="JetBrains Mono, monospace">
            {ivData.maxI >= 10 ? ivData.maxI.toFixed(0) : ivData.maxI.toFixed(1)}
          </text>
          <text x={padL - 4} y={padT + plotH * 0.5 + 3} textAnchor="end" fill={SLATE_MUTED} fontSize="8" fontFamily="JetBrains Mono, monospace">
            {(ivData.maxI * 0.5).toFixed(1)}
          </text>
          <text x={padL - 4} y={padT + plotH} textAnchor="end" fill={SLATE_MUTED} fontSize="8" fontFamily="JetBrains Mono, monospace">
            0
          </text>
          <text x={3} y={padT + 6} fill={SLATE_LIGHT} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            mA
          </text>

          <text x={padL} y={H - 5} fill={SLATE_MUTED} fontSize="8" fontFamily="JetBrains Mono, monospace">
            0
          </text>
          <text x={padL + plotW * 0.5} y={H - 5} textAnchor="middle" fill={SLATE_LIGHT} fontSize="8" fontFamily="JetBrains Mono, monospace">
            |V_DS| (V)
          </text>
          <text x={padL + plotW} y={H - 5} textAnchor="end" fill={SLATE_MUTED} fontSize="8" fontFamily="JetBrains Mono, monospace">
            {vddEff.toFixed(1)}V
          </text>
        </svg>

        <div className="inst-footer">
          <div className="inst-stat">
            <span className="inst-stat-k">I_D</span>
            <span className="inst-stat-v mono" style={{ color: accent }}>
              {mosfetPhysics.ids_mA < 0.01 ? '0.00' : mosfetPhysics.ids_mA.toFixed(2)} mA
            </span>
          </div>
          <div className="inst-stat">
            <span className="inst-stat-k">V_ov</span>
            <span className="inst-stat-v mono">{(mosfetPhysics.vov || 0).toFixed(2)} V</span>
          </div>
          <div className="inst-stat">
            <span className="inst-stat-k">Regime</span>
            <span className="inst-stat-v mono" style={{ color: regimeCol }}>
              {mosfetPhysics.region}
            </span>
          </div>
        </div>
      </>
    );
  }

  // Tab 1: Subthreshold log10(I_D) vs V_GS
  const padL = 34;
  const padR = 12;
  const padT = 12;
  const padB = 22;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const logMin = -7;
  const logMax = 1.2;

  const toX = (v) => padL + clamp(v / vddEff, 0, 1) * plotW;
  const toY = (logI) => padT + plotH - clamp((logI - logMin) / (logMax - logMin), 0, 1) * plotH;

  const curvePts = subData.curve
    .map((p) => `${toX(p.vgs).toFixed(1)},${toY(p.logI).toFixed(1)}`)
    .join(' ');

  const vthX = toX(vthEff);
  const opX = toX(subData.opVgs);
  const opY = toY(subData.opLogI);

  return (
    <>
      <svg className="inst-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="MOSFET subthreshold transfer characteristic">
        {/* Log decade gridlines */}
        {[-6, -4, -2, 0].map((dec) => {
          const y = toY(dec);
          return (
            <g key={dec}>
              <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke="rgba(255,255,255,0.06)" />
              <text
                x={padL - 4}
                y={y + 2.8}
                textAnchor="end"
                fill={SLATE_MUTED}
                fontSize="7.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {dec === 0 ? '1m' : `1e${dec}`}
              </text>
            </g>
          );
        })}

        {/* Axes */}
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="rgba(255,255,255,0.2)" />
        <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="rgba(255,255,255,0.2)" />

        {/* Subthreshold shaded region [0, V_th] */}
        <rect
          x={padL}
          y={padT}
          width={Math.max(0, vthX - padL)}
          height={plotH}
          fill="rgba(255,255,255,0.025)"
        />

        {/* Linear subthreshold slope tangent line (SS ≈ 78 mV/dec) */}
        <line
          x1={toX(subData.slopeLine.v0)}
          y1={toY(subData.slopeLine.l0)}
          x2={toX(subData.slopeLine.v1)}
          y2={toY(subData.slopeLine.l1)}
          stroke={JADE}
          strokeWidth="1.4"
          strokeDasharray="3.5 2.5"
        />

        {/* Threshold V_th marker */}
        <line
          x1={vthX}
          y1={padT}
          x2={vthX}
          y2={padT + plotH}
          stroke={COPPER}
          strokeOpacity="0.65"
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />
        <text
          x={vthX + 4}
          y={padT + 9}
          fill={COPPER}
          fontSize="8"
          fontFamily="JetBrains Mono, monospace"
        >
          V_th={vthEff.toFixed(2)}V
        </text>

        {/* SS slope badge inside plot */}
        <text
          x={padL + 6}
          y={padT + 20}
          fill={JADE}
          fontSize="8"
          fontFamily="JetBrains Mono, monospace"
        >
          SS≈{Math.round(subData.ssMvDec)}mV/dec
        </text>

        {/* log10(I_D) curve */}
        <polyline
          fill="none"
          stroke={accent}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={curvePts}
        />

        {/* Live operating point */}
        <circle cx={opX} cy={opY} r="8" fill={accentHalo} />
        <circle cx={opX} cy={opY} r="4" fill={accent} stroke="#0b0e13" strokeWidth="1.5" />

        {/* Axis labels */}
        <text x={padL} y={H - 5} fill={SLATE_MUTED} fontSize="8" fontFamily="JetBrains Mono, monospace">
          0V
        </text>
        <text x={padL + plotW * 0.5} y={H - 5} textAnchor="middle" fill={SLATE_LIGHT} fontSize="8" fontFamily="JetBrains Mono, monospace">
          |V_GS| (V)
        </text>
        <text x={padL + plotW} y={H - 5} textAnchor="end" fill={SLATE_MUTED} fontSize="8" fontFamily="JetBrains Mono, monospace">
          {vddEff.toFixed(1)}V
        </text>
      </svg>

      <div className="inst-footer">
        <div className="inst-stat">
          <span className="inst-stat-k">g_m</span>
          <span className="inst-stat-v mono" style={{ color: CYAN }}>
            {(mosfetPhysics.gm_mS || 0).toFixed(2)} mS
          </span>
        </div>
        <div className="inst-stat">
          <span className="inst-stat-k">C_g</span>
          <span className="inst-stat-v mono" style={{ color: COPPER }}>
            {(mosfetPhysics.cGate_fF || 0).toFixed(2)} fF
          </span>
        </div>
        <div className="inst-stat">
          <span className="inst-stat-k">SS</span>
          <span className="inst-stat-v mono" style={{ color: JADE }}>
            {Math.round(subData.ssMvDec)} mV/dec
          </span>
        </div>
      </div>
    </>
  );
}

/* ============================================================================
 * 2. CMOS Instrument (Transient Switching & VTC Noise Margins)
 * ============================================================================ */
function CmosInstrument({ cmosSolved, activeTab }) {
  const W = 286;
  const H = 152;
  const vddEff = cmosSolved.vddEff || VDD;
  const tpHL = Math.max(12, cmosSolved.tpHL_ps || 80);
  const tpLH = Math.max(12, cmosSolved.tpLH_ps || 80);

  const transientData = useMemo(() => {
    const maxTp = Math.max(tpHL, tpLH);
    // Keep window stable around 1200ps for typical sizes so Wp/Wn changes look visually dramatic
    const tMax = Math.max(1200, Math.ceil((maxTp * 7.2) / 200) * 200);
    const t1 = tMax * 0.16; // Rising input edge -> falling V_out (tpHL)
    const t2 = tMax * 0.56; // Falling input edge -> rising V_out (tpLH)
    const edgeTr = tMax * 0.025;
    const tauHL = tpHL / Math.LN2;
    const tauLH = tpLH / Math.LN2;

    const steps = 96;
    const vinPts = [];
    const voutFallPts = [];
    const voutRisePts = [];
    const iddPts = [];

    const vAtT2 = vddEff * Math.exp(-Math.max(0, t2 - t1) / tauHL);

    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * tMax;

      // Smooth fast-edge input step
      let vin = 0;
      if (t < t1) {
        vin = 0;
      } else if (t < t1 + edgeTr) {
        vin = vddEff * ((t - t1) / edgeTr);
      } else if (t < t2) {
        vin = vddEff;
      } else if (t < t2 + edgeTr) {
        vin = vddEff * (1 - (t - t2) / edgeTr);
      } else {
        vin = 0;
      }
      vinPts.push({ t, v: vin });

      // Realistic RC exponential V_out(t)
      let vout;
      if (t <= t1) {
        vout = vddEff;
      } else if (t <= t2) {
        vout = vddEff * Math.exp(-(t - t1) / tauHL);
      } else {
        vout = vAtT2 + (vddEff - vAtT2) * (1 - Math.exp(-(t - t2) / tauLH));
      }

      if (t <= t2) {
        voutFallPts.push({ t, v: vout });
      }
      if (t >= t2) {
        voutRisePts.push({ t, v: vout });
      }

      // Transient I_DD(t): crowbar spike at HL edge + dynamic charging pulse + crowbar at LH edge
      const crowbar1 = 0.42 * Math.exp(-Math.pow((t - (t1 + edgeTr * 0.5)) / Math.max(14, edgeTr * 1.1), 2));
      const crowbar2 = 0.35 * Math.exp(-Math.pow((t - (t2 + edgeTr * 0.5)) / Math.max(14, edgeTr * 1.1), 2));
      const chargeDyn =
        t >= t2 ? 0.85 * Math.exp(-(t - t2) / Math.max(24, tauLH * 0.85)) * (1 - Math.exp(-(t - t2) / Math.max(6, edgeTr * 0.4))) : 0;
      iddPts.push({ t, i: clamp(crowbar1 + crowbar2 + chargeDyn, 0, 1) });
    }

    return {
      tMax,
      t1,
      t2,
      tCrossHL: t1 + tpHL,
      tCrossLH: t2 + tpLH,
      vinPts,
      voutFallPts,
      voutRisePts,
      iddPts,
    };
  }, [tpHL, tpLH, vddEff]);

  const vtcMetrics = useMemo(() => {
    const vMid = cmosSolved.vMid ?? vddEff * 0.5;
    // Compute exact unity-gain (dVout/dVin = -1) points for NM_L & NM_H
    const gain = 14.0;
    const disc = Math.sqrt(Math.max(0.01, 1 - 4 / (gain * vddEff)));
    const uOH = 0.5 * (1 + disc);
    const uOL = 0.5 * (1 - disc);
    const deltaV = Math.log(uOH / Math.max(1e-4, 1 - uOH)) / gain;

    const vIL = clamp(vMid - deltaV, 0.04, vddEff - 0.04);
    const vIH = clamp(vMid + deltaV, 0.04, vddEff - 0.04);
    const vOH = uOH * vddEff;
    const vOL = uOL * vddEff;

    const nmL = Math.max(0, vIL - vOL);
    const nmH = Math.max(0, vOH - vIH);
    return { vMid, vIL, vIH, vOH, vOL, nmL, nmH };
  }, [cmosSolved.vMid, vddEff]);

  if (activeTab === 0) {
    const padL = 30;
    const padR = 10;
    const vTop = 16;
    const vBot = 92;
    const vH = vBot - vTop;
    const iTop = 104;
    const iBot = 128;
    const iH = iBot - iTop;
    const plotW = W - padL - padR;

    const toX = (t) => padL + clamp(t / transientData.tMax, 0, 1) * plotW;
    const toVY = (v) => vBot - clamp(v / vddEff, 0, 1) * vH;
    const toIY = (i) => iBot - clamp(i, 0, 1) * iH;

    const vinPoly = transientData.vinPts.map((p) => `${toX(p.t).toFixed(1)},${toVY(p.v).toFixed(1)}`).join(' ');
    const fallPoly = transientData.voutFallPts.map((p) => `${toX(p.t).toFixed(1)},${toVY(p.v).toFixed(1)}`).join(' ');
    const risePoly = transientData.voutRisePts.map((p) => `${toX(p.t).toFixed(1)},${toVY(p.v).toFixed(1)}`).join(' ');
    const iddLine = transientData.iddPts.map((p) => `${toX(p.t).toFixed(1)},${toIY(p.i).toFixed(1)}`).join(' ');
    const iddArea = `${padL},${iBot} ${iddLine} ${padL + plotW},${iBot}`;

    const midY = toVY(vddEff * 0.5);
    const xHL = toX(transientData.tCrossHL);
    const xLH = toX(transientData.tCrossLH);
    const skewGood = (cmosSolved.skewRatio || 1) <= 1.2;

    return (
      <>
        <svg className="inst-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="CMOS transient switching waveform">
          {/* Legend strip */}
          <g fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            <line x1={padL} y1={7} x2={padL + 12} y2={7} stroke={SLATE_LIGHT} strokeWidth="1.2" strokeDasharray="3 2" />
            <text x={padL + 15} y={9.5} fill={SLATE_MUTED}>V_in</text>
            <line x1={padL + 46} y1={7} x2={padL + 58} y2={7} stroke={CYAN} strokeWidth="2" />
            <text x={padL + 61} y={9.5} fill={CYAN}>Fall</text>
            <line x1={padL + 90} y1={7} x2={padL + 102} y2={7} stroke={COPPER} strokeWidth="2" />
            <text x={padL + 105} y={9.5} fill={COPPER}>Rise</text>
            <line x1={padL + 136} y1={7} x2={padL + 148} y2={7} stroke={AMBER} strokeWidth="1.8" />
            <text x={padL + 151} y={9.5} fill={AMBER}>I_DD</text>
          </g>

          {/* Voltage lane axes & 50% threshold line */}
          <line x1={padL} y1={vTop} x2={padL} y2={vBot} stroke="rgba(255,255,255,0.2)" />
          <line x1={padL} y1={vBot} x2={padL + plotW} y2={vBot} stroke="rgba(255,255,255,0.2)" />
          <line
            x1={padL}
            y1={midY}
            x2={padL + plotW}
            y2={midY}
            stroke="rgba(255,255,255,0.12)"
            strokeDasharray="2.5 3"
          />

          {/* V_in(t) muted dashed input step */}
          <polyline
            fill="none"
            stroke="rgba(163, 176, 190, 0.55)"
            strokeWidth="1.35"
            strokeDasharray="4 2.5"
            points={vinPoly}
          />

          {/* V_out(t) realistic RC fall (cyan) + rise (copper) */}
          <polyline fill="none" stroke={CYAN} strokeWidth="2.1" strokeLinecap="round" points={fallPoly} />
          <polyline fill="none" stroke={COPPER} strokeWidth="2.1" strokeLinecap="round" points={risePoly} />

          {/* 50% propagation crossing markers */}
          <line x1={toX(transientData.t1)} y1={midY} x2={xHL} y2={midY} stroke={CYAN} strokeWidth="1.4" />
          <circle cx={xHL} cy={midY} r="3" fill={CYAN} stroke="#0b0e13" strokeWidth="1.2" />

          <line x1={toX(transientData.t2)} y1={midY} x2={xLH} y2={midY} stroke={COPPER} strokeWidth="1.4" />
          <circle cx={xLH} cy={midY} r="3" fill={COPPER} stroke="#0b0e13" strokeWidth="1.2" />

          {/* Voltage Y labels */}
          <text x={padL - 4} y={vTop + 5} textAnchor="end" fill={SLATE_MUTED} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            {vddEff.toFixed(1)}
          </text>
          <text x={padL - 4} y={midY + 2.5} textAnchor="end" fill={SLATE_MUTED} fontSize="7" fontFamily="JetBrains Mono, monospace">
            50%
          </text>
          <text x={padL - 4} y={vBot} textAnchor="end" fill={SLATE_MUTED} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            0V
          </text>

          {/* Transient I_DD(t) current lane */}
          <line x1={padL} y1={iBot} x2={padL + plotW} y2={iBot} stroke="rgba(255,255,255,0.16)" />
          <polygon fill="rgba(245, 158, 66, 0.22)" points={iddArea} />
          <polyline fill="none" stroke={AMBER} strokeWidth="1.5" points={iddLine} />
          <text x={padL - 4} y={iTop + 13} textAnchor="end" fill={AMBER} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            I_DD
          </text>

          {/* Time axis */}
          <text x={padL} y={H - 5} fill={SLATE_MUTED} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            0ps
          </text>
          <text x={padL + plotW * 0.5} y={H - 5} textAnchor="middle" fill={SLATE_MUTED} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            {Math.round(transientData.tMax * 0.5)}ps
          </text>
          <text x={padL + plotW} y={H - 5} textAnchor="end" fill={SLATE_MUTED} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            {Math.round(transientData.tMax)}ps
          </text>
        </svg>

        <div className="inst-footer">
          <div className="inst-stat">
            <span className="inst-stat-k">t_pHL</span>
            <span className="inst-stat-v mono" style={{ color: CYAN }}>
              {Math.round(tpHL)} ps
            </span>
          </div>
          <div className="inst-stat">
            <span className="inst-stat-k">t_pLH</span>
            <span className="inst-stat-v mono" style={{ color: COPPER }}>
              {Math.round(tpLH)} ps
            </span>
          </div>
          <div className="inst-stat">
            <span className="inst-stat-k">Skew</span>
            <span className="inst-stat-v mono" style={{ color: skewGood ? JADE : AMBER }}>
              {(cmosSolved.skewRatio || 1).toFixed(2)}×
            </span>
          </div>
        </div>
      </>
    );
  }

  // Tab 1: VTC Margins
  const padL = 32;
  const padR = 12;
  const padT = 12;
  const padB = 22;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toX = (v) => padL + clamp(v / vddEff, 0, 1) * plotW;
  const toY = (v) => padT + plotH - clamp(v / vddEff, 0, 1) * plotH;

  const vtcPts = (cmosSolved.vtcCurve || [])
    .map((pt) => `${toX(pt.vin).toFixed(1)},${toY(pt.vout).toFixed(1)}`)
    .join(' ');
  const spikePts = (cmosSolved.vtcCurve || [])
    .map((pt) => `${toX(pt.vin).toFixed(1)},${(padT + plotH - (pt.iShort || 0) * plotH * 0.42).toFixed(1)}`)
    .join(' ');

  const xIL = toX(vtcMetrics.vIL);
  const xIH = toX(vtcMetrics.vIH);
  const xM = toX(vtcMetrics.vMid);
  const yM = toY(vtcMetrics.vMid);

  const curVin = cmosSolved.inputA ? vddEff : 0;
  const opX = toX(curVin);
  const opY = toY(cmosSolved.vOut ?? 0);

  return (
    <>
      <svg className="inst-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="CMOS VTC and noise margins">
        {/* Shaded NM_L region [0, V_IL] */}
        <rect
          x={padL}
          y={padT}
          width={Math.max(0, xIL - padL)}
          height={plotH}
          fill="rgba(79, 209, 229, 0.1)"
        />
        <line x1={xIL} y1={padT} x2={xIL} y2={padT + plotH} stroke="rgba(79, 209, 229, 0.4)" strokeDasharray="2.5 2.5" />
        <text x={padL + Math.max(4, (xIL - padL) * 0.5)} y={padT + plotH - 6} textAnchor="middle" fill={CYAN} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
          NM_L
        </text>

        {/* Shaded NM_H region [V_IH, V_DD] */}
        <rect
          x={xIH}
          y={padT}
          width={Math.max(0, padL + plotW - xIH)}
          height={plotH}
          fill="rgba(224, 138, 75, 0.1)"
        />
        <line x1={xIH} y1={padT} x2={xIH} y2={padT + plotH} stroke="rgba(224, 138, 75, 0.4)" strokeDasharray="2.5 2.5" />
        <text x={xIH + Math.max(4, (padL + plotW - xIH) * 0.5)} y={padT + 12} textAnchor="middle" fill={COPPER} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
          NM_H
        </text>

        {/* Axes & unity diagonal */}
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="rgba(255,255,255,0.2)" />
        <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="rgba(255,255,255,0.2)" />
        <line
          x1={padL}
          y1={padT + plotH}
          x2={padL + plotW}
          y2={padT}
          stroke="rgba(255,255,255,0.14)"
          strokeDasharray="3 3"
        />

        {/* Crowbar current bell */}
        {spikePts && (
          <polyline
            fill="none"
            stroke="rgba(245, 158, 66, 0.45)"
            strokeWidth="1.25"
            strokeDasharray="3 2"
            points={spikePts}
          />
        )}

        {/* VTC Curve */}
        {vtcPts && (
          <polyline fill="none" stroke={CYAN} strokeWidth="2.2" strokeLinecap="round" points={vtcPts} />
        )}

        {/* Switching Threshold V_M marker */}
        <line x1={xM} y1={yM} x2={xM} y2={padT + plotH} stroke="rgba(62, 201, 154, 0.5)" strokeDasharray="2 2" />
        <line x1={padL} y1={yM} x2={xM} y2={yM} stroke="rgba(62, 201, 154, 0.5)" strokeDasharray="2 2" />
        <circle cx={xM} cy={yM} r="6.5" fill="rgba(62, 201, 154, 0.22)" />
        <circle cx={xM} cy={yM} r="3.4" fill={JADE} stroke="#0b0e13" strokeWidth="1.3" />
        <text x={xM + 6} y={yM - 4} fill={JADE} fontSize="8" fontFamily="JetBrains Mono, monospace">
          V_M
        </text>

        {/* Live DC operating point */}
        <circle cx={opX} cy={opY} r="3.8" fill={COPPER} stroke="#0b0e13" strokeWidth="1.4" />

        {/* Axis ticks */}
        <text x={padL - 4} y={padT + 5} textAnchor="end" fill={SLATE_MUTED} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
          {vddEff.toFixed(1)}
        </text>
        <text x={padL - 4} y={padT + plotH} textAnchor="end" fill={SLATE_MUTED} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
          0
        </text>
        <text x={padL} y={H - 5} fill={SLATE_MUTED} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
          0V
        </text>
        <text x={padL + plotW * 0.5} y={H - 5} textAnchor="middle" fill={SLATE_LIGHT} fontSize="8" fontFamily="JetBrains Mono, monospace">
          V_in (V)
        </text>
        <text x={padL + plotW} y={H - 5} textAnchor="end" fill={SLATE_MUTED} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
          {vddEff.toFixed(1)}V
        </text>
      </svg>

      <div className="inst-footer">
        <div className="inst-stat">
          <span className="inst-stat-k">NM_L</span>
          <span className="inst-stat-v mono" style={{ color: CYAN }}>
            {vtcMetrics.nmL.toFixed(2)} V
          </span>
        </div>
        <div className="inst-stat">
          <span className="inst-stat-k">NM_H</span>
          <span className="inst-stat-v mono" style={{ color: COPPER }}>
            {vtcMetrics.nmH.toFixed(2)} V
          </span>
        </div>
        <div className="inst-stat">
          <span className="inst-stat-k">V_M</span>
          <span className="inst-stat-v mono" style={{ color: JADE }}>
            {vtcMetrics.vMid.toFixed(2)} V
          </span>
        </div>
      </div>
    </>
  );
}

/* ============================================================================
 * 3. 6T SRAM Butterfly Curve & Inscribed SNM Eye
 * ============================================================================ */
function SramInstrument({ sramSolved }) {
  const W = 286;
  const H = 154;

  if (!sramSolved) {
    return (
      <div className="inst-empty mono">
        Awaiting 6T SRAM butterfly solver...
      </div>
    );
  }

  const vddEff = sramSolved.vddEff ?? sramSolved.vdd ?? VDD;
  const padL = 28;
  const padT = 10;
  const plotSize = 124; // Exact 1:1 square so the inscribed SNM square is geometrically true!

  const toX = (v) => padL + clamp(v / vddEff, 0, 1) * plotSize;
  const toY = (v) => padT + plotSize - clamp(v / vddEff, 0, 1) * plotSize;

  const leftPts = (sramSolved.butterflyL || [])
    .map((pt) => {
      const p = getPtXY(pt, false);
      return `${toX(p.x).toFixed(1)},${toY(p.y).toFixed(1)}`;
    })
    .join(' ');

  const rightPts = (sramSolved.butterflyR || [])
    .map((pt) => {
      const p = getPtXY(pt, true);
      return `${toX(p.x).toFixed(1)},${toY(p.y).toFixed(1)}`;
    })
    .join(' ');

  const holdSnmMv = toMillivolts(
    sramSolved.holdSnm_mV ?? sramSolved.holdSnmMv ?? sramSolved.snmHold_mV ?? sramSolved.holdSnm
  );
  const readSnmMv = toMillivolts(
    sramSolved.readSnm_mV ?? sramSolved.readSnmMv ?? sramSolved.snmRead_mV ?? sramSolved.readSnm
  );
  const writeMarginMv = toMillivolts(
    sramSolved.writeMargin_mV ?? sramSolved.writeMarginMv ?? sramSolved.wm_mV ?? sramSolved.writeMargin
  );

  const crVal = sramSolved.cellRatio ?? sramSolved.cr ?? sramSolved.CR;
  const prVal = sramSolved.pullUpRatio ?? sramSolved.pullupRatio ?? sramSolved.pr ?? sramSolved.PR;

  const readUpset =
    typeof sramSolved.readUpset === 'boolean'
      ? sramSolved.readUpset
      : typeof sramSolved.isReadUpset === 'boolean'
        ? sramSolved.isReadUpset
        : typeof sramSolved.readStable === 'boolean'
          ? !sramSolved.readStable
          : readSnmMv != null && readSnmMv < 100;

  const writeFail =
    typeof sramSolved.writeFailed === 'boolean'
      ? sramSolved.writeFailed
      : typeof sramSolved.writeFail === 'boolean'
        ? sramSolved.writeFail
        : typeof sramSolved.isWriteFail === 'boolean'
          ? sramSolved.isWriteFail
          : typeof sramSolved.writeStable === 'boolean'
            ? !sramSolved.writeStable
            : typeof sramSolved.writeSuccess === 'boolean'
              ? !sramSolved.writeSuccess
              : typeof sramSolved.writable === 'boolean'
                ? !sramSolved.writable
                : writeMarginMv != null && writeMarginMv < 100;

  const isStable =
    (typeof sramSolved.stable === 'boolean' ? sramSolved.stable : true) &&
    !readUpset &&
    !writeFail;

  const eyeColor = isStable ? JADE : AMBER;
  const eyeFill = isStable ? 'rgba(62, 201, 154, 0.24)' : 'rgba(245, 158, 66, 0.24)';
  const statusText =
    readUpset && writeFail
      ? 'UPSET · W-FAIL'
      : readUpset
        ? 'READ UPSET'
        : writeFail
          ? 'WRITE FAIL'
          : 'STABLE 6T';

  const sq = resolveInscribedSquare(sramSolved.inscribedSquare, vddEff);

  const sideX = padL + plotSize + 14;

  return (
    <>
      <svg className="inst-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="6T SRAM butterfly curve and inscribed SNM square">
        {/* Square 1:1 grid */}
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <line
              x1={padL}
              y1={padT + plotSize * (1 - f)}
              x2={padL + plotSize}
              y2={padT + plotSize * (1 - f)}
              stroke="rgba(255,255,255,0.055)"
            />
            <line
              x1={padL + plotSize * f}
              y1={padT}
              x2={padL + plotSize * f}
              y2={padT + plotSize}
              stroke="rgba(255,255,255,0.055)"
            />
          </g>
        ))}

        {/* Axes & 45° symmetry diagonal */}
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotSize} stroke="rgba(255,255,255,0.22)" />
        <line x1={padL} y1={padT + plotSize} x2={padL + plotSize} y2={padT + plotSize} stroke="rgba(255,255,255,0.22)" />
        <line
          x1={padL}
          y1={padT + plotSize}
          x2={padL + plotSize}
          y2={padT}
          stroke="rgba(255,255,255,0.14)"
          strokeDasharray="3 3"
        />

        {/* Inscribed SNM Square inside the butterfly eye */}
        {sq && sq.kind === 'rect' && (
          <g>
            <rect
              x={toX(sq.minX)}
              y={toY(sq.maxY)}
              width={Math.abs(toX(sq.maxX) - toX(sq.minX))}
              height={Math.abs(toY(sq.minY) - toY(sq.maxY))}
              fill={eyeFill}
              stroke={eyeColor}
              strokeWidth="1.45"
            />
            <line
              x1={toX(sq.minX)}
              y1={toY(sq.maxY)}
              x2={toX(sq.maxX)}
              y2={toY(sq.minY)}
              stroke={eyeColor}
              strokeOpacity="0.6"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
          </g>
        )}

        {sq && sq.kind === 'poly' && (
          <g>
            <polygon
              points={sq.pts.map((p) => `${toX(p.x).toFixed(1)},${toY(p.y).toFixed(1)}`).join(' ')}
              fill={eyeFill}
              stroke={eyeColor}
              strokeWidth="1.45"
            />
            <line
              x1={toX(sq.pts[0].x)}
              y1={toY(sq.pts[0].y)}
              x2={toX(sq.pts[2].x)}
              y2={toY(sq.pts[2].y)}
              stroke={eyeColor}
              strokeOpacity="0.6"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
          </g>
        )}

        {/* Butterfly curves */}
        {leftPts && (
          <polyline fill="none" stroke={CYAN} strokeWidth="2.1" strokeLinecap="round" points={leftPts} />
        )}
        {rightPts && (
          <polyline fill="none" stroke={COPPER} strokeWidth="2.1" strokeLinecap="round" points={rightPts} />
        )}

        {/* Square plot axis ticks */}
        <text x={padL - 4} y={padT + 5} textAnchor="end" fill={SLATE_MUTED} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
          {vddEff.toFixed(1)}
        </text>
        <text x={padL - 4} y={padT + plotSize} textAnchor="end" fill={SLATE_MUTED} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
          0
        </text>
        <text x={padL} y={H - 6} fill={SLATE_MUTED} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
          0
        </text>
        <text x={padL + plotSize * 0.5} y={H - 6} textAnchor="middle" fill={SLATE_LIGHT} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
          V_Q (V)
        </text>
        <text x={padL + plotSize} y={H - 6} textAnchor="end" fill={SLATE_MUTED} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
          {vddEff.toFixed(1)}
        </text>

        {/* Right-side compact diagnostic column */}
        <g fontFamily="JetBrains Mono, monospace">
          {/* Stability Status Badge */}
          <rect
            x={sideX}
            y={padT + 2}
            width={110}
            height={21}
            rx={6}
            fill={isStable ? 'rgba(62, 201, 154, 0.14)' : 'rgba(245, 158, 66, 0.16)'}
            stroke={isStable ? 'rgba(62, 201, 154, 0.35)' : 'rgba(245, 158, 66, 0.42)'}
          />
          <circle cx={sideX + 10} cy={padT + 12.5} r="3" fill={eyeColor} />
          <text x={sideX + 18} y={padT + 15.5} fill={eyeColor} fontSize="8.2" fontWeight="600">
            {statusText}
          </text>

          {/* Curve Legend */}
          <line x1={sideX} y1={padT + 38} x2={sideX + 14} y2={padT + 38} stroke={CYAN} strokeWidth="2.1" />
          <text x={sideX + 19} y={padT + 41} fill={SLATE_LIGHT} fontSize="8">INV_L (V_QB)</text>

          <line x1={sideX} y1={padT + 53} x2={sideX + 14} y2={padT + 53} stroke={COPPER} strokeWidth="2.1" />
          <text x={sideX + 19} y={padT + 56} fill={SLATE_LIGHT} fontSize="8">INV_R (V_Q)</text>

          <rect x={sideX + 2} y={padT + 64} width={10} height={10} fill={eyeFill} stroke={eyeColor} strokeWidth="1.2" />
          <text x={sideX + 19} y={padT + 72} fill={eyeColor} fontSize="8">Inscribed SNM</text>

          {/* CR / PR Ratios */}
          <line x1={sideX} y1={padT + 84} x2={sideX + 110} y2={padT + 84} stroke="rgba(255,255,255,0.08)" />
          <text x={sideX} y={padT + 98} fill={SLATE_MUTED} fontSize="7.5">CELL RATIO (CR)</text>
          <text x={sideX + 110} y={padT + 98} textAnchor="end" fill={readUpset ? AMBER : JADE} fontSize="8.5" fontWeight="600">
            {crVal != null ? `${Number(crVal).toFixed(2)}×` : '—'}
          </text>

          <text x={sideX} y={padT + 114} fill={SLATE_MUTED} fontSize="7.5">PULL-UP (PR)</text>
          <text x={sideX + 110} y={padT + 114} textAnchor="end" fill={writeFail ? AMBER : JADE} fontSize="8.5" fontWeight="600">
            {prVal != null ? `${Number(prVal).toFixed(2)}×` : '—'}
          </text>
        </g>
      </svg>

      <div className="inst-footer">
        <div className="inst-stat">
          <span className="inst-stat-k">Hold SNM</span>
          <span className="inst-stat-v mono" style={{ color: CYAN }}>
            {holdSnmMv != null ? `${Math.round(holdSnmMv)} mV` : '—'}
          </span>
        </div>
        <div className="inst-stat">
          <span className="inst-stat-k">Read SNM</span>
          <span className="inst-stat-v mono" style={{ color: readUpset ? AMBER : JADE }}>
            {readSnmMv != null ? `${Math.round(readSnmMv)} mV` : '—'}
          </span>
        </div>
        <div className="inst-stat">
          <span className="inst-stat-k">Write Mgn</span>
          <span className="inst-stat-v mono" style={{ color: writeFail ? AMBER : JADE }}>
            {writeMarginMv != null ? `${Math.round(writeMarginMv)} mV` : '—'}
          </span>
        </div>
      </div>
    </>
  );
}

/* ============================================================================
 * 4. OpenSTA Launch-to-Capture Timing Waveform
 * ============================================================================ */
function TimingInstrument({ timingSolved }) {
  const W = 286;
  const H = 148;

  if (!timingSolved) {
    return <div className="inst-empty mono">Awaiting OpenSTA solver...</div>;
  }

  const tClk = Math.max(200, timingSolved.clockPeriodPs || 1350);
  const tSkew = timingSolved.clockSkewPs || 0;
  const tSetup = timingSolved.tSetup || 115;
  const tHold = timingSolved.tHold || 58;
  const tCap = tClk + tSkew;
  const tReqSetup = timingSolved.dataRequiredSetupPs ?? tCap - tSetup;
  const tArrSetup = timingSolved.dataArrivalSetupPs ?? tClk * 0.75;
  const tArrHold = timingSolved.dataArrivalHoldPs ?? 200;

  const tMin = -tClk * 0.1;
  const tMax = Math.max(tCap + tHold + tClk * 0.22, tArrSetup + tClk * 0.16);
  const span = Math.max(1, tMax - tMin);

  const padL = 44;
  const padR = 10;
  const plotW = W - padL - padR;

  const toX = (t) => padL + clamp((t - tMin) / span, 0, 1) * plotW;

  // Top trace: CLK (y: 26..52)
  const clkHi = 26;
  const clkLo = 50;
  const xLaunch = toX(0);
  const xHalf = toX(tClk * 0.5);
  const xCap = toX(tCap);
  const xEnd = padL + plotW;

  const clkPath = [
    `M ${padL} ${clkLo}`,
    `H ${xLaunch.toFixed(1)}`,
    `V ${clkHi}`,
    `H ${xHalf.toFixed(1)}`,
    `V ${clkLo}`,
    `H ${xCap.toFixed(1)}`,
    `V ${clkHi}`,
    `H ${xEnd}`,
  ].join(' ');

  // Bottom trace: Data@FF_cap.D (y: 74..116)
  const dataTop = 76;
  const dataBot = 110;
  const dataMid = (dataTop + dataBot) * 0.5;

  const xReq = toX(tReqSetup);
  const xHoldEnd = toX(tCap + tHold);
  const xArr = toX(tArrSetup);
  const xStartComb = toX(Math.min(tArrHold, tArrSetup));

  const setupCol = timingSolved.setupMet ? JADE : AMBER;
  const holdCol = timingSolved.holdMet ? JADE : AMBER;

  // Crossover diamond half-width
  const xCross = 4.5;

  return (
    <>
      <svg className="inst-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="OpenSTA launch to capture timing diagram">
        {/* Track Labels */}
        <text x={padL - 5} y={clkLo - 8} textAnchor="end" fill={SLATE_LIGHT} fontSize="8" fontFamily="JetBrains Mono, monospace">
          CLK
        </text>
        <text x={padL - 5} y={dataMid - 2} textAnchor="end" fill={SLATE_LIGHT} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
          FF_cap
        </text>
        <text x={padL - 5} y={dataMid + 8} textAnchor="end" fill={SLATE_MUTED} fontSize="7" fontFamily="JetBrains Mono, monospace">
          .D
        </text>

        {/* Subtle track divider */}
        <line x1={padL} y1={62} x2={xEnd} y2={62} stroke="rgba(255,255,255,0.06)" />

        {/* Vertical Launch & Capture edge reference guides */}
        <line x1={xLaunch} y1={18} x2={xLaunch} y2={122} stroke="rgba(79, 209, 229, 0.35)" strokeDasharray="2.5 2.5" />
        <line x1={xCap} y1={18} x2={xCap} y2={122} stroke="rgba(224, 138, 75, 0.45)" strokeDasharray="2.5 2.5" />

        {/* Edge header tags */}
        <text x={xLaunch} y={13} textAnchor="middle" fill={CYAN} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
          Launch 0
        </text>
        <text x={clamp(xCap, padL + 56, xEnd - 24)} y={13} textAnchor="middle" fill={COPPER} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
          Cap {Math.round(tCap)}ps
        </text>

        {/* CLK Square Wave */}
        <path d={clkPath} fill="none" stroke={CYAN} strokeWidth="1.9" strokeLinejoin="miter" />
        {/* Rising edge arrowheads */}
        <polygon points={`${xLaunch},${clkHi + 4} ${xLaunch - 3},${clkHi + 10} ${xLaunch + 3},${clkHi + 10}`} fill={CYAN} />
        <polygon points={`${xCap},${clkHi + 4} ${xCap - 3},${clkHi + 10} ${xCap + 3},${clkHi + 10}`} fill={COPPER} />

        {/* Shaded Amber Setup Window [req, clk_cap] */}
        <rect
          x={Math.min(xReq, xCap)}
          y={dataTop - 4}
          width={Math.max(2, Math.abs(xCap - xReq))}
          height={dataBot - dataTop + 8}
          fill="rgba(245, 158, 66, 0.24)"
          stroke="rgba(245, 158, 66, 0.65)"
          strokeWidth="1"
          strokeDasharray="2 2"
        />
        <text
          x={(xReq + xCap) * 0.5}
          y={dataTop - 7}
          textAnchor="middle"
          fill={AMBER}
          fontSize="7"
          fontFamily="JetBrains Mono, monospace"
        >
          SU
        </text>

        {/* Shaded Amber Hold Window [clk_cap, clk_cap + t_hold] */}
        <rect
          x={xCap}
          y={dataTop - 4}
          width={Math.max(2, xHoldEnd - xCap)}
          height={dataBot - dataTop + 8}
          fill="rgba(245, 158, 66, 0.15)"
          stroke="rgba(245, 158, 66, 0.5)"
          strokeWidth="1"
        />
        <text
          x={(xCap + xHoldEnd) * 0.5}
          y={dataTop - 7}
          textAnchor="middle"
          fill={AMBER}
          fontSize="7"
          fontFamily="JetBrains Mono, monospace"
        >
          H
        </text>

        {/* Data@FF_cap.D Waveform: Previous/propagating state -> transition at dataArrivalSetupPs -> stable new data */}
        {/* Pre-transition comb propagation envelope */}
        <path
          d={`M ${padL} ${dataTop} H ${Math.max(padL, xArr - xCross).toFixed(1)} L ${xArr.toFixed(1)} ${dataMid} L ${Math.max(padL, xArr - xCross).toFixed(1)} ${dataBot} H ${padL}`}
          fill="rgba(163, 176, 190, 0.08)"
          stroke="rgba(163, 176, 190, 0.42)"
          strokeWidth="1.25"
        />
        {/* Active combinational uncertainty zone [tArrHold .. tArrSetup] */}
        {xArr - xStartComb > 4 && (
          <rect
            x={xStartComb}
            y={dataTop}
            width={Math.max(0, xArr - xCross - xStartComb)}
            height={dataBot - dataTop}
            fill="rgba(79, 209, 229, 0.08)"
          />
        )}

        {/* Captured Valid Data Envelope after arrival */}
        <path
          d={`M ${xEnd} ${dataTop} H ${Math.min(xEnd, xArr + xCross).toFixed(1)} L ${xArr.toFixed(1)} ${dataMid} L ${Math.min(xEnd, xArr + xCross).toFixed(1)} ${dataBot} H ${xEnd}`}
          fill={timingSolved.setupMet ? 'rgba(62, 201, 154, 0.14)' : 'rgba(245, 158, 66, 0.16)'}
          stroke={setupCol}
          strokeWidth="1.8"
        />

        {/* Data Arrival Edge Marker */}
        <circle cx={xArr} cy={dataMid} r="3.4" fill={setupCol} stroke="#0b0e13" strokeWidth="1.3" />
        <text
          x={clamp(xArr, padL + 22, xEnd - 22)}
          y={dataBot + 11}
          textAnchor="middle"
          fill={setupCol}
          fontSize="7.5"
          fontFamily="JetBrains Mono, monospace"
        >
          Arr {Math.round(tArrSetup)}ps
        </text>

        {/* Highlight fast-path hold arrival marker when hold is violated */}
        {!timingSolved.holdMet && (
          <g>
            <line
              x1={toX(tArrHold)}
              y1={dataTop}
              x2={toX(tArrHold)}
              y2={dataBot}
              stroke={AMBER}
              strokeWidth="1.5"
            />
            <circle cx={toX(tArrHold)} cy={dataMid} r="3" fill={AMBER} stroke="#0b0e13" strokeWidth="1.2" />
          </g>
        )}

        {/* Bottom Time Axis */}
        <line x1={padL} y1={126} x2={xEnd} y2={126} stroke="rgba(255,255,255,0.16)" />
        <text x={xLaunch} y={H - 5} textAnchor="middle" fill={SLATE_MUTED} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
          0
        </text>
        <text x={xHalf} y={H - 5} textAnchor="middle" fill={SLATE_MUTED} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
          {Math.round(tClk * 0.5)}
        </text>
        <text x={clamp(xCap, padL + 56, xEnd - 18)} y={H - 5} textAnchor="middle" fill={SLATE_MUTED} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
          {Math.round(tCap)}ps
        </text>
      </svg>

      <div className="inst-badges-row">
        <span
          className="inst-slack-badge mono"
          style={{
            color: setupCol,
            background: timingSolved.setupMet ? 'rgba(62, 201, 154, 0.14)' : 'rgba(245, 158, 66, 0.14)',
            borderColor: timingSolved.setupMet ? 'rgba(62, 201, 154, 0.34)' : 'rgba(245, 158, 66, 0.4)',
          }}
        >
          {timingSolved.setupMet ? <CheckCircle2 size={11} /> : <AlertTriangle size={11} />}
          <span>
            Setup {timingSolved.setupSlackPs >= 0 ? '+' : ''}
            {Math.round(timingSolved.setupSlackPs)} ps
          </span>
        </span>

        <span
          className="inst-slack-badge mono"
          style={{
            color: holdCol,
            background: timingSolved.holdMet ? 'rgba(62, 201, 154, 0.14)' : 'rgba(245, 158, 66, 0.14)',
            borderColor: timingSolved.holdMet ? 'rgba(62, 201, 154, 0.34)' : 'rgba(245, 158, 66, 0.4)',
          }}
        >
          {timingSolved.holdMet ? <CheckCircle2 size={11} /> : <AlertTriangle size={11} />}
          <span>
            Hold {timingSolved.holdSlackPs >= 0 ? '+' : ''}
            {Math.round(timingSolved.holdSlackPs)} ps
          </span>
        </span>
      </div>
    </>
  );
}

/* ============================================================================
 * 5. GTKWave-Style VCD Digital Timing Trace (RTL)
 * ============================================================================ */
function RtlVcdInstrument({ rtlHistory }) {
  const snaps = useMemo(
    () => (Array.isArray(rtlHistory) ? rtlHistory.slice(-10) : []),
    [rtlHistory]
  );

  const traces = useMemo(() => {
    const outKeys = [];
    const seen = new Set();
    for (const s of snaps) {
      if (s && s.outputs && typeof s.outputs === 'object') {
        for (const k of Object.keys(s.outputs)) {
          if (!seen.has(k)) {
            seen.add(k);
            outKeys.push(k);
          }
        }
      }
    }

    const list = [
      { id: 'a', label: 'A', color: CYAN, fill: 'rgba(79, 209, 229, 0.14)', read: (s) => (s.a ? 1 : 0) },
      { id: 'b', label: 'B', color: CYAN, fill: 'rgba(79, 209, 229, 0.14)', read: (s) => (s.b ? 1 : 0) },
      { id: 'sel', label: 'SEL', color: COPPER, fill: 'rgba(224, 138, 75, 0.14)', read: (s) => (s.sel ? 1 : 0) },
      ...outKeys.map((k) => ({
        id: `out_${k}`,
        label: k,
        color: JADE,
        fill: 'rgba(62, 201, 154, 0.15)',
        read: (s) => (s.outputs && s.outputs[k] ? 1 : 0),
      })),
    ];
    return { list, outKeys };
  }, [snaps]);

  if (snaps.length === 0) {
    return (
      <div className="inst-empty mono">
        Toggle inputs or Pulse CLK to capture VCD trace
      </div>
    );
  }

  const W = 286;
  const padL = 46;
  const padR = 16;
  const padT = 8;
  const padB = 18;
  const rowH = 22;
  const H = Math.max(134, padT + padB + traces.list.length * rowH);
  const plotW = W - padL - padR;
  const slotW = plotW / snaps.length;
  const lastSnap = snaps[snaps.length - 1];

  return (
    <>
      <svg className="inst-svg" style={{ height: 'auto' }} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="GTKWave VCD digital timing trace">
        {/* Highlight latest capture column */}
        <rect
          x={padL + (snaps.length - 1) * slotW}
          y={padT}
          width={slotW}
          height={traces.list.length * rowH}
          fill="rgba(255, 255, 255, 0.035)"
        />

        {/* Vertical sample gridlines + tick indices */}
        {snaps.map((snap, idx) => {
          const x = padL + idx * slotW;
          return (
            <g key={`col-${idx}`}>
              <line
                x1={x}
                y1={padT}
                x2={x}
                y2={padT + traces.list.length * rowH}
                stroke="rgba(255, 255, 255, 0.06)"
                strokeWidth="1"
              />
              <text
                x={x + slotW * 0.5}
                y={H - 4}
                textAnchor="middle"
                fill={idx === snaps.length - 1 ? SLATE_LIGHT : SLATE_MUTED}
                fontSize="7"
                fontFamily="JetBrains Mono, monospace"
              >
                {snap.tick ?? idx}
              </text>
            </g>
          );
        })}
        <line
          x1={padL + plotW}
          y1={padT}
          x2={padL + plotW}
          y2={padT + traces.list.length * rowH}
          stroke="rgba(255, 255, 255, 0.08)"
        />

        {/* Digital square-wave signal rows */}
        {traces.list.map((tr, rIdx) => {
          const rowTop = padT + rIdx * rowH;
          const yHi = rowTop + 4.5;
          const yLo = rowTop + rowH - 4.5;

          const vals = snaps.map((s) => tr.read(s));
          const latestVal = vals[vals.length - 1];

          // Build orthogonal VCD square-wave path
          const cmds = [];
          vals.forEach((v, i) => {
            const x0 = padL + i * slotW;
            const x1 = padL + (i + 1) * slotW;
            const y = v ? yHi : yLo;
            if (i === 0) {
              cmds.push(`M ${x0.toFixed(1)} ${y.toFixed(1)} H ${x1.toFixed(1)}`);
            } else {
              cmds.push(`V ${y.toFixed(1)} H ${x1.toFixed(1)}`);
            }
          });

          const shortLabel = tr.label.length > 7 ? `${tr.label.slice(0, 6)}…` : tr.label;

          return (
            <g key={tr.id}>
              {/* Row separator */}
              <line
                x1={2}
                y1={rowTop + rowH}
                x2={padL + plotW}
                y2={rowTop + rowH}
                stroke="rgba(255, 255, 255, 0.05)"
              />

              {/* Logic-high subtle fills */}
              {vals.map((v, i) =>
                v ? (
                  <rect
                    key={`hi-${i}`}
                    x={padL + i * slotW}
                    y={yHi}
                    width={slotW}
                    height={yLo - yHi}
                    fill={tr.fill}
                  />
                ) : null
              )}

              {/* Signal label */}
              <text
                x={padL - 5}
                y={rowTop + rowH * 0.5 + 3}
                textAnchor="end"
                fill={latestVal ? tr.color : SLATE_LIGHT}
                fontSize="8"
                fontFamily="JetBrains Mono, monospace"
              >
                <title>{tr.label}</title>
                {shortLabel}
              </text>

              {/* Crisp square-wave trace */}
              <path
                d={cmds.join(' ')}
                fill="none"
                stroke={tr.color}
                strokeWidth="1.75"
                strokeLinejoin="miter"
              />

              {/* Current bit readout */}
              <text
                x={padL + plotW + 5}
                y={rowTop + rowH * 0.5 + 3}
                fill={latestVal ? tr.color : SLATE_MUTED}
                fontSize="8"
                fontWeight={latestVal ? '600' : '400'}
                fontFamily="JetBrains Mono, monospace"
              >
                {latestVal}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="inst-footer">
        <div className="inst-stat">
          <span className="inst-stat-k">Trace</span>
          <span className="inst-stat-v mono">
            {snaps.length}/10 · t#{lastSnap.tick ?? snaps.length - 1}
          </span>
        </div>
        <div className="inst-stat" style={{ alignItems: 'flex-end', textAlign: 'right' }}>
          <span className="inst-stat-k">Outputs</span>
          <span className="inst-stat-v mono" style={{ color: JADE }}>
            {traces.outKeys.length
              ? traces.outKeys
                  .slice(0, 3)
                  .map((k) => `${k}=${lastSnap.outputs?.[k] ? 1 : 0}`)
                  .join(' · ')
              : '—'}
          </span>
        </div>
      </div>
    </>
  );
}

/* ============================================================================
 * Root Component: PrecisionInstruments
 * ============================================================================ */
export function PrecisionInstruments({
  open,
  chapter,
  mosfetPhysics,
  cmosSolved,
  sramSolved,
  timingSolved,
  rtlHistory,
  onClose,
}) {
  const [tabByChapter, setTabByChapter] = useState({ mosfet: 0, cmos: 0 });

  if (!open || !SUPPORTED_CHAPTERS.has(chapter)) return null;
  if (chapter === 'mosfet' && !mosfetPhysics) return null;
  if (chapter === 'cmos' && !cmosSolved) return null;

  const activeTab = tabByChapter[chapter] ?? 0;
  const setActiveTab = (idx) =>
    setTabByChapter((prev) => ({ ...prev, [chapter]: idx }));

  let kicker = 'PRECISION INSTRUMENT';
  let title = 'Live Probe';
  let tabs = null;

  if (chapter === 'mosfet') {
    const dev = mosfetPhysics.polarity === 'pmos' ? 'PMOS' : 'NMOS';
    const corner = (mosfetPhysics.corner || 'tt').toUpperCase();
    kicker = `SKY130 · ${dev} · ${corner}`;
    title = activeTab === 0 ? 'I–V Characteristic' : 'Subthreshold Slope';
    tabs = ['I–V Family', 'Subthreshold'];
  } else if (chapter === 'cmos') {
    const gate = (cmosSolved.gateType || 'inv').toUpperCase();
    const corner = (cmosSolved.corner || 'tt').toUpperCase();
    kicker = `SKY130 · ${gate} · ${corner}`;
    title = activeTab === 0 ? 'Transient Response' : 'VTC Noise Margins';
    tabs = ['Transient', 'VTC Margins'];
  } else if (chapter === 'sram') {
    const opMode = (sramSolved?.op || sramSolved?.mode || sramSolved?.opMode || 'READ').toUpperCase();
    kicker = `6T SRAM · ${opMode} EYE`;
    title = 'Butterfly & SNM';
  } else if (chapter === 'timing') {
    const cName = timingSolved?.corner?.short || 'SKY130';
    kicker = `OPENSTA · ${cName}`;
    title = 'Launch → Capture';
  } else if (chapter === 'rtl') {
    kicker = 'GTKWAVE · LIVE VCD';
    title = 'Digital Trace';
  }

  return (
    <aside
      id="precision-instruments"
      className="instrument-panel probe-anchor glass-surface"
      aria-label={`${title} engineering instrument`}
    >
      {/* Zero-specificity default styles so any .instrument-panel rules in index.css override cleanly */}
      <style>{`
        :where(.instrument-panel) {
          width: min(312px, calc(100vw - 28px));
          padding: 12px 14px 13px;
          border-radius: var(--radius-lg, 16px);
          z-index: 16;
          animation: fadeSlideUp 0.25s var(--ease-out);
        }
        @media (min-width: 1181px) and (max-width: 1400px) {
          :where(.instrument-panel) {
            margin-bottom: 72px;
          }
        }
        :where(.inst-header) {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 8px;
          margin-bottom: 8px;
        }
        :where(.inst-kicker) {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-family: var(--font-mono);
          font-size: 9.5px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--accent-copper);
          margin-bottom: 1px;
        }
        :where(.inst-title) {
          font-family: var(--font-display);
          font-size: 13.5px;
          font-weight: 600;
          letter-spacing: -0.015em;
          color: var(--text-primary);
          line-height: 1.25;
        }
        :where(.inst-tabs) {
          display: flex;
          width: 100%;
          margin-bottom: 8px;
        }
        :where(.inst-tabs .seg-btn) {
          flex: 1;
          height: 24px;
          font-size: 11px;
          padding: 0 8px;
        }
        :where(.inst-svg) {
          width: 100%;
          height: 148px;
          display: block;
          border-radius: var(--radius-sm, 8px);
          background: rgba(7, 10, 14, 0.52);
          border: 1px solid rgba(255, 255, 255, 0.06);
        }
        :where(.inst-footer) {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin-top: 9px;
          padding-top: 8px;
          border-top: 1px solid var(--hairline);
        }
        :where(.inst-stat) {
          display: flex;
          flex-direction: column;
          gap: 1px;
          min-width: 0;
        }
        :where(.inst-stat-k) {
          font-size: 9.5px;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--text-muted);
        }
        :where(.inst-stat-v) {
          font-size: 11.5px;
          font-weight: 500;
          color: var(--text-primary);
          white-space: nowrap;
        }
        :where(.inst-badges-row) {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 7px;
          margin-top: 9px;
          padding-top: 8px;
          border-top: 1px solid var(--hairline);
        }
        :where(.inst-slack-badge) {
          flex: 1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          padding: 5px 8px;
          border-radius: var(--radius-sm, 8px);
          border: 1px solid transparent;
          font-size: 11px;
          font-weight: 600;
          white-space: nowrap;
        }
        :where(.inst-empty) {
          padding: 26px 12px;
          text-align: center;
          font-size: 11px;
          color: var(--text-muted);
          border-radius: var(--radius-sm, 8px);
          background: rgba(7, 10, 14, 0.5);
          border: 1px solid rgba(255, 255, 255, 0.06);
        }
      `}</style>

      <div className="inst-header">
        <div>
          <div className="inst-kicker">
            <Activity size={10} strokeWidth={2.2} color={CYAN} />
            <span>{kicker}</span>
          </div>
          <div className="inst-title">{title}</div>
        </div>
        <button
          id="btn-close-instruments"
          type="button"
          className="mission-icon-btn"
          onClick={onClose}
          aria-label="Close precision instruments"
          title="Close instrument panel"
        >
          <X size={13} />
        </button>
      </div>

      {tabs && (
        <div className="seg-group inst-tabs" role="tablist" aria-label="Instrument view mode">
          {tabs.map((label, idx) => (
            <button
              key={label}
              id={`btn-inst-tab-${idx}`}
              type="button"
              role="tab"
              aria-selected={activeTab === idx}
              className={`seg-btn ${activeTab === idx ? 'is-active' : ''}`}
              onClick={() => setActiveTab(idx)}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {chapter === 'mosfet' && (
        <MosfetInstrument mosfetPhysics={mosfetPhysics} activeTab={activeTab} />
      )}
      {chapter === 'cmos' && (
        <CmosInstrument cmosSolved={cmosSolved} activeTab={activeTab} />
      )}
      {chapter === 'sram' && <SramInstrument sramSolved={sramSolved} />}
      {chapter === 'timing' && <TimingInstrument timingSolved={timingSolved} />}
      {chapter === 'rtl' && <RtlVcdInstrument rtlHistory={rtlHistory} />}
    </aside>
  );
}
