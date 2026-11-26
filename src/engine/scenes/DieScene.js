import * as THREE from 'three';
import {
  createBeveledBoxGeometry,
  createCarrierSpriteTexture,
  tagInspectable,
} from '../materials';
import { solveDie } from '../physics';

/**
 * Smooth scientific thermal colormap (Cool Obsidian Slate -> Teal -> Amber -> Molten Copper -> White-Gold)
 */
function thermalColor(tempC, targetColor) {
  const t = Math.max(0, Math.min(1, (tempC - 32) / 66));
  const c0 = new THREE.Color(0x142838); // Cool 32°C
  const c1 = new THREE.Color(0x1f6e80); // Mild 48°C
  const c2 = new THREE.Color(0xd97d34); // Warm 68°C
  const c3 = new THREE.Color(0xffb554); // Hot 84°C
  const c4 = new THREE.Color(0xfff1cc); // Peak 98°C

  if (t < 0.3) {
    targetColor.lerpColors(c0, c1, t / 0.3);
  } else if (t < 0.62) {
    targetColor.lerpColors(c1, c2, (t - 0.3) / 0.32);
  } else if (t < 0.85) {
    targetColor.lerpColors(c2, c3, (t - 0.62) / 0.23);
  } else {
    targetColor.lerpColors(c3, c4, (t - 0.85) / 0.15);
  }
  return targetColor;
}

function createIhsLaserEtchTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#9aa5b2';
  ctx.fillRect(0, 0, size, size);

  // Subtle brushed metal grain
  for (let y = 0; y < size; y += 2) {
    const shade = 148 + Math.floor(Math.random() * 14);
    ctx.fillStyle = `rgb(${shade},${shade + 6},${shade + 12})`;
    ctx.fillRect(0, y, size, 2);
  }

  // Crisp laser-etched hardware markings
  ctx.strokeStyle = 'rgba(26, 32, 40, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, size - 72, size - 72);

  // Pin-1 alignment triangle
  ctx.fillStyle = 'rgba(210, 130, 68, 0.85)';
  ctx.beginPath();
  ctx.moveTo(56, size - 56);
  ctx.lineTo(88, size - 56);
  ctx.lineTo(56, size - 88);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(24, 30, 38, 0.78)';
  ctx.font = '700 44px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SILICA · A1', size / 2, size / 2 - 14);

  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(32, 40, 50, 0.62)';
  ctx.fillText('SKY130A · 130NM CMOS · 5-LAYER CU', size / 2, size / 2 + 26);
  ctx.fillText('CLEANROOM REFERENCE DIE', size / 2, size / 2 + 56);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class DieScene {
  constructor(materials, clippingPlanes, quality = 'high') {
    this.group = new THREE.Group();
    this.materials = materials;
    this.clippingPlanes = clippingPlanes;
    this.quality = quality;

    this.state = { explode: 0.25, viewMode: 'silicon', clockGhz: 2.8 };
    this.dieMetrics = solveDie({ clockGhz: this.state.clockGhz });
    this.smoothExplode = this.state.explode;

    this.blockMeshes = {};
    this.clockPulses = [];
    this._tempColor = new THREE.Color();

    this._buildBgaPackageAndBondWires();
    this._buildSiliconFloorplanLayer();
    this._buildMetalInterconnectStacks();
    this._buildHeatSpreaderLid();
    this._buildSignalParticles(quality);
  }

  _buildBgaPackageAndBondWires() {
    const m = this.materials;

    // Chamfered dark ceramic BGA substrate
    const bga = new THREE.Mesh(
      createBeveledBoxGeometry(8.8, 0.42, 8.8, 0.06),
      m.ceramicBga
    );
    bga.position.set(0, 0.21, 0);
    bga.castShadow = true;
    bga.receiveShadow = true;
    tagInspectable(bga, 'bondWire');
    this.group.add(bga);

    // Subtle brushed copper trace border on BGA package
    const frameRing = new THREE.Mesh(
      new THREE.RingGeometry(3.45, 3.72, 4),
      m.gold
    );
    frameRing.rotation.x = -Math.PI / 2;
    frameRing.rotation.z = Math.PI / 4;
    frameRing.position.y = 0.425;
    tagInspectable(frameRing, 'bondWire');
    this.group.add(frameRing);

    // 48 Graceful Parabolic Gold Bond Wires bridging Silicon Die I/O Ring -> BGA Pads
    const bondGroup = new THREE.Group();
    const padGeo = new THREE.BoxGeometry(0.14, 0.03, 0.22);
    const wiresPerSide = 12;

    for (let side = 0; side < 4; side++) {
      for (let i = 0; i < wiresPerSide; i++) {
        const offset = -2.2 + (i / (wiresPerSide - 1)) * 4.4;
        let x0, z0, x1, z1;
        if (side === 0) {
          x0 = offset; z0 = -2.65; x1 = offset * 1.32; z1 = -3.72;
        } else if (side === 1) {
          x0 = offset; z0 = 2.65; x1 = offset * 1.32; z1 = 3.72;
        } else if (side === 2) {
          x0 = -2.65; z0 = offset; x1 = -3.72; z1 = offset * 1.32;
        } else {
          x0 = 2.65; z0 = offset; x1 = 3.72; z1 = offset * 1.32;
        }

        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(x0, 0.72, z0),
          new THREE.Vector3((x0 + x1) * 0.5, 1.18, (z0 + z1) * 0.5),
          new THREE.Vector3(x1, 0.44, z1)
        );
        const tubeGeo = new THREE.TubeGeometry(curve, 12, 0.015, 5, false);
        const wire = new THREE.Mesh(tubeGeo, m.gold);
        bondGroup.add(wire);

        // Micro gold BGA landing pad
        const pad = new THREE.Mesh(padGeo, m.gold);
        pad.position.set(x1, 0.435, z1);
        if (side >= 2) pad.rotation.y = Math.PI / 2;
        bondGroup.add(pad);
      }
    }
    tagInspectable(bondGroup, 'bondWire');
    this.group.add(bondGroup);

    // Subtle decoupling SMD capacitors flanking the package corners (real processor detail!)
    const capGeo = createBeveledBoxGeometry(0.32, 0.14, 0.16, 0.02);
    const capCoords = [
      [-3.7, -2.5], [-3.7, 2.5], [3.7, -2.5], [3.7, 2.5],
      [-2.5, -3.7], [2.5, -3.7], [-2.5, 3.7], [2.5, 3.7],
    ];
    capCoords.forEach(([cx, cz]) => {
      const cap = new THREE.Mesh(capGeo, m.copper);
      cap.position.set(cx, 0.48, cz);
      cap.castShadow = true;
      this.group.add(cap);
    });
  }

  _buildSiliconFloorplanLayer() {
    const m = this.materials;
    this.siliconLayer = new THREE.Group();

    // Base silicon die wafer chunk
    const dieBase = new THREE.Mesh(
      createBeveledBoxGeometry(5.6, 0.3, 5.6, 0.04),
      m.pSubstrate
    );
    dieBase.position.set(0, 0.57, 0);
    dieBase.castShadow = true;
    dieBase.receiveShadow = true;
    tagInspectable(dieBase, 'wafer');
    this.siliconLayer.add(dieBase);

    // Functional floorplan blocks sitting cleanly on the die!
    const defs = [
      { key: 'alu0', x: -1.42, z: -1.25, w: 2.1, d: 1.85, baseCol: 0x264454, inspect: 'alu' },
      { key: 'alu1', x: 1.42, z: -1.25, w: 2.1, d: 1.85, baseCol: 0x264454, inspect: 'alu' },
      { key: 'regFile', x: 0.0, z: -1.25, w: 0.62, d: 1.85, baseCol: 0x2e4a52, inspect: 'alu' },
      { key: 'l1Cache', x: -1.42, z: 1.15, w: 2.1, d: 2.05, baseCol: 0x1d3642, inspect: 'sram' },
      { key: 'l2Cache', x: 1.42, z: 1.15, w: 2.1, d: 2.05, baseCol: 0x1b303c, inspect: 'sram' },
      { key: 'pll', x: 0.0, z: 1.15, w: 0.62, d: 1.55, baseCol: 0x3b352c, inspect: 'pll' },
    ];

    defs.forEach((def) => {
      const mat = new THREE.MeshStandardMaterial({
        color: def.baseCol,
        emissive: 0x000000,
        emissiveIntensity: 0.0,
        metalness: 0.64,
        roughness: 0.28,
        clippingPlanes: this.clippingPlanes,
      });
      const mesh = new THREE.Mesh(
        createBeveledBoxGeometry(def.w, 0.16, def.d, 0.025),
        mat
      );
      mesh.position.set(def.x, 0.78, def.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      tagInspectable(mesh, def.inspect);
      this.siliconLayer.add(mesh);

      // Subtle architectural micro-bank ribs on top of each block for macro detail
      const ribCount = def.key.includes('Cache') ? 6 : 4;
      for (let i = 0; i < ribCount; i++) {
        const rz = def.z - def.d * 0.36 + (i / (ribCount - 1)) * def.d * 0.72;
        const rib = new THREE.Mesh(
          new THREE.BoxGeometry(def.w * 0.86, 0.035, 0.09),
          m.tungsten
        );
        rib.position.set(def.x, 0.87, rz);
        tagInspectable(rib, def.inspect);
        this.siliconLayer.add(rib);
      }

      this.blockMeshes[def.key] = { mesh, mat, baseCol: new THREE.Color(def.baseCol) };
    });

    // Symmetric Copper Clock H-Tree sitting cleanly above the silicon floorplan
    this.clockTreeMat = new THREE.MeshStandardMaterial({
      color: 0xe6a163,
      emissive: 0x4fd1e5,
      emissiveIntensity: 0.12,
      metalness: 0.86,
      roughness: 0.22,
      clippingPlanes: this.clippingPlanes,
    });
    const hBars = [
      [0, 0.91, 0, 3.1, 0.05, 0.11], // Main horizontal H spine
      [-1.55, 0.91, 0, 0.11, 0.05, 2.55], // Left vertical H branch
      [1.55, 0.91, 0, 0.11, 0.05, 2.55], // Right vertical H branch
      [-1.55, 0.91, -1.25, 1.35, 0.05, 0.09], // Sub-H top-left
      [1.55, 0.91, -1.25, 1.35, 0.05, 0.09], // Sub-H top-right
      [-1.55, 0.91, 1.25, 1.35, 0.05, 0.09], // Sub-H bottom-left
      [1.55, 0.91, 1.25, 1.35, 0.05, 0.09], // Sub-H bottom-right
    ];
    hBars.forEach(([x, y, z, w, h, d]) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.clockTreeMat);
      bar.position.set(x, y, z);
      tagInspectable(bar, 'pll');
      this.siliconLayer.add(bar);
    });

    this.group.add(this.siliconLayer);
  }

  _buildMetalInterconnectStacks() {
    const m = this.materials;
    this.metalLayers = [];

    // Layer 1: Fine Local Copper Routing (M1-M2)
    const m12 = new THREE.Group();
    const fineGeoX = new THREE.BoxGeometry(4.85, 0.045, 0.075);
    const fineGeoZ = new THREE.BoxGeometry(0.075, 0.045, 4.85);
    for (let i = -6; i <= 6; i++) {
      const bar = new THREE.Mesh(fineGeoX, m.copper);
      bar.position.set(0, 1.06, i * 0.36);
      bar.castShadow = true;
      m12.add(bar);
    }
    for (let i = -5; i <= 5; i += 2) {
      const bar = new THREE.Mesh(fineGeoZ, m.copper);
      bar.position.set(i * 0.42, 1.12, 0);
      m12.add(bar);
    }
    tagInspectable(m12, 'metalStack');
    this.group.add(m12);
    this.metalLayers.push({ group: m12, baseY: 0, lift: 0.95 });

    // Layer 2: Global Orthogonal Signal Highways (M3-M4) + Tungsten Vias
    const m34 = new THREE.Group();
    const medGeoZ = new THREE.BoxGeometry(0.14, 0.07, 4.95);
    const medGeoX = new THREE.BoxGeometry(4.95, 0.07, 0.14);
    for (let i = -4; i <= 4; i++) {
      const bar = new THREE.Mesh(medGeoZ, m.copper);
      bar.position.set(i * 0.56, 1.25, 0);
      bar.castShadow = true;
      m34.add(bar);
    }
    for (let i = -3; i <= 3; i++) {
      const bar = new THREE.Mesh(medGeoX, m.copperActive);
      bar.position.set(0, 1.33, i * 0.72);
      m34.add(bar);
    }
    tagInspectable(m34, 'metalStack');
    this.group.add(m34);
    this.metalLayers.push({ group: m34, baseY: 0, lift: 1.95 });

    // Layer 3: Heavy Power Delivery Grid (Metal 5)
    const m5 = new THREE.Group();
    const pwrGeoX = new THREE.BoxGeometry(5.15, 0.1, 0.24);
    const pwrGeoZ = new THREE.BoxGeometry(0.24, 0.1, 5.15);
    for (let i = -2; i <= 2; i++) {
      const bx = new THREE.Mesh(pwrGeoX, m.gold);
      bx.position.set(0, 1.48, i * 1.12);
      bx.castShadow = true;
      m5.add(bx);

      const bz = new THREE.Mesh(pwrGeoZ, m.copperActive);
      bz.position.set(i * 1.12, 1.54, 0);
      m5.add(bz);
    }
    tagInspectable(m5, 'metalStack');
    this.group.add(m5);
    this.metalLayers.push({ group: m5, baseY: 0, lift: 2.95 });
  }

  _buildHeatSpreaderLid() {
    this.ihsGroup = new THREE.Group();
    const etchTex = createIhsLaserEtchTexture();
    this.ihsMat = new THREE.MeshStandardMaterial({
      map: etchTex,
      metalness: 0.88,
      roughness: 0.28,
      transparent: true,
      opacity: 0.96,
      clippingPlanes: this.clippingPlanes,
    });

    // Main satin nickel-plated copper IHS top lid
    const lid = new THREE.Mesh(
      createBeveledBoxGeometry(6.35, 0.22, 6.35, 0.06),
      this.ihsMat
    );
    lid.position.set(0, 1.76, 0);
    lid.castShadow = true;
    lid.receiveShadow = true;
    tagInspectable(lid, 'ihs');
    this.ihsGroup.add(lid);

    // Subtle mounting flange rim
    const flange = new THREE.Mesh(
      createBeveledBoxGeometry(6.85, 0.08, 6.85, 0.03),
      this.ihsMat
    );
    flange.position.set(0, 1.66, 0);
    tagInspectable(flange, 'ihs');
    this.ihsGroup.add(flange);

    this.group.add(this.ihsGroup);
  }

  _buildSignalParticles(quality) {
    const count = quality === 'ultra' ? 750 : quality === 'high' ? 460 : 240;
    this.particleCount = count;
    const pos = new Float32Array(count * 3);

    this.sigData = Array.from({ length: count }, (_, i) => {
      const axis = i % 2; // 0 = X highway, 1 = Z highway
      const lane = ((i % 9) - 4) * 0.56;
      const layerIdx = i % 3;
      return {
        axis,
        lane,
        layerIdx,
        t: Math.random(),
        dir: Math.random() > 0.5 ? 1 : -1,
        speed: 0.45 + Math.random() * 0.65,
      };
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.signalMat = new THREE.PointsMaterial({
      map: createCarrierSpriteTexture(),
      color: 0x5ee5ff,
      size: 0.22,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      clippingPlanes: this.clippingPlanes,
    });
    this.signalParticles = new THREE.Points(geo, this.signalMat);
    this.signalParticles.frustumCulled = false;
    this.group.add(this.signalParticles);
  }

  setState(dieState) {
    this.state = { ...dieState };
    this.dieMetrics = solveDie({
      clockGhz: this.state.clockGhz,
      pdnLevel: this.state.pdnLevel || 'standard',
    });
  }

  update(dt, elapsed) {
    this.smoothExplode += (this.state.explode - this.smoothExplode) * Math.min(1, dt * 7.5);
    const e = this.smoothExplode;

    // Lift Metal 1–5 layers smoothly along Y; physically thicken Metal 5 PDN straps when Reinforced!
    const pdnScale = this.state.pdnLevel === 'reinforced' ? 1.85 : 1.0;
    this.metalLayers.forEach((ml, idx) => {
      ml.group.position.y = e * ml.lift;
      if (idx === 2) {
        ml.group.scale.y += (pdnScale - ml.group.scale.y) * Math.min(1, dt * 10);
      }
    });

    // Fade the nickel Heat Spreader cleanly away above 45% explode or in Signals/IR/Thermal view so top bar stays pristine
    const inInspectMode = this.state.viewMode !== 'silicon';
    const lidFade = inInspectMode ? 0.0 : Math.max(0.0, 0.96 - e * 2.15);
    this.ihsGroup.position.y = e * 3.6;
    this.ihsMat.opacity += (lidFade - this.ihsMat.opacity) * Math.min(1, dt * 10);
    this.ihsGroup.visible = this.ihsMat.opacity > 0.03;

    // Update functional block appearances according to View Mode
    const mode = this.state.viewMode;
    const freqPulseSpeed = 1.6 + this.state.clockGhz * 1.45;
    const clockWave = 0.5 + 0.5 * Math.sin(elapsed * freqPulseSpeed);

    for (const [key, entry] of Object.entries(this.blockMeshes)) {
      const metrics = this.dieMetrics.blocks[key];
      if (!metrics) continue;

      if (mode === 'thermal') {
        thermalColor(metrics.tempC, this._tempColor);
        entry.mat.color.lerp(this._tempColor, Math.min(1, dt * 9));
        entry.mat.emissive.lerp(this._tempColor, Math.min(1, dt * 9));
        const hotIntensity = 0.16 + metrics.load * 0.54 + 0.04 * Math.sin(elapsed * 3.0 + metrics.load * 5);
        entry.mat.emissiveIntensity += (hotIntensity - entry.mat.emissiveIntensity) * Math.min(1, dt * 9);
      } else if (mode === 'irDrop') {
        // IR Voltage Drop Map: Safe (<45 mV) clean jade-teal -> Warning (>65 mV) amber-coral!
        const irFrac = Math.max(0, Math.min(1, (metrics.irMv - 18) / 88));
        this._tempColor.lerpColors(new THREE.Color(0x1f6e62), new THREE.Color(0xf06d38), irFrac);
        entry.mat.color.lerp(this._tempColor, Math.min(1, dt * 9));
        entry.mat.emissive.lerp(this._tempColor, Math.min(1, dt * 9));
        const irGlow = 0.18 + irFrac * 0.58 + 0.04 * Math.sin(elapsed * 4.0);
        entry.mat.emissiveIntensity += (irGlow - entry.mat.emissiveIntensity) * Math.min(1, dt * 9);
      } else if (mode === 'signals') {
        entry.mat.color.lerp(entry.baseCol, Math.min(1, dt * 9));
        const sigCol = key === 'pll' ? new THREE.Color(0xf2a556) : new THREE.Color(0x4fd1e5);
        entry.mat.emissive.lerp(sigCol, Math.min(1, dt * 9));
        const sigIntensity = 0.12 + metrics.load * 0.36 * (0.45 + 0.55 * Math.sin(elapsed * freqPulseSpeed + key.length * 0.9));
        entry.mat.emissiveIntensity += (sigIntensity - entry.mat.emissiveIntensity) * Math.min(1, dt * 9);
      } else {
        entry.mat.color.lerp(entry.baseCol, Math.min(1, dt * 9));
        entry.mat.emissive.lerp(new THREE.Color(0x1b424d), Math.min(1, dt * 9));
        entry.mat.emissiveIntensity += (0.06 - entry.mat.emissiveIntensity) * Math.min(1, dt * 9);
      }
    }

    // Clock H-Tree pulse
    const targetTreeGlow = mode === 'signals' ? 0.32 + 0.65 * clockWave : mode === 'thermal' || mode === 'irDrop' ? 0.26 : 0.08;
    this.clockTreeMat.emissive.lerp(
      mode === 'thermal' || mode === 'irDrop' ? new THREE.Color(0xe88a42) : new THREE.Color(0x52e0f5),
      Math.min(1, dt * 9)
    );
    this.clockTreeMat.emissiveIntensity += (targetTreeGlow - this.clockTreeMat.emissiveIntensity) * Math.min(1, dt * 10);

    // Animated Signal Packets zipping across Metal 1–5 copper buses!
    const targetSigOpacity = mode === 'signals' ? 0.92 : mode === 'silicon' ? 0.22 : 0.08;
    this.signalMat.opacity += (targetSigOpacity - this.signalMat.opacity) * Math.min(1, dt * 8);

    if (this.signalMat.opacity > 0.02) {
      const posAttr = this.signalParticles.geometry.attributes.position;
      const arr = posAttr.array;
      const speedScale = 0.35 + (this.state.clockGhz / 5.0) * 1.4;
      const baseYs = [1.09, 1.3, 1.52];

      for (let i = 0; i < this.particleCount; i++) {
        const sd = this.sigData[i];
        sd.t = (sd.t + dt * sd.speed * speedScale) % 1.0;
        const coord = (-2.4 + sd.t * 4.8) * sd.dir;
        const liftY = this.metalLayers[sd.layerIdx].group.position.y;
        const y = baseYs[sd.layerIdx] + liftY;

        if (sd.axis === 0) {
          arr[i * 3] = coord;
          arr[i * 3 + 1] = y;
          arr[i * 3 + 2] = sd.lane;
        } else {
          arr[i * 3] = sd.lane;
          arr[i * 3 + 1] = y;
          arr[i * 3 + 2] = coord;
        }
      }
      posAttr.needsUpdate = true;
    }
  }

  getDefaultCamera() {
    return {
      pos: [7.6, 6.2, 7.8],
      target: [0, 1.3, 0],
    };
  }

  dispose() {
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    Object.values(this.blockMeshes).forEach((b) => b.mat.dispose());
    this.clockTreeMat.dispose();
    this.ihsMat.map?.dispose();
    this.ihsMat.dispose();
    this.signalMat.map?.dispose();
    this.signalMat.dispose();
  }
}
