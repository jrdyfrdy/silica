/**
 * SILICA v3 — Automated SkyWater 130nm (sky130A) VLSI Engineering & Curriculum Verification Suite.
 *
 * Verifies every physics solver, Union-Find graph-LVS extractor, Verilog RTL synthesizer &
 * exhaustive testbench, OpenSTA multi-corner timing/skew/jitter engine, 6T SRAM Butterfly SNM
 * solver, PDN IR Drop / Electromigration reliability model, URL snapshot codec, and all 42 labs!
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORKBENCHES } from '../src/data/chapters.js';
import { LABS, MODULES } from '../src/data/curriculum.js';
import { GLOSSARY_TERMS, TOUR_STEPS, WORKBENCH_GUIDES } from '../src/data/beginnerGuide.js';
import {
  CHIP_STORY_SCENES,
  EVENT_NARRATIONS,
  TOUR_NARRATIONS,
  WORKBENCH_NARRATIONS,
} from '../src/data/narrationScripts.js';
import { sanitizeForSpeech, splitIntoSpeechChunks } from '../src/engine/narrator.js';
import {
  FRIENDLY_WORKBENCHES,
  LAB_DISCOVERY_GUIDES,
  SCENE_HOTSPOTS,
} from '../src/data/discoveryGuides.js';
import {
  CAREER_TRACKS,
  ENGINEER_RANKS,
  FOUNDRY_STAMPS,
  WORKPLACE_BRIEFS,
  computeCareerProfile,
  getNextTrackLab,
  getTicketCode,
} from '../src/data/careerTracks.js';
import {
  DIAGRAM_HOTSPOT_IDS,
  LAB_QUIZZES,
  buildQuizDrill,
  getOrderedOptions,
} from '../src/data/quizCatalog.js';
import {
  createBlankMask,
  createInverterMask,
  createLatchupBugMask,
  createNand2Mask,
  createSramCoreMask,
} from '../src/data/maskPresets.js';
import {
  analyzeMaskGrid,
  LAYER,
  MASK_COLS,
  solveCmos,
  solveDie,
  solveMosfet,
} from '../src/engine/physics.js';
import {
  generateCmosSpice,
  generateMagicMag,
  generateMosfetSpice,
  generateOpenLaneConfig,
  generateOpenStaReport,
  generateSdcFile,
  RTL_TEMPLATES,
  solveTiming,
  synthesizeVerilog,
} from '../src/engine/sky130.js';
import { generateSramSpice, solveSram6T } from '../src/engine/sramPhysics.js';
import { runRtlTestbench } from '../src/engine/rtlTestbench.js';
import { parseSnapshotFromHash, serializeSnapshot } from '../src/engine/urlState.js';

let passed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

console.log('\nSILICA v3 — SkyWater 130nm Automated Engineering Test Suite\n');

/* ==================== 1. CURRICULUM & ARCHITECTURE ==================== */
test('7 Workbenches, 7 Modules, 21 Days, 42 Unique Labs with valid setup() & specs()', () => {
  assert.equal(WORKBENCHES.length, 7);
  assert.equal(MODULES.length, 7);
  assert.equal(LABS.length, 42);

  const ids = new Set();
  const wbSet = new Set(WORKBENCHES.map((w) => w.id));
  const defaultState = {
    chapter: 'mosfet',
    mode: 'guided',
    activeLabId: 'd1-l1',
    sliceEnabled: false,
    sliceValue: 0.48,
    edaInspected: new Set(),
    instrumentsInspected: new Set(),
    mosfet: { vGate: 0.25, vDrain: 1.2, polarity: 'nmos', widthNm: 650, lengthNm: 150, corner: 'tt' },
    cmos: { gateType: 'inv', inputA: 0, inputB: 0, slowMo: false, wpNm: 1000, wnNm: 420, loadFf: 25, corner: 'tt' },
    fab: { step: 5, presetId: 'inv', grid: createInverterMask(), editedOrSwitched: false },
    rtl: {
      templateId: 'half_adder',
      code: RTL_TEMPLATES.half_adder.code,
      inputs: { a: 1, b: 0, c: 1, sel: 0 },
      regState: {},
      clockTick: 0,
    },
    timing: {
      clockPeriodPs: 1450,
      clockSkewPs: 0,
      clockJitterPs: 0,
      drives: [1, 1, 1, 1],
      holdBuffers: 0,
      fastPathMode: false,
      corner: 'ss',
    },
    sram: { op: 'hold', storedBit: 1, cellRatio: 1.6, pullUpRatio: 0.85, corner: 'tt' },
    die: { explode: 0.28, viewMode: 'silicon', clockGhz: 2.8, pdnLevel: 'standard' },
  };

  for (const lab of LABS) {
    assert.ok(!ids.has(lab.id), `Duplicate lab id: ${lab.id}`);
    ids.add(lab.id);
    assert.ok(wbSet.has(lab.workbench), `Unknown workbench ${lab.workbench} on ${lab.id}`);
    assert.ok(lab.day >= 1 && lab.day <= 21, `Invalid day on ${lab.id}`);
    assert.ok(lab.deepDive?.concept && lab.deepDive?.equation && lab.deepDive?.edaCommand);

    const patch = lab.setup ? lab.setup() : {};
    const merged = { ...defaultState, chapter: lab.workbench, activeLabId: lab.id, ...patch };
    const specs = lab.specs({
      state: merged,
      mosfetPhys: solveMosfet(merged.mosfet),
      cmosSolved: solveCmos(merged.cmos),
      maskAnalysis: analyzeMaskGrid(merged.fab.grid, merged.fab.presetId),
      rtlSynth: synthesizeVerilog(merged.rtl.code, merged.rtl.inputs, merged.rtl.regState),
      rtlTb: runRtlTestbench(merged.rtl.templateId, merged.rtl.code),
      rtlHistory: [{ tick: 0, a: 0, b: 0, c: 0, sel: 0, outputs: {} }],
      timingSolved: solveTiming(merged.timing),
      sramSolved: solveSram6T(merged.sram),
      dieMetrics: solveDie({ clockGhz: merged.die.clockGhz, pdnLevel: merged.die.pdnLevel }),
    });
    assert.ok(Array.isArray(specs) && specs.length >= 1, `Specs missing on ${lab.id}`);
    for (const sp of specs) {
      assert.equal(typeof sp.label, 'string');
      assert.equal(typeof sp.ok, 'boolean');
    }
  }
});

/* ==================== 2. MOSFET DEVICE PHYSICS ==================== */
test('MOSFET sky130: Cutoff/Linear/Saturation, W/L scaling, PVT, DIBL & Subthreshold Slope', () => {
  const cut = solveMosfet({ vGate: 0.2, vDrain: 1.2, polarity: 'nmos', widthNm: 650, lengthNm: 150, corner: 'tt' });
  const lin = solveMosfet({ vGate: 1.4, vDrain: 0.25, polarity: 'nmos', widthNm: 650, lengthNm: 150, corner: 'tt' });
  const satShort = solveMosfet({ vGate: 1.4, vDrain: 1.75, polarity: 'nmos', widthNm: 1200, lengthNm: 150, corner: 'tt' });
  const satLong = solveMosfet({ vGate: 1.4, vDrain: 1.75, polarity: 'nmos', widthNm: 1200, lengthNm: 420, corner: 'tt' });
  const hotSS = solveMosfet({ vGate: 0.25, vDrain: 1.6, polarity: 'nmos', widthNm: 1000, lengthNm: 150, corner: 'ss' });

  assert.equal(cut.region, 'Cutoff');
  assert.equal(lin.region, 'Linear');
  assert.equal(satShort.region, 'Saturation');
  assert.ok(satShort.dibl_mV > 45, `Expected high DIBL at 150nm, got ${satShort.dibl_mV}`);
  assert.ok(satLong.dibl_mV <= 25, `Expected low DIBL at 420nm, got ${satLong.dibl_mV}`);
  assert.ok(hotSS.subthresholdSlope_mVdec > cut.subthresholdSlope_mVdec, 'SS 100C must increase subthreshold slope');

  const spice = generateMosfetSpice({ vGate: 1.4, vDrain: 1.4, polarity: 'nmos', widthNm: 1200, lengthNm: 150, corner: 'tt' }, satShort);
  assert.ok(spice.includes('sky130_fd_pr__nfet_01v8'));
});

/* ==================== 3. CMOS STANDARD CELLS, NOISE MARGINS & EDP ==================== */
test('CMOS sky130: INV/NAND2/NOR2 truth tables, Wp/Wn skew, Noise Margins & EDP lab solvability', () => {
  const skewed = solveCmos({ gateType: 'inv', inputA: 0, wpNm: 420, wnNm: 420, loadFf: 30, corner: 'tt' });
  const balanced = solveCmos({ gateType: 'inv', inputA: 0, wpNm: 1080, wnNm: 420, loadFf: 30, corner: 'tt' });
  assert.ok(skewed.skewRatio > 2.0, 'Equal-width sky130 inverter must be heavily skewed');
  assert.ok(balanced.skewRatio <= 1.12, `Balanced inverter skew ${balanced.skewRatio} should be <= 1.12`);

  // Verify Day 6 Lab 1 (NOR2 Noise Margins >= 0.68V) is cleanly solvable
  const norBalanced = solveCmos({ gateType: 'nor', inputA: 0, inputB: 0, wpNm: 2200, wnNm: 420, loadFf: 25, corner: 'tt' });
  assert.ok(norBalanced.nmL_V >= 0.68 && norBalanced.nmH_V >= 0.68, `NOR2 NM_L=${norBalanced.nmL_V}, NM_H=${norBalanced.nmH_V}`);

  // Verify Day 6 Lab 2 (EDP sweet spot: tp <= 105 ps, E <= 195 fJ, skew <= 1.25x at 50 fF) is cleanly solvable
  const edpSweet = solveCmos({ gateType: 'inv', inputA: 0, wpNm: 2200, wnNm: 960, loadFf: 50, corner: 'tt' });
  assert.ok(edpSweet.tpAvg_ps <= 105, `EDP sweet spot tpAvg=${edpSweet.tpAvg_ps}`);
  assert.ok(edpSweet.switchingEnergy_fJ <= 195, `EDP sweet spot energy=${edpSweet.switchingEnergy_fJ}`);
  assert.ok(edpSweet.skewRatio <= 1.25, `EDP sweet spot skew=${edpSweet.skewRatio}`);

  const spice = generateCmosSpice({ gateType: 'nand', wpNm: 1000, wnNm: 420, loadFf: 35, corner: 'tt' }, balanced);
  assert.ok(spice.includes('.subckt nand2_custom'));
});

/* ==================== 4. UNION-FIND GRAPH LVS, DRC & PEX ==================== */
test('Layout DRC + True Union-Find Graph LVS + VDD-GND Short Detection + Magic .mag', () => {
  const inv = analyzeMaskGrid(createInverterMask(), 'inv');
  assert.equal(inv.drcClean, true);
  assert.equal(inv.lvs.match, true, `Inverter LVS failed: ${inv.lvs.summary}`);
  assert.equal(inv.netlist.vddGndShort, false);
  assert.ok(inv.netlist.extractedSpice.includes('sky130_fd_pr__pfet_01v8'));
  assert.ok(inv.netlist.extractedSpice.includes('sky130_fd_pr__nfet_01v8'));

  const nand = analyzeMaskGrid(createNand2Mask(), 'nand2');
  assert.equal(nand.drcClean, true);
  assert.equal(nand.lvs.match, true, `NAND2 LVS failed: ${nand.lvs.summary}`);

  const sram4t = analyzeMaskGrid(createSramCoreMask(), 'sram');
  assert.equal(sram4t.drcClean, true);
  assert.equal(sram4t.lvs.match, true, `SRAM 4T LVS failed: ${sram4t.lvs.summary}`);

  const bug = analyzeMaskGrid(createLatchupBugMask(), 'latchup_bug');
  assert.equal(bug.drcClean, false);
  assert.equal(bug.lvs.match, false);
  assert.ok(bug.drcIssues.some((i) => i.code === 'poly.8'));
  assert.ok(bug.drcIssues.some((i) => i.code === 'tap.latchup'));

  // Synthetic VDD-GND short bridge on column 12
  const shorted = createInverterMask();
  for (let r = 0; r < 10; r++) shorted[r * MASK_COLS + 12] |= LAYER.METAL1;
  const shortRes = analyzeMaskGrid(shorted, 'inv');
  assert.equal(shortRes.netlist.vddGndShort, true);
  assert.equal(shortRes.drcClean, false);
  assert.equal(shortRes.lvs.match, false);
  assert.ok(shortRes.drcIssues.some((i) => i.code === 'short.vdd_gnd'));

  // Blank mask must not crash
  const blank = analyzeMaskGrid(createBlankMask(), 'blank');
  assert.equal(blank.lvs.match, false);

  const mag = generateMagicMag(createInverterMask(), 'inv');
  assert.ok(mag.includes('tech sky130A') && mag.includes('<< metal1 >>'));
});

/* ==================== 5. VERILOG RTL SYNTHESIS & EXHAUSTIVE TESTBENCH ==================== */
test('Verilog RTL synthesis & Exhaustive Testbench (Pass + Bug Injection + Depth Optimization)', () => {
  for (const tpl of Object.values(RTL_TEMPLATES)) {
    const synth = synthesizeVerilog(tpl.code, { a: 1, b: 1, c: 1, sel: 1 }, { q_out: 0 });
    assert.equal(synth.ok, true, `Template ${tpl.id} failed to synthesize: ${synth.parseError}`);
    const tb = runRtlTestbench(tpl.id, tpl.code);
    assert.equal(tb.passed, true, `Golden template ${tpl.id} failed testbench (${tb.passedVectors}/${tb.totalVectors})`);
    assert.equal(tb.coveragePct, 100);
  }

  // Bug injection must be caught immediately by exhaustive testbench
  const brokenAdder = RTL_TEMPLATES.half_adder.code.replace('a ^ b', 'a | b');
  const brokenTb = runRtlTestbench('half_adder', brokenAdder);
  assert.equal(brokenTb.passed, false);
  assert.equal(brokenTb.passedVectors, 3);

  // Day 12 Lab 2: Boolean simplification of deep_chain_opt -> Depth <= 1 AND 8/8 equivalence!
  const optCode = RTL_TEMPLATES.deep_chain_opt.code.replace('((a & b) | (a & ~b)) & c', 'a & c');
  const optSynth = synthesizeVerilog(optCode, { a: 1, b: 0, c: 1, sel: 0 }, {});
  const optTb = runRtlTestbench('deep_chain_opt', optCode);
  assert.ok(optSynth.maxDepth <= 1, `Expected depth <= 1, got ${optSynth.maxDepth}`);
  assert.equal(optTb.passed, true);
});

/* ==================== 6. OPENSTA TIMING, USEFUL SKEW & PLL JITTER ==================== */
test('OpenSTA: Setup closure, Hold buffer fix, Useful Clock Skew & PLL Jitter sign-off', () => {
  // Day 13 Lab 1 initial fails SS setup, surgical upsizing [2,4,2,2] fixes it
  const failSetup = solveTiming({ clockPeriodPs: 1450, clockSkewPs: 0, clockJitterPs: 0, drives: [1, 1, 1, 1], holdBuffers: 0, fastPathMode: false, corner: 'ss' });
  assert.equal(failSetup.setupMet, false);
  const passSetup = solveTiming({ clockPeriodPs: 1450, clockSkewPs: 0, clockJitterPs: 0, drives: [2, 4, 2, 2], holdBuffers: 0, fastPathMode: false, corner: 'ss' });
  assert.equal(passSetup.setupMet, true);

  // Day 13 Lab 2: Area-constrained ECO at 1380ps — [2,4,2,4] passes <= 112 um^2, [4,4,4,4] exceeds area cap
  const ecoPass = solveTiming({ clockPeriodPs: 1380, clockSkewPs: 0, clockJitterPs: 0, drives: [2, 4, 2, 4], holdBuffers: 0, fastPathMode: false, corner: 'ss' });
  const ecoBloated = solveTiming({ clockPeriodPs: 1380, clockSkewPs: 0, clockJitterPs: 0, drives: [4, 4, 4, 4], holdBuffers: 0, fastPathMode: false, corner: 'ss' });
  assert.equal(ecoPass.multiCorner.ssSetupMet, true);
  assert.ok(ecoPass.totalAreaUm2 <= 112, `Surgical ECO area ${ecoPass.totalAreaUm2}`);
  assert.ok(ecoBloated.totalAreaUm2 > 112, 'Maxing all gates must exceed ECO area budget');

  // Day 14 Lab 1: Fast-Path FF Hold violation fixed by Hold Buffer
  const failHold = solveTiming({ clockPeriodPs: 1350, clockSkewPs: 180, clockJitterPs: 0, drives: [2, 2, 2, 2], holdBuffers: 0, fastPathMode: true, corner: 'ff' });
  assert.equal(failHold.holdMet, false);
  const passHold = solveTiming({ clockPeriodPs: 1350, clockSkewPs: 180, clockJitterPs: 0, drives: [2, 2, 2, 2], holdBuffers: 1, fastPathMode: true, corner: 'ff' });
  assert.equal(passHold.holdMet, true);

  // Day 14 Lab 2: Useful Clock Skew at aggressive 1200ps closes SS Setup + keeps FF Hold clean!
  const usefulSkew = solveTiming({ clockPeriodPs: 1200, clockSkewPs: 140, clockJitterPs: 0, drives: [4, 4, 4, 4], holdBuffers: 0, fastPathMode: false, corner: 'ss' });
  assert.equal(usefulSkew.multiCorner.ssSetupMet, true, `Useful skew SS Setup=${usefulSkew.multiCorner.ssSetupSlackPs}`);
  assert.equal(usefulSkew.multiCorner.ffHoldMet, true, `Useful skew FF Hold=${usefulSkew.multiCorner.ffHoldSlackPs}`);

  // Day 15 Lab 1 & 2: Jitter reduces Setup slack cleanly and appears in .sdc & OpenSTA report
  const noJitter = solveTiming({ clockPeriodPs: 1400, clockSkewPs: 0, clockJitterPs: 0, drives: [2, 2, 2, 2], holdBuffers: 0, fastPathMode: false, corner: 'ss' });
  const withJitter = solveTiming({ clockPeriodPs: 1400, clockSkewPs: 0, clockJitterPs: 90, drives: [2, 2, 2, 2], holdBuffers: 0, fastPathMode: false, corner: 'ss' });
  assert.equal(noJitter.setupSlackPs - withJitter.setupSlackPs, 90);

  const sdc = generateSdcFile({ clockPeriodPs: 1320, clockSkewPs: 120, clockJitterPs: 60 });
  const rpt = generateOpenStaReport(withJitter);
  assert.ok(sdc.includes('set_clock_uncertainty 0.060'));
  assert.ok(rpt.includes('clock uncertainty'));
});

/* ==================== 7. 6T SRAM BITCELL & BUTTERFLY SNM ==================== */
test('6T SRAM: Hold/Read/Write KCL solver, Read Disturb (CR), Write-Ability (PR), SS corner & Area sweet spot', () => {
  // Day 16 Lab 1: Hold SNM >= 260 mV
  const hold = solveSram6T({ op: 'hold', storedBit: 1, cellRatio: 1.6, pullUpRatio: 0.85, corner: 'tt' });
  assert.ok(hold.holdSnm_mV >= 260, `Expected Hold SNM >= 260mV, got ${hold.holdSnm_mV}`);
  assert.equal(hold.butterflyL.length, 41);
  assert.equal(hold.butterflyR.length, 41);
  assert.ok(hold.inscribedSquare.size > 0.25);

  // Day 16 Lab 2: CR=0.9 causes Read Upset; CR=1.7 fixes it with RSNM >= 175mV
  const readBad = solveSram6T({ op: 'read', storedBit: 1, cellRatio: 0.9, pullUpRatio: 0.85, corner: 'tt' });
  const readGood = solveSram6T({ op: 'read', storedBit: 1, cellRatio: 1.7, pullUpRatio: 0.85, corner: 'tt' });
  assert.equal(readBad.readUpset, true);
  assert.equal(readGood.readUpset, false);
  assert.ok(readGood.readSnm_mV >= 175, `Read SNM at CR=1.7 was ${readGood.readSnm_mV}`);

  // Day 17 Lab 1: PR=1.6 causes Write Fail; PR=0.8 gives WM >= 250mV
  const writeBad = solveSram6T({ op: 'write', storedBit: 1, cellRatio: 1.7, pullUpRatio: 1.6, corner: 'tt' });
  const writeGood = solveSram6T({ op: 'write', storedBit: 1, cellRatio: 1.7, pullUpRatio: 0.8, corner: 'tt' });
  assert.equal(writeBad.writeFailed, true);
  assert.equal(writeGood.writeFailed, false);
  assert.ok(writeGood.writeMargin_mV >= 250, `Write margin at PR=0.8 was ${writeGood.writeMargin_mV}`);

  // Day 17 Lab 2: Compact Sweet Spot (RSNM >= 180, WM >= 260, Area <= 2.35 um^2)
  const sweet = solveSram6T({ op: 'read', storedBit: 1, cellRatio: 1.5, pullUpRatio: 0.8, corner: 'tt' });
  assert.ok(sweet.readSnm_mV >= 180, `Sweet spot RSNM=${sweet.readSnm_mV}`);
  assert.ok(sweet.writeMargin_mV >= 260, `Sweet spot WM=${sweet.writeMargin_mV}`);
  assert.ok(sweet.cellAreaUm2 <= 2.35, `Sweet spot Area=${sweet.cellAreaUm2}`);

  // Day 18 Lab 1: Worst-case SS 100C (1.60V) corner closure (RSNM >= 155, WM >= 220)
  const ssClosed = solveSram6T({ op: 'read', storedBit: 1, cellRatio: 1.85, pullUpRatio: 0.75, corner: 'ss' });
  assert.ok(ssClosed.readSnm_mV >= 155, `SS RSNM=${ssClosed.readSnm_mV}`);
  assert.ok(ssClosed.writeMargin_mV >= 220, `SS WM=${ssClosed.writeMargin_mV}`);

  const sramSpice = generateSramSpice({ op: 'read', storedBit: 1, cellRatio: 1.7, pullUpRatio: 0.8, corner: 'tt' }, readGood);
  assert.ok(sramSpice.includes('.subckt sky130_sram_6t_bitcell') && sramSpice.includes('XMA2'));
});

/* ==================== 8. DIE IR DROP, ELECTROMIGRATION & THERMAL ==================== */
test('Processor Die: PDN IR Drop, Electromigration (EM), Thermal Envelope & OpenLane config', () => {
  const stressed = solveDie({ clockGhz: 4.8, pdnLevel: 'standard' });
  assert.equal(stressed.irSignOffPass, false);
  assert.equal(stressed.emPass, false);
  assert.equal(stressed.thermalPass, false);

  // Day 21 Lab 1: Multi-discipline physical sign-off at 3.5 GHz with PDN 2x
  const signedOff = solveDie({ clockGhz: 3.5, pdnLevel: 'reinforced' });
  assert.equal(signedOff.irSignOffPass, true, `IR=${signedOff.irDropMv}mV`);
  assert.equal(signedOff.emPass, true, `EM=${signedOff.emDensity_mAum} mA/um`);
  assert.equal(signedOff.thermalPass, true, `Temp=${signedOff.peakTempC}C`);

  const cfg = JSON.parse(generateOpenLaneConfig({ clockGhz: 3.5, pdnLevel: 'reinforced' }));
  assert.equal(cfg.PDK, 'sky130A');
});

/* ==================== 9. V3 SHAREABLE URL SNAPSHOT CODEC ==================== */
test('URL Snapshot v3 roundtrip preserves all 7 workbenches including SRAM, Jitter & Camera Pose', () => {
  const sampleState = {
    chapter: 'sram',
    mode: 'guided',
    activeLabId: 'd17-l1',
    sliceEnabled: true,
    sliceValue: 0.62,
    mosfet: { vGate: 1.4, vDrain: 1.2, polarity: 'pmos', widthNm: 1400, lengthNm: 360, corner: 'ss' },
    cmos: { gateType: 'nand', inputA: 1, inputB: 1, slowMo: true, wpNm: 1200, wnNm: 420, loadFf: 45, corner: 'tt' },
    fab: { step: 4, presetId: 'nand2', grid: createNand2Mask() },
    rtl: { templateId: 'pipelined_alu', inputs: { a: 1, b: 0, c: 1, sel: 1 } },
    timing: { clockPeriodPs: 1320, clockSkewPs: 120, clockJitterPs: 60, drives: [2, 2, 4, 2], holdBuffers: 1, fastPathMode: true, corner: 'ff' },
    sram: { op: 'write', storedBit: 0, cellRatio: 1.85, pullUpRatio: 0.75, corner: 'ss' },
    die: { explode: 0.65, viewMode: 'irDrop', clockGhz: 3.6, pdnLevel: 'reinforced' },
  };
  const cam = { pos: [4.2, 3.8, 5.1], target: [0.1, 0.9, -0.2] };

  const hash = serializeSnapshot(sampleState, cam);
  assert.ok(hash.startsWith('#s='));
  const decoded = parseSnapshotFromHash(hash);
  assert.ok(decoded);
  assert.equal(decoded.chapter, 'sram');
  assert.equal(decoded.activeLabId, 'd17-l1');
  assert.equal(decoded.timing.clockJitterPs, 60);
  assert.equal(decoded.sram.op, 'write');
  assert.equal(decoded.sram.storedBit, 0);
  assert.equal(decoded.sram.cellRatio, 1.85);
  assert.equal(decoded.sram.pullUpRatio, 0.75);
  assert.equal(decoded.sram.corner, 'ss');
  assert.equal(decoded.fab.grid.length, 140);
  assert.deepEqual(decoded.cameraPose.pos, [4.2, 3.8, 5.1]);
});

/* ==================== 10. ZERO-KNOWLEDGE BEGINNER ONBOARDING & GLOSSARY ==================== */
test('Beginner Onboarding: 5 calm spotlight tour steps, all 7 workbench guides & 30+ glossary terms', () => {
  assert.equal(TOUR_STEPS.length, 5);
  for (const s of TOUR_STEPS) {
    assert.ok(s.id && s.title && s.body && s.tip);
  }
  for (const wb of WORKBENCHES) {
    const g = WORKBENCH_GUIDES[wb.id];
    assert.ok(g, `Missing WORKBENCH_GUIDES entry for ${wb.id}`);
    assert.ok(g.headline && g.everydayAnalogy);
    assert.ok(Array.isArray(g.whatYouSee) && g.whatYouSee.length >= 3);
    assert.ok(Array.isArray(g.uiControls) && g.uiControls.length >= 3);
  }
  assert.ok(GLOSSARY_TERMS.length >= 30);
  for (const t of GLOSSARY_TERMS) {
    assert.ok(t.term && t.short && t.category && t.plain && t.analogy);
  }
});

/* ==================== 11. VOICE NARRATION ENGINE & 7-CHAPTER 3D CHIP STORY ==================== */
test('Voice Narrator: speech sanitization, <=190 char Chrome-safe chunking, all tour/workbench/story scripts', () => {
  const spoken = sanitizeForSpeech(
    'Raise `V_GS` across SiO₂ on sky130A (2.35 µm²) so OpenSTA checks Q̄ and 6T SRAM!'
  );
  assert.ok(spoken.includes('gate-to-source voltage'), spoken);
  assert.ok(spoken.includes('silicon dioxide'), spoken);
  assert.ok(spoken.includes('SkyWater 130 nanometer'), spoken);
  assert.ok(spoken.includes('square micrometers'), spoken);
  assert.ok(spoken.includes('Open S-T-A'), spoken);
  assert.ok(spoken.includes('Q-bar'), spoken);
  assert.ok(spoken.includes('S-RAM'), spoken);
  assert.ok(!spoken.includes('`'), spoken);

  for (const step of TOUR_STEPS) {
    const script = TOUR_NARRATIONS[step.id];
    assert.ok(script && script.length > 40, `Missing TOUR_NARRATIONS for ${step.id}`);
    const chunks = splitIntoSpeechChunks(sanitizeForSpeech(script));
    assert.ok(chunks.length >= 1);
    for (const c of chunks) assert.ok(c.length <= 190, `Chunk too long: ${c.length}`);
  }

  for (const wb of WORKBENCHES) {
    const script = WORKBENCH_NARRATIONS[wb.id];
    assert.ok(script && script.length > 60, `Missing WORKBENCH_NARRATIONS for ${wb.id}`);
  }

  const requiredEvents = [
    'firstMosfetOn',
    'firstSramUpset',
    'firstHoldViol',
    'firstUvLitho',
    'firstSlice',
    'firstSignOff',
  ];
  for (const key of requiredEvents) {
    assert.ok(EVENT_NARRATIONS[key] && EVENT_NARRATIONS[key].length > 30, `Missing EVENT_NARRATIONS.${key}`);
  }

  assert.equal(CHIP_STORY_SCENES.length, 7);
  const wbSet = new Set(WORKBENCHES.map((w) => w.id));
  for (const scene of CHIP_STORY_SCENES) {
    assert.ok(wbSet.has(scene.chapter), `Invalid story chapter: ${scene.chapter}`);
    assert.ok(scene.kicker && scene.title && scene.script && scene.statePatch);
    assert.ok(Array.isArray(scene.cameraPose?.pos) && scene.cameraPose.pos.length === 3);
    assert.ok(Array.isArray(scene.cameraPose?.target) && scene.cameraPose.target.length === 3);
  }
});

/* ==================== 12. CALM DISCOVERY PEDAGOGY & 3D PART SPOTLIGHTS ==================== */
test('Calm Discovery: all 42 self-paced lab guides, verified ControlDock highlights & 25 3D part spotlights', () => {
  const dockSrc = fs.readFileSync(
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/components/ControlDock.jsx'),
    'utf8'
  );
  const validHighlightRegex = (id) => {
    if (dockSrc.includes(`hl('${id}')`)) return true;
    // Dynamic template IDs in ControlDock.jsx (corners, gates, fab stages, rtl inputs, sta drives, sram ops, die views)
    const dynamicPrefixes = [
      'btn-mosfet-corner-',
      'btn-cmos-',
      'btn-fab-stage-',
      'btn-rtl-in-',
      'btn-sta-drive-',
      'btn-sta-corner-',
      'btn-sram-op-',
      'btn-sram-corner-',
      'btn-die-view-',
    ];
    return dynamicPrefixes.some((p) => id.startsWith(p));
  };

  let hotspotCount = 0;
  for (const wb of WORKBENCHES) {
    const fw = FRIENDLY_WORKBENCHES[wb.id];
    assert.ok(fw && fw.num && fw.friendlyName && fw.shortName && fw.tagline, `Missing FRIENDLY_WORKBENCHES.${wb.id}`);
    const spots = SCENE_HOTSPOTS[wb.id];
    assert.ok(Array.isArray(spots) && spots.length >= 3, `Expected >=3 3D hotspots for ${wb.id}`);
    for (const hs of spots) {
      hotspotCount++;
      assert.ok(hs.id && hs.label && hs.summary && hs.analogy && hs.spoken);
      assert.equal(hs.worldPos.length, 3);
      assert.equal(hs.cameraPose.pos.length, 3);
      assert.equal(hs.cameraPose.target.length, 3);
    }
  }
  assert.ok(hotspotCount >= 24, `Expected >=24 3D hotspots, got ${hotspotCount}`);

  for (const lab of LABS) {
    const g = LAB_DISCOVERY_GUIDES[lab.id];
    assert.ok(g, `Missing LAB_DISCOVERY_GUIDES.${lab.id}`);
    assert.ok(g.friendlyTitle && g.intuition && g.tryPrompt && g.takeaway);
    assert.ok(Array.isArray(g.focusControls) && g.focusControls.length >= 1, `Missing focusControls on ${lab.id}`);
    assert.ok(
      validHighlightRegex(g.highlightControl),
      `Broken highlightControl '${g.highlightControl}' on ${lab.id} — not wired in ControlDock.jsx!`
    );
    assert.ok(
      !g.tryPrompt.includes('open the EDA drawer'),
      `Focus dead-end EDA copy on ${lab.id}: ${g.tryPrompt}`
    );
    const fb = g.liveFeedback({});
    assert.ok(typeof fb === 'string' && fb.length > 10 && !fb.includes('NaN'), `Bad fallback feedback on ${lab.id}: ${fb}`);
    const staleTerms = [
      'Tap EDA',
      'check EDA',
      'Play Fab',
      'Tap SS',
      'Click SS',
      'Click Hold Buf',
      'gates U1–U4',
      '(met1)',
      'Width (W)',
      'Length (L)',
    ];
    for (const term of staleTerms) {
      assert.ok(!g.tryPrompt.includes(term), `Stale Focus dock term '${term}' in tryPrompt on ${lab.id}`);
      assert.ok(!fb.includes(term), `Stale Focus dock term '${term}' in liveFeedback on ${lab.id}`);
    }
  }
  assert.deepEqual(LAB_DISCOVERY_GUIDES['d1-l1'].focusControls, ['vGate']);
});

/* ==================== 13. CAREER TRACKS, WORKPLACE BRIEFS & 42 2D QUIZZES ==================== */
test('Silicon Career Studio: 4 tracks, 42 workplace briefs, XP/Rank/Stamps & 42 interactive 2D quizzes', () => {
  const labSet = new Set(LABS.map((l) => l.id));
  const diagramSrc = fs.readFileSync(
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/components/Diagram2D.jsx'),
    'utf8'
  );

  // 1. Validate all 4 Career Tracks & ticket routing
  assert.equal(CAREER_TRACKS.length, 4);
  for (const tr of CAREER_TRACKS) {
    assert.ok(tr.id && tr.title && tr.ticketPrefix && tr.mentor?.name && tr.labIds.length >= 16);
    const seenCodes = new Set();
    for (const lid of tr.labIds) {
      assert.ok(labSet.has(lid), `Unknown lab '${lid}' in track '${tr.id}'`);
      const code = getTicketCode(tr.id, lid);
      assert.ok(code.startsWith(`${tr.ticketPrefix}-`), `Bad ticket code ${code}`);
      assert.ok(!seenCodes.has(code), `Duplicate ticket code ${code} in ${tr.id}`);
      seenCodes.add(code);
    }
    const firstNext = getNextTrackLab(tr.id, tr.labIds[0]);
    assert.equal(firstNext, tr.labIds[1], `Expected next track lab for ${tr.id}`);
    assert.equal(
      getNextTrackLab(tr.id, tr.labIds[tr.labIds.length - 1]),
      null,
      `Final ticket of ${tr.id} should return null instead of overshooting off-track`
    );
    assert.ok(tr.labIds.includes('d1-l1'), `Track ${tr.id} should include d1-l1 beginner onboarding`);
  }

  // 2. Validate all 42 Workplace Briefs & 42 Interactive 2D Quizzes
  let hotspotQuizCount = 0;
  let choiceQuizCount = 0;
  const correctSlots = new Set();
  for (const lab of LABS) {
    const brief = WORKPLACE_BRIEFS[lab.id];
    assert.ok(brief && brief.team && brief.brief && brief.deliverable, `Missing workplace brief for ${lab.id}`);

    const q = LAB_QUIZZES[lab.id];
    assert.ok(q, `Missing 2D quiz for ${lab.id}`);
    assert.equal(q.labId, lab.id);
    assert.ok(q.question && q.explanation && q.badge);
    const validSpots = DIAGRAM_HOTSPOT_IDS[q.diagramType];
    assert.ok(Array.isArray(validSpots), `Invalid diagramType '${q.diagramType}' on ${lab.id}`);

    if (q.mode === 'hotspot') {
      hotspotQuizCount++;
      assert.ok(
        validSpots.includes(q.targetHotspot),
        `Invalid targetHotspot '${q.targetHotspot}' for ${q.diagramType} on ${lab.id}`
      );
      assert.ok(
        diagramSrc.includes(`spotProps('${q.targetHotspot}'`),
        `Diagram2D.jsx missing clickable spotProps('${q.targetHotspot}') used by ${lab.id}`
      );
      assert.ok(q.defaultHint, `Missing defaultHint on hotspot quiz ${lab.id}`);
    } else if (q.mode === 'choice') {
      choiceQuizCount++;
      assert.ok(Array.isArray(q.options) && q.options.length >= 3, `Expected >=3 choices on ${lab.id}`);
      assert.ok(q.options.some((o) => o.id === q.correctId), `correctId not in options on ${lab.id}`);
      assert.ok(q.hint, `Missing coaching hint on choice quiz ${lab.id}`);
      const ordered = getOrderedOptions(q);
      correctSlots.add(ordered.findIndex((o) => o.id === q.correctId));
    } else {
      assert.fail(`Unknown quiz mode '${q.mode}' on ${lab.id}`);
    }
  }
  assert.ok(hotspotQuizCount >= 10, `Expected >=10 click-on-2D-diagram quizzes, got ${hotspotQuizCount}`);
  assert.ok(choiceQuizCount >= 20, `Expected >=20 visual choice quizzes, got ${choiceQuizCount}`);
  assert.equal(correctSlots.size, 3, `Expected shuffled answers across all 3 slots, got ${[...correctSlots]}`);

  // 3. Validate 3-question Role Sprint drill builder
  const dvTrack = CAREER_TRACKS.find((t) => t.id === 'dv-engineer');
  const drill = buildQuizDrill(dvTrack.labIds, new Set(['d1-l1']), 3);
  assert.equal(drill.length, 3);
  assert.ok(!drill.some((q) => q.labId === 'd1-l1'), 'Drill should prioritize unpassed quizzes first');

  // 4. Validate XP, Rank ladder & Foundry Stamps math
  const starter = computeCareerProfile({ trackId: 'ic-design' });
  assert.equal(starter.xp, 0);
  assert.equal(starter.rank.level, 1);
  assert.equal(starter.earnedStampCount, 0);

  const mid = computeCareerProfile({
    trackId: 'dv-engineer',
    completedLabIds: new Set(['d1-l1', 'd10-l1', 'd11-l2', 'd12-l1']),
    passedQuizIds: new Set(['d1-l1', 'd10-l1', 'd11-l2', 'd12-l1', 'd4-l1']),
    firstTryQuizIds: new Set(['d1-l1', 'd10-l1', 'd11-l2', 'd12-l1', 'd4-l1']),
    exploredHotspotIds: new Set(['mosfet:gate', 'mosfet:oxide']),
  });
  assert.ok(mid.stamps.find((s) => s.id === 'first-silicon')?.earned);
  assert.ok(mid.stamps.find((s) => s.id === 'sharp-eye')?.earned);
  assert.ok(mid.stamps.find((s) => s.id === 'dv-bug-hunter')?.earned);
  assert.ok(mid.rank.level >= 3, `Expected Rank >= 3, got ${mid.rank.title} (${mid.xp} XP)`);
  assert.equal(mid.firstTryAccuracy, 100);
  assert.equal(ENGINEER_RANKS.length, 6);
  assert.equal(FOUNDRY_STAMPS.length, 8);
});

if (process.exitCode) {
  console.error('\nSome engineering tests failed!');
  process.exit(1);
} else {
  console.log(`\nALL ${passed}/${passed} SILICA v5 CAREER & ENGINEERING TESTS PASSED!\n`);
}
