/**
 * Concise, illuminating 3D spatial inspector entries.
 * Clicking any tagged 3D mesh surfaces a quiet popover (max ~35 words).
 */

export const INSPECTOR_CATALOG = {
  wafer: {
    name: 'Monocrystalline Silicon Wafer',
    tag: 'Si ⟨100⟩ Substrate',
    body: 'A 99.9999999% pure crystal lattice sliced into a mirror disc. Light diffracts off microscopic etched dies, giving real cleanroom wafers their signature iridescence.',
  },
  substrate: {
    name: 'P-Type Silicon Body',
    tag: 'Boron-Doped',
    body: 'Silicon lightly doped with boron atoms, leaving mobile positive "holes." Normally it insulates Source from Drain until the Gate electric field inverts its surface.',
  },
  nwell: {
    name: 'N-Well Tub',
    tag: 'Phosphorus-Doped',
    body: 'An electrically isolated island of N-type silicon inside the P-substrate so PMOS transistors can live side-by-side with NMOS transistors on the same chip.',
  },
  source: {
    name: 'Source Diffusion & Contact',
    tag: 'Heavily Doped N+ / P+',
    body: 'The reservoir supplying charge carriers into the transistor channel. Heavily doped silicon ensures low-resistance entry into the copper contact pillar.',
  },
  drain: {
    name: 'Drain Diffusion & Contact',
    tag: 'Heavily Doped N+ / P+',
    body: 'The collection terminal pulling carriers across the channel whenever drain bias creates a horizontal electric field.',
  },
  oxide: {
    name: 'Gate Oxide (SiO₂)',
    tag: 'Insulating Glass · ~2 nm',
    body: 'An atomic-thin sheet of silicon dioxide glass. It completely blocks DC gate current while letting the gate electric field reach straight into the silicon below.',
  },
  gate: {
    name: 'Polysilicon Gate Electrode',
    tag: 'Control Terminal',
    body: 'Conductive polycrystalline silicon acting as the microscopic valve lever. Raising or lowering its voltage creates or erases the conductive channel beneath it.',
  },
  channel: {
    name: 'Inversion Channel',
    tag: 'Induced Carrier Bridge',
    body: 'A razor-thin ribbon of attracted electrons (or holes) right under the oxide. In Saturation, this ribbon pinches down near the Drain while current stays steady.',
  },
  vddRail: {
    name: 'VDD Power Rail (1.8 V)',
    tag: 'Copper Metal 1',
    body: 'The upper supply highway feeding every PMOS pull-up transistor so logic outputs can charge cleanly all the way to Logic 1.',
  },
  gndRail: {
    name: 'GND Ground Rail (0 V)',
    tag: 'Copper Metal 1',
    body: 'The return reference rail feeding NMOS pull-down transistors, snapping logic outputs crisply down to Logic 0.',
  },
  outputNode: {
    name: 'CMOS Output Bridge',
    tag: 'Shared Metal 1 Node',
    body: 'Connects the PMOS pull-up network and NMOS pull-down network. Only one network conducts at steady state, eliminating static power waste.',
  },
  reticle: {
    name: 'Quartz Photomask Reticle',
    tag: '193 nm / EUV Optics',
    body: 'A precision chrome-on-quartz stencil holding your exact layout geometry. Deep-UV light passes through its openings to expose patterns onto photoresist.',
  },
  via: {
    name: 'Tungsten Contact Via',
    tag: 'Vertical Interconnect',
    body: 'Microscopic vertical metal plugs etched through insulating oxide to electrically stitch upper copper wiring down to silicon diffusions and poly gates.',
  },
  metal1: {
    name: 'Copper Metal 1 Track',
    tag: 'Damascene Interconnect',
    body: 'The lowest local copper highway connecting neighboring transistors into logic cells, inlaid into trenches and polished flat.',
  },
  ihs: {
    name: 'Integrated Heat Spreader',
    tag: 'Nickel-Plated Copper',
    body: 'Pulls concentrated thermal flux away from millimeter-sized processor cores and spreads it evenly toward the external cooler.',
  },
  metalStack: {
    name: 'Multi-Layer Copper Stack (M2–M5)',
    tag: 'Global Routing Skyscraper',
    body: 'Orthogonal layers of progressively thicker copper highways carry power, clock distribution, and high-speed data across the entire die.',
  },
  alu: {
    name: 'Execution ALU Core',
    tag: 'High Activity Factor',
    body: 'Dense clusters of adders and shifters switching every clock cycle. High switching density makes ALUs the hottest regions on any silicon die.',
  },
  sram: {
    name: 'On-Die SRAM Cache',
    tag: '6-Transistor Bitcells',
    body: 'Ultra-fast static memory arrays sitting right beside execution cores. Most cells remain quiet each cycle, keeping SRAM dramatically cooler than ALUs.',
  },
  pll: {
    name: 'Clock PLL & H-Tree',
    tag: 'Global Heartbeat',
    body: 'Generates the gigahertz clock pulse and distributes it through symmetric H-shaped copper branches so signals reach every flip-flop in lockstep.',
  },
  bondWire: {
    name: 'Gold Bond Wires & BGA Substrate',
    tag: 'Chip-to-World Bridge',
    body: 'Microscopic gold threads bridge millimeter-scale silicon I/O pads out to the fiberglass package and your motherboard.',
  },
  wellTap: {
    name: 'Sky130 Latch-Up Well Tap (ntap / ptap)',
    tag: 'Reliability Rule · tap.latchup',
    body: 'Heavily doped ties anchoring the N-Well to VDD and P-Substrate to GND. Without periodic well taps, parasitic bipolar junctions can trigger destructive CMOS latch-up.',
  },
  rtlRow: {
    name: 'sky130_fd_sc_hd Standard-Cell Row',
    tag: '2.72 µm Track Height',
    body: 'All synthesized logic cells share uniform height and aligned VDD/GND copper rails so automated placers (OpenROAD) can pack millions of gates seamlessly.',
  },
  rtlCell: {
    name: 'Synthesized Standard Cell',
    tag: 'Yosys → sky130_fd_sc_hd',
    body: 'Your Verilog expression was mapped into pre-characterized physical silicon gates. Fewer logic stages in series mean faster clock frequencies and lower area.',
  },
  dffCell: {
    name: 'Edge-Triggered D Flip-Flop',
    tag: 'sky130_fd_sc_hd__dfxtp_1',
    body: 'Samples input D strictly on the rising clock edge (posedge clk), creating a synchronous timing boundary that stops combinational glitches from rippling onward.',
  },
  staPath: {
    name: 'Critical Combinational Datapath',
    tag: 'OpenSTA Launch → Capture',
    body: 'Each logic gate adds propagation delay. Upsizing drive strength (x1 → x2 → x4) widens the transistors to pull capacitance faster, closing negative Setup slack.',
  },
  holdBuffer: {
    name: 'Hold-Fix Delay Cell',
    tag: 'sky130_fd_sc_hd__dlygate4sd3_1',
    body: 'Inserted purposefully on fast paths to slow down early data under fast/cold FF corners, protecting the capture flip-flop from destructive Hold violations.',
  },
};
