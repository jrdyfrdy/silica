/**
 * SILICA — Plain-English Discovery Guides, Friendly Chapters & 3D Part Spotlights.
 *
 * Pure ESM data & live-feedback helpers (zero React/DOM dependencies, 100% Node-safe).
 * Pairs every one of the 7 workbenches and all 42 Academy labs (`d1-l1` .. `d21-l2`)
 * with calm, zero-jargon intuition, progressive control disclosure, curated 3D
 * spotlights, and live plain-English physical narration.
 */

/* ============================================================================
 * 1. Friendly Chapter Naming (Zero Unexplained Jargon)
 * ============================================================================ */

export const FRIENDLY_WORKBENCHES = {
  mosfet: {
    num: 'Chapter 1',
    friendlyName: 'Inside a Switch',
    shortName: 'Switch',
    tagline: 'See how a gentle electric field turns solid silicon into a glowing wire with zero moving parts.',
  },
  cmos: {
    num: 'Chapter 2',
    friendlyName: 'Logic Gates',
    shortName: 'Logic',
    tagline: 'Pair two opposite switches like a balanced seesaw to turn electricity into clean ones and zeros.',
  },
  fab: {
    num: 'Chapter 3',
    friendlyName: 'Printing with Light',
    shortName: 'Printing',
    tagline: 'Watch factories print microscopic circuits layer by layer with ultraviolet light and glass stencils.',
  },
  rtl: {
    num: 'Chapter 4',
    friendlyName: 'Code into Silicon',
    shortName: 'Code',
    tagline: 'Turn a few lines of hardware code into real 3D silicon building blocks wired together automatically.',
  },
  timing: {
    num: 'Chapter 5',
    friendlyName: 'The Speed Race',
    shortName: 'Speed',
    tagline: 'Coach a nanosecond relay race so data reaches the finish line right on time — never late, never early.',
  },
  sram: {
    num: 'Chapter 6',
    friendlyName: 'Memory Cells',
    shortName: 'Memory',
    tagline: 'Step inside a six-switch vault where two facing circuits hold onto a single bit of fast memory.',
  },
  die: {
    num: 'Chapter 7',
    friendlyName: 'The Full Chip',
    shortName: 'Full Chip',
    tagline: 'Zoom out to a five-story copper skyscraper powering billions of switches inside one processor.',
  },
};

/* ============================================================================
 * 2. Curated 3D Part Spotlights (Verified World Coordinates & Camera Poses)
 * ============================================================================ */

export const SCENE_HOTSPOTS = {
  mosfet: [
    {
      id: 'gate',
      shortLabel: 'The Gate',
      label: 'The Gate (Control Handle)',
      worldPos: [0, 2.28, 0],
      cameraPose: { pos: [4.2, 3.6, 4.7], target: [-0.25, 1.65, 0] },
      summary:
        'This top electrode is the control handle of the transistor. Raising its voltage projects an invisible electric field straight down into the silicon below.',
      analogy:
        'Think of it like a touch-free faucet handle — turning it up opens the flow underneath without anything physically moving.',
      spoken:
        'This is the Gate, the control handle of the switch. Raising its voltage sends an invisible electric field straight downward, opening a conductive path inside the silicon without a single moving part.',
    },
    {
      id: 'oxide',
      shortLabel: 'Atomic Glass',
      label: 'Atomic-Thin Glass (SiO₂)',
      worldPos: [0, 1.52, 0.85],
      cameraPose: { pos: [4.1, 2.65, 4.6], target: [-0.25, 1.35, 0.25] },
      summary:
        'A sheet of ultra-pure glass only a few dozen atoms thick sits right under the Gate. It completely blocks electricity from leaking out the top while letting the electric field reach right through.',
      analogy:
        'Like holding a magnet above a pane of glass to slide a steel marble underneath — the force passes through, even though nothing touches.',
      spoken:
        'Right beneath the Gate sits a razor-thin sheet of silicon dioxide glass, only a few dozen atoms thick. It blocks electricity from leaking upward while letting the control field reach straight into the silicon below.',
    },
    {
      id: 'channel',
      shortLabel: 'Electron River',
      label: 'The Electron River (Channel)',
      worldPos: [0, 1.26, 0.98],
      cameraPose: { pos: [4.3, 2.45, 4.8], target: [-0.25, 1.15, 0.3] },
      summary:
        'Normally this dark silicon blocks electricity. Once Gate Voltage crosses the turn-on point, free electrons gather right under the glass and form a glowing conductive bridge.',
      analogy:
        'Like a dry riverbed that suddenly fills with rushing water the instant you lift the dam gate.',
      spoken:
        'Here is the Channel — the glowing electron river itself. Normally dark silicon blocks current, but once Gate Voltage rises past threshold, free electrons gather right under the glass and carry electricity smoothly across.',
    },
    {
      id: 'terminals',
      shortLabel: 'Copper Rails',
      label: 'Source & Drain Copper Rails',
      worldPos: [2.14, 2.14, 0],
      cameraPose: { pos: [5.4, 3.6, 5.4], target: [0.4, 1.45, 0] },
      summary:
        'These heavy copper columns connect the switch to the rest of the chip. Electrons enter from the Source on one side and are pulled out through the Drain on the other.',
      analogy:
        'Think of them as the inlet and outlet pipes attached to either side of your electronic water valve.',
      spoken:
        'These brushed copper towers are the Source and Drain terminals, wiring our tiny switch to the rest of the microchip. Electrons enter from the Source and rush across to the Drain whenever the channel opens.',
    },
  ],

  cmos: [
    {
      id: 'pmos',
      shortLabel: 'Top Switch',
      label: 'Top Switch (PMOS Pull-Up)',
      worldPos: [-0.2, 1.0, -1.25],
      cameraPose: { pos: [5.2, 4.6, 5.1], target: [0.05, 0.9, -0.6] },
      summary:
        'The upper switch connects the output to the positive power rail. It turns ON when the input is 0 and turns completely OFF when the input is 1.',
      analogy:
        'Like the high side of a playground seesaw — when it lifts the output up to 1, the bottom switch politely steps out of the way.',
      spoken:
        'Up top sits the PMOS pull-up switch, wired directly to the power rail. Whenever the input is zero, this switch closes and lifts the output cleanly up to a bright logic one.',
    },
    {
      id: 'nmos',
      shortLabel: 'Bottom Switch',
      label: 'Bottom Switch (NMOS Pull-Down)',
      worldPos: [-0.2, 1.0, 1.25],
      cameraPose: { pos: [5.2, 4.4, 6.2], target: [0.05, 0.9, 0.5] },
      summary:
        'The lower switch connects the output down to ground (0 volts). It turns ON when the input is 1, snapping the output down to a crisp binary 0.',
      analogy:
        'Like a drain valve at the bottom of a tank — opening it empties the output down to zero volts while the top faucet stays shut.',
      spoken:
        'Down in front sits the NMOS pull-down switch, connected straight to electrical ground. When the input flips to one, this switch opens and drains the output briskly down to logic zero.',
    },
    {
      id: 'output',
      shortLabel: 'Output Beacon',
      label: 'Output Signal Beacon',
      worldPos: [2.85, 1.66, 0],
      cameraPose: { pos: [5.9, 4.1, 5.3], target: [1.1, 1.15, 0] },
      summary:
        'This central node shows the final decision of your logic gate — glowing warm amber for Logic 1 (1.8 V) and cool cyan-blue for Logic 0 (0 V).',
      analogy:
        'Like a crisp traffic light at the exit of the gate, passing a clean 1 or 0 onward to the next stage of the chip.',
      spoken:
        'Here is the Output Signal Beacon, broadcasting the final answer of the logic gate. It glows warm amber when pulled high to logic one, and cools to deep cyan when pulled down to logic zero.',
    },
    {
      id: 'rails',
      shortLabel: 'Power & Ground',
      label: 'Power (VDD) & Ground Rails',
      worldPos: [-1.4, 1.38, -2.32],
      cameraPose: { pos: [6.0, 4.9, 6.2], target: [0, 1.0, 0] },
      summary:
        'Two thick metal highways run along opposite edges of every logic cell: top Power (1.8 V) supplies Logic 1, while front Ground (0 V) anchors Logic 0.',
      analogy:
        'Think of them like the hot and cold supply mains running behind every appliance in a house.',
      spoken:
        'Running along the back and front edges are the Power and Ground rails. Because the top and bottom switches never stay on together, almost zero power leaks between these two rails while the gate rests.',
    },
  ],

  fab: [
    {
      id: 'lens',
      label: 'UV Light Lens & Quartz Stencil',
      worldPos: [0, 4.8, 0],
      cameraPose: { pos: [6.4, 5.4, 6.8], target: [0, 2.2, 0] },
      summary:
        'During the UV Light stage, deep-ultraviolet light shines through a patterned glass stencil and shrinks your circuit drawing onto the silicon below.',
      analogy:
        'Just like a movie projector shining light through film onto a screen — except shrunk down thousands of times smaller than a human hair.',
      spoken:
        'Hovering overhead during lithography is the ultraviolet projection lens and quartz stencil. A single flash of UV light prints millions of identical transistor patterns across the wafer at once.',
    },
    {
      id: 'wafer',
      label: 'Silicon Wafer Canvas',
      worldPos: [0, 0.48, 1.4],
      cameraPose: { pos: [5.5, 3.8, 6.0], target: [0, 0.7, 0] },
      summary:
        'Everything begins on a mirror-smooth slice of ultra-pure crystal silicon refined from ordinary sand. Carefully implanted wells turn regions into P-type or N-type pockets.',
      analogy:
        'Think of it as a spotless stone canvas where chemical "inks" are baked directly into the surface to create tiny electrical islands.',
      spoken:
        'Below lies the silicon wafer, a mirror-smooth crystal foundation refined from pure quartz sand. Factories implant microscopic pockets of atoms into this surface so opposite switches can live safely side by side.',
    },
    {
      id: 'poly',
      label: 'Printed Gates & Insulator',
      worldPos: [0, 0.96, 0],
      cameraPose: { pos: [4.8, 3.9, 5.0], target: [0, 0.9, 0] },
      summary:
        'Wherever these etched polysilicon stripes cross over active silicon islands, a working transistor is born automatically — no manual assembly needed.',
      analogy:
        'Like laying a narrow bridge across a stream: the crossing itself creates the valve that controls everything flowing underneath.',
      spoken:
        'These crisp etched stripes are the polysilicon gates resting on atomic-thin glass. Wherever a gate stripe crosses an active silicon island, a self-aligned transistor forms automatically.',
    },
    {
      id: 'metal',
      label: 'Copper Wiring Layer (Metal 1)',
      worldPos: [0.8, 1.28, 0.6],
      cameraPose: { pos: [5.2, 4.2, 5.4], target: [0, 1.0, 0] },
      summary:
        'Brushed copper bridges sit above an insulating blanket, reaching down through tiny silver contact pillars to wire individual transistors into a working circuit.',
      analogy:
        'Like an elevated road deck supported by vertical elevator shafts connecting down to the street level below.',
      spoken:
        'At the top of the cell sits Metal One, brushed copper wiring that links every transistor together. Tiny vertical contact pillars act like elevators, connecting these overhead copper roads down to the silicon below.',
    },
  ],

  rtl: [
    {
      id: 'cells',
      label: 'Standard Logic Blocks',
      worldPos: [0, 0.95, 0],
      cameraPose: { pos: [4.6, 4.6, 5.8], target: [0, 0.8, 0] },
      summary:
        'Each dark rectangular block is a pre-tested silicon logic gate (like AND, XOR, MUX, or a clocked memory Flip-Flop) generated automatically from your Verilog code.',
      analogy:
        'Think of them as standardized LEGO bricks — all sharing the exact same height so software can snap millions together in neat rows.',
      spoken:
        'These uniform dark blocks are standard logic cells, automatically built from your lines of Verilog code. Just like LEGO bricks of matching height, they snap into tidy rows to perform math, routing, and memory.',
    },
    {
      id: 'wires',
      label: 'Live Copper Signal Paths',
      worldPos: [0.8, 1.15, 0.4],
      cameraPose: { pos: [4.9, 4.5, 5.4], target: [0.3, 0.85, 0] },
      summary:
        'Copper traces carry ones and zeros from inputs on the left through each stage of logic blocks to the final outputs on the right — glowing cyan whenever a wire carries a 1.',
      analogy:
        'Like lit subway lines on a live transit map, letting you watch every decision ripple from left to right in real time.',
      spoken:
        'Weaving between the blocks are live copper signal paths. Flip an input switch and watch bright cyan pulses ripple from left to right as each gate computes its answer.',
    },
    {
      id: 'power',
      label: 'Power & Ground Rail Frame',
      worldPos: [0, 0.68, -2.14],
      cameraPose: { pos: [5.4, 4.8, 6.0], target: [0, 0.75, -0.4] },
      summary:
        'Every row of standard cells shares continuous top Power and bottom Ground rails so newly placed gates immediately receive clean electricity.',
      analogy:
        'Like an electrified model-train track — set any logic block down onto the rails and it powers up right away.',
      spoken:
        'Framing the entire row are shared Power and Ground rails. Because every standard cell fits this exact track height, automated chip software can pack tens of thousands of gates with clean power.',
    },
  ],

  timing: [
    {
      id: 'launch',
      label: 'Starting Line (Launch Flip-Flop)',
      worldPos: [-3.45, 1.15, 0.25],
      cameraPose: { pos: [-1.2, 4.0, 5.8], target: [-2.4, 0.95, 0.1] },
      summary:
        'On every beat of the chip’s clock, this starting Flip-Flop fires a fresh data pulse down the row of logic gates.',
      analogy:
        'Like the starting blocks of a relay race — the runner bursts forward the exact instant the starting pistol clicks.',
      spoken:
        'On the left stands the Launch Flip-Flop, the starting line of our nanosecond relay race. Every single clock tick, it releases a fresh cyan wave of data down the chain of logic gates.',
    },
    {
      id: 'gates',
      label: '4-Gate Relay Track',
      worldPos: [0, 0.92, 0.25],
      cameraPose: { pos: [2.2, 4.1, 6.2], target: [0, 0.85, 0.1] },
      summary:
        'Four real logic gates stand in a row between start and finish. Upgrading a gate from ×1 to ×2 or ×4 makes it physically wider and faster so data sprints across sooner.',
      analogy:
        'Like four relay teammates passing a baton — strengthening the slowest runner shaves precious picoseconds off the whole team’s time.',
      spoken:
        'In the middle sits the four-gate relay track where your signal actually computes. Clicking any gate makes it physically wider and stronger, helping the cyan data wave sprint faster to the finish.',
    },
    {
      id: 'clock',
      label: 'Clock Highway & Skew Coil',
      worldPos: [3.45, 1.48, -0.93],
      cameraPose: { pos: [5.4, 4.2, 4.8], target: [2.4, 1.2, -0.6] },
      summary:
        'This overhead gold path carries the rhythmic clock beat to the finish line. Adding positive Clock Skew stretches a copper detour coil to give slow data a few extra picoseconds.',
      analogy:
        'Like adding a gentle winding loop to the referee’s stopwatch wire so the finish whistle blows a split-second later.',
      spoken:
        'Overhead runs the gold Clock Highway with its adjustable serpentine coil. Adding useful clock skew stretches that copper detour, deliberately giving the finish line a few extra picoseconds to wait for slow data.',
    },
    {
      id: 'capture',
      label: 'Finish Line (Capture Flip-Flop)',
      worldPos: [3.45, 1.22, 0.25],
      cameraPose: { pos: [5.6, 3.8, 5.2], target: [2.6, 1.0, 0.2] },
      summary:
        'This finish-line register freezes the incoming answer on the next clock beat. If data arrives late (Setup error) or too early on a shortcut (Hold error), the wrong bit gets saved!',
      analogy:
        'Like a finish-line camera snapping a photo right on the chime — the runner must already be in frame, without the next runner photobombing too soon.',
      spoken:
        'On the right waits the Capture Flip-Flop, the finish line that locks in the answer. Data must arrive just before the clock chime without the next pulse crashing in too early.',
    },
  ],

  sram: [
    {
      id: 'latch',
      label: 'Memory Core (Q & Q̄ Pillars)',
      worldPos: [0, 1.65, 0.18],
      cameraPose: { pos: [3.8, 4.6, 5.5], target: [0, 1.2, 0.1] },
      summary:
        'Two opposite storage nodes — Q and Q-bar — lean against each other in a feedback loop. One glows warm gold (1) while its partner stays cool cyan (0), locking the bit in place.',
      analogy:
        'Like two bookends pushing gently toward each other so neither can tip over until you deliberately slide one aside.',
      spoken:
        'At the heart of the memory cell stand the Q and Q-bar pillars, wired back to back. One holds a warm gold one while its partner locks in a cool cyan zero, remembering your bit effortlessly while power stays on.',
    },
    {
      id: 'wordline',
      label: 'Access Door (Wordline Gate)',
      worldPos: [0, 1.38, 1.55],
      cameraPose: { pos: [3.8, 4.1, 5.8], target: [0, 1.05, 0.8] },
      summary:
        'This front control rail opens and closes the two guard switches connecting the memory core to the outside highways. When closed (HOLD), the bit stays sealed safely inside.',
      analogy:
        'Like the lock on a bank vault door — shut tight during Hold, unlocked only for the brief instant you need to Read or Write.',
      spoken:
        'Across the front runs the Wordline, the key that opens both access doors into the memory vault. While it stays low in Hold mode, the stored bit sits safely sealed away from outside noise.',
    },
    {
      id: 'bitlines',
      label: 'Data Highways (Bitlines)',
      worldPos: [-2.9, 1.6, 1.2],
      cameraPose: { pos: [-1.4, 4.8, 6.2], target: [-1.2, 1.1, 0.4] },
      summary:
        'These twin vertical copper rails carry data into and out of thousands of stacked memory cells — gently sensing the stored bit during Read, or overpowering it during Write.',
      analogy:
        'Like twin express lanes running past every apartment door, delivering new packages on Write and peeking inside on Read.',
      spoken:
        'Flanking both sides are the copper Bitlines, the data highways shared across a whole column of memory cells. During a Read they gently sense which pillar is low, and during a Write they drive a strong new bit inside.',
    },
  ],

  die: [
    {
      id: 'silicon',
      label: 'Silicon Transistor Floor',
      worldPos: [0, 0.82, 0.8],
      cameraPose: { pos: [5.6, 4.4, 6.0], target: [0, 0.8, 0] },
      summary:
        'At ground level sit billions of tiny switches grouped into specialized neighborhoods: fast math cores (ALUs), quiet memory caches (SRAM), and the central clock generator.',
      analogy:
        'Like the street-level city blocks of a metropolis, where busy factory districts run warmer than quiet storage neighborhoods.',
      spoken:
        'Down on the silicon floor live billions of transistors organized into city districts. Busy math cores generate the most heat, while neighboring memory caches stay noticeably calmer and cooler.',
    },
    {
      id: 'stack',
      label: '5-Layer Copper Skyscraper',
      worldPos: [0, 1.48, 0],
      cameraPose: { pos: [6.8, 5.2, 7.0], target: [0, 1.4, 0] },
      summary:
        'Stacked directly above the transistors are five criss-crossing stories of copper wires: skinny local lanes at the bottom and thick heavy-duty power highways across the roof.',
      analogy:
        'Like a five-level highway interchange built right over a city — local side streets downstairs, wide power freeways on top.',
      spoken:
        'Rising above the silicon floor is a five-layer copper skyscraper of microscopic wiring. Thin bottom lanes link neighboring switches, while thick top-floor straps deliver heavy electrical current across the entire chip.',
    },
    {
      id: 'wires',
      label: 'Gold Package Bond Wires',
      worldPos: [2.6, 0.65, 2.2],
      cameraPose: { pos: [6.4, 4.1, 6.6], target: [1.0, 0.7, 0.8] },
      summary:
        'Hair-thin gold arches leap from the edge of the delicate silicon square out to the sturdy dark package that plugs into a circuit board.',
      analogy:
        'Like suspension bridges connecting a tiny high-tech island out to the mainland roads of your phone or computer.',
      spoken:
        'Leaping off the edges of the silicon die are hair-thin gold bond wires. They bridge this microscopic world out to the sturdy chip package that connects to your computer motherboard.',
    },
  ],
};

/* ============================================================================
 * 3. All 42 Lab Discovery Guides (`d1-l1` through `d21-l2`)
 * ============================================================================ */

export const LAB_DISCOVERY_GUIDES = {
  /* --------------------- MODULE 1: MOSFET (DAYS 1–3) --------------------- */
  'd1-l1': {
    friendlyTitle: 'How a Switch Works Without Moving Parts',
    intuition:
      'Solid silicon normally blocks electricity like a closed bridge. Applying a gentle voltage to the top Gate pulls free electrons right under the thin glass layer, turning dark silicon into a glowing wire.',
    tryPrompt:
      'Slowly slide Gate Voltage past 0.85 V and watch the glowing cyan river of electrons ignite underneath the glass.',
    takeaway:
      'Every message, photo, and video on your phone is powered by billions of these tiny silent switches flipping on and off.',
    focusControls: ['vGate'],
    highlightControl: 'field-vgate',
    liveFeedback: ({ state, mosfetPhys }) => {
      const m = state?.mosfet || {};
      const vGate = Number(m.vGate ?? 0);
      if (m.polarity === 'pmos') {
        return 'You are looking at the opposite switch (PMOS). Switch back to NMOS to watch electrons gather as you raise Gate Voltage.';
      }
      if (vGate < 0.55) {
        return `${vGate.toFixed(2)} V — Still too gentle to pull electrons up beneath the glass. Slowly slide Gate Voltage to the right...`;
      }
      if (vGate < 0.85) {
        return `${vGate.toFixed(2)} V — Free electrons are starting to gather! A tiny bit more voltage opens the full river...`;
      }
      const ids = Number(mosfetPhys?.ids_mA ?? 0);
      return `Look at that glowing cyan river (${ids.toFixed(2)} mA)! Your electric field just turned dark silicon into a wire — slide it back and forth to feel where it turns on and off.`;
    },
  },

  'd1-l2': {
    friendlyTitle: 'Full Speed Ahead: The Pinch-Off Point',
    intuition:
      'Gate Voltage opens the path, while Drain Voltage is the electrical pressure pulling electrons across. Pull hard enough and the river narrows to a sharp tip near the Drain, locking into steady full-speed flow.',
    tryPrompt:
      'Keep Gate Voltage high and slide Drain Voltage past 1.10 V to watch the channel pinch near the right edge.',
    takeaway:
      'Analog sound and radio circuits rely on this steady "pinched" zone so signals stay crisp and predictable.',
    focusControls: ['vGate', 'vDrain'],
    highlightControl: 'field-vdrain',
    liveFeedback: ({ state, mosfetPhys }) => {
      const m = state?.mosfet || {};
      const vGate = Number(m.vGate ?? 0);
      const vDrain = Number(m.vDrain ?? 0);
      const ids = Number(mosfetPhys?.ids_mA ?? 0);
      const region = mosfetPhys?.region || 'Cutoff';
      if (region === 'Cutoff' || vGate < 1.15) {
        return `Gate Voltage (${vGate.toFixed(2)} V) is too low to keep the path wide open. Slide Gate Voltage up near 1.40 V first.`;
      }
      if (region !== 'Saturation') {
        return `Drain at ${vDrain.toFixed(2)} V (${ids.toFixed(2)} mA) — The river is flowing smoothly across, not pinched yet. Slide Drain Voltage further right!`;
      }
      if (vDrain < 1.1 || ids < 0.45) {
        return `Almost pinched! Keep sliding Drain Voltage past 1.10 V (now ${vDrain.toFixed(2)} V, ${ids.toFixed(2)} mA) to see full saturation.`;
      }
      return `Pinched off in Saturation at ${ids.toFixed(2)} mA! Even as Drain Voltage rises further, electrons sprint across the narrow tip at a rock-steady pace.`;
    },
  },

  'd2-l1': {
    friendlyTitle: 'Making the Pipe Wider for More Current',
    intuition:
      'Just like a wider garden hose carries more water at the same pressure, widening a transistor lets far more electrical current rush through. Chip designers keep the bridge short and simply widen it when they need extra muscle.',
    tryPrompt:
      'Keep Gate Length short at 150 nm and slide Channel Width wider until Drain Current reaches at least 1.60 mA — watch the 3D silicon widen live!',
    takeaway:
      'Inside real processors, switches driving long wires across the chip are built many times wider than tiny local switches.',
    focusControls: ['vGate', 'vDrain', 'sizing'],
    highlightControl: 'field-mosfet-w',
    liveFeedback: ({ state, mosfetPhys }) => {
      const m = state?.mosfet || {};
      const w = Math.round(m.widthNm ?? 420);
      const l = Math.round(m.lengthNm ?? 150);
      const ids = Number(mosfetPhys?.ids_mA ?? 0);
      if (l > 160) {
        return `Gate Length is ${l} nm — a longer bridge slows electrons down. Slide Gate Length back down to 150 nm for maximum speed.`;
      }
      if (ids < 1.0) {
        return `Channel Width ${w} nm gives ${ids.toFixed(2)} mA. Keep sliding Channel Width to the right and watch the 3D switch broaden into a wider highway!`;
      }
      if (ids < 1.6) {
        return `Getting strong! Channel Width ${w} nm is pushing ${ids.toFixed(2)} mA — widen just a little further to cross 1.60 mA.`;
      }
      return `Channel Width ${w} nm delivers ${ids.toFixed(2)} mA cleanly! Keeping Gate Length short while widening the channel multiplied your drive strength.`;
    },
  },

  'd2-l2': {
    friendlyTitle: 'The Opposite Switch — Tested in Extreme Heat',
    intuition:
      'A PMOS switch is the mirror twin of NMOS: it turns ON when Gate Voltage is low and carries positive charges that move about 2.5 times slower. Hot silicon makes atoms jiggle harder, slowing current down even more.',
    tryPrompt:
      'Select Hot · Slow (100°C) in the sizing bar, then widen Channel Width until current climbs back above 0.45 mA.',
    takeaway:
      'Every smartphone chip is engineered for worst-case blazing heat so it stays reliable even inside a hot car in summer.',
    focusControls: ['polarity', 'vGate', 'vDrain', 'sizing'],
    highlightControl: 'btn-mosfet-corner-ss',
    liveFeedback: ({ state, mosfetPhys }) => {
      const m = state?.mosfet || {};
      const ids = Number(mosfetPhys?.ids_mA ?? 0);
      if (m.polarity !== 'pmos') {
        return 'Click PMOS first so you can test the complementary positive-charge switch.';
      }
      if (m.corner !== 'ss') {
        return `Running cool right now (${ids.toFixed(2)} mA). Tap Hot · Slow to heat the silicon to 100°C and watch current drop!`;
      }
      if (ids < 0.45) {
        return `Hot silicon slowed current to ${ids.toFixed(2)} mA! Slide Channel Width wider (now ${m.widthNm} nm) — or lower Gate Voltage closer to 0 V — to reach 0.45 mA.`;
      }
      return `Recovered ${ids.toFixed(2)} mA even in blistering 100°C silicon! Widening the slower PMOS channel gives your chip real-world heat resilience.`;
    },
  },

  'd3-l1': {
    friendlyTitle: 'When a Switch Gets Too Short to Hold Steady',
    intuition:
      'When a transistor is super short, high Drain Voltage reaches sideways across the gap and tugs the switch slightly open on its own. Making the gate a bit longer shields the channel so current stays calm and flat.',
    tryPrompt:
      'Slide Gate Length up to at least 360 nm so the barrier tug (DIBL) drops to 25 mV or less — tap Graph to see the curve flatten!',
    takeaway:
      'Audio amplifiers and precision sensors deliberately use longer transistors to keep signals clean and distortion-free.',
    focusControls: ['vGate', 'vDrain', 'sizing', 'probe'],
    highlightControl: 'field-mosfet-l',
    liveFeedback: ({ state, mosfetPhys }) => {
      const l = Math.round(state?.mosfet?.lengthNm ?? 150);
      const dibl = Math.round(mosfetPhys?.dibl_mV ?? 60);
      if (l < 260) {
        return `At L = ${l} nm, the Drain is so close it tugs the barrier by ${dibl} mV! Slide Gate Length right to give the gate better control.`;
      }
      if (l < 360 || dibl > 25) {
        return `Much calmer at L = ${l} nm (barrier tug down to ${dibl} mV). Stretch Gate Length just past 360 nm to drop below 25 mV.`;
      }
      return `Steady and clean at L = ${l} nm (only ${dibl} mV pull)! Longer gates block sideways drain interference and keep analog signals rock-solid.`;
    },
  },

  'd3-l2': {
    friendlyTitle: 'Even "Off" Switches Drip a Tiny Bit of Power',
    intuition:
      'A real silicon switch never seals 100% watertight — even below turn-on voltage, a tiny trickle of energetic electrons still sneaks under the barrier. Warming the chip up makes that invisible standby drip grow several times larger.',
    tryPrompt:
      'Keep Gate Voltage low (≤ 0.40 V), tap Graph to open the live curve, and click Hot · Slow to see standby leakage jump.',
    takeaway:
      'Multiply that tiny microscopic drip by ten billion switches, and you have the exact reason phone batteries slowly drain overnight.',
    focusControls: ['vGate', 'vDrain', 'sizing', 'probe'],
    highlightControl: 'btn-toggle-probe',
    liveFeedback: ({ state, mosfetPhys }) => {
      const m = state?.mosfet || {};
      const vGate = Number(m.vGate ?? 0.25);
      const slope = Math.round(mosfetPhys?.subthresholdSlope_mVdec ?? 80);
      const inspected = Boolean(state?.instrumentsInspected?.has?.('mosfet'));
      if (vGate > 0.4 || mosfetPhys?.region !== 'Cutoff') {
        return `The switch is turned ON (${vGate.toFixed(2)} V). Slide Gate Voltage down below 0.40 V to inspect its "off" state trickle.`;
      }
      if (!inspected) {
        return `Switch is OFF at ${vGate.toFixed(2)} V (slope ${slope} mV/dec). Tap Graph in the dock to peek at the tiny invisible trickle!`;
      }
      if (m.corner !== 'ss') {
        return `Great — you can see the off-state curve at ${slope} mV/dec! Now click Hot · Slow in the sizing strip above the dock to heat the chip to 100°C.`;
      }
      return `At Hot 100°C, thermal energy flattens the turn-off slope to ${slope} mV/dec and quadruples standby trickle — real battery-saving physics in action!`;
    },
  },

  /* --------------------- MODULE 2: CMOS (DAYS 4–6) --------------------- */
  'd4-l1': {
    friendlyTitle: 'The Seesaw That Flips 0s and 1s',
    intuition:
      'A CMOS inverter pairs a top switch wired to Power with a bottom switch wired to Ground. Like a balanced seesaw, whenever one opens, the other closes — so electricity flips the output cleanly without wasting steady power.',
    tryPrompt:
      'Click Input A to flip it to 1, then tap Slow-Mo to watch the switches trade places in slow motion.',
    takeaway:
      'This zero-idle-waste seesaw trick is why billions of logic gates can run inside a slim laptop without melting.',
    focusControls: ['inputA', 'slowMo'],
    highlightControl: 'btn-cmos-input-a',
    liveFeedback: ({ state, cmosSolved }) => {
      const c = state?.cmos || {};
      const out = cmosSolved?.output ?? 1;
      if (c.inputA !== 1) {
        return `Input A is 0, so the top switch holds Output HIGH (1). Click Input A to flip the seesaw to 1!`;
      }
      if (!c.slowMo) {
        return `Nice flip! Input A = 1 shut the top switch and opened the bottom switch, snapping Output to ${out}. Now tap Slow-Mo to inspect the handoff.`;
      }
      return `In Slow-Mo, watch how only ONE switch stays on after the pulse settles (Output = ${out}) — almost zero electricity wasted while waiting!`;
    },
  },

  'd4-l2': {
    friendlyTitle: 'Making Up and Down Equally Fast',
    intuition:
      'When both switches are the exact same width, the slower top switch takes over twice as long to lift the output to 1 as the bottom switch takes to drop it to 0. Widening the top switch balances the race.',
    tryPrompt:
      'Slide Top Switch (Wp) wider until Rise/Fall drops to 1.12× or less — watch the upper transistor physically broaden in 3D!',
    takeaway:
      'Open any real chip standard-cell blueprint and you will immediately spot this wider upper lane built to keep rising and falling edges crisp.',
    focusControls: ['inputA', 'sizing'],
    highlightControl: 'field-cmos-wp',
    liveFeedback: ({ state, cmosSolved }) => {
      const wp = Math.round(state?.cmos?.wpNm ?? 420);
      const skew = Number(cmosSolved?.skewRatio ?? 2.5);
      const vm = Number(cmosSolved?.vMid ?? 0.7);
      const tpLH = Math.round(cmosSolved?.tpLH_ps ?? 100);
      const tpHL = Math.round(cmosSolved?.tpHL_ps ?? 40);
      if (skew > 1.12 && tpLH > tpHL) {
        return `Rising (${tpLH} ps) is still slower than falling (${tpHL} ps) — Rise/Fall ${skew.toFixed(2)}×. Slide Top Switch (Wp) wider (now ${wp} nm) to give the pull-up more muscle!`;
      }
      if (skew > 1.12 && tpHL > tpLH) {
        return `Now the top switch is stronger than the bottom (${skew.toFixed(2)}×)! Ease Top Switch (Wp) slightly back down so rise and fall match.`;
      }
      if (Math.abs(vm - 0.9) > 0.08) {
        return `Rise/Fall is tight (${skew.toFixed(2)}×), and switching midpoint is ${vm.toFixed(2)} V — nudge Top Switch (Wp) gently to center it near 0.90 V.`;
      }
      return `Perfect symmetry! At Wp = ${wp} nm, rise (${tpLH} ps) and fall (${tpHL} ps) match cleanly at ${skew.toFixed(2)}× with midpoint right at ${vm.toFixed(2)} V.`;
    },
  },

  'd5-l1': {
    friendlyTitle: 'The Chip World’s Favorite Decision Maker (NAND)',
    intuition:
      'A NAND gate puts two fast bottom switches in a row and two slower top switches side by side — so the output drops to 0 ONLY when both A and B are 1. That layout naturally balances their speeds without huge transistors.',
    tryPrompt:
      'Click Input A so both A = 1 and B = 1 pull Output to 0, then tune Top Switch (Wp) and Bottom Switch (Wn) until Rise/Fall is 1.15× or better.',
    takeaway:
      'Every piece of computer logic in existence — from calculators to AI chips — can be built entirely out of NAND gates.',
    focusControls: ['gateType', 'inputA', 'inputB', 'sizing'],
    highlightControl: 'btn-cmos-input-a',
    liveFeedback: ({ state, cmosSolved }) => {
      const c = state?.cmos || {};
      const skew = Number(cmosSolved?.skewRatio ?? 1.5);
      const tpLH = Math.round(cmosSolved?.tpLH_ps ?? 80);
      const tpHL = Math.round(cmosSolved?.tpHL_ps ?? 80);
      if (c.gateType !== 'nand') {
        return 'Click NAND2 in the dock to inspect the two-input NAND gate.';
      }
      if (!(c.inputA === 1 && c.inputB === 1)) {
        return `Right now A = ${c.inputA}, B = ${c.inputB}, so a top switch holds Output at 1. Set BOTH A = 1 and B = 1 to open the full bottom chain!`;
      }
      if (skew > 1.15) {
        const hint =
          tpHL > tpLH
            ? 'shrink Top Switch (Wp) or widen Bottom Switch (Wn)'
            : 'widen Top Switch (Wp) slightly';
        return `Both bottom switches are ON, pulling Output to 0! Rise/Fall is ${skew.toFixed(2)}× (rise ${tpLH} ps vs fall ${tpHL} ps) — ${hint} until ≤ 1.15×.`;
      }
      return `Clean NAND2! Both inputs high pulls Output cleanly to 0, and balanced sizing hits ${skew.toFixed(2)}× with compact transistors.`;
    },
  },

  'd5-l2': {
    friendlyTitle: 'Adding Muscle for Long, Heavy Wires',
    intuition:
      'Long wires inside a chip act like heavy doors — a tiny minimum-size gate struggles to charge and discharge them quickly. Widening both top and bottom switches together cuts delay cleanly.',
    tryPrompt:
      'Slide both Top Switch (Wp) and Bottom Switch (Wn) wider to drive the heavy 80 fF wire under 125 ps while keeping Rise/Fall ≤ 1.20×.',
    takeaway:
      'Chip libraries keep small, medium, and extra-strong versions of every logic gate so routing tools can pick the right muscle for each wire.',
    focusControls: ['inputA', 'sizing', 'slowMo'],
    highlightControl: 'field-cmos-wp',
    liveFeedback: ({ cmosSolved }) => {
      const tp = Math.round(cmosSolved?.tpAvg_ps ?? 200);
      const skew = Number(cmosSolved?.skewRatio ?? 1.4);
      const tpLH = Math.round(cmosSolved?.tpLH_ps ?? 200);
      const tpHL = Math.round(cmosSolved?.tpHL_ps ?? 200);
      if (tp > 125) {
        return `Driving 80 fF currently takes ${tp} ps (target ≤ 125 ps). Slide BOTH Top Switch (Wp) and Bottom Switch (Wn) wider to push charge faster!`;
      }
      if (skew > 1.2) {
        const fix = tpLH > tpHL ? 'widen Top Switch (Wp) a touch' : 'widen Bottom Switch (Wn) a touch';
        return `Speed is great at ${tp} ps! Just balance Rise/Fall (${skew.toFixed(2)}× → ≤ 1.20×) — ${fix}.`;
      }
      return `Snappy ${tp} ps average delay with balanced ${skew.toFixed(2)}× Rise/Fall! Upsizing both switches easily conquered the heavy 80 fF wire load.`;
    },
  },

  'd6-l1': {
    friendlyTitle: 'How Chips Shrug Off Electrical Static',
    intuition:
      'Real microchips are noisy places where neighboring wires create tiny voltage bumps. A well-centered logic gate ignores small static bumps on both 0s and 1s, snapping the output cleanly back to perfection.',
    tryPrompt:
      'Tap Wave to open the live transfer curve, then adjust Top Switch (Wp) and Bottom Switch (Wn) until BOTH Low and High cushions reach 0.68 V.',
    takeaway:
      'Because every gate cleans up fuzzy voltages back into crisp 0s and 1s, digital signals can pass through millions of stages without ever getting blurry.',
    focusControls: ['gateType', 'inputA', 'inputB', 'sizing', 'probe'],
    highlightControl: 'btn-toggle-vtc',
    liveFeedback: ({ state, cmosSolved }) => {
      const nmL = Number(cmosSolved?.nmL_V ?? 0.5);
      const nmH = Number(cmosSolved?.nmH_V ?? 0.5);
      const inspected = Boolean(state?.instrumentsInspected?.has?.('cmos'));
      if (!inspected) {
        return `Noise immunity is tilted right now (Low ${nmL.toFixed(2)} V · High ${nmH.toFixed(2)} V). Tap Wave in the dock to watch the switching curve shift as you tune!`;
      }
      if (nmL < 0.68) {
        return `Low-side cushion is narrow (${nmL.toFixed(2)} V vs 0.68 V) because the switch trips too early. Widen Top Switch (Wp) or shrink Bottom Switch (Wn) to slide the curve right!`;
      }
      if (nmH < 0.68) {
        return `High-side cushion is narrow (${nmH.toFixed(2)} V vs 0.68 V). Ease Top Switch (Wp) down or widen Bottom Switch (Wn) to slide the switching wall back to center!`;
      }
      return `Rock-solid noise armor! Both Low (${nmL.toFixed(2)} V) and High (${nmH.toFixed(2)} V) cushions clear 0.68 V, shrugging off electrical static cleanly.`;
    },
  },

  'd6-l2': {
    friendlyTitle: 'Fast Without Draining the Battery',
    intuition:
      'Making switches gigantic makes them slightly faster, but huge switches also soak up extra electrical energy every single time they flip. Great chip engineering finds the sleek sweet spot: brisk speed without wasted joules.',
    tryPrompt:
      'Trim oversized Top Switch (Wp) and Bottom Switch (Wn) down until switching energy drops ≤ 195 fJ while keeping delay ≤ 105 ps and Rise/Fall ≤ 1.25×.',
    takeaway:
      'Modern mobile processors win battery-life benchmarks by optimizing this exact balance between speed and energy per flip.',
    focusControls: ['inputA', 'sizing', 'probe'],
    highlightControl: 'field-cmos-wn',
    liveFeedback: ({ cmosSolved }) => {
      const tp = Math.round(cmosSolved?.tpAvg_ps ?? 90);
      const energy = Math.round(cmosSolved?.switchingEnergy_fJ ?? 210);
      const skew = Number(cmosSolved?.skewRatio ?? 1.1);
      if (energy > 195) {
        return `Fast (${tp} ps), but oversized switches burn ${energy} fJ per flip (target ≤ 195 fJ). Slide Top Switch (Wp) and Bottom Switch (Wn) smaller to trim wasted capacitance!`;
      }
      if (tp > 105) {
        return `Great low energy (${energy} fJ), just a hair slow at ${tp} ps (target ≤ 105 ps). Widen Top or Bottom Switch slightly to hit the sweet spot.`;
      }
      if (skew > 1.25) {
        return `Speed (${tp} ps) and energy (${energy} fJ) are right on target! Fine-tune Wp vs Wn so Rise/Fall drops ≤ 1.25× (now ${skew.toFixed(2)}×).`;
      }
      return `Efficiency sweet spot nailed: ${tp} ps delay, only ${energy} fJ energy, and ${skew.toFixed(2)}× balance — brisk performance without battery waste!`;
    },
  },

  /* --------------------- MODULE 3: FAB / LAYOUT (DAYS 7–9) --------------------- */
  'd7-l1': {
    friendlyTitle: 'Printing a Microchip Like a Photograph',
    intuition:
      'Nobody builds microchips with microscopic tweezers. Factories print them layer by layer like luminous photographs — shining ultraviolet light through patterned glass stencils to sculpt wells, gates, and copper roads.',
    tryPrompt:
      'Press Play Steps (or click each stage through Copper) and watch your flat silicon wafer grow into a wired 3D circuit.',
    takeaway:
      'A single modern lithography scanner flashes light through stencils to print billions of transistors simultaneously in fractions of a second.',
    focusControls: ['stages', 'play'],
    highlightControl: 'btn-fab-play',
    liveFeedback: ({ state }) => {
      const step = state?.fab?.step ?? 0;
      const messages = [
        'Stage 1/6 (Wafer) — Ultra-pure mirror silicon, ready to be patterned. Press Play Steps or click the next stage!',
        'Stage 2/6 (Wells) — Chemical implants carve N-Well and active silicon islands right into the crystal surface.',
        'Stage 3/6 (UV Light) — Look up! Deep-ultraviolet light is shining through the quartz stencil to project your pattern onto golden resist.',
        'Stage 4/6 (Gates) — Polysilicon stripes now cross the silicon islands, forming working self-aligned transistors!',
        'Stage 5/6 (Pins) — An insulating blanket protects the gates while tiny silver elevator pillars punch down to the silicon.',
        'Stage 6/6 (Copper Complete!) — Brushed copper bridges link power, ground, and signals — live current is flowing across your printed chip!',
      ];
      return messages[Math.min(Math.max(0, step), 5)];
    },
  },

  'd7-l2': {
    friendlyTitle: 'Drawing Your First Transistors by Hand',
    intuition:
      'In real chip layout, you never draw a "transistor box." Instead, wherever a polysilicon gate stripe crosses over an active silicon island, a transistor forms automatically — just leave a tiny overhang past the edge so current cannot sneak around!',
    tryPrompt:
      'Open Edit Mask and paint P+ active inside N-Well, N+ active below, and a Poly stripe crossing both with at least 1 square overhanging each edge.',
    takeaway:
      'Self-aligned gate printing was one of the breakthroughs that let factories shrink transistors down to nanometer scale.',
    focusControls: ['stages', 'maskEditor'],
    highlightControl: 'btn-toggle-mask-editor',
    liveFeedback: ({ maskAnalysis }) => {
      const ma = maskAnalysis || {};
      const pmos = ma.pmosCount ?? 0;
      const nmos = ma.nmosCount ?? 0;
      const issues = ma.drcIssues || [];
      const hasOverlap = issues.some((i) => i.code === 'difftap.short');
      const hasWell = issues.some((i) => i.code === 'nwell.5');
      const hasEndcap = issues.some((i) => i.code === 'poly.8');
      if (hasOverlap) {
        return 'Oops — P+ and N+ silicon are overlapping on the same square. Erase one so top and bottom islands stay separated.';
      }
      if (hasWell) {
        return 'A piece of P+ active sits outside the N-Well tub! Paint N-Well behind every P+ square so it stays isolated.';
      }
      if (pmos < 1 || nmos < 1) {
        return `Found ${pmos} PMOS and ${nmos} NMOS so far. Cross both a top P+ island (inside N-Well) and a bottom N+ island with a vertical Poly stripe!`;
      }
      if (hasEndcap) {
        return 'Your transistors appeared, but the Poly stripe ends right at the silicon edge! Extend Poly 1 square past the top and bottom edges to fix the overhang rule.';
      }
      return `You just printed ${pmos} PMOS and ${nmos} NMOS cleanly by hand — with safe gate overhangs and zero overlap errors!`;
    },
  },

  'd8-l1': {
    friendlyTitle: 'Stopping a Chip-Melting Short Circuit',
    intuition:
      'Without electrical "anchor pins" tying the N-Well to Power and the bottom silicon to Ground, a stray voltage jolt can trigger a runaway short circuit called Latch-Up that permanently destroys a chip.',
    tryPrompt:
      'Open Edit Mask on this broken Inverter, add both missing well/substrate Taps, and extend the clipped Poly overhang to clear every factory rule.',
    takeaway:
      'Automated chip layout software sprinkles thousands of these protective anchor cells across every millimeter of a real processor.',
    focusControls: ['stages', 'maskEditor'],
    highlightControl: 'btn-toggle-mask-editor',
    liveFeedback: ({ maskAnalysis }) => {
      const ma = maskAnalysis || {};
      const issues = ma.drcIssues || [];
      const hasPoly = issues.some((i) => i.code === 'poly.8');
      if (!ma.hasNtap) {
        return `Missing top N-Well Tap (${issues.length} rule issues left). Open Edit Mask, select Anchor Tap, and anchor the N-Well safely to the top power area!`;
      }
      if (!ma.hasPtap) {
        return `Top tap placed — nice! Now add a bottom Anchor Tap outside the N-Well (${issues.length} rule issues left).`;
      }
      if (hasPoly) {
        return 'Both anti-latch-up taps are in place! Now paint 1 extra Gate square past the diffusion edge to clear the gate overhang check.';
      }
      if (!ma.drcClean) {
        return `Almost spotless — ${issues.length} remaining factory check (${issues[0]?.code || 'rule'}) to tidy up in Edit Mask.`;
      }
      return 'Zero factory-rule errors! Both well taps anchor the silicon safely against latch-up, and your gate overhangs pass clean.';
    },
  },

  'd8-l2': {
    friendlyTitle: 'Packing Four Switches Tightly Side by Side',
    intuition:
      'Instead of giving every transistor its own separate island, layout designers let neighboring switches share one continuous silicon strip. Sharing space shrinks the cell and cuts wasted electrical drag nearly in half.',
    tryPrompt:
      'Open Edit Mask to load or draw a clean 2-PMOS / 2-NMOS NAND2 layout, then advance Fabrication to Stage 6 (Copper).',
    takeaway:
      'Packing switches tightly with shared islands is how chipmakers squeeze billions of gates onto a fingernail-sized die.',
    focusControls: ['stages', 'play', 'maskEditor', 'eda'],
    highlightControl: 'btn-toggle-mask-editor',
    liveFeedback: ({ state, maskAnalysis }) => {
      const ma = maskAnalysis || {};
      const pmos = ma.pmosCount ?? 0;
      const nmos = ma.nmosCount ?? 0;
      const step = state?.fab?.step ?? 0;
      if (pmos !== 2 || nmos !== 2) {
        return `Currently ${pmos} PMOS and ${nmos} NMOS (need 2 each). Open Edit Mask and load the NAND2 preset — or paint a second gate stripe across shared islands!`;
      }
      if (!ma.drcClean) {
        return `All 4 switches are present (2 PMOS · 2 NMOS), with ${ma.drcIssues?.length || 1} factory rule check left to clear in Edit Mask.`;
      }
      if (step < 5) {
        return `Clean 4-transistor NAND2 blueprint! Now click Copper (Stage 6) — currently Stage ${step + 1}/6 — to wire it up in 3D.`;
      }
      return 'Compact, clean 2-input NAND fabricated all the way to Copper! Notice how two gates share one continuous silicon island seamlessly.';
    },
  },

  'd9-l1': {
    friendlyTitle: 'Does the Drawing Actually Match the Circuit?',
    intuition:
      'Passing shape rules alone is not enough — a single misplaced copper wire can accidentally tie Power to Ground or miswire the gate. Layout-vs-Schematic (LVS) traces every real electrical path to prove your drawing matches the intended circuit.',
    tryPrompt:
      'Open Edit Mask (or tap Inspect Blueprints to see the live extracted circuit) and repair the broken Inverter so DRC, taps, and Graph LVS all turn green.',
    takeaway:
      'No chip factory will ever manufacture a mask until automated graph software proves every single wire matches the blueprint 100%.',
    focusControls: ['stages', 'maskEditor', 'eda'],
    highlightControl: 'btn-toggle-mask-editor',
    liveFeedback: ({ maskAnalysis }) => {
      const ma = maskAnalysis || {};
      if (ma.netlist?.vddGndShort) {
        return 'Danger: Power (VDD) and Ground (GND) are shorted together! Erase the stray metal bridge connecting top and bottom rails.';
      }
      if (!ma.drcClean) {
        return `No power short, and ${ma.drcIssues?.length || 1} factory rule error(s) remain (taps or gate overhang). Fix them in Edit Mask so LVS can sign off!`;
      }
      if (!ma.lvs?.match) {
        return `Shape rules are clean, but the extracted wiring doesn't match the target Inverter yet — check that Power, Ground, Input, and Output are properly linked.`;
      }
      return 'DRC clean AND Graph LVS MATCH! SILICA traced every copper path and contact pillar to prove your silicon matches the exact circuit.';
    },
  },

  'd9-l2': {
    friendlyTitle: 'Why Copper Beats Silicon for Long Wires',
    intuition:
      'Polysilicon works wonders as a transistor gate, but it resists electrical current nearly 400 times more than copper Metal 1. Smart layouts hop up through vertical contacts into copper right away to keep signals snappy.',
    tryPrompt:
      'Verify your clean cell keeps gate-stripe resistance ≤ 320 Ω, then tap Inspect Blueprints in the dock to see your real factory .mag blueprint!',
    takeaway:
      'Before factories build a chip, engineers extract the hidden resistance of every painted millimeter to predict true silicon speed.',
    focusControls: ['stages', 'maskEditor', 'eda'],
    highlightControl: 'btn-fab-open-eda',
    liveFeedback: ({ state, maskAnalysis }) => {
      const ma = maskAnalysis || {};
      const rPoly = Math.round(ma.parasitics?.rPoly_ohm ?? 0);
      const edaOpen = Boolean(state?.edaInspected?.has?.('fab'));
      if (rPoly > 320) {
        return `Gate-material resistance is ${rPoly} Ω (above 320 Ω). Trim extra unnecessary Gate squares so signals travel in low-resistance copper instead!`;
      }
      if (!ma.drcClean || !ma.lvs?.match) {
        return `Nice crisp gate resistance (${rPoly} Ω)! Make sure Rules Clear and Wiring OK are both green before inspecting the factory export.`;
      }
      if (!edaOpen) {
        return `Clean cell with crisp ${rPoly} Ω gate resistance! Tap Inspect Blueprints in the dock to see your authentic factory .mag and SPICE netlist.`;
      }
      return `Sign-off complete! Your clean layout (${rPoly} Ω gate resistance) exported directly to real industry Magic .mag and extracted SPICE formats.`;
    },
  },

  /* --------------------- MODULE 4: RTL / VERILOG (DAYS 10–12) --------------------- */
  'd10-l1': {
    friendlyTitle: 'Teaching Silicon to Add Two Bits',
    intuition:
      'Instead of drawing millions of switches by hand, engineers write short hardware recipes like "sum = a ^ b". Software automatically translates those lines into rows of real 3D silicon logic blocks.',
    tryPrompt:
      'Click A and B so both equal 1, and watch 1 + 1 make the carry block light up cyan while sum resets to 0!',
    takeaway:
      'Every calculator, game engine, and AI matrix multiplier starts with simple bit-adding circuits just like this Half-Adder.',
    focusControls: ['inputs', 'eda'],
    highlightControl: 'btn-rtl-in-a',
    liveFeedback: ({ state, rtlSynth }) => {
      const inp = state?.rtl?.inputs || {};
      const a = inp.a ? 1 : 0;
      const b = inp.b ? 1 : 0;
      const sum = rtlSynth?.outputs?.sum ?? 0;
      const carry = rtlSynth?.outputs?.carry ?? 0;
      if (!rtlSynth?.ok) {
        return 'Your Verilog recipe has a small syntax snag — open Verilog to check the expression.';
      }
      if (a === 0 && b === 0) {
        return '0 + 0 = 0 (sum = 0, carry = 0). Click A and B to feed 1 + 1 into your synthesized silicon blocks!';
      }
      if (a !== 1 || b !== 1) {
        return `${a} + ${b} = 1 — the XOR block lights up sum = ${sum} while carry stays 0. Flip the other input to 1 too!`;
      }
      return `1 + 1 = 10 in binary! Sum turns 0 and the AND block lights carry = ${carry} — just like carrying the 1 in grade-school math.`;
    },
  },

  'd10-l2': {
    friendlyTitle: 'A Railroad Switch for Data Signals',
    intuition:
      'A multiplexer (MUX) acts like a railroad track switch for electricity: one selector wire chooses whether signal A or signal B rides through onto the output track.',
    tryPrompt:
      'Keep B = 1 and click SEL to flip it to 1, steering B’s glowing signal cleanly onto the OUT wire.',
    takeaway:
      'Processors use millions of these tiny electronic track switches to route data between memory, math units, and your screen.',
    focusControls: ['inputs', 'eda'],
    highlightControl: 'btn-rtl-in-sel',
    liveFeedback: ({ state, rtlSynth }) => {
      const inp = state?.rtl?.inputs || {};
      const a = inp.a ? 1 : 0;
      const b = inp.b ? 1 : 0;
      const sel = inp.sel ? 1 : 0;
      const out = rtlSynth?.outputs?.out ?? 0;
      if (sel === 0) {
        return `SEL is 0, so the track switch listens to A (${a}) and outputs ${out}. Click SEL to switch the track over to B!`;
      }
      if (b !== 1) {
        return 'Track is switched to B (SEL = 1), and B is currently 0. Click B to send a glowing 1 right through the multiplexer!';
      }
      return `Track switched! With SEL = 1 and B = 1, the synthesized MUX block steers B straight onto OUT = ${out}.`;
    },
  },

  'd11-l1': {
    friendlyTitle: 'Freezing an Answer on the Beat of a Clock',
    intuition:
      'Logic gates change their mind instantaneously while inputs wobble. A clocked Flip-Flop waits patiently and snaps a clean snapshot of the answer ONLY on the exact rising beat of the system clock.',
    tryPrompt:
      'Set A = 1 and B = 1 (with SEL = 0) so the waiting wire turns 1, then press Pulse CLK to freeze that 1 inside the gold Flip-Flop!',
    takeaway:
      'Flip-Flops act like assembly-line checkpoints, allowing modern CPUs to run billions of coordinated steps every single second.',
    focusControls: ['inputs', 'clock'],
    highlightControl: 'btn-rtl-in-b',
    liveFeedback: ({ state, rtlSynth }) => {
      const combY = rtlSynth?.outputs?.comb_y ?? 0;
      const qOut = state?.rtl?.regState?.q_out ? 1 : 0;
      const ticks = state?.rtl?.clockTick ?? 0;
      if (qOut === 1 && ticks >= 1) {
        return `Locked in! On clock beat #${ticks}, the gold Flip-Flop captured q_out = 1 — try changing A or B now and notice q_out stays steady until the next clock pulse!`;
      }
      if (combY !== 1) {
        return `The waiting calculation comb_y is currently 0 (q_out = ${qOut}). Click B so A = 1 & B = 1 makes comb_y light up 1!`;
      }
      return `comb_y is ready at 1, waiting outside the Flip-Flop (q_out is still ${qOut}). Press Pulse CLK to snap and save it!`;
    },
  },

  'd11-l2': {
    friendlyTitle: 'Stress-Testing Every Possible Input Automatically',
    intuition:
      'Because fixing a bug after manufacturing a chip costs millions of dollars, engineers write automated testbenches that rapidly try every single input combination and check each output against the truth table.',
    tryPrompt:
      'Open the Verilog / EDA panel to inspect the automated Testbench verifying 100% of all input and clock combinations.',
    takeaway:
      'Over half of real chip engineering is verification — proving a circuit behaves flawlessly before a single wafer is printed.',
    focusControls: ['inputs', 'clock', 'eda'],
    highlightControl: 'btn-rtl-edit-verilog',
    liveFeedback: ({ state, rtlTb }) => {
      const passed = rtlTb?.passedVectors ?? 0;
      const total = rtlTb?.totalVectors ?? 8;
      const edaOpen = Boolean(state?.edaInspected?.has?.('rtl'));
      if (!rtlTb?.ok) {
        return 'Your Verilog has a syntax error — open Verilog to restore a valid expression so the testbench can run.';
      }
      if (!rtlTb?.passed) {
        return `Testbench caught a bug: only ${passed}/${total} input cases match! Open Verilog to see which exact combination failed.`;
      }
      if (!edaOpen) {
        return `All ${passed}/${total} test vectors pass! Click Verilog in the dock to inspect the exhaustive verification table (try breaking an operator to see it catch you!).`;
      }
      return `100% verified (${passed}/${total} PASS)! Every single input and clock-edge combination matched the golden specification.`;
    },
  },

  'd12-l1': {
    friendlyTitle: 'Watching Signals Travel Through Time',
    intuition:
      'A static snapshot only tells half the story of a clocked circuit. A waveform chart draws every wire side by side across multiple clock beats so you can trace exactly when a new bit arrives and when it gets latched.',
    tryPrompt:
      'Tap Wave to open the digital waveform viewer, then flip inputs and press Pulse CLK at least 3 times to build a multi-cycle trace.',
    takeaway:
      'Waveform viewers are the oscilloscope of digital designers — letting engineers spot one-cycle glitches buried deep inside a processor.',
    focusControls: ['inputs', 'clock', 'probe'],
    highlightControl: 'btn-toggle-rtl-wave',
    liveFeedback: ({ state, rtlHistory }) => {
      const waveOpen = Boolean(state?.instrumentsInspected?.has?.('rtl'));
      const count = Array.isArray(rtlHistory)
        ? rtlHistory.length
        : (state?.rtl?.clockTick ?? 0) + 1;
      if (!waveOpen) {
        return 'Tap Wave in the dock to open the live digital waveform trace in the top-right corner.';
      }
      if (count < 4) {
        return `Waveform is recording (${count}/4 cycles captured). Toggle A, B, or SEL and tap Pulse CLK ${4 - count} more time${4 - count === 1 ? '' : 's'} to watch q_out follow 1 beat behind!`;
      }
      return `Captured ${count} live clock cycles! Notice how every change on comb_y steps cleanly onto q_out exactly one clock edge later.`;
    },
  },

  'd12-l2': {
    friendlyTitle: 'Deleting Unnecessary Work to Make a Chip Faster',
    intuition:
      'Clumsy logic expressions force electricity to hop through extra columns of gates, wasting time and silicon space. Simplifying the rule mathematically removes whole stages while producing the exact same answer.',
    tryPrompt:
      'Click Verilog and simplify ((a & b) | (a & ~b)) & c down to a & c — watch 4 columns of 3D blocks collapse into 1!',
    takeaway:
      'Clever logic simplification shrinks chip area, cuts battery usage, and directly unlocks higher clock speeds.',
    focusControls: ['template', 'inputs', 'probe', 'eda'],
    highlightControl: 'btn-rtl-edit-verilog',
    liveFeedback: ({ rtlSynth, rtlTb }) => {
      const depth = rtlSynth?.maxDepth ?? 4;
      const gates = rtlSynth?.gateCount ?? 5;
      const passed = rtlTb?.passedVectors ?? 0;
      const total = rtlTb?.totalVectors ?? 8;
      if (!rtlSynth?.ok) {
        return 'Small typo in your Verilog line — make sure it ends with a semicolon like "assign y = a & c;".';
      }
      if (!rtlTb?.passed) {
        return `Careful! The testbench caught a behavior change (${passed}/${total} pass). Notice ((a & b) | (a & ~b)) is always just a!`;
      }
      if (depth > 1) {
        return `Behavior matches (${passed}/${total}), using ${gates} blocks at Depth ${depth}. Open Verilog and simplify ((a & b) | (a & ~b)) & c to a & c to cut Depth down to 1!`;
      }
      return `From 4 slow columns down to ${gates} sleek block (Depth ${depth}) with ${passed}/${total} formal equivalence proven — pure silicon elegance!`;
    },
  },

  /* --------------------- MODULE 5: TIMING (DAYS 13–15) --------------------- */
  'd13-l1': {
    friendlyTitle: 'Beating the Clock Before Time Runs Out',
    intuition:
      'On every clock beat, a data wave launches from the left and sprints through four logic gates toward the finish line. If hot, slow silicon makes it arrive after the next clock chime, the chip catches the wrong answer.',
    tryPrompt:
      'Click gates G1–G4 to upgrade them from ×1 to ×2 or ×4 until Setup Slack turns positive (≥ 0 ps) and turns green!',
    takeaway:
      'Boosting bottleneck logic gates is how chip teams push processors to higher gigahertz speeds without redesigning from scratch.',
    focusControls: ['drives'],
    highlightControl: 'btn-sta-drive-0',
    liveFeedback: ({ timingSolved }) => {
      const slack = Math.round(timingSolved?.setupSlackPs ?? -100);
      const arrival = Math.round(timingSolved?.dataArrivalSetupPs ?? 1500);
      const required = Math.round(timingSolved?.dataRequiredSetupPs ?? 1300);
      if (timingSolved?.corner?.id !== 'ss') {
        return 'Switch back to the Hot corner to test worst-case slow speed.';
      }
      if (slack < 0) {
        return `Data arrives ${Math.abs(slack)} ps LATE (${arrival} ps vs ${required} ps deadline)! Click gates G1–G4 to swap in stronger ×2 or ×4 versions and speed up the wave.`;
      }
      return `Beat the clock with +${slack} ps to spare! Your cyan data wave now crosses the finish line cleanly before the gold clock chimes.`;
    },
  },

  'd13-l2': {
    friendlyTitle: 'Getting Faster Without Wasting Chip Space',
    intuition:
      'Upgrading every single gate to maximum ×4 strength is fast, but it bloats silicon area and power. Smart engineers upgrade only the slowest stages to ×2 so the race finishes on time within a tight space budget.',
    tryPrompt:
      'Upgrade gates selectively (start with slowest middle stages like G2) to hit Setup Slack ≥ 0 ps while keeping silicon area ≤ 112 µm².',
    takeaway:
      'Real chip floorplans are packed wall-to-wall — disciplined gate sizing keeps chips compact, cool, and affordable.',
    focusControls: ['drives'],
    highlightControl: 'btn-sta-drive-1',
    liveFeedback: ({ timingSolved }) => {
      const ssSlack = Math.round(timingSolved?.multiCorner?.ssSetupSlackPs ?? -100);
      const area = Number(timingSolved?.totalAreaUm2 ?? 100);
      if (ssSlack < 0 && area <= 112) {
        return `Still ${Math.abs(ssSlack)} ps behind schedule (Area ${area.toFixed(1)} / 112 µm²). Try bumping a ×1 gate (especially G2 or G4) up to ×2!`;
      }
      if (ssSlack >= 0 && area > 112) {
        return `Timing passes (+${ssSlack} ps), but silicon area is ${area.toFixed(1)} µm² (over 112 µm² budget). Click a bulky ×4 gate to dial it down to ×2!`;
      }
      if (ssSlack < 0 && area > 112) {
        return `Over both timing (${ssSlack} ps) and area (${area.toFixed(1)} µm²). Replace ×4 blocks with balanced ×2 gates on the slowest stages.`;
      }
      return `Surgical efficiency! Closed Hot Setup at +${ssSlack} ps while staying lean at ${area.toFixed(1)} µm² — zero wasted silicon.`;
    },
  },

  'd14-l1': {
    friendlyTitle: 'When a Signal Arrives Too Early!',
    intuition:
      'In freezing cold, high-voltage silicon, signals can sprint so fast across a short path that the NEXT bit crashes into the finish line before the previous bit finishes locking in. Unlike being late, slowing the clock cannot fix this!',
    tryPrompt:
      'Click Delay Pad to drop a gentle delay cell into the track until the flashing amber warning stops and Hold Margin turns ≥ 0 ps.',
    takeaway:
      'A single "too-early" Hold error ruins a manufactured chip at every speed, so factories double-check cold-fast corners religiously.',
    focusControls: ['holdBuf', 'drives', 'corner'],
    highlightControl: 'btn-sta-hold-buf',
    liveFeedback: ({ timingSolved }) => {
      const hold = Math.round(timingSolved?.holdSlackPs ?? -50);
      const bufs = timingSolved?.holdBuffers ?? 0;
      if (hold < 0) {
        return `HOLD WARNING! Fast data is crashing in ${Math.abs(hold)} ps too early at the finish line. Click Delay Pad to insert a protective delay cell!`;
      }
      if (bufs < 1) {
        return `Hold margin is safe (+${hold} ps), now click Delay Pad once to see how a dedicated delay cell pads fast shortcuts cleanly.`;
      }
      return `Amber alarm cleared! ${bufs} Delay Pad${bufs > 1 ? 's' : ''} cushioned the fast shortcut cleanly to +${hold} ps Hold Margin.`;
    },
  },

  'd14-l2': {
    friendlyTitle: 'Borrowing Time With a Detour Coil',
    intuition:
      'Sometimes even strong gates cannot outrun an aggressive clock speed. By adding a tiny copper detour coil to the finish-line clock wire, you politely delay the finish whistle and borrow extra picoseconds from the next stage.',
    tryPrompt:
      'Slide Clock Detour to at least +100 ps (watch the 3D copper coil stretch!) so Hot Setup passes without breaking Cold Hold.',
    takeaway:
      'Top 5 GHz desktop and laptop CPUs deliberately tune tiny clock detours like this to squeeze out an extra 10% of speed.',
    focusControls: ['drives', 'clockPanel', 'holdBuf', 'corner'],
    highlightControl: 'field-sta-skew',
    liveFeedback: ({ state, timingSolved }) => {
      const skew = Math.round(state?.timing?.clockSkewPs ?? 0);
      const ssSetup = Math.round(timingSolved?.multiCorner?.ssSetupSlackPs ?? -80);
      const ffHold = Math.round(timingSolved?.multiCorner?.ffHoldSlackPs ?? 50);
      if (skew < 100) {
        return `Clock Detour is +${skew} ps (Hot Setup ${ssSetup} ps). Slide Clock Detour past +100 ps and watch the copper detour coil expand overhead!`;
      }
      if (ssSetup < 0) {
        return `Detour coil at +${skew} ps helped, but Hot Setup is still ${ssSetup} ps. Add a touch more detour or boost one gate to ×4!`;
      }
      if (ffHold < 0) {
        return `Careful — big detour (+${skew} ps) pinched Cold Hold to ${ffHold} ps! Ease detour back slightly or add 1 Delay Pad.`;
      }
      return `Borrowed +${skew} ps like a pro! Hot Setup (+${ssSetup} ps) AND Cold Hold (+${ffHold} ps) both pass cleanly.`;
    },
  },

  'd15-l1': {
    friendlyTitle: 'Designing for a Slightly Wobbly Heartbeat',
    intuition:
      'No real chip clock ticks with perfect metronome precision — power ripples make each tick wobble slightly early or late (Jitter). Engineers reserve a safety cushion so data still wins even on the shortest wobbliest cycle.',
    tryPrompt:
      'Tap Wave to inspect the timing diagram with 90 ps of clock wobble, then upsize gates (G1–G4) until Hot Setup closes ≥ 0 ps.',
    takeaway:
      'Every real processor leaves a jitter safety margin so sudden power spikes during heavy workloads never trigger crashes.',
    focusControls: ['drives', 'clockPanel', 'probe'],
    highlightControl: 'btn-toggle-timing-wave',
    liveFeedback: ({ state, timingSolved }) => {
      const jitter = Math.round(state?.timing?.clockJitterPs ?? 90);
      const ssSetup = Math.round(timingSolved?.multiCorner?.ssSetupSlackPs ?? -50);
      const inspected = Boolean(state?.instrumentsInspected?.has?.('timing'));
      if (!inspected) {
        return `${jitter} ps of clock wobble trims your deadline (Hot Setup ${ssSetup} ps). Tap Wave to see the launch-to-capture race diagram!`;
      }
      if (ssSetup < 0) {
        return `With ${jitter} ps wobble active, data still misses the early edge by ${Math.abs(ssSetup)} ps. Click a ×1 gate (G1, G3, or G4) to boost it!`;
      }
      return `Closed with +${ssSetup} ps margin even under ${jitter} ps of clock jitter! Your path easily absorbs real-world oscillator wobble.`;
    },
  },

  'd15-l2': {
    friendlyTitle: 'Passing Both Desert Heat and Arctic Cold',
    intuition:
      'A production chip must survive opposite physical extremes at once: sizzling 100°C heat where signals crawl slowly, AND freezing −40°C cold where signals race dangerously early. Closing both is called Multi-Corner Sign-Off.',
    tryPrompt:
      'Tune gate drives, Clock Detour, or Delay Pads so BOTH Hot Setup and Cold Hold pass, then tap Inspect Blueprints in the dock to review your real timing constraints (.sdc).',
    takeaway:
      'This exact dual-extreme sign-off is why the same microchip works reliably in a winter mountaintop sensor and a sun-baked dashboard.',
    focusControls: ['drives', 'corner', 'holdBuf', 'clockPanel', 'eda'],
    highlightControl: 'btn-sta-drive-1',
    liveFeedback: ({ state, timingSolved }) => {
      const mc = timingSolved?.multiCorner || {};
      const ss = Math.round(mc.ssSetupSlackPs ?? -100);
      const ff = Math.round(mc.ffHoldSlackPs ?? 50);
      const edaOpen = Boolean(state?.edaInspected?.has?.('timing'));
      if (!mc.ssSetupMet) {
        return `Hot Setup is ${ss} ps short (Cold Hold is +${ff} ps). Upsize gates G1–G4 so slow hot signals beat the clock!`;
      }
      if (!mc.ffHoldMet) {
        return `Hot Setup passed (+${ss} ps), but Cold Hold is ${ff} ps! Add a Delay Pad or trim Clock Detour slightly to protect fast signals.`;
      }
      if (!edaOpen) {
        return `Both extremes passed (Hot Setup +${ss} ps · Cold Hold +${ff} ps)! Tap Inspect Blueprints in the dock to inspect your authentic OpenSTA report and .sdc file.`;
      }
      return `Full Multi-Corner Timing Sign-Off achieved! Both hot (+${ss} ps) and cold (+${ff} ps) extremes passed and exported cleanly to .sdc.`;
    },
  },

  /* --------------------- MODULE 6: 6T SRAM (DAYS 16–18) --------------------- */
  'd16-l1': {
    friendlyTitle: 'How Six Switches Lock a Bit in Memory',
    intuition:
      'Inside your processor’s ultra-fast cache, six tiny transistors lock one bit in place: two facing circuits lean against each other so Q stays 1 while Q-bar stays 0, sealed behind two front doors when resting.',
    tryPrompt:
      'Click Q to flip the stored bit (0 ↔ 1) and watch the glowing pillars trade colors, then tap Butterfly to see its stability graph.',
    takeaway:
      'CPU caches pack tens of millions of these exact 6-transistor vaults right next to math cores for instant memory access.',
    focusControls: ['op', 'storedBit', 'probe'],
    highlightControl: 'btn-toggle-sram-eye',
    liveFeedback: ({ state, sramSolved }) => {
      const bit = state?.sram?.storedBit ? 1 : 0;
      const holdSnm = Math.round(sramSolved?.holdSnm_mV ?? 350);
      const inspected = Boolean(state?.instrumentsInspected?.has?.('sram'));
      if (!inspected) {
        return `Vault sealed in HOLD mode storing Q = ${bit} (${holdSnm} mV safety margin). Try flipping Q, then tap Butterfly to inspect its twin stability eyes!`;
      }
      if (holdSnm < 260) {
        return `Hold safety eye is ${holdSnm} mV — keep the cell in balanced HOLD sizing for strong retention.`;
      }
      return `Rock-solid memory! Storing Q = ${bit} with a wide ${holdSnm} mV Butterfly eye — sealed behind closed access doors against noise.`;
    },
  },

  'd16-l2': {
    friendlyTitle: 'Reading a Memory Without Accidentally Erasing It',
    intuition:
      'To read a bit, the front doors open onto charged bitline highways. If the bottom anchor switch inside the cell is too skinny, rushing charge pulls the stored 0 upward and accidentally flips the memory — a Read Upset!',
    tryPrompt:
      'In READ mode, slide Read Guard (CR) upward until Read Safety reaches ≥ 175 mV — watch the inner anchor switches widen in 3D!',
    takeaway:
      'Every time your computer reads cache memory, careful transistor strength ratios keep the act of peeking from erasing your data.',
    focusControls: ['op', 'storedBit', 'cr', 'probe'],
    highlightControl: 'field-sram-cr',
    liveFeedback: ({ state, sramSolved }) => {
      const op = state?.sram?.op || 'read';
      const rsnm = Math.round(sramSolved?.readSnm_mV ?? 80);
      const cr = Number(state?.sram?.cellRatio ?? 0.9);
      if (op !== 'read') {
        return 'Click READ in the dock so the front Wordline doors open and stress-test your memory cell!';
      }
      if (sramSolved?.readUpset) {
        return `READ UPSET at ${cr.toFixed(2)}× (Read Safety ${rsnm} mV)! The bitline is overpowering the stored 0 — slide Read Guard (CR) right to widen the pull-down anchors!`;
      }
      if (rsnm < 175) {
        return `Upset avoided! Read safety is ${rsnm} mV at ${cr.toFixed(2)}× — nudge Read Guard (CR) a little higher to cross 175 mV.`;
      }
      return `Read-safe at ${rsnm} mV (Read Guard ${cr.toFixed(2)}×)! Your beefed-up anchor switches hold the stored 0 firmly down even with the doors wide open.`;
    },
  },

  'd17-l1': {
    friendlyTitle: 'Overpowering a Stubborn Memory Cell to Save New Data',
    intuition:
      'Saving a new bit into SRAM is an arm-wrestling match: the incoming bitline pulls down through the access door to overwrite the old 1. If the top pull-up switch is too strong, the cell stubbornly refuses to flip!',
    tryPrompt:
      'In WRITE mode, slide Write Ease (PR) lower until Write Margin reaches ≥ 250 mV and the new bit snaps cleanly inside.',
    takeaway:
      'Designing memory requires making the top switches strong enough to hold data, yet gentle enough to yield instantly when saving something new.',
    focusControls: ['op', 'storedBit', 'cr', 'pr', 'probe'],
    highlightControl: 'field-sram-pr',
    liveFeedback: ({ state, sramSolved }) => {
      const op = state?.sram?.op || 'write';
      const wm = Math.round(sramSolved?.writeMargin_mV ?? 100);
      const pr = Number(state?.sram?.pullUpRatio ?? 1.6);
      if (op !== 'write') {
        return 'Click WRITE in the dock to test overwriting the stored bit from the bitlines.';
      }
      if (sramSolved?.writeFailed) {
        return `WRITE STALLED at ${pr.toFixed(2)}× (Write Margin ${wm} mV)! The bulky top PMOS is refusing to let go — slide Write Ease (PR) left to slim it down!`;
      }
      if (wm < 250) {
        return `Write succeeds, with ${wm} mV margin at ${pr.toFixed(2)}× — slide Write Ease (PR) slightly lower to reach a crisp 250 mV margin.`;
      }
      return `Crisp Write at ${wm} mV margin (Write Ease ${pr.toFixed(2)}×)! Slimming the top pull-up switch lets new data overwrite the cell effortlessly.`;
    },
  },

  'd17-l2': {
    friendlyTitle: 'The Classic Memory Tug-of-War',
    intuition:
      'Safe Reads want a stout bottom anchor (higher Read Guard), clean Writes want a slim top switch (lower Write Ease), and dense caches want the smallest possible footprint. Balancing all three at once is a famous chip-design art.',
    tryPrompt:
      'Trim both Read Guard (CR) and Write Ease (PR) into the compact sweet spot: Read Safety ≥ 180 mV, Write Margin ≥ 260 mV, and cell area ≤ 2.35 µm².',
    takeaway:
      'Saving even a tiny sliver of area per memory cell multiplies across millions of bits to fit bigger, faster caches onto your processor.',
    focusControls: ['op', 'storedBit', 'cr', 'pr', 'probe'],
    highlightControl: 'field-sram-pr',
    liveFeedback: ({ sramSolved }) => {
      const rsnm = Math.round(sramSolved?.readSnm_mV ?? 180);
      const wm = Math.round(sramSolved?.writeMargin_mV ?? 200);
      const area = Number(sramSolved?.cellAreaUm2 ?? 2.5);
      if (wm < 260) {
        return `Write Margin is ${wm} mV (need ≥ 260 mV) and Area is ${area.toFixed(2)} µm². Slide Write Ease (PR) down — it boosts Writing AND shrinks area at once!`;
      }
      if (area > 2.35) {
        return `Read (${rsnm} mV) and Write (${wm} mV) are great, but footprint is ${area.toFixed(2)} µm² (limit 2.35 µm²). Trim Read Guard (CR) or Write Ease (PR) slightly down!`;
      }
      if (rsnm < 180) {
        return `Compact (${area.toFixed(2)} µm²) and strong Write (${wm} mV), just nudge Read Guard (CR) slightly up so Read Safety clears 180 mV (now ${rsnm} mV).`;
      }
      return `Tug-of-war mastered! Read ${rsnm} mV, Write ${wm} mV, and a sleek ${area.toFixed(2)} µm² cell footprint — ready for millions of cache bits.`;
    },
  },

  'd18-l1': {
    friendlyTitle: 'Keeping Memory Reliable Under Low Voltage and Heat',
    intuition:
      'When a chip runs hot at lower supply voltage (100°C, 1.60 V), every stability margin shrinks dramatically. In fact, the weakest memory cell out of millions usually sets the lowest voltage an entire processor can run at.',
    tryPrompt:
      'In the Hot corner (100°C), tune Read Guard (CR) and Write Ease (PR) so BOTH Read Safety ≥ 155 mV and Write Margin ≥ 220 mV hold strong.',
    takeaway:
      'Engineered low-voltage memory cells let modern laptops throttle down smoothly to save battery without ever corrupting a single bit.',
    focusControls: ['op', 'storedBit', 'cr', 'pr', 'corner', 'probe'],
    highlightControl: 'field-sram-cr',
    liveFeedback: ({ state, sramSolved }) => {
      const corner = state?.sram?.corner || 'ss';
      const rsnm = Math.round(sramSolved?.readSnm_mV ?? 130);
      const wm = Math.round(sramSolved?.writeMargin_mV ?? 200);
      if (corner !== 'ss') {
        return 'Click Hot to stress-test your memory cell under blistering 100°C, low-voltage 1.60 V silicon.';
      }
      if (rsnm < 155) {
        return `Under hot 1.60 V silicon, Read Safety shrank to ${rsnm} mV (need ≥ 155 mV). Slide Read Guard (CR) higher to reinforce Read stability!`;
      }
      if (wm < 220) {
        return `Read stability holds at ${rsnm} mV! Now slide Write Ease (PR) slightly lower so Write Margin climbs past 220 mV (currently ${wm} mV).`;
      }
      return `Survived worst-case 100°C / 1.60 V silicon! Read (${rsnm} mV) and Write (${wm} mV) both stay comfortably safe.`;
    },
  },

  'd18-l2': {
    friendlyTitle: 'Inspecting Your Ready-to-Build Memory Blueprint',
    intuition:
      'Behind the glowing 3D model sits a genuine 6-transistor circuit description listing every single switch dimension, port name, and voltage test — ready for real industry simulators.',
    tryPrompt:
      'Confirm your memory cell is Read- and Write-stable, then tap Inspect Blueprints in the dock to view your real 6-transistor .spice blueprint.',
    takeaway:
      'Real open-source RISC-V chips taped out on SkyWater 130nm use this exact 6-transistor memory blueprint inside their on-chip caches.',
    focusControls: ['op', 'storedBit', 'cr', 'pr', 'corner', 'eda'],
    highlightControl: 'btn-sram-open-eda',
    liveFeedback: ({ state, sramSolved }) => {
      const rOk = Boolean(sramSolved?.readStable);
      const wOk = Boolean(sramSolved?.writeStable);
      const edaOpen = Boolean(state?.edaInspected?.has?.('sram'));
      if (!rOk || !wOk) {
        return `Stability check needs a tweak (${!rOk ? 'raise Read Guard (CR) for Read stability' : 'lower Write Ease (PR) for Write stability'}) before exporting.`;
      }
      if (!edaOpen) {
        return `Your 6T cell is Read- and Write-stable! Tap Inspect Blueprints in the dock to inspect and export your real ngspice .spice subcircuit.`;
      }
      return 'Memory blueprint signed off! All six transistors, ratios, and stability margins are ready for real circuit simulation.';
    },
  },

  /* --------------------- MODULE 7: FULL DIE / TAPEOUT (DAYS 19–21) --------------------- */
  'd19-l1': {
    friendlyTitle: 'Inside a Five-Story Copper City',
    intuition:
      'A full processor packs billions of tiny switches on the ground floor and stacks five stories of crisscrossing copper highways overhead. A symmetric H-shaped clock network reaches every district at the exact same instant.',
    tryPrompt:
      'Slide Separate Layers past 60% to lift the five copper floors apart, then click Signals to light up the symmetric Clock H-Tree!',
    takeaway:
      'Stacked vertically like skyscrapers, a single fingernail-sized chip hides miles of microscopic copper wiring inside.',
    focusControls: ['explode', 'viewMode'],
    highlightControl: 'field-die-explode',
    liveFeedback: ({ state }) => {
      const exp = Math.round((state?.die?.explode ?? 0) * 100);
      const view = state?.die?.viewMode || 'silicon';
      if (exp < 60) {
        return `Layers are separated ${exp}% — slide Separate Layers past 60% to lift all five stories of copper highways cleanly apart!`;
      }
      if (view !== 'signals') {
        return `Awesome view of the 5-layer stack (${exp}%)! Now click Signals to illuminate the symmetric H-shaped clock tree.`;
      }
      return `Look at that glowing H-Tree hovering across the ${exp}%-separated skyscraper — equal path lengths deliver the clock beat in lockstep everywhere!`;
    },
  },

  'd19-l2': {
    friendlyTitle: 'Why Heavy Power Highways Stop Voltage Sag',
    intuition:
      'When millions of switches flip at once, huge currents rush through overhead copper wires — causing voltage to sag just like house lights dimming when an air conditioner kicks on. Thicker power grids stop the sag.',
    tryPrompt:
      'In Voltage Sag view, click Power Grid 1× to double the top copper grid to Power Grid 2× and watch voltage sag drop ≤ 60 mV!',
    takeaway:
      'Strong top-floor power straps are invisible heroes — without them, fast processors stumble from sudden voltage brownouts.',
    focusControls: ['explode', 'viewMode', 'clock', 'pdn'],
    highlightControl: 'btn-die-pdn',
    liveFeedback: ({ state, dieMetrics }) => {
      const view = state?.die?.viewMode || 'irDrop';
      const ir = Math.round(dieMetrics?.irDropMv ?? 100);
      const pdn = state?.die?.pdnLevel === 'reinforced' ? 'Power Grid 2×' : 'Power Grid 1×';
      if (view !== 'irDrop') {
        return 'Click Voltage Sag in the dock to view the live voltage-sag heatmap across your processor cores.';
      }
      if (!dieMetrics?.irSignOffPass) {
        return `Voltage sags by ${ir} mV on ${pdn} (limit ≤ 60 mV) — red hotspots are starving for clean voltage! Click Power Grid 1× to double the top copper straps.`;
      }
      return `Voltage rock-steady! Switching to ${pdn} slashed voltage sag down to just ${ir} mV across every core.`;
    },
  },

  'd20-l1': {
    friendlyTitle: 'Preventing Electron Wind from Wearing Out Wires',
    intuition:
      'Pack too much electrical current into a skinny copper highway and rushing electrons physically shove copper atoms downstream like wind carving sand — slowly wearing a wire thin until the chip fails months later.',
    tryPrompt:
      'Reinforce Power Grid 2× (and tune Clock while staying ≥ 3.6 GHz) until wire current density drops safely to ≤ 1.80 mA/µm.',
    takeaway:
      'Reliability limits like electromigration are what ensure your laptop or phone chip runs smoothly for years instead of burning out in weeks.',
    focusControls: ['explode', 'viewMode', 'clock', 'pdn'],
    highlightControl: 'btn-die-pdn',
    liveFeedback: ({ state, dieMetrics }) => {
      const ghz = Number(state?.die?.clockGhz ?? 4.8);
      const em = Number(dieMetrics?.emDensity_mAum ?? 2.0);
      const pdn = state?.die?.pdnLevel === 'reinforced';
      if (!pdn && !dieMetrics?.emPass) {
        return `Extreme electron wind at ${em.toFixed(2)} mA/µm (limit 1.80)! Click Power Grid 1× → Power Grid 2× to widen the copper straps and spread the current.`;
      }
      if (!dieMetrics?.emPass) {
        return `Current density is still ${em.toFixed(2)} mA/µm (limit 1.80). Ease Clock slightly down (keeping ≥ 3.6 GHz) to bring wire wear into the safe zone.`;
      }
      if (ghz < 3.6) {
        return `Wires are super safe (${em.toFixed(2)} mA/µm), but Clock dropped to ${ghz.toFixed(1)} GHz — slide Clock back up to at least 3.6 GHz!`;
      }
      return `Long-life copper reliability achieved! Running strong at ${ghz.toFixed(1)} GHz with gentle ${em.toFixed(2)} mA/µm current density.`;
    },
  },

  'd20-l2': {
    friendlyTitle: 'Keeping a Gigahertz Processor Cool',
    intuition:
      'Pushing a processor faster demands both more ticks per second and higher voltage — causing heat to climb dramatically! Notice how busy math cores glow bright orange-red while calmer memory caches stay cool.',
    tryPrompt:
      'Ease the Clock slider down gently from 4.8 GHz (keeping at least 3.2 GHz) until peak silicon temperature cools to ≤ 82 °C.',
    takeaway:
      'Heat limits are the exact reason modern computers moved from one blazing-hot core to many cooler, cooperating cores.',
    focusControls: ['explode', 'viewMode', 'clock', 'pdn'],
    highlightControl: 'field-die-clock',
    liveFeedback: ({ state, dieMetrics }) => {
      const ghz = Number(state?.die?.clockGhz ?? 4.8);
      const temp = Math.round(dieMetrics?.peakTempC ?? 95);
      const watts = Math.round(dieMetrics?.totalPowerW ?? 100);
      if (temp > 82) {
        return `Sizzling at ${temp}°C (${watts} W at ${ghz.toFixed(1)} GHz)! Slide Clock slightly left and watch the glowing red math cores cool right down.`;
      }
      if (ghz < 3.2) {
        return `Nice and cool (${temp}°C), just a bit below the speed target (${ghz.toFixed(1)} GHz). Slide Clock back up to at least 3.2 GHz!`;
      }
      return `Cool, swift, and balanced! Sustaining ${ghz.toFixed(1)} GHz at a comfortable ${temp}°C (${watts} W) right inside the thermal envelope.`;
    },
  },

  'd21-l1': {
    friendlyTitle: 'The Final Safety Inspection Before Manufacturing',
    intuition:
      'Before a chip factory cuts a single quartz stencil, your full processor must clear EVERY physical check at the same time: brisk gigahertz speed, steady voltage, long-life copper wires, and safe operating heat.',
    tryPrompt:
      'Reinforce Power Grid 2× and tune Clock (≥ 3.4 GHz) so voltage sag ≤ 60 mV, wire wear ≤ 1.80 mA/µm, AND Peak Heat ≤ 85 °C all pass together!',
    takeaway:
      'Clearing every electrical, timing, and thermal gate simultaneously is the exact milestone semiconductor teams celebrate before tapeout.',
    focusControls: ['explode', 'viewMode', 'clock', 'pdn'],
    highlightControl: 'btn-die-pdn',
    liveFeedback: ({ state, dieMetrics }) => {
      const ghz = Number(state?.die?.clockGhz ?? 4.5);
      const ir = Math.round(dieMetrics?.irDropMv ?? 100);
      const em = Number(dieMetrics?.emDensity_mAum ?? 2.0);
      const temp = Math.round(dieMetrics?.peakTempC ?? 90);
      if (!dieMetrics?.irSignOffPass || !dieMetrics?.emPass) {
        return `Power grid needs help: Voltage sag ${ir} mV · Wire wear ${em.toFixed(2)} mA/µm. Click Power Grid 1× → Power Grid 2× to reinforce the top copper straps!`;
      }
      if (!dieMetrics?.thermalPass) {
        return `Power grid is clean (${ir} mV · ${em.toFixed(2)} mA/µm), but cores run hot at ${temp}°C! Ease Clock slightly down to cool below 85°C.`;
      }
      if (ghz < 3.4) {
        return `All safety checks are green, and Clock is ${ghz.toFixed(1)} GHz — nudge Clock up to at least 3.4 GHz!`;
      }
      return `All four physical sign-off gates GREEN! ${ghz.toFixed(1)} GHz · ${ir} mV sag · ${em.toFixed(2)} mA/µm wear · ${temp}°C peak heat.`;
    },
  },

  'd21-l2': {
    friendlyTitle: 'Tapeout! Sending Your Chip to the Factory',
    intuition:
      'You started with a single microscopic switch made from refined sand — and climbed all seven floors of real chip engineering to a complete five-layer microprocessor ready for real-world manufacturing!',
    tryPrompt:
      'Confirm your processor passes all physical checks, then tap Tapeout Audit in the dock to inspect your complete Scorecard and factory bundle!',
    takeaway:
      'The files you can export right here use the real open-source SkyWater 130nm format that real students and engineers manufacture onto real silicon.',
    focusControls: ['explode', 'viewMode', 'clock', 'pdn', 'eda'],
    highlightControl: 'btn-die-open-eda',
    liveFeedback: ({ state, dieMetrics }) => {
      const clean = Boolean(
        dieMetrics?.irSignOffPass && dieMetrics?.emPass && dieMetrics?.thermalPass
      );
      const edaOpen = Boolean(state?.edaInspected?.has?.('die'));
      if (!clean) {
        return 'Keep Power Grid 2× active and Clock in a cool, balanced range (~3.5 GHz) so every physical sign-off gauge stays green.';
      }
      if (!edaOpen) {
        return 'Every physical gauge on your microprocessor is green! Tap Tapeout Audit in the dock to inspect your Scorecard and OpenLane factory bundle.';
      }
      return 'Congratulations — TAPEOUT COMPLETE! You just journeyed from one glowing electron river all the way to a factory-ready SkyWater 130nm microprocessor.';
    },
  },
};

/* ============================================================================
 * 4. Safe Lookup Helper
 * ============================================================================ */

const DEFAULT_FOCUS_BY_WORKBENCH = {
  mosfet: ['vGate', 'vDrain'],
  cmos: ['inputA', 'slowMo'],
  fab: ['stages', 'play'],
  rtl: ['inputs', 'eda'],
  timing: ['drives'],
  sram: ['op', 'storedBit', 'probe'],
  die: ['explode', 'viewMode'],
};

const DEFAULT_HIGHLIGHT_BY_WORKBENCH = {
  mosfet: 'field-vgate',
  cmos: 'btn-cmos-input-a',
  fab: 'btn-fab-play',
  rtl: 'btn-rtl-in-a',
  timing: 'btn-sta-drive-0',
  sram: 'btn-sram-op-read',
  die: 'field-die-explode',
};

/**
 * Retrieve the plain-English Discovery Guide for a lab object or lab ID string.
 * Always returns a complete, safe guide object (never null/undefined).
 */
export function getDiscoveryGuide(lab) {
  const id = typeof lab === 'string' ? lab : lab?.id;
  if (id && LAB_DISCOVERY_GUIDES[id]) {
    return LAB_DISCOVERY_GUIDES[id];
  }

  const wb = (typeof lab === 'object' && lab?.workbench) || 'mosfet';
  const friendlyWb = FRIENDLY_WORKBENCHES[wb] || FRIENDLY_WORKBENCHES.mosfet;

  return {
    friendlyTitle: (typeof lab === 'object' && lab?.title) || friendlyWb.friendlyName,
    intuition: friendlyWb.tagline,
    tryPrompt:
      (typeof lab === 'object' && lab?.prompt) ||
      'Adjust the highlighted control below and watch how the 3D silicon responds in real time.',
    takeaway:
      'Every microchip combines simple physical principles like this millions of times over to power modern computing.',
    focusControls: DEFAULT_FOCUS_BY_WORKBENCH[wb] || ['vGate'],
    highlightControl: DEFAULT_HIGHLIGHT_BY_WORKBENCH[wb] || 'field-vgate',
    liveFeedback: () =>
      `Explore ${friendlyWb.friendlyName} freely — adjust the highlighted controls and watch the live 3D silicon react.`,
  };
}
