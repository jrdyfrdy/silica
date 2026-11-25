/**
 * Bite-sized, progressive VLSI learning chapters.
 * Each step has ONE clear physical action, zero wall-of-text clutter,
 * and an optional concise "Why?" explanation on demand.
 */

export const CHAPTERS = [
  {
    id: 'mosfet',
    index: '01',
    title: 'Transistor',
    fullTitle: 'The Microscopic Valve',
    tagline: 'How an electric field carves a river of electrons inside solid silicon.',
    steps: [
      {
        id: 'open-channel',
        title: 'Invert the channel',
        prompt: 'Raise Gate Voltage above 0.70 V to pull electrons beneath the glass oxide.',
        why: 'The polysilicon gate and silicon act like a microscopic capacitor. Above threshold (0.65 V), the vertical electric field attracts free electrons into a thin conductive bridge between Source and Drain.',
        check: (s) => s.mosfet.polarity === 'nmos' && s.mosfet.vGate >= 0.75,
      },
      {
        id: 'drive-current',
        title: 'Push current into saturation',
        prompt: 'Keep Gate near 1.4 V and sweep Drain Voltage past 1.1 V to watch pinch-off.',
        why: 'As Drain voltage grows stronger than the gate overdrive, the channel tapers down near the drain — yet electrons still sprint across the high-field zone at constant saturation current.',
        check: (s) =>
          s.mosfet.polarity === 'nmos' &&
          s.mosfet.vGate >= 1.1 &&
          s.mosfet.vDrain >= 1.1,
      },
      {
        id: 'flip-polarity',
        title: 'Meet the complement (PMOS)',
        prompt: 'Switch to PMOS and lower Gate Voltage below 0.90 V to release warm hole carriers.',
        why: 'PMOS is the exact mirror twin of NMOS: it conducts when the Gate is LOW instead of HIGH. Pairing both types lets chips compute with near-zero idle power.',
        check: (s) => s.mosfet.polarity === 'pmos' && s.mosfet.vGate <= 0.9,
      },
    ],
  },
  {
    id: 'cmos',
    index: '02',
    title: 'CMOS Logic',
    fullTitle: 'Zero-Power Switching',
    tagline: 'Why pairing NMOS and PMOS powers every smartphone and supercomputer.',
    steps: [
      {
        id: 'invert-signal',
        title: 'Flip an inverter',
        prompt: 'Toggle Input A from 0 to 1 and watch one channel open as its twin snaps shut.',
        why: 'At steady state, either the upper PMOS or lower NMOS is completely off — so there is never a direct short from VDD to GND. Energy is only spent during the brief switching pulse.',
        check: (s) => s.cmos.gateType === 'inv' && s.cmos.inputA === 1,
      },
      {
        id: 'nand-logic',
        title: 'Unlock universal NAND',
        prompt: 'Switch to NAND2 and set both Input A and B to 1 to pull the output LOW.',
        why: 'In a NAND gate, two NMOS transistors stand in series (both must conduct to pull LOW) while two PMOS stand in parallel. Every computer in existence can be built purely from NAND gates.',
        check: (s) =>
          s.cmos.gateType === 'nand' &&
          s.cmos.inputA === 1 &&
          s.cmos.inputB === 1,
      },
      {
        id: 'slow-motion',
        title: 'Catch the switching pulse',
        prompt: 'Enable Slow-Mo and flip Input A to inspect the fleeting capacitive current burst.',
        why: 'Most chip heat comes from charging and discharging tiny wire capacitances billions of times per second — which is why lowering supply voltage dramatically saves battery.',
        check: (s) => s.cmos.slowMo === true,
      },
    ],
  },
  {
    id: 'fab',
    index: '03',
    title: 'Mask & Fab',
    fullTitle: 'Light Carves Silicon',
    tagline: 'Paint real mask geometries and watch deep-UV photolithography grow your chip.',
    steps: [
      {
        id: 'uv-exposure',
        title: 'Expose the wafer with UV light',
        prompt: 'Scrub or play Fabrication to Stage 3 (UV Litho) to project the photomask onto silicon.',
        why: 'Modern fabs shine extreme ultraviolet light through precision quartz reticles, printing features smaller than a virus onto light-sensitive photoresist coating the silicon wafer.',
        check: (s) => s.fab.step >= 2,
      },
      {
        id: 'complete-metallization',
        title: 'Finish copper metallization',
        prompt: 'Advance to Stage 6 (Copper Metal 1) to wire the transistors and power up live currents.',
        why: 'After polysilicon gates are carved, tungsten vias punch through insulating glass so copper Metal 1 tracks can link transistors into functioning logic gates.',
        check: (s) => s.fab.step >= 5,
      },
      {
        id: 'paint-mask',
        title: 'Edit the silicon blueprint',
        prompt: 'Open Edit Mask and switch to NAND2 or paint a new Polysilicon gate across Active silicon.',
        why: 'Wherever a Polysilicon stripe crosses an Active diffusion region, a physical MOSFET is born automatically during self-aligned fabrication.',
        check: (s) => s.fab.editedOrSwitched === true,
      },
    ],
  },
  {
    id: 'die',
    index: '04',
    title: 'Processor Die',
    fullTitle: 'From One Gate to Billions',
    tagline: 'Peel apart a living multi-layer silicon die, clock waves, and thermal hotspots.',
    steps: [
      {
        id: 'explode-stack',
        title: 'Reveal the metal skyscraper',
        prompt: 'Drag Explode Layers above 55% to lift the heat spreader and multi-layer copper stack.',
        why: 'A modern processor is a microscopic metropolis: tiny transistors sit on the ground floor while 10+ stacked copper highway layers route power and signals overhead.',
        check: (s) => s.die.explode >= 0.55,
      },
      {
        id: 'thermal-view',
        title: 'Feel frequency and heat',
        prompt: 'Switch View to Thermal and push Clock above 4.0 GHz to see hotspots emerge.',
        why: 'Dynamic power follows P = α·C·V²·f. Raising clock frequency also demands higher voltage, causing execution ALUs to heat up much faster than cooler SRAM cache banks.',
        check: (s) => s.die.viewMode === 'thermal' && s.die.clockGhz >= 4.0,
      },
    ],
  },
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
    short: 'Well & Diff',
    title: 'Ion Implantation',
    caption: 'Phosphorus and boron atoms implant N-Wells and active source/drain regions.',
  },
  {
    step: 2,
    short: 'UV Litho',
    title: 'Deep-UV Photolithography',
    caption: 'Actinic light shines through a quartz reticle to pattern golden photoresist.',
  },
  {
    step: 3,
    short: 'Poly Gate',
    title: 'Oxide & Polysilicon',
    caption: 'Nanometer-thin SiO₂ glass and polysilicon gates form self-aligned transistors.',
  },
  {
    step: 4,
    short: 'Vias',
    title: 'Dielectric & Tungsten Vias',
    caption: 'Frosted oxide insulates gates while vertical tungsten pillars drill contacts.',
  },
  {
    step: 5,
    short: 'Copper M1',
    title: 'Copper Damascene & Power-Up',
    caption: 'Brushed copper Metal 1 connects the circuit — currents flow immediately.',
  },
];
