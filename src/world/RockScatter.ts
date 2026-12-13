import * as THREE from 'three';
import type { QualitySettings } from '../core/contracts';
import type { Terrain } from './Terrain';
import { hash2i, makeRandom, valueNoise } from './terrain/noise';
import { makeRockMaterial, paint } from './landmarks/build';

interface RockGeometry {
  geometry: THREE.BufferGeometry;
  triangles: number;
  minY: number;
}

interface Zone {
  anchor: string;
  count: number;
  radius: number;
  minScale: number;
  maxScale: number;
  smallBias: number;
}

/** 3 geometries, 240 instances, 3 draw calls. Deterministic placement. */
const ZONES: readonly Zone[] = [
  { anchor: 'wreck', count: 58, radius: 104, minScale: 0.45, maxScale: 3.6, smallBias: 0.44 },
  { anchor: 'whales', count: 38, radius: 92, minScale: 0.4, maxScale: 2.3, smallBias: 0.58 },
  { anchor: 'reef', count: 44, radius: 125, minScale: 0.35, maxScale: 2.1, smallBias: 0.66 },
  { anchor: 'vents', count: 26, radius: 78, minScale: 0.4, maxScale: 2.6, smallBias: 0.55 },
  { anchor: 'trench', count: 22, radius: 115, minScale: 0.5, maxScale: 2.9, smallBias: 0.5 },
  { anchor: 'kelp', count: 30, radius: 110, minScale: 0.38, maxScale: 2.6, smallBias: 0.62 },
  { anchor: 'plain', count: 12, radius: 140, minScale: 0.3, maxScale: 1.2, smallBias: 0.82 },
  { anchor: 'spawn', count: 10, radius: 80, minScale: 0.3, maxScale: 1.4, smallBias: 0.8 },
];

function makeRockGeometry(detail: number, seed: number): RockGeometry {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const random = makeRandom(seed);
  const scaleXY = 0.9 + random() * 0.3;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    // Hash on the position so duplicated face corners deform together.
    const h = hash2i(Math.round(px * 4096), Math.round(pz * 4096), seed);
    const h2 = hash2i(Math.round(py * 4096), Math.round(px * 2048), seed + 17);
    const n = valueNoise(px * 1.7 + 3.2, pz * 1.7 - 1.4, seed + 3);
    const n2 = valueNoise(px * 4.1 - py * 2.2, pz * 4.1 + py * 1.7, seed + 9);
    const radial = 0.76 + 0.5 * n + 0.22 * n2;
    let x = px * radial * (0.9 + 0.22 * h);
    let y = py * radial * scaleXY;
    let z = pz * radial * (0.9 + 0.22 * h2);
    // flat base / fracture plane, then a few chipped facets
    if (y < -0.46) y = -0.46 - (y + 0.46) * 0.12;
    if (y < -0.52) y = -0.52;
    const chip = valueNoise(x * 3.3 + y * 1.9, z * 3.3 - y * 1.1, seed + 23);
    if (chip > 0.78) {
      x *= 0.82;
      z *= 0.88;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  const minY = geo.boundingBox ? geo.boundingBox.min.y : -0.6;
  paint(geo, '#575247', 0.3, 0.16, seed + 1);
  // Darken damp crevices and add sediment dust on upward faces. Flat shading
  // at render time turns this variation into readable facets.
  const colors = geo.attributes.color as THREE.BufferAttribute;
  const nrm = geo.attributes.normal as THREE.BufferAttribute;
  const dark = new THREE.Color('#332f2a');
  const dust = new THREE.Color('#6d6352');
  const c = new THREE.Color();
  for (let i = 0; i < colors.count; i++) {
    const ny = nrm.getY(i);
    const px = pos.getX(i);
    const pz = pos.getZ(i);
    const soot = valueNoise(px * 5.0 + pz * 1.7, ny * 4.3, seed + 31);
    const crack = Math.pow(1 - Math.abs(valueNoise(px * 2.3 + pz * 0.9, pz * 2.3 - ny * 1.4, seed + 37) * 2 - 1), 4);
    c.setRGB(colors.getX(i), colors.getY(i), colors.getZ(i));
    c.lerp(dark, 0.28 + 0.4 * crack);
    c.lerp(dust, Math.max(0, ny) * (0.24 + 0.26 * soot));
    c.multiplyScalar(0.7 + 0.34 * (ny * 0.5 + 0.5) + 0.16 * soot);
    colors.setXYZ(i, c.r, c.g, c.b);
  }
  const triangles = (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
  return { geometry: geo, triangles, minY };
}

export class RockScatter {
  group = new THREE.Group();
  readonly triangles: number;
  readonly instances: number;
  readonly draws: number;

  constructor(terrain: Terrain, opts: { seed?: number } = {}) {
    const seed = opts.seed ?? 60617;
    this.group.name = 'RockScatter';

    const geoms = [
      makeRockGeometry(2, seed + 3), // large, angular
      makeRockGeometry(2, seed + 19), // large, rounded
      makeRockGeometry(1, seed + 41), // small chips
    ];
    const material = makeRockMaterial();
    material.flatShading = true;
    material.envMapIntensity = 0.28;
    material.needsUpdate = true;

    const buckets: THREE.Matrix4[][] = [[], [], []];
    const colors: THREE.Color[][] = [[], [], []];
    const random = makeRandom(seed);
    const anchorById = new Map(terrain.anchors.map((a) => [a.id, a]));

    const up = new THREE.Vector3(0, 1, 0);
    const normal = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const qYaw = new THREE.Quaternion();
    const axis = new THREE.Vector3(0, 1, 0);
    const pos = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const matrix = new THREE.Matrix4();
    const tint = new THREE.Color();

    for (const zone of ZONES) {
      const anchor = anchorById.get(zone.anchor);
      if (!anchor) continue;
      for (let i = 0; i < zone.count; i++) {
        // A small number of placements is rejected on near-vertical ice;
        // three attempts keep the counts exactly 240 without clustering.
        let x = anchor.x;
        let z = anchor.z;
        for (let attempt = 0; attempt < 3; attempt++) {
          const a = random() * Math.PI * 2;
          const r = zone.radius * Math.pow(random(), 0.62);
          x = anchor.x + Math.cos(a) * r;
          z = anchor.z + Math.sin(a) * r;
          if (terrain.getHeight(x, z) < -4) break;
        }

        terrain.getNormal(x, z, normal);
        q.setFromUnitVectors(up, normal);
        qYaw.setFromAxisAngle(axis, random() * Math.PI * 2);
        q.multiply(qYaw);

        const s = zone.minScale + (zone.maxScale - zone.minScale) * Math.pow(random(), 1.7);
        const sy = s * (0.58 + random() * 0.36);
        const sx = s * (0.82 + random() * 0.3);
        const sz = s * (0.82 + random() * 0.3);
        const small = random() < zone.smallBias;
        const bucket = small ? 2 : random() < 0.58 ? 0 : 1;
        const g = terrain.getHeight(x, z);
        pos.set(x, g - geoms[bucket].minY * sy - 0.14 * sy, z);
        scale.set(sx, sy, sz);
        matrix.compose(pos, q, scale);
        buckets[bucket].push(matrix.clone());
        const shade = 0.62 + random() * 0.42;
        tint.setRGB(shade * (0.96 + random() * 0.08), shade * (0.94 + random() * 0.07), shade * (0.88 + random() * 0.1));
        colors[bucket].push(tint.clone());
      }
    }

    let instances = 0;
    let triangles = 0;
    for (let b = 0; b < 3; b++) {
      const list = buckets[b];
      if (list.length === 0) continue;
      const mesh = new THREE.InstancedMesh(geoms[b].geometry, material, list.length);
      mesh.name = `Rocks${b}`;
      mesh.frustumCulled = false;
      for (let i = 0; i < list.length; i++) {
        mesh.setMatrixAt(i, list[i]);
        mesh.setColorAt(i, colors[b][i]);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      instances += list.length;
      triangles += geoms[b].triangles * list.length;
      this.group.add(mesh);
    }

    this.instances = instances;
    this.triangles = Math.round(triangles);
    this.draws = this.group.children.length;
  }

  init(): Promise<void> {
    return Promise.resolve();
  }

  update(_ctx?: unknown): void {
    // static instanced field
  }

  setQuality(q: QualitySettings): void {
    // Rocks are load-bearing silhouettes at every tier; only their material
    // cost is trimmed on the battery profile.
    for (const child of this.group.children) {
      const mesh = child as THREE.InstancedMesh;
      const material = mesh.material as THREE.MeshStandardMaterial;
      material.envMapIntensity = q.tier === 'battery' ? 0.16 : 0.28;
    }
  }

  dispose(): void {
    const materials = new Set<THREE.Material>();
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.InstancedMesh) {
        o.geometry.dispose();
        materials.add(o.material as THREE.Material);
      }
    });
    for (const m of materials) m.dispose();
    this.group.clear();
  }
}
