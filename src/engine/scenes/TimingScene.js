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

function createTimingPillBadge(initialText, initialAccent) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  let lastKey = '';

  const draw = (text, accentHex) => {
    const key = `${text}|${accentHex}`;
    if (key === lastKey) return;
    lastKey = key;

    ctx.clearRect(0, 0, 512, 128);
    ctx.fillStyle = 'rgba(11, 15, 22, 0.88)';
    ctx.strokeStyle = `${accentHex}88`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(18, 18, 476, 92, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(62, 64, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f2f6fa';
    ctx.font = '600 30px "JetBrains Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 92, 66);

    tex.needsUpdate = true;
  };

  draw(initialText, initialAccent);

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.56, 0.39, 1);

  return {
    sprite,
    draw,
    dispose() {
      tex.dispose();
      mat.dispose();
    },
  };
}

const COL_JADE = new THREE.Color(0x3ec99a);
const COL_WARN = new THREE.Color(0xf0783e);
const COL_SKEW_POS = new THREE.Color(0xf2b84b);
const COL_SKEW_NEG = new THREE.Color(0x4fd1e5);
const COL_SKEW_IDLE = new THREE.Color(0xd97336);
const COL_COIL_BASE = new THREE.Color(0xeba166);
const COL_TEMP = new THREE.Color();

export class TimingScene {
  constructor(materials, clippingPlanes, quality = 'high') {
    this.group = new THREE.Group();
    this.materials = materials;
    this.clippingPlanes = clippingPlanes;
    this.quality = quality;

    this.ownedMaterials = [];
    this.ownedTextures = [];
    this.badges = [];

    this.state = {
      clockPeriodPs: 1350,
      clockSkewPs: 0,
      clockJitterPs: 0,
      drives: [1, 1, 1, 1],
      holdBuffers: 0,
      fastPathMode: false,
      corner: 'ss',
    };
    this.solved = solveTiming(this.state);
    this.cyclePhase = 0;
    this.prevCyclePhase = 0;

    this.smoothSkewScaleX = 0.2;
    this.smoothSkewScaleY = 0.94;
    this.holdImpactPulse = 0;

    this.stageMeshes = [];
    this.holdBufMeshes = [];

    this._buildDatapathHardware();
    this._buildClockSkewMeander();
    this._buildHoldViolationRing();
    this._buildRaceWavePulses();
    this._updateBadges();
  }

  _ownMat(mat) {
    this.ownedMaterials.push(mat);
    return mat;
  }

  _ownTex(tex) {
    this.ownedTextures.push(tex);
    return tex;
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

    // Straight reference clock branch dropping cleanly to FF_launch (x = -3.45)
    const launchBranch = new THREE.Mesh(
      createBeveledBoxGeometry(0.18, 0.14, 1.5, 0.02),
      m.copperActive
    );
    launchBranch.position.set(-3.45, 1.38, -0.92);
    launchBranch.castShadow = true;
    tagInspectable(launchBranch, 'pll');
    this.group.add(launchBranch);

    // Capture clock branch entry & exit copper stubs (leaving room for the 3D Skew Serpentine Meander!)
    const capStubRear = new THREE.Mesh(
      createBeveledBoxGeometry(0.18, 0.14, 0.3, 0.02),
      m.copperActive
    );
    capStubRear.position.set(3.45, 1.38, -1.52);
    capStubRear.castShadow = true;
    tagInspectable(capStubRear, 'pll');
    this.group.add(capStubRear);

    const capStubFront = new THREE.Mesh(
      createBeveledBoxGeometry(0.18, 0.14, 0.34, 0.02),
      m.copperActive
    );
    capStubFront.position.set(3.45, 1.38, -0.32);
    capStubFront.castShadow = true;
    tagInspectable(capStubFront, 'pll');
    this.group.add(capStubFront);

    // Tungsten clock contact vias dropping cleanly into FF_launch (-3.45) and FF_capture (+3.45)
    [-3.45, 3.45].forEach((xPos) => {
      const clkVia = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.09, 0.45, 14),
        m.tungsten
      );
      clkVia.position.set(xPos, 1.15, -0.2);
      tagInspectable(clkVia, 'pll');
      this.group.add(clkVia);
    });

    // Launch Flip-Flop (left, x = -3.45)
    const launchTex = this._ownTex(createStageCapTexture('FF Launch', 'dfxtp_1', '#4fd1e5'));
    const launchTop = this._ownMat(
      new THREE.MeshStandardMaterial({
        map: launchTex,
        metalness: 0.35,
        roughness: 0.28,
        clippingPlanes: this.clippingPlanes,
      })
    );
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
    const capTex = this._ownTex(createStageCapTexture('FF Capture', 'dfxtp_1', '#e08a4b'));
    const capTop = this._ownMat(
      new THREE.MeshStandardMaterial({
        map: capTex,
        metalness: 0.35,
        roughness: 0.28,
        clippingPlanes: this.clippingPlanes,
      })
    );
    this.ffCapture = new THREE.Mesh(
      new THREE.BoxGeometry(1.16, 0.72, 1.35),
      [ffSide, ffSide, capTop, ffSide, ffSide, ffSide]
    );
    this.ffCapture.position.set(3.45, 0.92, 0.25);
    this.ffCapture.castShadow = true;
    this.ffCapture.receiveShadow = true;
    tagInspectable(this.ffCapture, 'dffCell');
    this.group.add(this.ffCapture);

    this.statusBeaconMat = this._ownMat(
      new THREE.MeshStandardMaterial({
        color: 0x3ec99a,
        emissive: 0x3ec99a,
        emissiveIntensity: 0.55,
        roughness: 0.22,
        metalness: 0.35,
        clippingPlanes: this.clippingPlanes,
      })
    );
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
      const bMat = this._ownMat(
        new THREE.MeshStandardMaterial({
          color: 0x2a454d,
          emissive: 0x3ec99a,
          emissiveIntensity: 0.16,
          metalness: 0.62,
          roughness: 0.26,
          clippingPlanes: this.clippingPlanes,
        })
      );
      const buf = new THREE.Mesh(createBeveledBoxGeometry(0.32, 0.44, 0.98, 0.025), bMat);
      buf.position.set(bx, 0.78, 0.25);
      buf.castShadow = true;
      buf.visible = false;
      tagInspectable(buf, 'holdBuffer');
      this.group.add(buf);
      this.holdBufMeshes.push(buf);
    });
  }

  /**
   * 3D Clock Skew Serpentine Meander / Buffer Coil mounted on the overhead
   * copper clock branch leading into FF_capture (x = +3.45, z = -0.93).
   * - clockSkewPs > 0: expands & glows warm gold (delayed capture clock)
   * - clockSkewPs < 0: illuminates cool actinic cyan (early capture clock)
   * - clockSkewPs === 0: contracts seamlessly into the brushed copper clock rail
   */
  _buildClockSkewMeander() {
    const m = this.materials;

    // Slim straight center bridge so 0ps skew forms a continuous brushed-copper rail
    const centerTrunk = new THREE.Mesh(
      createBeveledBoxGeometry(0.14, 0.12, 0.96, 0.018),
      m.copperActive
    );
    centerTrunk.position.set(3.45, 1.38, -0.93);
    centerTrunk.castShadow = true;
    tagInspectable(centerTrunk, 'pll');
    this.group.add(centerTrunk);

    this.skewMeanderGroup = new THREE.Group();
    this.skewMeanderGroup.position.set(3.45, 1.38, -0.93);
    this.group.add(this.skewMeanderGroup);

    this.skewCoilMat = this._ownMat(m.copperActive.clone());
    this.skewCoilMat.clippingPlanes = this.clippingPlanes;

    this.skewGlowMat = this._ownMat(
      new THREE.MeshStandardMaterial({
        color: 0xf2b84b,
        emissive: 0xf2b84b,
        emissiveIntensity: 0.08,
        metalness: 0.52,
        roughness: 0.22,
        clippingPlanes: this.clippingPlanes,
      })
    );

    const addSeg = (w, h, d, x, y, z, mat) => {
      const seg = new THREE.Mesh(createBeveledBoxGeometry(w, h, d, 0.015), mat);
      seg.position.set(x, y, z);
      seg.castShadow = true;
      this.skewMeanderGroup.add(seg);
      return seg;
    };

    // Subtle frosted dielectric carrier plate underneath the delay coil
    const carrier = new THREE.Mesh(
      createBeveledBoxGeometry(1.06, 0.04, 0.92, 0.01),
      m.darkAnodized
    );
    carrier.position.set(0, -0.075, 0);
    this.skewMeanderGroup.add(carrier);

    // 5-turn precision serpentine delay meander traces (local x: -0.44 .. +0.44, z: -0.45 .. +0.45)
    // Entry & exit remain anchored at local x = 0 so scale.x expands cleanly outward!
    addSeg(0.1, 0.11, 0.12, 0.0, 0, -0.41, this.skewCoilMat);
    addSeg(0.5, 0.11, 0.095, 0.22, 0, -0.36, this.skewCoilMat);
    addSeg(0.1, 0.11, 0.27, 0.44, 0, -0.27, this.skewCoilMat);
    addSeg(0.96, 0.11, 0.095, 0.0, 0, -0.18, this.skewCoilMat);
    addSeg(0.1, 0.11, 0.27, -0.44, 0, -0.09, this.skewCoilMat);
    addSeg(0.96, 0.11, 0.095, 0.0, 0, 0.0, this.skewCoilMat);
    addSeg(0.1, 0.11, 0.27, 0.44, 0, 0.09, this.skewCoilMat);
    addSeg(0.96, 0.11, 0.095, 0.0, 0, 0.18, this.skewCoilMat);
    addSeg(0.1, 0.11, 0.27, -0.44, 0, 0.27, this.skewCoilMat);
    addSeg(0.5, 0.11, 0.095, -0.22, 0, 0.36, this.skewCoilMat);
    addSeg(0.1, 0.11, 0.12, 0.0, 0, 0.41, this.skewCoilMat);

    // Luminous top micro-trace inlays & miniature clock skew buffer pods
    [-0.18, 0.0, 0.18].forEach((zOff) => {
      addSeg(0.86, 0.035, 0.04, 0, 0.068, zOff, this.skewGlowMat);
    });

    [
      [-0.26, -0.18],
      [0.26, 0.18],
    ].forEach(([bx, bz]) => {
      const pod = new THREE.Mesh(createBeveledBoxGeometry(0.18, 0.12, 0.16, 0.015), m.darkAnodized);
      pod.position.set(bx, 0.075, bz);
      this.skewMeanderGroup.add(pod);

      const led = new THREE.Mesh(createBeveledBoxGeometry(0.11, 0.035, 0.07, 0.006), this.skewGlowMat);
      led.position.set(bx, 0.145, bz);
      this.skewMeanderGroup.add(led);
    });

    tagInspectable(this.skewMeanderGroup, 'pll');

    // Floating Clock Skew Badge above the serpentine meander (visible when clockSkewPs !== 0)
    this.skewBadge = createTimingPillBadge('SKEW 0ps', '#f2b84b');
    this.skewBadge.sprite.position.set(3.45, 1.98, -0.93);
    this.skewBadge.sprite.visible = false;
    this.group.add(this.skewBadge.sprite);
    this.badges.push(this.skewBadge);
  }

  /**
   * Crisp Hold-Violation Flash Ring encircling FF_capture (x = 3.45, z = 0.25).
   * Activates sharply whenever !this.solved.holdMet.
   */
  _buildHoldViolationRing() {
    this.holdRingGroup = new THREE.Group();
    this.holdRingGroup.position.set(3.45, 0, 0.25);
    this.holdRingGroup.visible = false;
    this.group.add(this.holdRingGroup);

    this.holdRingMat = this._ownMat(
      new THREE.MeshStandardMaterial({
        color: 0xff6233,
        emissive: 0xff5a2b,
        emissiveIntensity: 1.15,
        metalness: 0.25,
        roughness: 0.2,
        transparent: true,
        opacity: 0.0,
        clippingPlanes: this.clippingPlanes,
      })
    );

    // Lower base flash collar clearing all 4 corners of FF_capture cleanly (r = 0.98 > 0.89 diag)
    this.holdBaseRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.98, 0.044, 16, 48),
      this.holdRingMat
    );
    this.holdBaseRing.rotation.x = Math.PI / 2;
    this.holdBaseRing.position.y = 0.63;
    this.holdRingGroup.add(this.holdBaseRing);

    // Upper capture bezel warning ring
    this.holdTopRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.026, 12, 48),
      this.holdRingMat
    );
    this.holdTopRing.rotation.x = Math.PI / 2;
    this.holdTopRing.position.y = 1.3;
    this.holdRingGroup.add(this.holdTopRing);

    // Expanding additive shockwave ring pulsing outward on early race-through violation
    this.holdShockMat = this._ownMat(
      new THREE.MeshBasicMaterial({
        color: 0xff7a3d,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
        clippingPlanes: this.clippingPlanes,
      })
    );
    this.holdShockRing = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.08, 48),
      this.holdShockMat
    );
    this.holdShockRing.rotation.x = -Math.PI / 2;
    this.holdShockRing.position.y = 0.6;
    this.holdRingGroup.add(this.holdShockRing);

    tagInspectable(this.holdRingGroup, 'dffCell');

    // Floating HOLD VIOLATION indicator pill directly above FF_capture
    this.holdBadge = createTimingPillBadge('HOLD VIOLATION', '#ff6433');
    this.holdBadge.sprite.position.set(3.45, 2.02, 0.72);
    this.holdBadge.sprite.visible = false;
    this.group.add(this.holdBadge.sprite);
    this.badges.push(this.holdBadge);
  }

  _buildRaceWavePulses() {
    const spriteTex = this._ownTex(createCarrierSpriteTexture());

    // Cyan Launch Data Wave orb racing from FF_launch -> U1..U4 -> FF_capture.D (Setup/Max path)
    this.dataOrbMat = this._ownMat(
      new THREE.SpriteMaterial({
        map: spriteTex,
        color: 0x5be8ff,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.dataOrb = new THREE.Sprite(this.dataOrbMat);
    this.dataOrb.scale.set(0.95, 0.95, 1);
    this.group.add(this.dataOrb);

    // Fast-Path Early Race Pulse (bright actinic cyan orb + optical streak right after launch!)
    // Allows learners to visually distinguish a late Setup arrival from an early Hold race-through!
    this.fastRaceOrbMat = this._ownMat(
      new THREE.SpriteMaterial({
        map: spriteTex,
        color: 0x4ff2ff,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.fastRaceOrb = new THREE.Sprite(this.fastRaceOrbMat);
    this.fastRaceOrb.scale.set(0.76, 0.76, 1);
    this.fastRaceOrb.visible = false;
    this.group.add(this.fastRaceOrb);

    this.fastRaceTrailMat = this._ownMat(
      new THREE.MeshBasicMaterial({
        color: 0x4fd1e5,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        clippingPlanes: this.clippingPlanes,
      })
    );
    this.fastRaceTrail = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.08, 0.11),
      this.fastRaceTrailMat
    );
    this.fastRaceTrail.visible = false;
    this.group.add(this.fastRaceTrail);

    // Warm Copper-Gold Capture Clock Wave racing along the overhead clock spine -> FF_capture.CLK!
    this.clkOrbMat = this._ownMat(
      new THREE.SpriteMaterial({
        map: spriteTex,
        color: 0xf5a858,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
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

  setLabelsVisible(visible) {
    this._labelsVisible = Boolean(visible);
    this._updateBadges();
  }

  setUiMode(mode) {
    const next = mode === 'studio' ? 'studio' : 'focus';
    if (this.uiMode === next) return;
    this.uiMode = next;
    this._updateBadges();
  }

  _updateBadges() {
    const show = this._labelsVisible !== false;
    const isFocus = this.uiMode !== 'studio';
    const skew = Math.round(this.state.clockSkewPs || 0);
    if (show && skew !== 0) {
      const sign = skew > 0 ? '+' : '';
      const dir = skew > 0 ? 'LATE' : 'EARLY';
      const hex = skew > 0 ? '#f2b84b' : '#4fd1e5';
      this.skewBadge.draw(
        isFocus ? `DETOUR ${sign}${skew}ps · ${dir}` : `SKEW ${sign}${skew}ps · ${dir}`,
        hex
      );
      this.skewBadge.sprite.visible = true;
    } else {
      this.skewBadge.sprite.visible = false;
    }

    const holdViol = !this.solved.holdMet;
    this.holdBadge.sprite.visible = show && holdViol;
    if (holdViol) {
      const slack = Math.round(this.solved.holdSlackPs || 0);
      this.holdBadge.draw(isFocus ? `TOO EARLY ${slack}ps` : `HOLD VIOL ${slack}ps`, '#ff6433');
    }
  }

  setState(timingState) {
    this.state = {
      clockPeriodPs: 1350,
      clockSkewPs: 0,
      clockJitterPs: 0,
      drives: [1, 1, 1, 1],
      holdBuffers: 0,
      fastPathMode: false,
      corner: 'ss',
      ...timingState,
    };
    this.solved = solveTiming(this.state);
    this._refreshStageTextures();

    this.holdBufMeshes.forEach((buf, idx) => {
      buf.visible = idx < (this.state.holdBuffers || 0);
    });

    this._updateBadges();
  }

  update(dt, elapsed) {
    const lerpRate = Math.min(1, dt * 10);

    // ------------------------------------------------------------------
    // 1. Physical 3D gate sizing morph (x1 -> x2 -> x4 widens cell in Z)
    // ------------------------------------------------------------------
    const targetScales = { 1: 1.0, 2: 1.48, 4: 2.08 };
    this.stageMeshes.forEach((entry, idx) => {
      const drive = this.state.drives?.[idx] || 1;
      const tgt = targetScales[drive] || 1.0;
      entry.currentScaleZ += (tgt - entry.currentScaleZ) * lerpRate;
      entry.mesh.scale.z = entry.currentScaleZ;
    });

    // ------------------------------------------------------------------
    // 2. 3D Clock Skew Serpentine Meander scaling & gold/cyan illumination
    // ------------------------------------------------------------------
    const skewPs = this.state.clockSkewPs || 0;
    const skewAbs = Math.abs(skewPs);
    const skewNorm = THREE.MathUtils.clamp(skewAbs / 180, 0, 1.35);
    const hasSkew = skewAbs > 0.5;

    const targetSkewScaleX = hasSkew ? 0.34 + skewNorm * (skewPs > 0 ? 1.18 : 0.92) : 0.18;
    const targetSkewScaleY = hasSkew ? 1.0 + skewNorm * 0.24 : 0.92;
    this.smoothSkewScaleX += (targetSkewScaleX - this.smoothSkewScaleX) * lerpRate;
    this.smoothSkewScaleY += (targetSkewScaleY - this.smoothSkewScaleY) * lerpRate;

    this.skewMeanderGroup.scale.set(this.smoothSkewScaleX, this.smoothSkewScaleY, 1.0);

    const skewTargetCol = !hasSkew ? COL_SKEW_IDLE : skewPs > 0 ? COL_SKEW_POS : COL_SKEW_NEG;
    const skewShimmer = 0.86 + 0.14 * Math.sin(elapsed * (skewPs > 0 ? 4.2 : 6.4));

    COL_TEMP.copy(COL_COIL_BASE).lerp(skewTargetCol, hasSkew ? 0.65 : 0.0);
    this.skewCoilMat.color.lerp(COL_TEMP, lerpRate);
    this.skewCoilMat.emissive.lerp(skewTargetCol, lerpRate);
    this.skewCoilMat.emissiveIntensity +=
      ((hasSkew ? (0.3 + skewNorm * 0.42) * skewShimmer : 0.1) - this.skewCoilMat.emissiveIntensity) *
      lerpRate;

    this.skewGlowMat.color.lerp(skewTargetCol, lerpRate);
    this.skewGlowMat.emissive.lerp(skewTargetCol, lerpRate);
    this.skewGlowMat.emissiveIntensity +=
      ((hasSkew ? (0.55 + skewNorm * 0.72) * skewShimmer : 0.05) - this.skewGlowMat.emissiveIntensity) *
      lerpRate;

    // ------------------------------------------------------------------
    // 3. Timing Sign-Off Beacon at FF_capture (Jade = MET, Pulsing Amber-Coral = VIOLATION)
    // ------------------------------------------------------------------
    const met = this.solved.setupMet && this.solved.holdMet;
    const beaconCol = met ? COL_JADE : COL_WARN;
    this.statusBeaconMat.color.lerp(beaconCol, Math.min(1, dt * 8));
    this.statusBeaconMat.emissive.lerp(beaconCol, Math.min(1, dt * 8));
    this.statusBeaconMat.emissiveIntensity = met
      ? 0.45 + 0.12 * Math.sin(elapsed * 3)
      : 0.65 + 0.45 * Math.abs(Math.sin(elapsed * 6.5));

    // ------------------------------------------------------------------
    // 4. Live 3D Race Simulation (1 full clock cycle = 2.6 seconds slow-motion)
    // ------------------------------------------------------------------
    const visualCycleSec = 2.6;
    this.prevCyclePhase = this.cyclePhase;
    this.cyclePhase = (this.cyclePhase + dt / visualCycleSec) % 1.0;

    // Normalize both Data Arrival and Clock Arrival against a shared visual timeline!
    const timelineMaxPs =
      Math.max(this.solved.dataArrivalSetupPs, this.solved.dataRequiredSetupPs, 1200) * 1.18;
    const currentSimPs = this.cyclePhase * timelineMaxPs;
    const prevSimPs = this.prevCyclePhase * timelineMaxPs;

    // 4a. Setup (Max/Slow) Data Wave: FF_launch (-3.45) -> FF_capture (+3.45) at dataArrivalSetupPs
    const dataFrac = Math.min(1.0, currentSimPs / Math.max(200, this.solved.dataArrivalSetupPs));
    const dataX = -3.45 + dataFrac * 6.9;
    this.dataOrb.position.set(dataX, 1.14, 0.25);
    this.dataOrbMat.color.set(
      this.solved.setupMet ? (this.state.fastPathMode ? 0x8adcf0 : 0x5be8ff) : 0xff7b42
    );
    this.dataOrbMat.opacity =
      dataFrac < 0.99
        ? 0.96
        : Math.max(0.2, 1 - (currentSimPs - this.solved.dataArrivalSetupPs) / 280);

    // 4b. Fast-Path Cyan Early Race Pulse right after launch (active in fastPathMode or Hold violation!)
    const showFastPulse = Boolean(this.state.fastPathMode) || !this.solved.holdMet;
    this.holdImpactPulse = Math.max(0, this.holdImpactPulse - dt * 1.85);
    let fastX = -999;

    if (showFastPulse) {
      const holdArrivalPs = Math.max(85, this.solved.dataArrivalHoldPs || 260);
      const fastFrac = Math.min(1.0, currentSimPs / holdArrivalPs);
      fastX = -3.45 + fastFrac * 6.9;

      // Trigger crisp impact flare on Hold-Violation Ring right as early race slams into FF_capture!
      if (!this.solved.holdMet && prevSimPs < holdArrivalPs && currentSimPs >= holdArrivalPs) {
        this.holdImpactPulse = 1.0;
      }

      const fadeAfterArrival =
        fastFrac < 0.99
          ? 1.0
          : Math.max(0.0, 1.0 - (currentSimPs - holdArrivalPs) / 260);

      const pulseActive = fadeAfterArrival > 0.02;
      this.fastRaceOrb.visible = pulseActive;
      this.fastRaceTrail.visible = pulseActive && fastFrac > 0.03;

      if (pulseActive) {
        this.fastRaceOrb.position.set(fastX, 1.28, 0.25);
        this.fastRaceOrbMat.color.set(this.solved.holdMet ? 0x4fd1e5 : 0x62f6ff);
        this.fastRaceOrbMat.opacity = 0.98 * fadeAfterArrival;
        const orbScale = 0.78 + (fastFrac >= 0.98 && !this.solved.holdMet ? 0.36 * fadeAfterArrival : 0);
        this.fastRaceOrb.scale.set(orbScale, orbScale, 1);

        // Sleek additive comet streak trailing cleanly behind fastRaceOrb
        const trailLen = Math.min(0.95, Math.max(0.18, (fastX + 3.45) * 0.42));
        this.fastRaceTrail.scale.x = trailLen / 0.84;
        this.fastRaceTrail.position.set(fastX - trailLen * 0.5, 1.28, 0.25);
        this.fastRaceTrailMat.color.set(this.solved.holdMet ? 0x3ec99a : 0x4fd1e5);
        this.fastRaceTrailMat.opacity = 0.62 * fadeAfterArrival;
      }
    } else {
      this.fastRaceOrb.visible = false;
      this.fastRaceTrail.visible = false;
    }

    // Highlight combinational gates & emerald-jade hold buffers as either wave sweeps through!
    this.stageMeshes.forEach((entry) => {
      const distSlow = Math.abs(entry.mesh.position.x - dataX);
      const distFast = showFastPulse ? Math.abs(entry.mesh.position.x - fastX) : 99;
      const dMin = Math.min(distSlow, distFast);
      const glow = dMin < 0.65 ? (1 - dMin / 0.65) * 0.55 : 0.08;
      entry.sideMat.emissiveIntensity += (glow - entry.sideMat.emissiveIntensity) * Math.min(1, dt * 14);
    });

    this.holdBufMeshes.forEach((buf) => {
      if (!buf.visible) return;
      const distFast = showFastPulse ? Math.abs(buf.position.x - fastX) : 99;
      const distSlow = Math.abs(buf.position.x - dataX);
      const dMin = Math.min(distFast, distSlow);
      const targetGlow = dMin < 0.55 ? 0.72 : 0.18;
      buf.material.emissiveIntensity +=
        (targetGlow - buf.material.emissiveIntensity) * Math.min(1, dt * 14);
    });

    // ------------------------------------------------------------------
    // 5. Hold-Violation Flash Ring directly around FF_capture
    // ------------------------------------------------------------------
    const holdViol = !this.solved.holdMet;
    if (holdViol) {
      this.holdRingGroup.visible = true;
      const strobe = 0.5 + 0.5 * Math.sin(elapsed * 10.5);
      const impactBoost = this.holdImpactPulse * 0.75;

      this.holdRingMat.opacity = 0.58 + 0.38 * strobe;
      this.holdRingMat.emissiveIntensity = 0.85 + 0.75 * strobe + impactBoost;
      const collarScale = 1.0 + 0.035 * strobe + this.holdImpactPulse * 0.07;
      this.holdBaseRing.scale.set(collarScale, collarScale, 1);
      this.holdTopRing.scale.set(collarScale, collarScale, 1);

      // Continuous expanding shockwave ripple around FF_capture base
      const ripplePhase = (elapsed * 1.65) % 1.0;
      const rippleScale = 0.96 + ripplePhase * 0.54;
      this.holdShockRing.scale.set(rippleScale, rippleScale, 1);
      this.holdShockMat.opacity = (1.0 - ripplePhase) * (0.58 + 0.34 * this.holdImpactPulse);
    } else {
      this.holdRingMat.opacity += (0 - this.holdRingMat.opacity) * Math.min(1, dt * 12);
      this.holdShockMat.opacity += (0 - this.holdShockMat.opacity) * Math.min(1, dt * 12);
      if (this.holdRingMat.opacity < 0.01 && this.holdShockMat.opacity < 0.01) {
        this.holdRingGroup.visible = false;
      }
    }

    // ------------------------------------------------------------------
    // 6. Warm Gold Capture Clock Wave along overhead spine -> 3D Skew Meander -> FF_capture.CLK
    // ------------------------------------------------------------------
    const clkArrivalPs = Math.max(250, this.solved.dataRequiredSetupPs);
    const clkWindowStart = Math.max(0, clkArrivalPs - 520);
    const clkFrac = Math.max(
      0,
      Math.min(1, (currentSimPs - clkWindowStart) / Math.max(120, clkArrivalPs - clkWindowStart))
    );

    const jitterPs = this.state.clockJitterPs || 0;
    const jitterNorm = THREE.MathUtils.clamp(jitterPs / 120, 0, 1);
    const jitterShift = jitterNorm > 0 ? Math.sin(elapsed * 44.0) * 0.14 * jitterNorm : 0;

    if (clkFrac < 0.68) {
      const u = clkFrac / 0.68;
      this.clkOrb.position.set(-3.45 + u * 6.9 + jitterShift, 1.52, -1.62);
    } else {
      const u = (clkFrac - 0.68) / 0.32;
      const zPos = -1.62 + u * 1.85;
      // Visually weave the clock edge through the 3D serpentine meander coil when skew is active!
      let xWeave = 0;
      if (hasSkew && zPos > -1.36 && zPos < -0.5) {
        const coilU = (zPos + 1.36) / 0.86;
        xWeave = Math.sin(coilU * Math.PI * 5) * 0.34 * this.smoothSkewScaleX;
      }
      this.clkOrb.position.set(3.45 + xWeave, 1.52 - u * 0.22, zPos + jitterShift * 0.45);
    }

    this.clkOrbMat.color.set(hasSkew && skewPs < 0 ? 0x62e6ff : 0xf5a858);
    this.clkOrbMat.opacity = currentSimPs >= clkWindowStart ? 0.96 : 0.15;
    const clkScale = 0.85 + (jitterNorm > 0 ? Math.abs(Math.sin(elapsed * 37.0)) * 0.18 * jitterNorm : 0);
    this.clkOrb.scale.set(clkScale, clkScale, 1);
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
    this.ownedMaterials.forEach((mat) => mat.dispose());
    this.ownedMaterials = [];
    this.ownedTextures.forEach((tex) => tex.dispose());
    this.ownedTextures = [];
    this.badges.forEach((b) => b.dispose());
    this.badges = [];
  }
}

