# SILICA — Interactive 3D VLSI & Silicon Studio

An interactive, photorealistic WebGL VLSI learning simulator that guides you from a single doped MOSFET up through CMOS logic gates, deep-UV photolithography mask fabrication, and a live exploded multi-layer processor die.

## Highlights
- **01 · The MOSFET**: Studio-lit 3D transistor on a thin-film iridescent silicon wafer pedestal. Sweep Gate and Drain voltages to watch electric fields, real-time GLSL depletion/inversion pinch-off, and volumetric electron/hole carrier streams.
- **02 · CMOS Logic**: Switch live 3D Inverter, NAND2, and NOR2 dual-well cells in real time or `0.2×` slow motion to see complementary pull-up/pull-down channels and fleeting capacitive switching pulses (with near-zero static power).
- **03 · Mask & Fab**: Paint real silicon layers (`N-Well`, `P+/N+ Active`, `Polysilicon`, `Via`, `Metal 1`) with live DRC & automatic transistor extraction, then watch a 6-stage photolithography cleanroom sequence — including a hovering quartz photomask reticle and volumetric UV exposure beam — build and power up your exact design.
- **04 · Processor Die**: Peel apart a ceramic BGA processor package with gold bond wires, a brushed nickel heat spreader, 5-layer copper interconnect stacks, animated clock H-tree waves, and a real-time $P = \alpha C V^2 f$ thermal heatmap.
- **3D Cross-Section Slicer**: Cut through any silicon device live with an interactive tomography plane.
- **Shareable URL Snapshots**: Click **Share** to copy a link encoding your exact chapter, circuit parameters, custom mask layout, slice depth, and camera angle.
- **Adaptive Graphics Engine**: Switch between **Balanced**, **High** (HDR bloom), and **Ultra** (4x MSAA + optical lens finish + max carrier density) anytime.

## Local Development
```bash
npm install
npm run dev
```

## Deploy & Share in One Step
SILICA builds to a pure static bundle (`dist/`) with relative paths (`base: './'`) and comes preconfigured for every major static host:

- **Vercel**: Push this folder to GitHub and import into Vercel (`vercel.json` is included), or run `npx vercel --prod`.
- **Netlify**: Drag and drop `dist/` after `npm run build`, or connect the repo (`netlify.toml` is included).
- **GitHub Pages**: Push to `main` and enable **Settings → Pages → GitHub Actions** (`.github/workflows/deploy-pages.yml` deploys automatically).
