/**
 * Top-level 6 interactive 3D VLSI workbenches (SkyWater 130nm end-to-end flow).
 */

export const WORKBENCHES = [
  { id: 'mosfet', index: '01', title: 'Device', fullTitle: 'sky130 MOSFET Physics & Sizing' },
  { id: 'cmos', index: '02', title: 'CMOS', fullTitle: 'Standard Cells, Skew & Power' },
  { id: 'fab', index: '03', title: 'Layout', fullTitle: 'sky130A Mask, DRC, LVS & Fab' },
  { id: 'rtl', index: '04', title: 'RTL', fullTitle: 'Verilog Synthesis → sky130_fd_sc_hd' },
  { id: 'timing', index: '05', title: 'Timing', fullTitle: 'OpenSTA Setup & Hold Closure' },
  { id: 'die', index: '06', title: 'Tapeout', fullTitle: 'Floorplan, IR Drop & GDSII Sign-Off' },
];

export const FAB_STAGES = [
  {
    step: 0,
    short: 'Wafer',
    title: 'Monocrystalline Silicon',
    caption: 'Ultra-pure P-type silicon disc sliced from a single crystal ingot.',
  },
  {
    step: 1,
    short: 'Well & Tap',
    title: 'Ion Implantation & Latch-Up Taps',
    caption: 'Phosphorus/boron implant N-Wells, active diffusions, and ntap/ptap bulk ties.',
  },
  {
    step: 2,
    short: 'UV Litho',
    title: 'Deep-UV Photolithography',
    caption: 'Actinic light projects your quartz reticle onto golden photoresist.',
  },
  {
    step: 3,
    short: 'Poly Gate',
    title: 'Oxide & 150nm Polysilicon',
    caption: 'Nanometer-thin SiO₂ glass and salicided polysilicon form self-aligned FETs.',
  },
  {
    step: 4,
    short: 'licon',
    title: 'ILD Oxide & Contact Vias',
    caption: 'Frosted dielectric insulates gates while tungsten licon contacts land on silicon.',
  },
  {
    step: 5,
    short: 'met1',
    title: 'Local Interconnect & Power-Up',
    caption: 'Brushed copper Metal 1 wires the sky130 cell — live currents flow immediately.',
  },
];
