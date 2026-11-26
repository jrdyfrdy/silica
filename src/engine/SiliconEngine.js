import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import {
  createCleanroomEnvironment,
  createIridescentWaferMaterial,
  createMaterialLibrary,
  tagInspectable,
} from './materials';
import { MosfetScene } from './scenes/MosfetScene';
import { CmosScene } from './scenes/CmosScene';
import { FabScene } from './scenes/FabScene';
import { RtlScene } from './scenes/RtlScene';
import { TimingScene } from './scenes/TimingScene';
import { SramScene } from './scenes/SramScene';
import { DieScene } from './scenes/DieScene';

const OpticalFinishShader = {
  uniforms: {
    tDiffuse: { value: null },
    uVignette: { value: 0.24 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);

      // Extremely subtle optical edge separation (photographic lens realism, never gaudy)
      float ca = dist * dist * 0.0018;
      float r = texture2D(tDiffuse, vUv + centered * ca).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - centered * ca).b;
      vec3 col = vec3(r, g, b);

      // Gentle cleanroom studio vignette
      float vig = smoothstep(0.95, 0.28, dist);
      col *= mix(1.0 - uVignette, 1.0, vig);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export function detectRecommendedQuality() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return 'balanced';
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '' : '';
    const lowEnd = /swiftshader|llvmpipe|intel\(r\) hd|mali-4|adreno 3/i.test(rendererStr);
    const highEnd = /rtx|radeon rx|apple m[2-9]|apple m1 pro|apple m1 max|gtx 10[78]|gtx 16|arc a/i.test(rendererStr);
    if (lowEnd) return 'balanced';
    if (highEnd) return 'ultra';
    return 'high';
  } catch {
    return 'high';
  }
}

export class SiliconEngine {
  constructor(container, { quality = 'high', onInspect, onFps, onContextLost, onContextRestored } = {}) {
    this.container = container;
    this.quality = quality;
    this.onInspect = onInspect;
    this.onFps = onFps;
    this.onContextLost = onContextLost;
    this.onContextRestored = onContextRestored;

    this.activeChapter = 'mosfet';
    this.introMode = true;
    this.sliceEnabled = false;
    this.sliceValue = 0.5;
    this.disposed = false;
    this.contextLost = false;

    this._lastTime = performance.now();
    this.elapsed = 0;
    this.fpsFrames = 0;
    this.fpsAccum = 0;

    // Smooth camera lerp state
    this.camAnim = null;

    this._initRenderer();
    this._initSceneAndLighting();
    this._initWaferStageAndSliceGuide();
    this._initPostProcessing();
    this._initControlsAndEvents();

    // Scene cache (built lazily per chapter, rebuilt if quality changes)
    this.scenes = {};
    this._ensureScene('mosfet');
    this._activateChapter('mosfet', true);

    this._boundLoop = this._loop.bind(this);
    this.rafId = requestAnimationFrame(this._boundLoop);
  }

  _initRenderer() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
      preserveDrawingBuffer: false,
    });
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.localClippingEnabled = true;

    this.container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 120);
    this.camera.position.set(5.4, 4.1, 6.2);

    this._applyDpr();
  }

  _applyDpr() {
    const maxDpr = this.quality === 'ultra' ? 2.0 : this.quality === 'high' ? 1.65 : 1.25;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  }

  _initSceneAndLighting() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b0e13);
    this.scene.fog = new THREE.FogExp2(0x0b0e13, 0.024);

    // Custom Cleanroom HDR Studio Reflection Map
    this.envTexture = createCleanroomEnvironment(this.renderer);
    this.scene.environment = this.envTexture;
    this.scene.environmentIntensity = 1.05;

    // Global 3D Cross-Section Clipping Plane
    this.slicePlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 100);
    this.clippingPlanes = [this.slicePlane];

    // Shared PBR Material Library
    this.materials = createMaterialLibrary(this.clippingPlanes);

    // 3-Point Cleanroom Studio Lights
    const hemi = new THREE.HemisphereLight(0xc2dcf2, 0x161b24, 0.55);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xf2f7ff, 2.15);
    this.keyLight.position.set(6.5, 11.5, 7.5);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 32;
    const d = 7.5;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this._updateShadowResolution();
    this.scene.add(this.keyLight);

    // Warm copper left-rear studio rim
    const warmRim = new THREE.DirectionalLight(0xf7b980, 1.3);
    warmRim.position.set(-8, 5.5, -5);
    this.scene.add(warmRim);

    // Actinic cyan right accent fill
    const coolRim = new THREE.DirectionalLight(0x6ad8f0, 0.95);
    coolRim.position.set(8.5, 4.2, -6.5);
    this.scene.add(coolRim);

    // Seamless infinite obsidian shadow-catcher floor (zero horizon seam!)
    const floorMat = new THREE.ShadowMaterial({
      opacity: 0.52,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.37;
    floor.receiveShadow = true;
    this.scene.add(floor);
  }

  _updateShadowResolution() {
    const res = this.quality === 'ultra' ? 2048 : this.quality === 'high' ? 1536 : 1024;
    if (this.keyLight.shadow.mapSize.x !== res) {
      this.keyLight.shadow.mapSize.set(res, res);
      if (this.keyLight.shadow.map) {
        this.keyLight.shadow.map.dispose();
        this.keyLight.shadow.map = null;
      }
    }
  }

  _initWaferStageAndSliceGuide() {
    // Signature Photorealistic Iridescent Silicon Wafer Pedestal (Chapters 1–3)
    this.waferGroup = new THREE.Group();
    this.waferMat = createIridescentWaferMaterial();

    const waferDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(5.55, 5.62, 0.22, 96),
      this.waferMat
    );
    waferDisc.position.y = -0.25;
    waferDisc.receiveShadow = true;
    tagInspectable(waferDisc, 'wafer');
    this.waferGroup.add(waferDisc);

    // Precision brushed titanium chamfered outer chuck collar
    const chuckRing = new THREE.Mesh(
      new THREE.TorusGeometry(5.68, 0.08, 16, 96),
      this.materials.darkAnodized
    );
    chuckRing.rotation.x = Math.PI / 2;
    chuckRing.position.y = -0.26;
    this.waferGroup.add(chuckRing);

    this.scene.add(this.waferGroup);

    // Delicate Optical Laser Cross-Section Frame (shown ONLY while Slice is active)
    this.sliceGuide = new THREE.Group();
    const frameW = 7.4;
    const frameH = 3.2;
    const borderGeo = new THREE.EdgesGeometry(new THREE.PlaneGeometry(frameW, frameH));
    const borderMat = new THREE.LineBasicMaterial({
      color: 0x56d8ee,
      transparent: true,
      opacity: 0.45,
    });
    const border = new THREE.LineSegments(borderGeo, borderMat);
    border.position.y = 1.45;
    this.sliceGuide.add(border);

    const glassMat = new THREE.MeshBasicMaterial({
      color: 0x4fd1e5,
      transparent: true,
      opacity: 0.04,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(frameW, frameH), glassMat);
    glass.position.y = 1.45;
    this.sliceGuide.add(glass);

    this.sliceGuide.visible = false;
    this.scene.add(this.sliceGuide);
  }

  _initPostProcessing() {
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }

    if (this.quality === 'balanced') {
      return;
    }

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const dpr = this.renderer.getPixelRatio();

    const rtParams = {
      type: THREE.HalfFloatType,
      samples: this.quality === 'ultra' ? 4 : 2,
    };
    const renderTarget = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(w * dpr)),
      Math.max(1, Math.floor(h * dpr)),
      rtParams
    );

    this.composer = new EffectComposer(this.renderer, renderTarget);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(w, h);

    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    // Restrained, photographic cleanroom bloom — luminous accents glow without blowing out copper
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(w, h),
      this.quality === 'ultra' ? 0.3 : 0.22,
      this.quality === 'ultra' ? 0.55 : 0.46,
      0.86
    );
    this.composer.addPass(this.bloomPass);

    if (this.quality === 'ultra') {
      this.opticalPass = new ShaderPass(OpticalFinishShader);
      this.composer.addPass(this.opticalPass);
    }

    this.composer.addPass(new OutputPass());
  }

  _initControlsAndEvents() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.enablePan = false;
    this.controls.minDistance = 3.2;
    this.controls.maxDistance = 17.5;
    this.controls.minPolarAngle = 0.18;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.target.set(0, 1.15, 0);

    // Yield automatic camera glide immediately if user interacts
    this.controls.addEventListener('start', () => {
      this.camAnim = null;
    });

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this._downPos = null;

    this._onPointerDown = (e) => {
      if (e.button !== 0) return;
      this._downPos = { x: e.clientX, y: e.clientY };
    };

    this._onPointerUp = (e) => {
      if (!this._downPos || this.introMode) return;
      const dist = Math.hypot(e.clientX - this._downPos.x, e.clientY - this._downPos.y);
      this._downPos = null;
      if (dist > 5) return; // User was orbiting, not clicking to inspect

      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.pointer, this.camera);
      const targets = [];
      const activeScene = this.scenes[this.activeChapter];
      if (activeScene) targets.push(activeScene.group);
      if (this.waferGroup.visible) targets.push(this.waferGroup);

      const hits = this.raycaster.intersectObjects(targets, true);
      const validHit = hits.find((h) => {
        if (!h.object.userData?.inspectorId) return false;
        if (!h.object.visible) return false;
        // Skip geometry sliced away by the active cross-section clipping plane
        if (this.sliceEnabled && this.slicePlane.distanceToPoint(h.point) < -0.01) {
          return false;
        }
        return true;
      });

      if (validHit && this.onInspect) {
        this.onInspect(validHit.object.userData.inspectorId, {
          x: e.clientX,
          y: e.clientY,
        });
      } else if (this.onInspect) {
        this.onInspect(null, null);
      }
    };

    this._onResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      if (this.composer) {
        this.composer.setPixelRatio(this.renderer.getPixelRatio());
        this.composer.setSize(w, h);
      }
    };

    this._onContextLost = (e) => {
      e.preventDefault();
      this.contextLost = true;
      if (this.onContextLost) this.onContextLost();
    };

    this._onContextRestored = () => {
      if (this.disposed) return;
      this.contextLost = false;
      this._initPostProcessing();
      this._lastTime = performance.now();
      if (this.onContextRestored) this.onContextRestored();
    };

    this.renderer.domElement.addEventListener('pointerdown', this._onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this._onPointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this._onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this._onContextRestored);
    window.addEventListener('resize', this._onResize);
  }

  _ensureScene(chapterId) {
    if (this.scenes[chapterId]) return this.scenes[chapterId];
    let instance;
    if (chapterId === 'mosfet') {
      instance = new MosfetScene(this.materials, this.clippingPlanes, this.quality);
    } else if (chapterId === 'cmos') {
      instance = new CmosScene(this.materials, this.clippingPlanes, this.quality);
    } else if (chapterId === 'fab') {
      instance = new FabScene(this.materials, this.clippingPlanes, this.quality);
    } else if (chapterId === 'rtl') {
      instance = new RtlScene(this.materials, this.clippingPlanes, this.quality);
    } else if (chapterId === 'timing') {
      instance = new TimingScene(this.materials, this.clippingPlanes, this.quality);
    } else if (chapterId === 'sram') {
      instance = new SramScene(this.materials, this.clippingPlanes, this.quality);
    } else {
      instance = new DieScene(this.materials, this.clippingPlanes, this.quality);
    }
    instance.group.visible = false;
    this.scene.add(instance.group);
    this.scenes[chapterId] = instance;
    return instance;
  }

  _activateChapter(chapterId, instant = false) {
    this.activeChapter = chapterId;
    const next = this._ensureScene(chapterId);

    for (const [id, sc] of Object.entries(this.scenes)) {
      sc.group.visible = id === chapterId;
    }

    // Wafer pedestal anchors device/cell/RTL/timing/SRAM benches; Tapeout BGA sits directly on studio floor
    this.waferGroup.visible = chapterId !== 'die';

    const cam = next.getDefaultCamera();
    if (instant) {
      this.camera.position.set(...cam.pos);
      this.controls.target.set(...cam.target);
      this.controls.update();
      this.camAnim = null;
    } else {
      this.flyToCamera(cam);
    }
  }

  flyToCamera(pose, duration = 0.85) {
    this.camAnim = {
      startPos: this.camera.position.clone(),
      endPos: new THREE.Vector3(...pose.pos),
      startTarget: this.controls.target.clone(),
      endTarget: new THREE.Vector3(...pose.target),
      t: 0,
      duration,
    };
  }

  getCameraPose() {
    return {
      pos: [this.camera.position.x, this.camera.position.y, this.camera.position.z],
      target: [this.controls.target.x, this.controls.target.y, this.controls.target.z],
    };
  }

  setCameraPose(pose) {
    if (!pose?.pos || !pose?.target) return;
    this.camera.position.set(...pose.pos);
    this.controls.target.set(...pose.target);
    this.controls.update();
    this.camAnim = null;
  }

  resetCamera() {
    const active = this.scenes[this.activeChapter];
    if (active) this.flyToCamera(active.getDefaultCamera(), 0.7);
  }

  setUiMode(mode) {
    this.uiMode = mode === 'studio' ? 'studio' : 'focus';
    for (const sc of Object.values(this.scenes)) {
      sc.setUiMode?.(this.uiMode);
    }
  }

  _syncActiveSceneLabels() {
    const active = this.scenes[this.activeChapter];
    if (active?.setLabelsVisible) {
      active.setLabelsVisible(!this.introMode && !this._spotlightTarget);
    }
  }

  setIntroMode(active) {
    this.introMode = Boolean(active);
    this._syncActiveSceneLabels();
  }

  /**
   * Project a 3D world-space coordinate [x, y, z] into viewport pixel coordinates.
   * Returns { x, y, visible } where visible is true if in front of the camera.
   */
  projectWorldPoint(worldPos) {
    if (!worldPos || worldPos.length < 3 || !this.camera || !this.renderer) {
      return { x: 0, y: 0, visible: false };
    }
    const v = new THREE.Vector3(worldPos[0], worldPos[1], worldPos[2]);
    v.project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    const x = (v.x * 0.5 + 0.5) * rect.width + rect.left;
    const y = (-v.y * 0.5 + 0.5) * rect.height + rect.top;
    const visible = v.z >= -1 && v.z <= 1;
    return { x, y, visible };
  }

  /**
   * Track a 3D world-space point per frame for smooth 3D Part Spotlight callouts.
   * Only invokes callback when screen coordinates shift meaningfully (zero idle re-renders).
   */
  setSpotlightTarget(worldPos, onTrack) {
    if (!worldPos || typeof onTrack !== 'function') {
      this._spotlightTarget = null;
      this._spotlightCb = null;
      this._lastSpotlightScreen = null;
      this._syncActiveSceneLabels();
      return;
    }
    this._spotlightTarget = [worldPos[0], worldPos[1], worldPos[2]];
    this._spotlightCb = onTrack;
    this._lastSpotlightScreen = null;
    this._syncActiveSceneLabels();
    const initial = this.projectWorldPoint(this._spotlightTarget);
    this._lastSpotlightScreen = initial;
    onTrack(initial);
  }

  setQuality(quality) {
    if (this.quality === quality) return;
    this.quality = quality;
    this._applyDpr();
    this._updateShadowResolution();
    this._initPostProcessing();

    // Rebuild chapter scenes cleanly so particle density adapts to the chosen preset
    const prevState = this._lastSyncedState;
    for (const sc of Object.values(this.scenes)) {
      this.scene.remove(sc.group);
      sc.dispose();
    }
    this.scenes = {};
    this._ensureScene(this.activeChapter);
    this._activateChapter(this.activeChapter, true);
    if (prevState) {
      this.syncState(prevState, true);
    }
  }

  syncState(appState, skipCameraTransition = false) {
    this._lastSyncedState = appState;

    if (appState.chapter !== this.activeChapter) {
      this._activateChapter(appState.chapter, skipCameraTransition);
    }

    // Cross-section clipping slicer
    this.sliceEnabled = Boolean(appState.sliceEnabled);
    this.sliceValue = appState.sliceValue ?? 0.5;
    if (this.sliceEnabled) {
      const span =
        this.activeChapter === 'die'
          ? 3.5
          : this.activeChapter === 'mosfet'
            ? 1.85
            : this.activeChapter === 'sram'
              ? 2.75
              : 2.85;
      const zCut = (1 - this.sliceValue * 2) * span;
      this.slicePlane.constant = zCut;
      this.sliceGuide.visible = true;
      this.sliceGuide.position.z = zCut;
    } else {
      this.slicePlane.constant = 100;
      this.sliceGuide.visible = false;
    }

    const active = this._ensureScene(this.activeChapter);
    active.setUiMode?.(this.uiMode || 'focus');
    this._syncActiveSceneLabels();
    if (this.activeChapter === 'mosfet') {
      active.setState(appState.mosfet);
    } else if (this.activeChapter === 'cmos') {
      active.setState(appState.cmos);
    } else if (this.activeChapter === 'fab') {
      active.setState(appState.fab);
    } else if (this.activeChapter === 'rtl') {
      active.setState(appState.rtl);
    } else if (this.activeChapter === 'timing') {
      active.setState(appState.timing);
    } else if (this.activeChapter === 'sram') {
      active.setState(appState.sram);
    } else if (this.activeChapter === 'die') {
      active.setState(appState.die);
    }
  }

  _loop() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this._boundLoop);
    if (this.contextLost) return;

    const now = performance.now();
    const dt = Math.min((now - this._lastTime) / 1000, 0.05);
    this._lastTime = now;
    this.elapsed += dt;

    // Smoothed FPS reporting (~twice per second)
    this.fpsFrames++;
    this.fpsAccum += dt;
    if (this.fpsAccum >= 0.55) {
      if (this.onFps) {
        this.onFps(Math.round(this.fpsFrames / this.fpsAccum));
      }
      this.fpsFrames = 0;
      this.fpsAccum = 0;
    }

    // Gentle keynote idle orbit during the opening title overlay
    if (this.introMode) {
      const r = 8.4;
      const angle = this.elapsed * 0.14 + 0.88;
      this.camera.position.set(
        Math.cos(angle) * r,
        3.9 + Math.sin(this.elapsed * 0.25) * 0.2,
        Math.sin(angle) * r
      );
      this.controls.target.set(-0.95, 0.72, 0.2);
    } else if (this.camAnim) {
      this.camAnim.t += dt / this.camAnim.duration;
      const p = Math.min(1, this.camAnim.t);
      const ease = 1 - Math.pow(1 - p, 3);
      this.camera.position.lerpVectors(this.camAnim.startPos, this.camAnim.endPos, ease);
      this.controls.target.lerpVectors(this.camAnim.startTarget, this.camAnim.endTarget, ease);
      if (p >= 1) this.camAnim = null;
    }

    this.controls.update();

    // Track active 3D Part Spotlight into 2D screen coordinates only when moved >= 0.75px
    if (this._spotlightTarget && this._spotlightCb) {
      const proj = this.projectWorldPoint(this._spotlightTarget);
      const prev = this._lastSpotlightScreen;
      if (
        !prev ||
        prev.visible !== proj.visible ||
        Math.abs(prev.x - proj.x) >= 0.75 ||
        Math.abs(prev.y - proj.y) >= 0.75
      ) {
        this._lastSpotlightScreen = proj;
        this._spotlightCb(proj);
      }
    }

    // Subtle slow wafer rotation for living Fresnel iridescence
    if (this.waferGroup.visible) {
      this.waferGroup.rotation.y += dt * 0.04;
      this.waferMat.uniforms.uTime.value = this.elapsed;
    }

    const active = this.scenes[this.activeChapter];
    if (active) {
      active.update(dt, this.elapsed, this.camera);
    }

    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);

    this.renderer.domElement.removeEventListener('pointerdown', this._onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this._onPointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this._onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this._onContextRestored);
    window.removeEventListener('resize', this._onResize);

    for (const sc of Object.values(this.scenes)) {
      sc.dispose();
    }
    this.waferMat.dispose();
    this.envTexture?.dispose();
    this.materials._textures?.forEach((t) => t.dispose());
    Object.values(this.materials).forEach((m) => {
      if (m && typeof m.dispose === 'function') m.dispose();
    });
    this.composer?.dispose();
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
