/**
 * SILICA — Zero-Knowledge Beginner Orientation, Interactive UI Tour Steps,
 * Per-Workbench Plain-English Guides, and Searchable A-Z VLSI Glossary.
 *
 * Designed so someone with zero prior electronics or chip-design background
 * understands every visual layer, every UI button, and every concept step by step.
 */

export const TOUR_STEPS = [
  {
    id: 'welcome',
    target: null,
    placement: 'bottom-center',
    kicker: 'Step 1 of 8 · Welcome to Microchips',
    title: 'From Beach Sand to Supercomputers',
    body: 'Every phone, laptop, and AI server is powered by billions of microscopic switches carved into ultra-pure silicon. What you see floating in front of you is ONE of those switches (a transistor), magnified about 10 million times.',
    tip: 'Zero background needed — we will explain every button and idea one tiny step at a time.',
  },
  {
    id: 'stage',
    target: null,
    placement: 'bottom-center',
    kicker: 'Step 2 of 8 · Your 3D Silicon Stage',
    title: 'Spin, Zoom & Click Any Layer',
    body: 'Drag anywhere on the dark background to orbit around the chip in 3D, or scroll to zoom in closely. Curious what a copper bar, glass sheet, or glowing particle stream is? Click directly on any 3D part to inspect it in plain English.',
    tip: 'Press R (or click the SILICA logo top-left) anytime to smoothly re-center the camera.',
  },
  {
    id: 'workbenches',
    target: '.chapter-nav',
    placement: 'bottom',
    kicker: 'Step 3 of 8 · Top Navigation Bar',
    title: '7 Chapters From 1 Switch to a Whole CPU',
    body: 'Each tab zooms out one level of real chip engineering: 01 Device (a single switch) → 02 CMOS (logic gates) → 03 Layout (printing masks with UV light) → 04 RTL (chip code) → 05 Timing (speed races) → 06 SRAM (memory) → 07 Tapeout (a full processor).',
    tip: 'Start on 01 Device — you can also switch chapters anytime with number keys 1 through 7.',
  },
  {
    id: 'mission',
    target: '#mission-card',
    placement: 'right',
    kicker: 'Step 4 of 8 · Step-by-Step Guide Card',
    title: 'One Calm Goal at a Time',
    body: 'Never wonder what to do next. This card gives you one small hands-on experiment at a time. As you adjust the chip, the live checklist turns green automatically. Tap Guide for plain-English help or Deep Dive for the real physics.',
    tip: 'Want to explore freely without checklists? Switch to Free Sandbox anytime.',
  },
  {
    id: 'controls',
    target: '#control-dock',
    placement: 'top',
    kicker: 'Step 5 of 8 · Hardware Control Dock',
    title: 'Your Live Silicon Controls',
    body: 'Think of a transistor like a water faucet: Gate Voltage is the handle that opens the valve, Drain Voltage is the pressure pushing electricity across, and mA shows how much current flows. Hover any control to see what it means.',
    tip: 'Try clicking the button below right now to turn Gate Voltage UP and watch the electron river ignite!',
    interactiveDemo: 'toggleMosfetSwitch',
  },
  {
    id: 'instruments',
    target: '#btn-toggle-probe',
    placement: 'top',
    kicker: 'Step 6 of 8 · Scientific Oscilloscopes',
    title: 'Live Graphs (Hidden Until You Want Them)',
    body: 'Real chip engineers verify behavior using curves and waveforms (I–V plots, switching waves, SRAM butterfly eyes). Click this button — or press W — whenever you want a live scope in the top-right corner.',
    tip: 'Kept closed by default so over 85% of your screen stays calm, unobstructed 3D silicon.',
  },
  {
    id: 'utilities',
    target: '.utility-cluster',
    placement: 'bottom-end',
    kicker: 'Step 7 of 8 · Cleanroom Utility Tools',
    title: 'Blueprints, X-Ray Slicer & Graphics',
    body: 'EDA opens the exact real-world blueprint files (.spice, .v, .mag, .sdc) used at real chip factories. Slice (scissors) cuts the 3D chip open like an MRI scan. Share copies a link of your exact build, Reset centers the view, and Quality tunes 3D graphics for your PC.',
    tip: 'Only one side panel opens at a time so the interface never gets crowded.',
  },
  {
    id: 'curriculum_help',
    target: '#btn-toggle-curriculum',
    placement: 'bottom-start',
    kicker: 'Step 8 of 8 · 21-Day Academy & Help Anytime',
    title: 'Go at Your Own Pace — Help Is Always 1 Click Away',
    body: 'Click Day 01 here to browse all 21 bite-sized days (42 hands-on labs). Your progress saves automatically in your browser. Whenever a term or button feels unfamiliar, click the ? button in the top-right bar for a Plain-English Workbench Guide, A–Z Glossary, or to replay this tour.',
    tip: 'You are completely ready! Let’s run your very first real silicon experiment.',
  },
];

export const WORKBENCH_GUIDES = {
  mosfet: {
    id: 'mosfet',
    kicker: '01 Device · Beginner Primer',
    headline: 'Meet a Single Silicon Switch (MOSFET)',
    everydayAnalogy:
      'Think of a MOSFET like an electronically controlled water faucet with zero moving parts. Electricity wants to travel from Source to Drain, but a solid silicon wall blocks it — until you apply a small voltage to the Gate handle above, which magnetically pulls an invisible conductive river of electrons right beneath a thin glass layer.',
    whatYouSee: [
      {
        label: 'Copper Blocks (Source · Gate · Drain)',
        desc: 'Metal contacts that wire this microscopic switch to the rest of the microchip.',
      },
      {
        label: 'Clear Glass Layer (SiO₂ Oxide)',
        desc: 'An atomic-thin glass insulator under the Gate — its electric field reaches through without letting electricity leak out the top.',
      },
      {
        label: 'Glowing Cyan River (Channel)',
        desc: 'Free electrons surging from Source to Drain once Gate Voltage crosses the turn-on threshold (~0.55 V).',
      },
    ],
    uiControls: [
      {
        name: 'NMOS / PMOS',
        desc: 'Two complementary switch flavors: NMOS turns ON with high Gate voltage (carries electrons); PMOS turns ON with low Gate voltage (carries positive holes).',
      },
      {
        name: 'Gate Voltage (V)',
        desc: 'The electrical handle. Slide it past ~0.6 V on NMOS to open the switch and form the cyan channel.',
      },
      {
        name: 'Drain Voltage (V)',
        desc: 'The electrical push pulling electrons across the channel. Higher voltage speeds up current until the channel pinches off (Saturation).',
      },
      {
        name: 'W/L · PVT',
        desc: 'Opens extra physical sizing sliders: Width (W) makes the pipe wider for more current; Length (L) changes gate length; TT/SS/FF simulate normal, hot/slow, or cold/fast factory silicon.',
      },
      {
        name: 'I–V (or press W)',
        desc: 'Toggles the live oscilloscope plotting Current (mA) vs Voltage (V) and subthreshold leakage.',
      },
    ],
  },
  cmos: {
    id: 'cmos',
    kicker: '02 CMOS · Beginner Primer',
    headline: 'Pairing Two Switches to Make Logic Decisions',
    everydayAnalogy:
      'A CMOS logic gate works like a perfectly synchronized seesaw: a top PMOS switch connects the output to Power (1.8 V = Logic 1), while a bottom NMOS switch connects it to Ground (0 V = Logic 0). When one switch closes, the other opens — so almost zero electricity is wasted while sitting still!',
    whatYouSee: [
      {
        label: 'Top Copper Rail (VDD 1.8V)',
        desc: 'The chip’s positive power supply representing binary "1".',
      },
      {
        label: 'Front Steel Rail (GND 0.0V)',
        desc: 'Electrical ground representing binary "0".',
      },
      {
        label: 'Glowing Output Beacon (OUT)',
        desc: 'Lights warm amber for Logic 1 (1.8 V) and cool dark cyan for Logic 0 (0.0 V).',
      },
    ],
    uiControls: [
      {
        name: 'INV / NAND2 / NOR2',
        desc: 'Pick the logic gate: Inverter flips 0↔1; NAND2 outputs 0 only when BOTH A and B are 1; NOR2 outputs 1 only when BOTH are 0.',
      },
      {
        name: 'A / B Toggle Buttons',
        desc: 'Flip the binary input signals between 0 (LOW) and 1 (HIGH) and watch the switches trade places.',
      },
      {
        name: 'Size (W_p, W_n, C_L)',
        desc: 'Physically widen the PMOS or NMOS transistors in 3D to make rising and falling speeds balanced (Skew ≈ 1.0×).',
      },
      {
        name: '0.2× Slow-Mo & Wave',
        desc: 'Slow down the burst of electrons during switching, or open the Transient & Noise Margin oscilloscope.',
      },
    ],
  },
  fab: {
    id: 'fab',
    kicker: '03 Layout · Beginner Primer',
    headline: 'How Factories Print Microchips with UV Light',
    everydayAnalogy:
      'Microchips aren’t assembled with tiny tweezers — they are printed like multi-layer silkscreen photographs! Factories shine deep-ultraviolet light through patterned quartz stencils (masks) onto light-sensitive silicon, building up doped wells, polysilicon gates, vertical vias, and copper wires layer by layer.',
    whatYouSee: [
      {
        label: 'Hovering Quartz Stencil & UV Beam',
        desc: 'Visible at Stage 3 (UV Litho) — projects your exact 2D mask pattern onto golden photoresist.',
      },
      {
        label: 'Vertical Silver Pillars (licon Vias)',
        desc: 'Microscopic tungsten elevators connecting flat copper Metal 1 wires down to silicon transistors.',
      },
      {
        label: 'Copper Bridges (met1)',
        desc: 'Top-layer wiring carrying power (top/bottom rails) and signals between transistors.',
      },
    ],
    uiControls: [
      {
        name: 'Play Fab & 6 Stage Tabs',
        desc: 'Watch the chip build itself step-by-step from bare Wafer → Wells & Taps → UV Litho → Poly Gate → Contacts → Metal 1.',
      },
      {
        name: 'Edit Mask',
        desc: 'Opens the 2D chip blueprint painter! Switch presets (Inverter, NAND2, DRC Lab) or paint real sky130A layers and watch the 3D chip rebuild live.',
      },
      {
        name: 'EDA (Top-Right)',
        desc: 'Inspect real DRC (manufacturing rule checks), Graph LVS (verifying your wiring matches the circuit), and export Magic .mag or extracted .spice files.',
      },
    ],
  },
  rtl: {
    id: 'rtl',
    kicker: '04 RTL · Beginner Primer',
    headline: 'Writing Code That Automatically Turns into Silicon',
    everydayAnalogy:
      'Nobody draws a billion transistors by hand. Instead, engineers write behavior in a hardware language called Verilog (like a recipe: "sum = a ^ b"). A synthesizer tool reads that code and automatically snaps pre-made silicon building blocks ("standard cells") onto the chip like LEGO bricks!',
    whatYouSee: [
      {
        label: '3D Standard Cell Blocks (AND, XOR, MUX, DFF)',
        desc: 'Each dark architectural block is a real SkyWater 130nm cell synthesized straight from your Verilog code.',
      },
      {
        label: 'Glowing Signal Traces',
        desc: 'Copper wires connecting inputs on the left through each logic column to outputs on the right — glowing cyan when carrying a binary 1.',
      },
      {
        label: 'Gold Beacon on DFF (Flip-Flop)',
        desc: 'A clocked memory element that holds its stored bit steady until the clock ticks.',
      },
    ],
    uiControls: [
      {
        name: 'A, B, C, SEL Switches',
        desc: 'Flip live binary inputs into your circuit and watch logic values ripple through the 3D cells.',
      },
      {
        name: 'Pulse CLK',
        desc: 'Sends one rising clock tick to clocked circuits (like Registered ALU) so the D-Flip-Flop captures its new value.',
      },
      {
        name: 'Wave (VCD)',
        desc: 'Opens a GTKWave-style digital logic trace recording how every wire changes across clock ticks.',
      },
      {
        name: 'Verilog (or EDA)',
        desc: 'Edit live Verilog code directly, switch circuit templates, and view the live Exhaustive Testbench verifying every input combination.',
      },
    ],
  },
  timing: {
    id: 'timing',
    kicker: '05 Timing · Beginner Primer',
    headline: 'The Nanosecond Relay Race Inside Every Chip',
    everydayAnalogy:
      'Every clock tick (billions of times per second), one register launches a data wave down a row of logic gates, racing to reach the next register before the next clock tick arrives. Arrive too LATE = Setup Violation (chip misses the answer). Arrive too EARLY on a shortcut = Hold Violation (new data overwrites old data)!',
    whatYouSee: [
      {
        label: 'Cyan Data Wave',
        desc: 'Your logic signal sprinting across four standard cells (U1 NAND2 → U2 XOR2 → U3 MUX2 → U4 OR2).',
      },
      {
        label: 'Gold Clock Highway & Serpentine Skew Coil',
        desc: 'Overhead copper rail delivering the clock edge to FF_capture. Adding Clock Skew physically expands a serpentine delay coil to borrow extra picoseconds.',
      },
      {
        label: 'Amber Flash Ring on FF_capture',
        desc: 'Pulses when a Hold Violation occurs — meaning fast data raced through too early!',
      },
    ],
    uiControls: [
      {
        name: 'U1–U4 (×1 / ×2 / ×4)',
        desc: 'Click any stage to swap in a stronger, physically wider gate that pushes signals faster (at the cost of slightly more silicon area).',
      },
      {
        name: 'Hold Buf (0 / 1 / 2)',
        desc: 'Inserts dedicated slow delay cells to safely pad a fast path and eliminate Hold Violations.',
      },
      {
        name: 'SS / TT / FF Corners',
        desc: 'Test the chip under Slow-Hot (100°C — worst for Setup), Typical (25°C), or Fast-Cold (-40°C — worst for Hold).',
      },
      {
        name: 'Skew & Wave',
        desc: 'Skew opens sliders for Clock Period, Useful Clock Skew, PLL Jitter, and Fast-Path mode. Wave opens the OpenSTA Setup/Hold diagram.',
      },
    ],
  },
  sram: {
    id: 'sram',
    kicker: '06 SRAM · Beginner Primer',
    headline: 'How a Processor Remembers 1s and 0s in 6 Transistors',
    everydayAnalogy:
      'Think of a 6T SRAM bitcell like two friends leaning against each other so neither can fall: one inverter holds node Q at "1" while the other holds Q̄ at "0", locking the bit in place forever while power is on. Two front guard doors (Access FETs) open only when the Wordline calls this cell to Read or Write.',
    whatYouSee: [
      {
        label: 'Glowing Glass Pillars (Q and Q̄)',
        desc: 'The two opposite storage nodes holding your bit — warm copper-gold = 1 (1.8 V), cool cyan = 0 (0 V).',
      },
      {
        label: 'Front Cyan Wordline (WL) & Side Copper Bitlines (BL / BLB)',
        desc: 'WL unlocks the cell doors; BL and BLB carry data in (Write) or sense the stored bit out (Read).',
      },
      {
        label: 'Morphing Transistors (Pull-Down & Pull-Up)',
        desc: 'Watch the inner transistors physically widen or narrow as you tune Cell Ratio (CR) and Pull-Up Ratio (PR)!',
      },
    ],
    uiControls: [
      {
        name: 'HOLD / READ / WRITE',
        desc: 'Switch between quietly holding a bit, reading it onto the bitlines, or overpowering it to write a new value.',
      },
      {
        name: 'Q (0 / 1) Button',
        desc: 'Flip which bit is currently stored inside the 6-transistor memory cell.',
      },
      {
        name: 'Cell Ratio (CR) & Pull-Up (PR)',
        desc: 'The classic SRAM tug-of-war: higher CR prevents accidental Read Upsets, while lower PR lets you cleanly Write new bits!',
      },
      {
        name: 'Butterfly (or press W)',
        desc: 'Opens the famous Butterfly Curve oscilloscope — the bigger the square eye inside the wings, the safer your memory bit.',
      },
    ],
  },
  die: {
    id: 'die',
    kicker: '07 Tapeout · Beginner Primer',
    headline: 'Zooming Out to the Entire Processor Die',
    everydayAnalogy:
      'A finished microprocessor is an upside-down microscopic skyscraper: billions of tiny transistors sit on the ground floor, wired together by 5 stacked highways of copper metal overhead, ringed by 48 golden bond wires connecting the silicon die to the circuit board inside your computer.',
    whatYouSee: [
      {
        label: '5-Layer Copper Metal Stack',
        desc: 'Thin lower wires connect nearby logic gates; thick top Metal 5 highways distribute heavy power across the entire chip.',
      },
      {
        label: '48 Gold Bond Wires & Ceramic Package',
        desc: 'Real microscopic gold arcs connecting the silicon die edges out to external package pins.',
      },
      {
        label: 'Thermal & IR Drop Heatmaps',
        desc: 'Reveal which CPU cores run hottest and where power-grid voltage droops under heavy gigahertz load.',
      },
    ],
    uiControls: [
      {
        name: 'Explode Slider',
        desc: 'Smoothly lifts all 5 copper interconnect layers apart so you can peer between every floor of the chip skyscraper.',
      },
      {
        name: 'Silicon / Signals / IR Drop / Thermal',
        desc: 'Switch lenses: inspect bare metallic copper, live Clock H-Tree waves, power-grid voltage droop (IR Drop), or heat hotspots.',
      },
      {
        name: 'Clock (GHz) & PDN 1× / 2×',
        desc: 'Push processor speed higher and reinforce top-metal copper power straps (PDN 2×) to prevent voltage droop and metal wear-out (Electromigration).',
      },
      {
        name: 'EDA (Tapeout Audit)',
        desc: 'View your live 7-Gate Foundry Sign-Off Scorecard across all disciplines and export a real OpenLane 2 config.json.',
      },
    ],
  },
};

export const GLOSSARY_CATEGORIES = ['All', 'Basics', 'Devices', 'Factory', 'Code & Timing', 'Memory & Die'];

export const GLOSSARY_TERMS = [
  {
    term: 'VLSI',
    short: 'Very-Large-Scale Integration',
    category: 'Basics',
    plain: 'The art and science of packing millions to billions of tiny electronic switches onto a single fingernail-sized slice of silicon to create a microchip.',
    analogy: 'Like shrinking an entire city’s electrical grid, factories, and post offices onto a single grain of rice.',
  },
  {
    term: 'Silicon & Wafer',
    short: 'Ultra-pure crystal foundation',
    category: 'Basics',
    plain: 'Refined from ordinary quartz sand into a flawless crystal cylinder, sliced into mirror-flat circular discs (wafers) on which hundreds of identical chips are printed at once.',
    analogy: 'A semiconductor’s superpower is that we can make it act like either an insulator (glass) or a conductor (copper) on command.',
  },
  {
    term: 'Voltage (V) & Current (mA)',
    short: 'Electrical push & flow',
    category: 'Basics',
    plain: 'Voltage (Volts) is the electrical pressure trying to push charges; Current (milliamps, mA) is the actual rate of electrons flowing through a wire or transistor.',
    analogy: 'Voltage = water pressure in a hose; Current = gallons per second pouring out the nozzle.',
  },
  {
    term: 'Binary Logic (0 and 1)',
    short: 'Digital language of chips',
    category: 'Basics',
    plain: 'Inside SkyWater 130nm chips, 0.0 V represents binary "0" (LOW / OFF) and 1.8 V represents binary "1" (HIGH / ON). Every photo, song, and AI model is built from combinations of 0s and 1s.',
    analogy: 'Like Morse code using only "light off" and "light on", repeated billions of times per second.',
  },
  {
    term: 'SkyWater 130nm (sky130A)',
    short: 'Open-source real chip factory',
    category: 'Basics',
    plain: 'A real-world semiconductor foundry process in Minnesota whose design rules and transistor models are open source — meaning anyone (including you!) can legally design and manufacture real chips on it via OpenLane or Tiny Tapeout.',
    analogy: 'The "Linux of hardware" — real factory silicon rules you can learn and use professionally.',
  },
  {
    term: 'Picosecond (ps) & Nanometer (nm)',
    short: 'Microchip scales of time & size',
    category: 'Basics',
    plain: '1 nanometer (nm) is one-billionth of a meter (~80,000× thinner than a human hair). 1 picosecond (ps) is one-trillionth of a second — light itself travels only 0.3 millimeters in 1 ps!',
    analogy: 'A SkyWater 130nm transistor gate is 150 nm long and switches in under 100 picoseconds.',
  },
  {
    term: 'Transistor (MOSFET)',
    short: 'Microscopic electric switch',
    category: 'Devices',
    plain: 'A Metal-Oxide-Semiconductor Field-Effect Transistor uses a tiny voltage on its Gate terminal to switch electricity ON or OFF between its Source and Drain terminals.',
    analogy: 'An invisible faucet with no moving parts that can flip ON and OFF billions of times per second.',
  },
  {
    term: 'NMOS & PMOS',
    short: 'Complementary twin switches',
    category: 'Devices',
    plain: 'NMOS switches turn ON when Gate voltage is HIGH (1) and pull signals down to 0 V using fast electrons. PMOS switches turn ON when Gate voltage is LOW (0) and pull signals up to 1.8 V using slower positive "holes".',
    analogy: 'A tag team: NMOS is great at pulling down to 0, PMOS is great at lifting up to 1.',
  },
  {
    term: 'Threshold Voltage (V_th)',
    short: 'Turn-on tipping point',
    category: 'Devices',
    plain: 'The minimum Gate voltage (around 0.55 V in sky130) needed to pull enough electrons beneath the gate glass to form a conductive channel.',
    analogy: 'The exact amount you have to twist a stiff faucet handle before water finally starts flowing.',
  },
  {
    term: 'Cutoff / Linear / Saturation',
    short: '3 operating modes of a MOSFET',
    category: 'Devices',
    plain: 'Cutoff = switch is OFF. Linear = switch is ON and acts like a controllable resistor. Saturation = Drain voltage is high enough that the channel pinches down at the Drain end and current levels off.',
    analogy: 'Off, partially open hose, and full-pressure waterfall.',
  },
  {
    term: 'W / L (Width & Length)',
    short: 'Transistor physical dimensions',
    category: 'Devices',
    plain: 'Widening a transistor (larger W) lets more current flow so it switches heavy loads faster, while also making it take up more chip area and capacitance. Longer L reduces leakage and short-channel distortion.',
    analogy: 'Making a highway wider (more lanes = larger W) lets more cars pass per second.',
  },
  {
    term: 'DIBL & Subthreshold Slope',
    short: 'Short-channel leakage effects',
    category: 'Devices',
    plain: 'When a transistor gate is very short (150 nm), high Drain voltage tugs on the channel and lowers the turn-on barrier (DIBL). Subthreshold Slope (mV/dec) measures how sharply a switch turns off below threshold.',
    analogy: 'A leaky faucet that drips slightly faster when water pressure is cranked high or when pipes get hot.',
  },
  {
    term: 'CMOS Gate (INV / NAND / NOR)',
    short: 'Zero-idle-power logic block',
    category: 'Devices',
    plain: 'Complementary MOS pairs PMOS pull-up switches with NMOS pull-down switches. Because one side is always OFF once settled, CMOS chips draw almost zero idle power.',
    analogy: 'An airlock with two doors — never open both at once so energy doesn’t rush straight out.',
  },
  {
    term: 'Noise Margin (NM_L & NM_H)',
    short: 'Glitch immunity cushion',
    category: 'Devices',
    plain: 'How much unwanted voltage noise or interference a logic gate can tolerate on its input without accidentally flipping its output to the wrong binary answer.',
    analogy: 'A safety buffer zone on a thermostat so tiny drafts don’t make the heater flicker on and off.',
  },
  {
    term: 'PVT Corners (TT / SS / FF)',
    short: 'Factory, voltage & temperature extremes',
    category: 'Devices',
    plain: 'Process, Voltage, Temperature corners. TT = Typical (25°C, 1.8V); SS = Slow-Slow & Hot (100°C, 1.6V — slowest transistors); FF = Fast-Fast & Cold (-40°C, 1.95V — fastest transistors).',
    analogy: 'Stress-testing a car both in Death Valley heat (SS) and Arctic winter (FF) before shipping.',
  },
  {
    term: 'Photolithography & Mask',
    short: 'Optical chip printing',
    category: 'Factory',
    plain: 'Shining deep-ultraviolet (UV) light through a patterned quartz stencil (photomask) onto light-sensitive photoresist to transfer microscopic circuit shapes onto silicon.',
    analogy: 'Like an ultra-precise photographic darkroom projector working at nanometer scale.',
  },
  {
    term: 'DRC (Design Rule Check)',
    short: 'Factory manufacturability rules',
    category: 'Factory',
    plain: 'Automated checks verifying your drawn shapes obey the physical limits of the chip factory — such as minimum spacing, poly endcap overhang (poly.8), and N-Well enclosure.',
    analogy: 'A building code inspector making sure walls aren’t too thin to stand up during construction.',
  },
  {
    term: 'CMOS Latch-Up & Well Taps',
    short: 'Preventing self-destructive shorts',
    category: 'Factory',
    plain: 'Without periodic Well/Substrate Taps tying silicon wells solidly to VDD and GND, stray current can trigger a hidden parasitic short circuit that latches power straight into ground.',
    analogy: 'Installing lightning grounding rods on a building so electrical spikes drain safely away.',
  },
  {
    term: 'LVS (Layout vs Schematic)',
    short: 'Circuit wiring proof',
    category: 'Factory',
    plain: 'Extracts the electrical netlist from your drawn physical shapes and mathematically proves every single transistor and wire matches the intended schematic with zero missing connections or shorts.',
    analogy: 'Comparing the finished house’s actual electrical wiring against the architect’s original diagram.',
  },
  {
    term: 'EDA Tools (ngspice, Magic, OpenSTA)',
    short: 'Electronic Design Automation software',
    category: 'Factory',
    plain: 'Professional software suites chip engineers use to simulate physics (ngspice), draw masks (Magic), compile Verilog code (Yosys), verify speed (OpenSTA), and build final chips (OpenLane).',
    analogy: 'The CAD, compiler, and wind-tunnel simulator toolkit of the semiconductor industry.',
  },
  {
    term: 'Verilog RTL & Synthesis',
    short: 'Hardware code → physical gates',
    category: 'Code & Timing',
    plain: 'Register-Transfer Level (RTL) code written in Verilog describes what digital logic should compute. Synthesis compiles that text directly into physical standard cells wired together on silicon.',
    analogy: 'Writing a blueprint recipe in text and having a robot factory automatically build the exact machine.',
  },
  {
    term: 'Testbench & VCD Waveform',
    short: 'Automated chip verification',
    category: 'Code & Timing',
    plain: 'A Testbench automatically feeds every test input into your Verilog circuit and checks outputs against expected golden answers. A VCD waveform graphs every wire over time like an EKG.',
    analogy: 'Unit tests plus a slow-motion instant replay camera for digital wires.',
  },
  {
    term: 'Clock & D-Flip-Flop (DFF)',
    short: 'The chip’s heartbeat & snapshots',
    category: 'Code & Timing',
    plain: 'The Clock is a steady square-wave metronome (millions or billions of beats per second). A D-Flip-Flop freezes and remembers a wire’s value strictly on the rising beat of the clock.',
    analogy: 'A conductor’s baton keeping every musician in an orchestra perfectly synchronized on each beat.',
  },
  {
    term: 'Setup & Hold Time (OpenSTA)',
    short: 'The two golden speed rules',
    category: 'Code & Timing',
    plain: 'Setup time: incoming data must arrive slightly BEFORE the clock edge so it settles cleanly. Hold time: old data must stay steady slightly AFTER the clock edge before new data overwrites it.',
    analogy: 'Posing still slightly before a camera shutter clicks (Setup) and holding still just after (Hold) so the photo isn’t blurry!',
  },
  {
    term: 'Clock Skew & PLL Jitter',
    short: 'Clock arrival offset & wobble',
    category: 'Code & Timing',
    plain: 'Clock Skew is a deliberate or accidental difference in when the clock reaches two flip-flops (useful skew can help tight paths!). Clock Jitter is tiny real-world wobble in the clock oscillator.',
    analogy: 'Skew = delaying the finish-line stopwatch slightly; Jitter = slight hand tremor on the stopwatch button.',
  },
  {
    term: '6T SRAM Bitcell',
    short: 'Ultra-fast on-chip cache memory',
    category: 'Memory & Die',
    plain: 'Static Random-Access Memory stores 1 bit using 6 transistors: 4 form two cross-coupled inverters that lock Q and Q̄ opposite each other, and 2 Access FETs act as front doors controlled by the Wordline.',
    analogy: 'Two interlocking spring latches inside a vault guarded by twin security doors.',
  },
  {
    term: 'Cell Ratio (CR) & Pull-Up Ratio (PR)',
    short: 'SRAM Read vs Write balance',
    category: 'Memory & Die',
    plain: 'CR compares Pull-Down NMOS strength to Access FET strength (higher CR prevents accidental bit flips during Read). PR compares Pull-Up PMOS to Access FET (lower PR ensures Writes succeed).',
    analogy: 'Making a lock sturdy enough that peeking inside won’t break it (CR), yet turnable with the right key (PR).',
  },
  {
    term: 'Butterfly Curve & SNM',
    short: 'Measuring memory safety margin',
    category: 'Memory & Die',
    plain: 'Plotting the two cross-coupled SRAM inverters against each other creates a butterfly-wing shape. Static Noise Margin (SNM) is the largest square that fits inside the butterfly eye — bigger means safer.',
    analogy: 'If the butterfly’s wings close shut, the cell loses its memory bit (Read Upset)!',
  },
  {
    term: 'PDN & IR Voltage Drop',
    short: 'Chip power grid & voltage droop',
    category: 'Memory & Die',
    plain: 'The Power Delivery Network (PDN) routes electricity across thick upper copper layers. Heavy current bursts through finite copper resistance cause voltage to dip (ΔV = I × R) right where ALUs need it most.',
    analogy: 'When everyone in a city turns on air conditioning at once and the house lights briefly dim.',
  },
  {
    term: 'Electromigration (EM)',
    short: 'Copper wire wear-out',
    category: 'Memory & Die',
    plain: 'At extreme current densities, rushing electrons literally bump into copper atoms like wind blowing sand — gradually eroding thin wires over months until a circuit breaks.',
    analogy: 'A fast river slowly eroding its banks — solved by widening the copper power highways (PDN 2×).',
  },
  {
    term: 'Tapeout & GDSII',
    short: 'Final factory release',
    category: 'Memory & Die',
    plain: 'Once a chip passes every sign-off audit (DRC, LVS, Timing, SRAM, IR Drop, EM, Thermal), the final geometric blueprint file (GDSII) is frozen and sent to the foundry to fabricate real silicon!',
    analogy: 'Sending the final master print of a book to the printing press — after months of proofreading.',
  },
];
