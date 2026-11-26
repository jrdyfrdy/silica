/**
 * SILICA — Bespoke Studio Narration Scripts & 90-Second 3D Documentary Choreography.
 *
 * Written specifically for the human ear: warm, clear, rhythmic, and scientifically authentic.
 * Works seamlessly with `sanitizeForSpeech()` in `../engine/narrator.js`.
 */

import { createInverterMask } from './maskPresets.js';
import { RTL_TEMPLATES } from '../engine/sky130.js';

/**
 * Interactive UI onboarding tour scripts keyed by `TOUR_STEPS` IDs.
 * Each script runs ~8–14 seconds at 1.0x speaking rate.
 */
export const TOUR_NARRATIONS = {
  welcome:
    'Welcome to SILICA. Floating in front of you is a single silicon transistor magnified ten million times, the tiny switch powering every phone, laptop, and AI server. No background needed — we will walk through every control and idea one calm step at a time.',
  stage:
    'This dark cleanroom studio is your interactive 3D silicon stage. Drag anywhere to orbit around the chip, scroll to zoom right in, and click any copper rail, glass sheet, or glowing channel to inspect what it does in plain English.',
  workbenches:
    'Along the top bar sit seven chapters that zoom out from one microscopic switch all the way to a complete processor die. Start here on Device, and jump to any chapter anytime by clicking a tab or pressing number keys one through seven.',
  mission:
    'This guide card keeps your journey calm and focused with one small hands-on experiment at a time. As you tune the chip, each live spec turns green automatically, and you can tap Guide or Deep Dive whenever you want the everyday analogy or real physics.',
  controls:
    'Down below are your live silicon controls. Picture a transistor like an electronic water faucet: Gate Voltage opens the valve, Drain Voltage pushes current across, and you can toggle the switch right now to watch the cyan electron river ignite.',
  instruments:
    'Real chip engineers verify every circuit with live oscilloscopes and waveform plots. We keep those scopes tucked away by default so your 3D silicon stays calm and unobstructed, and you can open them anytime here or by pressing W.',
  utilities:
    'Up in the top-right corner live your cleanroom utility tools. Open EDA for authentic factory blueprint files, toggle Slice to cut the 3D chip open like an MRI scan, copy a shareable snapshot link, or tune graphics quality for your screen.',
  curriculum_help:
    'Finally, click the Day badge here to explore all twenty-one days and forty-two hands-on labs at your own pace. Your progress saves automatically, and the question mark button is always one click away whenever you want a refresher. You are ready — let us run your first silicon experiment!',
};

/**
 * Warm 3-sentence spoken introductions keyed by all 7 SILICA workbench IDs.
 */
export const WORKBENCH_NARRATIONS = {
  mosfet:
    'Welcome to the Device workbench, where you are inspecting a single sky130 transistor magnified ten million times. Raise the gate voltage past its threshold and watch an invisible electric field reach through atomic-thin SiO₂ glass to open a glowing cyan river of electrons. Every computation inside a modern microchip begins with billions of these solid-state switches flipping cleanly on and off.',
  cmos:
    'Welcome to the CMOS workbench, where complementary PMOS and NMOS transistors work together like a perfectly balanced seesaw. Whenever the top switch connects the output to power, the bottom switch disconnects from ground, producing crisp binary logic with almost zero wasted standby current. That elegant pairing is what lets billions of gates run inside your phone without draining the battery in minutes.',
  fab:
    'Welcome to the Layout workbench, where microchips are printed layer by layer like microscopic photographs instead of assembled by hand. Deep-ultraviolet light shines through patterned quartz stencils onto golden photoresist, sculpting doped wells, polysilicon gates, tungsten contacts, and copper wires across the wafer. Step through fabrication in 3D, paint real mask geometry yourself, and test it against authentic sky130 foundry design rules.',
  rtl:
    'Welcome to the RTL workbench, where lines of Verilog hardware code compile automatically into physical rows of sky130 standard cells. Rather than drawing billions of transistors manually, engineers describe behavior in code and let synthesis snap logic gates and flip-flops together with copper traces. Flip the live binary inputs, pulse the clock, and watch your code light up physical silicon paths in real time.',
  timing:
    'Welcome to the Timing workbench, where every clock tick launches a nanosecond relay race between flip-flops inside your processor. Your cyan data wave sprints across four standard cells while the gold clock edge races overhead along the copper highway to capture it on time. Arrive too late for a setup violation or too early for a hold violation — closing both across temperature corners unlocks real gigahertz speed.',
  sram:
    'Welcome to the SRAM workbench, showcasing the iconic six-transistor bitcell that powers a processor’s ultra-fast on-chip cache memory. Two cross-coupled inverters lean against each other to lock a one or zero securely in place, guarded by front access transistors whenever the wordline opens for a read or write. Sizing those six transistors is a classic silicon tug-of-war between rock-solid read stability and clean writing.',
  die:
    'Welcome to Tapeout, where we zoom all the way out to a complete five-layer copper microprocessor resting inside its gold-wired ceramic package. Billions of tiny transistors sit on the silicon floor below while stacked copper highways distribute high-speed signals, symmetric clock trees, and heavy power grids overhead. Explode the metal stack, inspect voltage-drop and thermal heatmaps, and audit your chip before sending it to the foundry.',
};

/**
 * Celebratory and insightful 1–2 sentence commentary scripts for milestone discoveries.
 */
export const EVENT_NARRATIONS = {
  firstMosfetOn:
    'There it is — your very first silicon switch just turned on! That glowing cyan channel is a river of free electrons pulled right beneath the SiO₂ gate insulator.',
  firstSramUpset:
    'Whoa, you just triggered a classic SRAM read upset! When the access transistor overpowers the pull-down switch, simply reading the cell flips its stored bit — raise the cell ratio to stabilize it.',
  firstHoldViol:
    'Hold violation caught! Fast data raced straight through and overwrote the capture flip-flop before the previous bit finished latching — drop in a hold buffer to pad the path safely.',
  firstUvLitho:
    'Deep-ultraviolet light is now projecting your quartz reticle onto golden photoresist. That single flash of optical lithography is how real fabs print billions of transistors simultaneously!',
  firstSlice:
    'Cross-section slice engaged — you are peering straight inside the silicon stack like a cleanroom MRI scan. Slide the cut plane to inspect every buried well, oxide sheet, and copper via.',
  firstSignOff:
    'Lab signed off! Every foundry specification just passed green — real silicon engineers verify designs the exact same way before taping out a single mask.',
};

/**
 * Cohesive ~90-second narrated 3D documentary: "From Beach Sand to Supercomputer".
 * Flies cinematically across all 7 SILICA workbenches with live physics & state choreography.
 */
export const CHIP_STORY_SCENES = [
  {
    id: 'story-mosfet',
    chapter: 'mosfet',
    kicker: 'Act I · The Microscopic Switch',
    title: 'From Beach Sand to a Single Transistor',
    subtitle: 'SkyWater 130nm MOSFET · Strong Inversion Channel Active',
    script:
      'Everything digital begins with ordinary beach sand, refined into ultra-pure crystal silicon. Apply voltage to this microscopic gate, and an electric field opens a glowing cyan river of electrons — a switch with zero moving parts.',
    cameraPose: {
      pos: [4.6, 3.3, 5.4],
      target: [0, 1.05, 0],
    },
    statePatch: {
      mosfet: {
        vGate: 1.45,
        vDrain: 1.4,
        polarity: 'nmos',
        widthNm: 650,
        lengthNm: 150,
        corner: 'tt',
      },
    },
    durationMs: 13000,
  },
  {
    id: 'story-cmos',
    chapter: 'cmos',
    kicker: 'Act II · Complementary Logic',
    title: 'Zero-Idle-Power CMOS Logic Gates',
    subtitle: 'Inverter Cell · 0.2× Slow-Motion Switching',
    script:
      'Next, we pair opposite NMOS and PMOS switches into a CMOS logic gate. They move like a balanced seesaw, flipping ones and zeros cleanly while drawing almost zero idle power in between.',
    cameraPose: {
      pos: [5.5, 4.5, 5.8],
      target: [0.15, 0.95, 0],
    },
    statePatch: {
      cmos: {
        gateType: 'inv',
        inputA: 1,
        inputB: 0,
        slowMo: true,
        wpNm: 1000,
        wnNm: 420,
        loadFf: 25,
        corner: 'tt',
      },
    },
    durationMs: 13000,
  },
  {
    id: 'story-fab',
    chapter: 'fab',
    kicker: 'Act III · Lithography & Photomasks',
    title: 'Printing Billions of Switches With UV Light',
    subtitle: 'Deep-UV Photolithography · Quartz Reticle Exposure',
    script:
      'Nobody builds billions of these by hand. Instead, fabs shine deep-ultraviolet light through patterned quartz stencils, printing whole cities of transistors, glass insulators, and copper traces simultaneously across a silicon wafer.',
    cameraPose: {
      pos: [6.4, 5.2, 7.0],
      target: [0, 1.55, 0],
    },
    statePatch: {
      fab: {
        step: 2,
        presetId: 'inv',
        grid: createInverterMask(),
        editedOrSwitched: false,
      },
    },
    durationMs: 13000,
  },
  {
    id: 'story-rtl',
    chapter: 'rtl',
    kicker: 'Act IV · Code Into Silicon',
    title: 'Compiling Verilog Into Standard Cells',
    subtitle: 'Registered ALU · Synthesized sky130_fd_sc_hd Gates & D-FF',
    script:
      'To design at that scale, engineers write behavior in Verilog code. Automated synthesis compiles those lines directly into rows of sky130 standard cells and flip-flops, wired live with glowing copper signals.',
    cameraPose: {
      pos: [4.8, 4.9, 6.2],
      target: [0, 0.8, 0],
    },
    statePatch: {
      rtl: {
        templateId: 'pipelined_alu',
        code: RTL_TEMPLATES.pipelined_alu.code,
        inputs: { a: 1, b: 0, c: 1, sel: 1 },
        regState: { q_out: 1 },
        clockTick: 2,
      },
    },
    durationMs: 13000,
  },
  {
    id: 'story-timing',
    chapter: 'timing',
    kicker: 'Act V · The Nanosecond Relay Race',
    title: 'Static Timing, Setup, Hold & Useful Skew',
    subtitle: 'OpenSTA Timing Closure · +140 ps Useful Clock Skew (SS Corner)',
    script:
      'Once powered up, every clock tick starts a nanosecond relay race. Data sprints through upsized logic gates while overhead copper clock coils borrow picoseconds of useful skew so every bit lands on time.',
    cameraPose: {
      pos: [5.0, 4.6, 7.0],
      target: [0, 0.9, -0.1],
    },
    statePatch: {
      timing: {
        clockPeriodPs: 1450,
        clockSkewPs: 140,
        clockJitterPs: 0,
        drives: [2, 4, 2, 4],
        holdBuffers: 0,
        fastPathMode: false,
        corner: 'ss',
      },
    },
    durationMs: 13000,
  },
  {
    id: 'story-sram',
    chapter: 'sram',
    kicker: 'Act VI · Remembering Bits',
    title: 'Six Transistors Locked in Harmony',
    subtitle: '6T SRAM Bitcell · Live Read Operation (CR 1.8 · PR 0.8)',
    script:
      'Right beside the logic sit millions of six-transistor SRAM cells. Two cross-coupled inverters lean together to lock each bit in memory, carefully tuned so reading a one never disturbs it.',
    cameraPose: {
      pos: [4.4, 5.1, 6.5],
      target: [0, 0.95, 0.1],
    },
    statePatch: {
      sram: {
        op: 'read',
        storedBit: 1,
        cellRatio: 1.8,
        pullUpRatio: 0.8,
        corner: 'tt',
      },
    },
    durationMs: 12000,
  },
  {
    id: 'story-die',
    chapter: 'die',
    kicker: 'Act VII · The Silicon Skyscraper',
    title: 'Five Copper Layers Ready for Tapeout',
    subtitle: '3.4 GHz Processor Die · Exploded Metal Stack & Clock H-Tree',
    script:
      'Pull back, and billions of switches become a five-layer copper skyscraper pulsing at gigahertz speed inside its gold-wired package. That entire journey is now in your hands — welcome to Day One of SILICA.',
    cameraPose: {
      pos: [7.2, 5.8, 7.4],
      target: [0, 1.5, 0],
    },
    statePatch: {
      die: {
        explode: 0.62,
        viewMode: 'signals',
        clockGhz: 3.4,
        pdnLevel: 'reinforced',
      },
    },
    durationMs: 13000,
  },
];
