/**
 * SILICA — Genuine Union-Find Layout Connectivity Extractor & Topological LVS Engine.
 *
 * Extracts electrical nets across the 14x10 SkyWater 130nm mask grid (Metal 1,
 * Polysilicon, P+/N+ Diffusion, Well/Sub Taps, and licon Contact Vias), identifies
 * every MOSFET channel island with its true (drain, gate, source, bulk) net names,
 * verifies graph-level LVS against target schematics, and emits extracted SPICE.
 */

import { LAYER, MASK_COLS, MASK_ROWS } from './physics.js';

const PLANE_METAL = 0;
const PLANE_POLY = 1;
const PLANE_PDIFF = 2;
const PLANE_NDIFF = 3;
const PLANE_TAP = 4;
const NUM_PLANES = 5;

const PLANE_LABELS = ['metal', 'poly', 'diff', 'diff', 'tap'];
const GRID_PITCH_NM = 150;

class UnionFind {
  constructor(size) {
    this.parent = new Int32Array(size);
    this.rank = new Uint8Array(size);
    for (let i = 0; i < size; i++) {
      this.parent[i] = i;
    }
  }

  find(x) {
    let root = x;
    while (this.parent[root] !== root) {
      root = this.parent[root];
    }
    let cur = x;
    while (this.parent[cur] !== root) {
      const next = this.parent[cur];
      this.parent[cur] = root;
      cur = next;
    }
    return root;
  }

  union(a, b) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra === rb) return;
    if (this.rank[ra] < this.rank[rb]) {
      this.parent[ra] = rb;
    } else if (this.rank[ra] > this.rank[rb]) {
      this.parent[rb] = ra;
    } else {
      this.parent[rb] = ra;
      this.rank[ra]++;
    }
  }
}

function nodeId(r, c, plane) {
  return (r * MASK_COLS + c) * NUM_PLANES + plane;
}

function getCell(grid, r, c) {
  if (r < 0 || r >= MASK_ROWS || c < 0 || c >= MASK_COLS) return 0;
  return grid[r * MASK_COLS + c] || 0;
}

function isSignalNet(name) {
  return Boolean(
    name &&
      name !== 'VDD' &&
      name !== 'GND' &&
      name !== 'FLOATING' &&
      name !== 'VDD_GND_SHORT'
  );
}

function otherTerminal(device, knownNet) {
  if (device.sourceNet === knownNet) return device.drainNet;
  if (device.drainNet === knownNet) return device.sourceNet;
  return null;
}

function hasUnorderedTerminals(device, netA, netB) {
  return (
    (device.sourceNet === netA && device.drainNet === netB) ||
    (device.sourceNet === netB && device.drainNet === netA)
  );
}

/**
 * Flood-fill N-Well connected regions so each PMOS bulk check looks only at
 * taps physically residing inside the same N-Well island.
 */
function labelNwellIslands(grid) {
  const wellId = new Int32Array(MASK_ROWS * MASK_COLS).fill(-1);
  let nextWell = 0;

  for (let r = 0; r < MASK_ROWS; r++) {
    for (let c = 0; c < MASK_COLS; c++) {
      const idx = r * MASK_COLS + c;
      if (wellId[idx] !== -1 || !(getCell(grid, r, c) & LAYER.NWELL)) continue;
      const id = nextWell++;
      const stack = [[r, c]];
      wellId[idx] = id;
      while (stack.length) {
        const [cr, cc] = stack.pop();
        const neighbors = [
          [cr - 1, cc],
          [cr + 1, cc],
          [cr, cc - 1],
          [cr, cc + 1],
        ];
        for (const [nr, nc] of neighbors) {
          if (nr < 0 || nr >= MASK_ROWS || nc < 0 || nc >= MASK_COLS) continue;
          const nIdx = nr * MASK_COLS + nc;
          if (wellId[nIdx] === -1 && (getCell(grid, nr, nc) & LAYER.NWELL)) {
            wellId[nIdx] = id;
            stack.push([nr, nc]);
          }
        }
      }
    }
  }
  return wellId;
}

/**
 * Run topological Layout vs Schematic (LVS) isomorphism check against targetSchematic.
 */
function runTopologicalLvs(devices, vddGndShort, targetSchematic) {
  if (vddGndShort) {
    return {
      lvsMatch: false,
      lvsSummary: 'LVS FAIL — Catastrophic VDD-to-GND electrical short detected',
    };
  }

  const pmos = devices.filter((d) => d.type === 'PMOS');
  const nmos = devices.filter((d) => d.type === 'NMOS');

  const expectedCounts = {
    inv: { p: 1, n: 1, label: 'sky130_fd_sc_hd__inv_1' },
    latchup_bug: { p: 1, n: 1, label: 'sky130_fd_sc_hd__inv_1' },
    nand2: { p: 2, n: 2, label: 'sky130_fd_sc_hd__nand2_1' },
    sram: { p: 2, n: 2, label: 'sky130_sram_4t_latch' },
    blank: { p: 1, n: 1, label: 'custom_cmos_cell' },
    custom: { p: 1, n: 1, label: 'custom_cmos_cell' },
  };
  const exp = expectedCounts[targetSchematic] || expectedCounts.inv;
  const isCustom = targetSchematic === 'blank' || targetSchematic === 'custom';

  if (isCustom) {
    if (pmos.length < 1 || nmos.length < 1) {
      return {
        lvsMatch: false,
        lvsSummary: `LVS FAIL — Device count mismatch (found ${pmos.length}P/${nmos.length}N, need >= 1P/1N)`,
      };
    }
  } else if (pmos.length !== exp.p || nmos.length !== exp.n) {
    return {
      lvsMatch: false,
      lvsSummary: `LVS FAIL — Device mismatch (found ${pmos.length}P/${nmos.length}N, need ${exp.p}P/${exp.n}N for ${exp.label})`,
    };
  }

  // Verify every device has valid, non-shorted diffusion terminals & gate net
  for (const dev of devices) {
    if (dev.gateNet === 'FLOATING') {
      return {
        lvsMatch: false,
        lvsSummary: `LVS FAIL — ${dev.id} (${dev.type}) has a floating gate`,
      };
    }
    if (dev.sourceNet === 'FLOATING' || dev.drainNet === 'FLOATING') {
      return {
        lvsMatch: false,
        lvsSummary: `LVS FAIL — ${dev.id} (${dev.type}) has an unconnected source/drain terminal`,
      };
    }
    if (dev.sourceNet === dev.drainNet) {
      return {
        lvsMatch: false,
        lvsSummary: `LVS FAIL — ${dev.id} (${dev.type}) source and drain are shorted on ${dev.sourceNet}`,
      };
    }
  }

  // Verify true electrical bulk tap ties (PMOS bulk -> VDD, NMOS bulk -> GND)
  const badPmosBulk = pmos.find((d) => d.bulkNet !== 'VDD');
  if (badPmosBulk) {
    return {
      lvsMatch: false,
      lvsSummary: `LVS FAIL — ${badPmosBulk.id} PMOS bulk is ${badPmosBulk.bulkNet} (tie N-Well Tap via licon to VDD)`,
    };
  }
  const badNmosBulk = nmos.find((d) => d.bulkNet !== 'GND');
  if (badNmosBulk) {
    return {
      lvsMatch: false,
      lvsSummary: `LVS FAIL — ${badNmosBulk.id} NMOS bulk is ${badNmosBulk.bulkNet} (tie P-Sub Tap via licon to GND)`,
    };
  }

  // Target-specific topological netlist verification
  if (targetSchematic === 'inv' || targetSchematic === 'latchup_bug') {
    const p = pmos[0];
    const n = nmos[0];
    const pOut = otherTerminal(p, 'VDD');
    const nOut = otherTerminal(n, 'GND');
    if (!isSignalNet(pOut)) {
      return {
        lvsMatch: false,
        lvsSummary: 'LVS FAIL — PMOS must connect VDD to a signal output net',
      };
    }
    if (!isSignalNet(nOut)) {
      return {
        lvsMatch: false,
        lvsSummary: 'LVS FAIL — NMOS must connect GND to a signal output net',
      };
    }
    if (pOut !== nOut) {
      return {
        lvsMatch: false,
        lvsSummary: `LVS FAIL — PMOS drain (${pOut}) and NMOS drain (${nOut}) are not wired together`,
      };
    }
    if (p.gateNet !== n.gateNet) {
      return {
        lvsMatch: false,
        lvsSummary: `LVS FAIL — PMOS gate (${p.gateNet}) and NMOS gate (${n.gateNet}) must share input net`,
      };
    }
    if (!isSignalNet(p.gateNet) || p.gateNet === pOut) {
      return {
        lvsMatch: false,
        lvsSummary: `LVS FAIL — Inverter gate net (${p.gateNet}) is shorted to rail or output`,
      };
    }
    return {
      lvsMatch: true,
      lvsSummary: `LVS CLEAN — ${exp.label} topology verified (1P/1N, in=${p.gateNet}, out=${pOut})`,
    };
  }

  if (targetSchematic === 'nand2') {
    const p0Out = otherTerminal(pmos[0], 'VDD');
    const p1Out = otherTerminal(pmos[1], 'VDD');
    if (!isSignalNet(p0Out) || !isSignalNet(p1Out) || p0Out !== p1Out) {
      return {
        lvsMatch: false,
        lvsSummary: 'LVS FAIL — NAND2 requires 2 parallel PMOS connecting VDD to a shared output net',
      };
    }
    const outNet = p0Out;
    const gA = pmos[0].gateNet;
    const gB = pmos[1].gateNet;
    if (!isSignalNet(gA) || !isSignalNet(gB) || gA === gB || gA === outNet || gB === outNet) {
      return {
        lvsMatch: false,
        lvsSummary: 'LVS FAIL — NAND2 requires 2 distinct input gate nets',
      };
    }

    // 2 series NMOS between outNet -> nMid -> GND
    let seriesValid = false;
    let midNet = null;
    const orders = [
      [nmos[0], nmos[1]],
      [nmos[1], nmos[0]],
    ];
    for (const [nBot, nTop] of orders) {
      const candMid = otherTerminal(nBot, 'GND');
      if (
        isSignalNet(candMid) &&
        candMid !== outNet &&
        hasUnorderedTerminals(nTop, outNet, candMid)
      ) {
        seriesValid = true;
        midNet = candMid;
        break;
      }
    }
    if (!seriesValid) {
      return {
        lvsMatch: false,
        lvsSummary: `LVS FAIL — NAND2 requires 2 series NMOS from ${outNet} through intermediate node to GND`,
      };
    }

    const nGatesMatch =
      (nmos[0].gateNet === gA && nmos[1].gateNet === gB) ||
      (nmos[0].gateNet === gB && nmos[1].gateNet === gA);
    if (!nGatesMatch) {
      return {
        lvsMatch: false,
        lvsSummary: 'LVS FAIL — NMOS gates must pair with the same 2 input nets as PMOS gates',
      };
    }
    return {
      lvsMatch: true,
      lvsSummary: `LVS CLEAN — ${exp.label} topology verified (2P∥ / 2N series via ${midNet}, out=${outNet})`,
    };
  }

  if (targetSchematic === 'sram') {
    // 2 cross-coupled CMOS inverters: (P0, N0) and (P1, N1) with G0 === O1 and G1 === O0
    const pairings = [
      [
        [pmos[0], nmos[0]],
        [pmos[1], nmos[1]],
      ],
      [
        [pmos[0], nmos[1]],
        [pmos[1], nmos[0]],
      ],
    ];
    for (const [[p0, n0], [p1, n1]] of pairings) {
      const o0 = otherTerminal(p0, 'VDD');
      const o1 = otherTerminal(p1, 'VDD');
      const n0Out = otherTerminal(n0, 'GND');
      const n1Out = otherTerminal(n1, 'GND');
      if (
        isSignalNet(o0) &&
        isSignalNet(o1) &&
        n0Out === o0 &&
        n1Out === o1 &&
        p0.gateNet === n0.gateNet &&
        p1.gateNet === n1.gateNet &&
        isSignalNet(p0.gateNet) &&
        isSignalNet(p1.gateNet) &&
        p0.gateNet === o1 &&
        p1.gateNet === o0
      ) {
        return {
          lvsMatch: true,
          lvsSummary: `LVS CLEAN — ${exp.label} cross-coupled topology verified (2P/2N)`,
        };
      }
    }
    return {
      lvsMatch: false,
      lvsSummary: 'LVS FAIL — SRAM 4T latch requires 2 cross-coupled CMOS inverters (Q ↔ Qbar feedback)',
    };
  }

  // Generic custom/blank complementary CMOS cell check
  const pullUpOutputs = new Set(
    pmos.map((p) => otherTerminal(p, 'VDD')).filter((n) => isSignalNet(n))
  );
  const pullDownOutputs = new Set(
    nmos.map((n) => otherTerminal(n, 'GND')).filter((net) => isSignalNet(net))
  );
  const shared = [...pullUpOutputs].filter((net) => pullDownOutputs.has(net));
  if (shared.length === 0) {
    return {
      lvsMatch: false,
      lvsSummary: 'LVS FAIL — Connect pull-up PMOS (VDD) and pull-down NMOS (GND) to a shared output net',
    };
  }
  return {
    lvsMatch: true,
    lvsSummary: `LVS CLEAN — Custom CMOS topology verified (${pmos.length}P/${nmos.length}N, out=${shared[0]})`,
  };
}

/**
 * Extract electrical connectivity, MOSFET devices, topological LVS result, and
 * authentic SkyWater 130nm SPICE netlist from a 14x10 SILICA mask grid.
 */
export function extractMaskNetlist(grid, targetSchematic = 'inv') {
  const totalNodes = MASK_ROWS * MASK_COLS * NUM_PLANES;
  const uf = new UnionFind(totalNodes);
  const present = new Uint8Array(totalNodes);

  // 1. Mark present electrical planes on each cell
  for (let r = 0; r < MASK_ROWS; r++) {
    for (let c = 0; c < MASK_COLS; c++) {
      const v = getCell(grid, r, c);
      if (v & LAYER.METAL1) present[nodeId(r, c, PLANE_METAL)] = 1;
      if (v & LAYER.POLY) present[nodeId(r, c, PLANE_POLY)] = 1;
      // Non-channel diffusion only (POLY splits PACT/NACT into source & drain!)
      if ((v & LAYER.PACT) && !(v & LAYER.POLY)) {
        present[nodeId(r, c, PLANE_PDIFF)] = 1;
      }
      if ((v & LAYER.NACT) && !(v & LAYER.POLY)) {
        present[nodeId(r, c, PLANE_NDIFF)] = 1;
      }
      if (v & LAYER.TAP) present[nodeId(r, c, PLANE_TAP)] = 1;

      // DRC difftap.short: overlapping P+ and N+ on same cell shorts them electrically
      if (present[nodeId(r, c, PLANE_PDIFF)] && present[nodeId(r, c, PLANE_NDIFF)]) {
        uf.union(nodeId(r, c, PLANE_PDIFF), nodeId(r, c, PLANE_NDIFF));
      }
    }
  }

  // 2. Same-plane 4-neighbor horizontal/vertical electrical continuity
  for (let r = 0; r < MASK_ROWS; r++) {
    for (let c = 0; c < MASK_COLS; c++) {
      const v = getCell(grid, r, c);
      const isNwell = (v & LAYER.NWELL) !== 0;

      const dirs = [
        [r, c + 1],
        [r + 1, c],
      ];
      for (const [nr, nc] of dirs) {
        if (nr >= MASK_ROWS || nc >= MASK_COLS) continue;
        const nv = getCell(grid, nr, nc);
        for (const plane of [PLANE_METAL, PLANE_POLY, PLANE_PDIFF, PLANE_NDIFF]) {
          const a = nodeId(r, c, plane);
          const b = nodeId(nr, nc, plane);
          if (present[a] && present[b]) {
            uf.union(a, b);
          }
        }
        // Adjacent taps connect only within the same well polarity (ntap-ntap or ptap-ptap)
        const aTap = nodeId(r, c, PLANE_TAP);
        const bTap = nodeId(nr, nc, PLANE_TAP);
        if (present[aTap] && present[bTap] && isNwell === ((nv & LAYER.NWELL) !== 0)) {
          uf.union(aTap, bTap);
        }
      }

      // 3. Vertical VIA (licon) bridges Metal 1 to Diffusion, Poly, or Tap at (r, c)
      if ((v & LAYER.VIA) && present[nodeId(r, c, PLANE_METAL)]) {
        const mNode = nodeId(r, c, PLANE_METAL);
        for (const lower of [PLANE_POLY, PLANE_PDIFF, PLANE_NDIFF, PLANE_TAP]) {
          const lNode = nodeId(r, c, lower);
          if (present[lNode]) {
            uf.union(mNode, lNode);
          }
        }
      }
    }
  }

  // 4. Identify VDD (row 0 METAL1) and GND (row MASK_ROWS - 1 METAL1) roots
  const vddRoots = new Set();
  const gndRoots = new Set();
  for (let c = 0; c < MASK_COLS; c++) {
    const topNode = nodeId(0, c, PLANE_METAL);
    if (present[topNode]) vddRoots.add(uf.find(topNode));
    const botNode = nodeId(MASK_ROWS - 1, c, PLANE_METAL);
    if (present[botNode]) gndRoots.add(uf.find(botNode));
  }

  let vddGndShort = false;
  for (const r of vddRoots) {
    if (gndRoots.has(r)) {
      vddGndShort = true;
      break;
    }
  }

  // 5. Extract all MOSFET channel islands (POLY overlapping PACT or NACT)
  const rawDevices = [];
  const visitedP = new Uint8Array(MASK_ROWS * MASK_COLS);
  const visitedN = new Uint8Array(MASK_ROWS * MASK_COLS);

  function extractChannel(startR, startC, actBit, visited, type) {
    const stack = [[startR, startC]];
    const cells = [];
    visited[startR * MASK_COLS + startC] = 1;

    while (stack.length) {
      const [cr, cc] = stack.pop();
      cells.push({ r: cr, c: cc });
      const neighbors = [
        [cr - 1, cc],
        [cr + 1, cc],
        [cr, cc - 1],
        [cr, cc + 1],
      ];
      for (const [nr, nc] of neighbors) {
        if (nr < 0 || nr >= MASK_ROWS || nc < 0 || nc >= MASK_COLS) continue;
        const idx = nr * MASK_COLS + nc;
        if (visited[idx]) continue;
        const nv = getCell(grid, nr, nc);
        if ((nv & LAYER.POLY) && (nv & actBit)) {
          visited[idx] = 1;
          stack.push([nr, nc]);
        }
      }
    }

    const diffPlane = type === 'PMOS' ? PLANE_PDIFF : PLANE_NDIFF;
    const gateRoot = uf.find(nodeId(cells[0].r, cells[0].c, PLANE_POLY));

    // Find all adjacent non-gate diffusion roots & measure channel orientation
    const diffRootStats = new Map();
    let horizAdj = 0;
    let vertAdj = 0;

    for (const { r, c } of cells) {
      const adj = [
        [r, c - 1, 'h'],
        [r, c + 1, 'h'],
        [r - 1, c, 'v'],
        [r + 1, c, 'v'],
      ];
      for (const [nr, nc, axis] of adj) {
        if (nr < 0 || nr >= MASK_ROWS || nc < 0 || nc >= MASK_COLS) continue;
        const dNode = nodeId(nr, nc, diffPlane);
        if (!present[dNode]) continue;
        if (axis === 'h') horizAdj++;
        else vertAdj++;
        const root = uf.find(dNode);
        const cur = diffRootStats.get(root) || { root, sumC: 0, sumR: 0, count: 0 };
        cur.sumC += nc;
        cur.sumR += nr;
        cur.count += 1;
        diffRootStats.set(root, cur);
      }
    }

    const terminalRoots = [...diffRootStats.values()]
      .sort((a, b) => a.sumC / a.count - b.sumC / b.count || a.sumR / a.count - b.sumR / b.count)
      .map((s) => s.root);

    let minR = MASK_ROWS;
    let maxR = -1;
    let minC = MASK_COLS;
    let maxC = -1;
    let sumR = 0;
    let sumC = 0;
    for (const { r, c } of cells) {
      if (r < minR) minR = r;
      if (r > maxR) maxR = r;
      if (c < minC) minC = c;
      if (c > maxC) maxC = c;
      sumR += r;
      sumC += c;
    }

    const rowSpan = maxR - minR + 1;
    const colSpan = maxC - minC + 1;
    const horizontalCurrent = horizAdj >= vertAdj;
    const widthNm = (horizontalCurrent ? rowSpan : colSpan) * GRID_PITCH_NM;
    const lengthNm = (horizontalCurrent ? colSpan : rowSpan) * GRID_PITCH_NM;

    rawDevices.push({
      type,
      cells,
      r: sumR / cells.length,
      c: sumC / cells.length,
      widthNm,
      lengthNm,
      gateRoot,
      terminalRoots,
    });
  }

  for (let r = 0; r < MASK_ROWS; r++) {
    for (let c = 0; c < MASK_COLS; c++) {
      const v = getCell(grid, r, c);
      const idx = r * MASK_COLS + c;
      if ((v & LAYER.POLY) && (v & LAYER.PACT) && !visitedP[idx]) {
        extractChannel(r, c, LAYER.PACT, visitedP, 'PMOS');
      }
      if ((v & LAYER.POLY) && (v & LAYER.NACT) && !visitedN[idx]) {
        extractChannel(r, c, LAYER.NACT, visitedN, 'NMOS');
      }
    }
  }

  // Deterministic ordering: PMOS first (left-to-right), then NMOS (left-to-right)
  rawDevices.sort((a, b) => {
    if (a.type !== b.type) return a.type === 'PMOS' ? -1 : 1;
    return a.c - b.c || a.r - b.r;
  });

  // 6. Semantic canonical net naming
  const rootToName = new Map();
  for (const r of vddRoots) {
    rootToName.set(r, gndRoots.has(r) ? 'VDD_GND_SHORT' : 'VDD');
  }
  for (const r of gndRoots) {
    if (!rootToName.has(r)) rootToName.set(r, 'GND');
  }

  const pmosTermRoots = new Set();
  const nmosTermRoots = new Set();
  const gateRootsOrder = [];
  const gateRootSet = new Set();

  for (const d of rawDevices) {
    if (!gateRootSet.has(d.gateRoot)) {
      gateRootSet.add(d.gateRoot);
      gateRootsOrder.push(d.gateRoot);
    }
    for (const tr of d.terminalRoots) {
      if (d.type === 'PMOS') pmosTermRoots.add(tr);
      else nmosTermRoots.add(tr);
    }
  }

  // Name shared PMOS+NMOS output nets first (`net_out`, `net_out2`, ...)
  let outCount = 0;
  for (const r of pmosTermRoots) {
    if (nmosTermRoots.has(r) && !rootToName.has(r)) {
      outCount++;
      rootToName.set(r, outCount === 1 ? 'net_out' : `net_out${outCount}`);
    }
  }

  // Name gate nets (`net_in`, `net_in2`, ...)
  let inCount = 0;
  for (const r of gateRootsOrder) {
    if (!rootToName.has(r)) {
      inCount++;
      rootToName.set(r, inCount === 1 ? 'net_in' : `net_in${inCount}`);
    }
  }

  // Collect all active Union-Find roots & assign `net_1`, `net_2`, ... to remaining nets
  const rootMembers = new Map();
  for (let r = 0; r < MASK_ROWS; r++) {
    for (let c = 0; c < MASK_COLS; c++) {
      for (let plane = 0; plane < NUM_PLANES; plane++) {
        const id = nodeId(r, c, plane);
        if (!present[id]) continue;
        const root = uf.find(id);
        let entry = rootMembers.get(root);
        if (!entry) {
          entry = { root, planes: new Set(), cells: [], cellKeys: new Set() };
          rootMembers.set(root, entry);
        }
        entry.planes.add(PLANE_LABELS[plane]);
        const key = `${r},${c}`;
        if (!entry.cellKeys.has(key)) {
          entry.cellKeys.add(key);
          entry.cells.push({ r, c });
        }
      }
    }
  }

  let genericCount = 0;
  for (const root of rootMembers.keys()) {
    if (!rootToName.has(root)) {
      genericCount++;
      rootToName.set(root, `net_${genericCount}`);
    }
  }

  // 7. Resolve electrical Well/Substrate Tap ties for every N-Well island & P-Sub
  const nwellIds = labelNwellIslands(grid);
  const nwellHasVddTap = new Set();
  let psubHasGndTap = false;

  for (let r = 0; r < MASK_ROWS; r++) {
    for (let c = 0; c < MASK_COLS; c++) {
      const v = getCell(grid, r, c);
      if (!(v & LAYER.TAP)) continue;
      const tapNet = rootToName.get(uf.find(nodeId(r, c, PLANE_TAP)));
      if (v & LAYER.NWELL) {
        const wid = nwellIds[r * MASK_COLS + c];
        if (tapNet === 'VDD') nwellHasVddTap.add(wid);
      } else if (tapNet === 'GND') {
        psubHasGndTap = true;
      }
    }
  }

  // 8. Finalize extracted MOSFET device records with canonical (drain, gate, source, bulk)
  const devices = rawDevices.map((d, idx) => {
    const gateNet = rootToName.get(d.gateRoot) || 'FLOATING';
    let sourceNet = 'FLOATING';
    let drainNet = 'FLOATING';

    if (d.terminalRoots.length >= 2) {
      const n0 = rootToName.get(d.terminalRoots[0]) || 'FLOATING';
      const n1 = rootToName.get(d.terminalRoots[1]) || 'FLOATING';
      const railPref = d.type === 'PMOS' ? 'VDD' : 'GND';
      if (n1 === railPref && n0 !== railPref) {
        sourceNet = n1;
        drainNet = n0;
      } else {
        sourceNet = n0;
        drainNet = n1;
      }
    } else if (d.terminalRoots.length === 1) {
      const only = rootToName.get(d.terminalRoots[0]) || 'FLOATING';
      sourceNet = only;
      drainNet = only;
    }

    let bulkNet = 'FLOATING';
    if (d.type === 'PMOS') {
      const allInNwell = d.cells.every((pt) => (getCell(grid, pt.r, pt.c) & LAYER.NWELL) !== 0);
      if (allInNwell) {
        const wid = nwellIds[d.cells[0].r * MASK_COLS + d.cells[0].c];
        if (nwellHasVddTap.has(wid)) bulkNet = 'VDD';
      }
    } else {
      const allInPsub = d.cells.every((pt) => (getCell(grid, pt.r, pt.c) & LAYER.NWELL) === 0);
      if (allInPsub && psubHasGndTap) bulkNet = 'GND';
    }

    return {
      id: `XM${idx + 1}`,
      type: d.type,
      model: d.type === 'PMOS' ? 'sky130_fd_pr__pfet_01v8' : 'sky130_fd_pr__nfet_01v8',
      drainNet,
      gateNet,
      sourceNet,
      bulkNet,
      widthNm: d.widthNm,
      lengthNm: d.lengthNm,
      r: Number(d.r.toFixed(2)),
      c: Number(d.c.toFixed(2)),
      cells: d.cells,
    };
  });

  // 9. Build merged canonical net list (collapsing multiple disconnected VDD/GND segments cleanly)
  const netByName = new Map();
  for (const entry of rootMembers.values()) {
    const name = rootToName.get(entry.root);
    let rec = netByName.get(name);
    if (!rec) {
      rec = {
        name,
        rootId: entry.root,
        planes: new Set(),
        cells: [],
        cellKeys: new Set(),
        isRail: name === 'VDD' || name === 'GND' || name === 'VDD_GND_SHORT',
        isShorted: name === 'VDD_GND_SHORT',
      };
      netByName.set(name, rec);
    }
    for (const p of entry.planes) rec.planes.add(p);
    for (const pt of entry.cells) {
      const k = `${pt.r},${pt.c}`;
      if (!rec.cellKeys.has(k)) {
        rec.cellKeys.add(k);
        rec.cells.push(pt);
      }
    }
  }

  const netPriority = (name) => {
    if (name === 'VDD_GND_SHORT') return 0;
    if (name === 'VDD') return 1;
    if (name === 'GND') return 2;
    if (name.startsWith('net_in')) return 3;
    if (name.startsWith('net_out')) return 4;
    return 5;
  };

  const nets = [...netByName.values()]
    .map((n) => ({
      name: n.name,
      rootId: n.rootId,
      planes: [...n.planes],
      cells: n.cells,
      cellCount: n.cells.length,
      isRail: n.isRail,
      isShorted: n.isShorted,
    }))
    .sort((a, b) => netPriority(a.name) - netPriority(b.name) || a.name.localeCompare(b.name));

  // 10. Run topological LVS against targetSchematic
  const { lvsMatch, lvsSummary } = runTopologicalLvs(devices, vddGndShort, targetSchematic);

  // 11. Emit genuine extracted ngspice subcircuit netlist
  const portNames = nets
    .filter((n) => n.name === 'VDD' || n.name === 'GND' || n.name === 'VDD_GND_SHORT' || n.name.startsWith('net_in') || n.name.startsWith('net_out'))
    .map((n) => n.name);
  const subcktName = `extracted_${targetSchematic || 'cell'}`;
  const spiceLines = [
    `* SILICA -> Extracted SkyWater 130nm (sky130A) Layout SPICE Netlist`,
    `* Target: ${targetSchematic} | Nets: ${nets.length} | Devices: ${devices.length} | LVS: ${lvsMatch ? 'MATCH' : 'MISMATCH'}`,
    `* Status: ${lvsSummary}`,
    `.subckt ${subcktName}${portNames.length ? ` ${portNames.join(' ')}` : ''}`,
  ];

  if (devices.length === 0) {
    spiceLines.push('* (No MOSFET channels extracted from mask grid)');
  } else {
    for (const dev of devices) {
      const wUm = (dev.widthNm / 1000).toFixed(3);
      const lUm = (dev.lengthNm / 1000).toFixed(3);
      spiceLines.push(
        `${dev.id} ${dev.drainNet} ${dev.gateNet} ${dev.sourceNet} ${dev.bulkNet} ${dev.model} W=${wUm}u L=${lUm}u`
      );
    }
  }
  spiceLines.push(`.ends ${subcktName}`);

  return {
    nets,
    devices,
    vddGndShort,
    lvsMatch,
    lvsSummary,
    extractedSpice: spiceLines.join('\n'),
  };
}
