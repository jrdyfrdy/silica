/**
 * SILICA v5 — Semiconductor Career Tracks, Simulated Workplace Tickets & Calm Gamification.
 *
 * Pure ESM module (zero React/DOM dependencies, 100% Node-testable).
 * Powers 4 authentic silicon engineering career tracks working on Project AURORA-130
 * (a SkyWater 130nm RISC-V SoC tapeout), realistic ticket numbers, mentor briefs,
 * XP/Rank progression, and 8 cleanroom Foundry Sign-Off Stamps.
 */

import { LABS } from './curriculum.js';

const ALL_LAB_IDS = LABS.map((l) => l.id);

/* ============================================================================
 * 1. Four Authentic Semiconductor Career Tracks (Project AURORA-130 Tapeout)
 * ============================================================================ */

export const CAREER_TRACKS = [
  {
    id: 'full-stack',
    shortTitle: 'Full-Stack Silicon',
    title: 'Full-Stack Silicon Architect',
    department: 'SoC Architecture · Project AURORA-130',
    ticketPrefix: 'ARCH',
    accent: 'cyan',
    mentor: {
      name: 'Kenji Sato',
      role: 'VP of Silicon Engineering',
      initials: 'KS',
    },
    tagline: 'Master all 7 cleanroom workbenches end-to-end — from beach sand to GDSII tapeout.',
    dayToDay: 'Own every sign-off gate across transistors, CMOS logic, mask layout, Verilog RTL, timing, SRAM cache, and full-die power.',
    certificationTitle: 'AURORA-130 Full-Stack Silicon Architect',
    labIds: ALL_LAB_IDS,
  },
  {
    id: 'ic-design',
    shortTitle: 'Analog & IC Design',
    title: 'Analog & Custom IC Design Engineer',
    department: 'Custom Circuit & Memory Team',
    ticketPrefix: 'IC',
    accent: 'copper',
    mentor: {
      name: 'Dr. Elena Vance',
      role: 'Principal Analog Architect',
      initials: 'EV',
    },
    tagline: 'Sculpt transistors, balanced CMOS logic switches, custom masks, and fast 6T SRAM cache memory.',
    dayToDay: 'Characterize sky130 FETs across heat/voltage corners, tune W/L & noise margins, clear latch-up, and balance SRAM stability.',
    certificationTitle: 'AURORA-130 Custom IC & SRAM Designer',
    labIds: [
      'd1-l1', 'd1-l2', 'd2-l1', 'd2-l2', 'd3-l1', 'd3-l2',
      'd4-l1', 'd4-l2', 'd5-l1', 'd5-l2', 'd6-l1', 'd6-l2',
      'd7-l2', 'd8-l1', 'd8-l2', 'd9-l1',
      'd16-l1', 'd16-l2', 'd17-l1', 'd17-l2', 'd18-l1', 'd18-l2',
    ],
  },
  {
    id: 'dv-engineer',
    shortTitle: 'Design Verification',
    title: 'RTL & Design Verification (DV) Engineer',
    department: 'Digital Silicon & Verification Team',
    ticketPrefix: 'DV',
    accent: 'jade',
    mentor: {
      name: 'Devon Park',
      role: 'Staff Verification Lead',
      initials: 'DP',
    },
    tagline: 'Write hardware code (Verilog), hunt circuit bugs with automated tests, and inspect live signal waveforms.',
    dayToDay: 'Verify combinational & clocked hardware code, debug waveform traces, optimize logic depth, and sign off timing & memory checks.',
    certificationTitle: 'AURORA-130 RTL & Verification Specialist',
    labIds: [
      'd1-l1', 'd4-l1', 'd4-l2', 'd5-l1',
      'd10-l1', 'd10-l2', 'd11-l1', 'd11-l2', 'd12-l1', 'd12-l2',
      'd13-l1', 'd14-l1', 'd15-l1', 'd15-l2',
      'd16-l1', 'd16-l2', 'd17-l1', 'd21-l2',
    ],
  },
  {
    id: 'pd-sta',
    shortTitle: 'Physical Design & STA',
    title: 'Physical Design & Timing Closure Engineer',
    department: 'Place, Route & Tapeout Sign-Off',
    ticketPrefix: 'PD',
    accent: 'amber',
    mentor: {
      name: 'Maya Chen',
      role: 'Principal Physical Design Lead',
      initials: 'MC',
    },
    tagline: 'Print microscopic masks, win nanosecond speed races (timing), harden power grids, and ship the final chip.',
    dayToDay: 'Fix layout rules & LVS, run ECO gate sizing, tune clock detours & delay pads, resolve voltage sag, and freeze the final die.',
    certificationTitle: 'AURORA-130 Physical Sign-Off Lead',
    labIds: [
      'd1-l1', 'd4-l1', 'd5-l2', 'd6-l2',
      'd7-l1', 'd7-l2', 'd8-l1', 'd8-l2', 'd9-l1', 'd9-l2',
      'd13-l1', 'd13-l2', 'd14-l1', 'd14-l2', 'd15-l1', 'd15-l2',
      'd19-l1', 'd19-l2', 'd20-l1', 'd20-l2', 'd21-l1', 'd21-l2',
    ],
  },
];

/* ============================================================================
 * 2. Workplace Ticket Briefs for All 42 Labs (Project AURORA-130 Context)
 * ============================================================================ */

export const WORKPLACE_BRIEFS = {
  'd1-l1': {
    team: 'Device Characterization',
    brief: 'Bring up our baseline sky130 NMOS switch on the test bench and verify its turn-on threshold.',
    deliverable: 'Threshold activation check',
  },
  'd1-l2': {
    team: 'Analog Biasing',
    brief: 'Confirm the input transistor enters rock-steady Saturation so our amplifier current stays flat.',
    deliverable: 'Saturation bias curve',
  },
  'd2-l1': {
    team: 'Standard Cell Library',
    brief: 'Our clock buffer needs more drive current — widen the transistor channel without stretching length.',
    deliverable: 'High-drive FET sizing',
  },
  'd2-l2': {
    team: 'Automotive Qualification',
    brief: 'Hot 100°C silicon slowed our PMOS pull-up below spec. Re-size it to pass worst-case heat.',
    deliverable: '100°C SS corner sign-off',
  },
  'd3-l1': {
    team: 'Precision Analog',
    brief: 'Drain voltage is tugging the gate threshold (DIBL) on our sensor FET — lengthen the channel to stabilize it.',
    deliverable: 'Low-DIBL analog device',
  },
  'd3-l2': {
    team: 'Low-Power Architecture',
    brief: 'Measure standby subthreshold leakage on our always-on domain to protect smartphone battery life.',
    deliverable: 'Off-state leakage audit',
  },
  'd4-l1': {
    team: 'Digital Core',
    brief: 'Verify our first CMOS inverter flips cleanly from 1 to 0 with virtually zero resting power draw.',
    deliverable: 'Static power verification',
  },
  'd4-l2': {
    team: 'Clock Tree Library',
    brief: 'Rising edges lag behind falling edges on our clock inverter — widen the PMOS to make transitions symmetric.',
    deliverable: 'Balanced sky130 inverter',
  },
  'd5-l1': {
    team: 'Cell Architecture',
    brief: 'Compare NAND2 vs NOR2 switching symmetry so the synthesis team knows which primitive to favor.',
    deliverable: 'NAND2 cell characterization',
  },
  'd5-l2': {
    team: 'Bus Interconnect',
    brief: 'A long 80 fF metal bus is slowing down our driver cell. Upsize both switches to hit target slew.',
    deliverable: 'Heavy-load buffer sizing',
  },
  'd6-l1': {
    team: 'Signal Integrity',
    brief: 'Power-rail noise is threatening logic levels — center the transfer curve for wide High & Low noise cushions.',
    deliverable: 'Symmetric VTC noise margin',
  },
  'd6-l2': {
    team: 'Mobile Power Team',
    brief: 'Our test cell is fast but burns too much energy per toggle. Trim sizes to hit the Energy-Delay sweet spot.',
    deliverable: 'EDP efficiency sign-off',
  },
  'd7-l1': {
    team: 'Foundry Lithography',
    brief: 'Walk through the 6-step Deep-UV wafer print flow so you know how every mask layer stacks in silicon.',
    deliverable: '6-stage process review',
  },
  'd7-l2': {
    team: 'Custom Layout',
    brief: 'Hand-draw a clean self-aligned inverter cell with proper gate overhang (poly.8) to pass foundry geometry rules.',
    deliverable: 'DRC-clean custom cell',
  },
  'd8-l1': {
    team: 'Reliability & ESD',
    brief: 'A review flagged missing well taps that risk catastrophic Latch-Up. Place both anchor taps and fix the overhang.',
    deliverable: 'Latch-up immunity fix',
  },
  'd8-l2': {
    team: 'Cell Compaction',
    brief: 'Shrink our 2-input NAND cell by sharing continuous diffusion islands across two adjacent gates.',
    deliverable: 'Compact NAND2 layout',
  },
  'd9-l1': {
    team: 'Physical Verification',
    brief: 'Graph LVS failed on a broken inverter mask. Trace the power short, clear DRC, and prove 100% netlist match.',
    deliverable: 'Clean DRC + Graph LVS',
  },
  'd9-l2': {
    team: 'Foundry Handoff',
    brief: 'Extract parasitic RC wire numbers and inspect the Magic .mag & SPICE handoff deck before tapeout.',
    deliverable: 'PEX & Magic .mag review',
  },
  'd10-l1': {
    team: 'RTL Design',
    brief: 'Synthesize a combinational Half Adder from live Verilog into physical sky130 standard cells and verify sum/carry.',
    deliverable: 'Synthesized Half Adder',
  },
  'd10-l2': {
    team: 'Datapath Design',
    brief: 'Build and test a 2-to-1 Multiplexer data selector and verify signal steering under both select states.',
    deliverable: 'Verified MUX2 datapath',
  },
  'd11-l1': {
    team: 'Pipeline Architecture',
    brief: 'Pulse the system clock on a synchronous D-Flip-Flop pipeline and confirm state latches only on rising edges.',
    deliverable: 'Clocked DFF capture check',
  },
  'd11-l2': {
    team: 'Design Verification (DV)',
    brief: 'Run our exhaustive golden testbench across all input vectors, hunt down any RTL mismatch, and reach 100% pass.',
    deliverable: 'Golden regression sign-off',
  },
  'd12-l1': {
    team: 'Waveform Triage',
    brief: 'Capture multi-cycle clock activity in the live GTKWave VCD viewer and trace every signal transition.',
    deliverable: 'VCD waveform inspection',
  },
  'd12-l2': {
    team: 'Synthesis Optimization',
    brief: 'This redundant Boolean expression wastes 4 gate stages — refactor the Verilog to slash logic depth while passing formal tests.',
    deliverable: 'Optimized 1-stage RTL',
  },
  'd13-l1': {
    team: 'Timing Closure (STA)',
    brief: 'The critical path is missing its clock deadline at 100°C. Upgrade weak logic gates so Setup Slack turns positive.',
    deliverable: 'Hot-corner Setup closure',
  },
  'd13-l2': {
    team: 'ECO Physical Design',
    brief: 'Floorplan area is frozen at 112 µm² — close Setup timing surgically by upsizing only bottleneck stages.',
    deliverable: 'Area-constrained ECO fix',
  },
  'd14-l1': {
    team: 'Hold Sign-Off',
    brief: 'Cold −40°C silicon triggered a fast-path Hold crash at the capture flip-flop. Insert delay pads to stop race-through.',
    deliverable: 'Zero-violation Hold fix',
  },
  'd14-l2': {
    team: 'High-Frequency Clocking',
    brief: 'Standard sizing hit a wall — stretch the capture clock detour coil to borrow positive Useful Clock Skew safely.',
    deliverable: 'Useful skew closure',
  },
  'd15-l1': {
    team: 'Clocking & PLL',
    brief: 'Our PLL oscillator adds 90 ps of clock wobble (jitter). Inspect the timing diagram and close Setup with margin.',
    deliverable: 'Jitter-hardened timing',
  },
  'd15-l2': {
    team: 'STA Sign-Off',
    brief: 'Close BOTH Hot Setup and Cold Hold simultaneously, then audit the OpenSTA report & .sdc constraints file.',
    deliverable: 'Multi-corner .sdc sign-off',
  },
  'd16-l1': {
    team: 'L1 Cache Design',
    brief: 'Bring up our 6-transistor SRAM bitcell in Hold mode, test bit retention, and inspect its twin Butterfly stability eyes.',
    deliverable: 'SRAM Hold SNM verification',
  },
  'd16-l2': {
    team: 'Memory Reliability',
    brief: 'Opening the Wordline doors is causing a destructive Read Upset! Widen the pull-down anchors (Read Guard) to fix it.',
    deliverable: 'Read-safe bitcell sizing',
  },
  'd17-l1': {
    team: 'Memory Write Path',
    brief: 'New data is failing to overwrite the stored bit. Slim down the top pull-up switches (Write Ease) so writes snap cleanly.',
    deliverable: 'Write-margin closure',
  },
  'd17-l2': {
    team: 'Cache Density Team',
    brief: 'Balance Read Guard and Write Ease into the compact 2.35 µm² sweet spot so we fit maximum L1 cache on die.',
    deliverable: 'Dense SRAM sweet spot',
  },
  'd18-l1': {
    team: 'Low-Voltage Memory',
    brief: 'Stress-test the 6T bitcell at hot 100°C / 1.60 V low-voltage silicon and hold both Read and Write margins safe.',
    deliverable: 'Vmin corner qualification',
  },
  'd18-l2': {
    team: 'Memory Compiler Handoff',
    brief: 'Confirm clean Read/Write stability and review the exported 6-transistor sky130 .spice memory subcircuit.',
    deliverable: '6T SPICE subcircuit sign-off',
  },
  'd19-l1': {
    team: 'Top-Level Integration',
    brief: 'Explode the 5-layer copper interconnect stack and trace the Clock H-Tree feeding all processor cores.',
    deliverable: '3D metal stack inspection',
  },
  'd19-l2': {
    team: 'Power Integrity (PDN)',
    brief: 'Heavy switching is causing excessive IR voltage sag across the die. Reinforce the upper copper power grid.',
    deliverable: 'IR drop ≤ 60 mV closure',
  },
  'd20-l1': {
    team: 'Silicon Reliability',
    brief: 'Current density in the copper stripes exceeds Electromigration limits — reinforce the PDN to prevent metal wear-out.',
    deliverable: 'EM reliability sign-off',
  },
  'd20-l2': {
    team: 'Thermal & Packaging',
    brief: 'Die temperature is pushing past the package envelope. Balance clock frequency and power grid within thermal limits.',
    deliverable: 'Thermal envelope sign-off',
  },
  'd21-l1': {
    team: 'Tapeout War Room',
    brief: 'Open the 7-gate Multi-Discipline Foundry Audit and confirm every discipline on AURORA-130 is green.',
    deliverable: '7-gate sign-off review',
  },
  'd21-l2': {
    team: 'Foundry Tapeout',
    brief: 'Run final top-level checks and inspect the OpenLane 2 config.json bundle ready to ship to SkyWater 130nm.',
    deliverable: 'GDSII Tapeout release',
  },
};

/* ============================================================================
 * 3. Calm Engineering Rank Ladder & 8 Foundry Sign-Off Stamps
 * ============================================================================ */

export const ENGINEER_RANKS = [
  { level: 1, title: 'Silicon Intern', shortTitle: 'Intern', minXp: 0 },
  { level: 2, title: 'Junior IC Engineer', shortTitle: 'Jr. Eng', minXp: 350 },
  { level: 3, title: 'Silicon Design Engineer', shortTitle: 'Design Eng', minXp: 900 },
  { level: 4, title: 'Senior Staff Engineer', shortTitle: 'Staff Eng', minXp: 1750 },
  { level: 5, title: 'Principal Silicon Architect', shortTitle: 'Principal', minXp: 2900 },
  { level: 6, title: 'Foundry Fellow', shortTitle: 'Fellow', minXp: 4400 },
];

export const XP_VALUES = {
  labComplete: 100,
  quizPass: 75,
  quizFirstTryBonus: 25,
  spotlightDiscovery: 15,
  stampBonus: 120,
};

export const FOUNDRY_STAMPS = [
  {
    id: 'first-silicon',
    title: 'First Silicon',
    code: 'ST-01',
    accent: 'cyan',
    desc: 'Ignited your very first sky130 MOSFET electron channel.',
    check: ({ completedLabIds }) => completedLabIds.has('d1-l1'),
  },
  {
    id: 'sharp-eye',
    title: 'Sharp Eye',
    code: 'ST-02',
    accent: 'jade',
    desc: 'Passed 5+ interactive 2D visual checkpoints on the first try.',
    check: ({ firstTryQuizIds }) => firstTryQuizIds.size >= 5,
  },
  {
    id: 'cleanroom-litho',
    title: 'Cleanroom Lithographer',
    code: 'ST-03',
    accent: 'copper',
    desc: 'Cleared all 6 photolithography, DRC, Latch-Up & Graph LVS tickets.',
    check: ({ completedLabIds }) =>
      ['d7-l1', 'd7-l2', 'd8-l1', 'd8-l2', 'd9-l1', 'd9-l2'].every((id) => completedLabIds.has(id)),
  },
  {
    id: 'dv-bug-hunter',
    title: 'DV Bug Hunter',
    code: 'ST-04',
    accent: 'jade',
    desc: 'Signed off Verilog synthesis, exhaustive testbench & VCD debugging.',
    check: ({ completedLabIds }) =>
      ['d10-l1', 'd11-l2', 'd12-l1'].every((id) => completedLabIds.has(id)),
  },
  {
    id: 'timing-closer',
    title: 'Timing Closer',
    code: 'ST-05',
    accent: 'amber',
    desc: 'Closed multi-corner Hot Setup & Cold Hold sign-off in OpenSTA.',
    check: ({ completedLabIds }) =>
      completedLabIds.has('d13-l1') && completedLabIds.has('d14-l1') && completedLabIds.has('d15-l2'),
  },
  {
    id: 'memory-architect',
    title: 'Memory Architect',
    code: 'ST-06',
    accent: 'cyan',
    desc: 'Balanced 6T SRAM Read Guard, Write Ease & Butterfly SNM stability.',
    check: ({ completedLabIds }) =>
      completedLabIds.has('d16-l2') && completedLabIds.has('d17-l1') && completedLabIds.has('d17-l2'),
  },
  {
    id: 'tapeout-ready',
    title: 'Tapeout Ready',
    code: 'ST-07',
    accent: 'copper',
    desc: 'Cleared PDN IR Drop, Electromigration & Final GDSII Tapeout.',
    check: ({ completedLabIds }) =>
      completedLabIds.has('d19-l2') && completedLabIds.has('d20-l1') && completedLabIds.has('d21-l2'),
  },
  {
    id: 'track-certified',
    title: 'Track Certified',
    code: 'ST-08',
    accent: 'jade',
    desc: 'Completed 100% of every engineering ticket in your chosen Career Track.',
    check: ({ track, completedLabIds }) =>
      track.labIds.length > 0 && track.labIds.every((id) => completedLabIds.has(id)),
  },
];

/* ============================================================================
 * 4. Pure Lookup & Progression Helpers
 * ============================================================================ */

export function getCareerTrack(trackId) {
  return CAREER_TRACKS.find((t) => t.id === trackId) || CAREER_TRACKS[0];
}

export function getTicketCode(trackId, labId) {
  const track = getCareerTrack(trackId);
  const idx = track.labIds.indexOf(labId);
  if (idx >= 0) {
    const sprint = Math.floor(idx / 6) + 1;
    const item = (idx % 6) + 1;
    return `${track.ticketPrefix}-${sprint}0${item}`;
  }
  const globalIdx = ALL_LAB_IDS.indexOf(labId);
  return `LAB-${String(Math.max(1, globalIdx + 1)).padStart(2, '0')}`;
}

export function getWorkplaceBrief(labId) {
  return (
    WORKPLACE_BRIEFS[labId] || {
      team: 'Silicon Engineering',
      brief: 'Verify this circuit stage on the 3D cleanroom bench and record your observations.',
      deliverable: 'Engineering sign-off',
    }
  );
}

export function getRecommendedTrackLab(trackId, completedLabIds = new Set()) {
  const track = getCareerTrack(trackId);
  const firstPending = track.labIds.find((id) => !completedLabIds.has(id));
  return firstPending || track.labIds[0] || 'd1-l1';
}

export function getNextTrackLab(trackId, currentLabId) {
  const track = getCareerTrack(trackId);
  const idx = track.labIds.indexOf(currentLabId);
  if (idx >= 0) {
    return idx < track.labIds.length - 1 ? track.labIds[idx + 1] : null;
  }
  // If user is browsing an off-track lab, fall back to linear next lab
  const globalIdx = ALL_LAB_IDS.indexOf(currentLabId);
  if (globalIdx >= 0 && globalIdx < ALL_LAB_IDS.length - 1) {
    return ALL_LAB_IDS[globalIdx + 1];
  }
  return null;
}

export function computeCareerProfile({
  trackId = 'full-stack',
  completedLabIds = new Set(),
  passedQuizIds = new Set(),
  firstTryQuizIds = new Set(),
  exploredHotspotIds = new Set(),
} = {}) {
  const track = getCareerTrack(trackId);
  const completed = completedLabIds instanceof Set ? completedLabIds : new Set(completedLabIds);
  const passedQuizzes = passedQuizIds instanceof Set ? passedQuizIds : new Set(passedQuizIds);
  const firstTry = firstTryQuizIds instanceof Set ? firstTryQuizIds : new Set(firstTryQuizIds);
  const hotspots = exploredHotspotIds instanceof Set ? exploredHotspotIds : new Set(exploredHotspotIds);

  const stamps = FOUNDRY_STAMPS.map((st) => ({
    ...st,
    earned: st.check({
      track,
      completedLabIds: completed,
      passedQuizIds: passedQuizzes,
      firstTryQuizIds: firstTry,
      exploredHotspotIds: hotspots,
    }),
  }));

  const earnedStampCount = stamps.filter((s) => s.earned).length;
  const xp =
    completed.size * XP_VALUES.labComplete +
    passedQuizzes.size * XP_VALUES.quizPass +
    firstTry.size * XP_VALUES.quizFirstTryBonus +
    Math.min(25, hotspots.size) * XP_VALUES.spotlightDiscovery +
    earnedStampCount * XP_VALUES.stampBonus;

  let rank = ENGINEER_RANKS[0];
  let nextRank = ENGINEER_RANKS[1] || null;
  for (let i = 0; i < ENGINEER_RANKS.length; i++) {
    if (xp >= ENGINEER_RANKS[i].minXp) {
      rank = ENGINEER_RANKS[i];
      nextRank = ENGINEER_RANKS[i + 1] || null;
    }
  }

  const rankProgressPct = nextRank
    ? Math.min(100, Math.round(((xp - rank.minXp) / Math.max(1, nextRank.minXp - rank.minXp)) * 100))
    : 100;

  const trackDone = track.labIds.filter((id) => completed.has(id)).length;
  const trackTotal = track.labIds.length;
  const trackPct = trackTotal > 0 ? Math.round((trackDone / trackTotal) * 100) : 0;
  const trackQuizzesDone = track.labIds.filter((id) => passedQuizzes.has(id)).length;

  const firstTryAccuracy =
    passedQuizzes.size > 0 ? Math.round((firstTry.size / passedQuizzes.size) * 100) : 0;

  return {
    track,
    xp,
    rank,
    nextRank,
    rankProgressPct,
    xpToNextRank: nextRank ? Math.max(0, nextRank.minXp - xp) : 0,
    trackDone,
    trackTotal,
    trackPct,
    trackQuizzesDone,
    totalLabsDone: completed.size,
    totalQuizzesDone: passedQuizzes.size,
    firstTryCount: firstTry.size,
    firstTryAccuracy,
    hotspotsExplored: hotspots.size,
    stamps,
    earnedStampCount,
  };
}
