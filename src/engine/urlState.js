import { MASK_COLS, MASK_ROWS } from './physics.js';

/**
 * Compact URL Hash Snapshot Serializer / Deserializer.
 * Encodes current chapter, simulation state, custom painted mask layout,
 * cross-section depth, and camera pose into a clean shareable #s=... hash.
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

// Pack 140 6-bit mask cells cleanly into 2-char hex/base36 or raw byte base64
function encodeMaskGrid(grid) {
  let binary = '';
  for (let i = 0; i < grid.length; i++) {
    binary += String.fromCharCode(grid[i] & 0x3f);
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
      out[i] = binary.charCodeAt(i) & 0x3f;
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
    v: 1,
    ch: state.chapter,
    md: state.mode === 'sandbox' ? 1 : 0,
    sl: state.sliceEnabled ? round2(state.sliceValue) : null,
    m: [round2(state.mosfet.vGate), round2(state.mosfet.vDrain), state.mosfet.polarity === 'pmos' ? 1 : 0],
    c: [state.cmos.gateType, state.cmos.inputA, state.cmos.inputB, state.cmos.slowMo ? 1 : 0],
    f: [state.fab.step, state.fab.presetId, encodeMaskGrid(state.fab.grid)],
    d: [round2(state.die.explode), state.die.viewMode, round2(state.die.clockGhz)],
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
    if (!p || p.v !== 1) return null;

    const validChapters = new Set(['mosfet', 'cmos', 'fab', 'die']);
    const chapter = validChapters.has(p.ch) ? p.ch : 'mosfet';

    const decodedGrid = Array.isArray(p.f) ? decodeMaskGrid(p.f[2]) : null;

    return {
      chapter,
      mode: p.md === 1 ? 'sandbox' : 'guided',
      sliceEnabled: typeof p.sl === 'number',
      sliceValue: typeof p.sl === 'number' ? p.sl : 0.5,
      mosfet: Array.isArray(p.m)
        ? {
            vGate: Number(p.m[0]) || 0,
            vDrain: Number(p.m[1]) || 1.2,
            polarity: p.m[2] === 1 ? 'pmos' : 'nmos',
          }
        : null,
      cmos: Array.isArray(p.c)
        ? {
            gateType: ['inv', 'nand', 'nor'].includes(p.c[0]) ? p.c[0] : 'inv',
            inputA: p.c[1] ? 1 : 0,
            inputB: p.c[2] ? 1 : 0,
            slowMo: Boolean(p.c[3]),
          }
        : null,
      fab: Array.isArray(p.f)
        ? {
            step: Math.max(0, Math.min(5, Number(p.f[0]) || 0)),
            presetId: typeof p.f[1] === 'string' ? p.f[1] : 'inv',
            grid: decodedGrid,
          }
        : null,
      die: Array.isArray(p.d)
        ? {
            explode: Math.max(0, Math.min(1, Number(p.d[0]) || 0)),
            viewMode: ['silicon', 'signals', 'thermal'].includes(p.d[1]) ? p.d[1] : 'silicon',
            clockGhz: Math.max(0.5, Math.min(5.0, Number(p.d[2]) || 2.8)),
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
