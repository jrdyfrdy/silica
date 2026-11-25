import { LAYER, MASK_COLS, MASK_ROWS } from '../engine/physics.js';

function createEmptyGrid() {
  return new Array(MASK_COLS * MASK_ROWS).fill(0);
}

function paintRect(grid, r0, c0, r1, c1, layerBit) {
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (r >= 0 && r < MASK_ROWS && c >= 0 && c < MASK_COLS) {
        grid[r * MASK_COLS + c] |= layerBit;
      }
    }
  }
}

/**
 * Sky130 DRC + LVS Clean CMOS Inverter (1 PMOS + 1 NMOS + ntap & ptap latch-up protection!)
 */
export function createInverterMask() {
  const g = createEmptyGrid();
  paintRect(g, 1, 2, 4, 11, LAYER.NWELL);
  // N-Well & P-Sub Latch-Up Taps connected to VDD / GND rails
  paintRect(g, 1, 2, 1, 2, LAYER.TAP | LAYER.VIA | LAYER.METAL1);
  paintRect(g, 0, 2, 1, 2, LAYER.METAL1);
  paintRect(g, 8, 2, 8, 2, LAYER.TAP | LAYER.VIA | LAYER.METAL1);
  paintRect(g, 8, 2, 9, 2, LAYER.METAL1);

  paintRect(g, 2, 4, 3, 9, LAYER.PACT);
  paintRect(g, 6, 4, 7, 9, LAYER.NACT);
  // Poly gate extends >= 1 cell past both active edges (sky130 poly.8 clean!)
  paintRect(g, 1, 6, 8, 7, LAYER.POLY);

  paintRect(g, 0, 1, 0, 12, LAYER.METAL1);
  paintRect(g, 9, 1, 9, 12, LAYER.METAL1);
  paintRect(g, 0, 4, 2, 4, LAYER.METAL1);
  paintRect(g, 7, 4, 9, 4, LAYER.METAL1);
  paintRect(g, 2, 9, 7, 9, LAYER.METAL1);
  paintRect(g, 4, 9, 5, 11, LAYER.METAL1);
  paintRect(g, 4, 2, 4, 6, LAYER.METAL1);

  paintRect(g, 2, 4, 2, 4, LAYER.VIA);
  paintRect(g, 7, 4, 7, 4, LAYER.VIA);
  paintRect(g, 2, 9, 2, 9, LAYER.VIA);
  paintRect(g, 7, 9, 7, 9, LAYER.VIA);
  paintRect(g, 4, 6, 4, 6, LAYER.VIA);
  return g;
}

/**
 * Sky130 DRC + LVS Clean 2-Input NAND Gate (2 Parallel PMOS + 2 Series NMOS + Taps)
 */
export function createNand2Mask() {
  const g = createEmptyGrid();
  paintRect(g, 1, 1, 4, 12, LAYER.NWELL);
  // Latch-Up Taps (ntap inside nwell, ptap in psub)
  paintRect(g, 1, 1, 1, 1, LAYER.TAP | LAYER.VIA | LAYER.METAL1);
  paintRect(g, 0, 1, 1, 1, LAYER.METAL1);
  paintRect(g, 8, 1, 8, 1, LAYER.TAP | LAYER.VIA | LAYER.METAL1);
  paintRect(g, 8, 1, 9, 1, LAYER.METAL1);

  paintRect(g, 2, 2, 3, 11, LAYER.PACT);
  paintRect(g, 6, 2, 7, 11, LAYER.NACT);
  paintRect(g, 1, 4, 8, 4, LAYER.POLY);
  paintRect(g, 1, 9, 8, 9, LAYER.POLY);

  paintRect(g, 0, 1, 0, 12, LAYER.METAL1);
  paintRect(g, 9, 1, 9, 12, LAYER.METAL1);
  paintRect(g, 0, 2, 2, 2, LAYER.METAL1);
  paintRect(g, 0, 11, 2, 11, LAYER.METAL1);
  paintRect(g, 7, 2, 9, 2, LAYER.METAL1);

  paintRect(g, 2, 6, 4, 6, LAYER.METAL1);
  paintRect(g, 4, 6, 4, 11, LAYER.METAL1);
  paintRect(g, 4, 11, 7, 11, LAYER.METAL1);

  paintRect(g, 2, 2, 2, 2, LAYER.VIA);
  paintRect(g, 2, 11, 2, 11, LAYER.VIA);
  paintRect(g, 2, 6, 2, 6, LAYER.VIA);
  paintRect(g, 7, 2, 7, 2, LAYER.VIA);
  paintRect(g, 7, 11, 7, 11, LAYER.VIA);
  return g;
}

/**
 * Sky130 DRC + LVS Clean Cross-Coupled 4T SRAM Core Cell (with Latch-Up Taps)
 */
export function createSramCoreMask() {
  const g = createEmptyGrid();
  paintRect(g, 1, 1, 4, 12, LAYER.NWELL);
  paintRect(g, 1, 1, 1, 1, LAYER.TAP | LAYER.VIA | LAYER.METAL1);
  paintRect(g, 0, 1, 1, 1, LAYER.METAL1);
  paintRect(g, 8, 1, 8, 1, LAYER.TAP | LAYER.VIA | LAYER.METAL1);
  paintRect(g, 8, 1, 9, 1, LAYER.METAL1);

  paintRect(g, 2, 2, 3, 5, LAYER.PACT);
  paintRect(g, 2, 8, 3, 11, LAYER.PACT);
  paintRect(g, 6, 2, 7, 5, LAYER.NACT);
  paintRect(g, 6, 8, 7, 11, LAYER.NACT);
  paintRect(g, 1, 3, 8, 3, LAYER.POLY);
  paintRect(g, 1, 10, 8, 10, LAYER.POLY);

  paintRect(g, 0, 1, 0, 12, LAYER.METAL1);
  paintRect(g, 9, 1, 9, 12, LAYER.METAL1);
  paintRect(g, 0, 2, 2, 2, LAYER.METAL1);
  paintRect(g, 0, 11, 2, 11, LAYER.METAL1);
  paintRect(g, 7, 2, 9, 2, LAYER.METAL1);
  paintRect(g, 7, 11, 9, 11, LAYER.METAL1);
  paintRect(g, 2, 5, 7, 5, LAYER.METAL1);
  paintRect(g, 2, 8, 7, 8, LAYER.METAL1);
  paintRect(g, 4, 5, 4, 10, LAYER.METAL1);
  paintRect(g, 5, 3, 5, 8, LAYER.METAL1);

  const vias = [
    [2, 2], [2, 11], [7, 2], [7, 11],
    [2, 5], [7, 5], [2, 8], [7, 8],
    [4, 10], [5, 3],
  ];
  vias.forEach(([r, c]) => paintRect(g, r, c, r, c, LAYER.VIA));
  return g;
}

/**
 * Real Engineering Debug Challenge (Day 6): Inverter with 3 classic sky130 DRC bugs!
 * 1) Missing ntap & ptap (tap.latchup)
 * 2) Poly gate stops flush at top active edge (poly.8 endcap violation!)
 */
export function createLatchupBugMask() {
  const g = createEmptyGrid();
  paintRect(g, 1, 2, 4, 11, LAYER.NWELL);
  paintRect(g, 2, 4, 3, 9, LAYER.PACT);
  paintRect(g, 6, 4, 7, 9, LAYER.NACT);
  // Deliberate poly.8 endcap bug: starts at r=2 instead of r=1!
  paintRect(g, 2, 6, 8, 7, LAYER.POLY);

  paintRect(g, 0, 1, 0, 12, LAYER.METAL1);
  paintRect(g, 9, 1, 9, 12, LAYER.METAL1);
  paintRect(g, 0, 4, 2, 4, LAYER.METAL1);
  paintRect(g, 7, 4, 9, 4, LAYER.METAL1);
  paintRect(g, 2, 9, 7, 9, LAYER.METAL1);
  paintRect(g, 4, 9, 5, 11, LAYER.METAL1);
  paintRect(g, 4, 2, 4, 6, LAYER.METAL1);

  paintRect(g, 2, 4, 2, 4, LAYER.VIA);
  paintRect(g, 7, 4, 7, 4, LAYER.VIA);
  paintRect(g, 2, 9, 2, 9, LAYER.VIA);
  paintRect(g, 7, 9, 7, 9, LAYER.VIA);
  paintRect(g, 4, 6, 4, 6, LAYER.VIA);
  return g;
}

export function createBlankMask() {
  const g = createEmptyGrid();
  paintRect(g, 1, 2, 4, 11, LAYER.NWELL);
  return g;
}

export const MASK_PRESETS = [
  { id: 'inv', label: 'Inverter', subtitle: '1P · 1N · Clean', build: createInverterMask },
  { id: 'nand2', label: 'NAND2', subtitle: '2P · 2N · Clean', build: createNand2Mask },
  { id: 'sram', label: 'SRAM 4T', subtitle: 'Cross-Coupled', build: createSramCoreMask },
  { id: 'latchup_bug', label: 'DRC Lab', subtitle: 'Fix poly.8 & Taps', build: createLatchupBugMask },
  { id: 'blank', label: 'Blank', subtitle: 'Start fresh', build: createBlankMask },
];
