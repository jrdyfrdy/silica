import * as THREE from 'three';
import {
  createBeveledBoxGeometry,
  createCarrierSpriteTexture,
  createMosfetChannelMaterial,
  tagInspectable,
} from '../materials';
import { solveMosfet } from '../physics';

function drawTerminalBadge(ctx, label, sub, accentHex) {
  ctx.save();
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 256, 128);
  // Subtle rounded glass pill
  ctx.fillStyle = 'rgba(13, 16, 22, 0.82)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.75;
  ctx.beginPath();
  ctx.roundRect(14, 22, 228, 84, 18);
  ctx.fill();
  ctx.stroke();

  // Accent dot
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(46, 64, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#eef3f8';
  ctx.font = '600 30px "Space Grotesk", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 68, 53);

  ctx.fillStyle = '#a4b2c2';
  ctx.font = '500 19px "JetBrains Mono", monospace';
  ctx.fillText(sub, 68, 84);
  ctx.restore();
}

function createTerminalBadge(label, sub, accentHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  drawTerminalBadge(ctx, label, sub, accentHex);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.15, 0.58, 1);
  return { sprite, canvas, ctx, tex };
}

export class MosfetScene {
  constructor(materials, clippingPlanes, quality = 'high') {
    this.group = new THREE.Group();
    this.materials = materials;
    this.clippingPlanes = clippingPlanes;
    this.quality = quality;
    this.uiMode = 'focus';
    this._tmpVec = new THREE.Vector3();

    this.state = { vGate: 0.25, vDrain: 1.2, polarity: 'nmos', widthNm: 650, lengthNm: 150, corner: 'tt' };
    this.physics = solveMosfet(this.state);
    this.smooth = {
      channel: 0,
      depletion: 0.14,
      pinch: 0,
      speed: 0,
      gateField: 0.1,
      isPmos: 0,
      scaleW: 1.0,
      scaleL: 1.0,
    };

    this._buildGeometry();
    this._buildElectricFieldArrows();
    this._buildCarrierParticles(quality);
    this._buildLabels();
  }

  _buildGeometry() {
    const m = this.materials;

    // Clone materials we dynamically tint per polarity / bias
    this.substrateMat = m.pSubstrate.clone();
    this.diffMat = m.nPlus.clone();
    this.gateMat = m.polysilicon.clone();
    this.oxideMat = m.oxideGlass.clone();

    // 1. Silicon Body / Substrate (y: 0.0 -> 1.4)
    const subGeo = createBeveledBoxGeometry(6.0, 1.4, 3.0, 0.045);
    this.substrateMesh = new THREE.Mesh(subGeo, this.substrateMat);
    this.substrateMesh.position.set(0, 0.7, 0);
    this.substrateMesh.castShadow = true;
    this.substrateMesh.receiveShadow = true;
    tagInspectable(this.substrateMesh, 'substrate');
    this.group.add(this.substrateMesh);

    // 2. Source & Drain heavily doped diffusion pockets (flush into top of substrate)
    const diffGeo = createBeveledBoxGeometry(1.62, 0.58, 2.94, 0.035);
    this.sourceDiff = new THREE.Mesh(diffGeo, this.diffMat);
    this.sourceDiff.position.set(-2.14, 1.15, 0);
    this.sourceDiff.castShadow = true;
    this.sourceDiff.receiveShadow = true;
    tagInspectable(this.sourceDiff, 'source');
    this.group.add(this.sourceDiff);

    this.drainDiff = new THREE.Mesh(diffGeo, this.diffMat);
    this.drainDiff.position.set(2.14, 1.15, 0);
    this.drainDiff.castShadow = true;
    this.drainDiff.receiveShadow = true;
    tagInspectable(this.drainDiff, 'drain');
    this.group.add(this.drainDiff);

    // 3. Channel & Depletion Volumetric Shader Planes (front, center, rear + top ribbon)
    this.channelMat = createMosfetChannelMaterial(this.clippingPlanes);
    const channelGeo = new THREE.PlaneGeometry(2.74, 1.18);

    const zPlanes = [1.505, 0.72, 0.0, -0.72, -1.505];
    this.channelPlanes = zPlanes.map((z) => {
      const mesh = new THREE.Mesh(channelGeo, this.channelMat);
      mesh.position.set(0, 0.81, z);
      tagInspectable(mesh, 'channel');
      this.group.add(mesh);
      return mesh;
    });

    // Horizontal top inversion glow sheet directly under SiO2 oxide
    this.topInversionMat = new THREE.MeshBasicMaterial({
      color: 0x4fd1e5,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      clippingPlanes: this.clippingPlanes,
    });
    this.topInversionMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.68, 2.86),
      this.topInversionMat
    );
    this.topInversionMesh.rotation.x = -Math.PI / 2;
    this.topInversionMesh.position.set(0, 1.405, 0);
    tagInspectable(this.topInversionMesh, 'channel');
    this.group.add(this.topInversionMesh);

    // 4. Frosted Translucent SiO2 Gate Oxide
    const oxideGeo = createBeveledBoxGeometry(2.86, 0.24, 2.96, 0.025);
    this.oxideMesh = new THREE.Mesh(oxideGeo, this.oxideMat);
    this.oxideMesh.position.set(0, 1.52, 0);
    this.oxideMesh.castShadow = false;
    this.oxideMesh.receiveShadow = true;
    tagInspectable(this.oxideMesh, 'oxide');
    this.group.add(this.oxideMesh);

    // Thin oxide sidewall spacers (realistic modern VLSI self-aligned spacers!)
    const spacerGeo = createBeveledBoxGeometry(0.18, 0.5, 2.94, 0.02);
    [-1.33, 1.33].forEach((x) => {
      const spacer = new THREE.Mesh(spacerGeo, this.oxideMat);
      spacer.position.set(x, 1.88, 0);
      tagInspectable(spacer, 'oxide');
      this.group.add(spacer);
    });

    // 5. Polysilicon Gate Block
    const gateGeo = createBeveledBoxGeometry(2.46, 0.56, 2.92, 0.04);
    this.gateMesh = new THREE.Mesh(gateGeo, this.gateMat);
    this.gateMesh.position.set(0, 1.92, 0);
    this.gateMesh.castShadow = true;
    this.gateMesh.receiveShadow = true;
    tagInspectable(this.gateMesh, 'gate');
    this.group.add(this.gateMesh);

    // 6. Tungsten Vias & Brushed Copper Terminal Contacts (Source, Gate, Drain)
    const viaGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.62, 20);
    const padGeo = createBeveledBoxGeometry(1.12, 0.26, 2.52, 0.035);
    const gatePadGeo = createBeveledBoxGeometry(1.48, 0.22, 2.48, 0.03);

    // Source contact assembly
    this.sourceGroup = new THREE.Group();
    [-0.75, 0, 0.75].forEach((z) => {
      const via = new THREE.Mesh(viaGeo, m.tungsten);
      via.position.set(-2.14, 1.72, z);
      via.castShadow = true;
      this.sourceGroup.add(via);
    });
    const sourcePad = new THREE.Mesh(padGeo, m.copper);
    sourcePad.position.set(-2.14, 2.14, 0);
    sourcePad.castShadow = true;
    sourcePad.receiveShadow = true;
    this.sourceGroup.add(sourcePad);
    tagInspectable(this.sourceGroup, 'source');
    this.group.add(this.sourceGroup);

    // Drain contact assembly
    this.drainGroup = new THREE.Group();
    [-0.75, 0, 0.75].forEach((z) => {
      const via = new THREE.Mesh(viaGeo, m.tungsten);
      via.position.set(2.14, 1.72, z);
      via.castShadow = true;
      this.drainGroup.add(via);
    });
    const drainPad = new THREE.Mesh(padGeo, m.copper);
    drainPad.position.set(2.14, 2.14, 0);
    drainPad.castShadow = true;
    drainPad.receiveShadow = true;
    this.drainGroup.add(drainPad);
    tagInspectable(this.drainGroup, 'drain');
    this.group.add(this.drainGroup);

    // Gate top copper cap
    this.gateCap = new THREE.Mesh(gatePadGeo, m.copper);
    this.gateCap.position.set(0, 2.31, 0);
    this.gateCap.castShadow = true;
    this.gateCap.receiveShadow = true;
    tagInspectable(this.gateCap, 'gate');
    this.group.add(this.gateCap);

    // Precision metallic base plinth beneath silicon block
    const plinth = new THREE.Mesh(
      createBeveledBoxGeometry(6.35, 0.14, 3.35, 0.03),
      m.darkAnodized
    );
    plinth.position.set(0, -0.07, 0);
    plinth.receiveShadow = true;
    this.group.add(plinth);
  }

  _buildElectricFieldArrows() {
    this.fieldGroup = new THREE.Group();
    this.fieldMat = new THREE.MeshBasicMaterial({
      color: 0xf0b26e,
      transparent: true,
      opacity: 0.0,
      clippingPlanes: this.clippingPlanes,
    });

    const shaftGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.34, 8);
    const tipGeo = new THREE.ConeGeometry(0.055, 0.11, 10);

    this.fieldArrows = [];
    for (let i = -3; i <= 3; i++) {
      const arrow = new THREE.Group();
      const shaft = new THREE.Mesh(shaftGeo, this.fieldMat);
      const tip = new THREE.Mesh(tipGeo, this.fieldMat);
      tip.position.y = -0.2;
      tip.rotation.x = Math.PI;
      arrow.add(shaft, tip);
      arrow.position.set(i * 0.36, 1.54, 1.54);
      this.fieldGroup.add(arrow);
      this.fieldArrows.push(arrow);
    }
    this.group.add(this.fieldGroup);
  }

  _buildCarrierParticles(quality) {
    const count = quality === 'ultra' ? 1100 : quality === 'high' ? 720 : 420;
    this.particleCount = count;

    const positions = new Float32Array(count * 3);
    this.particleMeta = [];

    for (let i = 0; i < count; i++) {
      // 30% ride cleanly along the front/rear optical channel windows; 70% fill the 3D interior volume for slicing!
      let laneZ;
      if (i % 4 === 0) {
        laneZ = 1.535;
      } else if (i % 10 === 1) {
        laneZ = -1.535;
      } else {
        laneZ = (Math.random() - 0.5) * 2.7;
      }
      const t = Math.random(); // Progress along path 0..1
      const jitter = Math.random() * Math.PI * 2;
      const depthBias = Math.random();
      this.particleMeta.push({ t, laneZ, jitter, depthBias, speedMul: 0.72 + Math.random() * 0.56 });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const spriteTex = createCarrierSpriteTexture();
    this.particleMat = new THREE.PointsMaterial({
      map: spriteTex,
      color: 0x6ef0ff,
      size: 0.28,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
      clippingPlanes: this.clippingPlanes,
    });

    this.particles = new THREE.Points(geo, this.particleMat);
    this.particles.frustumCulled = false;
    this.group.add(this.particles);
  }

  _buildLabels() {
    this.labelGroup = new THREE.Group();

    this.sourceBadge = createTerminalBadge('Source', '0.00 V', '#4fd1e5');
    this.sourceBadge.sprite.position.set(-2.14, 2.75, 0);
    this.labelGroup.add(this.sourceBadge.sprite);

    this.gateBadge = createTerminalBadge('Gate', '0.25 V', '#e08a4b');
    this.gateBadge.sprite.position.set(0, 2.92, 0);
    this.labelGroup.add(this.gateBadge.sprite);

    this.drainBadge = createTerminalBadge('Drain', '1.20 V', '#4fd1e5');
    this.drainBadge.sprite.position.set(2.14, 2.75, 0);
    this.labelGroup.add(this.drainBadge.sprite);

    this.group.add(this.labelGroup);
  }

  setLabelsVisible(visible) {
    if (this.labelGroup) {
      this.labelGroup.visible = Boolean(visible);
    }
  }

  _updateBadgeText(badge, label, sub, accentHex) {
    drawTerminalBadge(badge.ctx, label, sub, accentHex);
    badge.tex.needsUpdate = true;
  }

  _refreshBadges() {
    const isPmos = this.state.polarity === 'pmos';
    const isFocus = this.uiMode === 'focus';
    const accent = isPmos ? '#e89358' : '#4fd1e5';
    const srcV = isPmos ? '1.80 V' : '0.00 V';
    this._updateBadgeText(this.sourceBadge, 'Source', isFocus ? `${srcV} · In` : srcV, accent);
    this._updateBadgeText(
      this.gateBadge,
      'Gate',
      isFocus ? `${this.state.vGate.toFixed(2)} V · Valve` : `${this.state.vGate.toFixed(2)} V`,
      '#e8a964'
    );
    this._updateBadgeText(
      this.drainBadge,
      'Drain',
      isFocus ? `${this.state.vDrain.toFixed(2)} V · Out` : `${this.state.vDrain.toFixed(2)} V`,
      accent
    );
  }

  setUiMode(mode) {
    const next = mode === 'studio' ? 'studio' : 'focus';
    if (this.uiMode === next) return;
    this.uiMode = next;
    this._refreshBadges();
  }

  setState(mosfetState) {
    const prev = this.state;
    const prevRegion = this.physics.region;
    this.state = { ...mosfetState };
    this.physics = solveMosfet(this.state);

    // Immediately extinguish residual channel glow & electrons when snapped cleanly OFF
    if (this.physics.region === 'Cutoff' && prevRegion !== 'Cutoff') {
      this.smooth.channel = this.physics.channelStrength;
      this.smooth.gateField = this.physics.gateField;
    }

    if (
      prev.vGate !== this.state.vGate ||
      prev.vDrain !== this.state.vDrain ||
      prev.polarity !== this.state.polarity
    ) {
      this._refreshBadges();
    }
  }

  update(dt, elapsed, camera = null) {
    const p = this.physics;
    const isPmosTarget = this.state.polarity === 'pmos' ? 1 : 0;
    const lerp = Math.min(1, dt * 8.5);

    this.smooth.channel += (p.channelStrength - this.smooth.channel) * lerp;
    this.smooth.depletion += (p.depletionDepth - this.smooth.depletion) * lerp;
    this.smooth.pinch += (p.pinchOffRatio - this.smooth.pinch) * lerp;
    this.smooth.speed += (p.carrierSpeed - this.smooth.speed) * lerp;
    this.smooth.gateField += (p.gateField - this.smooth.gateField) * lerp;
    this.smooth.isPmos += (isPmosTarget - this.smooth.isPmos) * lerp;

    // Live 3D Sky130 physical W (420..2400 nm) & L (150..600 nm) geometry morphing!
    const tgtScaleW = 0.72 + (((this.state.widthNm || 650) - 420) / 1980) * 0.68;
    const tgtScaleL = 0.8 + (((this.state.lengthNm || 150) - 150) / 450) * 0.56;
    this.smooth.scaleW += (tgtScaleW - this.smooth.scaleW) * lerp;
    this.smooth.scaleL += (tgtScaleL - this.smooth.scaleL) * lerp;

    this.group.scale.z = this.smooth.scaleW;
    this.gateMesh.scale.x = this.smooth.scaleL;
    this.gateCap.scale.x = this.smooth.scaleL;
    this.oxideMesh.scale.x = this.smooth.scaleL;

    // Distance-normalize floating terminal badges so Source, Gate & Drain match visually
    if (camera && this.labelGroup?.visible) {
      const badges = [this.sourceBadge.sprite, this.gateBadge.sprite, this.drainBadge.sprite];
      for (const sp of badges) {
        sp.getWorldPosition(this._tmpVec);
        const dist = Math.max(3.5, camera.position.distanceTo(this._tmpVec));
        const w = dist * 0.132;
        sp.scale.set(w, w * 0.5, 1);
      }
    }

    // Update substrate & diffusion tints smoothly between NMOS and PMOS
    this.substrateMat.color.lerpColors(
      new THREE.Color(0x1d2530),
      new THREE.Color(0x17343b),
      this.smooth.isPmos
    );
    this.diffMat.color.lerpColors(
      new THREE.Color(0x1e5668),
      new THREE.Color(0x733e27),
      this.smooth.isPmos
    );
    this.diffMat.emissive.lerpColors(
      new THREE.Color(0x114c60),
      new THREE.Color(0x632d18),
      this.smooth.isPmos
    );

    // Polysilicon gate subtle charge glow (only illuminates noticeably once field builds)
    const gateColor = new THREE.Color().lerpColors(
      new THREE.Color(0x2eaec9),
      new THREE.Color(0xe6914c),
      this.smooth.isPmos
    );
    this.gateMat.emissive.copy(gateColor);
    this.gateMat.emissiveIntensity = Math.max(0, this.smooth.gateField - 0.12) * 0.44;

    // Update volumetric channel GLSL shader uniforms
    const u = this.channelMat.uniforms;
    u.uTime.value = elapsed;
    u.uChannelStrength.value = this.smooth.channel;
    u.uDepletionDepth.value = this.smooth.depletion;
    u.uPinchOff.value = this.smooth.pinch;
    u.uIsPmos.value = this.smooth.isPmos;
    u.uCarrierSpeed.value = this.smooth.speed;

    // Top horizontal inversion ribbon glow
    this.topInversionMat.color.lerpColors(
      new THREE.Color(0x4fd1e5),
      new THREE.Color(0xf08c4b),
      this.smooth.isPmos
    );
    this.topInversionMat.opacity = this.smooth.channel * (0.28 + 0.06 * Math.sin(elapsed * 4.0));

    // Electric field arrows inside SiO2 gate oxide
    this.fieldMat.opacity = Math.max(0, (this.smooth.gateField - 0.14) * 0.85);
    this.fieldMat.color.lerpColors(
      new THREE.Color(0x7ce2f5),
      new THREE.Color(0xf2a766),
      this.smooth.isPmos
    );
    const flipY = this.smooth.isPmos > 0.5 ? -1 : 1;
    for (let i = 0; i < this.fieldArrows.length; i++) {
      const a = this.fieldArrows[i];
      const pulse = 0.85 + 0.15 * Math.sin(elapsed * 4.5 + i * 0.6);
      a.scale.set(1, (0.45 + 0.65 * this.smooth.gateField) * pulse * flipY, 1);
    }

    // Update carrier particle stream — smoothly fades out when switch is OFF (zero stray particles at 0.20 V!)
    this.particleMat.color.lerpColors(
      new THREE.Color(0x63e8ff),
      new THREE.Color(0xff9b54),
      this.smooth.isPmos
    );
    this.particleMat.size = 0.22 + 0.14 * this.smooth.channel;
    this.particleMat.opacity =
      this.smooth.channel > 0.04 ? Math.min(0.96, this.smooth.channel * 2.4) : 0;
    this.particles.visible = this.particleMat.opacity > 0.01;

    if (!this.particles.visible) return;

    const posAttr = this.particles.geometry.attributes.position;
    const arr = posAttr.array;
    const activeChannel = this.smooth.channel > 0.08;
    const baseSpeed = activeChannel ? 0.08 + this.smooth.speed * 0.88 : 0.015;

    for (let i = 0; i < this.particleCount; i++) {
      const meta = this.particleMeta[i];
      if (activeChannel) {
        // Flow across Source -> Channel -> Drain (smooth drift)
        meta.t = (meta.t + dt * baseSpeed * meta.speedMul) % 1.0;

        // X sweeps from Source (-2.35) through channel (-1.35..+1.35) to Drain (+2.35)
        const x = -2.32 + meta.t * 4.64;

        let y;
        if (meta.t < 0.2) {
          // Funnel down from Source diffusion into thin channel right under oxide
          const local = meta.t / 0.2;
          const startY = 1.04 + meta.depthBias * 0.3;
          const chanY = 1.33 - meta.depthBias * 0.16;
          y = startY + (chanY - startY) * local;
        } else if (meta.t <= 0.8) {
          // Inside the inversion channel: thickness pinches toward Drain!
          const chanProgress = (meta.t - 0.2) / 0.6;
          const thickness = (0.24 - 0.19 * this.smooth.pinch * chanProgress) * Math.max(0.25, this.smooth.channel);
          y = 1.36 - meta.depthBias * thickness + Math.sin(elapsed * 9 + meta.jitter) * 0.015;
        } else {
          // Sweep into Drain pocket and lift toward contact
          const local = (meta.t - 0.8) / 0.2;
          const endY = 1.06 + meta.depthBias * 0.34;
          y = 1.34 + (endY - 1.34) * local;
        }

        const z = meta.laneZ + Math.sin(elapsed * 3.5 + meta.jitter) * 0.03;
        arr[i * 3] = x;
        arr[i * 3 + 1] = y;
        arr[i * 3 + 2] = z;
      } else {
        // Cutoff equilibrium: carriers stay thermally vibrating inside Source & Drain pockets ONLY!
        const inSource = i % 2 === 0;
        const centerX = inSource ? -2.14 : 2.14;
        const localX = ((meta.t - 0.5) * 1.3) + Math.sin(elapsed * 2.2 + meta.jitter) * 0.08;
        const localY = 1.0 + meta.depthBias * 0.35 + Math.cos(elapsed * 2.6 + meta.jitter) * 0.04;
        const localZ = meta.laneZ * 0.94;
        arr[i * 3] = centerX + localX;
        arr[i * 3 + 1] = localY;
        arr[i * 3 + 2] = localZ;
      }
    }
    posAttr.needsUpdate = true;
  }

  getDefaultCamera() {
    return {
      pos: [6.0, 4.45, 7.0],
      target: [-0.32, 0.88, 0],
    };
  }

  dispose() {
    this.group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
    });
    this.substrateMat.dispose();
    this.diffMat.dispose();
    this.gateMat.dispose();
    this.oxideMat.dispose();
    this.channelMat.dispose();
    this.topInversionMat.dispose();
    this.fieldMat.dispose();
    this.particleMat.map?.dispose();
    this.particleMat.dispose();
    [this.sourceBadge, this.gateBadge, this.drainBadge].forEach((b) => {
      b.tex.dispose();
      b.sprite.material.dispose();
    });
  }
}
