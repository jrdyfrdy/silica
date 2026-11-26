import * as THREE from 'three';
import {
  createBeveledBoxGeometry,
  createCarrierSpriteTexture,
  tagInspectable,
} from '../materials.js';
import { solveSram6T } from '../sramPhysics.js';

/**
 * Crisp high-DPI floating cleanroom terminal badge (WL, BL, BLB, Q, Q̄)
 */
function createTerminalBadge(initialTitle, initialSub, initialAccent) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  let lastKey = '';

  const draw = (title, sub, accentHex) => {
    const key = `${title}|${sub}|${accentHex}`;
    if (key === lastKey) return;
    lastKey = key;

    ctx.clearRect(0, 0, 512, 176);

    // Subtle dark obsidian cleanroom glass pill
    ctx.fillStyle = 'rgba(11, 15, 22, 0.86)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(22, 20, 468, 136, 26);
    ctx.fill();
    ctx.stroke();

    // Accent indicator halo + dot
    ctx.fillStyle = `${accentHex}33`;
    ctx.beginPath();
    ctx.arc(76, 88, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(76, 88, 12, 0, Math.PI * 2);
    ctx.fill();

    // Primary terminal symbol
    ctx.fillStyle = '#f2f6fa';
    ctx.font = '700 48px "Space Grotesk", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 118, 68);

    // Live voltage / state readout
    ctx.fillStyle = '#a4b3c4';
    ctx.font = '500 30px "JetBrains Mono", monospace';
    ctx.fillText(sub, 118, 118);

    tex.needsUpdate = true;
  };

  draw(initialTitle, initialSub, initialAccent);

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.24, 0.43, 1);

  return {
    sprite,
    draw,
    dispose() {
      tex.dispose();
      mat.dispose();
    },
  };
}

function getCornerVdd(corner) {
  if (corner === 'ff') return 1.98;
  if (corner === 'ss') return 1.62;
  return 1.8;
}

const COL_CYAN = new THREE.Color(0x4fd1e5);
const COL_COPPER = new THREE.Color(0xe08a4b);
const COL_GOLD = new THREE.Color(0xf0a65b);
const COL_JADE = new THREE.Color(0x3ec99a);
const COL_WARN = new THREE.Color(0xff6b35);
const COL_QUIET = new THREE.Color(0x1b2836);
const COL_TEMP_A = new THREE.Color();
const COL_TEMP_B = new THREE.Color();

export class SramScene {
  constructor(materials, clippingPlanes, quality = 'high') {
    this.group = new THREE.Group();
    this.materials = materials;
    this.clippingPlanes = clippingPlanes;
    this.quality = quality;

    this.ownedMaterials = [];
    this.badges = [];

    this.state = {
      op: 'hold',
      storedBit: 1,
      cellRatio: 1.6,
      pullUpRatio: 0.85,
      corner: 'tt',
    };
    this.solved = this._safeSolve(this.state);

    // Smoothed physical interpolation state
    this.smooth = {
      qNorm: this.state.storedBit ? 1 : 0,
      qbNorm: this.state.storedBit ? 0 : 1,
      crScale: this._computeCrScale(this.state.cellRatio),
      prScale: this._computePrScale(this.state.pullUpRatio),
      flipPulse: 0,
    };

    this._buildStageAndSubstrate();
    this._buildSixTransistors();
    this._buildPowerAndBitlines();
    this._buildStorageNodesAndCrossCoupling();
    this._buildTerminalBadges();
    this._buildCarrierParticles(quality);

    this._updateBadges();
  }

  _safeSolve(sramState) {
    if (typeof solveSram6T === 'function') {
      const res = solveSram6T(sramState);
      if (res) return res;
    }
    const vdd = getCornerVdd(sramState.corner);
    const bit = sramState.storedBit ? 1 : 0;
    const cr = sramState.cellRatio ?? 1.6;
    const pr = sramState.pullUpRatio ?? 0.85;
    const vDisturb_mV = sramState.op === 'read' ? Math.round((vdd * 1000) / (1 + cr * 2.2)) : 0;
    const readUpset = sramState.op === 'read' && cr < 1.05;
    const writeFailed = sramState.op === 'write' && pr > 1.35;
    return {
      vQ: bit ? vdd : vDisturb_mV / 1000,
      vQbar: bit ? vDisturb_mV / 1000 : vdd,
      vDisturb_mV,
      readSnm_mV: Math.max(0, Math.round(310 * (cr / 1.6) - 60)),
      holdSnm_mV: 540,
      writeMargin_mV: Math.max(0, Math.round(480 - pr * 240)),
      readUpset,
      writeFailed,
      readStable: !readUpset,
      writeStable: !writeFailed,
      wPdNm: Math.round(420 * cr),
      wPuNm: Math.round(420 * pr),
      wAxNm: 420,
    };
  }

  _ownMaterial(mat) {
    this.ownedMaterials.push(mat);
    return mat;
  }

  _cloneMaterial(baseMat) {
    const cloned = baseMat.clone();
    cloned.clippingPlanes = this.clippingPlanes;
    return this._ownMaterial(cloned);
  }

  _computeCrScale(cr = 1.6) {
    // Maps CR [0.8 .. 2.4] smoothly onto physical X-width scale [0.64 .. 1.70]
    // while keeping generous clearance to central N-Well and outer BL rails.
    return THREE.MathUtils.clamp(0.58 + (cr - 0.7) * 0.66, 0.54, 1.7);
  }

  _computePrScale(pr = 0.85) {
    // Maps PR [0.5 .. 1.8] smoothly onto physical X-width scale [0.58 .. 1.62]
    // cleanly nested inside the central N-Well tub.
    return THREE.MathUtils.clamp(0.54 + (pr - 0.45) * 0.8, 0.52, 1.62);
  }

  _addBox(w, h, d, x, y, z, mat, inspectorId, bevel = 0.025, castShadow = true) {
    const mesh = new THREE.Mesh(createBeveledBoxGeometry(w, h, d, bevel), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    if (inspectorId) tagInspectable(mesh, inspectorId);
    this.group.add(mesh);
    return mesh;
  }

  _addVia(x, y, z, height, radius, inspectorId) {
    const via = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.94, radius, height, 16),
      this.materials.tungsten
    );
    via.position.set(x, y, z);
    via.castShadow = true;
    via.receiveShadow = true;
    if (inspectorId) tagInspectable(via, inspectorId);
    this.group.add(via);
    return via;
  }

  _addChannelGlow(w, d, x, y, z, colorHex, inspectorId) {
    const mat = this._ownMaterial(
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        clippingPlanes: this.clippingPlanes,
      })
    );
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), mat);
    mesh.position.set(x, y, z);
    if (inspectorId) tagInspectable(mesh, inspectorId);
    this.group.add(mesh);
    return { mesh, mat };
  }

  _buildStageAndSubstrate() {
    const m = this.materials;

    // Machined anodized cleanroom base plinth resting flush on iridescent wafer (y = -0.14 -> 0.0)
    const plinth = this._addBox(7.96, 0.14, 5.76, 0, -0.07, 0, m.darkAnodized, 'sramCell', 0.03, false);
    plinth.receiveShadow = true;

    // Precision corner brushed-copper alignment fiducials on plinth collar
    [
      [-3.74, -2.64],
      [3.74, -2.64],
      [-3.74, 2.64],
      [3.74, 2.64],
    ].forEach(([fx, fz]) => {
      this._addBox(0.24, 0.04, 0.06, fx, 0.015, fz, m.copper, 'sramCell', 0.008, false);
    });

    // Main dark doped P-Substrate silicon slab (7.6 × 0.72 × 5.4, top at y = 0.72)
    this._addBox(7.6, 0.72, 5.4, 0, 0.36, 0, m.pSubstrate, 'sramCell', 0.045, true);

    // Central N-Well tub hosting Pull-Up PMOS M3 & M4 (x: -1.31 .. +1.31, z: -2.20 .. +0.64)
    this._addBox(2.62, 0.36, 2.84, 0, 0.56, -0.78, m.nWell, 'nwell', 0.03, false);

    // Subtle inlaid metallic border framing the N-Well boundary
    const wellEdgeMat = this._ownMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x2f6874,
        emissive: 0x1b4b56,
        emissiveIntensity: 0.22,
        metalness: 0.7,
        roughness: 0.28,
        clippingPlanes: this.clippingPlanes,
      })
    );
    this._addBox(2.68, 0.025, 0.04, 0, 0.742, -2.2, wellEdgeMat, 'nwell', 0.006, false);
    this._addBox(2.68, 0.025, 0.04, 0, 0.742, 0.64, wellEdgeMat, 'nwell', 0.006, false);
    this._addBox(0.04, 0.025, 2.84, -1.32, 0.742, -0.78, wellEdgeMat, 'nwell', 0.006, false);
    this._addBox(0.04, 0.025, 2.84, 1.32, 0.742, -0.78, wellEdgeMat, 'nwell', 0.006, false);
  }

  _buildSixTransistors() {
    const m = this.materials;

    // ------------------------------------------------------------------
    // 1. Central Pull-Up PMOS (M3 left @ x=-0.66, M4 right @ x=+0.66)
    //    X-width morphs smoothly with pullUpRatio (PR)
    // ------------------------------------------------------------------
    this.m3Active = this._addBox(0.64, 0.18, 1.94, -0.66, 0.8, -0.74, m.pPlus, 'sramPullUp', 0.02);
    this.m4Active = this._addBox(0.64, 0.18, 1.94, 0.66, 0.8, -0.74, m.pPlus, 'sramPullUp', 0.02);

    this.m3Oxide = this._addBox(0.7, 0.08, 0.58, -0.66, 0.92, -0.82, m.oxideGlass, 'sramPullUp', 0.014, false);
    this.m4Oxide = this._addBox(0.7, 0.08, 0.58, 0.66, 0.92, -0.82, m.oxideGlass, 'sramPullUp', 0.014, false);

    this.chM3 = this._addChannelGlow(0.64, 0.56, -0.66, 0.86, -0.82, 0xf2934e, 'sramPullUp');
    this.chM4 = this._addChannelGlow(0.64, 0.56, 0.66, 0.86, -0.82, 0xf2934e, 'sramPullUp');

    // ------------------------------------------------------------------
    // 2. Left & Right Pull-Down NMOS (M1 left @ x=-2.08, M2 right @ x=+2.08)
    //    X-width morphs smoothly with cellRatio (CR)
    // ------------------------------------------------------------------
    this.m1Active = this._addBox(0.82, 0.18, 1.84, -2.08, 0.78, -0.78, m.nPlus, 'sramPullDown', 0.02);
    this.m2Active = this._addBox(0.82, 0.18, 1.84, 2.08, 0.78, -0.78, m.nPlus, 'sramPullDown', 0.02);

    this.m1Oxide = this._addBox(0.88, 0.08, 0.58, -2.08, 0.9, -0.82, m.oxideGlass, 'sramPullDown', 0.014, false);
    this.m2Oxide = this._addBox(0.88, 0.08, 0.58, 2.08, 0.9, -0.82, m.oxideGlass, 'sramPullDown', 0.014, false);

    this.chM1 = this._addChannelGlow(0.82, 0.56, -2.08, 0.84, -0.82, 0x4fd1e5, 'sramPullDown');
    this.chM2 = this._addChannelGlow(0.82, 0.56, 2.08, 0.84, -0.82, 0x4fd1e5, 'sramPullDown');

    // Shared N+ drain/source junction pads linking Pull-Down (M1/M2) cleanly to Access (M5/M6)
    this._addBox(0.74, 0.18, 0.48, -2.08, 0.78, 0.18, m.nPlus, 'sramCell', 0.02);
    this._addBox(0.74, 0.18, 0.48, 2.08, 0.78, 0.18, m.nPlus, 'sramCell', 0.02);

    // ------------------------------------------------------------------
    // 3. Front Access Pass-Gate NMOS (M5 left @ x=-2.08, M6 right @ x=+2.08)
    // ------------------------------------------------------------------
    this.m5Active = this._addBox(0.74, 0.18, 1.86, -2.08, 0.78, 1.18, m.nPlus, 'sramAccess', 0.02);
    this.m6Active = this._addBox(0.74, 0.18, 1.86, 2.08, 0.78, 1.18, m.nPlus, 'sramAccess', 0.02);

    this._addBox(0.82, 0.08, 0.58, -2.08, 0.9, 1.18, m.oxideGlass, 'sramAccess', 0.014, false);
    this._addBox(0.82, 0.08, 0.58, 2.08, 0.9, 1.18, m.oxideGlass, 'sramAccess', 0.014, false);

    this.chM5 = this._addChannelGlow(0.74, 0.56, -2.08, 0.84, 1.18, 0x4fd1e5, 'sramAccess');
    this.chM6 = this._addChannelGlow(0.74, 0.56, 2.08, 0.84, 1.18, 0x4fd1e5, 'sramAccess');

    // ------------------------------------------------------------------
    // 4. Polysilicon Inverter Gates (G_L driven by Q̄, G_R driven by Q)
    // ------------------------------------------------------------------
    this.gateLMat = this._cloneMaterial(m.polysilicon);
    this.gateRMat = this._cloneMaterial(m.polysilicon);

    // G_L spans M1 (-2.08) and M3 (-0.66) cleanly with DRC endcap overhang
    this._addBox(2.7, 0.2, 0.46, -1.48, 1.03, -0.82, this.gateLMat, 'sramPullDown', 0.024);
    // G_R spans M2 (+2.08) and M4 (+0.66)
    this._addBox(2.7, 0.2, 0.46, 1.48, 1.03, -0.82, this.gateRMat, 'sramPullDown', 0.024);

    // Subtle tungsten gate-contact landing pads on G_L & G_R
    this._addBox(0.32, 0.05, 0.34, -1.48, 1.14, -0.82, m.tungsten, 'sramPullDown', 0.01);
    this._addBox(0.32, 0.05, 0.34, 1.48, 1.14, -0.82, m.tungsten, 'sramPullDown', 0.01);

    // ------------------------------------------------------------------
    // 5. Continuous Front Horizontal Polysilicon Wordline (WL) Bar
    //    Gates both Access Pass-Gate FETs (M5 & M6)
    // ------------------------------------------------------------------
    this.wlMat = this._cloneMaterial(m.polysilicon);
    this._addBox(6.88, 0.22, 0.48, 0, 1.04, 1.18, this.wlMat, 'wordline', 0.025);

    // Machined Wordline end-cap drive lugs
    this._addBox(0.24, 0.26, 0.54, -3.5, 1.05, 1.18, m.tungsten, 'wordline', 0.02);
    this._addBox(0.24, 0.26, 0.54, 3.5, 1.05, 1.18, m.tungsten, 'wordline', 0.02);

    // Luminous top optical strip along WL (lights crisp cyan in READ, copper-amber in WRITE)
    this.wlGlowMat = this._ownMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x4fd1e5,
        emissive: 0x4fd1e5,
        emissiveIntensity: 0.04,
        metalness: 0.4,
        roughness: 0.2,
        clippingPlanes: this.clippingPlanes,
      })
    );
    this._addBox(6.72, 0.045, 0.14, 0, 1.16, 1.18, this.wlGlowMat, 'wordline', 0.008, false);
  }

  _buildPowerAndBitlines() {
    const m = this.materials;

    // ------------------------------------------------------------------
    // Rear VDD Brushed-Copper Rail over Central N-Well (z = -2.02, y = 1.44)
    // ------------------------------------------------------------------
    this._addBox(2.28, 0.2, 0.34, 0, 1.44, -2.02, m.copperActive, 'sramCell', 0.024);
    // Tap fingers & tungsten licon vias down to M3 (-0.66) & M4 (+0.66) P+ sources
    [-0.66, 0.66].forEach((px) => {
      this._addBox(0.24, 0.16, 0.56, px, 1.44, -1.76, m.copperActive, 'sramCell', 0.02);
      this._addVia(px, 1.14, -1.56, 0.52, 0.105, 'sramPullUp');
    });

    // ------------------------------------------------------------------
    // Rear GND (VSS) Tungsten Rail behind VDD (z = -2.42, y = 1.24)
    // ------------------------------------------------------------------
    this._addBox(5.58, 0.16, 0.26, 0, 1.24, -2.42, m.tungsten, 'sramCell', 0.02);
    // Forward GND tabs & tungsten licon vias down to M1 (-2.08) & M2 (+2.08) N+ sources
    [-2.08, 2.08].forEach((nx) => {
      this._addBox(0.26, 0.16, 0.96, nx, 1.24, -1.96, m.tungsten, 'sramCell', 0.02);
      this._addVia(nx, 1.02, -1.56, 0.42, 0.11, 'sramPullDown');
    });

    // ------------------------------------------------------------------
    // Left & Right Vertical Brushed-Copper Bitlines (BL @ -3.14, BLB @ +3.14)
    // Elevated at Metal-2 (y = 1.64) to clear polysilicon WL cleanly!
    // ------------------------------------------------------------------
    this.blMat = this._cloneMaterial(m.copper);
    this.blbMat = this._cloneMaterial(m.copper);

    // Main vertical BL & BLB rails spanning north-south across the cell
    this._addBox(0.34, 0.2, 4.86, -3.14, 1.64, 0, this.blMat, 'bitline', 0.025);
    this._addBox(0.34, 0.2, 4.86, 3.14, 1.64, 0, this.blbMat, 'bitline', 0.025);

    // Front Metal-1 tap bars bridging BL/BLB inward to M5/M6 N+ bitline contacts (z = +1.96)
    this._addBox(1.26, 0.15, 0.3, -2.56, 1.44, 1.96, this.blMat, 'bitline', 0.02);
    this._addBox(1.26, 0.15, 0.3, 2.56, 1.44, 1.96, this.blbMat, 'bitline', 0.02);

    // Tungsten M1-M2 via plugs under BL/BLB rails
    this._addVia(-3.14, 1.54, 1.96, 0.22, 0.1, 'bitline');
    this._addVia(3.14, 1.54, 1.96, 0.22, 0.1, 'bitline');

    // Tall tungsten licon contact vias dropping into M5 & M6 front N+ drains
    this._addVia(-2.08, 1.13, 1.96, 0.58, 0.115, 'bitline');
    this._addVia(2.08, 1.13, 1.96, 0.58, 0.115, 'bitline');
  }

  _buildStorageNodesAndCrossCoupling() {
    const m = this.materials;

    // Owned copper materials for Q & Q̄ internal interconnect & cross-coupled feedback bridges
    this.qMetalMat = this._cloneMaterial(m.copper);
    this.qbMetalMat = this._cloneMaterial(m.copper);

    // Local interconnect (li1) bars tying M1/M5 drain (-2.08) <-> Q Pillar (-1.38) <-> M3 drain (-0.66)
    this._addBox(1.66, 0.14, 0.3, -1.37, 1.24, 0.18, this.qMetalMat, 'sramCell', 0.02);
    this._addBox(1.66, 0.14, 0.3, 1.37, 1.24, 0.18, this.qbMetalMat, 'sramCell', 0.02);

    // Tungsten licon contact vias under both local storage bridges
    this._addVia(-2.08, 1.03, 0.18, 0.44, 0.11, 'sramCell');
    this._addVia(-0.66, 1.04, 0.18, 0.42, 0.105, 'sramCell');
    this._addVia(2.08, 1.03, 0.18, 0.44, 0.11, 'sramCell');
    this._addVia(0.66, 1.04, 0.18, 0.42, 0.105, 'sramCell');

    // ------------------------------------------------------------------
    // Architectural Glowing Storage Node Pillars (Q left, Q̄ right)
    // ------------------------------------------------------------------
    const buildPillar = (xPos, metalMat) => {
      const pillarGroup = new THREE.Group();
      pillarGroup.position.set(xPos, 0, 0.18);

      // Anodized dark pedestal base collar
      const baseCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.27, 0.33, 0.22, 28),
        m.darkAnodized
      );
      baseCollar.position.y = 1.34;
      baseCollar.castShadow = true;
      baseCollar.receiveShadow = true;
      pillarGroup.add(baseCollar);

      // Luminous internal storage core column
      const coreMat = this._ownMaterial(
        new THREE.MeshStandardMaterial({
          color: 0xf0a65b,
          emissive: 0xe08a4b,
          emissiveIntensity: 0.65,
          metalness: 0.28,
          roughness: 0.22,
          clippingPlanes: this.clippingPlanes,
        })
      );
      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.155, 0.155, 0.76, 28),
        coreMat
      );
      core.position.y = 1.8;
      pillarGroup.add(core);

      // Frosted SiO2 glass outer optical sleeve
      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.23, 0.23, 0.7, 28),
        m.oxideGlass
      );
      sleeve.position.y = 1.8;
      pillarGroup.add(sleeve);

      // Brushed copper machined crown cap
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.21, 0.09, 28),
        metalMat
      );
      cap.position.y = 2.2;
      cap.castShadow = true;
      pillarGroup.add(cap);

      // Disturbance / Contention Warning Halo Ring (flares on readUpset or writeFailed!)
      const alertMat = this._ownMaterial(
        new THREE.MeshBasicMaterial({
          color: 0xff6b35,
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          clippingPlanes: this.clippingPlanes,
        })
      );
      const alertRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.42, 0.036, 14, 42),
        alertMat
      );
      alertRing.rotation.x = Math.PI / 2;
      alertRing.position.y = 1.36;
      pillarGroup.add(alertRing);

      tagInspectable(pillarGroup, 'sramCell');
      this.group.add(pillarGroup);

      return { group: pillarGroup, core, coreMat, alertRing, alertMat };
    };

    this.qPillar = buildPillar(-1.38, this.qMetalMat);
    this.qbPillar = buildPillar(1.38, this.qbMetalMat);

    // ------------------------------------------------------------------
    // Elevated Cross-Coupled Brushed-Copper Feedback Bridges
    //   Tier 1 (y = 1.60, z = -0.22): Q  (-1.38, +0.18) -> G_R (+1.48, -0.82)
    //   Tier 2 (y = 1.94, z = -0.46): Q̄ (+1.38, +0.18) -> G_L (-1.48, -0.82)
    // Clean Manhattan routing with generous vertical & Z separation!
    // ------------------------------------------------------------------

    // Bridge 1: Q -> M2/M4 Gate (G_R)
    this._addBox(0.18, 0.13, 0.44, -1.38, 1.6, -0.02, this.qMetalMat, 'sramCell', 0.018);
    this._addBox(3.04, 0.13, 0.2, 0.05, 1.6, -0.22, this.qMetalMat, 'sramCell', 0.018);
    this._addBox(0.2, 0.13, 0.72, 1.48, 1.6, -0.52, this.qMetalMat, 'sramCell', 0.018);
    this._addVia(1.48, 1.33, -0.82, 0.46, 0.088, 'sramCell');

    // Bridge 2: Q̄ -> M1/M3 Gate (G_L)
    this._addBox(0.18, 0.13, 0.68, 1.38, 1.94, -0.14, this.qbMetalMat, 'sramCell', 0.018);
    this._addBox(3.04, 0.13, 0.2, -0.05, 1.94, -0.46, this.qbMetalMat, 'sramCell', 0.018);
    this._addBox(0.2, 0.13, 0.48, -1.48, 1.94, -0.64, this.qbMetalMat, 'sramCell', 0.018);
    this._addVia(-1.48, 1.5, -0.82, 0.8, 0.088, 'sramCell');
  }

  _buildTerminalBadges() {
    this.wlBadge = createTerminalBadge('WL', '0.0V · HOLD', '#7d8fa3');
    this.wlBadge.sprite.position.set(0.0, 1.72, 1.66);
    this.group.add(this.wlBadge.sprite);

    this.blBadge = createTerminalBadge('BL', 'PRE 1.8V', '#e08a4b');
    this.blBadge.sprite.position.set(-3.2, 2.26, 2.02);
    this.group.add(this.blBadge.sprite);

    this.blbBadge = createTerminalBadge('BLB', 'PRE 1.8V', '#e08a4b');
    this.blbBadge.sprite.position.set(3.2, 2.26, 2.02);
    this.group.add(this.blbBadge.sprite);

    this.qBadge = createTerminalBadge('Q', '1 · 1.80V', '#f0a65b');
    this.qBadge.sprite.position.set(-1.38, 2.74, 0.24);
    this.group.add(this.qBadge.sprite);

    this.qbBadge = createTerminalBadge('Q̄', '0 · 0.00V', '#4fd1e5');
    this.qbBadge.sprite.position.set(1.38, 2.74, 0.24);
    this.group.add(this.qbBadge.sprite);

    this.badges = [this.wlBadge, this.blBadge, this.blbBadge, this.qBadge, this.qbBadge];
  }

  _buildCarrierParticles(quality) {
    const count = quality === 'ultra' ? 620 : quality === 'high' ? 400 : 240;
    this.particleCount = count;

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    this.pData = Array.from({ length: count }, (_, idx) => ({
      t: Math.random(),
      lane: idx % 10,
      speed: 0.72 + Math.random() * 0.56,
      spreadX: (Math.random() - 0.5) * 0.24,
      spreadY: (Math.random() - 0.5) * 0.14,
      spreadZ: (Math.random() - 0.5) * 0.24,
      phase: Math.random() * Math.PI * 2,
    }));

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.particleSpriteTex = createCarrierSpriteTexture();
    this.particleMat = this._ownMaterial(
      new THREE.PointsMaterial({
        map: this.particleSpriteTex,
        size: 0.24,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        clippingPlanes: this.clippingPlanes,
      })
    );

    this.particles = new THREE.Points(geo, this.particleMat);
    this.particles.frustumCulled = false;
    this.group.add(this.particles);
  }

  setLabelsVisible(visible) {
    this._labelsVisible = Boolean(visible);
    this.badges.forEach((b) => {
      b.sprite.visible = this._labelsVisible;
    });
  }

  setUiMode(mode) {
    const next = mode === 'studio' ? 'studio' : 'focus';
    if (this.uiMode === next) return;
    this.uiMode = next;
    this._updateBadges();
  }

  _updateBadges() {
    const { op, storedBit, corner } = this.state;
    const s = this.solved;
    const vdd = getCornerVdd(corner);
    const vQ = Number.isFinite(s.vQ) ? s.vQ : storedBit ? vdd : 0;
    const vQb = Number.isFinite(s.vQbar) ? s.vQbar : storedBit ? 0 : vdd;
    const isFocus = this.uiMode !== 'studio';

    // Wordline badge
    const wlTitle = isFocus ? 'Door (WL)' : 'WL';
    if (op === 'read') {
      this.wlBadge.draw(wlTitle, isFocus ? 'OPEN · READ' : `${vdd.toFixed(1)}V · READ`, '#4fd1e5');
    } else if (op === 'write') {
      this.wlBadge.draw(wlTitle, isFocus ? 'OPEN · WRITE' : `${vdd.toFixed(1)}V · WRITE`, '#e08a4b');
    } else {
      this.wlBadge.draw(wlTitle, isFocus ? 'SEALED · HOLD' : '0.0V · HOLD', '#7d8fa3');
    }

    // Bitlines BL & BLB badges
    const blTitle = isFocus ? 'Data L' : 'BL';
    const blbTitle = isFocus ? 'Data R' : 'BLB';
    if (op === 'hold') {
      this.blBadge.draw(blTitle, isFocus ? `READY ${vdd.toFixed(1)}V` : `PRE ${vdd.toFixed(1)}V`, '#c98856');
      this.blbBadge.draw(blbTitle, isFocus ? `READY ${vdd.toFixed(1)}V` : `PRE ${vdd.toFixed(1)}V`, '#c98856');
    } else if (op === 'read') {
      if (storedBit === 0) {
        this.blBadge.draw(blTitle, isFocus ? 'PULLING ↓' : 'DISCH ↓', s.readUpset ? '#ff6b35' : '#4fd1e5');
        this.blbBadge.draw(blbTitle, `HOLD ${vdd.toFixed(1)}V`, '#e08a4b');
      } else {
        this.blBadge.draw(blTitle, `HOLD ${vdd.toFixed(1)}V`, '#e08a4b');
        this.blbBadge.draw(blbTitle, isFocus ? 'PULLING ↓' : 'DISCH ↓', s.readUpset ? '#ff6b35' : '#4fd1e5');
      }
    } else {
      // Write tries to flip storedBit (write !storedBit into Q)
      if (storedBit === 0) {
        this.blBadge.draw(blTitle, isFocus ? `PUSH ${vdd.toFixed(1)}V` : `DRV ${vdd.toFixed(1)}V`, '#f0a65b');
        this.blbBadge.draw(blbTitle, isFocus ? 'PUSH 0.0V' : 'DRV 0.0V', s.writeFailed ? '#ff6b35' : '#4fd1e5');
      } else {
        this.blBadge.draw(blTitle, isFocus ? 'PUSH 0.0V' : 'DRV 0.0V', s.writeFailed ? '#ff6b35' : '#4fd1e5');
        this.blbBadge.draw(blbTitle, isFocus ? `PUSH ${vdd.toFixed(1)}V` : `DRV ${vdd.toFixed(1)}V`, '#f0a65b');
      }
    }

    // Storage node Q & Q̄ badges
    const qIsZero = storedBit === 0;
    const qAlert = (op === 'read' && s.readUpset && qIsZero) || (op === 'write' && s.writeFailed && !qIsZero);
    const qbAlert = (op === 'read' && s.readUpset && !qIsZero) || (op === 'write' && s.writeFailed && qIsZero);

    const qBitLabel = vQ > vdd * 0.5 ? '1' : '0';
    const qbBitLabel = vQb > vdd * 0.5 ? '1' : '0';

    const qSub = qAlert
      ? op === 'read'
        ? `${isFocus ? 'FLIPPED' : 'UPSET'} ${vQ.toFixed(2)}V`
        : `STUCK ${vQ.toFixed(2)}V`
      : `${qBitLabel} · ${vQ.toFixed(2)}V`;
    const qbSub = qbAlert
      ? op === 'read'
        ? `${isFocus ? 'FLIPPED' : 'UPSET'} ${vQb.toFixed(2)}V`
        : `STUCK ${vQb.toFixed(2)}V`
      : `${qbBitLabel} · ${vQb.toFixed(2)}V`;

    this.qBadge.draw(isFocus ? 'Bit Q' : 'Q', qSub, qAlert ? '#ff6b35' : vQ > vdd * 0.5 ? '#f0a65b' : '#4fd1e5');
    this.qbBadge.draw(isFocus ? 'Opp Q̄' : 'Q̄', qbSub, qbAlert ? '#ff6b35' : vQb > vdd * 0.5 ? '#f0a65b' : '#4fd1e5');
  }

  setState(sramState) {
    const prevOp = this.state.op;
    const prevBit = this.state.storedBit;
    this.state = { ...this.state, ...sramState };
    this.solved = this._safeSolve(this.state);

    if (prevOp !== this.state.op || prevBit !== this.state.storedBit) {
      this.smooth.flipPulse = 1.0;
    }
    this._updateBadges();
  }

  _updateParticles(dt, elapsed) {
    const { op, storedBit } = this.state;
    const { readUpset, writeFailed } = this.solved;

    const posAttr = this.particles.geometry.attributes.position;
    const colAttr = this.particles.geometry.attributes.color;
    const posArr = posAttr.array;
    const colArr = colAttr.array;

    const zeroSide = storedBit === 0 ? -1 : 1; // -1 = left (Q/BL), +1 = right (Q̄/BLB)
    const oneSide = -zeroSide;

    const targetOpacity = op === 'hold' ? 0.58 : 0.94;
    this.particleMat.opacity += (targetOpacity - this.particleMat.opacity) * Math.min(1, dt * 8);

    const warnPulse = 0.5 + 0.5 * Math.sin(elapsed * 12.0);

    for (let i = 0; i < this.particleCount; i++) {
      const pd = this.pData[i];
      const rate = op === 'hold' ? 0.24 : op === 'read' ? 0.85 : 1.08;
      pd.t = (pd.t + dt * rate * pd.speed) % 1.0;

      let x = 0;
      let y = 1.2;
      let z = 0;
      let r = 0.31;
      let g = 0.82;
      let b = 0.9;

      if (op === 'hold') {
        // Gentle cross-coupled equilibrium glow (ZERO bitline discharge!)
        if (pd.lane < 5) {
          // Warm ambient circulation around the Logic-1 pillar & its cross-coupled bridge
          const u = pd.t;
          if (u < 0.45) {
            const ang = u * Math.PI * 4 + pd.phase;
            const rad = 0.22 + 0.08 * Math.sin(elapsed * 2 + pd.phase);
            x = oneSide * 1.38 + Math.cos(ang) * rad;
            z = 0.18 + Math.sin(ang) * rad;
            y = 1.36 + (u / 0.45) * 0.84;
          } else {
            const k = (u - 0.45) / 0.55;
            const bridgeY = oneSide < 0 ? 1.62 : 1.96;
            const bridgeZ = oneSide < 0 ? -0.22 : -0.46;
            x = THREE.MathUtils.lerp(oneSide * 1.38, zeroSide * 1.48, k);
            z = bridgeZ + pd.spreadZ * 0.35;
            y = bridgeY + 0.08 + Math.sin(k * Math.PI) * 0.08;
          }
          r = 0.94;
          g = 0.65;
          b = 0.36;
        } else {
          // Cool actinic cyan-jade equilibrium shimmer along the Logic-0 pillar & ON pull-down channel
          const ang = pd.t * Math.PI * 2 + pd.phase;
          if (pd.lane < 8) {
            x = zeroSide * 1.38 + Math.cos(ang) * 0.24;
            z = 0.18 + Math.sin(ang) * 0.24;
            y = 1.38 + pd.t * 0.78;
          } else {
            x = zeroSide * 2.08 + pd.spreadX * 1.4;
            z = THREE.MathUtils.lerp(0.18, -1.52, pd.t);
            y = 0.9 + Math.sin(pd.t * Math.PI) * 0.08;
          }
          r = 0.28;
          g = 0.82;
          b = 0.78;
        }
      } else if (op === 'read') {
        if (pd.lane < 7) {
          // Active Bitline discharge stream pouring through 0-side Access FET -> Pull-Down FET -> GND!
          const u = pd.t;
          if (u < 0.24) {
            // Pour down the 0-side Bitline rail toward the front tap
            const k = u / 0.24;
            x = zeroSide * 3.14 + pd.spreadX * 0.4;
            z = THREE.MathUtils.lerp(2.38, 1.96, k);
            y = 1.72 + pd.spreadY * 0.4;
          } else if (u < 0.38) {
            // Turn inward along tap & drop down tungsten licon via into Access FET
            const k = (u - 0.24) / 0.14;
            x = THREE.MathUtils.lerp(zeroSide * 3.14, zeroSide * 2.08, k);
            z = 1.96 + pd.spreadZ * 0.35;
            y = THREE.MathUtils.lerp(1.52, 0.92, k * k);
          } else if (u < 0.64) {
            // Stream briskly through Access Pass-Gate (M5/M6) past 0-side storage junction
            const k = (u - 0.38) / 0.26;
            x = zeroSide * 2.08 + pd.spreadX * 0.9;
            z = THREE.MathUtils.lerp(1.94, 0.18, k);
            y = 0.92 + Math.sin(k * Math.PI) * 0.1;
          } else if (u < 0.9) {
            // Surge through Pull-Down NMOS (M1/M2) channel toward GND source
            const k = (u - 0.64) / 0.26;
            x = zeroSide * 2.08 + pd.spreadX * (0.9 * this.smooth.crScale);
            z = THREE.MathUtils.lerp(0.18, -1.56, k);
            y = 0.92 + Math.sin(k * Math.PI) * 0.08;
          } else {
            // Exit up GND contact via & into rear VSS rail
            const k = (u - 0.9) / 0.1;
            x = zeroSide * 2.08 + pd.spreadX * 0.4;
            z = THREE.MathUtils.lerp(-1.56, -2.42, k);
            y = THREE.MathUtils.lerp(0.95, 1.32, k);
          }
          // Bright actinic cyan discharge stream (flashes amber-coral near node if readUpset!)
          if (readUpset && u > 0.48 && u < 0.72) {
            r = 1.0;
            g = 0.48 + 0.16 * warnPulse;
            b = 0.22;
          } else {
            r = 0.32;
            g = 0.88;
            b = 0.98;
          }
        } else if (readUpset) {
          // Dramatic Read-Upset disturbance storm surging up the 0-side pillar & across feedback bridge!
          const u = pd.t;
          if (u < 0.55) {
            const k = u / 0.55;
            const ang = k * Math.PI * 6 + pd.phase + elapsed * 3;
            const rad = 0.18 + k * 0.28;
            x = zeroSide * 1.38 + Math.cos(ang) * rad;
            z = 0.18 + Math.sin(ang) * rad;
            y = 1.24 + k * 1.12;
          } else {
            const k = (u - 0.55) / 0.45;
            const bridgeY = zeroSide < 0 ? 1.64 : 1.98;
            const bridgeZ = zeroSide < 0 ? -0.22 : -0.46;
            x = THREE.MathUtils.lerp(zeroSide * 1.38, oneSide * 1.48, k);
            z = bridgeZ + pd.spreadZ * 0.45;
            y = bridgeY + 0.12 + Math.sin(k * Math.PI) * 0.16;
          }
          r = 1.0;
          g = 0.44 + 0.22 * warnPulse;
          b = 0.18;
        } else {
          // Calm stable retention glow on the opposite 1-side pillar
          const ang = pd.t * Math.PI * 2 + pd.phase;
          x = oneSide * 1.38 + Math.cos(ang) * 0.22;
          z = 0.18 + Math.sin(ang) * 0.22;
          y = 1.38 + pd.t * 0.78;
          r = 0.92;
          g = 0.66;
          b = 0.36;
        }
      } else {
        // WRITE operation: drive 1-side bitline LOW (pull down contested node) & 0-side bitline HIGH!
        if (pd.lane < 4) {
          // Stream A: Electric cyan write-0 pull-down yanking charge from contested 1-side node -> Access -> BL(0V)
          const u = pd.t;
          if (u < 0.34) {
            const k = u / 0.34;
            x = THREE.MathUtils.lerp(oneSide * 1.38, oneSide * 2.08, k);
            z = 0.18 + pd.spreadZ * 0.4;
            y = THREE.MathUtils.lerp(1.75, 1.05, k);
          } else if (u < 0.7) {
            const k = (u - 0.34) / 0.36;
            x = oneSide * 2.08 + pd.spreadX * 0.85;
            z = THREE.MathUtils.lerp(0.18, 1.96, k);
            y = 0.92 + Math.sin(k * Math.PI) * 0.12;
          } else {
            const k = (u - 0.7) / 0.3;
            x = THREE.MathUtils.lerp(oneSide * 2.08, oneSide * 3.14, k);
            z = THREE.MathUtils.lerp(1.96, 2.38, k);
            y = THREE.MathUtils.lerp(1.15, 1.74, k);
          }
          r = 0.32;
          g = 0.9;
          b = 1.0;
        } else if (pd.lane < 8) {
          // Stream B: Warm copper-gold write-1 drive pouring from BL(VDD) -> Access -> 0-side storage pillar!
          const u = pd.t;
          if (u < 0.28) {
            const k = u / 0.28;
            x = THREE.MathUtils.lerp(zeroSide * 3.14, zeroSide * 2.08, k);
            z = THREE.MathUtils.lerp(2.38, 1.96, k);
            y = THREE.MathUtils.lerp(1.74, 1.12, k);
          } else if (u < 0.68) {
            const k = (u - 0.28) / 0.4;
            x = zeroSide * 2.08 + pd.spreadX * 0.85;
            z = THREE.MathUtils.lerp(1.96, 0.18, k);
            y = 0.92 + Math.sin(k * Math.PI) * 0.12;
          } else {
            const k = (u - 0.68) / 0.32;
            x = THREE.MathUtils.lerp(zeroSide * 2.08, zeroSide * 1.38, k);
            z = 0.18 + pd.spreadZ * 0.35;
            y = THREE.MathUtils.lerp(1.18, 2.06, k);
          }
          r = 0.96;
          g = 0.68;
          b = 0.34;
        } else if (writeFailed) {
          // Contention clash! Over-sized Pull-Up PMOS (M3/M4 on 1-side) fights back from VDD -> contested pillar!
          const u = pd.t;
          if (u < 0.55) {
            const k = u / 0.55;
            x = oneSide * 0.66 + pd.spreadX * (0.85 * this.smooth.prScale);
            z = THREE.MathUtils.lerp(-1.58, 0.18, k);
            y = 0.94 + Math.sin(k * Math.PI) * 0.14;
          } else {
            const k = (u - 0.55) / 0.45;
            const ang = k * Math.PI * 5 + pd.phase + elapsed * 4;
            x = THREE.MathUtils.lerp(oneSide * 0.66, oneSide * 1.38, k) + Math.cos(ang) * 0.18;
            z = 0.18 + Math.sin(ang) * 0.18;
            y = 1.28 + k * 0.88;
          }
          r = 1.0;
          g = 0.42 + 0.22 * warnPulse;
          b = 0.18;
        } else {
          // Clean regenerative latch flip cascading across both elevated cross-coupled feedback bridges!
          const k = pd.t;
          const upper = pd.lane === 9;
          const bridgeY = upper ? 1.98 : 1.64;
          const bridgeZ = upper ? -0.46 : -0.22;
          x = upper
            ? THREE.MathUtils.lerp(1.38, -1.48, k)
            : THREE.MathUtils.lerp(-1.38, 1.48, k);
          z = bridgeZ + pd.spreadZ * 0.35;
          y = bridgeY + 0.08 + Math.sin(k * Math.PI) * 0.12;
          r = upper ? 0.36 : 0.95;
          g = upper ? 0.86 : 0.72;
          b = upper ? 0.96 : 0.38;
        }
      }

      posArr[i * 3] = x;
      posArr[i * 3 + 1] = y;
      posArr[i * 3 + 2] = z;

      colArr[i * 3] = r;
      colArr[i * 3 + 1] = g;
      colArr[i * 3 + 2] = b;
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }

  update(dt, elapsed) {
    const lerpRate = Math.min(1, dt * 10);
    const { op, storedBit, cellRatio, pullUpRatio, corner } = this.state;
    const s = this.solved;
    const vdd = getCornerVdd(corner);

    this.smooth.flipPulse = Math.max(0, this.smooth.flipPulse - dt * 1.4);

    // ------------------------------------------------------------------
    // 1. Live Physical Silicon Morphing (CR -> Pull-Down M1/M2, PR -> Pull-Up M3/M4)
    // ------------------------------------------------------------------
    const targetCrScale = this._computeCrScale(cellRatio);
    const targetPrScale = this._computePrScale(pullUpRatio);
    this.smooth.crScale += (targetCrScale - this.smooth.crScale) * lerpRate;
    this.smooth.prScale += (targetPrScale - this.smooth.prScale) * lerpRate;

    this.m1Active.scale.x = this.smooth.crScale;
    this.m2Active.scale.x = this.smooth.crScale;
    this.m1Oxide.scale.x = this.smooth.crScale;
    this.m2Oxide.scale.x = this.smooth.crScale;
    this.chM1.mesh.scale.x = this.smooth.crScale;
    this.chM2.mesh.scale.x = this.smooth.crScale;

    this.m3Active.scale.x = this.smooth.prScale;
    this.m4Active.scale.x = this.smooth.prScale;
    this.m3Oxide.scale.x = this.smooth.prScale;
    this.m4Oxide.scale.x = this.smooth.prScale;
    this.chM3.mesh.scale.x = this.smooth.prScale;
    this.chM4.mesh.scale.x = this.smooth.prScale;

    // ------------------------------------------------------------------
    // 2. Wordline (WL) Illumination: quiet in HOLD, actinic cyan in READ, copper-amber in WRITE
    // ------------------------------------------------------------------
    const wlActive = op === 'read' || op === 'write';
    const wlTargetCol = op === 'read' ? COL_CYAN : op === 'write' ? COL_COPPER : COL_QUIET;
    const wlPulse = 0.88 + 0.12 * Math.sin(elapsed * 5.2);

    this.wlMat.emissive.lerp(wlTargetCol, lerpRate);
    this.wlMat.emissiveIntensity +=
      ((wlActive ? 0.56 * wlPulse : 0.04) - this.wlMat.emissiveIntensity) * lerpRate;

    this.wlGlowMat.color.lerp(wlTargetCol, lerpRate);
    this.wlGlowMat.emissive.lerp(wlTargetCol, lerpRate);
    this.wlGlowMat.emissiveIntensity +=
      ((wlActive ? 1.15 * wlPulse : 0.04) - this.wlGlowMat.emissiveIntensity) * lerpRate;

    // ------------------------------------------------------------------
    // 3. Storage Node Pillars (Q & Q̄), Cross-Coupled Bridges & Inverter Gates
    // ------------------------------------------------------------------
    const rawQ = Number.isFinite(s.vQ) ? s.vQ / vdd : storedBit ? 1 : 0;
    const rawQb = Number.isFinite(s.vQbar) ? s.vQbar / vdd : storedBit ? 0 : 1;
    this.smooth.qNorm += (THREE.MathUtils.clamp(rawQ, 0, 1) - this.smooth.qNorm) * lerpRate;
    this.smooth.qbNorm += (THREE.MathUtils.clamp(rawQb, 0, 1) - this.smooth.qbNorm) * lerpRate;

    const qIsZero = storedBit === 0;
    const qReadUpset = op === 'read' && Boolean(s.readUpset) && qIsZero;
    const qbReadUpset = op === 'read' && Boolean(s.readUpset) && !qIsZero;
    const qWriteFail = op === 'write' && Boolean(s.writeFailed) && !qIsZero;
    const qbWriteFail = op === 'write' && Boolean(s.writeFailed) && qIsZero;

    const qAlert = qReadUpset || qWriteFail;
    const qbAlert = qbReadUpset || qbWriteFail;
    const alertWave = 0.5 + 0.5 * Math.sin(elapsed * 9.5);

    // Base node colors (Logic 0 = actinic cyan, Logic 1 = warm copper-gold)
    COL_TEMP_A.lerpColors(COL_CYAN, COL_GOLD, this.smooth.qNorm);
    if (qAlert) COL_TEMP_A.lerp(COL_WARN, 0.55 + 0.45 * alertWave);

    COL_TEMP_B.lerpColors(COL_CYAN, COL_GOLD, this.smooth.qbNorm);
    if (qbAlert) COL_TEMP_B.lerp(COL_WARN, 0.55 + 0.45 * alertWave);

    // Pillar Q core & alert/retention ring
    this.qPillar.coreMat.color.copy(COL_TEMP_A);
    this.qPillar.coreMat.emissive.copy(COL_TEMP_A);
    this.qPillar.coreMat.emissiveIntensity = qAlert
      ? 0.75 + 0.85 * alertWave
      : 0.46 + 0.25 * this.smooth.qNorm + this.smooth.flipPulse * 0.35;
    const qDisturbBump = op === 'read' && qIsZero ? Math.min(0.28, (s.vDisturb_mV || 0) / 1400) : 0;
    this.qPillar.core.scale.y = 0.84 + 0.18 * this.smooth.qNorm + (qAlert ? 0.14 * alertWave : qDisturbBump);
    const qRingTargetOp = qAlert ? 0.38 + 0.56 * alertWave : op === 'hold' ? 0.18 : 0.0;
    this.qPillar.alertMat.color.lerp(qAlert ? COL_WARN : COL_JADE, lerpRate);
    this.qPillar.alertMat.opacity += (qRingTargetOp - this.qPillar.alertMat.opacity) * Math.min(1, dt * 14);
    const qRingScale = qAlert ? 0.94 + 0.22 * alertWave : op === 'hold' ? 0.92 : 0.85;
    this.qPillar.alertRing.scale.set(qRingScale, qRingScale, 1);

    // Pillar Q̄ core & alert/retention ring
    this.qbPillar.coreMat.color.copy(COL_TEMP_B);
    this.qbPillar.coreMat.emissive.copy(COL_TEMP_B);
    this.qbPillar.coreMat.emissiveIntensity = qbAlert
      ? 0.75 + 0.85 * alertWave
      : 0.46 + 0.25 * this.smooth.qbNorm + this.smooth.flipPulse * 0.35;
    const qbDisturbBump = op === 'read' && !qIsZero ? Math.min(0.28, (s.vDisturb_mV || 0) / 1400) : 0;
    this.qbPillar.core.scale.y = 0.84 + 0.18 * this.smooth.qbNorm + (qbAlert ? 0.14 * alertWave : qbDisturbBump);
    const qbRingTargetOp = qbAlert ? 0.38 + 0.56 * alertWave : op === 'hold' ? 0.18 : 0.0;
    this.qbPillar.alertMat.color.lerp(qbAlert ? COL_WARN : COL_JADE, lerpRate);
    this.qbPillar.alertMat.opacity += (qbRingTargetOp - this.qbPillar.alertMat.opacity) * Math.min(1, dt * 14);
    const qbRingScale = qbAlert ? 0.94 + 0.22 * alertWave : op === 'hold' ? 0.92 : 0.85;
    this.qbPillar.alertRing.scale.set(qbRingScale, qbRingScale, 1);

    // Cross-coupled brushed copper bridges & driven inverter poly gates
    this.qMetalMat.emissive.copy(COL_TEMP_A);
    this.qMetalMat.emissiveIntensity = qAlert ? 0.34 + 0.24 * alertWave : 0.12 + 0.14 * this.smooth.qNorm;

    this.qbMetalMat.emissive.copy(COL_TEMP_B);
    this.qbMetalMat.emissiveIntensity = qbAlert ? 0.34 + 0.24 * alertWave : 0.12 + 0.14 * this.smooth.qbNorm;

    // G_R is driven by Q; G_L is driven by Q̄
    this.gateRMat.emissive.copy(COL_TEMP_A);
    this.gateRMat.emissiveIntensity = 0.14 + 0.34 * this.smooth.qNorm;

    this.gateLMat.emissive.copy(COL_TEMP_B);
    this.gateLMat.emissiveIntensity = 0.14 + 0.34 * this.smooth.qbNorm;

    // ------------------------------------------------------------------
    // 4. Bitlines BL & BLB Dynamic Emissive Sheen
    // ------------------------------------------------------------------
    let blCol = COL_COPPER;
    let blInt = 0.08;
    let blbCol = COL_COPPER;
    let blbInt = 0.08;

    if (op === 'read') {
      if (storedBit === 0) {
        blCol = s.readUpset ? COL_WARN : COL_CYAN;
        blInt = 0.34 + 0.12 * Math.sin(elapsed * 6);
        blbCol = COL_GOLD;
        blbInt = 0.14;
      } else {
        blCol = COL_GOLD;
        blInt = 0.14;
        blbCol = s.readUpset ? COL_WARN : COL_CYAN;
        blbInt = 0.34 + 0.12 * Math.sin(elapsed * 6);
      }
    } else if (op === 'write') {
      if (storedBit === 0) {
        blCol = COL_GOLD;
        blInt = 0.36;
        blbCol = s.writeFailed ? COL_WARN : COL_CYAN;
        blbInt = 0.42;
      } else {
        blCol = s.writeFailed ? COL_WARN : COL_CYAN;
        blInt = 0.42;
        blbCol = COL_GOLD;
        blbInt = 0.36;
      }
    }

    this.blMat.emissive.lerp(blCol, lerpRate);
    this.blMat.emissiveIntensity += (blInt - this.blMat.emissiveIntensity) * lerpRate;
    this.blbMat.emissive.lerp(blbCol, lerpRate);
    this.blbMat.emissiveIntensity += (blbInt - this.blbMat.emissiveIntensity) * lerpRate;

    // ------------------------------------------------------------------
    // 5. All 6 Transistor Channel Glows (M1..M6)
    // ------------------------------------------------------------------
    const shimmer = 0.84 + 0.16 * Math.sin(elapsed * 5.8);
    // Left inverter (M1 NMOS, M3 PMOS) is driven by Q̄ (qbNorm)
    // Right inverter (M2 NMOS, M4 PMOS) is driven by Q (qNorm)
    const m1Target = this.smooth.qbNorm > 0.45 ? (op === 'read' && qIsZero ? 0.85 : 0.45) * shimmer : 0.04;
    const m2Target = this.smooth.qNorm > 0.45 ? (op === 'read' && !qIsZero ? 0.85 : 0.45) * shimmer : 0.04;
    const m3Target = this.smooth.qbNorm < 0.55 ? (qWriteFail ? 0.92 : 0.46) * shimmer : 0.04;
    const m4Target = this.smooth.qNorm < 0.55 ? (qbWriteFail ? 0.92 : 0.46) * shimmer : 0.04;
    const m5Target = wlActive ? (op === 'read' && !qIsZero ? 0.34 : 0.78) * shimmer : 0.0;
    const m6Target = wlActive ? (op === 'read' && qIsZero ? 0.34 : 0.78) * shimmer : 0.0;

    this.chM1.mat.color.copy(qReadUpset ? COL_WARN : COL_CYAN);
    this.chM2.mat.color.copy(qbReadUpset ? COL_WARN : COL_CYAN);
    this.chM3.mat.color.copy(qWriteFail ? COL_WARN : COL_GOLD);
    this.chM4.mat.color.copy(qbWriteFail ? COL_WARN : COL_GOLD);
    this.chM5.mat.color.copy(op === 'write' && qIsZero ? COL_GOLD : COL_CYAN);
    this.chM6.mat.color.copy(op === 'write' && !qIsZero ? COL_GOLD : COL_CYAN);

    this.chM1.mat.opacity += (m1Target - this.chM1.mat.opacity) * lerpRate;
    this.chM2.mat.opacity += (m2Target - this.chM2.mat.opacity) * lerpRate;
    this.chM3.mat.opacity += (m3Target - this.chM3.mat.opacity) * lerpRate;
    this.chM4.mat.opacity += (m4Target - this.chM4.mat.opacity) * lerpRate;
    this.chM5.mat.opacity += (m5Target - this.chM5.mat.opacity) * lerpRate;
    this.chM6.mat.opacity += (m6Target - this.chM6.mat.opacity) * lerpRate;

    // ------------------------------------------------------------------
    // 6. Volumetric Additive Carrier Particles
    // ------------------------------------------------------------------
    this._updateParticles(dt, elapsed);
  }

  getDefaultCamera() {
    return {
      pos: [4.8, 5.8, 7.2],
      target: [0, 0.95, 0.1],
    };
  }

  dispose() {
    this.group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
    });
    this.ownedMaterials.forEach((mat) => mat.dispose());
    this.ownedMaterials = [];
    this.particleSpriteTex?.dispose();
    this.badges.forEach((b) => b.dispose());
    this.badges = [];
  }
}
