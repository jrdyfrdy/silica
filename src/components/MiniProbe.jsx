import { X } from 'lucide-react';
import { VDD } from '../engine/physics';

export function MiniProbe({ open, chapter, mosfetPhysics, cmosSolved, onClose }) {
  if (!open || (chapter !== 'mosfet' && chapter !== 'cmos')) return null;

  const W = 216;
  const H = 104;
  const padL = 22;
  const padR = 10;
  const padT = 10;
  const padB = 18;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  if (chapter === 'mosfet') {
    const isPmos = mosfetPhysics.polarity === 'pmos';
    const maxI = Math.max(mosfetPhysics.maxIds_mA, 0.5);
    const strokeCol = isPmos ? '#e08a4b' : '#4fd1e5';

    const pts = mosfetPhysics.ivCurve
      .map((pt) => {
        const x = padL + (pt.v / VDD) * plotW;
        const y = padT + plotH - Math.min(1, pt.i / maxI) * plotH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

    const opX = padL + (mosfetPhysics.vdsEff / VDD) * plotW;
    const opY = padT + plotH - Math.min(1, mosfetPhysics.ids_mA / maxI) * plotH;

    return (
      <aside id="mini-probe" className="probe-anchor" aria-label="MOSFET I-V Curve">
        <div className="probe-card glass-surface">
          <div className="probe-header">
            <span className="probe-title">I_D vs |V_DS| Curve</span>
            <button
              id="btn-close-probe"
              type="button"
              className="mission-icon-btn"
              onClick={onClose}
              aria-label="Close probe"
            >
              <X size={13} />
            </button>
          </div>

          <svg className="probe-svg" viewBox={`0 0 ${W} ${H}`}>
            <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="rgba(255,255,255,0.18)" />
            <line
              x1={padL}
              y1={padT + plotH}
              x2={padL + plotW}
              y2={padT + plotH}
              stroke="rgba(255,255,255,0.18)"
            />
            {/* Pinch-off / Saturation boundary line */}
            {mosfetPhysics.vov > 0 && mosfetPhysics.vov < VDD && (
              <line
                x1={padL + (mosfetPhysics.vov / VDD) * plotW}
                y1={padT}
                x2={padL + (mosfetPhysics.vov / VDD) * plotW}
                y2={padT + plotH}
                stroke="rgba(255,255,255,0.14)"
                strokeDasharray="3 3"
              />
            )}
            <polyline fill="none" stroke={strokeCol} strokeWidth="2.2" points={pts} />
            <circle cx={opX} cy={opY} r="4.5" fill={strokeCol} stroke="#0b0e13" strokeWidth="1.5" />
            <text x={padL + plotW - 22} y={H - 3} fill="#6b7988" fontSize="9" fontFamily="JetBrains Mono">
              1.8V
            </text>
            <text x={3} y={padT + 8} fill="#6b7988" fontSize="9" fontFamily="JetBrains Mono">
              mA
            </text>
          </svg>
        </div>
      </aside>
    );
  }

  // Chapter 2: CMOS Voltage Transfer Characteristic (VTC) + Transient Current Spike
  const vtcPts = cmosSolved.vtcCurve
    .map((pt) => {
      const x = padL + (pt.vin / VDD) * plotW;
      const y = padT + plotH - (pt.vout / VDD) * plotH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const spikePts = cmosSolved.vtcCurve
    .map((pt) => {
      const x = padL + (pt.vin / VDD) * plotW;
      const y = padT + plotH - pt.iShort * plotH * 0.72;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const curVin = cmosSolved.inputA ? VDD : 0;
  const opX = padL + (curVin / VDD) * plotW;
  const opY = padT + plotH - (cmosSolved.vOut / VDD) * plotH;

  return (
    <aside id="mini-probe" className="probe-anchor" aria-label="CMOS Voltage Transfer Curve">
      <div className="probe-card glass-surface">
        <div className="probe-header">
          <span className="probe-title">VTC · Zero Static I</span>
          <button
            id="btn-close-probe"
            type="button"
            className="mission-icon-btn"
            onClick={onClose}
            aria-label="Close probe"
          >
            <X size={13} />
          </button>
        </div>

        <svg className="probe-svg" viewBox={`0 0 ${W} ${H}`}>
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="rgba(255,255,255,0.18)" />
          <line
            x1={padL}
            y1={padT + plotH}
            x2={padL + plotW}
            y2={padT + plotH}
            stroke="rgba(255,255,255,0.18)"
          />
          <polyline fill="none" stroke="rgba(224,138,75,0.55)" strokeWidth="1.5" strokeDasharray="3 2" points={spikePts} />
          <polyline fill="none" stroke="#4fd1e5" strokeWidth="2.2" points={vtcPts} />
          <circle cx={opX} cy={opY} r="4.5" fill="#e08a4b" stroke="#0b0e13" strokeWidth="1.5" />
          <text x={padL + plotW - 22} y={H - 3} fill="#6b7988" fontSize="9" fontFamily="JetBrains Mono">
            Vin
          </text>
          <text x={2} y={padT + 8} fill="#6b7988" fontSize="9" fontFamily="JetBrains Mono">
            Vo
          </text>
        </svg>
      </div>
    </aside>
  );
}
