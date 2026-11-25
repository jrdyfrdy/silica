/**
 * SILICA v2 — 14-Day SkyWater 130nm (sky130) End-to-End Tapeout Bootcamp
 * 7 Career Modules · 28 Hands-On Interactive 3D Sign-Off Labs
 *
 * Every lab has authentic engineering tolerances, live spec meters, optional
 * on-demand Deep-Dive intuition, and exact real-world EDA tool commands.
 */

import {
  createBlankMask,
  createInverterMask,
  createLatchupBugMask,
  createNand2Mask,
} from './maskPresets.js';
import { RTL_TEMPLATES } from '../engine/sky130.js';

export const MODULES = [
  {
    id: 'm1',
    number: '01',
    days: 'Days 1–2',
    title: 'sky130 Device Physics & Sizing',
    workbench: 'mosfet',
    summary: 'Threshold inversion, pinch-off saturation, W/L aspect sizing, and PVT corners.',
  },
  {
    id: 'm2',
    number: '02',
    days: 'Days 3–4',
    title: 'CMOS Standard Cells & Power',
    workbench: 'cmos',
    summary: 'Complementary switching, PMOS/NMOS skew balancing, NAND vs NOR stack penalties.',
  },
  {
    id: 'm3',
    number: '03',
    days: 'Days 5–6',
    title: 'sky130A Mask Layout & DRC',
    workbench: 'fab',
    summary: 'Deep-UV photolithography, poly.8 endcaps, and fixing catastrophic CMOS Latch-Up.',
  },
  {
    id: 'm4',
    number: '04',
    days: 'Days 7–8',
    title: 'LVS Sign-Off & RC Parasitics',
    workbench: 'fab',
    summary: 'Layout-vs-Schematic topology matching, parasitic R/C extraction, and Magic .mag export.',
  },
  {
    id: 'm5',
    number: '05',
    days: 'Days 9–10',
    title: 'Verilog RTL & Cell Synthesis',
    workbench: 'rtl',
    summary: 'Synthesize real Verilog into sky130_fd_sc_hd cells, D-Flip-Flops, and cut logic depth.',
  },
  {
    id: 'm6',
    number: '06',
    days: 'Days 11–12',
    title: 'Static Timing Analysis (OpenSTA)',
    workbench: 'timing',
    summary: 'Close Setup & Hold slack across SS 100°C and FF -40°C corners via sizing and delay buffers.',
  },
  {
    id: 'm7',
    number: '07',
    days: 'Days 13–14',
    title: 'Physical Design, IR Drop & Tapeout',
    workbench: 'die',
    summary: 'Multi-layer copper stacks, Clock H-Trees, PDN IR drop closure, thermals, and GDSII tapeout.',
  },
];

export const LABS = [
  /* ===================== MODULE 1: DAYS 1–2 (MOSFET) ===================== */
  {
    id: 'd1-l1',
    day: 1,
    moduleId: 'm1',
    workbench: 'mosfet',
    title: 'Channel Inversion Threshold',
    duration: '10 min',
    prompt: 'Raise Gate Voltage above 0.85 V on sky130 nfet_01v8 to form the inversion channel and exit Cutoff.',
    setup: () => ({
      mosfet: { vGate: 0.2, vDrain: 1.0, polarity: 'nmos', widthNm: 650, lengthNm: 150, corner: 'tt' },
    }),
    specs: ({ state, mosfetPhys }) => [
      { label: `Region: ${mosfetPhys.region}`, ok: mosfetPhys.region !== 'Cutoff' },
      { label: `V_GS ${state.mosfet.vGate.toFixed(2)}V ≥ 0.85V`, ok: state.mosfet.polarity === 'nmos' && state.mosfet.vGate >= 0.85 },
    ],
    deepDive: {
      concept: 'A MOSFET gate sits on an insulating SiO₂ glass layer (~4.1 nm thick in SkyWater 130nm). Below threshold (V_th ≈ 0.55 V), the P-substrate blocks current. Above V_th, the vertical electric field pulls free electrons directly beneath the oxide, creating a thin conductive river.',
      equation: 'V_ov = V_GS − V_th   (Conduction begins when V_ov > 0)',
      industryNote: 'In real SkyWater 130nm (sky130_fd_pr__nfet_01v8), even at V_GS = 0 V tiny exponential subthreshold leakage still flows — multiplied across a billion transistors, leakage dominates standby battery drain.',
      edaCommand: 'ngspice mosfet_dc.spice   # .lib sky130.lib.spice tt',
    },
  },
  {
    id: 'd1-l2',
    day: 1,
    moduleId: 'm1',
    workbench: 'mosfet',
    title: 'Pinch-Off & Saturation Regime',
    duration: '12 min',
    prompt: 'Hold V_GS ≥ 1.35 V and sweep Drain Voltage past 1.10 V to enter Saturation and inspect channel pinch-off.',
    setup: () => ({
      mosfet: { vGate: 1.4, vDrain: 0.25, polarity: 'nmos', widthNm: 650, lengthNm: 150, corner: 'tt' },
    }),
    specs: ({ state, mosfetPhys }) => [
      { label: `Regime: ${mosfetPhys.region}`, ok: mosfetPhys.region === 'Saturation' },
      { label: `I_D ${mosfetPhys.ids_mA.toFixed(2)} mA ≥ 0.45 mA`, ok: mosfetPhys.ids_mA >= 0.45 },
      { label: `V_DS ${state.mosfet.vDrain.toFixed(2)}V ≥ 1.10V`, ok: state.mosfet.vDrain >= 1.1 },
    ],
    deepDive: {
      concept: 'When Drain voltage exceeds the gate overdrive (V_DS ≥ V_GS − V_th), the channel voltage near the drain drops below threshold and pinches off to a razor point. Electrons are swept across the high-field depletion gap at nearly constant current.',
      equation: 'I_D,sat = ½ · μ_n C_ox · (W/L) · (V_GS − V_th)² · (1 + λ V_DS)',
      industryNote: 'Analog designers keep transistors in Saturation so they behave as voltage-controlled current sources (amplifiers), while digital gates sweep rapidly from Saturation through Linear every clock edge.',
      edaCommand: 'ngspice> plot -i(vds) vs v(drain)   # Inspect I-V saturation knee',
    },
  },
  {
    id: 'd2-l1',
    day: 2,
    moduleId: 'm1',
    workbench: 'mosfet',
    title: 'W/L Sizing & Drive Current',
    duration: '15 min',
    prompt: 'Keep L = 150 nm (sky130 minimum) and widen channel W until I_D ≥ 1.60 mA at V_GS = 1.40 V.',
    setup: () => ({
      mosfet: { vGate: 1.4, vDrain: 1.4, polarity: 'nmos', widthNm: 420, lengthNm: 150, corner: 'tt' },
    }),
    specs: ({ state, mosfetPhys }) => [
      { label: `L = ${state.mosfet.lengthNm} nm (150nm min)`, ok: state.mosfet.lengthNm <= 160 },
      { label: `I_D ${mosfetPhys.ids_mA.toFixed(2)} mA ≥ 1.60 mA`, ok: mosfetPhys.ids_mA >= 1.6 },
    ],
    deepDive: {
      concept: 'Transistor drive current scales directly with W/L (Width divided by Gate Length). Digital standard cells keep L at the foundry minimum (150 nm in sky130) for maximum speed, and scale W wider when a gate needs to drive heavy wire capacitance.',
      equation: 'I_D ∝ W / L   |   C_gate = W · L · C_ox',
      industryNote: 'There is no free lunch: doubling W doubles drive current I_D, but also doubles input gate capacitance C_gate — slowing down whichever gate drives you! Toggle the EDA drawer to inspect your live W/L in ngspice.',
      edaCommand: 'XM1 d g s 0 sky130_fd_pr__nfet_01v8 W=1.60u L=0.15u',
    },
  },
  {
    id: 'd2-l2',
    day: 2,
    moduleId: 'm1',
    workbench: 'mosfet',
    title: 'PMOS Mobility & PVT Corners',
    duration: '15 min',
    prompt: 'Switch to PMOS (pfet_01v8), test the worst-case Slow-Hot corner (SS · 100°C), and size W ≥ 1500 nm to recover I_D ≥ 0.45 mA.',
    setup: () => ({
      mosfet: { vGate: 0.15, vDrain: 0.2, polarity: 'pmos', widthNm: 650, lengthNm: 150, corner: 'tt' },
    }),
    specs: ({ state, mosfetPhys }) => [
      { label: `Polarity: ${state.mosfet.polarity.toUpperCase()}`, ok: state.mosfet.polarity === 'pmos' },
      { label: `Corner: ${state.mosfet.corner.toUpperCase()}`, ok: state.mosfet.corner === 'ss' },
      { label: `I_D ${mosfetPhys.ids_mA.toFixed(2)} mA ≥ 0.45 mA`, ok: mosfetPhys.ids_mA >= 0.45 },
    ],
    deepDive: {
      concept: 'Holes in PMOS travel ~2.5× slower through the silicon lattice than electrons in NMOS. Even worse, chips must work across Process, Voltage, and Temperature (PVT) extremes: at Slow-Slow, 100°C, 1.60 V, lattice vibrations scatter carriers and slash current by ~35%.',
      equation: 'SS Corner (100°C, 1.60V) → Worst Setup   |   FF Corner (-40°C, 1.95V) → Worst Hold',
      industryNote: 'Every real foundry tapeout signs off across PVT corners (tt_025C_1v80, ss_100C_1v60, ff_n40C_1v95). Never trust a circuit simulated only at room temperature!',
      edaCommand: '.lib "sky130_fd_pr/models/sky130.lib.spice" ss   # .temp 100',
    },
  },

  /* ===================== MODULE 2: DAYS 3–4 (CMOS) ===================== */
  {
    id: 'd3-l1',
    day: 3,
    moduleId: 'm2',
    workbench: 'cmos',
    title: 'Zero-Static-Power Inverter',
    duration: '10 min',
    prompt: 'Toggle Input A HIGH (1) in Inverter mode and enable Slow-Mo (0.2×) to inspect the complementary cutoff.',
    setup: () => ({
      cmos: { gateType: 'inv', inputA: 0, inputB: 0, slowMo: false, wpNm: 420, wnNm: 420, loadFf: 25, corner: 'tt' },
    }),
    specs: ({ state, cmosSolved }) => [
      { label: `Inverter OUT = ${cmosSolved.output}`, ok: state.cmos.gateType === 'inv' && state.cmos.inputA === 1 },
      { label: `Slow-Mo Inspect`, ok: state.cmos.slowMo === true },
    ],
    deepDive: {
      concept: 'Complementary MOS pairs a PMOS pull-up network to VDD with an NMOS pull-down network to GND. Whenever Input A settles to 0 or 1, one network is completely OFF — blocking DC short-circuit current and keeping static power near picowatts.',
      equation: 'E_switch = C_load · V_DD²   |   P_static ≈ I_leak · V_DD',
      industryNote: 'Only during the nanosecond transition does energy rush from VDD to charge output capacitance (or drain it to GND). This invention enabled modern billion-transistor mobile processors.',
      edaCommand: 'sky130_fd_sc_hd__inv_1  # Standard 1x high-density inverter',
    },
  },
  {
    id: 'd3-l2',
    day: 3,
    moduleId: 'm2',
    workbench: 'cmos',
    title: 'Balance Rise & Fall Skew (sky130)',
    duration: '15 min',
    prompt: 'Starting from equal 420nm FETs, widen PMOS W_p until rise/fall skew ≤ 1.12× (notice PMOS grows ~2.5× wider in 3D!).',
    setup: () => ({
      cmos: { gateType: 'inv', inputA: 0, inputB: 0, slowMo: false, wpNm: 420, wnNm: 420, loadFf: 30, corner: 'tt' },
    }),
    specs: ({ cmosSolved }) => [
      { label: `Skew ${cmosSolved.skewRatio.toFixed(2)}× ≤ 1.12×`, ok: cmosSolved.skewRatio <= 1.12 },
      { label: `V_M ${cmosSolved.vMid.toFixed(2)}V ≈ 0.90V`, ok: Math.abs(cmosSolved.vMid - 0.9) <= 0.08 },
    ],
    deepDive: {
      concept: 'Because PMOS hole mobility is ~2.5× lower than NMOS electron mobility, an equal-width inverter rises 2.5× slower than it falls and shifts the switching threshold V_M well below VDD/2, hurting noise margins.',
      equation: 'W_p / W_n ≈ μ_n / μ_p ≈ 2.4–2.6   (for symmetric sky130 inverter)',
      industryNote: 'Open any real sky130_fd_sc_hd__inv_1 layout in Magic or KLayout and you will immediately notice the upper P+ diffusion strip is ~2.4× taller than the lower N+ strip — exactly what you just sized!',
      edaCommand: 'XMP1 out in vdd vdd pfet_01v8 W=1.00u  |  XMN1 out in gnd gnd nfet_01v8 W=0.42u',
    },
  },
  {
    id: 'd4-l1',
    day: 4,
    moduleId: 'm2',
    workbench: 'cmos',
    title: 'Why Industry Loves NAND Over NOR',
    duration: '15 min',
    prompt: 'Switch to NAND2, set A=1 & B=1 to pull OUT low, and balance Skew ≤ 1.15× under a 35 fF load.',
    setup: () => ({
      cmos: { gateType: 'nand', inputA: 0, inputB: 1, slowMo: false, wpNm: 1400, wnNm: 420, loadFf: 35, corner: 'tt' },
    }),
    specs: ({ state, cmosSolved }) => [
      { label: `NAND2 (1,1) → OUT ${cmosSolved.output}`, ok: state.cmos.gateType === 'nand' && state.cmos.inputA === 1 && state.cmos.inputB === 1 },
      { label: `Skew ${cmosSolved.skewRatio.toFixed(2)}× ≤ 1.15×`, ok: cmosSolved.skewRatio <= 1.15 },
    ],
    deepDive: {
      concept: 'In a 2-input NAND, two fast NMOS transistors stand in series (doubling pull-down resistance), while slow PMOS stand in parallel. That brings pull-up and pull-down strength closer together (~1.3× W_p/W_n)! In a NOR2, slow PMOS stand in series, forcing huge ~5× PMOS widths.',
      equation: 'Logical Effort: g(INV) = 1   |   g(NAND2) = 4/3   |   g(NOR2) = 5/3',
      industryNote: 'Because NAND gates have lower logical effort and far smaller silicon area than NOR gates, synthesis tools (Yosys/Design Compiler) prefer NAND-heavy netlists whenever timing is tight.',
      edaCommand: 'sky130_fd_sc_hd__nand2_1  # Preferred universal CMOS building block',
    },
  },
  {
    id: 'd4-l2',
    day: 4,
    moduleId: 'm2',
    workbench: 'cmos',
    title: 'Heavy Fanout Load & Upsizing',
    duration: '15 min',
    prompt: 'Under a heavy 80 fF wire load on an Inverter, size W_p & W_n to hit average delay t_p ≤ 125 ps while keeping Skew ≤ 1.20×.',
    setup: () => ({
      cmos: { gateType: 'inv', inputA: 0, inputB: 0, slowMo: false, wpNm: 840, wnNm: 420, loadFf: 80, corner: 'tt' },
    }),
    specs: ({ cmosSolved }) => [
      { label: `Avg t_p ${Math.round(cmosSolved.tpAvg_ps)} ps ≤ 125 ps`, ok: cmosSolved.tpAvg_ps <= 125 },
      { label: `Skew ${cmosSolved.skewRatio.toFixed(2)}× ≤ 1.20×`, ok: cmosSolved.skewRatio <= 1.2 },
    ],
    deepDive: {
      concept: 'Long copper wires across a chip carry tens of femtofarads of parasitic capacitance. A minimum-sized x1 gate chokes trying to charge 80 fF; upsizing both PMOS and NMOS (creating an inv_2 or inv_4 high-drive cell) cuts RC delay proportionally.',
      equation: 't_p ≈ 0.69 · R_on · (C_self + C_load)   where R_on ∝ 1 / W',
      industryNote: 'Standard cell libraries ship every logic gate in drive-strength families (_1, _2, _4, _8, _16) so physical design tools can swap in stronger cells on high-fanout nets.',
      edaCommand: 'sky130_fd_sc_hd__inv_4  # High-drive 4x inverter for heavy fanout',
    },
  },

  /* ===================== MODULE 3: DAYS 5–6 (LAYOUT & DRC) ===================== */
  {
    id: 'd5-l1',
    day: 5,
    moduleId: 'm3',
    workbench: 'fab',
    title: 'Deep-UV Photolithography Optics',
    duration: '12 min',
    prompt: 'Step Fabrication to Stage 3 (UV Litho) to expose the sky130 quartz reticle, then advance to Stage 6 (met1) to power up.',
    setup: () => ({
      fab: { step: 0, presetId: 'inv', grid: createInverterMask(), editedOrSwitched: false },
    }),
    specs: ({ state }) => [
      { label: `Stage ${state.fab.step + 1}/6 (reach met1)`, ok: state.fab.step >= 5 },
    ],
    deepDive: {
      concept: 'Chips are built bottom-up through dozens of photolithography masks. Ultraviolet light passes through a chrome-on-quartz reticle onto light-sensitive photoresist, defining where ions implant wells, where polysilicon gates etch, and where tungsten contacts and copper tracks deposit.',
      equation: 'Resolution R = k₁ · λ / NA   (Rayleigh diffraction limit)',
      industryNote: 'SkyWater 130nm uses 248 nm KrF / 193 nm ArF DUV lithography across ~30 mask layers, while cutting-edge 3 nm nodes use 13.5 nm Extreme Ultraviolet (EUV) plasma mirrors.',
      edaCommand: 'magic -T sky130A inverter.mag   # Inspect physical sky130A mask layers',
    },
  },
  {
    id: 'd5-l2',
    day: 5,
    moduleId: 'm3',
    workbench: 'fab',
    title: 'Self-Aligned Transistor Birth',
    duration: '15 min',
    prompt: 'Open Edit Mask on Blank Wafer and paint P+ Active inside N-Well, N+ Active below, and a Poly stripe crossing both (with ≥ 1-cell endcap!).',
    setup: () => ({
      fab: { step: 3, presetId: 'blank', grid: createBlankMask(), editedOrSwitched: false },
    }),
    specs: ({ maskAnalysis }) => [
      { label: `Extracted: ${maskAnalysis.pmosCount} PMOS · ${maskAnalysis.nmosCount} NMOS`, ok: maskAnalysis.pmosCount >= 1 && maskAnalysis.nmosCount >= 1 },
      { label: `No poly.8 / nwell.5 errors`, ok: !maskAnalysis.drcIssues.some((i) => i.code === 'poly.8' || i.code === 'nwell.5' || i.code === 'difftap.short') },
    ],
    deepDive: {
      concept: 'You never draw a "transistor box" in IC layout! Instead, wherever a Polysilicon mask crosses an Active Diffusion region, the gate itself blocks subsequent source/drain ion implantation — automatically self-aligning the transistor channel beneath the gate.',
      equation: 'sky130 poly.8 Rule: Poly must extend ≥ 130 nm beyond Active edge',
      industryNote: 'If polysilicon stops flush with diffusion, tiny lithography misalignment leaves a permanent resistive short between Source and Drain — killing the chip. That is why every PDK enforces poly endcap extension.',
      edaCommand: 'magic> drc why   # Highlights poly.8 endcap or nwell.5 violations',
    },
  },
  {
    id: 'd6-l1',
    day: 6,
    moduleId: 'm3',
    workbench: 'fab',
    title: 'Prevent Catastrophic CMOS Latch-Up',
    duration: '18 min',
    prompt: 'This broken sky130 Inverter has a poly.8 endcap bug AND missing well/substrate taps! Open Edit Mask and fix all DRC errors.',
    setup: () => ({
      fab: { step: 5, presetId: 'latchup_bug', grid: createLatchupBugMask(), editedOrSwitched: false },
    }),
    specs: ({ maskAnalysis }) => [
      { label: `N-Well & P-Sub Taps`, ok: maskAnalysis.hasNtap && maskAnalysis.hasPtap },
      { label: `sky130 DRC: ${maskAnalysis.drcIssues.length} issues`, ok: maskAnalysis.drcClean },
    ],
    deepDive: {
      concept: 'Adjacent P+ and N+ regions in an N-Well and P-Substrate accidentally form parasitic NPN and PNP bipolar transistors wired as a thyristor (SCR). Without low-resistance well taps (ntap to VDD, ptap to GND), a voltage spike triggers Latch-Up — shorting VDD straight to GND until the silicon melts!',
      equation: 'Fix: Place Tap (ntap inside nwell + ptap in psub) + extend Poly past row 2 → row 1',
      industryNote: 'In OpenLane sky130 flows, dedicated tap-cell filler strips (sky130_fd_sc_hd__tapvpwrvgnd_1) are automatically placed every ~14 µm across every standard-cell row solely to guarantee Latch-Up immunity.',
      edaCommand: 'magic> drc check ; drc count total   # Must equal 0 for foundry tapeout',
    },
  },
  {
    id: 'd6-l2',
    day: 6,
    moduleId: 'm3',
    workbench: 'fab',
    title: 'Multi-Finger Compact NAND2 Layout',
    duration: '15 min',
    prompt: 'Load or build a DRC-clean 2-input NAND2 layout (2 PMOS + 2 NMOS + latch-up taps) and fabricate through Stage 6 (met1).',
    setup: () => ({
      fab: { step: 2, presetId: 'inv', grid: createInverterMask(), editedOrSwitched: false },
    }),
    specs: ({ state, maskAnalysis }) => [
      { label: `2 PMOS · 2 NMOS`, ok: maskAnalysis.pmosCount === 2 && maskAnalysis.nmosCount === 2 },
      { label: `sky130 DRC Clean`, ok: maskAnalysis.drcClean },
      { label: `Fabricated (met1)`, ok: state.fab.step >= 5 },
    ],
    deepDive: {
      concept: 'Real VLSI layout engineers share diffusion islands between adjacent transistors (Euler-path stick diagrams) to cut area and parasitic drain capacitance in half. Notice how the NAND2 shares one continuous P+ strip and one N+ strip crossed by two parallel Poly gates.',
      equation: 'Shared diffusion reduces C_drain by ~45% vs isolated transistors',
      industryNote: 'Every standard cell in sky130_fd_sc_hd uses Euler-path diffusion sharing with aligned vertical poly tracks so routing grids remain crisp and compact.',
      edaCommand: 'klayout -e nand2.gds -l sky130A.lyp   # Foundry GDSII inspection',
    },
  },

  /* ===================== MODULE 4: DAYS 7–8 (LVS & PARASITICS) ===================== */
  {
    id: 'd7-l1',
    day: 7,
    moduleId: 'm4',
    workbench: 'fab',
    title: 'Layout vs Schematic (LVS) Sign-Off',
    duration: '15 min',
    prompt: 'Open the EDA Workbench drawer in Layout mode, inspect the LVS netlist check on the broken DRC Lab, then repair it to pass BOTH DRC & LVS.',
    setup: () => ({
      fab: { step: 5, presetId: 'latchup_bug', grid: createLatchupBugMask(), editedOrSwitched: false },
    }),
    specs: ({ maskAnalysis }) => [
      { label: `DRC Clean`, ok: maskAnalysis.drcClean },
      { label: `LVS: ${maskAnalysis.lvs.match ? 'MATCH' : 'MISMATCH'}`, ok: maskAnalysis.lvs.match },
    ],
    deepDive: {
      concept: 'Passing DRC only proves your shapes can be manufactured — it does NOT prove you built the right circuit! LVS (Layout vs Schematic) extracts every transistor and wire from your GDS mask and proves graph isomorphism against your golden SPICE/Verilog netlist.',
      equation: 'Foundry Physical Verification = DRC (Manufacturable) + LVS (Correct Circuit)',
      industryNote: 'Netgen is the open-source LVS engine used in every SkyWater 130nm / OpenLane tapeout. A single swapped pin, missing bulk tap, or extra transistor fails LVS sign-off.',
      edaCommand: 'netgen -batch lvs "layout.spice inv" "schematic.spice inv" sky130A_setup.tcl',
    },
  },
  {
    id: 'd7-l2',
    day: 7,
    moduleId: 'm4',
    workbench: 'fab',
    title: '6T/4T SRAM Cross-Coupled Cell',
    duration: '15 min',
    prompt: 'Load the SRAM 4T Latch preset, verify DRC + LVS Clean, and inspect the cross-coupled Metal 1 storage feedback in 3D (try Slice!).',
    setup: () => ({
      fab: { step: 5, presetId: 'inv', grid: createInverterMask(), editedOrSwitched: false },
    }),
    specs: ({ state, maskAnalysis }) => [
      { label: `Preset: SRAM 4T`, ok: state.fab.presetId === 'sram' },
      { label: `DRC + LVS Clean`, ok: maskAnalysis.drcClean && maskAnalysis.lvs.match },
    ],
    deepDive: {
      concept: 'Static RAM stores a bit using two back-to-back cross-coupled inverters where Q drives Q_bar and Q_bar drives Q. Unlike DRAM, SRAM needs no refresh cycles and switches in picoseconds — making it the engine of L1/L2 CPU caches.',
      equation: 'SRAM Bitcell = 2 Cross-Coupled Inverters + 2 Pass-Gate Access FETs (6T)',
      industryNote: 'Modern AI accelerators and CPUs dedicate 40%–65% of their entire silicon die area to ultra-dense SRAM arrays (such as OpenRAM on SkyWater 130nm).',
      edaCommand: 'python3 openram.py sky130_sram_1kbyte_1rw1r_32x256_8.py',
    },
  },
  {
    id: 'd8-l1',
    day: 8,
    moduleId: 'm4',
    workbench: 'fab',
    title: 'Parasitic RC Extraction (PEX)',
    duration: '15 min',
    prompt: 'Inspect extracted R_poly, R_metal, and C_gate in the EDA drawer, and build a DRC-clean Inverter keeping R_poly ≤ 320 Ω.',
    setup: () => ({
      fab: { step: 5, presetId: 'inv', grid: createInverterMask(), editedOrSwitched: false },
    }),
    specs: ({ maskAnalysis }) => [
      { label: `R_poly ${maskAnalysis.parasitics.rPoly_ohm} Ω ≤ 320 Ω`, ok: maskAnalysis.parasitics.rPoly_ohm <= 320 },
      { label: `DRC + LVS Clean`, ok: maskAnalysis.drcClean && maskAnalysis.lvs.match },
    ],
    deepDive: {
      concept: 'Polysilicon has ~380× higher sheet resistance (48 Ω/sq in sky130) than Metal 1 (0.125 Ω/sq)! Routing long signals in polysilicon adds huge RC delay. Good layout engineers keep poly strictly for short vertical gates and jump up through tungsten licon contacts into Metal 1 immediately.',
      equation: 'sky130 Sheet R: Poly ≈ 48 Ω/sq  >>  li1 ≈ 12.8 Ω/sq  >>  met1 ≈ 0.125 Ω/sq',
      industryNote: 'Post-layout SPICE simulation with extracted parasitics (PEX via Magic ext2spice cthresh 0) often slows circuits down 15%–35% compared to ideal pre-layout schematics!',
      edaCommand: 'magic> extract all ; ext2spice lvs ; ext2spice cthresh 0 ; ext2spice',
    },
  },
  {
    id: 'd8-l2',
    day: 8,
    moduleId: 'm4',
    workbench: 'fab',
    title: 'Export Real Magic VLSI (.mag) Layout',
    duration: '10 min',
    prompt: 'Open the EDA Workbench drawer in Layout mode and inspect or download your authentic sky130A Magic (.mag) file.',
    setup: () => ({
      fab: { step: 5, presetId: 'nand2', grid: createNand2Mask(), editedOrSwitched: false },
    }),
    specs: ({ state, maskAnalysis }) => [
      { label: `DRC Clean`, ok: maskAnalysis.drcClean },
      { label: `EDA / Export Inspected`, ok: state.edaInspected.has('fab') },
    ],
    deepDive: {
      concept: 'Every coordinate you painted on SILICA’s 150 nm pitch grid maps cleanly to real Magic VLSI sky130A rectangles (`<< nwell >>`, `<< pdiffusion >>`, `<< polysilicon >>`, `<< metal1 >>`). You can open exported .mag files directly in Magic VLSI!',
      equation: '1 SILICA Grid Cell = 150 nm = 15 Magic lambda units (sky130A)',
      industryNote: 'Real open-source chip tapeouts (Tiny Tapeout & Efabless MPW) convert .mag layouts straight to foundry GDSII via `magic -dnull -noconsole -T sky130A` -> `gds write`.',
      edaCommand: 'magic -T sky130A silica_sky130_cell.mag   # Open your exported layout!',
    },
  },

  /* ===================== MODULE 5: DAYS 9–10 (VERILOG RTL & SYNTHESIS) ===================== */
  {
    id: 'd9-l1',
    day: 9,
    moduleId: 'm5',
    workbench: 'rtl',
    title: 'Combinational Verilog → sky130 Gates',
    duration: '12 min',
    prompt: 'In the Half-Adder RTL scene, set inputs A=1 and B=1 to watch carry=1 fire across the synthesized sky130_fd_sc_hd__and2_1 cell.',
    setup: () => ({
      rtl: {
        templateId: 'half_adder',
        code: RTL_TEMPLATES.half_adder.code,
        inputs: { a: 0, b: 0, c: 1, sel: 0 },
        regState: {},
        clockTick: 0,
      },
    }),
    specs: ({ state, rtlSynth }) => [
      { label: `Synthesis OK (${rtlSynth.gateCount} cells)`, ok: rtlSynth.ok && rtlSynth.gateCount >= 2 },
      { label: `A=1, B=1 → sum=0, carry=1`, ok: state.rtl.inputs.a === 1 && state.rtl.inputs.b === 1 && rtlSynth.outputs.carry === 1 && rtlSynth.outputs.sum === 0 },
    ],
    deepDive: {
      concept: 'Instead of drawing millions of transistors by hand, digital engineers describe behavior in Verilog RTL (Register Transfer Level). A synthesizer like Yosys compiles `assign sum = a ^ b` straight into pre-characterized standard cells (`sky130_fd_sc_hd__xor2_1`).',
      equation: 'Half-Adder:  SUM = A ⊕ B   |   CARRY = A · B',
      industryNote: 'Every standard cell in a synthesized row shares exact vertical height (2.72 µm in sky130_fd_sc_hd) so VDD and GND copper rails abut seamlessly across the entire chip.',
      edaCommand: 'yosys -p "read_verilog half_adder.v; synth; abc -liberty sky130_fd_sc_hd__tt_025C_1v80.lib"',
    },
  },
  {
    id: 'd9-l2',
    day: 9,
    moduleId: 'm5',
    workbench: 'rtl',
    title: 'Multiplexers & Conditional Steering',
    duration: '12 min',
    prompt: 'Switch to 2:1 Mux & Gate, set A=0, B=1, SEL=1, and verify the sky130_fd_sc_hd__mux2_1 routes B cleanly to OUT.',
    setup: () => ({
      rtl: {
        templateId: 'mux2_priority',
        code: RTL_TEMPLATES.mux2_priority.code,
        inputs: { a: 0, b: 1, c: 0, sel: 0 },
        regState: {},
        clockTick: 0,
      },
    }),
    specs: ({ state, rtlSynth }) => [
      { label: `SEL=1 · B=1 → out=${rtlSynth.outputs.out ?? '-'}`, ok: state.rtl.inputs.sel === 1 && state.rtl.inputs.b === 1 && rtlSynth.outputs.out === 1 },
      { label: `Synthesized MUX2 cell`, ok: rtlSynth.cells.some((c) => c.op === 'MUX') },
    ],
    deepDive: {
      concept: 'Verilog’s ternary operator (`sel ? b : a`) synthesizes directly into a hardware Multiplexer (`sky130_fd_sc_hd__mux2_1`). Multiplexers are the switches that steer operands inside every CPU ALU, cache way selector, and branch predictor.',
      equation: 'OUT = (SEL · B) + (~SEL · A)',
      industryNote: 'Always assign every branch of a combinational `if/case` or ternary in Verilog! Missing an `else` accidentally infers an unwanted transparent latch — one of the most common junior RTL bugs.',
      edaCommand: 'verilator --lint-only -Wall mux_unit.v   # Catch unintended latches early',
    },
  },
  {
    id: 'd10-l1',
    day: 10,
    moduleId: 'm5',
    workbench: 'rtl',
    title: 'Synchronous D-Flip-Flops (posedge clk)',
    duration: '15 min',
    prompt: 'Load Registered ALU, set A=1, B=1, SEL=0 so comb_y=1, then press Pulse CLK to latch 1 into the 3D sky130_fd_sc_hd__dfxtp_1 register.',
    setup: () => ({
      rtl: {
        templateId: 'pipelined_alu',
        code: RTL_TEMPLATES.pipelined_alu.code,
        inputs: { a: 1, b: 0, c: 0, sel: 0 },
        regState: { q_out: 0 },
        clockTick: 0,
      },
    }),
    specs: ({ state, rtlSynth }) => [
      { label: `Clocked D-FF Present`, ok: rtlSynth.hasSequential },
      { label: `Latched q_out = ${state.rtl.regState.q_out ? 1 : 0}`, ok: state.rtl.clockTick >= 1 && state.rtl.regState.q_out === 1 },
    ],
    deepDive: {
      concept: 'Combinational logic ripples with temporary glitches as inputs change. Placing an edge-triggered D-Flip-Flop (`always @(posedge clk) q <= d;`) creates a synchronous barrier: `q_out` ONLY updates cleanly at the rising clock edge!',
      equation: 'Non-blocking `<=` for sequential registers   |   Blocking `=` / `assign` for combinational logic',
      industryNote: 'Pipelining inserts D-Flip-Flops halfway through long datapaths, cutting critical path delay in half and doubling maximum clock frequency (GHz) — the foundation of every modern processor.',
      edaCommand: 'always @(posedge clk) q_out <= comb_y;  // Maps to sky130_fd_sc_hd__dfxtp_1',
    },
  },
  {
    id: 'd10-l2',
    day: 10,
    moduleId: 'm5',
    workbench: 'rtl',
    title: 'RTL Optimization: Cut Logic Depth',
    duration: '18 min',
    prompt: 'Open the EDA Workbench (Verilog Editor) on Optimize Depth and simplify `assign y = ((a & b) | (a & ~b)) & c;` to `assign y = a & c;` so Max Depth ≤ 1!',
    setup: () => ({
      rtl: {
        templateId: 'deep_chain_opt',
        code: RTL_TEMPLATES.deep_chain_opt.code,
        inputs: { a: 1, b: 0, c: 1, sel: 0 },
        regState: {},
        clockTick: 0,
      },
    }),
    specs: ({ rtlSynth }) => [
      { label: `Valid Verilog`, ok: rtlSynth.ok },
      { label: `Logic Depth ${rtlSynth.maxDepth} ≤ 1`, ok: rtlSynth.ok && rtlSynth.maxDepth <= 1 },
      { label: `Output y = 1 (for A=1, C=1)`, ok: rtlSynth.outputs.y === 1 },
    ],
    deepDive: {
      concept: 'Boolean algebra directly translates to silicon area, power, and clock speed! By De Morgan & Absorption (`(A·B) + (A·~B) = A`), you eliminate 3 redundant logic levels — watching 4 physical columns of sky130 gates collapse into a single ultra-fast `and2_1` cell.',
      equation: '((A · B) | (A · ~B)) & C  ≡  A & C   (Depth 4 → Depth 1)',
      industryNote: 'While synthesis tools optimize simple algebra, architectural RTL choices (like balanced adder trees vs deep ripple chains) determine whether a chip closes timing at 1 GHz or fails completely.',
      edaCommand: 'yosys> stat -liberty sky130_fd_sc_hd__tt_025C_1v80.lib   # Check area & gate count',
    },
  },

  /* ===================== MODULE 6: DAYS 11–12 (OPENSTA TIMING) ===================== */
  {
    id: 'd11-l1',
    day: 11,
    moduleId: 'm6',
    workbench: 'timing',
    title: 'Diagnose a Setup Timing Violation',
    duration: '12 min',
    prompt: 'Watch the cyan Data Wave arrive LATE behind the gold Clock at SS 100°C! Open EDA to read the OpenSTA report, then upsize gates (x1 → x2/x4) to close Setup Slack ≥ 0 ps.',
    setup: () => ({
      timing: {
        clockPeriodPs: 1450,
        clockSkewPs: 0,
        drives: [1, 1, 1, 1],
        holdBuffers: 0,
        fastPathMode: false,
        corner: 'ss',
      },
    }),
    specs: ({ timingSolved }) => [
      { label: `Setup Slack ${timingSolved.setupSlackPs >= 0 ? '+' : ''}${timingSolved.setupSlackPs} ps`, ok: timingSolved.setupMet },
      { label: `Corner: SS 100°C`, ok: timingSolved.corner.id === 'ss' },
    ],
    deepDive: {
      concept: 'Data launched from FF_launch must pass through every combinational gate and arrive at FF_capture at least `t_setup` BEFORE the next clock edge. When arrival exceeds required time, Setup Slack goes negative (WNS < 0) and the chip corrupts data!',
      equation: 'Setup Slack = (T_clk + t_skew − t_setup) − (t_clk_q + t_comb_max) ≥ 0',
      industryNote: 'Upsizing bottleneck standard cells (`nand2_1 → nand2_2 / _4`) lowers gate delay without slowing down your clock frequency — the #1 daily ECO technique of Physical Design engineers.',
      edaCommand: 'sta> report_checks -path_delay max -fields {slew cap input_pins}',
    },
  },
  {
    id: 'd11-l2',
    day: 11,
    moduleId: 'm6',
    workbench: 'timing',
    title: 'Area-Aware Timing Closure',
    duration: '15 min',
    prompt: 'Close Setup Slack ≥ 0 ps at T_clk = 1380 ps (SS 100°C) WITHOUT over-sizing everything — keep total path area ≤ 102 µm²!',
    setup: () => ({
      timing: {
        clockPeriodPs: 1380,
        clockSkewPs: 0,
        drives: [1, 1, 1, 1],
        holdBuffers: 0,
        fastPathMode: false,
        corner: 'ss',
      },
    }),
    specs: ({ timingSolved }) => [
      { label: `SS Setup ≥ 0 ps (${timingSolved.multiCorner.ssSetupSlackPs} ps)`, ok: timingSolved.multiCorner.ssSetupMet },
      { label: `Area ${timingSolved.totalAreaUm2.toFixed(1)} µm² ≤ 102 µm²`, ok: timingSolved.totalAreaUm2 <= 102 },
    ],
    deepDive: {
      concept: 'Blindly resizing every gate to x4 wastes massive silicon area and leakage power. Smart timing engineers target the slowest stages first (here XOR2 and OR2) using x2 cells, hitting positive slack with minimal silicon overhead.',
      equation: 'Trade-off: x4 cell is ~1.85× faster than x1, but costs ~2.85× area & power',
      industryNote: 'In industry PnR flows (OpenROAD / Innovus / ICC2), automated `repair_timing` loops carefully weigh delay gain per unit area (µm²) to avoid routing congestion.',
      edaCommand: 'openroad> repair_timing -setup -setup_margin 0.05',
    },
  },
  {
    id: 'd12-l1',
    day: 12,
    moduleId: 'm6',
    workbench: 'timing',
    title: 'Catch & Fix a Hold Violation (FF -40°C)',
    duration: '15 min',
    prompt: 'On a fast path at FF -40°C with +180 ps clock skew, data races through TOO FAST and corrupts FF_capture! Insert Hold Delay Buffers (dlygate) until Hold Slack ≥ 0 ps.',
    setup: () => ({
      timing: {
        clockPeriodPs: 1350,
        clockSkewPs: 180,
        drives: [2, 2, 2, 2],
        holdBuffers: 0,
        fastPathMode: true,
        corner: 'ff',
      },
    }),
    specs: ({ timingSolved }) => [
      { label: `Hold Slack ${timingSolved.holdSlackPs >= 0 ? '+' : ''}${timingSolved.holdSlackPs} ps`, ok: timingSolved.holdMet },
      { label: `Hold Buffers Inserted (${timingSolved.holdBuffers})`, ok: timingSolved.holdBuffers >= 1 },
    ],
    deepDive: {
      concept: 'Hold time violations are deadlier than Setup violations! You can always salvage a Setup bug by lowering your clock speed — but Hold does NOT depend on clock period T_clk at all! If data shoots through too fast under cold/fast FF conditions, the chip is bricked at every frequency.',
      equation: 'Hold Slack = (t_clk_q_min + t_comb_min) − (t_skew + t_hold) ≥ 0   (Independent of T_clk!)',
      industryNote: 'Foundry tapeouts NEVER waive a single picosecond of Hold violation. Engineers deliberately insert slow `sky130_fd_sc_hd__dlygate4sd3_1` delay cells to pad fast paths safely.',
      edaCommand: 'sta> report_checks -path_delay min   # Must be >= 0 ps at FF -40°C!',
    },
  },
  {
    id: 'd12-l2',
    day: 12,
    moduleId: 'm6',
    workbench: 'timing',
    title: 'Multi-Corner Sign-Off (SS + FF)',
    duration: '18 min',
    prompt: 'Balance gate sizing, skew, and buffers at T_clk = 1350 ps so BOTH SS 100°C Setup AND FF -40°C Hold pass simultaneously!',
    setup: () => ({
      timing: {
        clockPeriodPs: 1350,
        clockSkewPs: 140,
        drives: [1, 1, 1, 1],
        holdBuffers: 0,
        fastPathMode: false,
        corner: 'ss',
      },
    }),
    specs: ({ timingSolved }) => [
      { label: `SS Setup ${timingSolved.multiCorner.ssSetupSlackPs >= 0 ? '+' : ''}${timingSolved.multiCorner.ssSetupSlackPs} ps`, ok: timingSolved.multiCorner.ssSetupMet },
      { label: `FF Hold ${timingSolved.multiCorner.ffHoldSlackPs >= 0 ? '+' : ''}${timingSolved.multiCorner.ffHoldSlackPs} ps`, ok: timingSolved.multiCorner.ffHoldMet },
    ],
    deepDive: {
      concept: 'Real sign-off is a balancing act across opposite physical extremes: fixing Setup at Slow/Hot (SS 100°C) makes paths faster, which can accidentally break Hold at Fast/Cold (FF -40°C) — while adding Hold buffers eats into Setup margin!',
      equation: 'Tapeout Timing Clean ⇔ (WNS_setup@SS ≥ 0)  ∧  (WNS_hold@FF ≥ 0)',
      industryNote: 'Open the EDA Workbench drawer to inspect and download your `.sdc` Synopsys Design Constraints file — the exact constraint format consumed by OpenSTA and OpenLane.',
      edaCommand: 'openroad> repair_timing -setup ; repair_timing -hold ; report_wns',
    },
  },

  /* ===================== MODULE 7: DAYS 13–14 (PHYSICAL DESIGN & TAPEOUT) ===================== */
  {
    id: 'd13-l1',
    day: 13,
    moduleId: 'm7',
    workbench: 'die',
    title: 'Metal Stack & Clock H-Tree',
    duration: '12 min',
    prompt: 'Explode the processor metal skyscraper ≥ 60% and switch to Signals view to inspect the symmetric Clock H-Tree and 5-layer copper routing.',
    setup: () => ({
      die: { explode: 0.05, viewMode: 'silicon', clockGhz: 2.6, pdnLevel: 'standard' },
    }),
    specs: ({ state }) => [
      { label: `Exploded ${Math.round(state.die.explode * 100)}% ≥ 60%`, ok: state.die.explode >= 0.6 },
      { label: `View: Signals & H-Tree`, ok: state.die.viewMode === 'signals' },
    ],
    deepDive: {
      concept: 'Modern chips route local cell wiring on ultra-fine lower metals (li1, met1, met2), global signal buses on medium orthogonal layers (met3, met4), and heavy power grids on thick top metal (met5). A symmetric Clock H-Tree delivers the heartbeat to every quadrant with minimal skew.',
      equation: 'Equal path length from PLL → H-Tree leaves ⇒ Clock Skew ≈ 0 ps',
      industryNote: 'SkyWater 130nm offers 1 local interconnect (li1) plus 5 aluminum/copper metal layers (met1–met5), with met5 being thickest (1.26 µm) to carry high currents with low resistance.',
      edaCommand: 'openroad> clock_tree_synthesis -root_buf sky130_fd_sc_hd__clkbuf_16',
    },
  },
  {
    id: 'd13-l2',
    day: 13,
    moduleId: 'm7',
    workbench: 'die',
    title: 'Power Delivery & IR Voltage Drop',
    duration: '15 min',
    prompt: 'Switch View to IR Drop at 4.0 GHz — notice high voltage droop (> 80 mV) across the ALUs! Reinforce the Metal 5 PDN grid to bring IR Drop ≤ 60 mV.',
    setup: () => ({
      die: { explode: 0.45, viewMode: 'irDrop', clockGhz: 4.0, pdnLevel: 'standard' },
    }),
    specs: ({ state, dieMetrics }) => [
      { label: `View: IR Drop`, ok: state.die.viewMode === 'irDrop' },
      { label: `IR Drop ${dieMetrics.irDropMv} mV ≤ 60 mV`, ok: dieMetrics.irSignOffPass },
    ],
    deepDive: {
      concept: 'Even thick copper has resistance. When millions of transistors switch in unison, huge current spikes surge through the Power Delivery Network (PDN), causing supply voltage to sag (ΔV = I · R_pdn). Excessive IR drop slows transistors and triggers surprise Setup failures!',
      equation: 'ΔV_IR = I_peak · R_PDN   (Target < 3–5% of VDD, i.e., ≤ 60 mV)',
      industryNote: 'Tightening PDN strap pitch (`PDN_VPITCH` / `PDN_HPITCH` in OpenLane) puts more parallel copper highways overhead — dramatically lowering R_pdn at the cost of upper-layer routing tracks.',
      edaCommand: 'openroad> analyze_power_grid -net VPWR   # Check worst-case IR drop',
    },
  },
  {
    id: 'd14-l1',
    day: 14,
    moduleId: 'm7',
    workbench: 'die',
    title: 'Thermal Power Envelope (P = αCV²f)',
    duration: '15 min',
    prompt: 'Switch to Thermal view, explore 4.8 GHz hotspots, then tune frequency & reinforced PDN to balance ≥ 3.2 GHz while staying ≤ 82 °C.',
    setup: () => ({
      die: { explode: 0.55, viewMode: 'thermal', clockGhz: 4.8, pdnLevel: 'reinforced' },
    }),
    specs: ({ state, dieMetrics }) => [
      { label: `Clock ${state.die.clockGhz.toFixed(1)} GHz ≥ 3.2 GHz`, ok: state.die.clockGhz >= 3.2 },
      { label: `Peak ${Math.round(dieMetrics.peakTempC)}°C ≤ 82°C`, ok: dieMetrics.peakTempC <= 82 },
    ],
    deepDive: {
      concept: 'Dynamic power scales linearly with frequency f, AND quadratically with supply voltage V². Because pushing clock frequency higher also forces higher V_core (DVFS), power climbs almost cubically — creating localized thermal hotspots over dense Execution ALUs.',
      equation: 'P_dyn = α · C · V² · f   |   T_junction = T_ambient + P · θ_JA',
      industryNote: 'Thermal density limits ended the single-core GHz race around 2005, ushering in multi-core processors, dark silicon power gating, and specialized AI accelerators.',
      edaCommand: 'sta> report_power   # Inspect internal, switching, and leakage watts',
    },
  },
  {
    id: 'd14-l2',
    day: 14,
    moduleId: 'm7',
    workbench: 'die',
    title: 'Final GDSII Tapeout Sign-Off',
    duration: '20 min',
    prompt: 'Verify IR Drop ≤ 60 mV and Peak Temp ≤ 85 °C, then open the EDA Workbench to review your OpenLane sky130A Tapeout Config & runbook!',
    setup: () => ({
      die: { explode: 0.5, viewMode: 'silicon', clockGhz: 3.4, pdnLevel: 'reinforced' },
    }),
    specs: ({ state, dieMetrics }) => [
      { label: `PDN IR ${dieMetrics.irDropMv} mV ≤ 60 mV`, ok: dieMetrics.irSignOffPass },
      { label: `Thermal ${Math.round(dieMetrics.peakTempC)}°C ≤ 85°C`, ok: dieMetrics.thermalPass },
      { label: `Tapeout Config Reviewed`, ok: state.edaInspected.has('die') },
    ],
    deepDive: {
      concept: 'Congratulations — you have walked the exact end-to-end ASIC flow used to tape out real chips on SkyWater 130nm! From doped MOSFETs and balanced standard cells through Magic DRC/LVS, Yosys Verilog synthesis, OpenSTA Setup/Hold sign-off, and PDN IR closure, you now speak the full language of silicon engineering.',
      equation: 'RTL (.v) → Synthesis → Floorplan & CTS → Routing → OpenSTA + DRC + LVS + IR → GDSII',
      industryNote: 'Ready to fabricate a real physical chip? You can submit Verilog right now to Tiny Tapeout (tinytapeout.com) or run the OpenLane 2 Docker flow locally using the exact config.json & .sdc exported from SILICA!',
      edaCommand: 'openlane --pdk sky130A config.json   # Full RTL-to-GDSII tapeout flow',
    },
  },
];

export function getLabById(id) {
  return LABS.find((l) => l.id === id) || LABS[0];
}

export function getFirstLabForWorkbench(workbenchId) {
  return LABS.find((l) => l.workbench === workbenchId) || LABS[0];
}
