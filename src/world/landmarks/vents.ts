import * as THREE from 'three';
import type { SharedUniforms } from '../../core/contracts';
import { WATER_COMMON_GLSL } from '../../core/uniforms';
import type { Terrain } from '../Terrain';
import { hash2i, makeRandom, valueNoise } from '../terrain/noise';
import { makeRockMaterial, mergeParts } from './build';

export interface VentBuild {
  group: THREE.Group;
  triangles: number;
  draws: number;
  /** World-space mouths, used by camera/audio systems if needed. */
  mouths: THREE.Vector3[];
}

export interface VentPlacement {
  x: number;
  z: number;
  height: number;
  radius: number;
  variant: number;
}

/** Four authored chimney silhouettes; instances share them. */
function buildChimney(result: THREE.BufferGeometry[], variant: number): void {
  const sides = 10;
  const levels = 18;
  const seed = 700 + variant * 37;
  const random = makeRandom(seed);

  // (t, radius multiplier) profile. The flares are anhydrite shelves.
  const flares: ReadonlyArray<readonly [number, number]> = [
    [0.0, 1.0],
    [0.04, 1.32],
    [0.09, 1.12],
    [0.16, 0.92],
    [0.22, 1.18],
    [0.27, 0.86],
    [0.36, 0.78],
    [0.44, 0.82],
    [0.5, 1.24],
    [0.55, 0.76],
    [0.64, 0.68],
    [0.72, 0.72],
    [0.77, 1.16],
    [0.82, 0.62],
    [0.9, 0.56],
    [0.96, 0.62],
    [1.0, 0.5],
  ];

  const ring = (t: number, r: number, twist: number): THREE.Vector3[] => {
    const out: THREE.Vector3[] = [];
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2 + twist;
      // per-vertex raggedness, then a coherent vertical flute
      const jag =
        0.82 +
        0.32 * hash2i(s + variant * 13, Math.round(t * 8), seed + 3) +
        0.1 * valueNoise(t * 7.0 + s * 0.7, variant * 3.1, seed + 9);
      const rr = r * jag;
      const y = t + (hash2i(s, variant, seed + 11) - 0.5) * 0.008;
      out.push(new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr));
    }
    return out;
  };

  const rings: THREE.Vector3[][] = flares.map(([t, r]) => {
    const topR = 1 - 0.52 * t;
    return ring(t, r * topR, t * 0.55 + variant * 0.9);
  });

  const positions: number[] = [];
  const indices: number[] = [];
  for (const r of rings) for (const p of r) positions.push(p.x, p.y, p.z);

  const n = sides;
  for (let l = 0; l < rings.length - 1; l++) {
    for (let s = 0; s < sides; s++) {
      const sn = (s + 1) % sides;
      const a = l * n + s;
      const b = l * n + sn;
      const c = (l + 1) * n + s;
      const d = (l + 1) * n + sn;
      indices.push(a, c, b, b, c, d);
    }
  }

  // Crater lip and a dark inner throat.
  const topRing = rings[rings.length - 1];
  const lipY = 1.0;
  const innerTop: THREE.Vector3[] = [];
  const innerBottom: THREE.Vector3[] = [];
  const innerR = 0.3;
  for (let s = 0; s < sides; s++) {
    const a = (s / sides) * Math.PI * 2;
    const jitter = 0.85 + 0.3 * hash2i(s, variant, seed + 21);
    innerTop.push(new THREE.Vector3(Math.cos(a) * innerR * jitter, lipY - 0.02, Math.sin(a) * innerR * jitter));
    const rb = 0.16 + 0.08 * hash2i(s, variant, seed + 27);
    innerBottom.push(
      new THREE.Vector3(Math.cos(a) * rb, lipY - 0.24 - 0.1 * hash2i(s, variant, seed + 31), Math.sin(a) * rb),
    );
  }
  const topBase = positions.length / 3;
  for (const p of topRing) positions.push(p.x, lipY, p.z);
  for (const p of innerTop) positions.push(p.x, p.y, p.z);
  for (const p of innerBottom) positions.push(p.x, p.y, p.z);
  const innerTopBase = topBase + sides;
  const innerBottomBase = topBase + sides * 2;

  for (let s = 0; s < sides; s++) {
    const sn = (s + 1) % sides;
    const o0 = topBase + s;
    const o1 = topBase + sn;
    const i0 = innerTopBase + s;
    const i1 = innerTopBase + sn;
    // lip faces up
    indices.push(o0, i0, i1, o0, i1, o1);
    // throat faces inward
    const b0 = innerBottomBase + s;
    const b1 = innerBottomBase + sn;
    indices.push(i0, b0, i1, i1, b0, b1);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  colourChimney(geometry, seed);
  result.push(geometry);

  // A side vent on two of the four variants.
  if (variant === 1 || variant === 3) {
    const branchHeight = 0.28 + random() * 0.18;
    const branchLen = 0.32 + random() * 0.22;
    const side = variant === 1 ? -1 : 1;
    const angle = (0.35 + random() * 0.5) * side;
    const baseR = (1 - 0.52 * branchHeight) * 0.9;
    const branch = new THREE.CylinderGeometry(0.08, 0.22, branchLen, 7, 4, true);
    branch.translate(0, branchLen * 0.5, 0);
    branch.rotateZ(side * 0.72);
    branch.rotateY(angle);
    branch.translate(Math.cos(angle) * baseR * side * 0.7, branchHeight, Math.sin(angle) * baseR * side * 0.7);
    branch.computeVertexNormals();
    colourChimney(branch, seed + 5);
    result.push(branch);
  }
}

const cDark = new THREE.Color('#1a1510');
const cBody = new THREE.Color('#3a3126');
const cPale = new THREE.Color('#857a63');
const cRust = new THREE.Color('#4a2c17');

function colourChimney(geo: THREE.BufferGeometry, seed: number): void {
  let g = geo;
  if (g.index) g = g.toNonIndexed();
  g.deleteAttribute('uv');
  const pos = g.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = valueNoise(x * 7.0 + 3.1, z * 7.0 - 1.7, seed + 3);
    const band = valueNoise(y * 26.0, 5.2, seed + 7);
    c.copy(cDark).lerp(cBody, Math.min(1, y * 4.0));
    c.lerp(cPale, Math.pow(n, 3.0) * 0.55 + Math.pow(band, 7.0) * 0.35);
    c.lerp(cRust, Math.max(0, 0.16 - y) * 1.6);
    const shade = 0.78 + 0.34 * valueNoise(x * 18.0, z * 18.0, seed + 13);
    colors[i * 3] = c.r * shade;
    colors[i * 3 + 1] = c.g * shade;
    colors[i * 3 + 2] = c.b * shade;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  if (g !== geo) {
    geo.deleteAttribute('uv');
    geo.deleteAttribute('uv1');
    geo.setIndex(null);
    geo.setAttribute('position', g.attributes.position);
    geo.setAttribute('normal', g.attributes.normal);
    geo.setAttribute('color', g.attributes.color);
  }
}

/** Cluster layout, deterministic and derived from the anchor. */
function placements(terrain: Terrain): VentPlacement[] {
  const random = makeRandom(4242);
  const clusters = [
    { x: 420, z: 262, r: 26, count: 5 },
    { x: 456, z: 286, r: 19, count: 4 },
    { x: 389, z: 233, r: 22, count: 5 },
  ];
  const out: VentPlacement[] = [];
  let i = 0;
  for (const cluster of clusters) {
    for (let k = 0; k < cluster.count; k++) {
      const a = random() * Math.PI * 2;
      const rad = cluster.r * Math.sqrt(random());
      const x = cluster.x + Math.cos(a) * rad;
      const z = cluster.z + Math.sin(a) * rad;
      if (terrain.getHeight(x, z) > -365) continue;
      const height = 5.5 + random() * 14.5;
      const radius = 0.8 + random() * 1.5;
      out.push({ x, z, height, radius, variant: i % 4 });
      i++;
    }
  }
  // Fill to fourteen if a candidate was rejected.
  while (out.length < 14) {
    const a = random() * Math.PI * 2;
    const rad = 18 + random() * 20;
    const x = 420 + Math.cos(a) * rad;
    const z = 260 + Math.sin(a) * rad;
    out.push({ x, z, height: 5 + random() * 15, radius: 0.8 + random() * 1.5, variant: out.length % 4 });
  }
  return out;
}

export function buildVents(terrain: Terrain, uniforms: SharedUniforms): VentBuild {
  const group = new THREE.Group();
  group.name = 'ErebusVentField';

  const geometries: THREE.BufferGeometry[][] = [[], [], [], []];
  for (let v = 0; v < 4; v++) buildChimney(geometries[v], v);
  const variants = geometries.map((parts) => mergeParts(parts));

  const placementsList = placements(terrain);
  const material = makeRockMaterial();
  material.side = THREE.DoubleSide;
  material.envMapIntensity = 0.28;

  const buckets: VentPlacement[][] = [[], [], [], []];
  for (const p of placementsList) buckets[p.variant].push(p);

  let triangles = 0;
  let draws = 0;
  const mouths: THREE.Vector3[] = [];
  const random = makeRandom(9191);
  const smokePos: number[] = [];
  const smokeDrift: number[] = [];
  const smokeSeed: number[] = [];
  const smokeSize: number[] = [];
  const shimmerPos: number[] = [];
  const shimmerSeed: number[] = [];

  const normal = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion();
  const qYaw = new THREE.Quaternion();
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const topOffset = new THREE.Vector3();

  for (let v = 0; v < 4; v++) {
    const list = buckets[v];
    if (list.length === 0) continue;
    const mesh = new THREE.InstancedMesh(variants[v], material, list.length);
    mesh.name = `VentChimneys${v}`;
    mesh.frustumCulled = false;
    let triCount = 0;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      // Instanced geometry is a normalised unit-height chimney.
      const g = terrain.getHeight(p.x, p.z);
      terrain.getNormal(p.x, p.z, normal);
      // Chimneys grow toward vertical; only a fraction of the local slope
      // tilt is inherited, otherwise they read as leaning cones.
      normal.lerp(up, 0.72).normalize();
      q.setFromUnitVectors(up, normal);
      qYaw.setFromAxisAngle(up, random() * Math.PI * 2);
      q.multiply(qYaw);
      const sink = 0.5 + p.height * 0.06;
      position.set(p.x, g - sink, p.z);
      scale.set(p.radius, p.height, p.radius);
      matrix.compose(position, q, scale);
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, new THREE.Color(0.84 + random() * 0.26, 0.8 + random() * 0.22, 0.74 + random() * 0.2));

      // Follow the (mostly vertical) chimney axis so the plume starts at the mouth.
      topOffset.set(0, 1, 0).applyQuaternion(q).multiplyScalar(p.height);
      const topX = p.x + topOffset.x;
      const topY = g - sink + topOffset.y;
      const topZ = p.z + topOffset.z;
      mouths.push(new THREE.Vector3(topX, topY, topZ));
      for (let k = 0; k < 26; k++) {
        smokePos.push(topX + (random() - 0.5) * p.radius * 1.1, topY + (random() - 0.5) * 0.3, topZ + (random() - 0.5) * p.radius * 1.1);
        const drift = 0.9 + random() * 2.1;
        smokeDrift.push(drift * (0.35 + random() * 0.4), 5.5 + random() * 9.5, drift * (0.2 + random() * 0.3));
        smokeSeed.push(random());
        smokeSize.push(0.5 + random() * 1.4);
      }
      for (let k = 0; k < 10; k++) {
        shimmerPos.push(topX + (random() - 0.5) * p.radius, topY + random() * 3.5, topZ + (random() - 0.5) * p.radius);
        shimmerSeed.push(random());
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    group.add(mesh);
    draws++;
    const idx = variants[v].getIndex();
    const indexCount = idx ? idx.count : variants[v].getAttribute('position').count;
    triCount = (indexCount / 3) * list.length;
    triangles += triCount;
  }

  // ---- smoke plume: one Points draw, animated entirely on the GPU
  const smokeGeo = new THREE.BufferGeometry();
  smokeGeo.setAttribute('position', new THREE.Float32BufferAttribute(smokePos, 3));
  smokeGeo.setAttribute('aDrift', new THREE.Float32BufferAttribute(smokeDrift, 3));
  smokeGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(smokeSeed, 1));
  smokeGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(smokeSize, 1));
  smokeGeo.computeBoundingSphere();
  const smokeMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uSunColor: uniforms.uSunColor,
      uWaterDeep: uniforms.uWaterDeep,
      uScatter: uniforms.uScatter,
      uWaterAbsorb: uniforms.uWaterAbsorb,
      uWaterShallow: uniforms.uWaterShallow,
      uFogDensity: uniforms.uFogDensity,
      uCaustic: uniforms.uCaustic,
      uUnderwater: uniforms.uUnderwater,
      uCameraDepth: uniforms.uCameraDepth,
      uSeaState: uniforms.uSeaState,
      uSunDir: uniforms.uSunDir,
    },
    vertexShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      attribute vec3 aDrift;
      attribute float aSeed;
      attribute float aSize;
      varying float vAlpha;
      void main() {
        float life = fract(uTime * 0.115 + aSeed);
        vec3 p = position;
        p += aDrift * life;
        p.x += sin(uTime * 0.55 + aSeed * 41.0) * 0.45 * life;
        p.z += cos(uTime * 0.47 + aSeed * 57.0) * 0.4 * life;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float grow = 0.65 + 2.6 * life;
        gl_PointSize = clamp(aSize * grow * 520.0 / max(1.0, -mv.z), 2.0, 96.0);
        vAlpha = smoothstep(0.0, 0.14, life) * pow(1.0 - life, 1.4);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      ${WATER_COMMON_GLSL}
      varying float vAlpha;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d) * 2.0;
        if (r > 1.0) discard;
        float soft = smoothstep(1.0, 0.15, r);
        float wisp = 0.7 + 0.3 * vnoise(gl_PointCoord * 9.0 + uTime * 0.1);
        vec3 col = mix(vec3(0.12, 0.1, 0.085), vec3(0.28, 0.25, 0.21), r);
        gl_FragColor = vec4(col * wisp, soft * vAlpha * 0.34);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  const smoke = new THREE.Points(smokeGeo, smokeMat);
  smoke.name = 'VentSmoke';
  smoke.frustumCulled = false;
  smoke.renderOrder = 3;
  group.add(smoke);
  draws++;

  // ---- shimmer / hot mineral glints
  const shimmerGeo = new THREE.BufferGeometry();
  shimmerGeo.setAttribute('position', new THREE.Float32BufferAttribute(shimmerPos, 3));
  shimmerGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(shimmerSeed, 1));
  shimmerGeo.computeBoundingSphere();
  const shimmerMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uSunColor: uniforms.uSunColor,
      uWaterDeep: uniforms.uWaterDeep,
      uScatter: uniforms.uScatter,
      uWaterAbsorb: uniforms.uWaterAbsorb,
      uWaterShallow: uniforms.uWaterShallow,
      uFogDensity: uniforms.uFogDensity,
      uCaustic: uniforms.uCaustic,
      uUnderwater: uniforms.uUnderwater,
      uCameraDepth: uniforms.uCameraDepth,
      uSeaState: uniforms.uSeaState,
      uSunDir: uniforms.uSunDir,
    },
    vertexShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      attribute float aSeed;
      varying float vFade;
      void main() {
        float life = fract(uTime * 0.27 + aSeed);
        vec3 p = position;
        p.y += life * 2.8;
        p.x += sin(uTime * 1.3 + aSeed * 30.0) * 0.12;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((0.5 + 0.7 * aSeed) * 330.0 / max(1.0, -mv.z), 1.0, 18.0);
        vFade = sin(life * 3.14159) * (0.45 + 0.55 * step(0.55, aSeed));
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying float vFade;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d) * 2.0;
        if (r > 1.0) discard;
        vec3 col = vec3(0.62, 0.48, 0.28);
        gl_FragColor = vec4(col, smoothstep(1.0, 0.0, r) * vFade * 0.55);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const shimmer = new THREE.Points(shimmerGeo, shimmerMat);
  shimmer.name = 'VentShimmer';
  shimmer.frustumCulled = false;
  shimmer.renderOrder = 4;
  group.add(shimmer);
  draws++;

  return { group, triangles, draws, mouths };
}
