import * as THREE from 'three';
import type { Terrain } from '../Terrain';
import { makeBoneMaterial, makeSiltMaterial, mergeParts, paint, transformed } from './build';

export interface WhaleFallBuild {
  group: THREE.Group;
  triangles: number;
  draws: number;
}

const boneColours = ['#c9bda0', '#d2c7ac', '#bcae90', '#d8ceb6'];

function tube(
  points: ReadonlyArray<readonly [number, number, number]>,
  radius: number,
  radial = 5,
  segments = 7,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    'centripetal',
  );
  return new THREE.TubeGeometry(curve, segments, radius, radial, false);
}

export function buildWhaleFall(terrain: Terrain): WhaleFallBuild {
  const bones: THREE.BufferGeometry[] = [];
  const tissue: THREE.BufferGeometry[] = [];

  // ---- skull: an elongated cranium with a blunt rostrum
  const skull = transformed(new THREE.SphereGeometry(1, 18, 13), 0, 1.18, 4.55, 0, 0, 0, 1.08, 0.78, 1.65);
  bones.push(paint(skull, boneColours[0], 0.14, 0, 31));
  const rostrum = transformed(new THREE.CylinderGeometry(0.25, 0.55, 1.9, 9), 0, 0.98, 6.0, Math.PI / 2, 0, 0);
  bones.push(paint(rostrum, boneColours[1], 0.16, 0, 33));
  const rostrumTip = transformed(new THREE.SphereGeometry(0.27, 8, 6), 0, 0.98, 6.9, 0, 0, 0, 1, 0.8, 1.3);
  bones.push(paint(rostrumTip, boneColours[2], 0.12, 0, 35));

  // eye sockets: dark recesses on the cranium
  for (const side of [-1, 1]) {
    const socket = transformed(new THREE.SphereGeometry(0.24, 9, 7), side * 0.86, 1.27, 5.2);
    tissue.push(paint(socket, '#17100c', 0.1, 0, 37 + side));
  }

  // ---- lower jaws, one slightly splayed
  for (const side of [-1, 1]) {
    const jaw = tube(
      [
        [side * 0.72, 0.82, 4.55],
        [side * 0.66, 0.55, 5.3],
        [side * 0.5, 0.28, 6.15],
        [side * 0.26, 0.2, 6.75],
      ],
      0.11,
      5,
      9,
    );
    bones.push(paint(jaw, boneColours[3], 0.12, 0, 41 + side));
    // baleen plates
    for (let i = 0; i < 12; i++) {
      const z = 4.75 + i * 0.17;
      const x = side * (0.66 - i * 0.026);
      const plate = transformed(new THREE.BoxGeometry(0.03, 0.42, 0.09), x, 0.62 - i * 0.005, z, 0.07, 0, side * 0.06);
      bones.push(paint(plate, '#8e8066', 0.18, 0, 50 + i));
    }
  }

  // ---- spine: 19 vertebrae with neural spines
  for (let i = 0; i < 19; i++) {
    const t = i / 18;
    const z = 3.75 - t * 8.7;
    const y = 1.08 + Math.sin(t * Math.PI) * 0.16;
    const r = 0.18 - t * 0.06;
    const body = transformed(new THREE.CylinderGeometry(r, r * 0.92, 0.42, 8), 0, y, z, Math.PI / 2, 0, 0);
    bones.push(paint(body, boneColours[i % 3], 0.12, 0, 60 + i));
    const spine = transformed(new THREE.BoxGeometry(0.08, 0.42 + r, 0.13), 0, y + 0.3 + r * 0.5, z, 0.12, 0, 0);
    bones.push(paint(spine, boneColours[(i + 1) % 4], 0.15, 0, 80 + i));
  }

  // ---- rib cage: eleven pairs, some ribs snapped short
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const z = 2.85 - t * 6.4;
    const width = 2.95 - Math.abs(t - 0.35) * 1.35;
    const drop = 0.95 + t * 0.18;
    for (const side of [-1, 1]) {
      const broken = (i === 3 || i === 8) && side > 0;
      const endX = side * width * (broken ? 0.62 : 1);
      const endY = broken ? 0.72 : 0.18;
      const endZ = z + (broken ? 0.18 : 0.5 + t * 0.25);
      const rib = tube(
        [
          [side * 0.15, 1.28, z],
          [side * width * 0.72, 1.14 + 0.1 * t, z + 0.18],
          [endX, endY + 0.34, endZ - 0.1],
          [endX, endY, endZ],
        ],
        0.072 + 0.018 * (1 - t),
        5,
        8,
      );
      bones.push(paint(rib, boneColours[(i + (side > 0 ? 1 : 0)) % 4], 0.14, 0, 100 + i * 2 + side));
    }
  }

  // loose ribs in the silt, a short distance from the cage
  for (let i = 0; i < 4; i++) {
    const x = -3.6 + i * 2.2;
    const z = -1.8 + (i % 2) * 1.3;
    const rib = tube(
      [
        [x, 0.12, z],
        [x + 0.55, 0.3, z + 0.25],
        [x + 1.15, 0.12, z + 0.75],
      ],
      0.07,
      4,
      6,
    );
    bones.push(paint(rib, boneColours[i % 3], 0.15, 0, 140 + i));
  }

  // ---- flippers and tail flukes
  for (const side of [-1, 1]) {
    const flipper = transformed(
      new THREE.SphereGeometry(1, 12, 8),
      side * 2.4,
      0.52,
      2.15,
      0.1,
      side * 0.4,
      side * 0.16,
      0.6,
      0.1,
      1.35,
    );
    bones.push(paint(flipper, boneColours[2], 0.14, 0, 160 + side));
  }
  const tailBase = transformed(new THREE.CylinderGeometry(0.1, 0.16, 2.2, 7), 0, 0.72, -6.35, Math.PI / 2, 0, 0);
  bones.push(paint(tailBase, boneColours[1], 0.12, 0, 170));
  for (const side of [-1, 1]) {
    const fluke = transformed(
      new THREE.SphereGeometry(1, 10, 6),
      side * 0.8,
      0.58,
      -7.5,
      0.1,
      side * 0.25,
      side * 0.1,
      1.0,
      0.06,
      0.62,
    );
    bones.push(paint(fluke, boneColours[0], 0.14, 0, 175 + side));
  }

  // ---- soft tissue: a dark organic stain and low mound beneath the cage
  const stain = transformed(new THREE.SphereGeometry(1, 20, 8), 0, 0.0, -0.4, 0, 0, 0, 3.6, 0.24, 5.9);
  tissue.push(paint(stain, '#20120f', 0.35, 0.2, 190));
  const mound = transformed(new THREE.SphereGeometry(1, 14, 7), 0.4, 0.2, -1.1, 0, 0, 0, 2.3, 0.42, 3.1);
  tissue.push(paint(mound, '#2a1712', 0.4, 0.1, 191));

  const boneMat = makeBoneMaterial();
  const tissueMat = makeSiltMaterial();
  const group = new THREE.Group();
  group.name = 'TheFall';

  const boneMesh = new THREE.Mesh(mergeParts(bones), boneMat);
  boneMesh.name = 'WhaleBones';
  const tissueMesh = new THREE.Mesh(mergeParts(tissue), tissueMat);
  tissueMesh.name = 'WhaleTissue';
  group.add(tissueMesh, boneMesh);

  const x = -70;
  const z = 300;
  const ground = terrain.getHeight(x, z);
  group.position.set(x, ground + 0.12, z);
  group.rotation.set(0.035, 0.72, 0.04);
  group.scale.setScalar(0.93);

  let triangles = 0;
  for (const m of [boneMesh, tissueMesh]) {
    const g = m.geometry;
    triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
  }

  return { group, triangles: Math.round(triangles), draws: 2 };
}
