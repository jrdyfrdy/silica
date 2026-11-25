# SILICA — 14-Day SkyWater 130nm (`sky130`) Interactive 3D VLSI Studio

A photorealistic WebGL VLSI workbench and **14-day, 28-lab career-ready silicon engineering bootcamp** built around real **SkyWater 130nm (`sky130A` / `sky130_fd_sc_hd`)** design rules, live EDA code/reports, and exportable industry files — while keeping >90% of your screen dedicated to an uncluttered, studio-lit 3D silicon stage.

## 14-Day End-to-End Curriculum (7 Modules · 28 Sign-Off Labs)
1. **Days 1–2 · `sky130` Device Physics & Sizing** (`01 Device`): Live 3D `W/L` geometry morphing (`420–2400 nm` width, `150–600 nm` gate length), pinch-off saturation, electron/hole mobility ratio ($\mu_n / \mu_p \approx 2.57\times$), `TT / SS 100°C / FF -40°C` PVT corners, and exportable `ngspice` `.spice` decks.
2. **Days 3–4 · CMOS Standard Cells & Power** (`02 CMOS`): Physical 3D `W_p / W_n` sizing, rise/fall skew balancing, NAND vs NOR series-stack logical effort, heavy fanout delay, and `0.2×` slow-motion capacitive switching bursts.
3. **Days 5–6 · `sky130A` Mask Layout & DRC** (`03 Layout`): Deep-UV photolithography with hovering quartz reticle and volumetric exposure beam, real `sky130A` layers (`nwell`, `tap`, `pdiff`, `ndiff`, `poly`, `licon`, `met1`), `poly.8` gate endcap checks, and fixing **CMOS Latch-Up** (`tap.latchup`).
4. **Days 7–8 · LVS Sign-Off & RC Parasitics** (`03 Layout`): Layout-vs-Schematic topology matching against golden cells (`INV`, `NAND2`, `SRAM 4T`), parasitic $R_{\text{poly}}$ / $R_{\text{met1}}$ / $C_{\text{gate}}$ extraction, and exportable **Magic VLSI (`.mag`)** files (`tech sky130A`).
5. **Days 9–10 · Verilog RTL & Synthesis** (`04 RTL`): Live editable synthesizable Verilog (`assign`, bitwise logic, muxes, `always @(posedge clk)` D-Flip-Flops) compiling instantaneously into 3D `sky130_fd_sc_hd` standard-cell rows (`xor2_1`, `and2_1`, `mux2_1`, `dfxtp_1`) with logic-depth optimization and `.v` export.
6. **Days 11–12 · Static Timing Analysis** (`05 Timing`): Real-time 3D race between Launch Data Wave and Capture Clock Edge across `FF_launch → U1..U4 → FF_capture`, per-stage gate drive sizing (`×1 / ×2 / ×4`), `dlygate4sd3_1` hold-fix buffers, multi-corner sign-off (`SS 100°C` Setup + `FF -40°C` Hold), OpenSTA `report_checks`, and `.sdc` export.
7. **Days 13–14 · Physical Design, IR Drop & Tapeout** (`06 Tapeout`): Ceramic BGA package with 48 gold bond wires, 5-layer explodable copper interconnect stack, Clock H-Tree waves, reinforced `met5` PDN **IR Voltage Drop** closure (`≤ 60 mV`), thermal $P = \alpha C V^2 f$ envelope, and exportable **OpenLane 2 `config.json`** for real SkyWater 130nm / Tiny Tapeout fabrication.

## Local Development
```bash
npm install
npm run dev
```

## Deploy & Share Anywhere
Built as a pure static Vite bundle (`base: './'`) preconfigured for **Vercel** (`vercel.json`), **Netlify** (`netlify.toml`), and **GitHub Pages** (`.github/workflows/deploy-pages.yml`). Progress is saved persistently across days in `localStorage`, and clicking **Share** copies a live URL snapshot of your exact build and 3D camera angle.
