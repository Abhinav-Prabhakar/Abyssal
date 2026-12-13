import * as THREE from 'three';
import { sampleField, type TerrainField } from './field';
import { computeSplat, computeTint, emptySplat } from './surface';

export interface TerrainMeshResult {
  geometry: THREE.BufferGeometry;
  triangles: number;
  vertices: number;
}

export interface TerrainMeshOptions {
  /** Grid segments across the 2048 m square. Default 352 (~250k tris). */
  segments?: number;
  /** Depth of the boundary skirt in metres. */
  skirtDepth?: number;
}

/**
 * Build one indexed mesh from the 513^2 heightfield.
 *
 * The mesh is sampled from the field at every vertex, so mesh and collision
 * share the same surface to within the (small) difference between a bilinear
 * patch and its triangle. Normals are computed analytically from the field,
 * which keeps the edge clean and avoids the skirt influencing shading.
 */
export function buildTerrainMesh(field: TerrainField, opts: TerrainMeshOptions = {}): TerrainMeshResult {
  const segments = Math.max(320, Math.min(360, Math.round(opts.segments ?? 352)));
  const skirtDepth = opts.skirtDepth ?? 170;
  const stride = segments + 1;
  const gridVerts = stride * stride;
  const sideVerts = 4 * stride;
  const totalVerts = gridVerts + sideVerts;
  const gridTris = segments * segments * 2;
  const skirtTris = 4 * segments * 2;
  const triangles = gridTris + skirtTris;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  const splats = new Float32Array(totalVerts * 4);
  const vents = new Float32Array(totalVerts);
  const indices = new Uint32Array(triangles * 3);

  const half = field.half;
  const step = field.size / segments;
  const e = Math.max(field.cell, step * 0.65);

  const scratch = emptySplat();
  const tint = { r: 1, g: 1, b: 1 };
  let v = 0;

  // ---- grid vertices
  for (let j = 0; j < stride; j++) {
    const z = -half + j * step;
    for (let i = 0; i < stride; i++) {
      const x = -half + i * step;
      const y = sampleField(field.data, field.res, field.size, x, z);

      const hW = sampleField(field.data, field.res, field.size, x - e, z);
      const hE = sampleField(field.data, field.res, field.size, x + e, z);
      const hN = sampleField(field.data, field.res, field.size, x, z - e);
      const hS = sampleField(field.data, field.res, field.size, x, z + e);
      let nx = hW - hE;
      let ny = 2 * e;
      let nz = hN - hS;
      const inv = 1 / Math.hypot(nx, ny, nz);
      nx *= inv;
      ny *= inv;
      nz *= inv;

      const depth = Math.max(0, -y);
      const slope = 1 - ny;
      computeSplat(x, z, slope, depth, scratch);
      computeTint(x, z, depth, tint);

      positions[v * 3] = x;
      positions[v * 3 + 1] = y;
      positions[v * 3 + 2] = z;
      normals[v * 3] = nx;
      normals[v * 3 + 1] = ny;
      normals[v * 3 + 2] = nz;
      colors[v * 3] = tint.r;
      colors[v * 3 + 1] = tint.g;
      colors[v * 3 + 2] = tint.b;
      splats[v * 4] = scratch.sand;
      splats[v * 4 + 1] = scratch.silt;
      splats[v * 4 + 2] = scratch.rock;
      splats[v * 4 + 3] = scratch.rubble;
      vents[v] = scratch.mat;
      v++;
    }
  }

  // ---- indices for the grid
  let ii = 0;
  for (let j = 0; j < segments; j++) {
    const row = j * stride;
    const rowNext = row + stride;
    for (let i = 0; i < segments; i++) {
      const a = row + i;
      const b = a + 1;
      const c = rowNext + i;
      const d = c + 1;
      indices[ii++] = a;
      indices[ii++] = c;
      indices[ii++] = b;
      indices[ii++] = b;
      indices[ii++] = c;
      indices[ii++] = d;
    }
  }

  // ---- boundary skirt: hides the mesh edge even if the camera reaches it
  let bv = gridVerts;
  const edgeColor = 0.62;
  const addSkirtSide = (
    top: (k: number) => number,
    kMax: number,
    inwardX: number,
    inwardZ: number,
    flip: boolean,
  ) => {
    const base = bv;
    for (let k = 0; k <= kMax; k++) {
      const t = top(k);
      const px = positions[t * 3];
      const py = positions[t * 3 + 1];
      const pz = positions[t * 3 + 2];
      positions[bv * 3] = px;
      positions[bv * 3 + 1] = py - skirtDepth;
      positions[bv * 3 + 2] = pz;
      normals[bv * 3] = inwardX;
      normals[bv * 3 + 1] = 0;
      normals[bv * 3 + 2] = inwardZ;
      colors[bv * 3] = edgeColor;
      colors[bv * 3 + 1] = edgeColor;
      colors[bv * 3 + 2] = edgeColor;
      splats[bv * 4] = 0.05;
      splats[bv * 4 + 1] = 0.25;
      splats[bv * 4 + 2] = 0.7;
      splats[bv * 4 + 3] = 0;
      vents[bv] = 0;
      bv++;
    }
    for (let k = 0; k < kMax; k++) {
      const t0 = top(k);
      const t1 = top(k + 1);
      const b0 = base + k;
      const b1 = base + k + 1;
      indices[ii++] = t0;
      indices[ii++] = flip ? t1 : b0;
      indices[ii++] = flip ? b0 : t1;
      indices[ii++] = t1;
      indices[ii++] = flip ? b1 : b0;
      indices[ii++] = flip ? b0 : b1;
    }
  };

  // The skirt faces inward: the camera is always inside the map.
  // west (x = -half), east (x = +half), north (z = -half), south (z = +half)
  addSkirtSide((k) => k * stride, segments, 1, 0, true);
  addSkirtSide((k) => k * stride + segments, segments, -1, 0, false);
  addSkirtSide((k) => k, segments, 0, 1, false);
  addSkirtSide((k) => segments * stride + k, segments, 0, -1, true);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSplat', new THREE.BufferAttribute(splats, 4));
  geometry.setAttribute('aVent', new THREE.BufferAttribute(vents, 1));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeBoundingSphere();
  geometry.computeBoundingBox();

  return { geometry, triangles, vertices: totalVerts };
}
