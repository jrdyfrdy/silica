# SILICA — 21-Day SkyWater 130nm (`sky130A`) Interactive 3D VLSI Academy

A production-grade, photorealistic WebGL VLSI workbench and **21-day, 42-lab full-stack silicon engineering academy** built around authentic **SkyWater 130nm (`sky130A` / `sky130_fd_sc_hd`)** device physics, Union-Find netlist extraction & topological Graph LVS, live Verilog RTL synthesis with exhaustive testbench verification, OpenSTA multi-corner timing closure, a 3D **6T SRAM Bitcell** with Seevinck Butterfly SNM curves, and exportable industry EDA files — while dedicating >85% of the screen to an uncluttered, studio-lit 3D silicon stage.

## Zero-Knowledge Friendly — Built for Complete Beginners Too
- **8-Step Interactive Spotlight Tour**: Introduces microchips from sand to transistors, walks through every UI panel and control one spotlighted step at a time, and lets first-time users turn on their first 3D MOSFET live mid-tour.
- **Per-Workbench Plain-English Primers**: Every time you visit a new workbench for the first time (or click `?` / `Explain`), a concise card explains the everyday analogy, what the 3D layers represent, and what every button & slider on screen does.
- **Searchable 31-Term Plain-English Glossary (`?`)**: Instant A–Z lookup with everyday analogies for every term from Voltage and NMOS/PMOS to DRC/LVS, OpenSTA, Butterfly SNM, and Electromigration.

## 21-Day End-to-End Curriculum (7 Workbenches · 42 Sign-Off Labs)
1. **Days 1–3 · `sky130` Device Physics & Short-Channel Effects** (`01 Device`): Live 3D `W/L` geometry morphing (`420–2400 nm` width, `150–600 nm` gate length), channel pinch-off, **DIBL** roll-off, thermal **subthreshold slope** (`mV/dec`), `TT / SS 100°C / FF -40°C` PVT corners, multi-curve I–V family + log-scale oscilloscope, and exportable `ngspice` `.spice` decks.
2. **Days 4–6 · CMOS Standard Cells, Noise Margins & EDP** (`02 CMOS`): Physical 3D `W_p / W_n` sizing, rise/fall skew balancing, NAND vs NOR logical effort, heavy fanout upsizing, **Noise Margins (`NM_L / NM_H`)**, **Energy-Delay Product (`EDP`)**, and live RC exponential transient + `I_DD` crowbar oscilloscope.
3. **Days 7–9 · `sky130A` Mask Layout, DRC, Graph LVS & PEX** (`03 Layout`): Deep-UV photolithography with hovering quartz reticle and volumetric exposure beam, real `sky130A` layers (`nwell`, `tap`, `pdiff`, `ndiff`, `poly`, `licon`, `met1`), `poly.8` endcaps, **CMOS Latch-Up** (`tap.latchup`) debugging, a genuine **5-plane Union-Find connectivity extractor & topological Graph LVS engine** with `VDD–GND` short detection, parasitic RC extraction, and exportable extracted `.spice` + **Magic VLSI (`.mag`)** files.
4. **Days 10–12 · Verilog RTL, Exhaustive Testbench & GTKWave VCD** (`04 RTL`): Live editable synthesizable Verilog (`assign`, bitwise logic, muxes, `always @(posedge clk)` D-Flip-Flops) compiling instantaneously into 3D `sky130_fd_sc_hd` standard cells (`xor2_1`, `and2_1`, `mux2_1`, `dfxtp_1`), verified against an **exhaustive golden truth-table & clocked testbench**, live **GTKWave-style VCD waveform**, and Boolean logic-depth optimization.
5. **Days 13–15 · Static Timing Analysis (`OpenSTA` Closure)** (`05 Timing`): Real-time 3D launch-to-capture wave race across `FF_launch → U1..U4 → FF_capture`, surgical area-constrained ECO gate sizing (`×1 / ×2 / ×4`), **3D Clock Skew serpentine coil** (`-150..+240 ps`), **PLL Clock Jitter (`set_clock_uncertainty`)**, fast-path **Hold-violation flash ring** + `dlygate4sd3_1` hold buffers, live Setup/Hold timing diagram, OpenSTA `report_checks`, and `.sdc` export.
6. **Days 16–18 · 6T SRAM Bitcell, Read Disturb & Butterfly SNM** (`06 SRAM`): Photorealistic 3D 6-transistor SRAM bitcell (`M1–M6`) with live physical width morphing for **Cell Ratio (`CR`)** and **Pull-Up Ratio (`PR`)**, cross-coupled `Q`/`Q̄` pillars, coupled KCL equilibrium solver across `HOLD / READ / WRITE` and `TT / SS / FF` corners, **45°-rotated Seevinck Butterfly SNM & inscribed square oscilloscope**, Read Disturb upset visualization, Write contention debugging, and exportable 6T `ngspice` subcircuit.
7. **Days 19–21 · Physical Design, IR Drop, Electromigration & GDSII Tapeout** (`07 Tapeout`): Ceramic BGA package with 48 gold bond wires, 5-layer explodable copper interconnect stack, Clock H-Tree waves, reinforced `met5` PDN **IR Voltage Drop** (`≤ 60 mV`), **Electromigration (`EM ≤ 1.80 mA/µm`)** reliability closure, thermal $P = \alpha C V^2 f$ envelope, 7-gate **Multi-Discipline Foundry Sign-Off Audit**, and exportable **OpenLane 2 `config.json`** for real SkyWater 130nm / Tiny Tapeout fabrication.

## Local Development & Verification
```bash
npm install
npm run dev      # Launch interactive 3D studio
npm test         # Run automated SkyWater 130nm physics, Graph-LVS, RTL & 42-lab verification suite
npm run lint     # Zero-warning Oxlint check
npm run build    # Static production bundle
```

## Deploy & Share Anywhere
Built as a pure static Vite bundle (`base: './'`) preconfigured for **Vercel** (`vercel.json`), **Netlify** (`netlify.toml`), and **GitHub Pages** (`.github/workflows/deploy-pages.yml`). Progress persists across sessions in `localStorage`, and clicking **Share** encodes your exact build, custom mask, SRAM/STA parameters, and 3D camera pose into a shareable `#s=...` link.
