/**
 * SILICA v5 — Interactive 2D SVG Engineering Diagrams for 2D Checkpoints.
 *
 * Renders 7 bespoke, dark-glass semiconductor schematic & physical diagrams:
 *   mosfet | cmos | mask | rtl | timing | sram | die
 * Supports both observational visual multiple-choice quizzes AND direct
 * interactive click-on-diagram ("Spot the Layer / Bug") diagnostics.
 */

export function Diagram2D({
  type = 'mosfet',
  variant = 'on',
  interactive = false,
  selectedId = null,
  targetId = null,
  solved = false,
  onPickHotspot,
}) {
  const spotProps = (id, label) => {
    const isSelected = selectedId === id;
    const isTargetSolved = solved && targetId === id;
    const isWrong = isSelected && !solved && targetId && targetId !== id;
    const cls = [
      'd2d-spot',
      interactive ? 'is-interactive' : '',
      isTargetSolved ? 'is-correct' : '',
      isWrong ? 'is-wrong' : '',
    ]
      .filter(Boolean)
      .join(' ');

    if (!interactive) {
      return { className: cls };
    }
    return {
      id: `diagram-spot-${id}`,
      className: cls,
      role: 'button',
      tabIndex: 0,
      'aria-label': `Select ${label}`,
      onClick: () => !solved && onPickHotspot?.(id),
      onKeyDown: (e) => {
        if (!solved && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onPickHotspot?.(id);
        }
      },
    };
  };

  return (
    <div className={`diagram-2d-frame ${interactive ? 'is-interactive' : ''}`}>
      {type === 'mosfet' && <MosfetDiagram2D variant={variant} spotProps={spotProps} />}
      {type === 'cmos' && <CmosDiagram2D variant={variant} spotProps={spotProps} />}
      {type === 'mask' && <MaskDiagram2D variant={variant} spotProps={spotProps} />}
      {type === 'rtl' && <RtlDiagram2D variant={variant} spotProps={spotProps} />}
      {type === 'timing' && <TimingDiagram2D variant={variant} spotProps={spotProps} />}
      {type === 'sram' && <SramDiagram2D variant={variant} spotProps={spotProps} />}
      {type === 'die' && <DieDiagram2D variant={variant} spotProps={spotProps} />}
    </div>
  );
}

/* ==================== 1. MOSFET 2D CROSS-SECTION ==================== */
function MosfetDiagram2D({ variant, spotProps }) {
  const isPinch = variant === 'pinchoff';
  const isWide = variant === 'wide';
  const isHot = variant === 'hot';
  const isDibl = variant === 'dibl';
  const isLeak = variant === 'leakage';

  return (
    <svg viewBox="0 0 460 196" className="diagram-2d-svg" aria-label="2D MOSFET cross-section diagram">
      <defs>
        <linearGradient id="d2d-cu" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e89b5a" />
          <stop offset="100%" stopColor="#b06530" />
        </linearGradient>
        <linearGradient id="d2d-chan" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={isHot ? '#e89b5a' : '#4fd1e5'} stopOpacity={isLeak ? 0.25 : 0.85} />
          <stop offset="100%" stopColor={isHot ? '#e89b5a' : '#4fd1e5'} stopOpacity={isPinch ? 0.2 : isLeak ? 0.15 : 0.78} />
        </linearGradient>
      </defs>

      {/* Substrate / N-Well Body */}
      <g {...spotProps('substrate', isHot ? 'N-Well Silicon' : 'P-Silicon Substrate')}>
        <rect x="28" y="100" width="404" height="78" rx="8" fill={isHot ? '#1b1d24' : '#141b25'} stroke="#2c3a4c" strokeWidth="1.2" />
        <text x="230" y="164" textAnchor="middle" className="d2d-muted">
          {isHot ? 'N-WELL SILICON · 100°C HOT (SS CORNER)' : 'P-TYPE SILICON SUBSTRATE (sky130)'}
        </text>
      </g>

      {/* Source & Copper Rail */}
      <g {...spotProps('source', 'Source Terminal')}>
        <rect x="44" y="96" width="96" height="32" rx="4" fill={isHot ? '#36231c' : '#1e3c4c'} stroke={isHot ? '#e89b5a' : '#4fd1e5'} strokeOpacity="0.6" />
        <rect x="76" y="42" width="32" height="54" fill="#3a4a5e" />
        <rect x="48" y="28" width="88" height="16" rx="4" fill="url(#d2d-cu)" />
        <text x="92" y="21" textAnchor="middle" className="d2d-title">
          {isHot ? 'SOURCE · 1.8V' : 'SOURCE · 0V'}
        </text>
        <text x="92" y="116" textAnchor="middle" className="d2d-mono">
          {isHot ? 'P+ IN' : 'N+ IN'}
        </text>
      </g>

      {/* Drain & Copper Rail */}
      <g {...spotProps('drain', 'Drain Terminal')}>
        <rect
          x="320"
          y="96"
          width="96"
          height="32"
          rx="4"
          fill={isDibl ? '#3b261d' : isHot ? '#36231c' : '#1e3c4c'}
          stroke={isDibl ? '#f59e42' : isHot ? '#e89b5a' : '#4fd1e5'}
          strokeOpacity={isDibl ? '0.9' : '0.6'}
          strokeWidth={isDibl ? '1.8' : '1'}
        />
        <rect x="352" y="42" width="32" height="54" fill="#3a4a5e" />
        <rect x="324" y="28" width="88" height="16" rx="4" fill="url(#d2d-cu)" />
        <text x="368" y="21" textAnchor="middle" className="d2d-title" fill={isDibl ? '#f59e42' : undefined}>
          {isHot ? 'DRAIN · 0.0V' : isDibl ? 'DRAIN · 1.8V HIGH' : 'DRAIN · 1.0V'}
        </text>
        <text x="368" y="116" textAnchor="middle" className="d2d-mono">
          {isHot ? 'P+ OUT' : 'N+ OUT'}
        </text>
        {isDibl && (
          <path d="M318 112 L272 112" stroke="#f59e42" strokeWidth="2.2" strokeDasharray="4 3" />
        )}
      </g>

      {/* Inversion Channel */}
      <g {...spotProps('channel', isHot ? 'PMOS Hole Channel' : 'Electron Channel')}>
        {isPinch ? (
          <polygon points="140,100 320,100 320,104 140,122" fill="url(#d2d-chan)" />
        ) : (
          <rect
            x="140"
            y="100"
            width="180"
            height={isWide ? 24 : isLeak ? 8 : 16}
            rx="3"
            fill="url(#d2d-chan)"
          />
        )}
        <text x="230" y="138" textAnchor="middle" className={isHot ? 'd2d-copper' : 'd2d-accent'}>
          {isPinch
            ? 'PINCHED CHANNEL · SATURATION'
            : isWide
              ? 'CHANNEL GEOMETRY (W / L)'
              : isHot
                ? 'POSITIVE HOLE CHANNEL (PMOS)'
                : isLeak
                  ? 'SUBTHRESHOLD DRIP (Vgs = 0V)'
                  : isDibl
                    ? 'SHORT CHANNEL · L = 150 nm'
                    : 'GLOWING ELECTRON CHANNEL'}
        </text>
      </g>

      {/* SiO2 Atomic Glass Insulator */}
      <g {...spotProps('oxide', 'Atomic-Thin SiO2 Glass')}>
        <rect x="148" y="81" width="164" height="19" rx="3" fill="#2b4559" stroke="#7de3f4" strokeWidth="1.4" />
        <text x="230" y="94" textAnchor="middle" className="d2d-mono-bright">
          SiO₂ GLASS (4.1 nm)
        </text>
      </g>

      {/* Polysilicon Gate Electrode (main rect first so :first-of-type highlights cleanly) */}
      <g {...spotProps('gate', 'Gate Electrode')}>
        <rect x="156" y="44" width="148" height="36" rx="5" fill="#213142" stroke="#5b7794" strokeWidth="1.2" />
        <rect x="164" y="35" width="132" height="9" rx="3" fill="url(#d2d-cu)" />
        <text x="230" y="66" textAnchor="middle" className="d2d-title">
          GATE ({isLeak ? '0.0V OFF' : isHot ? 'PMOS · 0.2V' : '1.4V ON'})
        </text>
      </g>
    </svg>
  );
}

/* ==================== 2. CMOS SCHEMATIC & VTC 2D ==================== */
function CmosDiagram2D({ variant, spotProps }) {
  const isVtc = variant === 'vtc_nm' || variant === 'edp';

  if (isVtc) {
    return (
      <svg viewBox="0 0 460 196" className="diagram-2d-svg" aria-label="2D CMOS transfer curve diagram">
        <rect x="34" y="18" width="392" height="160" rx="8" fill="#10161f" stroke="#283546" />
        <line x1="78" y1="152" x2="392" y2="152" stroke="#475b73" strokeWidth="1.2" />
        <line x1="78" y1="34" x2="78" y2="152" stroke="#475b73" strokeWidth="1.2" />
        {variant === 'vtc_nm' ? (
          <>
            <path d="M80 44 L182 44 C224 44 226 148 268 148 L382 148" fill="none" stroke="#4fd1e5" strokeWidth="2.8" />
            <line x1="226" y1="36" x2="226" y2="152" stroke="#e08a4b" strokeDasharray="4 4" strokeWidth="1.4" />
            <rect x="80" y="136" width="114" height="14" fill="#3ec99a" fillOpacity="0.22" rx="2" />
            <rect x="262" y="136" width="118" height="14" fill="#3ec99a" fillOpacity="0.22" rx="2" />
            <text x="226" y="30" textAnchor="middle" className="d2d-copper">SWITCHING MIDPOINT Vm</text>
            <text x="136" y="146" textAnchor="middle" className="d2d-jade">NM_L CUSHION</text>
            <text x="321" y="146" textAnchor="middle" className="d2d-jade">NM_H CUSHION</text>
            <text x="235" y="170" textAnchor="middle" className="d2d-muted">INPUT VOLTAGE (0 V → 1.8 V)</text>
          </>
        ) : (
          <>
            {/* EDP Trade-off Curve: Top-Left = Fast & High Energy (Oversized); Bottom-Right = Slow & Low Energy */}
            <path d="M104 46 Q 178 134 374 140" fill="none" stroke="#e08a4b" strokeWidth="2.6" />
            <circle cx="192" cy="112" r="7" fill="#3ec99a" fillOpacity="0.28" stroke="#3ec99a" strokeWidth="2" />
            <text x="192" y="95" textAnchor="middle" className="d2d-jade">EDP SWEET SPOT</text>
            <text x="192" y="48" textAnchor="middle" className="d2d-amber">OVERSIZED · HIGH CV² ENERGY</text>
            <text x="336" y="128" textAnchor="middle" className="d2d-muted">MIN-SIZE · SLOWER</text>
            <text x="235" y="170" textAnchor="middle" className="d2d-muted">DELAY (FAST ← → SLOW) · ENERGY (LOW ↓ ↑ HIGH)</text>
          </>
        )}
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 460 196" className="diagram-2d-svg" aria-label="2D CMOS schematic diagram">
      {/* Power Rail VDD */}
      <g {...spotProps('vdd', 'Power Rail VDD')}>
        <rect x="64" y="16" width="332" height="16" rx="4" fill="#3a281d" stroke="#e08a4b" strokeOpacity="0.7" />
        <text x="230" y="28" textAnchor="middle" className="d2d-copper">POWER RAIL (VDD · 1.8 V)</text>
      </g>

      <line x1="230" y1="32" x2="230" y2="50" stroke="#e08a4b" strokeWidth="2" />
      <line x1="230" y1="90" x2="230" y2="112" stroke="#4fd1e5" strokeWidth="2" />
      <line x1="230" y1="150" x2="230" y2="164" stroke="#64788e" strokeWidth="2" />

      <line x1="74" y1="70" x2="150" y2="70" stroke="#9eb2c7" strokeWidth="1.6" />
      <line x1="112" y1="70" x2="112" y2="131" stroke="#9eb2c7" strokeWidth="1.6" />
      <line x1="112" y1="131" x2="150" y2="131" stroke="#9eb2c7" strokeWidth="1.6" />
      <text x="58" y="104" textAnchor="middle" className="d2d-title">IN = 0</text>

      {/* PMOS Pull-Up Block */}
      <g {...spotProps('pmos', 'Top PMOS Pull-Up Switch')}>
        <rect x="150" y="50" width="160" height="40" rx="7" fill="#1d2f3c" stroke="#4fd1e5" strokeWidth="1.5" />
        <text x="230" y="68" textAnchor="middle" className="d2d-title">TOP PMOS (Wp)</text>
        <text x="230" y="82" textAnchor="middle" className="d2d-jade">
          {variant === 'skew'
            ? 'PULL-UP NETWORK'
            : variant === 'nand_nor'
              ? 'UPPER PMOS NETWORK'
              : 'PULL-UP TO POWER'}
        </text>
      </g>

      {/* Output Node */}
      <g {...spotProps('output', 'Output Node')}>
        <line x1="230" y1="101" x2="342" y2="101" stroke="#e08a4b" strokeWidth="2.2" />
        <rect x="342" y="84" width="90" height="34" rx="7" fill="#2c221b" stroke="#e08a4b" strokeWidth="1.4" />
        <text x="387" y="100" textAnchor="middle" className="d2d-copper">OUT = 1</text>
        <text x="387" y="112" textAnchor="middle" className="d2d-muted">
          {variant === 'fanout' ? '80 fF LOAD' : '1.80 V'}
        </text>
      </g>

      {/* NMOS Pull-Down Block */}
      <g {...spotProps('nmos', 'Bottom NMOS Pull-Down Switch')}>
        <rect x="150" y="112" width="160" height="38" rx="7" fill="#141c26" stroke="#394b60" strokeWidth="1.3" />
        <text x="230" y="129" textAnchor="middle" className="d2d-title">BOTTOM NMOS (Wn)</text>
        <text x="230" y="143" textAnchor="middle" className="d2d-muted">
          {variant === 'nand_nor' ? 'LOWER NMOS NETWORK' : 'PULL-DOWN TO GROUND'}
        </text>
      </g>

      {/* Ground Rail */}
      <g {...spotProps('gnd', 'Ground Rail GND')}>
        <rect x="64" y="164" width="332" height="16" rx="4" fill="#161f2a" stroke="#475b73" />
        <text x="230" y="176" textAnchor="middle" className="d2d-muted">GROUND RAIL (GND · 0.0 V)</text>
      </g>
    </svg>
  );
}

/* ==================== 3. SKY130A 2D MASK LAYOUT GRID ==================== */
function MaskDiagram2D({ variant, spotProps }) {
  const isEndcapBug = variant === 'endcap_bug';
  const isLatchup = variant === 'latchup_bug';
  const isShort = variant === 'lvs_short';
  const isNand = variant === 'nand_shared';

  return (
    <svg viewBox="0 0 460 196" className="diagram-2d-svg" aria-label="2D SkyWater 130nm mask layout diagram">
      <rect x="24" y="14" width="412" height="168" rx="8" fill="#10151d" stroke="#283546" />

      {/* N-Well Tub */}
      <g {...spotProps('nwell', 'N-Well Isolation Tub')}>
        <rect x="40" y="24" width="380" height="72" rx="6" fill="#132b36" stroke="#4fd1e5" strokeOpacity="0.45" strokeDasharray="5 3" />
      </g>

      {/* Top VDD Rail (spans to x=368 so LVS short at x=336 physically connects VDD to GND!) */}
      <rect x="46" y="28" width="322" height="12" rx="2" fill="#e08a4b" fillOpacity="0.86" />
      <text x="64" y="37" className="d2d-dark-lbl">VDD</text>

      {/* N-Well Label placed cleanly in open right bay — zero collision with VDD or short bar */}
      <text x="394" y="42" textAnchor="middle" className="d2d-accent">N-WELL</text>

      {/* Bottom GND Rail */}
      <rect x="46" y="158" width="322" height="12" rx="2" fill="#6f87a0" fillOpacity="0.86" />
      <text x="64" y="167" className="d2d-dark-lbl">GND</text>

      {/* Top N-Tap */}
      <g {...spotProps('ntap', 'Top N-Well Anchor Tap')}>
        <rect
          x="56"
          y="48"
          width="52"
          height="28"
          rx="4"
          fill={isLatchup ? '#3b2019' : '#263a2f'}
          stroke={isLatchup ? '#f59e42' : '#3ec99a'}
          strokeDasharray={isLatchup ? '4 3' : undefined}
          strokeWidth={isLatchup ? '2' : '1.2'}
        />
        <text x="82" y="66" textAnchor="middle" className={isLatchup ? 'd2d-amber' : 'd2d-jade'}>
          {isLatchup ? 'NO TAP!' : 'N-TAP'}
        </text>
      </g>

      {/* P+ Active Island — label offset cleanly right of Poly stripe */}
      <g {...spotProps('pdiff', 'P+ Active Island')}>
        <rect x="134" y="50" width={isNand ? 186 : 168} height="34" rx="4" fill="#3a2820" stroke="#e08a4b" strokeWidth="1.2" />
        <text x={isNand ? 284 : 254} y="71" textAnchor="middle" className="d2d-copper">
          {isNand ? 'SHARED P+' : 'P+ (PMOS)'}
        </text>
      </g>

      {/* N+ Active Island — label offset cleanly right of Poly stripe */}
      <g {...spotProps('ndiff', 'N+ Active Island')}>
        <rect x="134" y="114" width={isNand ? 186 : 168} height="34" rx="4" fill="#183440" stroke="#4fd1e5" strokeWidth="1.2" />
        <text x={isNand ? 284 : 254} y="135" textAnchor="middle" className="d2d-accent">
          {isNand ? 'SHARED N+' : 'N+ (NMOS)'}
        </text>
      </g>

      {/* Bottom P-Tap */}
      <g {...spotProps('ptap', 'Bottom Substrate Anchor Tap')}>
        <rect x="56" y="120" width="52" height="28" rx="4" fill="#263a2f" stroke="#3ec99a" strokeWidth="1.2" />
        <text x="82" y="138" textAnchor="middle" className="d2d-jade">P-TAP</text>
      </g>

      {/* Poly Gate Stripes + Endcap Hotspot */}
      <g {...spotProps('poly_endcap', 'Poly Gate Overhang Endcap')}>
        <rect
          x="174"
          y={isEndcapBug ? 51 : 40}
          width="22"
          height={isEndcapBug ? 97 : 118}
          rx="3"
          fill="#c44b52"
          fillOpacity="0.86"
          stroke={isEndcapBug ? '#f59e42' : '#ff8a90'}
          strokeWidth={isEndcapBug ? '2' : '1'}
        />
        {isNand && (
          <rect x="218" y="40" width="22" height="118" rx="3" fill="#c44b52" fillOpacity="0.86" stroke="#ff8a90" />
        )}
        <text x="185" y="102" textAnchor="middle" className="d2d-mono-bright">P</text>
        {isEndcapBug && (
          <>
            <circle cx="185" cy="51" r="10" fill="none" stroke="#f59e42" strokeWidth="2" strokeDasharray="3 2" />
            <text x="250" y="47" className="d2d-amber">CLIPPED EDGE!</text>
          </>
        )}
      </g>

      {/* Stray Metal Short (LVS bug) — physically touching VDD (y=28) down to GND (y=170) */}
      {isShort && (
        <g {...spotProps('metal_short', 'Stray VDD-GND Copper Short')}>
          <rect x="332" y="28" width="22" height="142" rx="3" fill="#f26d5b" fillOpacity="0.9" stroke="#ffd2cb" strokeWidth="1.6" />
          <text x="394" y="114" textAnchor="middle" className="d2d-amber">VDD–GND</text>
          <text x="394" y="126" textAnchor="middle" className="d2d-amber">SHORT!</text>
        </g>
      )}
    </svg>
  );
}

/* ==================== 4. RTL & GTKWAVE VCD 2D ==================== */
function RtlDiagram2D({ variant, spotProps }) {
  const isDepth = variant === 'depth_opt';
  const isWave = variant === 'dff_clk' || variant === 'tb_bug' || variant === 'vcd_trace';

  if (isDepth) {
    return (
      <svg viewBox="0 0 460 196" className="diagram-2d-svg" aria-label="2D RTL logic depth optimization diagram">
        <rect x="22" y="14" width="416" height="168" rx="8" fill="#10151d" stroke="#283546" />
        <g {...spotProps('deep_chain', 'Slow 4-Gate Logic Chain')}>
          <rect x="42" y="34" width="376" height="56" rx="7" fill="#2c1d18" stroke="#f59e42" strokeWidth="1.4" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <rect x={60 + i * 86} y="47" width="60" height="30" rx="5" fill="#1e2937" stroke="#f59e42" strokeOpacity="0.7" />
              <text x={90 + i * 86} y="66" textAnchor="middle" className="d2d-mono-bright">G{i + 1}</text>
              {i < 3 && <line x1={120 + i * 86} y1="62" x2={146 + i * 86} y2="62" stroke="#f59e42" strokeWidth="1.6" />}
            </g>
          ))}
          <text x="230" y="28" textAnchor="middle" className="d2d-amber">PATH A · 4 STAGES DEEP</text>
        </g>

        <g {...spotProps('gate_xor', 'Optimized 1-Stage Gate')}>
          <rect x="128" y="114" width="204" height="46" rx="7" fill="#152b27" stroke="#3ec99a" strokeWidth="1.5" />
          <text x="230" y="135" textAnchor="middle" className="d2d-jade">PATH B · 1 STAGE (EQUIV.)</text>
          <text x="230" y="150" textAnchor="middle" className="d2d-muted">100% IDENTICAL TRUTH TABLE</text>
        </g>
      </svg>
    );
  }

  if (isWave) {
    const isBug = variant === 'tb_bug';
    return (
      <svg viewBox="0 0 460 196" className="diagram-2d-svg" aria-label="2D GTKWave VCD timing waveform">
        <rect x="20" y="14" width="420" height="168" rx="8" fill="#0d1219" stroke="#283546" />
        <text x="36" y="54" className="d2d-copper">CLK</text>
        <text x="36" y="102" className="d2d-accent">D / IN</text>
        <text x="36" y="150" className="d2d-jade">{isBug ? 'OUT' : 'Q OUT'}</text>

        <path
          d="M84 62 L134 62 L134 36 L194 36 L194 62 L254 62 L254 36 L314 36 L314 62 L374 62 L374 36 L422 36"
          fill="none"
          stroke="#e08a4b"
          strokeWidth="2.2"
        />

        <g {...spotProps('clk_edge', 'Rising Clock Edge')}>
          <rect x="118" y="28" width="32" height="44" rx="5" fill="#e08a4b" fillOpacity="0.16" stroke="#e08a4b" strokeDasharray="3 2" />
          <text x="134" y="24" textAnchor="middle" className="d2d-copper">↑ EDGE</text>
        </g>

        <path
          d="M84 110 L114 110 L114 86 L284 86 L284 110 L422 110"
          fill="none"
          stroke="#4fd1e5"
          strokeWidth="2.2"
        />

        {/* Q Output Wave with generous invisible hit-area rect */}
        <g {...spotProps('dff_q', 'Captured Output Q')}>
          <rect className="d2d-hit-rect" x="84" y="128" width="338" height="36" rx="4" fill="transparent" />
          <path
            d={isBug ? 'M84 158 L254 158 L254 134 L314 134 L314 158 L422 158' : 'M84 158 L134 158 L134 134 L314 134 L314 158 L422 158'}
            fill="none"
            stroke="#3ec99a"
            strokeWidth="2.2"
          />
        </g>

        {isBug && (
          <g {...spotProps('bug_wave', 'Testbench Mismatch Cycle')}>
            <rect x="134" y="124" width="118" height="44" rx="5" fill="#f26d5b" fillOpacity="0.22" stroke="#f26d5b" strokeWidth="1.8" />
            <text x="193" y="144" textAnchor="middle" className="d2d-amber">EXP 1 · GOT 0</text>
            <text x="193" y="158" textAnchor="middle" className="d2d-amber">MISMATCH!</text>
          </g>
        )}
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 460 196" className="diagram-2d-svg" aria-label="2D RTL synthesized logic diagram">
      <rect x="24" y="14" width="412" height="168" rx="8" fill="#10151d" stroke="#283546" />
      <text x="72" y="72" textAnchor="middle" className="d2d-accent">A = {variant === 'mux2' ? '0' : '1'}</text>
      <text x="72" y="128" textAnchor="middle" className="d2d-accent">B = 1</text>
      {variant === 'mux2' ? (
        <g {...spotProps('gate_xor', 'MUX2 Selector')}>
          <rect x="164" y="46" width="136" height="96" rx="8" fill="#182a38" stroke="#4fd1e5" strokeWidth="1.6" />
          <text x="232" y="88" textAnchor="middle" className="d2d-title">sky130_mux2_1</text>
          <text x="232" y="106" textAnchor="middle" className="d2d-copper">SEL = 1</text>
          <line x1="100" y1="68" x2="164" y2="68" stroke="#4fd1e5" strokeWidth="1.8" />
          <line x1="100" y1="124" x2="164" y2="124" stroke="#4fd1e5" strokeWidth="1.8" />
          <line x1="300" y1="94" x2="368" y2="94" stroke="#3ec99a" strokeWidth="2.2" />
          <text x="394" y="98" textAnchor="middle" className="d2d-jade">Y = ?</text>
        </g>
      ) : (
        <>
          <g {...spotProps('gate_xor', 'XOR Sum Cell')}>
            <rect x="164" y="38" width="132" height="46" rx="7" fill="#182a38" stroke="#4fd1e5" strokeWidth="1.5" />
            <text x="230" y="59" textAnchor="middle" className="d2d-title">xor2_1 (A ^ B)</text>
            <text x="230" y="74" textAnchor="middle" className="d2d-muted">SUM</text>
          </g>
          <g {...spotProps('gate_and', 'AND Carry Cell')}>
            <rect x="164" y="110" width="132" height="46" rx="7" fill="#222a1e" stroke="#3ec99a" strokeWidth="1.5" />
            <text x="230" y="131" textAnchor="middle" className="d2d-title">and2_1 (A &amp; B)</text>
            <text x="230" y="146" textAnchor="middle" className="d2d-muted">CARRY</text>
          </g>
          <line x1="98" y1="68" x2="164" y2="56" stroke="#4fd1e5" strokeWidth="1.6" />
          <line x1="98" y1="124" x2="164" y2="136" stroke="#4fd1e5" strokeWidth="1.6" />
          <line x1="296" y1="61" x2="368" y2="61" stroke="#4fd1e5" strokeWidth="1.8" />
          <line x1="296" y1="133" x2="368" y2="133" stroke="#3ec99a" strokeWidth="1.8" />
          <text x="396" y="65" textAnchor="middle" className="d2d-title">SUM?</text>
          <text x="396" y="137" textAnchor="middle" className="d2d-jade">CARRY?</text>
        </>
      )}
    </svg>
  );
}

/* ==================== 5. STATIC TIMING ANALYSIS (STA) 2D ==================== */
function TimingDiagram2D({ variant, spotProps }) {
  const isHold = variant === 'hold_fail';
  const isSkew = variant === 'useful_skew';
  const isJitter = variant === 'jitter';

  if (isJitter) {
    return (
      <svg viewBox="0 0 460 196" className="diagram-2d-svg" aria-label="2D Clock Jitter waveform uncertainty band">
        <rect x="18" y="14" width="424" height="168" rx="8" fill="#0d1219" stroke="#283546" />
        <text x="36" y="58" className="d2d-copper">CLK</text>
        <text x="36" y="118" className="d2d-accent">DATA</text>

        {/* Launch clock edge + Capture clock edge with shaded ±90 ps Jitter uncertainty band */}
        <path d="M84 68 L128 68 L128 38 L228 38 L228 68 L342 68 L342 38 L422 38" fill="none" stroke="#e08a4b" strokeWidth="2.2" />
        <g {...spotProps('jitter_zone', 'Clock Uncertainty Band')}>
          <rect x="310" y="28" width="64" height="114" rx="4" fill="#f59e42" fillOpacity="0.16" stroke="#f59e42" strokeDasharray="4 3" strokeWidth="1.5" />
          <text x="342" y="24" textAnchor="middle" className="d2d-amber">JITTER ±90 ps</text>
        </g>

        {/* Data arrival wave racing toward shaded uncertainty zone */}
        <path d="M84 126 L136 126 L160 100 L316 100 L330 126 L422 126" fill="none" stroke="#4fd1e5" strokeWidth="2.2" />
        <text x="226" y="116" textAnchor="middle" className="d2d-accent">DATA ARRIVAL WAVE</text>
        <text x="230" y="166" textAnchor="middle" className="d2d-muted">
          CAPTURE CLOCK EDGE CAN ARRIVE EARLY OR LATE INSIDE ±90 ps BAND
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 460 196" className="diagram-2d-svg" aria-label="2D Static Timing Analysis path diagram">
      <rect x="18" y="14" width="424" height="168" rx="8" fill="#10151d" stroke="#283546" />

      {/* Top Clock Spine + Serpentine Skew Detour Coil */}
      <line x1="60" y1="48" x2="274" y2="48" stroke="#e08a4b" strokeWidth="2.2" />
      <line x1="60" y1="48" x2="60" y2="96" stroke="#e08a4b" strokeWidth="1.8" />
      <g {...spotProps('skew_coil', 'Clock Skew Detour Coil')}>
        <rect
          x="274"
          y="32"
          width="94"
          height="32"
          rx="6"
          fill={isSkew ? '#332615' : '#18202b'}
          stroke={isSkew ? '#f59e42' : '#e08a4b'}
          strokeWidth={isSkew ? '1.8' : '1.2'}
        />
        <path
          d="M284 48 L294 39 L304 57 L314 39 L324 57 L334 39 L344 57 L356 48"
          fill="none"
          stroke="#f59e42"
          strokeWidth="2"
        />
        <text x="321" y="27" textAnchor="middle" className="d2d-copper">DETOUR COIL (+SKEW)</text>
      </g>
      <line x1="368" y1="48" x2="396" y2="48" stroke="#e08a4b" strokeWidth="2.2" />
      <line x1="396" y1="48" x2="396" y2="96" stroke="#e08a4b" strokeWidth="1.8" />

      {/* Launch FF */}
      <g {...spotProps('ff_launch', 'Launch Flip-Flop')}>
        <rect x="32" y="96" width="56" height="48" rx="6" fill="#192836" stroke="#4fd1e5" strokeWidth="1.5" />
        <text x="60" y="118" textAnchor="middle" className="d2d-title">FF_L</text>
        <text x="60" y="132" textAnchor="middle" className="d2d-muted">LAUNCH</text>
      </g>

      {/* Data Combinational Gates G1-G4 */}
      <g {...spotProps('logic_chain', 'Logic Gates G1–G4')}>
        <line x1="88" y1="120" x2="294" y2="120" stroke="#4fd1e5" strokeWidth="2" />
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <rect x={98 + i * 48} y="104" width="38" height="32" rx="5" fill="#182734" stroke="#4fd1e5" strokeOpacity="0.7" />
            <text x={117 + i * 48} y="124" textAnchor="middle" className="d2d-mono-bright">G{i + 1}</text>
          </g>
        ))}
      </g>

      {/* Hold Buffer Slot */}
      <g {...spotProps('hold_pad', 'Hold Delay Pad Slot')}>
        <rect
          x="296"
          y="102"
          width="56"
          height="36"
          rx="6"
          fill={isHold ? '#382018' : '#15202b'}
          stroke={isHold ? '#f59e42' : '#4a6078'}
          strokeDasharray="4 3"
          strokeWidth={isHold ? '2' : '1.2'}
        />
        <text x="324" y="118" textAnchor="middle" className={isHold ? 'd2d-amber' : 'd2d-muted'}>DELAY</text>
        <text x="324" y="131" textAnchor="middle" className={isHold ? 'd2d-amber' : 'd2d-muted'}>PAD</text>
      </g>
      <line x1="352" y1="120" x2="368" y2="120" stroke="#4fd1e5" strokeWidth="2" />

      {/* Capture FF */}
      <g {...spotProps('ff_capture', 'Capture Flip-Flop')}>
        <rect
          x="368"
          y="96"
          width="56"
          height="48"
          rx="6"
          fill={isHold ? '#361e19' : '#192836'}
          stroke={isHold ? '#f26d5b' : '#3ec99a'}
          strokeWidth="1.6"
        />
        <text x="396" y="118" textAnchor="middle" className="d2d-title">FF_C</text>
        <text x="396" y="132" textAnchor="middle" className={isHold ? 'd2d-amber' : 'd2d-jade'}>CAPTURE</text>
      </g>

      <g {...spotProps('jitter_zone', 'Timing Status Bar')}>
        <rect x="32" y="154" width="392" height="20" rx="4" fill="#151d28" stroke="#2c3b4f" />
        <text x="230" y="168" textAnchor="middle" className={isHold || variant === 'setup_fail' ? 'd2d-amber' : 'd2d-accent'}>
          {isHold
            ? 'COLD −40°C · FAST DATA CRASHES EARLY (HOLD VIOLATION)'
            : variant === 'setup_fail'
              ? 'HOT 100°C · DATA ARRIVES 120 ps LATE (SETUP SLACK −120 ps)'
              : isSkew
                ? 'CAPTURE CLOCK PATH · TIGHT SETUP DEADLINE'
                : 'MULTI-CORNER SIGN-OFF · HOT 100°C + COLD −40°C'}
        </text>
      </g>
    </svg>
  );
}

/* ==================== 6. 6T SRAM BITCELL & BUTTERFLY 2D ==================== */
function SramDiagram2D({ variant, spotProps }) {
  const isRead = variant === 'read_upset';
  const isWrite = variant === 'write_fail';

  if (variant === 'ss_corner') {
    return (
      <svg viewBox="0 0 460 196" className="diagram-2d-svg" aria-label="2D 6T SRAM Butterfly SNM stability curve">
        <rect x="24" y="14" width="412" height="168" rx="8" fill="#0d1219" stroke="#283546" />
        {/* Axes */}
        <line x1="146" y1="154" x2="314" y2="154" stroke="#475b73" strokeWidth="1.2" />
        <line x1="146" y1="30" x2="146" y2="154" stroke="#475b73" strokeWidth="1.2" />

        {/* Nominal 1.80V Butterfly Eye (dashed outer reference) */}
        <path d="M148 38 L216 40 C228 44 232 142 246 150 L310 152" fill="none" stroke="#5b738c" strokeDasharray="4 3" strokeWidth="1.4" />
        <path d="M148 152 L152 104 C156 90 296 86 306 72 L310 38" fill="none" stroke="#5b738c" strokeDasharray="4 3" strokeWidth="1.4" />

        {/* Shrunken 1.60V Hot SS Butterfly Eye */}
        <path d="M148 54 L204 56 C218 62 224 134 238 144 L294 146" fill="none" stroke="#4fd1e5" strokeWidth="2.3" />
        <path d="M148 146 L154 114 C160 100 278 96 288 82 L294 54" fill="none" stroke="#e08a4b" strokeWidth="2.3" />

        {/* Inscribed SNM Square inside the shrunken upper-left eye */}
        <rect x="166" y="66" width="32" height="32" fill="#3ec99a" fillOpacity="0.22" stroke="#3ec99a" strokeWidth="1.8" />
        <text x="104" y="84" textAnchor="end" className="d2d-jade">SNM SQUARE</text>
        <line x1="110" y1="81" x2="164" y2="81" stroke="#3ec99a" strokeOpacity="0.6" strokeDasharray="2 2" />

        <text x="330" y="64" className="d2d-muted">1.80 V TT (WIDE)</text>
        <text x="330" y="84" className="d2d-amber">1.60 V HOT SS</text>
        <text x="330" y="98" className="d2d-amber">(SHRUNKEN EYE)</text>
        <text x="230" y="172" textAnchor="middle" className="d2d-muted">
          6T SRAM BUTTERFLY CURVE · V(Q) vs V(Q̄) AT Vmin = 1.60 V
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 460 196" className="diagram-2d-svg" aria-label="2D 6T SRAM bitcell schematic diagram">
      <rect x="20" y="14" width="420" height="168" rx="8" fill="#10151d" stroke="#283546" />

      {/* Wordline */}
      <g {...spotProps('wordline', 'Wordline Access Control')}>
        <rect x="64" y="24" width="332" height="18" rx="4" fill="#1b2d3b" stroke="#4fd1e5" strokeOpacity="0.65" />
        <text x="230" y="36" textAnchor="middle" className="d2d-accent">
          WORDLINE (WL · {variant === 'hold_eye' ? '0V SEALED' : '1.8V DOORS OPEN'})
        </text>
      </g>

      {/* Bitlines Left & Right */}
      <g {...spotProps('bitlines', 'Left & Right Bitlines')}>
        <rect x="34" y="48" width="22" height="118" rx="4" fill="#322419" stroke="#e08a4b" />
        <text x="45" y="110" textAnchor="middle" className="d2d-copper">BL</text>
        <rect x="404" y="48" width="22" height="118" rx="4" fill="#322419" stroke="#e08a4b" />
        <text x="415" y="110" textAnchor="middle" className="d2d-copper">BLB</text>
      </g>

      {/* Access Door M5 */}
      <g {...spotProps('access_m5', 'Access Door M5')}>
        <rect x="74" y="88" width="54" height="34" rx="5" fill="#1a2c3b" stroke="#4fd1e5" strokeWidth="1.3" />
        <text x="101" y="109" textAnchor="middle" className="d2d-mono-bright">M5 AX</text>
      </g>
      <rect x="332" y="88" width="54" height="34" rx="5" fill="#1a2c3b" stroke="#4fd1e5" strokeOpacity="0.6" />
      <text x="359" y="109" textAnchor="middle" className="d2d-muted">M6 AX</text>

      {/* Left Pull-Up M2 (equal clean visual weight so learner diagnoses M1 vs M2!) */}
      <g {...spotProps('pullup_m2', 'Top Pull-Up PMOS M2')}>
        <rect x="152" y="54" width="70" height="34" rx="5" fill="#25211c" stroke="#e08a4b" strokeWidth="1.4" />
        <text x="187" y="70" textAnchor="middle" className="d2d-copper">M2 PU</text>
        <text x="187" y="82" textAnchor="middle" className="d2d-muted">PMOS (PR)</text>
      </g>

      {/* Right Pull-Up M4 */}
      <rect x="238" y="54" width="70" height="34" rx="5" fill="#201d19" stroke="#856042" />
      <text x="273" y="75" textAnchor="middle" className="d2d-muted">M4 PU</text>

      {/* Storage Node Q */}
      <g {...spotProps('node_q', 'Storage Node Q')}>
        <circle cx="144" cy="105" r="13" fill="#162936" stroke="#4fd1e5" strokeWidth="1.5" />
        <text x="144" y="109" textAnchor="middle" className="d2d-title">Q</text>
      </g>
      <circle cx="316" cy="105" r="13" fill="#2c2218" stroke="#e08a4b" strokeWidth="1.4" />
      <text x="316" y="109" textAnchor="middle" className="d2d-copper">Q̄</text>

      {/* Left Pull-Down M1 */}
      <g {...spotProps('pulldown_m1', 'Bottom Pull-Down NMOS M1')}>
        <rect x="152" y="124" width="70" height="36" rx="5" fill="#142632" stroke="#4fd1e5" strokeWidth="1.4" />
        <text x="187" y="140" textAnchor="middle" className="d2d-accent">M1 PD</text>
        <text x="187" y="153" textAnchor="middle" className="d2d-muted">NMOS (CR)</text>
      </g>

      {/* Right Pull-Down M3 */}
      <rect x="238" y="124" width="70" height="36" rx="5" fill="#131e28" stroke="#3c5166" />
      <text x="273" y="146" textAnchor="middle" className="d2d-muted">M3 PD</text>

      <line x1="156" y1="105" x2="302" y2="105" stroke="#3ec99a" strokeOpacity="0.45" strokeDasharray="3 3" />
      <text x="230" y="176" textAnchor="middle" className={isRead || isWrite ? 'd2d-amber' : 'd2d-muted'}>
        {isRead
          ? 'READ MODE: BITLINE CURRENT BUMPING STORED 0 AT NODE Q'
          : isWrite
            ? 'WRITE MODE: BITLINE TRYING TO OVERWRITE STORED 1 → 0'
            : '6T CROSS-COUPLED LATCH · BUTTERFLY SNM STABILITY'}
      </text>
    </svg>
  );
}

/* ==================== 7. FULL DIE 5-LAYER STACK 2D ==================== */
function DieDiagram2D({ variant, spotProps }) {
  const isThermal = variant === 'thermal';
  const isIr = variant === 'ir_drop' || variant === 'em_wear';

  return (
    <svg viewBox="0 0 460 196" className="diagram-2d-svg" aria-label="2D 5-layer processor die stack diagram">
      <rect x="20" y="14" width="420" height="168" rx="8" fill="#10151d" stroke="#283546" />

      {/* Bond Wires with generous invisible hit-target */}
      <g {...spotProps('bond_wire', 'Gold Package Bond Wires')}>
        <rect className="d2d-hit-rect" x="30" y="24" width="44" height="44" fill="transparent" />
        <rect className="d2d-hit-rect" x="386" y="24" width="44" height="44" fill="transparent" />
        <path d="M54 58 Q 36 30 74 36" fill="none" stroke="#e08a4b" strokeWidth="2" />
        <path d="M406 58 Q 424 30 386 36" fill="none" stroke="#e08a4b" strokeWidth="2" />
      </g>

      {/* M5 Top Power Superhighway */}
      <g {...spotProps('m5_pdn', 'Top Metal 5 Power Grid (M5)')}>
        <rect
          x="74"
          y="28"
          width="312"
          height="26"
          rx="5"
          fill={isIr ? '#3a2219' : '#342419'}
          stroke={isIr ? '#f59e42' : '#e08a4b'}
          strokeWidth="1.7"
        />
        <text x="230" y="45" textAnchor="middle" className="d2d-copper">
          M5 · THICK GLOBAL POWER GRID ({isIr ? 'REINFORCE 2× PDN' : 'LOW-R TRUNK'})
        </text>
      </g>

      {/* Clock H-Tree M3-M4 */}
      <g {...spotProps('htree_clk', 'M3–M4 Clock H-Tree')}>
        <rect x="86" y="64" width="288" height="22" rx="4" fill="#172a36" stroke="#4fd1e5" strokeOpacity="0.65" />
        <text x="230" y="79" textAnchor="middle" className="d2d-accent">M3–M4 · CLOCK H-TREE &amp; REGIONAL BUSES</text>
      </g>

      {/* Local M1-M2 */}
      <g {...spotProps('m1_local', 'M1–M2 Local Cell Wiring')}>
        <rect x="98" y="96" width="264" height="18" rx="4" fill="#17222e" stroke="#4c647c" />
        <text x="230" y="109" textAnchor="middle" className="d2d-muted">M1–M2 · DENSE LOCAL CELL ROUTING</text>
      </g>

      {/* Active Silicon Cores */}
      <g {...spotProps('silicon_cores', 'Active Silicon Transistor Cores')}>
        <rect
          x="74"
          y="124"
          width="312"
          height="32"
          rx="5"
          fill={isThermal ? '#392019' : '#13262d'}
          stroke={isThermal ? '#f26d5b' : '#3ec99a'}
          strokeWidth="1.4"
        />
        <text x="230" y="144" textAnchor="middle" className={isThermal ? 'd2d-amber' : 'd2d-jade'}>
          {isThermal ? 'ACTIVE SILICON · P = α · C · V² · f' : 'SKY130A ACTIVE SILICON CORES & L1 SRAM'}
        </text>
      </g>

      <text x="230" y="173" textAnchor="middle" className="d2d-muted">
        {variant === 'em_wear'
          ? 'ELECTROMIGRATION LIMIT ≤ 1.80 mA/µm'
          : variant === 'tapeout'
            ? 'OPENLANE 2 → FOUNDRY MASK TAPEOUT'
            : 'PROJECT AURORA-130 · 5-LAYER COPPER STACK'}
      </text>
    </svg>
  );
}
