import * as THREE from 'three';
import type { SharedUniforms } from '../core/contracts';
import { WATER_COMMON_GLSL } from '../core/uniforms';
import lifeCommonGlsl from '../../shaders/life/common.glsl?raw';

// -----------------------------------------------------------------------------
// Shared state
// -----------------------------------------------------------------------------

export interface LifeShared {
  uniforms: SharedUniforms;
  /** 0..1; the lead may call Life.setFloodlights(), otherwise a safe default. */
  uFlood: THREE.IUniform<number>;
}

export function createLifeShared(uniforms: SharedUniforms): LifeShared {
  return {
    uniforms,
    uFlood: { value: 0.35 },
  };
}

/**
 * Every life material gets references to the same uniform objects so the
 * engine only updates time/water/sun once. All shaders that include
 * WATER_COMMON_GLSL need this set.
 */
export function lifeUniforms(
  shared: LifeShared,
  extra: Record<string, THREE.IUniform> = {},
): Record<string, THREE.IUniform> {
  const u = shared.uniforms;
  return {
    uTime: u.uTime,
    uSunDir: u.uSunDir,
    uSunColor: u.uSunColor,
    uWaterDeep: u.uWaterDeep,
    uWaterShallow: u.uWaterShallow,
    uWaterAbsorb: u.uWaterAbsorb,
    uScatter: u.uScatter,
    uFogDensity: u.uFogDensity,
    uCaustic: u.uCaustic,
    uUnderwater: u.uUnderwater,
    uCameraDepth: u.uCameraDepth,
    uSeaState: u.uSeaState,
    uSubPos: u.uSubPos,
    uSubVel: u.uSubVel,
    uSubForward: u.uSubForward,
    uSubThrottle: u.uSubThrottle,
    uLifeFlood: shared.uFlood,
    ...extra,
  };
}

/** Assemble a fragment shader: precision + engine water chunk + life chunk. */
export function lifeFragment(body: string): string {
  return /* glsl */ `precision highp float;
${WATER_COMMON_GLSL}
${lifeCommonGlsl}
${body}`;
}

export function lifeMaterial(
  shared: LifeShared,
  opts: {
    vertexShader: string;
    fragmentBody: string;
    uniforms?: Record<string, THREE.IUniform>;
    side?: THREE.Side;
    transparent?: boolean;
    depthWrite?: boolean;
    depthTest?: boolean;
    blending?: THREE.Blending;
    vertexColors?: boolean;
  },
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: lifeUniforms(shared, opts.uniforms ?? {}),
    vertexShader: opts.vertexShader,
    fragmentShader: lifeFragment(opts.fragmentBody),
    side: opts.side ?? THREE.FrontSide,
    transparent: opts.transparent ?? false,
    depthWrite: opts.depthWrite ?? true,
    depthTest: opts.depthTest ?? true,
    blending: opts.blending ?? THREE.NormalBlending,
    fog: false,
    vertexColors: false,
  });
}

// -----------------------------------------------------------------------------
// Deterministic RNG (mulberry/xorshift, no dependency on Math.random)
// -----------------------------------------------------------------------------

export interface Rng {
  next(): number;
  range(min: number, max: number): number;
  int(min: number, maxExclusive: number): number;
  chance(p: number): boolean;
  sign(): number;
  gauss(): number;
}

export function makeRng(seed: number): Rng {
  let s = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  return {
    next,
    range: (min, max) => min + next() * (max - min),
    int: (min, maxExclusive) => Math.floor(min + next() * (maxExclusive - min)),
    chance: (p) => next() < p,
    sign: () => (next() < 0.5 ? -1 : 1),
    gauss: () => (next() + next() + next() + next() - 2) * 0.8165,
  };
}

// -----------------------------------------------------------------------------
// Terrain helpers
// -----------------------------------------------------------------------------

/** Seeded pseudo-ridge mask so the scatter reads as authored reefs, not noise. */
export function ridgeMask(x: number, z: number, cx: number, cz: number): number {
  const dx = x - cx;
  const dz = z - cz;
  const r = Math.hypot(dx, dz);
  const a = Math.atan2(dz, dx);
  const ridge = 0.55 + 0.45 * Math.sin(a * 3.0 + r * 0.045 + 1.7);
  const cross = 0.55 + 0.45 * Math.sin(dx * 0.037 + dz * 0.023 + 4.2);
  return THREE.MathUtils.clamp(ridge * 0.7 + cross * 0.3 - r / 210, 0, 1);
}

export function terrainNormal(
  getHeight: (x: number, z: number) => number,
  x: number,
  z: number,
  out: THREE.Vector3,
  eps = 1.4,
): THREE.Vector3 {
  const hx = getHeight(x + eps, z) - getHeight(x - eps, z);
  const hz = getHeight(x, z + eps) - getHeight(x, z - eps);
  return out.set(-hx / (2 * eps), 1, -hz / (2 * eps)).normalize();
}

export function slopeAt(
  getHeight: (x: number, z: number) => number,
  x: number,
  z: number,
  eps = 1.4,
): number {
  const hx = getHeight(x + eps, z) - getHeight(x - eps, z);
  const hz = getHeight(x, z + eps) - getHeight(x, z - eps);
  return Math.hypot(hx, hz) / (2 * eps);
}

// -----------------------------------------------------------------------------
// Geometry assembly
//
// All procedural pieces carry aCol (rgb, linear) and aPart (float). Merging
// flattens to non-indexed triangles; triangle count never changes, and custom
// vertex animation is written against the painted colours.
// -----------------------------------------------------------------------------

export interface GeometryPart {
  geo: THREE.BufferGeometry;
  color?: THREE.ColorRepresentation;
  part?: number;
  keepSource?: boolean;
}

const _mergeColor = new THREE.Color();

export function paintGeometry(
  geo: THREE.BufferGeometry,
  color: THREE.ColorRepresentation | ((x: number, y: number, z: number) => THREE.ColorRepresentation),
): void {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const c = typeof color === 'function' ? color(pos.getX(i), pos.getY(i), pos.getZ(i)) : color;
    _mergeColor.set(c);
    colors[i * 3] = _mergeColor.r;
    colors[i * 3 + 1] = _mergeColor.g;
    colors[i * 3 + 2] = _mergeColor.b;
  }
  geo.setAttribute('aCol', new THREE.BufferAttribute(colors, 3));
}

function ensureAttribute(geo: THREE.BufferGeometry, name: string, itemSize: number, fill: [number, number, number, number]): void {
  if (geo.getAttribute(name)) return;
  const count = geo.getAttribute('position').count;
  const arr = new Float32Array(count * itemSize);
  for (let i = 0; i < count; i++) {
    for (let c = 0; c < itemSize; c++) arr[i * itemSize + c] = fill[c];
  }
  geo.setAttribute(name, new THREE.BufferAttribute(arr, itemSize));
}

/**
 * Merge painted parts into one indexed-free BufferGeometry. Source geometries
 * are disposed unless keepSource is set. Normals/uv/aCol/aPart survive.
 */
export function mergeParts(parts: GeometryPart[]): THREE.BufferGeometry {
  const flat: THREE.BufferGeometry[] = [];
  let total = 0;
  const attrNames = new Set<string>(['position', 'normal', 'uv', 'aCol', 'aPart']);

  for (const p of parts) {
    let g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    if (g === p.geo) g = p.geo.clone();
    const pos = g.getAttribute('position');
    if (!pos) continue;
    ensureAttribute(g, 'normal', 3, [0, 1, 0, 0]);
    ensureAttribute(g, 'uv', 2, [0, 0, 0, 0]);
    ensureAttribute(g, 'aCol', 3, [1, 1, 1, 0]);
    ensureAttribute(g, 'aPart', 1, [0, 0, 0, 0]);
    if (p.color != null) {
      const col = g.getAttribute('aCol') as THREE.BufferAttribute;
      _mergeColor.set(p.color);
      for (let i = 0; i < col.count; i++) {
        col.setXYZ(
          i,
          col.getX(i) * _mergeColor.r,
          col.getY(i) * _mergeColor.g,
          col.getZ(i) * _mergeColor.b,
        );
      }
    }
    if (p.part != null) {
      const ap = g.getAttribute('aPart') as THREE.BufferAttribute;
      for (let i = 0; i < ap.count; i++) ap.setX(i, p.part);
    }
    for (const name of Object.keys(g.attributes)) attrNames.add(name);
    total += pos.count;
    flat.push(g);
    if (!p.keepSource) p.geo.dispose();
  }

  const out = new THREE.BufferGeometry();
  for (const name of attrNames) {
    const first = flat.find((g) => g.getAttribute(name));
    if (!first) continue;
    const itemSize = first.getAttribute(name).itemSize;
    const dst = new Float32Array(total * itemSize);
    let offset = 0;
    for (const g of flat) {
      const a = g.getAttribute(name) as THREE.BufferAttribute | undefined;
      if (a) {
        const src = a.array as ArrayLike<number>;
        dst.set(src as unknown as number[], offset);
        offset += a.count * itemSize;
      } else {
        offset += g.getAttribute('position').count * itemSize;
      }
    }
    out.setAttribute(name, new THREE.BufferAttribute(dst, itemSize));
  }
  for (const g of flat) g.dispose();
  out.computeBoundingSphere();
  return out;
}

export function setUv(geo: THREE.BufferGeometry, uvs: number[]): void {
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
}

// -----------------------------------------------------------------------------
// Reusable procedural primitives
// -----------------------------------------------------------------------------

const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _up = new THREE.Vector3(0, 1, 0);
const _basis = new THREE.Matrix4();
const _right = new THREE.Vector3();
const _basisUp = new THREE.Vector3();
const _scale = new THREE.Vector3();

/** Transform a geometry by position + quaternion + scale. */
export function placeGeometry(
  geo: THREE.BufferGeometry,
  position: THREE.Vector3,
  quaternion: THREE.Quaternion,
  scale = 1,
): THREE.BufferGeometry {
  _basis.compose(position, quaternion, _v.set(scale, scale, scale));
  geo.applyMatrix4(_basis);
  return geo;
}

/** A flat, double-sided tapered blade ribbon for kelp / sea fans / grass. */
export function ribbonGeometry(opts: {
  points: THREE.Vector3[]; // centreline, base -> tip
  widths: number[]; // half width at each point
  side: THREE.Vector3; // width direction seed (any direction not parallel to the blade)
  color: (t: number) => THREE.ColorRepresentation;
  twist?: number;
  /** Radians of twist around the centreline from base to tip. */
  twistAngle?: number;
  segmentsForUv?: number;
}): THREE.BufferGeometry {
  const { points, widths } = opts;
  const n = points.length;
  const pos: number[] = [];
  const uv: number[] = [];
  const cols: number[] = [];
  const indices: number[] = [];
  const c = new THREE.Color();
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const quat = new THREE.Quaternion();

  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const p = points[i];
    const w = widths[i];
    // subtle ruffle across the blade length
    const ruffle = Math.sin(t * 17.0 + (opts.twist ?? 0)) * w * 0.12;
    // Frame the blade on its local centreline: project the requested side
    // direction perpendicular to the tangent, then twist it along the length.
    tangent
      .subVectors(points[Math.min(n - 1, i + 1)], points[Math.max(0, i - 1)])
      .normalize();
    side.copy(opts.side).addScaledVector(tangent, -opts.side.dot(tangent));
    if (side.lengthSq() < 1e-8) side.set(0, 1, 0).addScaledVector(tangent, -tangent.y);
    if (side.lengthSq() < 1e-8) side.set(1, 0, 0).addScaledVector(tangent, -tangent.x);
    side.normalize();
    const twist = (opts.twistAngle ?? 0) * t + ruffle * 0.8;
    if (twist !== 0) {
      quat.setFromAxisAngle(tangent, twist);
      side.applyQuaternion(quat);
    }
    pos.push(
      p.x - side.x * w, p.y - side.y * w, p.z - side.z * w,
      p.x + side.x * w, p.y + side.y * w, p.z + side.z * w,
    );
    uv.push(0, t, 1, t);
    c.set(opts.color(t));
    cols.push(c.r, c.g, c.b, c.r, c.g, c.b);
    if (i < n - 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aCol', new THREE.Float32BufferAttribute(cols, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * A tube through a polyline. Rings are oriented along the local tangent, so
 * stipes and branches don't collapse on curves. Radius can taper.
 */
export function tubeGeometry(opts: {
  points: THREE.Vector3[];
  radii: number[];
  radial?: number;
  color?: (t: number, angle: number) => THREE.ColorRepresentation;
  capped?: boolean;
}): THREE.BufferGeometry {
  const { points, radii } = opts;
  const radial = opts.radial ?? 5;
  const n = points.length;
  const pos: number[] = [];
  const uv: number[] = [];
  const cols: number[] = [];
  const indices: number[] = [];
  const c = new THREE.Color();
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const up = new THREE.Vector3();

  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const p = points[i];
    tangent.copy(points[Math.min(n - 1, i + 1)]).sub(points[Math.max(0, i - 1)]).normalize();
    if (Math.abs(tangent.y) > 0.94) side.set(1, 0, 0);
    else side.set(0, 1, 0);
    side.crossVectors(tangent, side).normalize();
    up.crossVectors(side, tangent).normalize();
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const r = radii[i];
      pos.push(
        p.x + side.x * ca * r + up.x * sa * r,
        p.y + side.y * ca * r + up.y * sa * r,
        p.z + side.z * ca * r + up.z * sa * r,
      );
      uv.push(j / radial, t);
      c.set(opts.color ? opts.color(t, a) : '#ffffff');
      cols.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j;
      const b = a + radial + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aCol', new THREE.Float32BufferAttribute(cols, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Body of revolution along +Z with independent x/y radii per section. Nose at
 * the largest z. Used for fish, sharks, whales and squid mantles.
 */
export function loftGeometry(opts: {
  sections: Array<{ z: number; rx: number; ry: number; cx?: number; cy?: number }>;
  radial?: number;
  color: (t: number, angle: number, x: number, y: number, z: number) => THREE.ColorRepresentation;
  capStart?: boolean;
  capEnd?: boolean;
}): THREE.BufferGeometry {
  const radial = opts.radial ?? 6;
  const sections = opts.sections;
  const n = sections.length;
  const pos: number[] = [];
  const uv: number[] = [];
  const cols: number[] = [];
  const indices: number[] = [];
  const c = new THREE.Color();

  for (let i = 0; i < n; i++) {
    const s = sections[i];
    const t = i / (n - 1);
    const cx = s.cx ?? 0;
    const cy = s.cy ?? 0;
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const x = cx + ca * s.rx;
      const y = cy + sa * s.ry;
      pos.push(x, y, s.z);
      uv.push(j / radial, t);
      c.set(opts.color(t, a, x, y, s.z));
      cols.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j;
      const b = a + radial + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  if (opts.capStart) {
    const s = sections[0];
    const base = pos.length / 3;
    const cx = s.cx ?? 0;
    const cy = s.cy ?? 0;
    pos.push(cx, cy, s.z);
    uv.push(0.5, 0);
    c.set(opts.color(0, 0, cx, cy, s.z));
    cols.push(c.r, c.g, c.b);
    for (let j = 0; j < radial; j++) indices.push(base, j + 1, j);
  }
  if (opts.capEnd) {
    const s = sections[n - 1];
    const base = pos.length / 3;
    const cx = s.cx ?? 0;
    const cy = s.cy ?? 0;
    const ring = (n - 1) * (radial + 1);
    pos.push(cx, cy, s.z);
    uv.push(0.5, 1);
    c.set(opts.color(1, 0, cx, cy, s.z));
    cols.push(c.r, c.g, c.b);
    for (let j = 0; j < radial; j++) indices.push(base, ring + j, ring + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aCol', new THREE.Float32BufferAttribute(cols, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * A thin plate from a 2D outline in local XY, extruded along Z or oriented
 * arbitrarily. Used for fins, flukes, turtle flippers.
 */
export function plateGeometry(opts: {
  outline: Array<[number, number]>;
  thickness?: number;
  color?: THREE.ColorRepresentation;
  normalAxis?: 'z' | 'y' | 'x';
}): THREE.BufferGeometry {
  const th = opts.thickness ?? 0.015;
  const outline = opts.outline;
  const n = outline.length;
  const pos: number[] = [];
  const uv: number[] = [];
  const cols: number[] = [];
  const c = new THREE.Color(opts.color ?? '#ffffff');
  const indices: number[] = [];
  const z0 = -th * 0.5;
  const z1 = th * 0.5;

  for (const z of [z0, z1]) {
    for (const [x, y] of outline) {
      pos.push(x, y, z);
      uv.push(x, y);
      cols.push(c.r, c.g, c.b);
    }
  }
  for (let i = 1; i < n - 1; i++) {
    indices.push(0, i, i + 1);
    indices.push(n, n + i + 1, n + i);
  }
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    indices.push(i, n + i, next, next, n + i, n + next);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aCol', new THREE.Float32BufferAttribute(cols, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Reorient the plate so its broad face looks down the requested axis.
  if (opts.normalAxis === 'y') geo.rotateX(-Math.PI / 2);
  else if (opts.normalAxis === 'x') geo.rotateY(-Math.PI / 2);
  return geo;
}

/** A low-poly eroded boulder, used for holdfasts. */
export function rockGeometry(seed: number, radius = 1): THREE.BufferGeometry {
  const rng = makeRng(seed);
  const geo = new THREE.IcosahedronGeometry(radius, 1);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = 0.78 + rng.next() * 0.36;
    pos.setXYZ(i, x * n * 1.18, y * n * 0.62, z * n);
  }
  geo.computeVertexNormals();
  return geo;
}

// -----------------------------------------------------------------------------
// Instancing helpers
// -----------------------------------------------------------------------------

export function instanced(
  geo: THREE.BufferGeometry,
  material: THREE.Material,
  count: number,
  name: string,
): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geo, material, count);
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  const m = mesh.instanceMatrix.array as Float32Array;
  for (let i = 0; i < count; i++) {
    m[i * 16] = 1;
    m[i * 16 + 5] = 1;
    m[i * 16 + 10] = 1;
    m[i * 16 + 15] = 1;
  }
  return mesh;
}

export function setInstanceTransform(
  mesh: THREE.InstancedMesh,
  index: number,
  x: number,
  y: number,
  z: number,
  yaw: number,
  scale: number,
  tilt?: THREE.Quaternion,
): void {
  _q.setFromAxisAngle(_up, yaw);
  if (tilt) _q.premultiply(tilt);
  _v.set(x, y, z);
  _v2.set(scale, scale, scale);
  _basis.compose(_v, _q, _v2);
  mesh.setMatrixAt(index, _basis);
}

export function finishInstanced(mesh: THREE.InstancedMesh): void {
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}

/** Convert a yaw/pitch path tangent into a matrix with +Z along the tangent. */
export function orientToTangent(
  position: THREE.Vector3,
  tangent: THREE.Vector3,
  out: THREE.Matrix4,
  scale = 1,
): void {
  _v.copy(tangent).normalize();
  _v2.set(0, 1, 0);
  if (Math.abs(_v.y) > 0.94) _v2.set(1, 0, 0);
  _right.crossVectors(_v2, _v).normalize();
  _basisUp.crossVectors(_v, _right).normalize();
  out.makeBasis(_right, _basisUp, _v);
  _scale.set(scale, scale, scale);
  out.scale(_scale);
  out.setPosition(position);
}

// -----------------------------------------------------------------------------
// Distance helpers
// -----------------------------------------------------------------------------

export function planarDistance(a: THREE.Vector3, b: THREE.Vector3): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dz * dz);
}

export function cameraDistance(camera: THREE.Camera | THREE.Vector3, p: THREE.Vector3): number {
  if (camera instanceof THREE.Vector3) return camera.distanceTo(p);
  return camera.position.distanceTo(p);
}
