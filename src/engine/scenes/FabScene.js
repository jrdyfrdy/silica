import * as THREE from 'three';
import {
  createBeveledBoxGeometry,
  createCarrierSpriteTexture,
  createUvBeamMaterial,
  tagInspectable,
} from '../materials';
import { analyzeMaskGrid, LAYER, MASK_COLS, MASK_ROWS } from '../physics';

const CELL_SIZE = 0.48;
const GRID_W = MASK_COLS * CELL_SIZE; // 6.72
const GRID_D = MASK_ROWS * CELL_SIZE; // 4.80

function cellToWorld(r, c) {
  const x = (c - (MASK_COLS - 1) / 2) * CELL_SIZE;
  const z = (r - (MASK_ROWS - 1) / 2) * CELL_SIZE;
  return { x, z };
}

export class FabScene {
  constructor(materials, clippingPlanes, quality = 'high') {
    this.group = new THREE.Group();
    this.materials = materials;
    this.clippingPlanes = clippingPlanes;
    this.quality = quality;

    this.state = { step: 5, grid: new Array(MASK_COLS * MASK_ROWS).fill(0) };
    this.analysis = analyzeMaskGrid(this.state.grid);
    this.smoothStep = 5;

    // Layer container groups (rebuilt when mask grid changes)
    this.dynamicRoot = new THREE.Group();
    this.group.add(this.dynamicRoot);

    this.layerGroups = {
      wells: new THREE.Group(),
      photoresist: new THREE.Group(),
      reticle: new THREE.Group(),
      poly: new THREE.Group(),
      vias: new THREE.Group(),
      metal: new THREE.Group(),
      transistors: new THREE.Group(),
      drc: new THREE.Group(),
    };
    Object.values(this.layerGroups).forEach((g) => this.dynamicRoot.add(g));

    this._buildBaseDieAndOptics();
    this._buildMetalParticles(quality);
  }

  _buildBaseDieAndOptics() {
    const m = this.materials;

    // Bare monocrystalline silicon base die block
    const dieGeo = createBeveledBoxGeometry(GRID_W + 0.36, 0.72, GRID_D + 0.36, 0.045);
    this.baseDie = new THREE.Mesh(dieGeo, m.pSubstrate);
    this.baseDie.position.set(0, 0.36, 0);
    this.baseDie.castShadow = true;
    this.baseDie.receiveShadow = true;
    tagInspectable(this.baseDie, 'substrate');
    this.group.add(this.baseDie);

    // Anodized precision plinth
    const plinth = new THREE.Mesh(
      createBeveledBoxGeometry(GRID_W + 0.72, 0.14, GRID_D + 0.72, 0.03),
      m.darkAnodized
    );
    plinth.position.set(0, -0.07, 0);
    plinth.receiveShadow = true;
    this.group.add(plinth);

    // Lithography Optical Lens Ring & Volumetric Deep-UV Cone (active during Stage 2)
    this.opticsGroup = new THREE.Group();
    const lensRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.12, 16, 48),
      m.darkAnodized
    );
    lensRing.rotation.x = Math.PI / 2;
    lensRing.position.set(0, 5.2, 0);
    tagInspectable(lensRing, 'reticle');
    this.opticsGroup.add(lensRing);

    const lensGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(2.48, 2.48, 0.08, 40),
      m.oxideGlass
    );
    lensGlass.position.set(0, 5.2, 0);
    this.opticsGroup.add(lensGlass);

    this.uvBeamMat = createUvBeamMaterial();
    const beamGeo = new THREE.CylinderGeometry(2.35, 3.65, 4.35, 40, 1, true);
    this.uvBeamMesh = new THREE.Mesh(beamGeo, this.uvBeamMat);
    this.uvBeamMesh.position.set(0, 2.95, 0);
    this.opticsGroup.add(this.uvBeamMesh);

    this.group.add(this.opticsGroup);

    // Translucent Inter-Layer Dielectric (ILD) glass blanket (appears at Stage 4)
    this.ildMat = m.oxideGlass.clone();
    this.ildMat.opacity = 0.0;
    this.ildMesh = new THREE.Mesh(
      createBeveledBoxGeometry(GRID_W + 0.12, 0.24, GRID_D + 0.12, 0.02),
      this.ildMat
    );
    this.ildMesh.position.set(0, 0.96, 0);
    tagInspectable(this.ildMesh, 'oxide');
    this.group.add(this.ildMesh);
  }

  _buildMetalParticles(quality) {
    const count = quality === 'ultra' ? 420 : quality === 'high' ? 280 : 160;
    this.particleCount = count;
    const pos = new Float32Array(count * 3);
    this.metalCells = [];
    this.particleState = Array.from({ length: count }, () => ({
      idx: 0,
      phase: Math.random(),
      speed: 0.6 + Math.random() * 0.8,
      jitterX: (Math.random() - 0.5) * 0.18,
      jitterZ: (Math.random() - 0.5) * 0.18,
    }));

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.particleMat = new THREE.PointsMaterial({
      map: createCarrierSpriteTexture(),
      color: 0x62e5fc,
      size: 0.2,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      clippingPlanes: this.clippingPlanes,
    });
    this.particles = new THREE.Points(geo, this.particleMat);
    this.particles.frustumCulled = false;
    this.group.add(this.particles);
  }

  _clearDynamicLayers() {
    Object.values(this.layerGroups).forEach((grp) => {
      while (grp.children.length > 0) {
        const ch = grp.children[0];
        grp.remove(ch);
        ch.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material && o.material.userData?.owned) o.material.dispose();
        });
      }
    });
  }

  _rebuildFromGrid(grid) {
    this._clearDynamicLayers();
    this.analysis = analyzeMaskGrid(grid);
    const m = this.materials;

    // Shared reusable geometries per rebuild
    const wellGeo = new THREE.BoxGeometry(CELL_SIZE * 1.01, 0.1, CELL_SIZE * 1.01);
    const diffGeo = new THREE.BoxGeometry(CELL_SIZE * 0.96, 0.14, CELL_SIZE * 0.96);
    const oxGeo = new THREE.BoxGeometry(CELL_SIZE * 0.92, 0.08, CELL_SIZE * 0.92);
    const polyGeo = new THREE.BoxGeometry(CELL_SIZE * 0.84, 0.22, CELL_SIZE * 0.84);
    const viaGeo = new THREE.CylinderGeometry(0.095, 0.105, 0.42, 12);
    const metalGeo = new THREE.BoxGeometry(CELL_SIZE * 0.92, 0.18, CELL_SIZE * 0.92);
    const reticleChromeGeo = new THREE.BoxGeometry(CELL_SIZE * 0.88, 0.04, CELL_SIZE * 0.88);
    const uvSpotGeo = new THREE.PlaneGeometry(CELL_SIZE * 0.9, CELL_SIZE * 0.9);
    const chanGeo = new THREE.BoxGeometry(CELL_SIZE * 0.92, 0.08, CELL_SIZE * 0.92);

    // Count instances to build super-fast InstancedMeshes (silky 60 FPS even on Ultra!)
    const nwellPos = [];
    const pactPos = [];
    const nactPos = [];
    const tapPos = [];
    const polyPos = [];
    const oxPos = [];
    const viaPos = [];
    const metalPos = [];
    const reticleClearPos = [];
    this.metalCells = [];

    for (let r = 0; r < MASK_ROWS; r++) {
      for (let c = 0; c < MASK_COLS; c++) {
        const v = grid[r * MASK_COLS + c] || 0;
        const { x, z } = cellToWorld(r, c);
        if (v & LAYER.NWELL) nwellPos.push([x, z]);
        if (v & LAYER.PACT) pactPos.push([x, z]);
        if (v & LAYER.NACT) nactPos.push([x, z]);
        if (v & LAYER.TAP) tapPos.push([x, z]);
        if (v & LAYER.POLY) {
          polyPos.push([x, z]);
          if ((v & LAYER.PACT) || (v & LAYER.NACT)) {
            oxPos.push([x, z]);
          }
          reticleClearPos.push([x, z]);
        }
        if (v & LAYER.VIA) viaPos.push([x, z]);
        if (v & LAYER.METAL1) {
          metalPos.push([x, z]);
          this.metalCells.push({ x, z, r, c });
        }
      }
    }

    const dummy = new THREE.Object3D();
    const buildInstanced = (geo, mat, coords, y, targetGroup, inspectorId, castShadow = true) => {
      if (!coords.length) return null;
      const im = new THREE.InstancedMesh(geo, mat, coords.length);
      im.castShadow = castShadow;
      im.receiveShadow = true;
      coords.forEach(([x, z], idx) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        im.setMatrixAt(idx, dummy.matrix);
      });
      im.instanceMatrix.needsUpdate = true;
      tagInspectable(im, inspectorId);
      targetGroup.add(im);
      return im;
    };

    // Stage 1: N-Well + P+/N+ Active Diffusions + Sky130 Latch-Up Taps (ntap/ptap)
    buildInstanced(wellGeo, m.nWell, nwellPos, 0.72, this.layerGroups.wells, 'nwell', false);
    buildInstanced(diffGeo, m.pPlus, pactPos, 0.75, this.layerGroups.wells, 'nwell', true);
    buildInstanced(diffGeo, m.nPlus, nactPos, 0.75, this.layerGroups.wells, 'substrate', true);
    if (tapPos.length) {
      const tapMat = new THREE.MeshStandardMaterial({
        color: 0x3ec99a,
        emissive: 0x1b7a5a,
        emissiveIntensity: 0.32,
        metalness: 0.56,
        roughness: 0.24,
        side: THREE.DoubleSide,
        clippingPlanes: this.clippingPlanes,
      });
      tapMat.userData.owned = true;
      buildInstanced(diffGeo, tapMat, tapPos, 0.77, this.layerGroups.wells, 'wellTap', true);
    }

    // Stage 2: Golden Photoresist Coating + Projected UV Light Pattern + Quartz Reticle
    const prMesh = new THREE.Mesh(
      createBeveledBoxGeometry(GRID_W + 0.14, 0.14, GRID_D + 0.14, 0.02),
      m.photoresist
    );
    prMesh.position.set(0, 0.85, 0);
    tagInspectable(prMesh, 'reticle');
    this.layerGroups.photoresist.add(prMesh);

    if (reticleClearPos.length) {
      const uvSpotMat = new THREE.MeshBasicMaterial({
        color: 0x72ecff,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      uvSpotMat.userData.owned = true;
      const spotIm = new THREE.InstancedMesh(uvSpotGeo, uvSpotMat, reticleClearPos.length);
      reticleClearPos.forEach(([x, z], idx) => {
        dummy.position.set(x, 0.935, z);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        spotIm.setMatrixAt(idx, dummy.matrix);
      });
      spotIm.instanceMatrix.needsUpdate = true;
      this.layerGroups.photoresist.add(spotIm);
    }

    // Floating Hollow Quartz Reticle Frame (4 precision perimeter rails so UV light shines cleanly through!)
    const railThick = 0.22;
    const outerW = GRID_W + 0.68;
    const outerD = GRID_D + 0.68;
    const railTop = new THREE.Mesh(createBeveledBoxGeometry(outerW, 0.14, railThick, 0.02), m.darkAnodized);
    railTop.position.set(0, 0, -outerD / 2 + railThick / 2);
    const railBot = new THREE.Mesh(createBeveledBoxGeometry(outerW, 0.14, railThick, 0.02), m.darkAnodized);
    railBot.position.set(0, 0, outerD / 2 - railThick / 2);
    const railL = new THREE.Mesh(createBeveledBoxGeometry(railThick, 0.14, outerD - railThick * 2, 0.02), m.darkAnodized);
    railL.position.set(-outerW / 2 + railThick / 2, 0, 0);
    const railR = new THREE.Mesh(createBeveledBoxGeometry(railThick, 0.14, outerD - railThick * 2, 0.02), m.darkAnodized);
    railR.position.set(outerW / 2 - railThick / 2, 0, 0);
    [railTop, railBot, railL, railR].forEach((rMesh) => {
      tagInspectable(rMesh, 'reticle');
      this.layerGroups.reticle.add(rMesh);
    });

    const quartzPlate = new THREE.Mesh(
      new THREE.BoxGeometry(GRID_W + 0.24, 0.04, GRID_D + 0.24),
      m.oxideGlass
    );
    tagInspectable(quartzPlate, 'reticle');
    this.layerGroups.reticle.add(quartzPlate);

    // Opaque chrome areas on reticle (everywhere Poly is NOT, leaving glowing apertures!)
    const chromeCoords = [];
    for (let r = 0; r < MASK_ROWS; r++) {
      for (let c = 0; c < MASK_COLS; c++) {
        const v = grid[r * MASK_COLS + c] || 0;
        if (!(v & LAYER.POLY)) {
          const { x, z } = cellToWorld(r, c);
          chromeCoords.push([x, z]);
        }
      }
    }
    buildInstanced(reticleChromeGeo, m.tungsten, chromeCoords, -0.03, this.layerGroups.reticle, 'reticle', false);

    // Stage 3: Gate Oxide & Polysilicon Gates (anchored at y = 0.82)
    this.layerGroups.poly.position.set(0, 0.82, 0);
    buildInstanced(oxGeo, m.oxideGlass, oxPos, 0.03, this.layerGroups.poly, 'oxide', false);
    buildInstanced(polyGeo, m.polysilicon, polyPos, 0.14, this.layerGroups.poly, 'gate', true);

    // Extracted Transistor Channel Beacons (glow right under Poly × Active intersections!)
    const pmosCells = this.analysis.activeGateCells
      .filter((t) => t.type === 'PMOS')
      .map((t) => {
        const p = cellToWorld(t.r, t.c);
        return [p.x, p.z];
      });
    const nmosCells = this.analysis.activeGateCells
      .filter((t) => t.type === 'NMOS')
      .map((t) => {
        const p = cellToWorld(t.r, t.c);
        return [p.x, p.z];
      });

    if (pmosCells.length) {
      const pChanMat = new THREE.MeshBasicMaterial({
        color: 0xf29652,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      pChanMat.userData.owned = true;
      buildInstanced(chanGeo, pChanMat, pmosCells, 0.84, this.layerGroups.transistors, 'channel', false);
    }
    if (nmosCells.length) {
      const nChanMat = new THREE.MeshBasicMaterial({
        color: 0x4ddcf0,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      nChanMat.userData.owned = true;
      buildInstanced(chanGeo, nChanMat, nmosCells, 0.84, this.layerGroups.transistors, 'channel', false);
    }

    // Stage 4: Tungsten Contact Vias (anchored at y = 0.84)
    this.layerGroups.vias.position.set(0, 0.84, 0);
    buildInstanced(viaGeo, m.tungsten, viaPos, 0.21, this.layerGroups.vias, 'via', true);

    // Stage 5: Brushed Copper Metal 1 Interconnects (anchored cleanly atop vias at y = 1.25)
    this.layerGroups.metal.position.set(0, 1.25, 0);
    buildInstanced(metalGeo, m.copper, metalPos, 0.09, this.layerGroups.metal, 'metal1', true);

    // Subtle DRC Warning Rings on cells with issues
    if (this.analysis.drcIssues.length > 0) {
      const ringGeo = new THREE.RingGeometry(0.16, 0.22, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xf59e42,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      });
      ringMat.userData.owned = true;
      this.analysis.drcIssues.forEach((issue) => {
        const { x, z } = cellToWorld(issue.r, issue.c);
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(x, 1.48, z);
        this.layerGroups.drc.add(ring);
      });
    }

    // Assign particles cleanly across available metal cells
    this.particleState.forEach((p, idx) => {
      p.idx = this.metalCells.length ? idx % this.metalCells.length : 0;
    });
  }

  setState(fabState) {
    const firstInit = !this._initialized;
    const gridChanged = !this._lastGridRef || this._lastGridRef !== fabState.grid;
    this.state = { ...fabState };

    if (firstInit) {
      this._initialized = true;
      this.smoothStep = fabState.step;
    }

    if (gridChanged && fabState.grid) {
      this._lastGridRef = fabState.grid;
      this._rebuildFromGrid(fabState.grid);
    }
  }

  update(dt, elapsed) {
    // Crisp, silky physical layer growth across all 6 fabrication stages
    this.smoothStep += (this.state.step - this.smoothStep) * Math.min(1, dt * 11.5);
    if (Math.abs(this.state.step - this.smoothStep) < 0.015) {
      this.smoothStep = this.state.step;
    }
    const s = this.smoothStep;

    const smoothRange = (val, a, b) => Math.max(0, Math.min(1, (val - a) / (b - a)));

    // Stage 1: Well & Active implantation (0.35 -> 1.0)
    const wellP = smoothRange(s, 0.35, 1.0);
    this.layerGroups.wells.visible = wellP > 0.01;
    this.layerGroups.wells.scale.y = Math.max(0.01, wellP);
    this.layerGroups.wells.position.y = (1 - wellP) * 0.65;

    // Stage 2: UV Photolithography Reticle + Golden Photoresist + Volumetric Beam (peaks right at s = 2.0!)
    const lithoBell = Math.max(0, 1 - Math.abs(s - 2.0) * 1.15);
    this.layerGroups.photoresist.visible = lithoBell > 0.02;
    this.layerGroups.reticle.visible = lithoBell > 0.02;
    this.opticsGroup.visible = lithoBell > 0.02;

    if (lithoBell > 0.02) {
      const reticleY = 2.55 + (1 - lithoBell) * 1.8;
      this.layerGroups.reticle.position.y = reticleY;
      this.uvBeamMat.uniforms.uTime.value = elapsed;
      this.uvBeamMat.uniforms.uIntensity.value = lithoBell * 1.25;
    }

    // Stage 3: Oxide & Polysilicon Gates extrude cleanly upward from silicon surface (2.4 -> 3.0)
    const polyP = smoothRange(s, 2.4, 3.0);
    this.layerGroups.poly.visible = polyP > 0.01;
    this.layerGroups.poly.scale.y = Math.max(0.01, polyP);

    // Extracted transistor channels glow once Poly is formed!
    const chanP = smoothRange(s, 2.75, 3.2);
    this.layerGroups.transistors.visible = chanP > 0.01;
    this.layerGroups.transistors.position.y = Math.sin(elapsed * 3.5) * 0.008;

    // Stage 4: Subtle optical ILD glass + Tungsten Contact Vias (3.4 -> 4.0)
    const viaP = smoothRange(s, 3.35, 4.0);
    this.layerGroups.vias.visible = viaP > 0.01;
    this.layerGroups.vias.scale.y = Math.max(0.01, viaP);
    this.ildMesh.visible = viaP > 0.02;
    this.ildMat.opacity = viaP * 0.11;

    // Stage 5: Brushed Copper Metal 1 Damascene Deposition (4.2 -> 5.0)
    const metalP = smoothRange(s, 4.2, 5.0);
    this.layerGroups.metal.visible = metalP > 0.01;
    this.layerGroups.metal.scale.y = Math.max(0.01, metalP);

    // DRC ring subtle pulse
    this.layerGroups.drc.visible = s > 0.8 && this.analysis.drcIssues.length > 0;
    if (this.layerGroups.drc.visible) {
      const pulse = 0.88 + 0.14 * Math.sin(elapsed * 6.0);
      this.layerGroups.drc.children.forEach((ring) => ring.scale.set(pulse, pulse, 1));
    }

    // Live Powered-Up Signal Particles gliding along the user's Copper Metal 1 tracks at Stage 5!
    const powerUp = smoothRange(s, 4.78, 5.0);
    this.particleMat.opacity = powerUp * 0.92;
    if (powerUp > 0.02 && this.metalCells.length > 1) {
      const posAttr = this.particles.geometry.attributes.position;
      const arr = posAttr.array;
      const len = this.metalCells.length;

      for (let i = 0; i < this.particleCount; i++) {
        const ps = this.particleState[i];
        ps.phase += dt * ps.speed * 1.4;
        if (ps.phase >= 1.0) {
          ps.phase -= 1.0;
          ps.idx = (ps.idx + 1) % len;
        }
        const a = this.metalCells[ps.idx % len];
        const b = this.metalCells[(ps.idx + 1) % len];
        const dist = Math.hypot(b.x - a.x, b.z - a.z);
        const t = ps.phase;
        let x, z;
        if (dist < CELL_SIZE * 1.5) {
          x = a.x + (b.x - a.x) * t + ps.jitterX * 0.5;
          z = a.z + (b.z - a.z) * t + ps.jitterZ * 0.5;
        } else {
          x = a.x + Math.cos(elapsed * 3.0 + i) * 0.14;
          z = a.z + Math.sin(elapsed * 3.0 + i) * 0.14;
        }
        arr[i * 3] = x;
        arr[i * 3 + 1] = 1.46 + Math.sin(elapsed * 5 + i) * 0.025;
        arr[i * 3 + 2] = z;
      }
      posAttr.needsUpdate = true;
    }
  }

  getDefaultCamera() {
    return {
      pos: [7.1, 5.8, 7.6],
      target: [0, 1.45, 0],
    };
  }

  dispose() {
    this._clearDynamicLayers();
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    this.uvBeamMat.dispose();
    this.ildMat.dispose();
    this.particleMat.map?.dispose();
    this.particleMat.dispose();
  }
}
