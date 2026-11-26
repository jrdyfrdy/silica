import { MASK_COLS, MASK_ROWS } from './physics.js';

/**
 * Compact URL Hash Snapshot Serializer / Deserializer (v3).
 * Encodes all 7 workbenches (including 6T SRAM & Clock Jitter), sky130 sizing/PVT,
 * 7-bit mask layouts (with TAP), RTL template/inputs, STA timing, PDN IR drop,
 * slice plane, and exact 3D camera pose.
 */

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64) {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function encodeMaskGrid(grid) {
  let binary = '';
  for (let i = 0; i < grid.length; i++) {
    binary += String.fromCharCode(grid[i] & 0x7f);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeMaskGrid(str) {
  if (!str) return null;
  try {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
    const binary = atob(padded);
    if (binary.length !== MASK_COLS * MASK_ROWS) return null;
    const out = new Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i) & 0x7f;
    }
    return out;
  } catch {
    return null;
  }
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

export function serializeSnapshot(state, cameraPose) {
  const payload = {
    v: 3,
    ch: state.chapter,
    md: state.mode === 'sandbox' ? 1 : 0,
    lb: state.activeLabId || null,
    sl: state.sliceEnabled ? round2(state.sliceValue) : null,
    m: [
      round2(state.mosfet.vGate),
      round2(state.mosfet.vDrain),
      state.mosfet.polarity === 'pmos' ? 1 : 0,
      state.mosfet.widthNm || 650,
      state.mosfet.lengthNm || 150,
      state.mosfet.corner || 'tt',
    ],
    c: [
      state.cmos.gateType,
      state.cmos.inputA,
      state.cmos.inputB,
      state.cmos.slowMo ? 1 : 0,
      state.cmos.wpNm || 1000,
      state.cmos.wnNm || 420,
      state.cmos.loadFf || 25,
    ],
    f: [state.fab.step, state.fab.presetId, encodeMaskGrid(state.fab.grid)],
    r: [
      state.rtl.templateId,
      state.rtl.inputs.a,
      state.rtl.inputs.b,
      state.rtl.inputs.c,
      state.rtl.inputs.sel,
    ],
    t: [
      state.timing.clockPeriodPs,
      state.timing.clockSkewPs,
      state.timing.drives,
      state.timing.holdBuffers,
      state.timing.fastPathMode ? 1 : 0,
      state.timing.corner,
      state.timing.clockJitterPs || 0,
    ],
    sr: state.sram
      ? [
          state.sram.op,
          state.sram.storedBit ? 1 : 0,
          round2(state.sram.cellRatio),
          round2(state.sram.pullUpRatio),
          state.sram.corner || 'tt',
        ]
      : null,
    d: [
      round2(state.die.explode),
      state.die.viewMode,
      round2(state.die.clockGhz),
      state.die.pdnLevel === 'reinforced' ? 1 : 0,
    ],
  };

  if (cameraPose && cameraPose.pos && cameraPose.target) {
    payload.cam = [
      round2(cameraPose.pos[0]),
      round2(cameraPose.pos[1]),
      round2(cameraPose.pos[2]),
      round2(cameraPose.target[0]),
      round2(cameraPose.target[1]),
      round2(cameraPose.target[2]),
    ];
  }

  return `#s=${toBase64Url(JSON.stringify(payload))}`;
}

export function parseSnapshotFromHash(hash) {
  if (!hash || !hash.startsWith('#s=')) return null;
  try {
    const raw = fromBase64Url(hash.slice(3));
    const p = JSON.parse(raw);
    if (!p || ![1, 2, 3].includes(p.v)) return null;

    const validChapters = new Set(['mosfet', 'cmos', 'fab', 'rtl', 'timing', 'sram', 'die']);
    const chapter = validChapters.has(p.ch) ? p.ch : 'mosfet';
    const decodedGrid = Array.isArray(p.f) ? decodeMaskGrid(p.f[2]) : null;

    return {
      chapter,
      mode: p.md === 1 ? 'sandbox' : 'guided',
      activeLabId: typeof p.lb === 'string' ? p.lb : null,
      sliceEnabled: typeof p.sl === 'number',
      sliceValue: typeof p.sl === 'number' ? p.sl : 0.5,
      mosfet: Array.isArray(p.m)
        ? {
            vGate: Number(p.m[0]) || 0,
            vDrain: Number(p.m[1]) || 1.2,
            polarity: p.m[2] === 1 ? 'pmos' : 'nmos',
            widthNm: Number(p.m[3]) || 650,
            lengthNm: Number(p.m[4]) || 150,
            corner: ['tt', 'ss', 'ff'].includes(p.m[5]) ? p.m[5] : 'tt',
          }
        : null,
      cmos: Array.isArray(p.c)
        ? {
            gateType: ['inv', 'nand', 'nor'].includes(p.c[0]) ? p.c[0] : 'inv',
            inputA: p.c[1] ? 1 : 0,
            inputB: p.c[2] ? 1 : 0,
            slowMo: Boolean(p.c[3]),
            wpNm: Number(p.c[4]) || 1000,
            wnNm: Number(p.c[5]) || 420,
            loadFf: Number(p.c[6]) || 25,
          }
        : null,
      fab: Array.isArray(p.f)
        ? {
            step: Math.max(0, Math.min(5, Number(p.f[0]) || 0)),
            presetId: typeof p.f[1] === 'string' ? p.f[1] : 'inv',
            grid: decodedGrid,
          }
        : null,
      rtl: Array.isArray(p.r)
        ? {
            templateId: typeof p.r[0] === 'string' ? p.r[0] : 'half_adder',
            inputs: {
              a: p.r[1] ? 1 : 0,
              b: p.r[2] ? 1 : 0,
              c: p.r[3] ? 1 : 0,
              sel: p.r[4] ? 1 : 0,
            },
          }
        : null,
      timing: Array.isArray(p.t)
        ? {
            clockPeriodPs: Number(p.t[0]) || 1350,
            clockSkewPs: Number(p.t[1]) || 0,
            drives: Array.isArray(p.t[2]) && p.t[2].length === 4 ? p.t[2] : [1, 1, 1, 1],
            holdBuffers: Number(p.t[3]) || 0,
            fastPathMode: Boolean(p.t[4]),
            corner: ['tt', 'ss', 'ff'].includes(p.t[5]) ? p.t[5] : 'ss',
            clockJitterPs: Number(p.t[6]) || 0,
          }
        : null,
      sram: Array.isArray(p.sr)
        ? {
            op: ['hold', 'read', 'write'].includes(p.sr[0]) ? p.sr[0] : 'hold',
            storedBit: p.sr[1] ? 1 : 0,
            cellRatio: Number(p.sr[2]) || 1.6,
            pullUpRatio: Number(p.sr[3]) || 0.85,
            corner: ['tt', 'ss', 'ff'].includes(p.sr[4]) ? p.sr[4] : 'tt',
          }
        : null,
      die: Array.isArray(p.d)
        ? {
            explode: Math.max(0, Math.min(1, Number(p.d[0]) || 0)),
            viewMode: ['silicon', 'signals', 'irDrop', 'thermal'].includes(p.d[1]) ? p.d[1] : 'silicon',
            clockGhz: Math.max(0.5, Math.min(5.0, Number(p.d[2]) || 2.8)),
            pdnLevel: p.d[3] === 1 ? 'reinforced' : 'standard',
          }
        : null,
      cameraPose:
        Array.isArray(p.cam) && p.cam.length === 6
          ? {
              pos: [p.cam[0], p.cam[1], p.cam[2]],
              target: [p.cam[3], p.cam[4], p.cam[5]],
            }
          : null,
    };
  } catch {
    return null;
  }
}
