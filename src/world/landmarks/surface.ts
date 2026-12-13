import * as THREE from 'three';
import type { Terrain } from '../Terrain';
import { makeRandom, valueNoise } from '../terrain/noise';
import { mergeParts, paint, transformed } from './build';

export interface BuoyBuild {
  group: THREE.Group;
  triangles: number;
  draws: number;
  position: THREE.Vector3;
}

export interface CoastBuild {
  mesh: THREE.Mesh;
  triangles: number;
  draws: number;
}

function addLink(
  parts: THREE.BufferGeometry[],
  y: number,
  index: number,
  x: number,
  z: number,
): void {
  const link = new THREE.TorusGeometry(0.15, 0.032, 4, 6);
  link.rotateY(index % 2 === 0 ? 0 : Math.PI / 2);
  link.rotateX(Math.PI * 0.02 * (index % 3));
  link.translate(x, y, z);
  parts.push(paint(link, '#3a3126', 0.18, 1.2, 300 + index));
}

export function buildBuoy(
  terrain: Terrain,
  steel: THREE.Material,
  lampMaterial: THREE.Material,
): BuoyBuild {
  const parts: THREE.BufferGeometry[] = [];
  const group = new THREE.Group();
  group.name = 'SpawnBuoy';

  const x = 0;
  const z = 20;
  const ground = terrain.getHeight(x, z);

  // ---- mooring chain: detailed links near the float, a slim cable below
  const linkStep = 0.31;
  const maxLinks = 26;
  const count = Math.max(6, Math.min(maxLinks, Math.round((0.05 - ground) / linkStep)));
  for (let i = 0; i < count; i++) {
    addLink(parts, 0.05 - i * linkStep, i, x, z);
  }
  const cableTop = 0.05 - count * linkStep;
  const cableBottom = ground + 0.55;
  if (cableTop > cableBottom) {
    const cable = new THREE.CylinderGeometry(0.035, 0.035, cableTop - cableBottom, 5, 1, true);
    cable.translate(x, (cableTop + cableBottom) * 0.5, z);
    parts.push(paint(cable, '#2f2b24', 0.14, 1.1, 330));
    const lowerLink = new THREE.TorusGeometry(0.15, 0.032, 4, 6);
    lowerLink.rotateX(Math.PI / 2);
    lowerLink.translate(x, cableBottom, z);
    parts.push(paint(lowerLink, '#3a3126', 0.18, 1.2, 331));
  }
  // heavy ground tackle
  const anchor = transformed(new THREE.BoxGeometry(2.3, 0.75, 1.6), x, ground + 0.36, z, 0.05, 0.3, 0.04);
  parts.push(paint(anchor, '#2b2925', 0.25, 1.1, 340));
  for (const side of [-1, 1]) {
    const shackle = transformed(new THREE.TorusGeometry(0.22, 0.07, 5, 8), x + side * 0.5, ground + 0.82, z);
    parts.push(paint(shackle, '#3a3126', 0.2, 1.3, 341 + side));
  }

  // ---- float body: orange lower hull, white waterline band, conical shoulder
  const hull = transformed(new THREE.SphereGeometry(1, 20, 13), x, 0.42, z, 0, 0, 0, 1.48, 0.95, 1.48);
  parts.push(paint(hull, '#b54b22', 0.18, 0.55, 350));
  const upper = transformed(new THREE.CylinderGeometry(0.94, 1.28, 0.85, 18), x, 1.18, z);
  parts.push(paint(upper, '#cbc2aa', 0.12, 0.25, 351));
  const deck = transformed(new THREE.CylinderGeometry(1.34, 1.28, 0.16, 18), x, 1.63, z);
  parts.push(paint(deck, '#7a6c55', 0.16, 0.4, 352));
  for (const side of [-1, 1]) {
    const rub = transformed(new THREE.TorusGeometry(1.44, 0.09, 5, 18), x, 0.48 + side * 0.16, z, Math.PI / 2, 0, 0);
    parts.push(paint(rub, '#3b342b', 0.14, 1.0, 353 + side));
  }

  // ---- lattice tower: four tapered legs, two rings of bracing, lantern deck
  const legTop = 2.9;
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const leg = new THREE.CylinderGeometry(0.045, 0.07, legTop - 1.55, 6);
    leg.rotateZ(sx * 0.11);
    leg.rotateX(-sz * 0.11);
    leg.translate(x + sx * 0.52, (1.55 + legTop) * 0.5, z + sz * 0.52);
    parts.push(paint(leg, '#4a4133', 0.16, 1.1, 360 + sx * 2 + sz));
  }
  for (const [y, r] of [
    [2.0, 0.66],
    [2.62, 0.55],
  ]) {
    const ring = transformed(new THREE.TorusGeometry(r, 0.033, 4, 16), x, y, z, Math.PI / 2, 0, 0);
    parts.push(paint(ring, '#443a2c', 0.14, 1.0, 370 + y));
  }
  const platform = transformed(new THREE.CylinderGeometry(0.58, 0.52, 0.12, 14), x, 2.93, z);
  parts.push(paint(platform, '#4f4537', 0.14, 0.9, 380));
  const mast = transformed(new THREE.CylinderGeometry(0.035, 0.05, 1.0, 6), x, 3.5, z);
  parts.push(paint(mast, '#3f382c', 0.14, 1.0, 381));
  // radar reflector: two crossed plates
  for (const angle of [0.2, Math.PI / 2 + 0.2]) {
    const plate = transformed(new THREE.BoxGeometry(0.5, 0.42, 0.025), x, 3.9, z, 0, angle, 0.08);
    parts.push(paint(plate, '#8b8878', 0.1, 0.4, 382));
  }
  // lamp cage
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const bar = transformed(
      new THREE.CylinderGeometry(0.018, 0.018, 0.44, 4),
      x + Math.cos(a) * 0.3,
      3.18,
      z + Math.sin(a) * 0.3,
      Math.cos(a) * 0.15,
      0,
      Math.sin(a) * 0.15,
    );
    parts.push(paint(bar, '#332d24', 0.12, 1.0, 390 + i));
  }

  const steelMesh = new THREE.Mesh(mergeParts(parts), steel);
  steelMesh.name = 'BuoyBody';

  // ---- lantern lens: its own emissive material and one draw call
  const lampGeo = new THREE.SphereGeometry(0.24, 12, 8);
  lampGeo.translate(x, 3.18, z);
  const lampMesh = new THREE.Mesh(lampGeo, lampMaterial);
  lampMesh.name = 'BuoyLight';

  group.add(steelMesh, lampMesh);

  let triangles = 0;
  for (const m of [steelMesh, lampMesh]) {
    triangles += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  }

  return {
    group,
    triangles: Math.round(triangles),
    draws: 2,
    position: new THREE.Vector3(x, 0, z),
  };
}

/**
 * A hazy volcanic coast on the eastern horizon. Three overlapping curtains
 * give the silhouette some depth; the scene fog does the rest.
 */
export function buildCoast(): CoastBuild {
  const positions: number[] = [];
  const colours: number[] = [];
  const indices: number[] = [];
  const random = makeRandom(8123);
  const layers = [
    { x: 2580, depth: 420, height: 98, colour: '#203138', base: -95, offset: 0.0 },
    { x: 2870, depth: 520, height: 138, colour: '#263b40', base: -110, offset: 1.7 },
    { x: 3240, depth: 640, height: 82, colour: '#2d4448', base: -120, offset: 3.4 },
  ];

  for (const layer of layers) {
    const start = positions.length / 3;
    const cols = 150;
    const z0 = -1650;
    const z1 = 1850;
    const base = new THREE.Color(layer.colour);
    for (let i = 0; i <= cols; i++) {
      const t = i / cols;
      const z = z0 + (z1 - z0) * t;
      const n =
        0.5 +
        0.34 * valueNoise(z * 0.0024 + layer.offset, 1.7, 51) +
        0.16 * valueNoise(z * 0.011 + layer.offset, 4.9, 87);
      const ridge =
        0.24 +
        0.76 *
          Math.pow(
            0.5 + 0.5 * Math.sin(z * 0.0019 + layer.offset + Math.sin(z * 0.0007) * 1.4),
            1.4,
          );
      const peakH = layer.height * (0.28 + 0.9 * ridge) * (0.7 + 0.6 * n);
      const frontX = layer.x + 170 * (valueNoise(z * 0.0017, layer.offset, 17) - 0.5);
      const topX = frontX - 40 - 90 * valueNoise(z * 0.006, 8.1, 29);
      // bottom, front-top, back-top
      positions.push(frontX, layer.base, z);
      positions.push(topX, layer.base + peakH, z);
      positions.push(topX + layer.depth, layer.base + peakH * 0.62, z);

      const shade = 0.74 + 0.4 * valueNoise(z * 0.004, layer.offset, 61);
      const top = base.clone().multiplyScalar(shade * 1.14);
      const foot = base.clone().multiplyScalar(0.58);
      colours.push(foot.r, foot.g, foot.b, top.r, top.g, top.b, top.r * 0.92, top.g * 0.92, top.b * 0.92);
    }
    for (let i = 0; i < cols; i++) {
      const a = start + i * 3;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      const e = a + 4;
      const f = a + 5;
      // front face
      indices.push(a, d, b, b, d, e);
      // sloping back / top plane
      indices.push(b, e, c, c, e, f);
    }
    // deterministic jitter already comes from valueNoise; random keeps the
    // three layers from sharing an identical draw seed if this is ever edited
    void random;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 1,
    metalness: 0,
    envMapIntensity: 0.25,
    side: THREE.DoubleSide,
    fog: true,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'EastCoast';
  mesh.frustumCulled = true;

  return { mesh, triangles: Math.round(indices.length / 3), draws: 1 };
}
