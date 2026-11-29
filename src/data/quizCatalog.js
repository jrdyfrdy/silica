/**
 * SILICA v5 — 42 Bespoke Interactive 2D Visual Checkpoints & Diagnostics.
 *
 * Pure ESM data catalog (zero React/DOM dependencies, 100% Node-testable).
 * Every single one of the 42 Academy labs has a custom 2D SVG engineering
 * diagram paired with either:
 *   - `mode: 'hotspot'` — click directly on the exact 2D layer, transistor,
 *     waveform edge, or layout bug inside the interactive 2D SVG diagram.
 *   - `mode: 'choice'` — inspect the live 2D diagram and select the right
 *     engineering decision (with calm, retry-friendly mentor coaching).
 */

export const DIAGRAM_HOTSPOT_IDS = {
  mosfet: ['gate', 'oxide', 'channel', 'source', 'drain', 'substrate'],
  cmos: ['vdd', 'pmos', 'output', 'nmos', 'gnd'],
  mask: ['nwell', 'ntap', 'pdiff', 'poly_endcap', 'ndiff', 'ptap', 'metal_short'],
  rtl: ['clk_edge', 'gate_xor', 'gate_and', 'bug_wave', 'dff_q', 'deep_chain'],
  timing: ['ff_launch', 'logic_chain', 'hold_pad', 'skew_coil', 'ff_capture', 'jitter_zone'],
  sram: ['wordline', 'access_m5', 'pulldown_m1', 'pullup_m2', 'bitlines', 'node_q'],
  die: ['silicon_cores', 'm1_local', 'm5_pdn', 'htree_clk', 'hotspot_thermal', 'bond_wire'],
};

export const LAB_QUIZZES = {
  /* ===================== MODULE 1: MOSFET DEVICE PHYSICS ===================== */
  'd1-l1': {
    labId: 'd1-l1',
    workbench: 'mosfet',
    mode: 'hotspot',
    badge: '2D Spot the Layer',
    diagramType: 'mosfet',
    diagramVariant: 'on',
    question:
      'Click the ultra-thin glass layer in the 2D transistor cross-section that blocks electricity from leaking out the top while letting the Gate electric field pass right through.',
    targetHotspot: 'oxide',
    defaultHint:
      'Look right between the top Gate electrode and the glowing cyan electron channel beneath it.',
    wrongHints: {
      gate: 'That is the top Gate handle — look directly underneath it for the thin insulating glass sheet.',
      channel: 'That glowing cyan strip is the electron river itself! Look just above it for the thin glass insulator.',
      source: 'Source is the left copper entry rail. Look in the center stack under the Gate.',
      drain: 'Drain is the right copper exit rail. Look in the center stack under the Gate.',
      substrate: 'That is the deep dark silicon base. Look right beneath the Gate block.',
    },
    explanation:
      'Spot on! The atomic-thin silicon dioxide (SiO₂) glass lets the Gate voltage pull electrons upward like a magnet through a windowpane — with virtually zero current leaking into the Gate.',
  },

  'd1-l2': {
    labId: 'd1-l2',
    workbench: 'mosfet',
    mode: 'choice',
    badge: '2D Physics Check',
    diagramType: 'mosfet',
    diagramVariant: 'pinchoff',
    question:
      'Look at the tapered cyan channel in the 2D diagram above. Once Drain Voltage pinches the right edge of the channel into Saturation, what happens to the current if you raise Drain Voltage even higher?',
    options: [
      { id: 'a', text: 'Current stays nearly flat and rock-steady' },
      { id: 'b', text: 'Current drops instantly back to zero' },
      { id: 'c', text: 'Current explodes uncontrollably to infinity' },
    ],
    correctId: 'a',
    hint: 'Think of water pouring over a waterfall — making the drop deeper does not make more water enter the top of the river.',
    explanation:
      'Exactly right! Once the channel pinches off near the Drain, electrons sprint across at a steady rate — which is why analog engineers bias amplifiers strictly inside Saturation.',
  },

  'd2-l1': {
    labId: 'd2-l1',
    workbench: 'mosfet',
    mode: 'choice',
    badge: '2D Sizing Check',
    diagramType: 'mosfet',
    diagramVariant: 'wide',
    question:
      'Your team needs a clock buffer with 2× stronger drive current on SkyWater 130nm. Looking at the 2D geometry, what is the cleanest way to double current without slowing down the switch?',
    options: [
      { id: 'a', text: 'Double the Channel Width (W) while keeping Gate Length (L) short' },
      { id: 'b', text: 'Double the Gate Length (L) so the channel is longer' },
      { id: 'c', text: 'Lower the Gate Voltage closer to 0 V' },
    ],
    correctId: 'a',
    hint: 'Imagine plumbing: does a wider pipe or a longer pipe let more water flow at the same pressure?',
    explanation:
      'Correct! Current scales directly with W / L. Keeping Length short at 150 nm while widening Width opens a broader highway for electrons.',
  },

  'd2-l2': {
    labId: 'd2-l2',
    workbench: 'mosfet',
    mode: 'choice',
    badge: '2D Corner Review',
    diagramType: 'mosfet',
    diagramVariant: 'hot',
    question:
      'Why does a PMOS switch in blazing 100°C silicon (Hot · Slow corner) deliver noticeably less current than an identical NMOS switch at room temperature?',
    options: [
      { id: 'a', text: 'PMOS carriers move ~2.5× slower AND hot vibrating silicon atoms scatter charges more' },
      { id: 'b', text: 'Heat melts the copper Drain terminal so voltage disappears' },
      { id: 'c', text: 'PMOS switches only turn ON when Gate Voltage is above 5 V' },
    ],
    correctId: 'a',
    hint: 'Remember two physical effects: positive holes have lower mobility than electrons, and hot lattice atoms jiggle harder.',
    explanation:
      'Nailed it! Real automotive and mobile teams always sign off at hot SS (100°C) corners and widen PMOS devices to compensate for lower hole mobility.',
  },

  'd3-l1': {
    labId: 'd3-l1',
    workbench: 'mosfet',
    mode: 'hotspot',
    badge: '2D Spot the Cause',
    diagramType: 'mosfet',
    diagramVariant: 'dibl',
    question:
      'In an ultra-short transistor, high voltage on one side reaches sideways and tugs the channel slightly open by itself (DIBL). Click the terminal causing that sideways tug in the 2D diagram.',
    targetHotspot: 'drain',
    defaultHint: 'Which side carries the high pulling voltage (1.8 V) on the right side of the channel?',
    wrongHints: {
      source: 'Source sits at 0 V reference — check the high-voltage terminal on the opposite side.',
      gate: 'The Gate is supposed to control the channel vertically! Look for the side terminal stealing control horizontally.',
      oxide: 'The glass insulator sits vertically under the Gate — look at the high-voltage terminal on the right.',
      channel: 'The channel is the victim being tugged! Click the high-voltage terminal on the right pulling on it.',
      substrate: 'Look at the copper-connected terminal on the right holding high voltage.',
    },
    explanation:
      'Right on target! Drain-Induced Barrier Lowering (DIBL) happens when a high-voltage Drain sits too close to the Source. Analog designers lengthen Gate Length to shield the channel.',
  },

  'd3-l2': {
    labId: 'd3-l2',
    workbench: 'mosfet',
    mode: 'choice',
    badge: '2D Leakage Check',
    diagramType: 'mosfet',
    diagramVariant: 'leakage',
    question:
      'Even when Gate Voltage is 0 V ("Switch OFF"), a tiny subthreshold trickle still sneaks across the silicon. Why do smartphone architects obsess over this tiny nanoamp drip?',
    options: [
      { id: 'a', text: 'Multiplied across billions of idle transistors, tiny drips drain standby battery life' },
      { id: 'b', text: 'Because off-state leakage doubles the maximum clock frequency' },
      { id: 'c', text: 'Because subthreshold current flows backwards into the Gate glass' },
    ],
    correctId: 'a',
    hint: 'Think about what happens when you multiply 1 tiny dripping faucet by 10,000,000,000 faucets inside one phone chip.',
    explanation:
      'Exactly! Thermal physics caps how sharply a room-temperature MOSFET can turn off (~60–90 mV/decade), so power-gating idle blocks is vital for battery life.',
  },

  /* ===================== MODULE 2: CMOS STANDARD CELLS ===================== */
  'd4-l1': {
    labId: 'd4-l1',
    workbench: 'cmos',
    mode: 'hotspot',
    badge: '2D Circuit Trace',
    diagramType: 'cmos',
    diagramVariant: 'inv_on',
    question:
      'When Input A = 0 on this 2D CMOS Inverter, the output rises cleanly to 1 (1.8 V). Click the transistor in the 2D schematic that turns ON to connect Output up to Power.',
    targetHotspot: 'pmos',
    defaultHint: 'Look at the upper switch sitting between the Power rail (VDD) and the Output node.',
    wrongHints: {
      nmos: 'The bottom NMOS switch connects to Ground (0 V) — it turns OFF when Input = 0!',
      vdd: 'That is the Power supply rail itself — click the upper switch right underneath it.',
      output: 'That is the Output node receiving 1.8 V — click the upper switch pulling it up.',
      gnd: 'Ground is 0 V at the bottom. Look toward the top half of the seesaw!',
    },
    explanation:
      'Spot on! The top PMOS switch closes to lift Output up to Power while the bottom NMOS opens completely — creating zero direct Power-to-Ground short circuit!',
  },

  'd4-l2': {
    labId: 'd4-l2',
    workbench: 'cmos',
    mode: 'choice',
    badge: '2D Skew Balance',
    diagramType: 'cmos',
    diagramVariant: 'skew',
    question:
      'Your inverter falls from 1→0 twice as fast as it rises from 0→1. Looking at the 2D CMOS schematic, how do library designers make rise and fall speeds match symmetrically?',
    options: [
      { id: 'a', text: 'Widen the top PMOS switch (Wp) to ~2×–2.5× the bottom NMOS width' },
      { id: 'b', text: 'Widen the bottom NMOS switch even further' },
      { id: 'c', text: 'Remove the Ground rail completely' },
    ],
    correctId: 'a',
    hint: 'Rising edges are pulled up by the top PMOS switch, whose positive carriers move slower than NMOS electrons.',
    explanation:
      'Correct! Giving the slower top PMOS ~2.3× more width balances its pull-up strength with the nimble bottom NMOS for clean symmetric clock waves.',
  },

  'd5-l1': {
    labId: 'd5-l1',
    workbench: 'cmos',
    mode: 'choice',
    badge: '2D Cell Architecture',
    diagramType: 'cmos',
    diagramVariant: 'nand_nor',
    question:
      'Why do real chip synthesis libraries strongly prefer NAND2 gates over NOR2 gates whenever possible?',
    options: [
      { id: 'a', text: 'NAND2 stacks fast NMOS in series and puts slower PMOS in parallel, keeping cells compact and quick' },
      { id: 'b', text: 'NOR2 gates cannot output a logical 0' },
      { id: 'c', text: 'NAND2 gates only require 1 transistor total' },
    ],
    correctId: 'a',
    hint: 'Compare stacking two already-slow PMOS switches in series (NOR2) versus stacking two fast NMOS switches in series (NAND2).',
    explanation:
      'Exactly! Stacking slow PMOS switches in series inside a NOR2 requires huge silicon width to keep rising edges fast, making NAND2 the darling of digital VLSI.',
  },

  'd5-l2': {
    labId: 'd5-l2',
    workbench: 'cmos',
    mode: 'choice',
    badge: '2D Fanout Check',
    diagramType: 'cmos',
    diagramVariant: 'fanout',
    question:
      'A heavy 80 fF wire connects your gate to many downstream blocks, making signal edges sluggish. What happens when you upsize BOTH Wp and Wn proportionally?',
    options: [
      { id: 'a', text: 'Drive resistance drops so the heavy wire charges and discharges much faster while staying balanced' },
      { id: 'b', text: 'The wire capacitance disappears completely' },
      { id: 'c', text: 'Output voltage rises from 1.8 V to 3.6 V' },
    ],
    correctId: 'a',
    hint: 'Delay is roughly R × C. Wider switches lower R (resistance) while keeping rise/fall symmetry intact.',
    explanation:
      'Spot on! Standard cell libraries include ×1, ×2, ×4, and ×8 drive-strength variants specifically to push charge rapidly down heavy metal wires.',
  },

  'd6-l1': {
    labId: 'd6-l1',
    workbench: 'cmos',
    mode: 'choice',
    badge: '2D Noise Margin',
    diagramType: 'cmos',
    diagramVariant: 'vtc_nm',
    question:
      'Look at the 2D Voltage Transfer Curve (VTC). Where should the steep switching cliff sit so a gate resists BOTH ground-bounce noise on 0s AND power-droop noise on 1s equally well?',
    options: [
      { id: 'a', text: 'Centered right near half-supply (0.90 V for a 1.8 V chip)' },
      { id: 'b', text: 'Pushed all the way left to 0.20 V' },
      { id: 'c', text: 'Pushed all the way right to 1.65 V' },
    ],
    correctId: 'a',
    hint: 'If the trip point hugs 0 V or 1.8 V, one side has almost zero noise cushion left!',
    explanation:
      'Correct! Centering the switching midpoint at Vdd/2 maximizes both Low and High noise margins (NM_L & NM_H) simultaneously.',
  },

  'd6-l2': {
    labId: 'd6-l2',
    workbench: 'cmos',
    mode: 'choice',
    badge: '2D Power Trade-Off',
    diagramType: 'cmos',
    diagramVariant: 'edp',
    question:
      'If making transistors infinitely wide makes a gate slightly faster, why did your mobile power team ask you to TRIM oversized switches back down?',
    options: [
      { id: 'a', text: 'Huge transistors add self-capacitance that burns extra dynamic energy (CV²) on every flip for tiny speed gains' },
      { id: 'b', text: 'Wider transistors stop conducting electricity altogether' },
      { id: 'c', text: 'Narrow transistors always have lower resistance' },
    ],
    correctId: 'a',
    hint: 'Look at the Energy vs Delay sweet spot curve — past a certain point, doubling width wastes lots of energy for almost no extra speed.',
    explanation:
      'Right on! Minimizing Energy-Delay Product (EDP) is how smartphone chips achieve snappy performance without overheating your pocket.',
  },

  /* ===================== MODULE 3: FAB & MASK LAYOUT ===================== */
  'd7-l1': {
    labId: 'd7-l1',
    workbench: 'fab',
    mode: 'choice',
    badge: '2D Process Check',
    diagramType: 'mask',
    diagramVariant: 'litho',
    question:
      'In modern semiconductor factories, how are billions of transistors formed onto a single silicon wafer simultaneously?',
    options: [
      { id: 'a', text: 'Deep-UV light shines through patterned quartz stencils (reticles) layer by layer onto light-sensitive resist' },
      { id: 'b', text: 'Robotic tweezers place each transistor one by one onto the wafer' },
      { id: 'c', text: 'An electron welder fuses separate packaged silicon dies together by hand' },
    ],
    correctId: 'a',
    hint: 'Think of photography in a darkroom — one flash of ultraviolet light projects an entire microscopic blueprint at once.',
    explanation:
      'Exactly! Photolithography lets factories print billions of identical nanometer features in parallel across each wafer.',
  },

  'd7-l2': {
    labId: 'd7-l2',
    workbench: 'fab',
    mode: 'hotspot',
    badge: '2D Spot the DRC Bug',
    diagramType: 'mask',
    diagramVariant: 'endcap_bug',
    question:
      'Foundry DRC flagged a `poly.8` overhang violation on this 2D layout! Click the spot where the vertical Gate stripe stops too early right at the silicon edge.',
    targetHotspot: 'poly_endcap',
    defaultHint: 'Look at the top/bottom tip of the vertical crimson Poly gate stripe where it meets the active silicon island.',
    wrongHints: {
      nwell: 'The N-Well tub is enclosing P+ safely — inspect the tip of the vertical Gate stripe!',
      ntap: 'The top Anchor Tap is placed cleanly — look at the vertical Gate stripe edge.',
      ptap: 'The bottom Anchor Tap is fine — check where the vertical Gate stripe ends.',
      pdiff: 'The P+ island is fine — click the clipped end of the vertical Gate stripe right on its edge.',
      ndiff: 'Look right at the clipped tip of the vertical Gate stripe crossing the active edge.',
      metal_short: 'There is no metal short here — inspect the clipped tip of the vertical Gate stripe.',
    },
    explanation:
      'Eagle eye! If a Poly gate stops right on the active edge, tiny lithography misalignment lets current leak straight around the tip. Extending Poly 1 square past the edge guarantees full shutoff.',
  },

  'd8-l1': {
    labId: 'd8-l1',
    workbench: 'fab',
    mode: 'hotspot',
    badge: '2D Reliability Audit',
    diagramType: 'mask',
    diagramVariant: 'latchup_bug',
    question:
      'This cell risks a chip-melting CMOS Latch-Up short circuit because its upper N-Well is floating with no Power anchor! Click the dashed missing Anchor Tap zone in the 2D layout.',
    targetHotspot: 'ntap',
    defaultHint: 'Look inside the top N-Well tub near the Power rail for the missing anchor tap slot.',
    wrongHints: {
      ptap: 'The bottom Substrate Tap is already anchored! Look inside the upper N-Well tub.',
      nwell: 'Close — click specifically on the dashed missing Anchor Tap box inside the top-left of the N-Well.',
      poly_endcap: 'The gate overhang is clean here — look for the missing Anchor Tap inside the N-Well.',
      pdiff: 'That is the active P+ transistor island — look beside it for the dashed missing Tap box.',
      ndiff: 'N+ active sits in the lower half — Latch-Up here is caused by the floating upper N-Well!',
      metal_short: 'No copper short here — look for the missing dashed Anchor Tap slot inside the N-Well.',
    },
    explanation:
      'Saved the chip! Anchoring the N-Well to VDD (N-Tap) and P-Substrate to GND (P-Tap) keeps parasitic silicon diodes safely reverse-biased so Latch-Up can never ignite.',
  },

  'd8-l2': {
    labId: 'd8-l2',
    workbench: 'fab',
    mode: 'choice',
    badge: '2D Compaction Check',
    diagramType: 'mask',
    diagramVariant: 'nand_shared',
    question:
      'Look at the 2D NAND2 layout with two vertical Poly gates crossing one continuous horizontal silicon island. Why is sharing diffusion so valuable?',
    options: [
      { id: 'a', text: 'It shrinks cell area AND cuts stray capacitance on the shared middle node nearly in half' },
      { id: 'b', text: 'It eliminates the need for Power and Ground rails' },
      { id: 'c', text: 'It turns the NAND2 into an analog amplifier' },
    ],
    correctId: 'a',
    hint: 'Compare the footprint and capacitance of two separated islands versus one seamless shared strip.',
    explanation:
      'Correct! Euler-path shared diffusion lets layout engineers pack millions of standard cells wall-to-wall with lower parasitic capacitance.',
  },

  'd9-l1': {
    labId: 'd9-l1',
    workbench: 'fab',
    mode: 'hotspot',
    badge: '2D Graph LVS Bug',
    diagramType: 'mask',
    diagramVariant: 'lvs_short',
    question:
      'Graph LVS just blocked tapeout with a critical `VDD–GND SHORT`! Click the stray copper bridge in the 2D mask that accidentally shorts Power straight to Ground.',
    targetHotspot: 'metal_short',
    defaultHint: 'Look for the glowing amber/red vertical copper bar connecting the top Power rail straight down to the bottom Ground rail.',
    wrongHints: {
      nwell: 'N-Well does not connect Metal 1 rails — spot the stray vertical copper bar on the right!',
      ntap: 'That Anchor Tap belongs on the Power rail. Find the stray vertical copper bridge linking top to bottom.',
      ptap: 'That Anchor Tap belongs on Ground. Spot the vertical copper short spanning from top rail to bottom rail.',
      poly_endcap: 'Poly is insulated from Metal 1 unless linked by contacts — look for the stray vertical copper bridge.',
      pdiff: 'Look at the bright vertical copper stripe directly shorting the top and bottom rails together.',
      ndiff: 'Look at the bright vertical copper stripe directly shorting the top and bottom rails together.',
    },
    explanation:
      'Caught it! Passing geometric DRC rules alone cannot catch wiring mistakes — topological Graph LVS traces every copper & contact net to prove your layout matches the schematic 100%.',
  },

  'd9-l2': {
    labId: 'd9-l2',
    workbench: 'fab',
    mode: 'choice',
    badge: '2D Handoff Check',
    diagramType: 'mask',
    diagramVariant: 'pex_rc',
    question:
      'Before shipping a custom layout to the foundry, why do engineers run Parasitic Extraction (PEX) to generate an extracted `.spice` netlist?',
    options: [
      { id: 'a', text: 'To include real copper wire resistance and tiny stray capacitances that slow down the fabricated silicon' },
      { id: 'b', text: 'To delete all transistors from the layout file' },
      { id: 'c', text: 'To remove all interconnect metal layers before timing simulation' },
    ],
    correctId: 'a',
    hint: 'An ideal schematic assumes wires are infinitely fast and zero-resistance — real microscopic copper tracks are not!',
    explanation:
      'Exactly right! Real physical wires add resistance and capacitance (RC delay), so post-layout PEX simulation is mandatory before tapeout.',
  },

  /* ===================== MODULE 4: VERILOG RTL & DV ===================== */
  'd10-l1': {
    labId: 'd10-l1',
    workbench: 'rtl',
    mode: 'choice',
    badge: '2D Synthesis Check',
    diagramType: 'rtl',
    diagramVariant: 'half_adder',
    question:
      'Look at the 2D Half Adder diagram synthesized from `assign sum = a ^ b; assign carry = a & b;`. When `a = 1` and `b = 1`, what do `sum` and `carry` output?',
    options: [
      { id: 'a', text: 'sum = 0, carry = 1  (binary 1 + 1 = 10)' },
      { id: 'b', text: 'sum = 1, carry = 1' },
      { id: 'c', text: 'sum = 1, carry = 0' },
    ],
    correctId: 'a',
    hint: 'In binary, 1 + 1 equals 2, which is written as "10" (carry = 1, sum = 0). XOR outputs 0 when inputs match!',
    explanation:
      'Spot on! Just two standard cells (`xor2` + `and2`) perform real binary addition — chaining them builds the arithmetic core inside every CPU.',
  },

  'd10-l2': {
    labId: 'd10-l2',
    workbench: 'rtl',
    mode: 'choice',
    badge: '2D Datapath Check',
    diagramType: 'rtl',
    diagramVariant: 'mux2',
    question:
      'In the 2D 2-to-1 Multiplexer (`assign y = sel ? b : a;`), if `a = 0`, `b = 1`, and `sel = 1`, which input gets steered out to `y`?',
    options: [
      { id: 'a', text: 'Input b (so y = 1)' },
      { id: 'b', text: 'Input a (so y = 0)' },
      { id: 'c', text: 'Neither — output stays frozen until a clock pulse' },
    ],
    correctId: 'a',
    hint: 'Read the Verilog ternary operator `sel ? b : a` as "if sel is 1, pick b; otherwise pick a."',
    explanation:
      'Correct! Multiplexers act like electronic railway switches, steering data buses across processors without waiting for a clock edge.',
  },

  'd11-l1': {
    labId: 'd11-l1',
    workbench: 'rtl',
    mode: 'hotspot',
    badge: '2D Waveform Trace',
    diagramType: 'rtl',
    diagramVariant: 'dff_clk',
    question:
      'A synchronous D-Flip-Flop (`always @(posedge clk)`) ignores input jitter and captures `D` ONLY on the rising edge of the clock! Click the rising clock capture edge in the 2D waveform.',
    targetHotspot: 'clk_edge',
    defaultHint: 'Look along the top `CLK` trace for the sharp upward vertical transition marked with the capture arrow.',
    wrongHints: {
      dff_q: 'That is the stored output Q after capture — click the upward rising edge on the `CLK` line that triggers it!',
      gate_xor: 'Look at the 2D waveform traces — find the rising upward edge on `CLK`.',
      gate_and: 'Look at the 2D waveform traces — find the rising upward edge on `CLK`.',
      bug_wave: 'Look at the top `CLK` signal for the rising upward transition.',
      deep_chain: 'Look at the top `CLK` waveform trace for the rising upward edge.',
    },
    explanation:
      'Nailed it! Synchronous flip-flops freeze clean snapshots strictly on rising clock edges, keeping millions of gates marching in lockstep.',
  },

  'd11-l2': {
    labId: 'd11-l2',
    workbench: 'rtl',
    mode: 'hotspot',
    badge: '2D DV Bug Hunt',
    diagramType: 'rtl',
    diagramVariant: 'tb_bug',
    question:
      'Your DV testbench just flagged a mismatch (`EXPECTED 1, GOT 0`) on one cycle of the 2D VCD waveform! Click the red mismatch cycle right on the waveform to triage the RTL bug.',
    targetHotspot: 'bug_wave',
    defaultHint: 'Scan the bottom `OUT vs EXP` waveform row for the highlighted amber/coral mismatch window.',
    wrongHints: {
      clk_edge: 'The clock is pulsing cleanly — scan the bottom `OUT` waveform row for the highlighted error marker!',
      dff_q: 'That cycle matches the golden reference — look further right on the bottom trace for the mismatch marker.',
      gate_xor: 'Look inside the 2D waveform panel for the red/amber mismatch block.',
      gate_and: 'Look inside the 2D waveform panel for the red/amber mismatch block.',
      deep_chain: 'Look inside the 2D waveform panel for the red/amber mismatch block.',
    },
    explanation:
      'Great DV triage! Exhaustive testbenches test every input combination automatically against a golden specification so silent logic bugs never reach the factory.',
  },

  'd12-l1': {
    labId: 'd12-l1',
    workbench: 'rtl',
    mode: 'choice',
    badge: '2D VCD Review',
    diagramType: 'rtl',
    diagramVariant: 'vcd_trace',
    question:
      'Why do Design Verification (DV) engineers inspect multi-cycle VCD waveforms (like GTKWave) instead of checking only a single final output number?',
    options: [
      { id: 'a', text: 'To see exact cycle-by-cycle internal state changes, clock alignment, and pinpoint the exact tick a bug starts' },
      { id: 'b', text: 'Because VCD files measure physical wafer temperature in Celsius' },
      { id: 'c', text: 'Because Verilog only runs when a waveform window is open' },
    ],
    correctId: 'a',
    hint: 'When a pipeline fails on cycle 4, knowing which signal went wrong on cycle 2 saves hours of blind guessing.',
    explanation:
      'Exactly right! Multi-cycle VCD waveforms are the X-ray vision of every DV engineer.',
  },

  'd12-l2': {
    labId: 'd12-l2',
    workbench: 'rtl',
    mode: 'hotspot',
    badge: '2D Depth Audit',
    diagramType: 'rtl',
    diagramVariant: 'depth_opt',
    question:
      'The top RTL path burns 4 sequential logic gates (`Depth 4`) to compute the same truth table as 1 sleek gate below. Click the slow 4-gate chain in the 2D diagram that limits maximum chip speed.',
    targetHotspot: 'deep_chain',
    defaultHint: 'Click the long horizontal row of 4 cascaded logic blocks in the upper half of the 2D schematic.',
    wrongHints: {
      gate_xor: 'That bottom optimized block is already sleek (Depth 1)! Click the bloated 4-gate chain above it.',
      gate_and: 'That bottom optimized block is already sleek (Depth 1)! Click the bloated 4-gate chain above it.',
      clk_edge: 'Click the long 4-stage logic cascade spanning the upper section of the 2D diagram.',
      dff_q: 'Click the 4-gate chain in the upper half that creates unnecessary signal delay.',
      bug_wave: 'Click the 4-gate chain in the upper half of the diagram.',
    },
    explanation:
      'Spot on! Boolean refactoring slashes logic depth from 4 stages to 1 while formal equivalence proves the truth table stays 100% identical — faster AND smaller!',
  },

  /* ===================== MODULE 5: STATIC TIMING (OpenSTA) ===================== */
  'd13-l1': {
    labId: 'd13-l1',
    workbench: 'timing',
    mode: 'choice',
    badge: '2D Setup Analysis',
    diagramType: 'timing',
    diagramVariant: 'setup_fail',
    question:
      'Look at the 2D timing race above: the cyan data wave crosses the finish line AFTER the gold capture clock deadline (`Setup Slack = −120 ps`). How do you fix a Setup violation without slowing down the chip clock?',
    options: [
      { id: 'a', text: 'Upgrade bottleneck logic gates (×1 → ×2 or ×4) so the data wave travels faster' },
      { id: 'b', text: 'Insert extra delay pads into the data path to slow it down further' },
      { id: 'c', text: 'Heat the silicon even hotter than 100°C' },
    ],
    correctId: 'a',
    hint: 'Data is arriving LATE — you need to shave picoseconds off the data path delay!',
    explanation:
      'Correct! Swapping weak ×1 cells for higher-drive ×2 or ×4 cells speeds up the critical path so data beats the capture clock edge.',
  },

  'd13-l2': {
    labId: 'd13-l2',
    workbench: 'timing',
    mode: 'choice',
    badge: '2D ECO Sizing',
    diagramType: 'timing',
    diagramVariant: 'eco_size',
    question:
      'During late-stage Physical Design ECOs, why don’t engineers simply upgrade EVERY gate on the chip to maximum ×4 drive strength?',
    options: [
      { id: 'a', text: '×4 cells bloat silicon area, burn extra power, and can even slow down the gate driving them' },
      { id: 'b', text: '×4 cells always invert the logic polarity' },
      { id: 'c', text: 'OpenSTA forbids using more than one ×4 gate per chip' },
    ],
    correctId: 'a',
    hint: 'Remember: a bigger gate takes more floorplan space AND presents a heavier input load to the previous stage!',
    explanation:
      'Exactly! Surgical ECO sizing upgrades only the slowest bottleneck stages to ×2 so timing closes cleanly inside tight area and power budgets.',
  },

  'd14-l1': {
    labId: 'd14-l1',
    workbench: 'timing',
    mode: 'hotspot',
    badge: '2D Hold Fix',
    diagramType: 'timing',
    diagramVariant: 'hold_fail',
    question:
      'In freezing −40°C silicon, fast data races straight through and corrupts the capture flip-flop TOO EARLY (`Hold Violation`). Click the protective Delay Pad slot in the 2D timing path where you insert a Hold Buffer.',
    targetHotspot: 'hold_pad',
    defaultHint: 'Look right before the right-hand Capture Flip-Flop (`FF_capture`) for the amber dashed Delay Pad slot.',
    wrongHints: {
      ff_launch: 'That is the Launch flip-flop on the left — look near the Capture flip-flop on the right for the Delay Pad slot.',
      ff_capture: 'Very close! Click the dashed Delay Pad box sitting just to the left of `FF_capture`.',
      logic_chain: 'The shortcut is already too fast — click the dedicated Delay Pad slot right before `FF_capture`.',
      skew_coil: 'Delaying the capture clock actually makes Hold WORSE! Click the Delay Pad slot on the data wire instead.',
      jitter_zone: 'Click the dashed Delay Pad slot sitting right in front of `FF_capture`.',
    },
    explanation:
      'Spot on! Unlike Setup violations, slowing down the clock NEVER fixes a Hold violation — you must physically pad the too-fast data path with a delay buffer.',
  },

  'd14-l2': {
    labId: 'd14-l2',
    workbench: 'timing',
    mode: 'hotspot',
    badge: '2D Useful Skew',
    diagramType: 'timing',
    diagramVariant: 'useful_skew',
    question:
      'Click the serpentine copper Detour Coil on the 2D clock network that politely delays the Capture clock chime so a tight data path borrows extra Setup time.',
    targetHotspot: 'skew_coil',
    defaultHint: 'Look along the top gold clock wire feeding `FF_capture` for the serpentine detour coil.',
    wrongHints: {
      logic_chain: 'Those are the data logic gates below — look up on the gold clock path for the serpentine detour coil!',
      hold_pad: 'A data delay pad slows down data (hurting Setup!). Click the serpentine coil on the top gold clock branch.',
      ff_launch: 'Look along the upper gold clock wire leading toward the right-hand capture flip-flop.',
      ff_capture: 'Look right above `FF_capture` along the gold clock branch for the serpentine coil.',
      jitter_zone: 'Look along the upper gold clock wire for the serpentine copper coil.',
    },
    explanation:
      'Nice! Positive Useful Clock Skew delays the capture clock edge just enough to close a stubborn Setup path — while carefully keeping Cold Hold safe.',
  },

  'd15-l1': {
    labId: 'd15-l1',
    workbench: 'timing',
    mode: 'choice',
    badge: '2D Jitter Check',
    diagramType: 'timing',
    diagramVariant: 'jitter',
    question:
      'Look at the shaded `±90 ps` Clock Jitter band on the 2D waveform. How does clock wobble affect your Setup deadline?',
    options: [
      { id: 'a', text: 'It shrinks the available time window because the capture edge might arrive 90 ps early' },
      { id: 'b', text: 'It gives data 90 ps of extra free bonus time' },
      { id: 'c', text: 'It cancels out gate delay completely' },
    ],
    correctId: 'a',
    hint: 'Timing sign-off always plans for the worst-case shortest cycle when the capture clock ticks slightly early!',
    explanation:
      'Correct! `set_clock_uncertainty` reserves a real-world jitter safety cushion so power ripples never trigger surprise crashes.',
  },

  'd15-l2': {
    labId: 'd15-l2',
    workbench: 'timing',
    mode: 'choice',
    badge: '2D Multi-Corner STA',
    diagramType: 'timing',
    diagramVariant: 'multicorner',
    question:
      'Why must every production chip pass BOTH the Hot/Slow (`SS 100°C`) corner AND the Cold/Fast (`FF −40°C`) corner simultaneously?',
    options: [
      { id: 'a', text: 'Hot slow silicon stresses Setup (late arrival), while cold fast silicon stresses Hold (too-early crash)' },
      { id: 'b', text: 'Because Setup only happens at night and Hold only happens in summer' },
      { id: 'c', text: 'Because transistors change from NMOS to copper below 0°C' },
    ],
    correctId: 'a',
    hint: 'Slow signals risk missing the deadline (Setup); hyper-fast signals risk crashing early (Hold)!',
    explanation:
      'Exactly right! Multi-Corner Multi-Mode (MCMM) sign-off guarantees your chip survives both Arctic winters and sun-baked dashboards.',
  },

  /* ===================== MODULE 6: 6T SRAM BITCELL ===================== */
  'd16-l1': {
    labId: 'd16-l1',
    workbench: 'sram',
    mode: 'choice',
    badge: '2D Memory Latch',
    diagramType: 'sram',
    diagramVariant: 'hold_eye',
    question:
      'Look at the 2D 6T SRAM bitcell in HOLD mode (`WL = 0 V`). What keeps `Q = 1` and `Q̄ = 0` locked firmly in place with zero refresh pulses?',
    options: [
      { id: 'a', text: 'Two cross-coupled inverters reinforce each other in a positive feedback loop behind closed access doors' },
      { id: 'b', text: 'A single storage capacitor holds charge until periodic DRAM refresh cycles recharge it' },
      { id: 'c', text: 'Both bitlines stay permanently shorted to the storage nodes at 1.8 V' },
    ],
    correctId: 'a',
    hint: 'Notice how the output of the left inverter feeds the gate of the right inverter, and vice versa!',
    explanation:
      'Spot on! As long as power stays on, cross-coupled feedback holds the bit indefinitely — making 6T SRAM ultra-fast for CPU L1/L2 caches.',
  },

  'd16-l2': {
    labId: 'd16-l2',
    workbench: 'sram',
    mode: 'hotspot',
    badge: '2D Read Disturb Fix',
    diagramType: 'sram',
    diagramVariant: 'read_upset',
    question:
      'Opening the Wordline doors during READ caused charge from the Bitline to pull stored `0` upward and flip the cell (Read Upset)! Click the bottom Pull-Down anchor transistor (`M1`) you must widen (higher Read Guard / CR) to hold `0` rock-solid.',
    targetHotspot: 'pulldown_m1',
    defaultHint: 'Look at the lower-left NMOS pull-down switch (`M1`) anchoring storage node `Q` straight down to Ground.',
    wrongHints: {
      pullup_m2: 'That top PMOS (`M2`) pulls up to Power — to hold a stored `0` firmly at Ground, widen the bottom NMOS anchor!',
      access_m5: 'Widening the front access door (`M5`) lets EVEN MORE disturbing charge rush in! Widen the bottom anchor (`M1`) below it.',
      wordline: 'The Wordline opens the doors — click the lower-left Pull-Down anchor transistor (`M1`) inside the cell.',
      bitlines: 'Bitlines carry precharged voltage outside the cell — click the lower-left anchor switch (`M1`) inside.',
      node_q: 'That is the storage node `Q` getting bumped — click the lower-left transistor (`M1`) holding it down to Ground.',
    },
    explanation:
      'Nailed it! Making the pull-down anchor `M1` stronger than access door `M5` (Cell Ratio `CR = W_pd / W_ax`) keeps the stored `0` safely below the trip point during Reads.',
  },

  'd17-l1': {
    labId: 'd17-l1',
    workbench: 'sram',
    mode: 'hotspot',
    badge: '2D Write Margin Fix',
    diagramType: 'sram',
    diagramVariant: 'write_fail',
    question:
      'During WRITE, the bitline tries to pull a stored `1` down to `0` through the access door — but the cell refuses to flip! Click the overly strong top Pull-Up switch (`M2`) you must slim down (lower Write Ease / PR) so Writes succeed.',
    targetHotspot: 'pullup_m2',
    defaultHint: 'Look at the upper-left PMOS pull-up transistor (`M2`) stubbornly holding node `Q` up at Power (VDD).',
    wrongHints: {
      pulldown_m1: 'The bottom NMOS anchor (`M1`) is OFF when `Q = 1`! Look at the upper-left PMOS (`M2`) fighting the write.',
      access_m5: 'The access door (`M5`) is trying to help pull `Q` down — click the stubborn top PMOS (`M2`) fighting against it!',
      wordline: 'Wordline is already open — click the upper-left PMOS (`M2`) holding node `Q` stuck at 1.',
      bitlines: 'The bitline is already driving 0 V — click the upper-left PMOS (`M2`) resisting the overwrite.',
      node_q: 'Click the upper-left PMOS switch (`M2`) right above node `Q` that refuses to let go.',
    },
    explanation:
      'Exact diagnosis! Slimming the top pull-up PMOS (`Pull-Up Ratio PR = W_pu / W_ax`) lets the bitline cleanly overpower the old `1` and snap new data inside.',
  },

  'd17-l2': {
    labId: 'd17-l2',
    workbench: 'sram',
    mode: 'choice',
    badge: '2D Design Tug-of-War',
    diagramType: 'sram',
    diagramVariant: 'sweet_spot',
    question:
      'Why is sizing a 6T SRAM cell famous across the entire semiconductor industry as a three-way tug-of-war?',
    options: [
      { id: 'a', text: 'Safe Reads want stout anchors (high CR), easy Writes want slim pull-ups (low PR), and dense caches demand minimal area' },
      { id: 'b', text: 'Because SRAM cells require 6 separate supply voltage rails inside every row' },
      { id: 'c', text: 'Because widening any transistor inside SRAM always improves both Read and Write margins simultaneously' },
    ],
    correctId: 'a',
    hint: 'Think of the three competing goals: Read stability, Write-ability, and squeezing millions of cells into a tiny area.',
    explanation:
      'Exactly right! Every tiny fraction of a square micrometer saved per SRAM bitcell multiplies by tens of millions inside a modern CPU cache.',
  },

  'd18-l1': {
    labId: 'd18-l1',
    workbench: 'sram',
    mode: 'choice',
    badge: '2D Vmin Corner',
    diagramType: 'sram',
    diagramVariant: 'ss_corner',
    question:
      'Look at the shrunken 2D Butterfly stability eye under hot 100°C, low-voltage (`1.60 V`) silicon. Why do SRAM arrays usually limit how low a laptop CPU can throttle its voltage (`V_min`)?',
    options: [
      { id: 'a', text: 'Lowering supply voltage shrinks the Butterfly eye — if even 1 cell out of millions upsets, cache data corrupts' },
      { id: 'b', text: 'Because lowering supply voltage increases subthreshold leakage exponentially' },
      { id: 'c', text: 'Because bitlines cannot precharge below 1.80 V' },
    ],
    correctId: 'a',
    hint: 'Look at the inscribed square inside the 2D Butterfly eye — notice how much smaller it gets as supply voltage drops!',
    explanation:
      'Spot on! Guaranteeing wide Read & Write margins at worst-case `V_min` is what lets modern processors sip low power without crashing.',
  },

  'd18-l2': {
    labId: 'd18-l2',
    workbench: 'sram',
    mode: 'choice',
    badge: '2D SPICE Verification',
    diagramType: 'sram',
    diagramVariant: 'spice_net',
    question:
      'In the exported `sky130` 6T SRAM `.spice` subcircuit (`.subckt sram_6t_cell WL BL BLB VDD VSS`), how many transistors form one single bit of cache memory?',
    options: [
      { id: 'a', text: '6 transistors: 2 Pull-Down NMOS, 2 Pull-Up PMOS, and 2 Access Door NMOS' },
      { id: 'b', text: '4 transistors plus 2 trench capacitors' },
      { id: 'c', text: '12 transistors (two full D-Flip-Flops per bit)' },
    ],
    correctId: 'a',
    hint: 'Count the devices in the 2D schematic: left inverter (2) + right inverter (2) + two front access doors (2).',
    explanation:
      'Correct! That iconic 6-transistor symmetry (`M1–M6`) has powered high-speed processor caches for decades.',
  },

  /* ===================== MODULE 7: FULL DIE & TAPEOUT ===================== */
  'd19-l1': {
    labId: 'd19-l1',
    workbench: 'die',
    mode: 'hotspot',
    badge: '2D Stack Architecture',
    diagramType: 'die',
    diagramVariant: 'stack_htree',
    question:
      'Look at the 2D 5-layer copper interconnect stack above the silicon cores. Click the thick top-level metal layer (`M5`) built like a superhighway to carry heavy chip-wide Power & Clock signals with minimal resistance.',
    targetHotspot: 'm5_pdn',
    defaultHint: 'Look near the top of the 2D metal skyscraper for the widest, thickest copper highway layer (`M5`).',
    wrongHints: {
      m1_local: 'Metal 1 down near the silicon is super skinny for tight local wiring — look at the top floor for the thick power superhighway!',
      silicon_cores: 'Those are the active transistors on the ground floor — look at the thickest copper floor near the top.',
      htree_clk: 'Close! Click the thick top-floor `M5` Power Grid stripe spanning across the upper level.',
      bond_wire: 'Those gold wires connect the die edge out to the package — look at the top `M5` copper metal layer inside the die.',
      hotspot_thermal: 'Look at the thickest top copper floor (`M5`) carrying global power across the die.',
    },
    explanation:
      'Spot on! Modern chips use thin local copper (`M1–M2`) down low for dense logic and ultra-thick upper copper (`M4–M5`) up top for low-resistance Power Grids.',
  },

  'd19-l2': {
    labId: 'd19-l2',
    workbench: 'die',
    mode: 'choice',
    badge: '2D PDN IR Drop',
    diagramType: 'die',
    diagramVariant: 'ir_drop',
    question:
      'When millions of gates switch simultaneously, current rushing through resistive power wires causes supply voltage at the center of the chip to sag (`V_drop = I × R`). What happens if IR Drop exceeds the 60 mV budget?',
    options: [
      { id: 'a', text: 'Starved transistors slow down and miss timing deadlines — or lose SRAM memory margins' },
      { id: 'b', text: 'Local supply voltage rises above 1.8 V and triggers fast-path speedups' },
      { id: 'c', text: 'Switching delay stays unchanged because clock speed is fixed by the PLL' },
    ],
    correctId: 'a',
    hint: 'Remember earlier chapters: lower supply voltage makes every switch slower and shrinks SRAM stability eyes!',
    explanation:
      'Correct! Reinforcing the upper copper Power Delivery Network (PDN 2×) cuts resistance `R` in half so every core receives crisp, steady voltage.',
  },

  'd20-l1': {
    labId: 'd20-l1',
    workbench: 'die',
    mode: 'choice',
    badge: '2D Reliability Check',
    diagramType: 'die',
    diagramVariant: 'em_wear',
    question:
      'What is Electromigration (EM), and why do reliability engineers enforce strict current-density limits (`≤ 1.80 mA/µm`) on copper stripes?',
    options: [
      { id: 'a', text: 'Relentless electron wind slowly pushes metal atoms out of place over years, forming voids that snap wires open' },
      { id: 'b', text: 'High-frequency clock edges radiate out of the package and erase SRAM immediately' },
      { id: 'c', text: 'Thin copper traces lose inductance when chip clock frequency drops' },
    ],
    correctId: 'a',
    hint: 'Imagine a raging river slowly eroding pebbles from a streambed until the bank collapses.',
    explanation:
      'Exactly right! Widening power trunks and adding redundant vias spreads current density out so chips stay reliable for 10+ years of continuous operation.',
  },

  'd20-l2': {
    labId: 'd20-l2',
    workbench: 'die',
    mode: 'choice',
    badge: '2D Thermal Budget',
    diagramType: 'die',
    diagramVariant: 'thermal',
    question:
      'Look at the dynamic power equation `P = α · C · V² · f` on the 2D thermal cross-section. Why does trimming voltage (`V`) or clock speed (`f`) cool down a hot die so effectively?',
    options: [
      { id: 'a', text: 'Power rises linearly with frequency (f) and with the SQUARE of voltage (V²), directly driving die heat' },
      { id: 'b', text: 'Dynamic power depends only on chip area and ignores voltage scaling' },
      { id: 'c', text: 'Frequency has a quadratic (f²) effect while supply voltage cancels out' },
    ],
    correctId: 'a',
    hint: 'Check the exponent on V in `P = α C V² f` and the linear factor `f`!',
    explanation:
      'Spot on! Dynamic Voltage & Frequency Scaling (DVFS) is how every laptop and phone balances peak bursts against safe package temperatures.',
  },

  'd21-l1': {
    labId: 'd21-l1',
    workbench: 'die',
    mode: 'choice',
    badge: '2D Tapeout War Room',
    diagramType: 'die',
    diagramVariant: 'audit',
    question:
      'Why does a real semiconductor tapeout require a Multi-Discipline Sign-Off Audit across DRC, LVS, RTL, OpenSTA, SRAM, IR Drop, and Thermal BEFORE sending masks to the foundry?',
    options: [
      { id: 'a', text: 'Photomask sets cost hundreds of thousands to millions of dollars — one missed sign-off gate can ruin an entire wafer run' },
      { id: 'b', text: 'Because EDA tools only run DRC after silicon wafers return from the foundry' },
      { id: 'c', text: 'Because physical short circuits and hold violations can be patched later via a firmware update' },
    ],
    correctId: 'a',
    hint: 'Unlike web apps, once ultraviolet light prints your chip into solid silicon, physical wires cannot be hot-fixed!',
    explanation:
      'Truth of silicon engineering! Every discipline signs off its gate before the final "tapeout" button is pressed.',
  },

  'd21-l2': {
    labId: 'd21-l2',
    workbench: 'die',
    mode: 'choice',
    badge: '2D Final Tapeout',
    diagramType: 'die',
    diagramVariant: 'tapeout',
    question:
      'What file format represents the final 2D/3D geometric polygons sent to a real foundry (like SkyWater 130nm via OpenLane 2) to manufacture your microchip masks?',
    options: [
      { id: 'a', text: 'GDSII (`.gds`) — generated from your verified RTL, standard cells, timing constraints, and power grid' },
      { id: 'b', text: 'Raw behavioral Verilog (`.v`) sent straight into the UV lithography scanner' },
      { id: 'c', text: 'OpenSTA timing constraints (`.sdc`) alone without physical layout geometry' },
    ],
    correctId: 'a',
    hint: 'Think of the industry-standard foundry geometry file format generated at the very end of OpenLane!',
    explanation:
      'Congratulations, Silicon Engineer! From raw silicon physics all the way to OpenLane 2 & GDSII tapeout, you now understand the real workflow behind every microchip on Earth.',
  },
};

export function getQuizForLab(labId) {
  return LAB_QUIZZES[labId] || LAB_QUIZZES['d1-l1'];
}

/**
 * Deterministically permutes multiple-choice options per labId so the correct
 * answer is distributed evenly across slots 1, 2, and 3 (never always slot 1!).
 */
export function getOrderedOptions(quiz) {
  if (!quiz?.options?.length) return [];
  const opts = [...quiz.options];
  const key = String(quiz.labId || '');
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  const shift = hash % opts.length;
  return [...opts.slice(shift), ...opts.slice(0, shift)];
}

export function buildQuizDrill(labIds, passedQuizIds = new Set(), count = 3) {
  const unique = Array.from(new Set(labIds)).filter((id) => Boolean(LAB_QUIZZES[id]));
  const unpassed = unique.filter((id) => !passedQuizIds.has(id));
  const pool = unpassed.length >= count ? unpassed : [...unpassed, ...unique.filter((id) => passedQuizIds.has(id))];
  return pool.slice(0, count).map((id) => LAB_QUIZZES[id]);
}
