import * as THREE from 'three';
import {
  createBeveledBoxGeometry,
  createCarrierSpriteTexture,
  tagInspectable,
} from '../materials.js';
import { solveTiming } from '../sky130.js';

function createStageCapTexture(title, sub, accentHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#151c26';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 256, 12);

  ctx.fillStyle = '#eef3f8';
  ctx.font = '700 32px "Space Grotesk", sans-serif';
  ctx.fillText(title, 18, 58);

  ctx.fillStyle = '#9aa8b8';
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillText(sub, 18, 96);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class TimingScene {
  constructor(materials, clippingPlanes, quality = 'high') {
    this.group = new THREE.Group();
    this.materials = materials;
    this.clippingPlanes = clippingPlanes;
    this.quality = quality;

    this.state = {
      clockPeriodPs: 1350,
      clockSkewPs: 0,
      drives: [1, 1, 1, 1],
      holdBuffers: 0,
      fastPathMode: false,
      corner: 'ss',
    };
    this.solved = solveTiming(this.state);
    this.cyclePhase = 0;

    this.stageMeshes = [];
    this.holdBufMeshes = [];

    this._buildDatapathHardware();
    this._buildRaceWavePulses();
  }

  _buildDatapathHardware() {
    const m = this.materials;

    // Silicon substrate datapath bar
    const sub = new THREE.Mesh(
      createBeveledBoxGeometry(8.6, 0.56, 4.4, 0.045),
      m.pSubstrate
    );
    sub.position.set(0, 0.28, 0);
    sub.castShadow = true;
    sub.receiveShadow = true;
    tagInspectable(sub, 'staPath');
    this.group.add(sub);

    // Precision anodized base plinth
    const plinth = new THREE.Mesh(
      createBeveledBoxGeometry(8.95, 0.14, 4.75, 0.03),
      m.darkAnodized
    );
    plinth.position.set(0, -0.07, 0);
    this.group.add(plinth);

    // Overhead Brushed Copper Clock Distribution Spine (z = -1.62)
    const clkSpine = new THREE.Mesh(
      createBeveledBoxGeometry(7.2, 0.14, 0.22, 0.02),
      m.copperActive
    );
    clkSpine.position.set(0, 1.38, -1.62);
    clkSpine.castShadow = true;
    tagInspectable(clkSpine, 'pll');
    this.group.add(clkSpine);

    // Clock branches dropping cleanly to FF_launch (-3.45) and FF_capture (+3.45)
    [-3.45, 3.45].forEach((xPos) => {
      const branch = new THREE.Mesh(
        createBeveledBoxGeometry(0.18, 0.14, 1.5, 0.02),
        m.copperActive
      );
      branch.position.set(xPos, 1.38, -0.92);
      branch.castShadow = true;
      tagInspectable(branch, 'pll');
      this.group.add(branch);

      const clkVia = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.09, 0.45, 14),
        m.tungsten
      );
      clkVia.position.set(xPos, 1.15, -0.2);
      this.group.add(clkVia);
    });

    // Launch Flip-Flop (left, x = -3.45)
    const launchTex = createStageCapTexture('FF Launch', 'dfxtp_1', '#4fd1e5');
    const launchTop = new THREE.MeshStandardMaterial({
      map: launchTex,
      metalness: 0.35,
      roughness: 0.28,
      clippingPlanes: this.clippingPlanes,
    });
    const ffSide = m.polysilicon;
    this.ffLaunch = new THREE.Mesh(
      new THREE.BoxGeometry(1.16, 0.72, 1.35),
      [ffSide, ffSide, launchTop, ffSide, ffSide, ffSide]
    );
    this.ffLaunch.position.set(-3.45, 0.92, 0.25);
    this.ffLaunch.castShadow = true;
    this.ffLaunch.receiveShadow = true;
    tagInspectable(this.ffLaunch, 'dffCell');
    this.group.add(this.ffLaunch);

    // Capture Flip-Flop (right, x = +3.45) + Live Timing Sign-Off Status Beacon!
    const capTex = createStageCapTexture('FF Capture', 'dfxtp_1', '#e08a4b');
    const capTop = new THREE.MeshStandardMaterial({
      map: capTex,
      metalness: 0.35,
      roughness: 0.28,
      clippingPlanes: this.clippingPlanes,
    });
    this.ffCapture = new THREE.Mesh(
      new THREE.BoxGeometry(1.16, 0.72, 1.35),
      [ffSide, ffSide, capTop, ffSide, ffSide, ffSide]
    );
    this.ffCapture.position.set(3.45, 0.92, 0.25);
    this.ffCapture.castShadow = true;
    this.ffCapture.receiveShadow = true;
    tagInspectable(this.ffCapture, 'dffCell');
    this.group.add(this.ffCapture);

    this.statusBeaconMat = new THREE.MeshStandardMaterial({
      color: 0x3ec99a,
      emissive: 0x3ec99a,
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.35,
      clippingPlanes: this.clippingPlanes,
    });
    this.statusBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.22, 24),
      this.statusBeaconMat
    );
    this.statusBeacon.position.set(3.45, 1.4, 0.25);
    tagInspectable(this.statusBeacon, 'staPath');
    this.group.add(this.statusBeacon);

    // Continuous brushed copper datapath spine connecting Launch -> U1..U4 -> Capture
    const dataTrack = new THREE.Mesh(
      createBeveledBoxGeometry(6.8, 0.08, 0.22, 0.015),
      m.copper
    );
    dataTrack.position.set(0, 0.84, 0.25);
    dataTrack.receiveShadow = true;
    tagInspectable(dataTrack, 'staPath');
    this.group.add(dataTrack);

    // 4 Independently Sizable Combinational Standard-Cell Gates (U1..U4)
    const stageXs = [-1.95, -0.78, 0.38, 1.54];
    const stageTitles = ['NAND2', 'XOR2', 'MUX2', 'OR2'];

    this.stageMeshes = stageXs.map((x, idx) => {
      const tex = createStageCapTexture(stageTitles[idx], 'x1 · 215ps', '#4fd1e5');
      const topMat = new THREE.MeshStandardMaterial({
        map: tex,
        metalness: 0.38,
        roughness: 0.3,
        clippingPlanes: this.clippingPlanes,
      });
      const sideMat = new THREE.MeshStandardMaterial({
        color: 0x22303f,
        emissive: 0x164452,
        emissiveIntensity: 0.08,
        metalness: 0.58,
        roughness: 0.28,
        clippingPlanes: this.clippingPlanes,
      });
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.52, 0.92),
        [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
      );
      mesh.position.set(x, 0.82, 0.25);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      tagInspectable(mesh, 'staPath');
      this.group.add(mesh);
      return { mesh, topMat, sideMat, title: stageTitles[idx], currentScaleZ: 1.0 };
    });

    // Up to 2 Hold-Fix Delay Buffers (sky130_fd_sc_hd__dlygate4sd3_1) rising between U4 and FF_capture
    [2.32, 2.74].forEach((bx) => {
      const bMat = new THREE.MeshStandardMaterial({
        color: 0x2a454d,
        emissive: 0x3ec99a,
        emissiveIntensity: 0.16,
        metalness: 0.62,
        roughness: 0.26,
        clippingPlanes: this.clippingPlanes,
      });
      const buf = new THREE.Mesh(createBeveledBoxGeometry(0.32, 0.44, 0.98, 0.025), bMat);
      buf.position.set(bx, 0.78, 0.25);
      buf.castShadow = true;
      buf.visible = false;
      tagInspectable(buf, 'holdBuffer');
      this.group.add(buf);
      this.holdBufMeshes.push(buf);
    });
  }

  _buildRaceWavePulses() {
    const spriteTex = createCarrierSpriteTexture();

    // Cyan Launch Data Wave orb racing from FF_launch -> U1..U4 -> FF_capture.D!
    this.dataOrbMat = new THREE.SpriteMaterial({
      map: spriteTex,
      color: 0x5be8ff,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.dataOrb = new THREE.Sprite(this.dataOrbMat);
    this.dataOrb.scale.set(0.95, 0.95, 1);
    this.group.add(this.dataOrb);

    // Warm Copper-Gold Capture Clock Wave racing along the overhead clock spine -> FF_capture.CLK!
    this.clkOrbMat = new THREE.SpriteMaterial({
      map: spriteTex,
      color: 0xf5a858,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.clkOrb = new THREE.Sprite(this.clkOrbMat);
    this.clkOrb.scale.set(0.85, 0.85, 1);
    this.group.add(this.clkOrb);
  }

  _refreshStageTextures() {
    this.solved.stages.forEach((st, idx) => {
      const entry = this.stageMeshes[idx];
      if (!entry) return;
      const accent = st.drive === 4 ? '#e08a4b' : st.drive === 2 ? '#3ec99a' : '#4fd1e5';
      const newTex = createStageCapTexture(entry.title, `x${st.drive} · ${st.delayMaxPs}ps`, accent);
      entry.topMat.map?.dispose();
      entry.topMat.map = newTex;
      entry.topMat.needsUpdate = true;
    });
  }

  setState(timingState) {
    this.state = { ...timingState };
    this.solved = solveTiming(this.state);
    this._refreshStageTextures();

    this.holdBufMeshes.forEach((buf, idx) => {
      buf.visible = idx < (this.state.holdBuffers || 0);
    });
  }

  update(dt, elapsed) {
    // Physical 3D gate sizing morph! Bigger drive (x1 -> x2 -> x4) physically widens the silicon cell in Z!
    const targetScales = { 1: 1.0, 2: 1.48, 4: 2.08 };
    this.stageMeshes.forEach((entry, idx) => {
      const drive = this.state.drives?.[idx] || 1;
      const tgt = targetScales[drive] || 1.0;
      entry.currentScaleZ += (tgt - entry.currentScaleZ) * Math.min(1, dt * 10);
      entry.mesh.scale.z = entry.currentScaleZ;
    });

    // Timing Sign-Off Beacon at FF_capture (Jade = MET, Pulsing Amber-Coral = VIOLATION)
    const met = this.solved.setupMet && this.solved.holdMet;
    const beaconCol = met ? new THREE.Color(0x3ec99a) : new THREE.Color(0xf0783e);
    this.statusBeaconMat.color.lerp(beaconCol, Math.min(1, dt * 8));
    this.statusBeaconMat.emissive.lerp(beaconCol, Math.min(1, dt * 8));
    this.statusBeaconMat.emissiveIntensity = met
      ? 0.45 + 0.12 * Math.sin(elapsed * 3)
      : 0.65 + 0.45 * Math.abs(Math.sin(elapsed * 6.5));

    // Live 3D Race Simulation (1 full clock cycle = 2.6 seconds visual slow-motion)
    const visualCycleSec = 2.6;
    this.cyclePhase = (this.cyclePhase + dt / visualCycleSec) % 1.0;

    // Normalize both Data Arrival and Clock Arrival against a shared visual timeline!
    const timelineMaxPs = Math.max(this.solved.dataArrivalSetupPs, this.solved.dataRequiredSetupPs, 1200) * 1.18;
    const currentSimPs = this.cyclePhase * timelineMaxPs;

    // 1. Cyan Data Wave travels from x = -3.45 (Launch) -> x = +3.45 (Capture) reaching Capture at dataArrivalSetupPs
    const dataFrac = Math.min(1.0, currentSimPs / Math.max(200, this.solved.dataArrivalSetupPs));
    const dataX = -3.45 + dataFrac * 6.9;
    this.dataOrb.position.set(dataX, 1.14, 0.25);
    this.dataOrbMat.color.set(this.solved.setupMet ? 0x5be8ff : 0xff7b42);
    this.dataOrbMat.opacity = dataFrac < 0.99 ? 0.96 : Math.max(0.2, 1 - (currentSimPs - this.solved.dataArrivalSetupPs) / 280);

    // Highlight whichever gate stage the Data Wave is currently traversing!
    this.stageMeshes.forEach((entry) => {
      const dist = Math.abs(entry.mesh.position.x - dataX);
      const glow = dist < 0.65 ? (1 - dist / 0.65) * 0.55 : 0.08;
      entry.sideMat.emissiveIntensity += (glow - entry.sideMat.emissiveIntensity) * Math.min(1, dt * 14);
    });

    // 2. Warm Gold Clock Edge arrives at FF_capture.CLK right at dataRequiredSetupPs!
    const clkArrivalPs = Math.max(250, this.solved.dataRequiredSetupPs);
    const clkWindowStart = Math.max(0, clkArrivalPs - 520);
    const clkFrac = Math.max(0, Math.min(1, (currentSimPs - clkWindowStart) / Math.max(120, clkArrivalPs - clkWindowStart)));
    if (clkFrac < 0.72) {
      const u = clkFrac / 0.72;
      this.clkOrb.position.set(-3.45 + u * 6.9, 1.52, -1.62);
    } else {
      const u = (clkFrac - 0.72) / 0.28;
      this.clkOrb.position.set(3.45, 1.52 - u * 0.22, -1.62 + u * 1.85);
    }
    this.clkOrbMat.opacity = currentSimPs >= clkWindowStart ? 0.96 : 0.15;
  }

  getDefaultCamera() {
    return {
      pos: [5.6, 5.4, 7.6],
      target: [0, 0.85, -0.1],
    };
  }

  dispose() {
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    this.stageMeshes.forEach((e) => {
      e.topMat.map?.dispose();
      e.topMat.dispose();
      e.sideMat.dispose();
    });
    this.statusBeaconMat.dispose();
    this.dataOrbMat.map?.dispose();
    this.dataOrbMat.dispose();
    this.clkOrbMat.dispose();
  }
}
