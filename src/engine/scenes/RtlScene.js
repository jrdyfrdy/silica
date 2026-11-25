import * as THREE from 'three';
import {
  createBeveledBoxGeometry,
  createCarrierSpriteTexture,
  tagInspectable,
} from '../materials.js';
import { synthesizeVerilog } from '../sky130.js';

function createCellTopTexture(op, cellName, outName, val) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = val ? '#172b36' : '#151b24';
  ctx.fillRect(0, 0, 256, 160);

  // Subtle top bar accent
  ctx.fillStyle = op === 'DFF' ? '#e08a4b' : val ? '#4fd1e5' : '#4a586b';
  ctx.fillRect(0, 0, 256, 14);

  ctx.fillStyle = '#eef3f8';
  ctx.font = '700 38px "Space Grotesk", sans-serif';
  ctx.fillText(op, 18, 62);

  // Live output bit pill
  ctx.fillStyle = val ? '#4fd1e5' : 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(184, 28, 52, 42, 10);
  ctx.fill();

  ctx.fillStyle = val ? '#0b0e13' : '#9aa8b8';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(String(val), 210, 58);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#9aa8b8';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText(outName.slice(0, 12), 18, 108);

  ctx.fillStyle = '#687788';
  ctx.font = '400 15px "JetBrains Mono", monospace';
  ctx.fillText(cellName.replace('sky130_fd_sc_hd__', 'sky130:'), 18, 138);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class RtlScene {
  constructor(materials, clippingPlanes, quality = 'high') {
    this.group = new THREE.Group();
    this.materials = materials;
    this.clippingPlanes = clippingPlanes;
    this.quality = quality;

    this.state = null;
    this.synth = null;
    this.clockFlash = 0;

    this.dynamicGroup = new THREE.Group();
    this.group.add(this.dynamicGroup);

    this._buildStaticRow();
    this._buildSignalParticles(quality);
  }

  _buildStaticRow() {
    const m = this.materials;

    // Silicon standard-cell row base
    const base = new THREE.Mesh(
      createBeveledBoxGeometry(7.8, 0.54, 4.8, 0.045),
      m.pSubstrate
    );
    base.position.set(0, 0.27, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    tagInspectable(base, 'rtlRow');
    this.group.add(base);

    // Subtle upper N-well band running across standard-cell row
    const nwell = new THREE.Mesh(
      createBeveledBoxGeometry(7.4, 0.06, 2.0, 0.02),
      m.nWell
    );
    nwell.position.set(0, 0.56, -0.95);
    tagInspectable(nwell, 'nwell');
    this.group.add(nwell);

    // Brushed copper VDD (top) & titanium GND (bottom) standard-cell power rails
    const vdd = new THREE.Mesh(
      createBeveledBoxGeometry(7.55, 0.16, 0.28, 0.025),
      m.copperActive
    );
    vdd.position.set(0, 0.66, -2.14);
    vdd.castShadow = true;
    tagInspectable(vdd, 'vddRail');
    this.group.add(vdd);

    const gnd = new THREE.Mesh(
      createBeveledBoxGeometry(7.55, 0.16, 0.28, 0.025),
      m.tungsten
    );
    gnd.position.set(0, 0.66, 2.14);
    gnd.castShadow = true;
    tagInspectable(gnd, 'gndRail');
    this.group.add(gnd);

    // Anodized plinth
    const plinth = new THREE.Mesh(
      createBeveledBoxGeometry(8.15, 0.14, 5.15, 0.03),
      m.darkAnodized
    );
    plinth.position.set(0, -0.07, 0);
    this.group.add(plinth);
  }

  _buildSignalParticles(quality) {
    const count = quality === 'ultra' ? 420 : quality === 'high' ? 280 : 160;
    this.particleCount = count;
    const pos = new Float32Array(count * 3);
    this.wirePaths = [];
    this.pState = Array.from({ length: count }, (_, i) => ({
      pathIdx: i,
      t: Math.random(),
      speed: 0.45 + Math.random() * 0.5,
    }));

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.particleMat = new THREE.PointsMaterial({
      map: createCarrierSpriteTexture(),
      color: 0x5be4fc,
      size: 0.24,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      clippingPlanes: this.clippingPlanes,
    });
    this.particles = new THREE.Points(geo, this.particleMat);
    this.particles.frustumCulled = false;
    this.group.add(this.particles);
  }

  _clearDynamic() {
    while (this.dynamicGroup.children.length > 0) {
      const ch = this.dynamicGroup.children[0];
      this.dynamicGroup.remove(ch);
      ch.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (Array.isArray(o.material)) {
            o.material.forEach((mt) => {
              if (mt.userData?.owned) {
                mt.map?.dispose();
                mt.dispose();
              }
            });
          } else if (o.material.userData?.owned) {
            o.material.map?.dispose();
            o.material.dispose();
          }
        }
      });
    }
    this.dffGlowMats = [];
    this.wirePaths = [];
  }

  _rebuildFromSynthesis(synth) {
    this._clearDynamic();
    if (!synth || !synth.cells.length) return;

    const m = this.materials;
    const maxDepth = Math.max(1, synth.maxDepth);

    // Group synthesized standard cells by depth column (left -> right dataflow!)
    const byDepth = new Map();
    synth.cells.forEach((cell) => {
      if (!byDepth.has(cell.depth)) byDepth.set(cell.depth, []);
      byDepth.get(cell.depth).push(cell);
    });

    const nodePositions = new Map();
    // Primary input launch pins on left edge
    ['a', 'b', 'c', 'sel'].forEach((name, idx) => {
      const z = -1.25 + idx * 0.84;
      const x = -3.45;
      nodePositions.set(name, { x, y: 1.02, z, val: this.state?.inputs?.[name] ? 1 : 0 });

      const active = Boolean(this.state?.inputs?.[name]);
      const pinMat = new THREE.MeshStandardMaterial({
        color: active ? 0xe69852 : 0x3b4859,
        emissive: active ? 0xe08a4b : 0x1a2836,
        emissiveIntensity: active ? 0.45 : 0.08,
        metalness: 0.72,
        roughness: 0.25,
        clippingPlanes: this.clippingPlanes,
      });
      pinMat.userData.owned = true;
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.46, 16), pinMat);
      pin.position.set(x, 0.78, z);
      pin.castShadow = true;
      tagInspectable(pin, 'rtlCell');
      this.dynamicGroup.add(pin);
    });

    const colSpan = Math.min(5.2, maxDepth * 1.65);
    const startX = -colSpan * 0.44;

    // Place each standard cell block cleanly in 3D space
    for (let d = 1; d <= maxDepth; d++) {
      const col = byDepth.get(d) || [];
      const x = maxDepth === 1 ? 0.1 : startX + ((d - 1) / (maxDepth - 1)) * colSpan;

      col.forEach((cell, rowIdx) => {
        const spacing = col.length > 1 ? Math.min(1.55, 3.0 / (col.length - 1)) : 0;
        const z = col.length > 1 ? -((col.length - 1) * spacing) / 2 + rowIdx * spacing : 0;

        const w = cell.op === 'DFF' ? 1.28 : cell.op === 'MUX' ? 1.18 : 1.04;
        const h = cell.op === 'DFF' ? 0.68 : 0.52;
        const depthZ = 0.88;

        const topTex = createCellTopTexture(cell.op, cell.cell, cell.output, cell.val);
        const topMat = new THREE.MeshStandardMaterial({
          map: topTex,
          metalness: 0.35,
          roughness: 0.3,
          emissive: cell.val ? 0x164452 : 0x000000,
          emissiveIntensity: cell.val ? 0.28 : 0.0,
          clippingPlanes: this.clippingPlanes,
        });
        topMat.userData.owned = true;

        const sideMat = new THREE.MeshStandardMaterial({
          color: cell.op === 'DFF' ? 0x2c3645 : 0x212c39,
          emissive: cell.val ? 0x1e6b80 : 0x000000,
          emissiveIntensity: cell.val ? 0.22 : 0.0,
          metalness: 0.58,
          roughness: 0.3,
          clippingPlanes: this.clippingPlanes,
        });
        sideMat.userData.owned = true;

        const box = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, depthZ),
          [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
        );
        box.position.set(x, 0.56 + h / 2, z);
        box.castShadow = true;
        box.receiveShadow = true;
        tagInspectable(box, cell.op === 'DFF' ? 'dffCell' : 'rtlCell');
        this.dynamicGroup.add(box);

        // Delicate brushed copper power tap straps linking cell to VDD/GND rails
        const tapMat = cell.op === 'DFF' ? m.gold : m.copper;
        const railCap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.05, 0.08), tapMat);
        railCap.position.set(x, 0.57 + h, z - depthZ * 0.42);
        this.dynamicGroup.add(railCap);

        if (cell.op === 'DFF') {
          const clkCrownMat = new THREE.MeshStandardMaterial({
            color: 0xe8a056,
            emissive: 0xe89040,
            emissiveIntensity: 0.25,
            metalness: 0.85,
            roughness: 0.2,
            clippingPlanes: this.clippingPlanes,
          });
          clkCrownMat.userData.owned = true;
          this.dffGlowMats.push(clkCrownMat);
          const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.16, 18), clkCrownMat);
          crown.position.set(x, 0.64 + h, z - 0.24);
          tagInspectable(crown, 'dffCell');
          this.dynamicGroup.add(crown);
        }

        nodePositions.set(cell.output, { x, y: 0.56 + h * 0.65, z, val: cell.val });

        // Route brushed copper interconnects from each input source -> this standard cell!
        cell.inputs.forEach((inpName, iIdx) => {
          const src = nodePositions.get(inpName);
          if (!src) return;
          const activeNet = Boolean(src.val);
          const wireMat = activeNet ? m.copperActive : m.tungsten;
          const midX = (src.x + x) * 0.5 + (iIdx - 0.5) * 0.12;
          const yWire = 0.72 + (iIdx % 2) * 0.08;

          const segs = [
            [new THREE.Vector3(src.x + 0.36, yWire, src.z), new THREE.Vector3(midX, yWire, src.z)],
            [new THREE.Vector3(midX, yWire, src.z), new THREE.Vector3(midX, yWire, z)],
            [new THREE.Vector3(midX, yWire, z), new THREE.Vector3(x - w * 0.5, yWire, z)],
          ];

          segs.forEach(([p0, p1]) => {
            const len = p0.distanceTo(p1);
            if (len < 0.02) return;
            const bar = new THREE.Mesh(
              new THREE.BoxGeometry(Math.max(0.06, Math.abs(p1.x - p0.x) + 0.05), 0.055, Math.max(0.06, Math.abs(p1.z - p0.z) + 0.05)),
              wireMat
            );
            bar.position.set((p0.x + p1.x) * 0.5, yWire, (p0.z + p1.z) * 0.5);
            bar.castShadow = true;
            tagInspectable(bar, 'metal1');
            this.dynamicGroup.add(bar);
          });

          if (activeNet) {
            this.wirePaths.push({
              pts: [
                new THREE.Vector3(src.x + 0.32, yWire + 0.05, src.z),
                new THREE.Vector3(midX, yWire + 0.05, src.z),
                new THREE.Vector3(midX, yWire + 0.05, z),
                new THREE.Vector3(x - w * 0.45, yWire + 0.05, z),
              ],
            });
          }
        });
      });
    }
  }

  setState(rtlState) {
    const prevTick = this.state?.clockTick ?? 0;
    const nextTick = rtlState.clockTick ?? 0;
    if (nextTick !== prevTick) {
      this.clockFlash = 1.0;
    }

    const sig = JSON.stringify({
      code: rtlState.code,
      inputs: rtlState.inputs,
      regState: rtlState.regState,
    });
    this.state = { ...rtlState };

    if (sig !== this._lastSig) {
      this._lastSig = sig;
      this.synth = synthesizeVerilog(rtlState.code, rtlState.inputs, rtlState.regState);
      this._rebuildFromSynthesis(this.synth);
    }
  }

  update(dt, elapsed) {
    this.clockFlash = Math.max(0, this.clockFlash - dt * 1.8);
    this.dffGlowMats.forEach((mat) => {
      mat.emissiveIntensity = 0.22 + this.clockFlash * 0.95;
    });

    const hasActive = this.wirePaths.length > 0;
    this.particleMat.opacity = hasActive ? 0.92 : 0.0;
    if (!hasActive) return;

    const posAttr = this.particles.geometry.attributes.position;
    const arr = posAttr.array;

    for (let i = 0; i < this.particleCount; i++) {
      const ps = this.pState[i];
      ps.t = (ps.t + dt * ps.speed * 0.9) % 1.0;
      const path = this.wirePaths[ps.pathIdx % this.wirePaths.length].pts;
      const segF = ps.t * 3;
      const sIdx = Math.min(2, Math.floor(segF));
      const u = segF - sIdx;
      const a = path[sIdx];
      const b = path[sIdx + 1];
      arr[i * 3] = a.x + (b.x - a.x) * u;
      arr[i * 3 + 1] = a.y + Math.sin(elapsed * 6 + i) * 0.012;
      arr[i * 3 + 2] = a.z + (b.z - a.z) * u;
    }
    posAttr.needsUpdate = true;
  }

  getDefaultCamera() {
    return {
      pos: [5.4, 5.5, 6.8],
      target: [0, 0.75, 0],
    };
  }

  dispose() {
    this._clearDynamic();
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    this.particleMat.map?.dispose();
    this.particleMat.dispose();
  }
}
