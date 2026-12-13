import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash2i, valueNoise } from '../terrain/noise';

export type ColorInput = THREE.ColorRepresentation;

/** Normalise a primitive for merging: non-indexed, no UVs, colour attribute. */
export function prepare(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  let g = geo;
  if (g.index) g = g.toNonIndexed();
  g.deleteAttribute('uv');
  g.deleteAttribute('uv1');
  g.deleteAttribute('tangent');
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

const scratchColor = new THREE.Color();

/**
 * Bake a base colour plus coherent per-vertex variation. `variation` is a
 * fraction of the base colour; `rust` adds warm streaks for ironwork.
 */
export function paint(
  geo: THREE.BufferGeometry,
  color: ColorInput,
  variation = 0.08,
  rust = 0,
  seed = 1,
): THREE.BufferGeometry {
  const g = prepare(geo);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const count = pos.count;
  const colors = new Float32Array(count * 3);
  scratchColor.set(color);
  const br = scratchColor.r;
  const bg = scratchColor.g;
  const bb = scratchColor.b;
  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = valueNoise(x * 0.33 + seed * 7.1, y * 0.61 + z * 0.27, seed + 3);
    const streak = valueNoise(x * 0.12 + z * 0.09, y * 1.6, seed + 9);
    const f = 1 + (n - 0.5) * variation;
    const r = br * f * (1 + streak * rust * 0.9 + rust * 0.16);
    const gg = bg * f * (1 + streak * rust * 0.3);
    const b = bb * f * (1 - streak * rust * 0.18);
    colors[i * 3] = Math.max(0, r);
    colors[i * 3 + 1] = Math.max(0, gg);
    colors[i * 3 + 2] = Math.max(0, b);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

export function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (parts.length === 0) throw new Error('mergeParts: no parts');
  const merged = mergeGeometries(parts, false);
  if (!merged) throw new Error('mergeParts: incompatible attributes');
  merged.computeBoundingSphere();
  merged.computeBoundingBox();
  return merged;
}

/** Position/rotate/scale a geometry in one call (scale, then rotate, then move). */
export function transformed(
  geo: THREE.BufferGeometry,
  tx: number,
  ty: number,
  tz: number,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = sx,
  sz = sx,
): THREE.BufferGeometry {
  if (sx !== 1 || sy !== 1 || sz !== 1) geo.scale(sx, sy, sz);
  if (rx !== 0) geo.rotateX(rx);
  if (ry !== 0) geo.rotateY(ry);
  if (rz !== 0) geo.rotateZ(rz);
  geo.translate(tx, ty, tz);
  return geo;
}

/** A simple patinated-steel material shared by all the ironwork. */
export function makeSteelMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.82,
    metalness: 0.42,
    side: THREE.DoubleSide,
    envMapIntensity: 0.55,
  });
}

export function makeBrassMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xc9a35b,
    vertexColors: true,
    roughness: 0.33,
    metalness: 0.92,
    envMapIntensity: 0.9,
  });
}

export function makeGlassMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0x0a1214,
    vertexColors: true,
    roughness: 0.12,
    metalness: 0.55,
    envMapIntensity: 1.0,
  });
}

export function makeRockMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.04,
    envMapIntensity: 0.35,
  });
}

export function makeBoneMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.4,
  });
}

export function makeSiltMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.3,
  });
}

/** Deterministic per-instance jitter. */
export function jitter(seed: number, i: number, channel: number): number {
  return hash2i(i * 17 + channel * 101, seed, 7) * 2 - 1;
}
