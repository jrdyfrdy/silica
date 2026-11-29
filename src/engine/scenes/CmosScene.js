import * as THREE from 'three';
import {
  createBeveledBoxGeometry,
  createCarrierSpriteTexture,
  tagInspectable,
} from '../materials';
import { solveCmos } from '../physics';

function createMiniPillSprite(text, colorHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const draw = (t, c) => {
    ctx.save();
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 256, 96);
    ctx.fillStyle = 'rgba(13, 16, 22, 0.84)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.roundRect(10, 16, 236, 64, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(38, 48, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#eef3f8';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(t, 56, 49);
    ctx.restore();
    tex.needsUpdate = true;
  };
  draw(text, colorHex);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
  );
  sprite.scale.set(1.18, 0.44, 1);
  return { sprite, draw, tex };
}

export class CmosScene {
  constructor(materials, clippingPlanes, quality = 'high') {
    this.group = new THREE.Group();
    this.materials = materials;
    this.clippingPlanes = clippingPlanes;
    this.quality = quality;
    this.uiMode = 'focus';
    this._tmpVec = new THREE.Vector3();

    this.state = { gateType: 'inv', inputA: 0, inputB: 0, slowMo: false };
    this.solved = solveCmos(this.state);

    // Transient switching pulse animation energy (0..1)
    this.switchPulse = 0;
    this.pulseDirection = 1; // +1 charging from VDD -> Out, -1 discharging Out -> GND
    this.smoothOut = this.solved.output;

    this.cellGroup = new THREE.Group();
    this.group.add(this.cellGroup);

    this._buildStaticSubstrate();
    this._buildSwitchingParticles(quality);
    this._rebuildGateTopology();
  }

  _buildStaticSubstrate() {
    const m = this.materials;

    // Main P-Substrate silicon die slab
    const sub = new THREE.Mesh(
      createBeveledBoxGeometry(7.2, 0.78, 5.4, 0.045),
      m.pSubstrate
    );
    sub.position.set(0, 0.39, 0);
    sub.castShadow = true;
    sub.receiveShadow = true;
    tagInspectable(sub, 'substrate');
    this.group.add(sub);

    // Top N-Well tub for PMOS pull-up network (z < 0)
    const nwell = new THREE.Mesh(
      createBeveledBoxGeometry(6.7, 0.38, 2.25, 0.03),
      m.nWell
    );
    nwell.position.set(0, 0.62, -1.25);
    nwell.receiveShadow = true;
    tagInspectable(nwell, 'nwell');
    this.group.add(nwell);

    // Copper VDD Rail (rear, z = -2.35)
    const vdd = new THREE.Mesh(
      createBeveledBoxGeometry(6.8, 0.24, 0.44, 0.03),
      m.copperActive
    );
    vdd.position.set(0, 1.38, -2.32);
    vdd.castShadow = true;
    vdd.receiveShadow = true;
    tagInspectable(vdd, 'vddRail');
    this.group.add(vdd);

    // Titanium-Copper GND Rail (front, z = +2.35)
    const gnd = new THREE.Mesh(
      createBeveledBoxGeometry(6.8, 0.24, 0.44, 0.03),
      m.tungsten
    );
    gnd.position.set(0, 1.38, 2.32);
    gnd.castShadow = true;
    gnd.receiveShadow = true;
    tagInspectable(gnd, 'gndRail');
    this.group.add(gnd);

    // Base plinth
    const plinth = new THREE.Mesh(
      createBeveledBoxGeometry(7.55, 0.14, 5.75, 0.03),
      m.darkAnodized
    );
    plinth.position.set(0, -0.07, 0);
    plinth.receiveShadow = true;
    this.group.add(plinth);

    // Rail & Output Labels (grouped so they cleanly fade out during 3D Spotlights)
    this.labelGroup = new THREE.Group();
    this.vddBadge = createMiniPillSprite('Power · 1.8V', '#e89b5a');
    this.vddBadge.sprite.position.set(-2.55, 1.88, -2.32);
    this.labelGroup.add(this.vddBadge.sprite);

    this.gndBadge = createMiniPillSprite('Ground · 0V', '#9aa8b8');
    this.gndBadge.sprite.position.set(-1.25, 1.88, 2.32);
    this.labelGroup.add(this.gndBadge.sprite);

    this.outBadge = createMiniPillSprite('Output · 1', '#f0a65b');
    this.outBadge.sprite.position.set(2.85, 2.18, 0);
    this.labelGroup.add(this.outBadge.sprite);
    this.group.add(this.labelGroup);
  }

  _buildSwitchingParticles(quality) {
    const count = quality === 'ultra' ? 600 : quality === 'high' ? 380 : 220;
    this.particleCount = count;
    const pos = new Float32Array(count * 3);
    this.pData = Array.from({ length: count }, () => ({
      t: Math.random(),
      spread: (Math.random() - 0.5) * 0.42,
      speed: 0.75 + Math.random() * 0.5,
    }));

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.particleMat = new THREE.PointsMaterial({
      map: createCarrierSpriteTexture(),
      color: 0x62e6ff,
      size: 0.24,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      clippingPlanes: this.clippingPlanes,
    });
    this.particles = new THREE.Points(geo, this.particleMat);
    this.particles.frustumCulled = false;
    this.group.add(this.particles);
  }

  _clearCellGroup() {
    while (this.cellGroup.children.length > 0) {
      const child = this.cellGroup.children[0];
      this.cellGroup.remove(child);
      child.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material && o.material.userData?.owned) {
          o.material.dispose();
        }
      });
    }
    this.dynamicRefs = {
      gateMats: [],
      channels: {},
      outputMat: null,
      outputBeaconMat: null,
    };
  }

  _addMetalBar(x, y, z, w, h, d, mat, inspectorId) {
    const mesh = new THREE.Mesh(createBeveledBoxGeometry(w, h, d, 0.025), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    tagInspectable(mesh, inspectorId);
    this.cellGroup.add(mesh);
    return mesh;
  }

  _addVia(x, z) {
    const via = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.12, 0.52, 16),
      this.materials.tungsten
    );
    via.position.set(x, 1.06, z);
    via.castShadow = true;
    tagInspectable(via, 'via');
    this.cellGroup.add(via);
  }

  _addChannelGlow(key, x, z, width, isPmos) {
    const mat = new THREE.MeshBasicMaterial({
      color: isPmos ? 0xf2934e : 0x4ddcf0,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      clippingPlanes: this.clippingPlanes,
    });
    mat.userData.owned = true;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.12, 0.96), mat);
    mesh.position.set(x, 0.85, z);
    tagInspectable(mesh, 'channel');
    this.cellGroup.add(mesh);
    this.dynamicRefs.channels[key] = mat;
  }

  _rebuildGateTopology() {
    this._clearCellGroup();
    const m = this.materials;
    const isSingle = this.state.gateType === 'inv';

    // Shared output copper material (tints smoothly with output logic state)
    const outMat = m.copper.clone();
    outMat.userData.owned = true;
    this.dynamicRefs.outputMat = outMat;

    // Active Diffusion Strips: P+ inside N-Well (z = -1.25), N+ in P-Sub (z = +1.25)
    const activeW = isSingle ? 3.2 : 4.6;
    const pActive = new THREE.Mesh(
      createBeveledBoxGeometry(activeW, 0.18, 1.04, 0.02),
      m.pPlus
    );
    pActive.position.set(-0.2, 0.84, -1.25);
    pActive.receiveShadow = true;
    tagInspectable(pActive, 'nwell');
    this.cellGroup.add(pActive);
    this.dynamicRefs.pActive = pActive;

    const nActive = new THREE.Mesh(
      createBeveledBoxGeometry(activeW, 0.18, 1.04, 0.02),
      m.nPlus
    );
    nActive.position.set(-0.2, 0.84, 1.25);
    nActive.receiveShadow = true;
    tagInspectable(nActive, 'substrate');
    this.cellGroup.add(nActive);
    this.dynamicRefs.nActive = nActive;

    // Polysilicon Gate Stripes + SiO2 Gate Oxide cushions
    const gateXs = isSingle ? [-0.2] : [-1.1, 0.7];
    gateXs.forEach((gx, idx) => {
      const gMat = m.polysilicon.clone();
      gMat.userData.owned = true;
      this.dynamicRefs.gateMats.push(gMat);

      // Translucent SiO2 pads beneath each poly crossing
      [-1.25, 1.25].forEach((zPos) => {
        const ox = new THREE.Mesh(
          createBeveledBoxGeometry(0.68, 0.09, 1.12, 0.015),
          m.oxideGlass
        );
        ox.position.set(gx, 0.94, zPos);
        tagInspectable(ox, 'oxide');
        this.cellGroup.add(ox);
      });

      // Continuous vertical polysilicon gate stripe spanning PMOS + NMOS
      const poly = new THREE.Mesh(
        createBeveledBoxGeometry(0.54, 0.22, 3.68, 0.025),
        gMat
      );
      poly.position.set(gx, 1.06, 0);
      poly.castShadow = true;
      poly.receiveShadow = true;
      tagInspectable(poly, 'gate');
      this.cellGroup.add(poly);

      // Luminous channel ribbons right beneath each gate crossing
      this._addChannelGlow(idx === 0 ? 'p1' : 'p2', gx, -1.25, 0.62, true);
      this._addChannelGlow(idx === 0 ? 'n1' : 'n2', gx, 1.25, 0.62, false);
    });

    // Gate-specific Copper Metal 1 Interconnects & Contact Vias
    if (this.state.gateType === 'inv') {
      // VDD -> Left P+ Source
      this._addVia(-1.35, -1.25);
      this._addMetalBar(-1.35, 1.38, -1.78, 0.36, 0.2, 1.22, m.copperActive, 'vddRail');

      // GND -> Left N+ Source
      this._addVia(-1.35, 1.25);
      this._addMetalBar(-1.35, 1.38, 1.78, 0.36, 0.2, 1.22, m.tungsten, 'gndRail');

      // Right P+ Drain & N+ Drain bridged to Output Node
      this._addVia(0.95, -1.25);
      this._addVia(0.95, 1.25);
      this._addMetalBar(0.95, 1.38, 0, 0.42, 0.22, 2.86, outMat, 'outputNode');
      this._addMetalBar(1.95, 1.38, 0, 1.85, 0.22, 0.42, outMat, 'outputNode');
    } else if (this.state.gateType === 'nand') {
      // PMOS Parallel: Outer ends (-2.05 and +1.65) go to VDD; Center (-0.2) goes to Output!
      this._addVia(-2.05, -1.25);
      this._addVia(1.65, -1.25);
      this._addMetalBar(-2.05, 1.38, -1.78, 0.34, 0.2, 1.22, m.copperActive, 'vddRail');
      this._addMetalBar(1.65, 1.38, -1.78, 0.34, 0.2, 1.22, m.copperActive, 'vddRail');

      // NMOS Series: Left end (-2.05) goes to GND; Right end (+1.65) goes to Output!
      this._addVia(-2.05, 1.25);
      this._addMetalBar(-2.05, 1.38, 1.78, 0.34, 0.2, 1.22, m.tungsten, 'gndRail');

      // Shared Output Bridge (Center PMOS drain -> Right NMOS drain -> Output Probe)
      this._addVia(-0.2, -1.25);
      this._addVia(1.65, 1.25);
      this._addMetalBar(-0.2, 1.38, -0.62, 0.36, 0.22, 1.48, outMat, 'outputNode');
      this._addMetalBar(0.75, 1.38, 0.0, 2.15, 0.22, 0.38, outMat, 'outputNode');
      this._addMetalBar(1.65, 1.38, 0.62, 0.36, 0.22, 1.48, outMat, 'outputNode');
      this._addMetalBar(2.25, 1.38, 0.0, 1.2, 0.22, 0.42, outMat, 'outputNode');
    } else {
      // NOR2: PMOS Series (Left -> VDD, Right -> Output); NMOS Parallel (Outer ends -> GND, Center -> Output)
      this._addVia(-2.05, -1.25);
      this._addMetalBar(-2.05, 1.38, -1.78, 0.34, 0.2, 1.22, m.copperActive, 'vddRail');

      this._addVia(-2.05, 1.25);
      this._addVia(1.65, 1.25);
      this._addMetalBar(-2.05, 1.38, 1.78, 0.34, 0.2, 1.22, m.tungsten, 'gndRail');
      this._addMetalBar(1.65, 1.38, 1.78, 0.34, 0.2, 1.22, m.tungsten, 'gndRail');

      // Shared Output Bridge (Right PMOS drain -> Center NMOS drain -> Output Probe)
      this._addVia(1.65, -1.25);
      this._addVia(-0.2, 1.25);
      this._addMetalBar(1.65, 1.38, -0.62, 0.36, 0.22, 1.48, outMat, 'outputNode');
      this._addMetalBar(0.75, 1.38, 0.0, 2.15, 0.22, 0.38, outMat, 'outputNode');
      this._addMetalBar(-0.2, 1.38, 0.62, 0.36, 0.22, 1.48, outMat, 'outputNode');
      this._addMetalBar(2.25, 1.38, 0.0, 1.2, 0.22, 0.42, outMat, 'outputNode');
    }

    // Physical Output Probe Beacon on right edge
    const beaconBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 0.3, 24),
      m.darkAnodized
    );
    beaconBase.position.set(2.85, 1.35, 0);
    tagInspectable(beaconBase, 'outputNode');
    this.cellGroup.add(beaconBase);

    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xf0a65b,
      emissive: 0xe88b3a,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.3,
      clippingPlanes: this.clippingPlanes,
    });
    beaconMat.userData.owned = true;
    this.dynamicRefs.outputBeaconMat = beaconMat;

    const beaconOrb = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.38, 24), beaconMat);
    beaconOrb.position.set(2.85, 1.66, 0);
    tagInspectable(beaconOrb, 'outputNode');
    this.cellGroup.add(beaconOrb);
  }

  setLabelsVisible(visible) {
    if (this.labelGroup) {
      this.labelGroup.visible = Boolean(visible);
    }
  }

  _refreshBadges() {
    const isFocus = this.uiMode === 'focus';
    this.vddBadge.draw(isFocus ? 'Power · 1.8V' : 'VDD 1.8V', '#e89b5a');
    this.gndBadge.draw(isFocus ? 'Ground · 0V' : 'GND 0.0V', '#9aa8b8');
    this.outBadge.draw(
      isFocus ? `Output · ${this.solved.output}` : `OUT · ${this.solved.output}`,
      this.solved.output ? '#f2a45c' : '#4fd1e5'
    );
  }

  setUiMode(mode) {
    const next = mode === 'studio' ? 'studio' : 'focus';
    if (this.uiMode === next) return;
    this.uiMode = next;
    this._refreshBadges();
  }

  setState(cmosState) {
    const prevSolved = this.solved;
    const topologyChanged = this.state.gateType !== cmosState.gateType;
    this.state = { ...cmosState };
    this.solved = solveCmos(this.state);

    if (topologyChanged) {
      this._rebuildGateTopology();
    }

    if (prevSolved.output !== this.solved.output || topologyChanged) {
      // Trigger dramatic fleeting switching current burst!
      this.switchPulse = 1.0;
      this.pulseDirection = this.solved.output === 1 ? 1 : -1;
      this._refreshBadges();
    }
  }

  update(dt, elapsed, camera = null) {
    const timeScale = this.state.slowMo ? 0.22 : 1.0;
    const effDt = dt * timeScale;

    // Distance-normalize Power, Ground & Output badges so they match visually
    if (camera && this.labelGroup?.visible) {
      const badges = [this.vddBadge.sprite, this.gndBadge.sprite, this.outBadge.sprite];
      for (const sp of badges) {
        sp.getWorldPosition(this._tmpVec);
        const dist = Math.max(3.5, camera.position.distanceTo(this._tmpVec));
        const w = dist * 0.132;
        sp.scale.set(w, w * 0.375, 1);
      }
    }

    // Smoothly decay transient capacitive switching current burst -> total static stillness!
    this.switchPulse = Math.max(0, this.switchPulse - effDt * 0.92);
    this.smoothOut += (this.solved.output - this.smoothOut) * Math.min(1, effDt * 12);

    // Physical 3D sky130 Wp / Wn active transistor width sizing!
    if (this.dynamicRefs.pActive && this.dynamicRefs.nActive) {
      const pTargetZ = 0.62 + (((this.state.wpNm || 1000) - 420) / 1980) * 0.92;
      const nTargetZ = 0.62 + (((this.state.wnNm || 420) - 420) / 1980) * 0.92;
      this.dynamicRefs.pActive.scale.z += (pTargetZ - this.dynamicRefs.pActive.scale.z) * Math.min(1, dt * 10);
      this.dynamicRefs.nActive.scale.z += (nTargetZ - this.dynamicRefs.nActive.scale.z) * Math.min(1, dt * 10);
    }

    // Polysilicon gate illumination based on Input A & B
    const inputs = [this.state.inputA, this.state.inputB];
    this.dynamicRefs.gateMats.forEach((gMat, idx) => {
      const high = inputs[idx] === 1;
      const targetCol = high ? new THREE.Color(0xe8944a) : new THREE.Color(0x2e8fa6);
      gMat.emissive.lerp(targetCol, Math.min(1, dt * 10));
      gMat.emissiveIntensity += ((high ? 0.55 : 0.12) - gMat.emissiveIntensity) * Math.min(1, dt * 10);
    });

    // Transistor channel glow states (PMOS & NMOS)
    const tr = this.solved.transistors;
    const channelMap = {
      p1: tr.p1On,
      p2: tr.p2On,
      n1: tr.n1On,
      n2: tr.n2On,
    };
    const shimmer = 0.85 + 0.15 * Math.sin(elapsed * 5.0 * timeScale);
    for (const [k, mat] of Object.entries(this.dynamicRefs.channels)) {
      const on = channelMap[k];
      const targetOp = on ? (0.45 + this.switchPulse * 0.48) * shimmer : 0.0;
      mat.opacity += (targetOp - mat.opacity) * Math.min(1, effDt * 14);
    }

    // Output metal bridge & probe beacon color (Logic 1 = warm luminous copper-amber, Logic 0 = cool actinic cyan)
    const highCol = new THREE.Color(0xea934a);
    const lowCol = new THREE.Color(0x3ec8e0);
    if (this.dynamicRefs.outputMat) {
      this.dynamicRefs.outputMat.emissive.lerpColors(lowCol, highCol, this.smoothOut);
      this.dynamicRefs.outputMat.emissiveIntensity = 0.14 + this.switchPulse * 0.28;
    }
    if (this.dynamicRefs.outputBeaconMat) {
      this.dynamicRefs.outputBeaconMat.color.lerpColors(lowCol, highCol, this.smoothOut);
      this.dynamicRefs.outputBeaconMat.emissive.lerpColors(lowCol, highCol, this.smoothOut);
      this.dynamicRefs.outputBeaconMat.emissiveIntensity = 0.42 + this.switchPulse * 0.48;
    }

    // Transient capacitive switching particle burst (flows ONLY during transitions — zero static current!)
    this.particleMat.opacity = Math.pow(this.switchPulse, 0.7) * 0.95;
    this.particleMat.color.lerpColors(lowCol, highCol, this.pulseDirection > 0 ? 1 : 0);

    if (this.switchPulse > 0.01) {
      const posAttr = this.particles.geometry.attributes.position;
      const arr = posAttr.array;
      const charging = this.pulseDirection > 0; // true: VDD (-2.3) -> Output (0..+2.8), false: Output -> GND (+2.3)

      for (let i = 0; i < this.particleCount; i++) {
        const pd = this.pData[i];
        pd.t = (pd.t + effDt * 1.35 * pd.speed) % 1.0;

        let x, y, z;
        if (charging) {
          // Flow from VDD rail -> through PMOS N-Well -> out to Output Probe
          if (pd.t < 0.45) {
            const u = pd.t / 0.45;
            x = -1.35 + u * 2.3;
            z = -2.2 + u * 1.1 + pd.spread * 0.4;
            y = 1.36 - Math.sin(u * Math.PI) * 0.46;
          } else {
            const u = (pd.t - 0.45) / 0.55;
            x = 0.95 + u * 1.9;
            z = -1.1 * (1 - u) + pd.spread * 0.25;
            y = 1.48 + Math.sin(u * Math.PI) * 0.12;
          }
        } else {
          // Discharge from Output Probe -> through NMOS channel -> down into GND rail
          if (pd.t < 0.45) {
            const u = pd.t / 0.45;
            x = 2.85 - u * 1.9;
            z = u * 1.1 + pd.spread * 0.25;
            y = 1.48;
          } else {
            const u = (pd.t - 0.45) / 0.55;
            x = 0.95 - u * 2.3;
            z = 1.1 + u * 1.15 + pd.spread * 0.4;
            y = 1.36 - Math.sin(u * Math.PI) * 0.46;
          }
        }

        arr[i * 3] = x;
        arr[i * 3 + 1] = y;
        arr[i * 3 + 2] = z;
      }
      posAttr.needsUpdate = true;
    }
  }

  getDefaultCamera() {
    return {
      pos: [6.8, 5.5, 7.25],
      target: [-0.68, 0.85, 0.28],
    };
  }

  dispose() {
    this._clearCellGroup();
    this.group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
    });
    this.particleMat.map?.dispose();
    this.particleMat.dispose();
    [this.vddBadge, this.gndBadge, this.outBadge].forEach((b) => {
      b.tex.dispose();
      b.sprite.material.dispose();
    });
  }
}
