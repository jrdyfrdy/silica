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
 * Classic CMOS Inverter standard cell (1 PMOS + 1 NMOS, clean DRC)
 */
export function createInverterMask() {
  const g = createEmptyGrid();
  // N-Well top region
  paintRect(g, 1, 2, 4, 11, LAYER.NWELL);
  // P+ Active inside N-Well
  paintRect(g, 2, 4, 3, 9, LAYER.PACT);
  // N+ Active bottom region
  paintRect(g, 6, 4, 7, 9, LAYER.NACT);
  // Shared Polysilicon gate vertical stripe crossing both diffusions
  paintRect(g, 1, 6, 8, 7, LAYER.POLY);
  // VDD & GND copper rails + Output bridge in Metal 1
  paintRect(g, 0, 1, 0, 12, LAYER.METAL1);
  paintRect(g, 9, 1, 9, 12, LAYER.METAL1);
  // Left source contacts -> VDD (top) & GND (bottom)
  paintRect(g, 0, 4, 2, 4, LAYER.METAL1);
  paintRect(g, 7, 4, 9, 4, LAYER.METAL1);
  // Right drain bridge -> Shared Output
  paintRect(g, 2, 9, 7, 9, LAYER.METAL1);
  paintRect(g, 4, 9, 5, 11, LAYER.METAL1);
  // Input metal tab to Poly
  paintRect(g, 4, 2, 4, 6, LAYER.METAL1);
  // Tungsten Contact Vias
  paintRect(g, 2, 4, 2, 4, LAYER.VIA);
  paintRect(g, 7, 4, 7, 4, LAYER.VIA);
  paintRect(g, 2, 9, 2, 9, LAYER.VIA);
  paintRect(g, 7, 9, 7, 9, LAYER.VIA);
  paintRect(g, 4, 6, 4, 6, LAYER.VIA);
  return g;
}

/**
 * 2-Input CMOS NAND Gate (2 Parallel PMOS + 2 Series NMOS, clean DRC)
 */
export function createNand2Mask() {
  const g = createEmptyGrid();
  // N-Well top region
  paintRect(g, 1, 1, 4, 12, LAYER.NWELL);
  // P+ Active (2 parallel PMOS sharing center drain)
  paintRect(g, 2, 2, 3, 11, LAYER.PACT);
  // N+ Active (2 series NMOS)
  paintRect(g, 6, 2, 7, 11, LAYER.NACT);
  // Gate A & Gate B Polysilicon stripes
  paintRect(g, 1, 4, 8, 4, LAYER.POLY);
  paintRect(g, 1, 9, 8, 9, LAYER.POLY);
  // Power & Ground rails
  paintRect(g, 0, 1, 0, 12, LAYER.METAL1);
  paintRect(g, 9, 1, 9, 12, LAYER.METAL1);
  // PMOS Sources (outer ends -> VDD)
  paintRect(g, 0, 2, 2, 2, LAYER.METAL1);
  paintRect(g, 0, 11, 2, 11, LAYER.METAL1);
  // NMOS Source (left -> GND)
  paintRect(g, 7, 2, 9, 2, LAYER.METAL1);
  // Output bridge (center PMOS drain -> right NMOS drain)
  paintRect(g, 2, 6, 4, 6, LAYER.METAL1);
  paintRect(g, 4, 6, 4, 11, LAYER.METAL1);
  paintRect(g, 4, 11, 7, 11, LAYER.METAL1);
  // Tungsten Vias
  paintRect(g, 2, 2, 2, 2, LAYER.VIA);
  paintRect(g, 2, 11, 2, 11, LAYER.VIA);
  paintRect(g, 2, 6, 2, 6, LAYER.VIA);
  paintRect(g, 7, 2, 7, 2, LAYER.VIA);
  paintRect(g, 7, 11, 7, 11, LAYER.VIA);
  return g;
}

/**
 * Compact 4-Transistor Cross-Coupled Latch / SRAM Core Cell (clean DRC)
 */
export function createSramCoreMask() {
  const g = createEmptyGrid();
  paintRect(g, 1, 1, 4, 12, LAYER.NWELL);
  // Twin PMOS load islands
  paintRect(g, 2, 2, 3, 5, LAYER.PACT);
  paintRect(g, 2, 8, 3, 11, LAYER.PACT);
  // Twin NMOS pull-down + access islands
  paintRect(g, 6, 2, 7, 5, LAYER.NACT);
  paintRect(g, 6, 8, 7, 11, LAYER.NACT);
  // Two vertical poly gates forming symmetric storage inverters
  paintRect(g, 1, 3, 8, 3, LAYER.POLY);
  paintRect(g, 1, 10, 8, 10, LAYER.POLY);
  // VDD & GND rails
  paintRect(g, 0, 1, 0, 12, LAYER.METAL1);
  paintRect(g, 9, 1, 9, 12, LAYER.METAL1);
  // Cross-coupled Metal 1 storage nodes Q and Q_bar
  paintRect(g, 0, 2, 2, 2, LAYER.METAL1);
  paintRect(g, 0, 11, 2, 11, LAYER.METAL1);
  paintRect(g, 7, 2, 9, 2, LAYER.METAL1);
  paintRect(g, 7, 11, 9, 11, LAYER.METAL1);
  paintRect(g, 2, 5, 7, 5, LAYER.METAL1);
  paintRect(g, 2, 8, 7, 8, LAYER.METAL1);
  paintRect(g, 4, 5, 4, 10, LAYER.METAL1);
  paintRect(g, 5, 3, 5, 8, LAYER.METAL1);
  // Contact Vias
  const vias = [
    [2, 2], [2, 11], [7, 2], [7, 11],
    [2, 5], [7, 5], [2, 8], [7, 8],
    [4, 10], [5, 3],
  ];
  vias.forEach(([r, c]) => paintRect(g, r, c, r, c, LAYER.VIA));
  return g;
}

export function createBlankMask() {
  const g = createEmptyGrid();
  paintRect(g, 1, 2, 4, 11, LAYER.NWELL);
  return g;
}

export const MASK_PRESETS = [
  { id: 'inv', label: 'Inverter', subtitle: '1 PMOS · 1 NMOS', build: createInverterMask },
  { id: 'nand2', label: 'NAND2', subtitle: '2 PMOS · 2 NMOS', build: createNand2Mask },
  { id: 'sram', label: 'SRAM Latch', subtitle: 'Cross-coupled 4T', build: createSramCoreMask },
  { id: 'blank', label: 'Blank Wafer', subtitle: 'Start fresh', build: createBlankMask },
];
