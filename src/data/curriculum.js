/**
 * SILICA v3 — 21-Day SkyWater 130nm (sky130A) Full-Stack Silicon Engineer Academy
 * 7 Industry Modules · 42 Hands-On 3D Engineering Sign-Off Labs
 *
 * Covers real foundry specs: DIBL, subthreshold slope, W/L & PVT corners, CMOS skew &
 * noise margins, sky130A DRC/Latch-Up/Graph-LVS/PEX, synthesizable Verilog + exhaustive
 * testbench + VCD waveforms, OpenSTA Setup/Hold/Skew/Jitter closure, 6T SRAM Butterfly
 * SNM & Read/Write margins, PDN IR drop, Electromigration, and OpenLane GDSII tapeout.
 */

import {
  createBlankMask,
  createInverterMask,
  createLatchupBugMask,
} from './maskPresets.js';
import { RTL_TEMPLATES } from '../engine/sky130.js';

export const MODULES = [
  {
    id: 'm1',
    number: '01',
    days: 'Days 1–3',
    title: 'sky130 Device Physics & Short-Channel Effects',
    workbench: 'mosfet',
    summary: 'Threshold inversion, pinch-off, W/L sizing, PVT corners, DIBL & subthreshold slope.',
  },
  {
    id: 'm2',
    number: '02',
    days: 'Days 4–6',
    title: 'CMOS Standard Cells, Noise Margins & EDP',
    workbench: 'cmos',
    summary: 'Zero-static-power switching, Wp/Wn skew, NAND vs NOR, fanout, NMH/NML & energy-delay.',
  },
  {
    id: 'm3',
    number: '03',
    days: 'Days 7–9',
    title: 'sky130A Mask Layout, DRC, Graph LVS & PEX',
    workbench: 'fab',
    summary: 'UV lithography, poly.8 endcaps, Latch-Up well taps, netlist extraction LVS & RC PEX.',
  },
  {
    id: 'm4',
    number: '04',
    days: 'Days 10–12',
    title: 'Verilog RTL, Testbench Verification & VCD',
    workbench: 'rtl',
    summary: 'Synthesize Verilog into sky130_fd_sc_hd cells, DFFs, testbenches & logic-depth cuts.',
  },
  {
    id: 'm5',
    number: '05',
    days: 'Days 13–15',
    title: 'Static Timing Analysis (OpenSTA Closure)',
    workbench: 'timing',
    summary: 'Setup & Hold closure, ECO gate sizing, useful clock skew, PLL jitter & multi-corner SDC.',
  },
  {
    id: 'm6',
    number: '06',
    days: 'Days 16–18',
    title: '6T SRAM Bitcell, Read Disturb & Butterfly SNM',
    workbench: 'sram',
    summary: 'Cross-coupled bitcell stability, Cell Ratio (CR), Pull-Up Ratio (PR) & Butterfly SNM.',
  },
  {
    id: 'm7',
    number: '07',
    days: 'Days 19–21',
    title: 'Physical Design, IR Drop, EM & GDSII Tapeout',
    workbench: 'die',
    summary: '5-layer copper stacks, Clock H-Trees, PDN IR drop, electromigration & OpenLane sign-off.',
  },
];

export const LABS = [
  /* ===================== MODULE 1: DAYS 1–3 (DEVICE PHYSICS) ===================== */
  {
    id: 'd1-l1',
    day: 1,
    moduleId: 'm1',
    workbench: 'mosfet',
    title: 'Channel Inversion Threshold',
    duration: '10 min',
    prompt: 'Raise Gate Voltage above 0.85 V on sky130 nfet_01v8 to pull free electrons under SiO₂ and exit Cutoff.',
    setup: () => ({
      mosfet: { vGate: 0.2, vDrain: 1.0, polarity: 'nmos', widthNm: 650, lengthNm: 150, corner: 'tt' },
    }),
    specs: ({ state, mosfetPhys }) => [
      { label: `Region: ${mosfetPhys.region}`, ok: mosfetPhys.region !== 'Cutoff' },
      { label: `V_GS ${state.mosfet.vGate.toFixed(2)}V ≥ 0.85V`, ok: state.mosfet.polarity === 'nmos' && state.mosfet.vGate >= 0.85 },
    ],
    deepDive: {
      concept: 'A MOSFET gate sits atop an atomic-thin SiO₂ glass insulator (~4.1 nm in SkyWater 130nm). Below threshold (`V_th ≈ 0.55 V`), the P-substrate blocks DC current. Above `V_th`, the vertical electric field inverts the silicon surface into a conductive river of electrons.',
      equation: 'V_ov = V_GS − V_th   (Strong inversion begins when V_ov > 0)',
      industryNote: 'In real `sky130_fd_pr__nfet_01v8`, tiny exponential subthreshold leakage still flows even at `V_GS = 0 V` — multiplied across a billion gates, subthreshold leakage governs smartphone standby battery life.',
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
    prompt: 'Hold V_GS ≥ 1.35 V and sweep Drain Voltage past 1.10 V to enter Saturation and observe channel pinch-off.',
    setup: () => ({
      mosfet: { vGate: 1.4, vDrain: 0.25, polarity: 'nmos', widthNm: 650, lengthNm: 150, corner: 'tt' },
    }),
    specs: ({ state, mosfetPhys }) => [
      { label: `Regime: ${mosfetPhys.region}`, ok: mosfetPhys.region === 'Saturation' },
      { label: `I_D ${mosfetPhys.ids_mA.toFixed(2)} mA ≥ 0.45 mA`, ok: mosfetPhys.ids_mA >= 0.45 },
      { label: `V_DS ${state.mosfet.vDrain.toFixed(2)}V ≥ 1.10V`, ok: state.mosfet.vDrain >= 1.1 },
    ],
    deepDive: {
      concept: 'When Drain voltage exceeds gate overdrive (`V_DS ≥ V_GS − V_th`), the inversion channel pinches down to a razor point near the Drain. Electrons sprint across the high-field depletion zone at nearly constant saturation current.',
      equation: 'I_D,sat = ½ · μ_n C_ox · (W/L) · (V_GS − V_th)² · (1 + λ V_DS)',
      industryNote: 'Analog amplifiers bias FETs strictly inside Saturation to act as high-impedance current sources, whereas digital logic switches swiftly from Saturation through Linear on every clock transition.',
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
      concept: 'Transistor drive strength scales directly with aspect ratio `W / L`. Digital libraries keep `L` at foundry minimum (`150 nm` in sky130) for speed, and widen `W` when a gate must charge heavy downstream wire capacitance.',
      equation: 'I_D ∝ W / L   |   C_gate = W · L · C_ox',
      industryNote: 'Doubling `W` doubles output drive current `I_D`, but also doubles your own input capacitance `C_gate` — loading down the preceding stage! Press `E` to inspect live `g_m` and `C_gate` in your ngspice deck.',
      edaCommand: 'XM1 d g s 0 sky130_fd_pr__nfet_01v8 W=1.60u L=0.15u',
    },
  },
  {
    id: 'd2-l2',
    day: 2,
    moduleId: 'm1',
    workbench: 'mosfet',
    title: 'PMOS Mobility & Worst-Case PVT',
    duration: '15 min',
    prompt: 'Switch to PMOS (pfet_01v8), test the Slow-Hot corner (SS · 100°C), and widen W to recover I_D ≥ 0.45 mA.',
    setup: () => ({
      mosfet: { vGate: 0.15, vDrain: 0.2, polarity: 'pmos', widthNm: 650, lengthNm: 150, corner: 'tt' },
    }),
    specs: ({ state, mosfetPhys }) => [
      { label: `Polarity: ${state.mosfet.polarity.toUpperCase()}`, ok: state.mosfet.polarity === 'pmos' },
      { label: `Corner: ${state.mosfet.corner.toUpperCase()}`, ok: state.mosfet.corner === 'ss' },
      { label: `I_D ${mosfetPhys.ids_mA.toFixed(2)} mA ≥ 0.45 mA`, ok: mosfetPhys.ids_mA >= 0.45 },
    ],
    deepDive: {
      concept: 'Positive holes in PMOS move ~2.5× slower through silicon than electrons in NMOS. Under Slow-Slow, 100°C, 1.60 V (`ss_100C_1v60`), thermal lattice scattering slashes drive current by ~35% compared to typical room temperature.',
      equation: 'SS Corner (100°C, 1.60V) → Worst Setup   |   FF Corner (-40°C, 1.95V) → Worst Hold',
      industryNote: 'Every production chip tapeout must sign off across PVT corners (`tt_025C_1v80`, `ss_100C_1v60`, `ff_n40C_1v95`). Designing only at TT guarantees silicon failures in hot laptops or cold cars.',
      edaCommand: '.lib "sky130_fd_pr/models/sky130.lib.spice" ss   # .temp 100',
    },
  },
  {
    id: 'd3-l1',
    day: 3,
    moduleId: 'm1',
    workbench: 'mosfet',
    title: 'Short-Channel DIBL & Analog Gain',
    duration: '15 min',
    prompt: 'At L = 150 nm, high V_DS causes Drain-Induced Barrier Lowering (DIBL). Lengthen L ≥ 360 nm so DIBL ≤ 25 mV and watch the I–V saturation curve flatten!',
    setup: () => ({
      mosfet: { vGate: 1.35, vDrain: 1.75, polarity: 'nmos', widthNm: 1200, lengthNm: 150, corner: 'tt' },
    }),
    specs: ({ state, mosfetPhys }) => [
      { label: `Length L ${state.mosfet.lengthNm} nm ≥ 360 nm`, ok: state.mosfet.lengthNm >= 360 },
      { label: `DIBL ${Math.round(mosfetPhys.dibl_mV)} mV ≤ 25 mV`, ok: mosfetPhys.dibl_mV <= 25 },
    ],
    deepDive: {
      concept: 'When gate length `L` shrinks to `150 nm`, the Drain’s electric field reaches horizontally toward the Source and lowers the channel barrier (`DIBL`), causing `I_D` to tilt upward in Saturation instead of staying flat — killing analog output resistance `r_o`.',
      equation: 'λ ∝ 1 / L   |   Intrinsic Gain  A_v = g_m · r_o ∝ √(L)',
      industryNote: 'Analog designers in `sky130` rarely use `L = 0.15 µm` for current mirrors or op-amps — they deliberately use `L = 0.5–2.0 µm` to boost `r_o`, cut mismatch, and crush DIBL!',
      edaCommand: 'XM_amp out in 0 0 sky130_fd_pr__nfet_01v8 W=2.0u L=0.50u',
    },
  },
  {
    id: 'd3-l2',
    day: 3,
    moduleId: 'm1',
    workbench: 'mosfet',
    title: 'Subthreshold Slope & Off-State Leakage',
    duration: '12 min',
    prompt: 'Open the I–V / Subthreshold oscilloscope, inspect the log-scale slope at V_GS = 0.25 V, and verify how SS 100°C degrades slope vs TT.',
    setup: () => ({
      mosfet: { vGate: 0.25, vDrain: 1.6, polarity: 'nmos', widthNm: 1000, lengthNm: 150, corner: 'tt' },
    }),
    specs: ({ state, mosfetPhys }) => [
      { label: `Subthreshold Region (V_GS ≤ 0.4V)`, ok: state.mosfet.vGate <= 0.4 && mosfetPhys.region === 'Cutoff' },
      { label: `Inspect Instruments (Log Plot)`, ok: state.instrumentsInspected.has('mosfet') },
      { label: `Tested Hot SS Corner`, ok: state.mosfet.corner === 'ss' },
    ],
    deepDive: {
      concept: 'A transistor never turns off instantaneously at `V_th`. Below threshold, current drops exponentially with gate voltage. Thermal Boltzmann physics imposes a fundamental room-temperature floor of `60 mV/decade` — the "Boltzmann Tyranny" that limits how low `V_DD` can scale.',
      equation: 'SS = (kT / q) · ln(10) · (1 + C_dep / C_ox)   ≥ 60 mV/dec at 300 K',
      industryNote: 'At 100°C (`SS` corner), `kT/q` rises 25%, flattening the subthreshold slope and quadrupling standby leakage current! That is why high-density chips offer `HVT` (high-Vth) cells for quiet logic.',
      edaCommand: 'ngspice> plot log10(abs(i(vds))) vs v(gate)   # Subthreshold slope',
    },
  },

  /* ===================== MODULE 2: DAYS 4–6 (CMOS STANDARD CELLS) ===================== */
  {
    id: 'd4-l1',
    day: 4,
    moduleId: 'm2',
    workbench: 'cmos',
    title: 'Zero-Static-Power Inverter',
    duration: '10 min',
    prompt: 'Toggle Input A HIGH (1) in Inverter mode and enable Slow-Mo (0.2×) to inspect complementary cutoff.',
    setup: () => ({
      cmos: { gateType: 'inv', inputA: 0, inputB: 0, slowMo: false, wpNm: 420, wnNm: 420, loadFf: 25, corner: 'tt' },
    }),
    specs: ({ state, cmosSolved }) => [
      { label: `Inverter OUT = ${cmosSolved.output}`, ok: state.cmos.gateType === 'inv' && state.cmos.inputA === 1 },
      { label: `Slow-Mo 0.2× Enabled`, ok: state.cmos.slowMo === true },
    ],
    deepDive: {
      concept: 'CMOS pairs a PMOS pull-up network to `VDD` with an NMOS pull-down network to `GND`. Whenever Input settles to `0` or `1`, one network is completely OFF — blocking DC short-circuit current and keeping static power near picowatts.',
      equation: 'E_switch = C_load · V_DD²   |   P_static ≈ I_leak · V_DD',
      industryNote: 'Energy is spent almost exclusively during the brief switching pulse that charges or discharges output capacitance — enabling billion-transistor mobile SoCs.',
      edaCommand: 'sky130_fd_sc_hd__inv_1  # Standard 1x high-density inverter',
    },
  },
  {
    id: 'd4-l2',
    day: 4,
    moduleId: 'm2',
    workbench: 'cmos',
    title: 'Balance Rise & Fall Skew (sky130)',
    duration: '15 min',
    prompt: 'Starting from equal 420nm FETs, widen PMOS W_p until Rise/Fall Skew ≤ 1.12× (watch PMOS physically widen in 3D!).',
    setup: () => ({
      cmos: { gateType: 'inv', inputA: 0, inputB: 0, slowMo: false, wpNm: 420, wnNm: 420, loadFf: 30, corner: 'tt' },
    }),
    specs: ({ cmosSolved }) => [
      { label: `Skew ${cmosSolved.skewRatio.toFixed(2)}× ≤ 1.12×`, ok: cmosSolved.skewRatio <= 1.12 },
      { label: `V_M ${cmosSolved.vMid.toFixed(2)}V ≈ 0.90V`, ok: Math.abs(cmosSolved.vMid - 0.9) <= 0.08 },
    ],
    deepDive: {
      concept: 'Because PMOS hole mobility is ~2.5× lower than NMOS electron mobility, an equal-width inverter rises 2.5× slower than it falls and drags switching threshold `V_M` below `VDD/2`, shrinking high-state noise immunity.',
      equation: 'W_p / W_n ≈ μ_n / μ_p ≈ 2.4–2.6   (for symmetric sky130 inverter)',
      industryNote: 'Open any real `sky130_fd_sc_hd__inv_1` cell in Magic or KLayout and you will immediately recognize the ~2.4× taller upper P+ strip you just engineered!',
      edaCommand: 'XMP1 out in vdd vdd pfet_01v8 W=1.00u  |  XMN1 out in gnd gnd nfet_01v8 W=0.42u',
    },
  },
  {
    id: 'd5-l1',
    day: 5,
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
      concept: 'In a 2-input NAND, two fast NMOS stand in series (doubling pull-down resistance) while slow PMOS stand in parallel — bringing pull-up and pull-down naturally close (~1.3× W_p/W_n). In a NOR2, slow PMOS stack in series, demanding ~5× PMOS width.',
      equation: 'Logical Effort: g(INV) = 1   |   g(NAND2) = 4/3   |   g(NOR2) = 5/3',
      industryNote: 'Lower logical effort means NAND gates carry less input capacitance per unit drive — which is why synthesis tools favor NAND/INV structures on critical paths.',
      edaCommand: 'sky130_fd_sc_hd__nand2_1  # Preferred universal CMOS building block',
    },
  },
  {
    id: 'd5-l2',
    day: 5,
    moduleId: 'm2',
    workbench: 'cmos',
    title: 'Heavy Fanout Load & Multi-Drive Upsizing',
    duration: '15 min',
    prompt: 'Under a heavy 80 fF wire load, size W_p & W_n on an Inverter to hit average delay t_p ≤ 125 ps with Skew ≤ 1.20×.',
    setup: () => ({
      cmos: { gateType: 'inv', inputA: 0, inputB: 0, slowMo: false, wpNm: 840, wnNm: 420, loadFf: 80, corner: 'tt' },
    }),
    specs: ({ cmosSolved }) => [
      { label: `Avg t_p ${Math.round(cmosSolved.tpAvg_ps)} ps ≤ 125 ps`, ok: cmosSolved.tpAvg_ps <= 125 },
      { label: `Skew ${cmosSolved.skewRatio.toFixed(2)}× ≤ 1.20×`, ok: cmosSolved.skewRatio <= 1.2 },
    ],
    deepDive: {
      concept: 'Long global interconnects carry tens of femtofarads of parasitic capacitance. A minimum `x1` cell chokes on `80 fF`; upsizing both PMOS and NMOS (an `inv_4` drive cell) slashes `R_on` and cuts RC delay cleanly.',
      equation: 't_p ≈ 0.69 · R_on · (C_self + C_load)   where R_on ∝ 1 / W',
      industryNote: 'Standard cell libraries ship every logic function in drive families (`_1`, `_2`, `_4`, `_8`, `_16`) so OpenROAD can size high-fanout nets during placement.',
      edaCommand: 'sky130_fd_sc_hd__inv_4  # High-drive 4x inverter for heavy fanout',
    },
  },
  {
    id: 'd6-l1',
    day: 6,
    moduleId: 'm2',
    workbench: 'cmos',
    title: 'Noise Margins (NM_H & NM_L)',
    duration: '14 min',
    prompt: 'Open the VTC / Transient oscilloscope on a skewed NOR2 gate, then tune W_p & W_n until BOTH NM_L ≥ 0.68 V and NM_H ≥ 0.68 V.',
    setup: () => ({
      cmos: { gateType: 'nor', inputA: 0, inputB: 0, slowMo: false, wpNm: 500, wnNm: 1400, loadFf: 25, corner: 'tt' },
    }),
    specs: ({ state, cmosSolved }) => [
      { label: `NM_L ${cmosSolved.nmL_V.toFixed(2)}V ≥ 0.68V`, ok: cmosSolved.nmL_V >= 0.68 },
      { label: `NM_H ${cmosSolved.nmH_V.toFixed(2)}V ≥ 0.68V`, ok: cmosSolved.nmH_V >= 0.68 },
      { label: `Oscilloscope Inspected`, ok: state.instrumentsInspected.has('cmos') },
    ],
    deepDive: {
      concept: 'Noise Margin quantifies how much voltage noise (crosstalk, power-supply bounce, ground droop) a logic gate can absorb on its input without falsely flipping its output. Centering `V_M` near `VDD/2` maximizes BOTH `NM_L` and `NM_H` simultaneously.',
      equation: 'NM_L = V_IL − V_OL   |   NM_H = V_OH − V_IH   (Target ≥ 0.35 · V_DD)',
      industryNote: 'High-gain CMOS inverters regenerate degraded signals cleanly on every stage — unlike analog circuits where noise accumulates stage after stage.',
      edaCommand: 'ngspice> meas dc vm find v(out) when v(out)=v(in)  # Measure V_M',
    },
  },
  {
    id: 'd6-l2',
    day: 6,
    moduleId: 'm2',
    workbench: 'cmos',
    title: 'Energy-Delay Product (EDP) Trade-Off',
    duration: '15 min',
    prompt: 'Driving a 50 fF load, tune W_p and W_n so delay t_p ≤ 105 ps WITHOUT over-sizing — keep switching energy E ≤ 195 fJ!',
    setup: () => ({
      cmos: { gateType: 'inv', inputA: 0, inputB: 0, slowMo: false, wpNm: 2400, wnNm: 2000, loadFf: 50, corner: 'tt' },
    }),
    specs: ({ cmosSolved }) => [
      { label: `Avg t_p ${Math.round(cmosSolved.tpAvg_ps)} ps ≤ 105 ps`, ok: cmosSolved.tpAvg_ps <= 105 },
      { label: `Energy ${Math.round(cmosSolved.switchingEnergy_fJ)} fJ ≤ 195 fJ`, ok: cmosSolved.switchingEnergy_fJ <= 195 },
      { label: `Skew ${cmosSolved.skewRatio.toFixed(2)}× ≤ 1.25×`, ok: cmosSolved.skewRatio <= 1.25 },
    ],
    deepDive: {
      concept: 'Making transistors huge reduces resistance `R_on`, but eventually self-capacitance `C_self` dominates — you burn huge switching energy `E = (C_self + C_load)·V²` for tiny speed gains. Silicon architects optimize **Energy-Delay Product (`EDP = E · t_p`)**.',
      equation: 'PDP = E_switch = C_tot · V_DD²   |   EDP = E_switch · t_p',
      industryNote: 'Mobile chip design (Apple M-series, Qualcomm Snapdragon) is fundamentally an `EDP` race: delivering maximum compute per joule inside a tight 5 W smartphone envelope.',
      edaCommand: 'sta> report_power -highest_power_instances 10',
    },
  },

  /* ===================== MODULE 3: DAYS 7–9 (SKY130A LAYOUT, DRC, LVS & PEX) ===================== */
  {
    id: 'd7-l1',
    day: 7,
    moduleId: 'm3',
    workbench: 'fab',
    title: 'Deep-UV Photolithography Optics',
    duration: '12 min',
    prompt: 'Step Fabrication through Stage 3 (UV Litho) to project the quartz reticle, then advance to Stage 6 (met1) to power up.',
    setup: () => ({
      fab: { step: 0, presetId: 'inv', grid: createInverterMask(), editedOrSwitched: false },
    }),
    specs: ({ state }) => [
      { label: `Fabrication Stage ${state.fab.step + 1}/6 (reach met1)`, ok: state.fab.step >= 5 },
    ],
    deepDive: {
      concept: 'Chips grow layer-by-layer through ~30–80 precision photomasks. Deep-UV light shines through chrome-on-quartz reticles onto golden photoresist, defining where ion implanters dope wells and where plasma etchers carve polysilicon gates and copper interconnects.',
      equation: 'Rayleigh Resolution: R = k₁ · λ / NA',
      industryNote: 'SkyWater 130nm uses 248 nm / 193 nm DUV lithography, while leading-edge 3 nm foundries fire 13.5 nm Extreme Ultraviolet (EUV) lasers at molten tin droplets inside vacuum mirrors.',
      edaCommand: 'magic -T sky130A inverter.mag   # Inspect physical sky130A mask layers',
    },
  },
  {
    id: 'd7-l2',
    day: 7,
    moduleId: 'm3',
    workbench: 'fab',
    title: 'Self-Aligned Gates & poly.8 Endcaps',
    duration: '15 min',
    prompt: 'Open Edit Mask on Blank Wafer and paint P+ diff inside nwell, N+ diff below, and a poly gate crossing both with ≥ 1-cell endcap extension.',
    setup: () => ({
      fab: { step: 3, presetId: 'blank', grid: createBlankMask(), editedOrSwitched: false },
    }),
    specs: ({ maskAnalysis }) => [
      { label: `Extracted: ${maskAnalysis.pmosCount} PMOS · ${maskAnalysis.nmosCount} NMOS`, ok: maskAnalysis.pmosCount >= 1 && maskAnalysis.nmosCount >= 1 },
      { label: `No poly.8 / nwell.5 errors`, ok: !maskAnalysis.drcIssues.some((i) => i.code === 'poly.8' || i.code === 'nwell.5' || i.code === 'difftap.short') },
    ],
    deepDive: {
      concept: 'You never draw a "transistor rectangle" in layout. Wherever `poly` crosses active diffusion (`pdiff` or `ndiff`), the gate physically shields the channel during source/drain ion implantation — self-aligning the MOSFET automatically.',
      equation: 'sky130 poly.8: Polysilicon must extend ≥ 130 nm past active diffusion edge',
      industryNote: 'If poly ends flush with diffusion, tiny mask alignment jitter shorts Source directly to Drain permanently. `poly.8` is one of the first Magic DRC errors every layout intern encounters.',
      edaCommand: 'magic> drc why   # Highlights poly.8 endcap or nwell.5 violations',
    },
  },
  {
    id: 'd8-l1',
    day: 8,
    moduleId: 'm3',
    workbench: 'fab',
    title: 'Prevent Catastrophic CMOS Latch-Up',
    duration: '18 min',
    prompt: 'This broken sky130 Inverter has a poly.8 endcap violation AND missing well/substrate taps! Open Edit Mask and clear all DRC errors.',
    setup: () => ({
      fab: { step: 5, presetId: 'latchup_bug', grid: createLatchupBugMask(), editedOrSwitched: false },
    }),
    specs: ({ maskAnalysis }) => [
      { label: `N-Well & P-Sub Taps`, ok: maskAnalysis.hasNtap && maskAnalysis.hasPtap },
      { label: `sky130 DRC: ${maskAnalysis.drcIssues.length} issues`, ok: maskAnalysis.drcClean },
    ],
    deepDive: {
      concept: 'Adjacent P+ and N+ islands in an N-Well and P-Sub inadvertently create a parasitic NPN-PNP thyristor (SCR). Without periodic low-resistance well taps (`ntap` to VDD, `ptap` to GND), a voltage transient latches VDD straight into GND until the silicon destroys itself.',
      equation: 'Fix: Place Tap inside nwell + Tap outside nwell (connected to VDD/GND via licon) + extend Poly past row 2 → row 1',
      industryNote: 'OpenLane inserts dedicated `sky130_fd_sc_hd__tapvpwrvgnd_1` tap cells every ~14 µm across every standard-cell row to guarantee foundry Latch-Up sign-off.',
      edaCommand: 'magic> drc check ; drc count total   # Must equal 0 for foundry tapeout',
    },
  },
  {
    id: 'd8-l2',
    day: 8,
    moduleId: 'm3',
    workbench: 'fab',
    title: 'Euler-Path Shared-Diffusion NAND2',
    duration: '15 min',
    prompt: 'Build or load a DRC-clean 2-input NAND2 layout (2 PMOS + 2 NMOS sharing diffusion islands) and fabricate through Stage 6 (met1).',
    setup: () => ({
      fab: { step: 2, presetId: 'inv', grid: createInverterMask(), editedOrSwitched: false },
    }),
    specs: ({ state, maskAnalysis }) => [
      { label: `2 PMOS · 2 NMOS`, ok: maskAnalysis.pmosCount === 2 && maskAnalysis.nmosCount === 2 },
      { label: `sky130 DRC Clean`, ok: maskAnalysis.drcClean },
      { label: `Fabricated (met1)`, ok: state.fab.step >= 5 },
    ],
    deepDive: {
      concept: 'Layout engineers order transistors along an Euler path so adjacent sources/drains merge into one continuous diffusion strip — cutting silicon area and parasitic drain junction capacitance nearly in half.',
      equation: 'Shared diffusion reduces C_drain by ~45% vs isolated FETs',
      industryNote: 'Every cell in `sky130_fd_sc_hd` uses shared diffusion with uniform vertical poly pitch so automated routers never hit unroutable pin clusters.',
      edaCommand: 'klayout -e nand2.gds -l sky130A.lyp   # Foundry GDSII inspection',
    },
  },
  {
    id: 'd9-l1',
    day: 9,
    moduleId: 'm3',
    workbench: 'fab',
    title: 'True Graph-Connectivity LVS Sign-Off',
    duration: '18 min',
    prompt: 'Open EDA to inspect the real Union-Find extracted SPICE netlist on DRC Lab, then fix the layout so DRC, Bulk Taps, and Graph LVS ALL pass!',
    setup: () => ({
      fab: { step: 5, presetId: 'latchup_bug', grid: createLatchupBugMask(), editedOrSwitched: false },
    }),
    specs: ({ maskAnalysis }) => [
      { label: `No VDD–GND Short`, ok: !maskAnalysis.netlist.vddGndShort },
      { label: `sky130 DRC Clean`, ok: maskAnalysis.drcClean },
      { label: `Graph LVS: ${maskAnalysis.lvs.match ? 'MATCH' : 'FAIL'}`, ok: maskAnalysis.lvs.match },
    ],
    deepDive: {
      concept: 'SILICA runs a real electrical connectivity extractor across your painted `met1`, `licon`, `poly`, `diff`, and `tap` layers — tracing every net (`VDD`, `GND`, `IN`, `OUT`) and proving topological graph isomorphism against the golden transistor schematic!',
      equation: 'Physical Verification Sign-Off = DRC (Manufacturable) + Graph LVS (Exact Circuit Match)',
      industryNote: 'Netgen is the real open-source LVS tool behind SkyWater 130nm tapeouts. Even a single floating bulk tap or accidentally merged VDD-GND metal track will fail LVS instantly.',
      edaCommand: 'netgen -batch lvs "layout.spice inv" "schematic.spice inv" sky130A_setup.tcl',
    },
  },
  {
    id: 'd9-l2',
    day: 9,
    moduleId: 'm3',
    workbench: 'fab',
    title: 'Parasitic RC Extraction & Magic .mag Export',
    duration: '14 min',
    prompt: 'Verify a DRC + LVS clean cell with R_poly ≤ 320 Ω and open the EDA Workbench to inspect your real sky130A Magic (.mag) & extracted SPICE netlist.',
    setup: () => ({
      fab: { step: 5, presetId: 'inv', grid: createInverterMask(), editedOrSwitched: false },
    }),
    specs: ({ state, maskAnalysis }) => [
      { label: `R_poly ${maskAnalysis.parasitics.rPoly_ohm} Ω ≤ 320 Ω`, ok: maskAnalysis.parasitics.rPoly_ohm <= 320 },
      { label: `DRC + LVS Clean`, ok: maskAnalysis.drcClean && maskAnalysis.lvs.match },
      { label: `EDA Export Inspected`, ok: state.edaInspected.has('fab') },
    ],
    deepDive: {
      concept: 'Polysilicon has ~380× higher sheet resistance (`48 Ω/sq` in sky130) than Metal 1 (`0.125 Ω/sq`). Never route long wires in poly — punch up through tungsten `licon` contacts into `met1` immediately to keep extracted RC delay crisp.',
      equation: 'sky130 Sheet R: Poly ≈ 48 Ω/sq  >>  li1 ≈ 12.8 Ω/sq  >>  met1 ≈ 0.125 Ω/sq',
      industryNote: 'Post-layout SPICE simulations with Magic parasitic extraction (`ext2spice cthresh 0`) routinely run 20%–35% slower than ideal pre-layout schematics. Export your `.mag` right from the EDA drawer!',
      edaCommand: 'magic -T sky130A silica_cell.mag   # extract all ; ext2spice cthresh 0',
    },
  },

  /* ===================== MODULE 4: DAYS 10–12 (VERILOG RTL & TESTBENCH) ===================== */
  {
    id: 'd10-l1',
    day: 10,
    moduleId: 'm4',
    workbench: 'rtl',
    title: 'Combinational Verilog → sky130 Gates',
    duration: '12 min',
    prompt: 'In the Half-Adder RTL scene, drive A=1 and B=1 to watch carry=1 light up the synthesized sky130_fd_sc_hd__and2_1 standard cell.',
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
      concept: 'Digital architects write behavior in synthesizable Verilog RTL rather than drawing millions of gates by hand. A synthesizer like Yosys lowers `assign sum = a ^ b` directly into standard cells (`sky130_fd_sc_hd__xor2_1`) arranged on uniform 2.72 µm power-rail tracks.',
      equation: 'Half-Adder:  SUM = A ⊕ B   |   CARRY = A · B',
      industryNote: 'Standard cells share identical track height so automated placement engines (OpenROAD) can pack tens of thousands of logic gates with contiguous VDD and GND rails.',
      edaCommand: 'yosys -p "read_verilog half_adder.v; synth; abc -liberty sky130_fd_sc_hd__tt_025C_1v80.lib"',
    },
  },
  {
    id: 'd10-l2',
    day: 10,
    moduleId: 'm4',
    workbench: 'rtl',
    title: 'Multiplexers & Conditional Steering',
    duration: '12 min',
    prompt: 'Load 2:1 Mux & Gate, set A=0, B=1, SEL=1, and verify the synthesized sky130_fd_sc_hd__mux2_1 routes B cleanly to OUT.',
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
      { label: `Synthesized MUX2 Cell`, ok: rtlSynth.cells.some((c) => c.op === 'MUX') },
    ],
    deepDive: {
      concept: 'Verilog’s ternary operator (`sel ? b : a`) compiles directly into a physical `sky130_fd_sc_hd__mux2_1`. Multiplexers form the data steering fabric of every ALU, register bypass network, and bus arbiter.',
      equation: 'OUT = (SEL · B) + (~SEL · A)',
      industryNote: 'In combinational `always @*` blocks, always cover every branch (or assign defaults) — missing an `else` accidentally infers an unwanted transparent latch that wreaks havoc on Static Timing Analysis.',
      edaCommand: 'verilator --lint-only -Wall mux_unit.v   # Catch unintended latches early',
    },
  },
  {
    id: 'd11-l1',
    day: 11,
    moduleId: 'm4',
    workbench: 'rtl',
    title: 'Synchronous D-Flip-Flops (posedge clk)',
    duration: '15 min',
    prompt: 'On Registered ALU, drive A=1, B=1, SEL=0 so comb_y=1, then press Pulse CLK to latch 1 into the 3D sky130_fd_sc_hd__dfxtp_1 register.',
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
      concept: 'Combinational logic produces temporary glitches while inputs settle. An edge-triggered D-Flip-Flop (`always @(posedge clk) q <= d;`) samples `D` strictly at the rising clock edge, isolating downstream stages cleanly.',
      equation: 'Use non-blocking `<=` for registers   |   Blocking `=` / `assign` for combinational logic',
      industryNote: 'Pipelining cuts long combinational datapaths in half with registers — trading 1 cycle of latency to nearly double maximum processor frequency (GHz).',
      edaCommand: 'always @(posedge clk) q_out <= comb_y;  // Maps to sky130_fd_sc_hd__dfxtp_1',
    },
  },
  {
    id: 'd11-l2',
    day: 11,
    moduleId: 'm4',
    workbench: 'rtl',
    title: 'Exhaustive Testbench Verification',
    duration: '15 min',
    prompt: 'Open the EDA Workbench (Verilog) on Registered ALU and verify 100% Testbench Vector Coverage across all 8 input + clock combinations!',
    setup: () => ({
      rtl: {
        templateId: 'pipelined_alu',
        code: RTL_TEMPLATES.pipelined_alu.code,
        inputs: { a: 1, b: 1, c: 0, sel: 0 },
        regState: { q_out: 0 },
        clockTick: 0,
      },
    }),
    specs: ({ state, rtlTb }) => [
      { label: `Testbench: ${rtlTb.passedVectors}/${rtlTb.totalVectors} PASS`, ok: rtlTb.passed },
      { label: `EDA Testbench Reviewed`, ok: state.edaInspected.has('rtl') },
    ],
    deepDive: {
      concept: 'Design Verification (DV) consumes 60%–70% of real ASIC engineering effort. Because taping out a single bug costs millions of dollars, engineers run exhaustive or constrained-random testbenches (`cocotb`, `Verilator`, `UVM`) comparing RTL outputs against a golden reference model.',
      equation: 'Functional Coverage = Passed Vectors / Total Corner-Case Vectors = 100%',
      industryNote: 'Try intentionally breaking an operator in the Verilog Editor (e.g., changing `^` to `|`) and watch SILICA’s live testbench immediately catch the exact failing input vectors!',
      edaCommand: 'iverilog -o sim.vvp tb_alu.v alu_pipe.v && vvp sim.vvp',
    },
  },
  {
    id: 'd12-l1',
    day: 12,
    moduleId: 'm4',
    workbench: 'rtl',
    title: 'GTKWave VCD Signal Debugging',
    duration: '12 min',
    prompt: 'Open the Waveform Instrument (Wave button) in RTL mode and stimulate inputs + Pulse CLK across ≥ 4 cycles to capture a multi-cycle VCD trace.',
    setup: () => ({
      rtl: {
        templateId: 'pipelined_alu',
        code: RTL_TEMPLATES.pipelined_alu.code,
        inputs: { a: 0, b: 1, c: 0, sel: 1 },
        regState: { q_out: 0 },
        clockTick: 0,
      },
    }),
    specs: ({ state, rtlHistory }) => [
      { label: `VCD Waveform Open`, ok: state.instrumentsInspected.has('rtl') },
      { label: `Captured Cycles: ${rtlHistory.length} ≥ 4`, ok: rtlHistory.length >= 4 },
    ],
    deepDive: {
      concept: 'When a digital circuit fails a testbench, engineers dump a VCD (Value Change Dump) waveform and inspect every clock edge in GTKWave — tracing how `a`, `b`, `sel`, `comb_y`, and registered `q_out` evolve cycle by cycle.',
      equation: 'D-FF Latency: Change on `comb_y` appears on `q_out` exactly 1 `posedge clk` later',
      industryNote: 'Learning to read multi-signal VCD timing diagrams fluently is one of the fastest ways to stand out in a digital design internship or technical interview.',
      edaCommand: 'gtkwave dump.vcd   # Inspect multi-cycle RTL signal waveforms',
    },
  },
  {
    id: 'd12-l2',
    day: 12,
    moduleId: 'm4',
    workbench: 'rtl',
    title: 'Boolean Refactoring: Cut Logic Depth',
    duration: '18 min',
    prompt: 'Open the Verilog Editor on Optimize Depth and simplify `((a & b) | (a & ~b)) & c` to `a & c` so Logic Depth ≤ 1 AND 100% of Testbench vectors pass!',
    setup: () => ({
      rtl: {
        templateId: 'deep_chain_opt',
        code: RTL_TEMPLATES.deep_chain_opt.code,
        inputs: { a: 1, b: 0, c: 1, sel: 0 },
        regState: {},
        clockTick: 0,
      },
    }),
    specs: ({ rtlSynth, rtlTb }) => [
      { label: `Logic Depth ${rtlSynth.maxDepth} ≤ 1`, ok: rtlSynth.ok && rtlSynth.maxDepth <= 1 },
      { label: `Equivalence Check: ${rtlTb.passedVectors}/${rtlTb.totalVectors}`, ok: rtlTb.passed },
    ],
    deepDive: {
      concept: 'Boolean algebra directly governs chip speed and area! Using Absorption (`(A·B) + (A·~B) = A`), you eliminate 3 redundant logic stages — collapsing 4 columns of 3D sky130 cells into a single ultra-fast `and2_1` while proving 100% formal equivalence via the testbench.',
      equation: '((A · B) | (A · ~B)) & C  ≡  A & C   (Depth 4 → Depth 1)',
      industryNote: 'In real silicon flows, Formal Equivalence Checking (FEC via Yosys `equiv_simple` or Cadence Conformal) mathematically proves an optimized netlist matches golden RTL across every possible input.',
      edaCommand: 'yosys> stat -liberty sky130_fd_sc_hd__tt_025C_1v80.lib',
    },
  },

  /* ===================== MODULE 5: DAYS 13–15 (OPENSTA TIMING) ===================== */
  {
    id: 'd13-l1',
    day: 13,
    moduleId: 'm5',
    workbench: 'timing',
    title: 'Diagnose & Close a Setup Violation',
    duration: '12 min',
    prompt: 'At SS 100°C, the cyan Data Wave arrives LATE behind the gold Capture Clock! Upsize gates (×1 → ×2/×4) until Setup Slack ≥ 0 ps.',
    setup: () => ({
      timing: {
        clockPeriodPs: 1450,
        clockSkewPs: 0,
        clockJitterPs: 0,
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
      concept: 'Data launched from `FF_launch` must finish traversing all combinational gates at least `t_setup` BEFORE the capture clock edge. When arrival exceeds required time, Worst Negative Slack (`WNS < 0`) occurs and the flip-flop latches garbage.',
      equation: 'Setup Slack = (T_clk + t_skew − t_jitter − t_setup) − (t_clk_q + t_comb_max) ≥ 0',
      industryNote: 'Upsizing bottleneck cells (`nand2_1 → _2 / _4`) is the #1 daily timing-closure ECO in Physical Design because it fixes speed without lowering chip frequency.',
      edaCommand: 'sta> report_checks -path_delay max -fields {slew cap input_pins}',
    },
  },
  {
    id: 'd13-l2',
    day: 13,
    moduleId: 'm5',
    workbench: 'timing',
    title: 'Area-Constrained ECO Gate Sizing',
    duration: '15 min',
    prompt: 'Close SS Setup Slack ≥ 0 ps at T_clk = 1380 ps WITHOUT blindly maxing every gate — keep total path silicon area ≤ 112 µm²!',
    setup: () => ({
      timing: {
        clockPeriodPs: 1380,
        clockSkewPs: 0,
        clockJitterPs: 0,
        drives: [1, 1, 1, 1],
        holdBuffers: 0,
        fastPathMode: false,
        corner: 'ss',
      },
    }),
    specs: ({ timingSolved }) => [
      { label: `SS Setup ${timingSolved.multiCorner.ssSetupSlackPs >= 0 ? '+' : ''}${timingSolved.multiCorner.ssSetupSlackPs} ps`, ok: timingSolved.multiCorner.ssSetupMet },
      { label: `Area ${timingSolved.totalAreaUm2.toFixed(1)} µm² ≤ 112 µm²`, ok: timingSolved.totalAreaUm2 <= 112 },
    ],
    deepDive: {
      concept: 'Upgrading a cell from `×1` to `×4` saves ~46% delay, but costs ~2.85× silicon area and leakage power. Disciplined timing closure upsizes the highest-delay stages first (`XOR2`, `OR2`) using surgical `×2` swaps.',
      equation: 'ECO Efficiency = ΔDelay Saved (ps) / ΔArea Added (µm²)',
      industryNote: 'Over-sizing in congested blocks triggers placement legalization cascades that can actually *lengthen* wires and worsen timing! Always watch area budgets.',
      edaCommand: 'openroad> repair_timing -setup -setup_margin 0.05',
    },
  },
  {
    id: 'd14-l1',
    day: 14,
    moduleId: 'm5',
    workbench: 'timing',
    title: 'Catch & Fix a Fast-Path Hold Violation',
    duration: '15 min',
    prompt: 'At cold/fast FF -40°C with +180 ps clock skew, fast data races through TOO EARLY! Insert Hold Delay Buffers (dlygate) until Hold Slack ≥ 0 ps.',
    setup: () => ({
      timing: {
        clockPeriodPs: 1350,
        clockSkewPs: 180,
        clockJitterPs: 0,
        drives: [2, 2, 2, 2],
        holdBuffers: 0,
        fastPathMode: true,
        corner: 'ff',
      },
    }),
    specs: ({ timingSolved }) => [
      { label: `Hold Slack ${timingSolved.holdSlackPs >= 0 ? '+' : ''}${timingSolved.holdSlackPs} ps`, ok: timingSolved.holdMet },
      { label: `Hold Buffers (${timingSolved.holdBuffers}) ≥ 1`, ok: timingSolved.holdBuffers >= 1 },
    ],
    deepDive: {
      concept: 'Hold violations are catastrophic: unlike Setup (which can be rescued by running a slower clock), Hold does NOT depend on clock period `T_clk` at all! If new data races past `FF_capture` before `t_hold` finishes, the chip is permanently broken at every frequency.',
      equation: 'Hold Slack = (t_clk_q_min + t_comb_min) − (t_skew + t_hold) ≥ 0   (Independent of T_clk!)',
      industryNote: 'Foundries never waive Hold violations. Physical Design engineers insert dedicated slow `sky130_fd_sc_hd__dlygate4sd3_1` delay cells to pad fast paths cleanly.',
      edaCommand: 'sta> report_checks -path_delay min   # Must be >= 0 ps at FF -40°C!',
    },
  },
  {
    id: 'd14-l2',
    day: 14,
    moduleId: 'm5',
    workbench: 'timing',
    title: 'Useful Clock Skew Engineering',
    duration: '16 min',
    prompt: 'At an aggressive T_clk = 1200 ps (SS 100°C), even ×2/×4 gates fall short! Open the Timing Strip and dial positive Useful Clock Skew (≥ +100 ps) while keeping FF Hold ≥ 0 ps.',
    setup: () => ({
      timing: {
        clockPeriodPs: 1200,
        clockSkewPs: 0,
        clockJitterPs: 0,
        drives: [2, 2, 2, 2],
        holdBuffers: 0,
        fastPathMode: false,
        corner: 'ss',
      },
    }),
    specs: ({ state, timingSolved }) => [
      { label: `Clock Skew +${state.timing.clockSkewPs} ps ≥ +100 ps`, ok: state.timing.clockSkewPs >= 100 },
      { label: `SS Setup ${timingSolved.multiCorner.ssSetupSlackPs >= 0 ? '+' : ''}${timingSolved.multiCorner.ssSetupSlackPs} ps`, ok: timingSolved.multiCorner.ssSetupMet },
      { label: `FF Hold ${timingSolved.multiCorner.ffHoldSlackPs >= 0 ? '+' : ''}${timingSolved.multiCorner.ffHoldSlackPs} ps`, ok: timingSolved.multiCorner.ffHoldMet },
    ],
    deepDive: {
      concept: 'Positive clock skew delays the clock arriving at `FF_capture` relative to `FF_launch` — deliberately "borrowing" extra picoseconds from the next pipeline stage! Watch the 3D serpentine copper skew coil expand along the clock spine.',
      equation: 'Positive t_skew helps Setup (+t_skew) but hurts Hold (−t_skew)!',
      industryNote: 'High-frequency CPU teams (5+ GHz x86/ARM cores) use **Useful Skew** routinely during Clock Tree Synthesis (CTS) to squeeze an extra 8%–12% clock speed out of critical ALU loops.',
      edaCommand: 'openroad> clock_tree_synthesis -apply_useful_skew',
    },
  },
  {
    id: 'd15-l1',
    day: 15,
    moduleId: 'm5',
    workbench: 'timing',
    title: 'PLL Clock Uncertainty & Jitter Margin',
    duration: '15 min',
    prompt: 'Real PLL clocks wobble! With 90 ps Clock Uncertainty (jitter) active at T_clk = 1400 ps, inspect the Timing Waveform instrument and close SS Setup ≥ 0 ps.',
    setup: () => ({
      timing: {
        clockPeriodPs: 1400,
        clockSkewPs: 0,
        clockJitterPs: 90,
        drives: [1, 2, 1, 1],
        holdBuffers: 0,
        fastPathMode: false,
        corner: 'ss',
      },
    }),
    specs: ({ state, timingSolved }) => [
      { label: `SS Setup ${timingSolved.multiCorner.ssSetupSlackPs >= 0 ? '+' : ''}${timingSolved.multiCorner.ssSetupSlackPs} ps`, ok: timingSolved.multiCorner.ssSetupMet },
      { label: `Timing Wave Inspected`, ok: state.instrumentsInspected.has('timing') },
    ],
    deepDive: {
      concept: 'No physical oscillator is perfectly periodic. Power-supply noise and thermal phase noise cause cycle-to-cycle **Clock Jitter** (`set_clock_uncertainty` in `.sdc`). Because worst-case jitter can pull the capture edge early, it steals straight out of your Setup margin.',
      equation: 'Effective Setup Budget = T_clk − t_setup − t_uncertainty',
      industryNote: 'Every real `.sdc` constraint file reserves `50–150 ps` of `set_clock_uncertainty` for PLL jitter and unmodeled on-chip variation (OCV) guardband.',
      edaCommand: 'set_clock_uncertainty 0.090 [get_clocks clk]   # 90 ps jitter guardband',
    },
  },
  {
    id: 'd15-l2',
    day: 15,
    moduleId: 'm5',
    workbench: 'timing',
    title: 'Multi-Corner Sign-Off & .sdc Export',
    duration: '16 min',
    prompt: 'Close BOTH SS 100°C Setup AND FF -40°C Hold simultaneously under 60 ps jitter at T_clk = 1320 ps, then inspect your OpenSTA Report & .sdc in EDA.',
    setup: () => ({
      timing: {
        clockPeriodPs: 1320,
        clockSkewPs: 120,
        clockJitterPs: 60,
        drives: [1, 1, 1, 1],
        holdBuffers: 0,
        fastPathMode: false,
        corner: 'ss',
      },
    }),
    specs: ({ state, timingSolved }) => [
      { label: `SS Setup + FF Hold PASS`, ok: timingSolved.multiCorner.signOffClean },
      { label: `OpenSTA / .sdc Reviewed`, ok: state.edaInspected.has('timing') },
    ],
    deepDive: {
      concept: 'Production timing sign-off requires simultaneous closure across opposite silicon extremes: **Slow-Hot (`SS 100°C`)** for Setup AND **Fast-Cold (`FF -40°C`)** for Hold, all governed by your Synopsys Design Constraints (`.sdc`) file.',
      equation: 'Sign-Off Clean ⇔ (WNS_setup@SS ≥ 0) ∧ (WNS_hold@FF ≥ 0)',
      industryNote: 'Download the `.sdc` file from the EDA Workbench — it is 100% syntactically valid for OpenSTA, OpenROAD, and OpenLane 2.',
      edaCommand: 'openroad> repair_timing -setup ; repair_timing -hold ; report_wns',
    },
  },

  /* ===================== MODULE 6: DAYS 16–18 (6T SRAM MEMORY) ===================== */
  {
    id: 'd16-l1',
    day: 16,
    moduleId: 'm6',
    workbench: 'sram',
    title: '6T Cross-Coupled Hold Stability',
    duration: '12 min',
    prompt: 'Explore the 3D 6-Transistor SRAM Bitcell in HOLD mode, toggle Stored Bit (0 ↔ 1), and open the Butterfly SNM oscilloscope.',
    setup: () => ({
      sram: { op: 'hold', storedBit: 1, cellRatio: 1.6, pullUpRatio: 0.85, corner: 'tt' },
    }),
    specs: ({ state, sramSolved }) => [
      { label: `Hold SNM ${Math.round(sramSolved.holdSnm_mV)} mV`, ok: sramSolved.holdSnm_mV >= 260 },
      { label: `Butterfly Curve Inspected`, ok: state.instrumentsInspected.has('sram') },
    ],
    deepDive: {
      concept: 'A 6T SRAM bitcell stores a single bit using two cross-coupled inverters (`M1–M4`) guarded by two Wordline-controlled Access NMOS (`M5–M6`). In HOLD (`WL = 0`), the cell is isolated from the bitlines and achieves its maximum Static Noise Margin (largest square fitting inside the Butterfly eye).',
      equation: 'Hold SNM = Side length of max inscribed square in Butterfly Curve (mV)',
      industryNote: 'Modern AI accelerators and CPUs pack hundreds of megabytes of 6T SRAM right onto the processor die because SRAM switches in < 300 ps without needing DRAM refresh.',
      edaCommand: 'ngspice sram_6t_butterfly.spice   # Extract Hold SNM eye',
    },
  },
  {
    id: 'd16-l2',
    day: 16,
    moduleId: 'm6',
    workbench: 'sram',
    title: 'Fix Read Disturb with Cell Ratio (CR)',
    duration: '15 min',
    prompt: 'In READ mode at CR = 0.90, Bitline current pulls the stored 0 node up and triggers a READ UPSET! Raise Cell Ratio CR ≥ 1.60 until Read SNM ≥ 175 mV.',
    setup: () => ({
      sram: { op: 'read', storedBit: 1, cellRatio: 0.9, pullUpRatio: 0.85, corner: 'tt' },
    }),
    specs: ({ state, sramSolved }) => [
      { label: `Mode: READ`, ok: state.sram.op === 'read' },
      { label: `Read SNM ${Math.round(sramSolved.readSnm_mV)} mV ≥ 175 mV`, ok: sramSolved.readSnm_mV >= 175 && !sramSolved.readUpset },
    ],
    deepDive: {
      concept: 'Before a READ, both Bitlines precharge to `VDD`. When `WL` turns ON, the precharged Bitline dumps current through Access FET `M5` into the `0` node (`Q̄`), forming a voltage divider against Pull-Down NMOS `M1`! If `M1` isn’t stronger than `M5`, `Q̄` rises past `V_th` and corrupts the stored bit!',
      equation: 'Cell Ratio  CR = (W/L)_pulldown / (W/L)_access   (Typically CR = 1.5–2.0)',
      industryNote: 'Watch the Pull-Down NMOS transistors physically widen in 3D as you raise `CR` — and watch the Butterfly Curve eye pop wide open on the oscilloscope!',
      edaCommand: 'XMN1 q qb gnd gnd nfet_01v8 W=0.72u   # CR = 1.71 vs M5 W=0.42u',
    },
  },
  {
    id: 'd17-l1',
    day: 17,
    moduleId: 'm6',
    workbench: 'sram',
    title: 'Write-Ability & Pull-Up Ratio (PR)',
    duration: '15 min',
    prompt: 'In WRITE mode at PR = 1.60, the overly strong Pull-Up PMOS overpowers the Access FET and stalls the Write! Lower Pull-Up Ratio PR until Write Margin ≥ 250 mV.',
    setup: () => ({
      sram: { op: 'write', storedBit: 1, cellRatio: 1.7, pullUpRatio: 1.6, corner: 'tt' },
    }),
    specs: ({ state, sramSolved }) => [
      { label: `Mode: WRITE`, ok: state.sram.op === 'write' },
      { label: `Write Margin ${Math.round(sramSolved.writeMargin_mV)} mV ≥ 250 mV`, ok: sramSolved.writeMargin_mV >= 250 && !sramSolved.writeFailed },
    ],
    deepDive: {
      concept: 'To WRITE a new bit, the write driver pulls one Bitline hard to `0 V`. The Access NMOS (`M5`) must overpower the Pull-Up PMOS (`M3`) holding the `1` node high! If Pull-Up Ratio `PR` is too large, the cell stubbornly refuses to flip.',
      equation: 'Pull-Up Ratio  PR = (W/L)_pullup / (W/L)_access   (Target PR ≤ 0.9–1.0)',
      industryNote: 'Notice the famous 6T SRAM sizing tug-of-war: READ wants a weak Access FET (high `CR`), while WRITE wants a strong Access FET (low `PR`)! This exact question is a classic NVIDIA/Apple memory-design interview favorite.',
      edaCommand: 'XMP1 q qb vdd vdd pfet_01v8 W=0.36u   # Weak pull-up for clean write',
    },
  },
  {
    id: 'd17-l2',
    day: 17,
    moduleId: 'm6',
    workbench: 'sram',
    title: 'Simultaneous Read/Write Stability Window',
    duration: '16 min',
    prompt: 'Find the compact sweet spot for CR and PR where Read SNM ≥ 180 mV, Write Margin ≥ 260 mV, AND bitcell area stays ≤ 2.35 µm²!',
    setup: () => ({
      sram: { op: 'read', storedBit: 1, cellRatio: 2.5, pullUpRatio: 1.4, corner: 'tt' },
    }),
    specs: ({ sramSolved }) => [
      { label: `RSNM ${Math.round(sramSolved.readSnm_mV)} mV ≥ 180 mV`, ok: sramSolved.readSnm_mV >= 180 },
      { label: `WM ${Math.round(sramSolved.writeMargin_mV)} mV ≥ 260 mV`, ok: sramSolved.writeMargin_mV >= 260 },
      { label: `Area ${sramSolved.cellAreaUm2.toFixed(2)} µm² ≤ 2.35 µm²`, ok: sramSolved.cellAreaUm2 <= 2.35 },
    ],
    deepDive: {
      concept: 'Because an L2 cache packs tens of millions of bitcells, every 0.1 µm² of wasted width multiplies across the entire die. Memory architects size `M1/M3/M5` to hit minimum silicon area while keeping BOTH Read SNM and Write Margin safely inside foundry targets.',
      equation: 'Read Stability (CR ↑)  ⇄  Write-Ability (PR ↓)  ⇄  Bitcell Density (Area ↓)',
      industryNote: 'Below 14 nm, random dopant variation makes 6T Read/Write trade-offs so tight that fabs add **8T SRAM** cells (dedicated read port) or negative bitline write-assist circuits!',
      edaCommand: 'openram> python3 openram.py sky130_sram_2kbyte.py',
    },
  },
  {
    id: 'd18-l1',
    day: 18,
    moduleId: 'm6',
    workbench: 'sram',
    title: 'SRAM Corner Stability (SS 100°C)',
    duration: '15 min',
    prompt: 'Switch the 6T SRAM to the worst-case Slow-Hot SS 100°C corner (1.60 V) and size CR & PR so BOTH Read SNM ≥ 155 mV and Write Margin ≥ 220 mV hold!',
    setup: () => ({
      sram: { op: 'read', storedBit: 1, cellRatio: 1.3, pullUpRatio: 1.1, corner: 'ss' },
    }),
    specs: ({ state, sramSolved }) => [
      { label: `Corner: SS 100°C (1.60V)`, ok: state.sram.corner === 'ss' },
      { label: `RSNM ${Math.round(sramSolved.readSnm_mV)} mV ≥ 155 mV`, ok: sramSolved.readSnm_mV >= 155 },
      { label: `WM ${Math.round(sramSolved.writeMargin_mV)} mV ≥ 220 mV`, ok: sramSolved.writeMargin_mV >= 220 },
    ],
    deepDive: {
      concept: 'Lowering supply voltage (`1.80 V → 1.60 V` at SS) shrinks the Butterfly eye dramatically! Minimum operating voltage (`V_min`) of an entire microprocessor is almost always limited by the single weakest 6T SRAM cell out of 100 million on the die.',
      equation: 'V_min (Chip Floor Voltage) ≈ Minimum V_DD where 6σ SRAM RSNM & WM > 0',
      industryNote: 'Memory teams run thousands of Monte Carlo SPICE trials (`mismatch=1`) across `SS`, `FF`, `SF`, and `FS` skewed corners to achieve 6-sigma yield.',
      edaCommand: 'ngspice> alterparam mc_switch=1 ; run 1000  # Monte Carlo yield',
    },
  },
  {
    id: 'd18-l2',
    day: 18,
    moduleId: 'm6',
    workbench: 'sram',
    title: 'Export sky130 6T SRAM SPICE Subcircuit',
    duration: '10 min',
    prompt: 'Verify a Read- & Write-stable 6T SRAM bitcell and open the EDA Workbench to review & export your 6-transistor sky130 .spice subcircuit.',
    setup: () => ({
      sram: { op: 'hold', storedBit: 1, cellRatio: 1.75, pullUpRatio: 0.8, corner: 'tt' },
    }),
    specs: ({ state, sramSolved }) => [
      { label: `Read & Write Stable`, ok: sramSolved.readStable && sramSolved.writeStable },
      { label: `SRAM .spice Inspected`, ok: state.edaInspected.has('sram') },
    ],
    deepDive: {
      concept: 'Your exported `.spice` deck defines a genuine 6-transistor `sky130_sram_6t` subcircuit (`XMN1`, `XMN2`, `XMP1`, `XMP2`, `XMA1`, `XMA2`) with exact micron dimensions ready to drop directly into `ngspice` or `Xschem`!',
      equation: '6T Subcircuit Ports: BL  BLB  WL  Q  Q_bar  VDD  GND',
      industryNote: 'Open-source SkyWater 130nm SRAM macros (`sky130_sram_1kbyte_1rw1r_32x256_8`) use this exact 6-transistor topology inside real taped-out RISC-V chips.',
      edaCommand: 'xschem sky130_sram_6t.sch   # Schematic capture & ngspice launch',
    },
  },

  /* ===================== MODULE 7: DAYS 19–21 (PHYSICAL DESIGN, IR, EM & TAPEOUT) ===================== */
  {
    id: 'd19-l1',
    day: 19,
    moduleId: 'm7',
    workbench: 'die',
    title: '5-Layer Metal Stack & Clock H-Tree',
    duration: '12 min',
    prompt: 'Explode the processor metal skyscraper ≥ 60% and switch View to Signals to inspect the symmetric Clock H-Tree and 5-layer copper routing.',
    setup: () => ({
      die: { explode: 0.05, viewMode: 'silicon', clockGhz: 2.6, pdnLevel: 'standard' },
    }),
    specs: ({ state }) => [
      { label: `Exploded ${Math.round(state.die.explode * 100)}% ≥ 60%`, ok: state.die.explode >= 0.6 },
      { label: `View: Signals & H-Tree`, ok: state.die.viewMode === 'signals' },
    ],
    deepDive: {
      concept: 'Local standard-cell connections sit on thin bottom layers (`li1`, `met1`, `met2`), medium highways route block buses (`met3`, `met4`), and thick top metal (`met5`) carries heavy power straps. A symmetric H-Tree distributes the gigahertz clock with minimal skew.',
      equation: 'Equal path length from PLL → H-Tree leaves ⇒ Clock Skew ≈ 0 ps',
      industryNote: 'SkyWater 130nm features `li1` + 5 metal layers (`met1–met5`), where `met5` is `1.26 µm` thick specifically for low-resistance power distribution.',
      edaCommand: 'openroad> clock_tree_synthesis -root_buf sky130_fd_sc_hd__clkbuf_16',
    },
  },
  {
    id: 'd19-l2',
    day: 19,
    moduleId: 'm7',
    workbench: 'die',
    title: 'Power Delivery & IR Voltage Drop',
    duration: '15 min',
    prompt: 'In IR Drop view at 4.0 GHz, voltage droops > 100 mV across the ALUs! Reinforce the Metal 5 PDN grid (PDN 2×) to bring IR Drop ≤ 60 mV.',
    setup: () => ({
      die: { explode: 0.45, viewMode: 'irDrop', clockGhz: 4.0, pdnLevel: 'standard' },
    }),
    specs: ({ state, dieMetrics }) => [
      { label: `View: IR Drop`, ok: state.die.viewMode === 'irDrop' },
      { label: `IR Drop ${dieMetrics.irDropMv} mV ≤ 60 mV`, ok: dieMetrics.irSignOffPass },
    ],
    deepDive: {
      concept: 'Simultaneous transistor switching draws huge current bursts through finite copper resistance (`ΔV = I · R_pdn`). Excessive IR voltage drop starves ALU transistors of supply voltage and causes surprise timing failures on silicon!',
      equation: 'ΔV_IR = I_peak · R_PDN   (Foundry target < 3–5% of V_DD, i.e., ≤ 60 mV)',
      industryNote: 'Reinforcing `PDN_VPITCH / PDN_HPITCH` in OpenLane adds parallel `met4/met5` copper straps overhead — cutting `R_pdn` more than 2.5×.',
      edaCommand: 'openroad> analyze_power_grid -net VPWR   # Check worst-case IR drop',
    },
  },
  {
    id: 'd20-l1',
    day: 20,
    moduleId: 'm7',
    workbench: 'die',
    title: 'Electromigration (EM) Reliability Sign-Off',
    duration: '15 min',
    prompt: 'At 4.8 GHz with standard PDN 1×, extreme current density exceeds copper Electromigration limits (> 1.8 mA/µm)! Reinforce PDN 2× and budget clock to hit EM ≤ 1.80 mA/µm at ≥ 3.6 GHz.',
    setup: () => ({
      die: { explode: 0.5, viewMode: 'irDrop', clockGhz: 4.8, pdnLevel: 'standard' },
    }),
    specs: ({ state, dieMetrics }) => [
      { label: `Clock ${state.die.clockGhz.toFixed(1)} GHz ≥ 3.6 GHz`, ok: state.die.clockGhz >= 3.6 },
      { label: `EM Density ${dieMetrics.emDensity_mAum.toFixed(2)} ≤ 1.80 mA/µm`, ok: dieMetrics.emPass },
    ],
    deepDive: {
      concept: 'At extreme current densities, rushing electrons physically transfer momentum to copper metal atoms ("electron wind"), slowly pushing metal downstream until microscopic voids open a wire or hillocks short an adjacent track — killing the chip months after shipping!',
      equation: 'Black’s Equation:  MTTF ∝ J⁻ⁿ · exp(E_a / kT)   (Current density J & temp T)',
      industryNote: 'Foundry PDKs enforce strict maximum RMS/DC current density rules per metal layer (`mA/µm` of strap width). Widening top-metal PDN straps directly prevents Electromigration wear-out.',
      edaCommand: 'openroad> analyze_power_grid -net VPWR -em   # Verify current density',
    },
  },
  {
    id: 'd20-l2',
    day: 20,
    moduleId: 'm7',
    workbench: 'die',
    title: 'Thermal Power Envelope (P = αCV²f)',
    duration: '15 min',
    prompt: 'Switch to Thermal view, observe 4.8 GHz execution core hotspots, then tune frequency & PDN to sustain ≥ 3.2 GHz while keeping Peak Temp ≤ 82 °C.',
    setup: () => ({
      die: { explode: 0.55, viewMode: 'thermal', clockGhz: 4.8, pdnLevel: 'reinforced' },
    }),
    specs: ({ state, dieMetrics }) => [
      { label: `Clock ${state.die.clockGhz.toFixed(1)} GHz ≥ 3.2 GHz`, ok: state.die.clockGhz >= 3.2 },
      { label: `Peak ${Math.round(dieMetrics.peakTempC)}°C ≤ 82°C`, ok: dieMetrics.peakTempC <= 82 },
    ],
    deepDive: {
      concept: 'Dynamic power scales linearly with frequency `f` AND quadratically with supply voltage `V²`. Since pushing frequency higher requires higher `V_core` (DVFS), power climbs almost cubically — heating dense ALU cores far hotter than quieter SRAM cache arrays.',
      equation: 'P_total = α · C · V² · f  +  I_leak(T) · V',
      industryNote: 'Thermal density limits ended Dennard scaling around 2005, shifting the entire semiconductor industry toward multi-core architectures and specialized accelerators.',
      edaCommand: 'sta> report_power   # Inspect internal, switching, and leakage watts',
    },
  },
  {
    id: 'd21-l1',
    day: 21,
    moduleId: 'm7',
    workbench: 'die',
    title: 'Multi-Discipline Foundry Sign-Off Audit',
    duration: '15 min',
    prompt: 'Achieve simultaneous Physical Sign-Off on your processor die: IR Drop ≤ 60 mV, Electromigration ≤ 1.80 mA/µm, AND Peak Thermal ≤ 85 °C at ≥ 3.4 GHz!',
    setup: () => ({
      die: { explode: 0.5, viewMode: 'thermal', clockGhz: 4.5, pdnLevel: 'standard' },
    }),
    specs: ({ state, dieMetrics }) => [
      { label: `Clock ${state.die.clockGhz.toFixed(1)} GHz ≥ 3.4 GHz`, ok: state.die.clockGhz >= 3.4 },
      { label: `IR ${dieMetrics.irDropMv}mV · EM ${dieMetrics.emDensity_mAum.toFixed(2)}`, ok: dieMetrics.irSignOffPass && dieMetrics.emPass },
      { label: `Peak ${Math.round(dieMetrics.peakTempC)}°C ≤ 85°C`, ok: dieMetrics.thermalPass },
    ],
    deepDive: {
      concept: 'Before a foundry ever cuts quartz photomasks, a chip must clear EVERY sign-off gate simultaneously: Physical (`DRC`, `LVS`, `Antenna`), Timing (`OpenSTA SS/FF Setup & Hold`), Memory (`6T SRAM SNM`), and Power/Reliability (`IR Drop`, `Electromigration`, `Thermal`).',
      equation: 'Tapeout Gate = DRC ∧ LVS ∧ STA(SS+FF) ∧ SRAM ∧ IR ∧ EM ∧ Thermal',
      industryNote: 'Clearing all sign-off checklists cleanly is the defining milestone celebrated as "Tapeout" across every semiconductor company on Earth.',
      edaCommand: 'openlane --pdk sky130A --run-tag tapeout_rc1 config.json',
    },
  },
  {
    id: 'd21-l2',
    day: 21,
    moduleId: 'm7',
    workbench: 'die',
    title: 'Final GDSII Tapeout & OpenLane Bundle',
    duration: '20 min',
    prompt: 'Open the EDA Workbench on Tapeout to inspect your complete multi-discipline Sign-Off Scorecard and export your real OpenLane 2 sky130A config.json!',
    setup: () => ({
      die: { explode: 0.45, viewMode: 'silicon', clockGhz: 3.5, pdnLevel: 'reinforced' },
    }),
    specs: ({ state, dieMetrics }) => [
      { label: `Physical Sign-Off Clean`, ok: dieMetrics.irSignOffPass && dieMetrics.emPass && dieMetrics.thermalPass },
      { label: `OpenLane Bundle Reviewed`, ok: state.edaInspected.has('die') },
    ],
    deepDive: {
      concept: 'You have mastered the complete SkyWater 130nm silicon stack from quantum-scale channel inversion and 6T SRAM butterfly stability through real Magic DRC/Graph-LVS, Verilog synthesis, OpenSTA timing closure, and multi-layer PDN tapeout!',
      equation: 'RTL (.v) → Synthesis → Floorplan & CTS → Routing → OpenSTA + DRC + LVS + IR/EM → GDSII',
      industryNote: 'Ready to hold your own real silicon chip in your hand? Export your `.v`, `.sdc`, and `config.json` from SILICA and run `openlane --pdk sky130A config.json` — or submit to **Tiny Tapeout** (`tinytapeout.com`) for an affordable real SkyWater 130nm shuttle!',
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
