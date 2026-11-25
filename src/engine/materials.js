import * as THREE from 'three';

/**
 * Generates an HDR studio cleanroom environment texture using PMREMGenerator.
 * Gives brushed copper, tungsten vias, gold bond wires, and polished silicon
 * authentic, razor-sharp specular studio reflections.
 */
export function createCleanroomEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b0e13);

  // Overhead primary cleanroom diffuser bank
  const topPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.45, 2.75), side: THREE.DoubleSide })
  );
  topPanel.position.set(0, 9, 0);
  topPanel.rotation.x = Math.PI / 2;
  envScene.add(topPanel);

  // Warm tungsten-copper left key softbox
  const leftPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.75, 1.15), side: THREE.DoubleSide })
  );
  leftPanel.position.set(-10, 4.5, 4);
  leftPanel.lookAt(0, 0, 0);
  envScene.add(leftPanel);

  // Actinic cyan-ice right rim strip
  const rightPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 5),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 2.15, 2.55), side: THREE.DoubleSide })
  );
  rightPanel.position.set(10, 3.8, -3);
  rightPanel.lookAt(0, 0, 0);
  envScene.add(rightPanel);

  // Rear crisp silver hairline rim light
  const backStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 2.4),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 2.1, 2.35), side: THREE.DoubleSide })
  );
  backStrip.position.set(0, 5.5, -11);
  backStrip.lookAt(0, 0, 0);
  envScene.add(backStrip);

  // Soft dark studio floor bounce
  const floorPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 26),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.14, 0.17, 0.22), side: THREE.DoubleSide })
  );
  floorPanel.position.set(0, -6, 0);
  floorPanel.rotation.x = -Math.PI / 2;
  envScene.add(floorPanel);

  const envRT = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  return envRT.texture;
}

/**
 * Procedural anisotropic brushed metal CanvasTexture (bump + roughness)
 */
function createBrushedMetalTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const shade = 112 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, size, 1);
  }
  for (let i = 0; i < 420; i++) {
    const y = Math.random() * size;
    const x = Math.random() * size;
    const len = 24 + Math.random() * 140;
    const bright = Math.random() > 0.5 ? 168 : 88;
    ctx.fillStyle = `rgba(${bright},${bright},${bright},0.32)`;
    ctx.fillRect(x, y, len, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/**
 * Procedural subtle frosted micro-grain texture for SiO2 glass & ceramic
 */
function createMicroGrainTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = 118 + Math.floor(Math.random() * 26);
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

/**
 * Analytical soft radial glow sprite for electron/hole carrier particles
 */
export function createCarrierSpriteTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const grad = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.22, 'rgba(235, 250, 255, 0.92)');
  grad.addColorStop(0.55, 'rgba(140, 225, 245, 0.34)');
  grad.addColorStop(1.0, 'rgba(80, 180, 220, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Custom GLSL Thin-Film Iridescent Monocrystalline Silicon Wafer Shader.
 * Simulates real silicon wafer lithography diffraction shimmer as you orbit.
 */
export function createIridescentWaferMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uLightDir1: { value: new THREE.Vector3(0.5, 0.85, 0.45).normalize() },
      uLightDir2: { value: new THREE.Vector3(-0.6, 0.65, -0.45).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec2 vLocalXZ;

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vLocalXZ = position.xz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uLightDir1;
      uniform vec3 uLightDir2;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec2 vLocalXZ;

      // Subtle optical thin-film spectral palette (silver -> teal -> warm copper -> gold)
      vec3 thinFilmColor(float phase) {
        vec3 a = vec3(0.22, 0.26, 0.31);
        vec3 b = vec3(0.18, 0.21, 0.19);
        vec3 c = vec3(1.0, 1.0, 1.0);
        vec3 d = vec3(0.06, 0.24, 0.36);
        return a + b * cos(6.28318 * (c * phase + d));
      }

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 3.2);

        float radius = length(vLocalXZ);

        // Micro-die lithography pattern (extremely refined, visible on wafer pedestal)
        vec2 dieCoord = abs(fract(vLocalXZ * 0.95) - 0.5);
        float dieLine = smoothstep(0.475, 0.495, max(dieCoord.x, dieCoord.y));
        float subDie = smoothstep(0.46, 0.495, max(abs(fract(vLocalXZ * 3.8) - 0.5).x, abs(fract(vLocalXZ * 3.8) - 0.5).y));

        // Mask out outer bevel ring cleanly
        float innerMask = 1.0 - smoothstep(4.9, 5.25, radius);

        // Anisotropic diffraction phase depends on view angle + radial position
        float viewAngle = atan(V.z, V.x);
        float diffPhase = ndotv * 1.45 + 0.16 * sin(viewAngle * 2.0 + vLocalXZ.x * 0.45) + 0.08 * cos(vLocalXZ.y * 0.55);
        vec3 iridescence = thinFilmColor(diffPhase);

        // Specular highlights from two cleanroom studio light banks
        vec3 H1 = normalize(uLightDir1 + V);
        vec3 H2 = normalize(uLightDir2 + V);
        float spec1 = pow(max(dot(N, H1), 0.0), 96.0);
        float spec2 = pow(max(dot(N, H2), 0.0), 48.0);

        // Base mirror dark monocrystalline silicon
        vec3 baseSilicon = vec3(0.085, 0.102, 0.128);
        vec3 microPattern = iridescence * (0.34 + 0.36 * dieLine + 0.14 * subDie) * innerMask;

        // Soft studio reflection + warm/cool specular accents
        vec3 color = mix(baseSilicon, microPattern, 0.52 + 0.38 * fresnel);
        color += vec3(0.68, 0.86, 0.96) * spec1 * 0.65;
        color += vec3(0.95, 0.66, 0.42) * spec2 * 0.38;
        color += vec3(0.32, 0.52, 0.62) * fresnel * 0.28;

        // Clean dark beveled edge ring
        float edgeBevel = smoothstep(5.2, 5.45, radius);
        color = mix(color, vec3(0.16, 0.19, 0.23), edgeBevel * 0.75);

        // Subtle soft fade in center directly under device footprint so hero pops
        float centerShadow = smoothstep(0.6, 3.2, radius);
        color *= (0.72 + 0.28 * centerShadow);

        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}

/**
 * Custom GLSL MOSFET Depletion + Inversion Channel Volume Shader.
 * Visualizes:
 * - Dynamic curved depletion region growing beneath the oxide
 * - Luminous inversion channel connecting Source -> Drain
 * - Smooth Drain-side pinch-off in Saturation!
 * Supports Three.js hardware clipping planes cleanly.
 */
export function createMosfetChannelMaterial(clippingPlanes) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    clipping: true,
    clippingPlanes,
    uniforms: {
      uTime: { value: 0 },
      uChannelStrength: { value: 0.0 },
      uDepletionDepth: { value: 0.18 },
      uPinchOff: { value: 0.0 },
      uIsPmos: { value: 0.0 },
      uCarrierSpeed: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      #include <clipping_planes_pars_vertex>
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;

      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormalDir = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <clipping_planes_pars_fragment>

      uniform float uTime;
      uniform float uChannelStrength;
      uniform float uDepletionDepth;
      uniform float uPinchOff;
      uniform float uIsPmos;
      uniform float uCarrierSpeed;

      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;

      void main() {
        #include <clipping_planes_fragment>

        // vUv.x: 0 (Source) -> 1 (Drain)
        // vUv.y: 0 (bottom of substrate) -> 1 (directly under SiO2 oxide!)
        float x = vUv.x;
        float depthFromOxide = 1.0 - vUv.y;

        // Depletion region dips deeper on the Drain side under higher V_DS
        float drainFlare = mix(1.0, 1.48, x * uPinchOff);
        float depBoundary = uDepletionDepth * drainFlare;
        float inDepletion = smoothstep(depBoundary + 0.08, depBoundary - 0.04, depthFromOxide);
        float depEdgeLine = exp(-pow((depthFromOxide - depBoundary) / 0.032, 2.0));

        // Inversion channel thickness tapers linearly toward Drain based on uPinchOff
        float localThickness = (0.04 + 0.18 * uChannelStrength) * (1.0 - 0.86 * uPinchOff * pow(x, 1.15));
        float inChannel = smoothstep(localThickness + 0.035, 0.0, depthFromOxide) * uChannelStrength;

        // Subtle traveling carrier density wave along the channel
        float flowDir = mix(1.0, -1.0, uIsPmos);
        float wave = 0.82 + 0.18 * sin((x * 16.0 - uTime * (2.5 + uCarrierSpeed * 11.0) * flowDir));
        float fineShimmer = 0.9 + 0.1 * sin(x * 38.0 + uTime * 5.0);

        // Colors: NMOS = Actinic Cyan-Ice, PMOS = Warm Copper-Coral
        vec3 nmosColor = vec3(0.30, 0.86, 0.96);
        vec3 pmosColor = vec3(0.96, 0.56, 0.31);
        vec3 carrierColor = mix(nmosColor, pmosColor, uIsPmos);

        vec3 depTint = mix(vec3(0.10, 0.25, 0.34), vec3(0.32, 0.19, 0.13), uIsPmos);
        vec3 color = depTint * inDepletion * 0.55;
        color += carrierColor * depEdgeLine * 0.42 * (0.25 + 0.75 * uChannelStrength);

        // Luminous inversion core directly beneath oxide
        vec3 hotCore = mix(carrierColor, vec3(0.95, 0.99, 1.0), 0.45 * inChannel);
        color += hotCore * inChannel * 1.45 * wave * fineShimmer;

        float alpha = clamp(inDepletion * 0.34 + depEdgeLine * 0.38 + inChannel * 0.88, 0.0, 0.94);

        // Soft horizontal fade at extreme channel edges
        float xFade = smoothstep(0.0, 0.04, x) * smoothstep(1.0, 0.96, x);
        alpha *= xFade;

        if (alpha < 0.01) discard;
        gl_FragColor = vec4(color, alpha);
      }
    `,
  });
}

/**
 * Custom GLSL Volumetric Deep-UV Photolithography Light Beam Shader (Chapter 3)
 */
export function createUvBeamMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewV;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewV;

      void main() {
        float facing = abs(dot(normalize(vNormalV), normalize(vViewV)));
        float edgeSoft = pow(facing, 1.45);
        float verticalGrad = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float scan = 0.82 + 0.18 * sin(vUv.y * 28.0 + uTime * 7.0);
        float streaks = 0.78 + 0.22 * sin(vUv.x * 42.0 + uTime * 1.2);

        vec3 uvColor = vec3(0.36, 0.85, 1.0);
        float alpha = edgeSoft * verticalGrad * scan * streaks * uIntensity * 0.36;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uvColor, alpha);
      }
    `,
  });
}

/**
 * Shared PBR Material Library used across all 4 chapters.
 */
export function createMaterialLibrary(clippingPlanes) {
  const brushed = createBrushedMetalTexture();
  const grain = createMicroGrainTexture();

  const mats = {
    copper: new THREE.MeshStandardMaterial({
      color: 0xdd894e,
      metalness: 0.91,
      roughness: 0.26,
      roughnessMap: brushed,
      bumpMap: brushed,
      bumpScale: 0.014,
      side: THREE.DoubleSide,
      clippingPlanes,
      clipShadows: true,
    }),
    copperActive: new THREE.MeshStandardMaterial({
      color: 0xeba166,
      emissive: 0xd97336,
      emissiveIntensity: 0.16,
      metalness: 0.88,
      roughness: 0.22,
      roughnessMap: brushed,
      side: THREE.DoubleSide,
      clippingPlanes,
      clipShadows: true,
    }),
    gold: new THREE.MeshStandardMaterial({
      color: 0xe8c166,
      metalness: 0.96,
      roughness: 0.17,
      side: THREE.DoubleSide,
      clippingPlanes,
      clipShadows: true,
    }),
    tungsten: new THREE.MeshStandardMaterial({
      color: 0x8f9aa8,
      metalness: 0.88,
      roughness: 0.3,
      roughnessMap: brushed,
      side: THREE.DoubleSide,
      clippingPlanes,
      clipShadows: true,
    }),
    polysilicon: new THREE.MeshStandardMaterial({
      color: 0x4b5869,
      emissive: 0x000000,
      emissiveIntensity: 0.0,
      metalness: 0.68,
      roughness: 0.28,
      roughnessMap: brushed,
      bumpMap: grain,
      bumpScale: 0.008,
      side: THREE.DoubleSide,
      clippingPlanes,
      clipShadows: true,
    }),
    oxideGlass: new THREE.MeshPhysicalMaterial({
      color: 0xb9e3f7,
      emissive: 0x102c3a,
      emissiveIntensity: 0.12,
      metalness: 0.1,
      roughness: 0.1,
      transparent: true,
      opacity: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      reflectivity: 0.96,
      depthWrite: false,
      roughnessMap: grain,
      clippingPlanes,
    }),
    pSubstrate: new THREE.MeshStandardMaterial({
      color: 0x1c232e,
      metalness: 0.42,
      roughness: 0.32,
      bumpMap: grain,
      bumpScale: 0.009,
      side: THREE.DoubleSide,
      clippingPlanes,
      clipShadows: true,
    }),
    nWell: new THREE.MeshStandardMaterial({
      color: 0x193840,
      metalness: 0.44,
      roughness: 0.28,
      bumpMap: grain,
      bumpScale: 0.008,
      side: THREE.DoubleSide,
      clippingPlanes,
      clipShadows: true,
    }),
    nPlus: new THREE.MeshStandardMaterial({
      color: 0x1e5668,
      emissive: 0x124c5e,
      emissiveIntensity: 0.2,
      metalness: 0.52,
      roughness: 0.24,
      side: THREE.DoubleSide,
      clippingPlanes,
      clipShadows: true,
    }),
    pPlus: new THREE.MeshStandardMaterial({
      color: 0x6b3a26,
      emissive: 0x5c2b16,
      emissiveIntensity: 0.18,
      metalness: 0.52,
      roughness: 0.24,
      side: THREE.DoubleSide,
      clippingPlanes,
      clipShadows: true,
    }),
    photoresist: new THREE.MeshPhysicalMaterial({
      color: 0xd4872a,
      emissive: 0x5c3008,
      emissiveIntensity: 0.18,
      roughness: 0.18,
      metalness: 0.08,
      transparent: true,
      opacity: 0.62,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      clippingPlanes,
    }),
    ceramicBga: new THREE.MeshStandardMaterial({
      color: 0x161b22,
      metalness: 0.14,
      roughness: 0.72,
      bumpMap: grain,
      bumpScale: 0.015,
      side: THREE.DoubleSide,
      clippingPlanes,
      clipShadows: true,
    }),
    nickelIhs: new THREE.MeshStandardMaterial({
      color: 0x9aa4b0,
      metalness: 0.9,
      roughness: 0.25,
      roughnessMap: brushed,
      bumpMap: brushed,
      bumpScale: 0.012,
      side: THREE.DoubleSide,
      clippingPlanes,
      clipShadows: true,
    }),
    darkAnodized: new THREE.MeshStandardMaterial({
      color: 0x1e242c,
      metalness: 0.76,
      roughness: 0.34,
      roughnessMap: brushed,
      side: THREE.DoubleSide,
      clippingPlanes,
      clipShadows: true,
    }),
  };

  mats._textures = [brushed, grain];
  return mats;
}

/**
 * Helper to tag any mesh or group with a clickable inspectorId
 */
export function tagInspectable(object, inspectorId) {
  object.userData.inspectorId = inspectorId;
  object.traverse((child) => {
    if (child.isMesh) {
      child.userData.inspectorId = inspectorId;
    }
  });
  return object;
}

/**
 * Utility: create a subtly beveled extruded rectangular block for photorealistic catches on edges.
 */
export function createBeveledBoxGeometry(width, height, depth, bevel = 0.03) {
  const w = Math.max(0.02, width - bevel * 2);
  const d = Math.max(0.02, depth - bevel * 2);
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hd = d / 2;
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw, -hd);
  shape.lineTo(hw, hd);
  shape.lineTo(-hw, hd);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, height - bevel * 2),
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });

  // Rotate so extrusion height runs along +Y and center geometry cleanly at origin
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return geo;
}
