import * as THREE from 'three';
import type { Terrain } from '../Terrain';
import { mergeParts, paint, transformed } from './build';

export interface DepthChargeBuild {
  mesh: THREE.Mesh;
  triangles: number;
  draws: number;
}

/** A corroded depth charge lying on the trench floor, a small human footnote. */
export function buildDepthCharge(terrain: Terrain, steel: THREE.Material): DepthChargeBuild {
  const parts: THREE.BufferGeometry[] = [];
  const x = 606;
  const z = 517;
  const ground = terrain.getHeight(x, z);

  // main body, lying on its side
  const body = transformed(new THREE.CylinderGeometry(0.78, 0.82, 2.85, 16, 1), 0, 0.8, 0, 0, 0, Math.PI / 2);
  parts.push(paint(body, '#3d3a31', 0.22, 1.1, 501));
  for (const dist of [-0.95, 0.95]) {
    const band = transformed(new THREE.TorusGeometry(0.81, 0.045, 5, 16), dist, 0.8, 0, 0, Math.PI / 2, 0);
    parts.push(paint(band, '#2c2922', 0.18, 1.3, 502 + dist));
  }
  // end caps and fuse housing
  const cap = transformed(new THREE.CylinderGeometry(0.62, 0.78, 0.3, 16), 1.55, 0.8, 0, 0, 0, Math.PI / 2);
  parts.push(paint(cap, '#46443a', 0.18, 1.0, 510));
  const fuse = transformed(new THREE.CylinderGeometry(0.2, 0.26, 0.34, 10), 1.78, 0.8, 0, 0, 0, Math.PI / 2);
  parts.push(paint(fuse, '#645d4c', 0.2, 0.4, 511));
  const fuseCap = transformed(new THREE.SphereGeometry(0.17, 8, 6), 1.96, 0.8, 0);
  parts.push(paint(fuseCap, '#7c725d', 0.12, 0.2, 512));
  // tail fins
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const fin = transformed(
      new THREE.BoxGeometry(0.07, 1.2, 0.58),
      -1.22,
      0.8 + Math.cos(a) * 0.6,
      Math.sin(a) * 0.6,
      a,
      0,
      0,
    );
    parts.push(paint(fin, '#363228', 0.2, 1.2, 520 + i));
  }
  // tail ring
  const ring = transformed(new THREE.TorusGeometry(0.72, 0.06, 5, 14), -1.38, 0.8, 0, 0, Math.PI / 2, 0);
  parts.push(paint(ring, '#302c23', 0.16, 1.2, 530));
  // lifting lugs
  for (const side of [-1, 1]) {
    const lug = transformed(new THREE.TorusGeometry(0.13, 0.04, 4, 6), 0.1, 0.8 + side * 0.84, 0);
    parts.push(paint(lug, '#413a2c', 0.15, 1.0, 540 + side));
  }

  const mesh = new THREE.Mesh(mergeParts(parts), steel);
  mesh.name = 'DepthCharge';
  mesh.position.set(x, ground + 0.1, z);
  mesh.rotation.set(0.08, -0.62, 0.13);

  let triangles = 0;
  const g = mesh.geometry;
  triangles = (g.index ? g.index.count : g.attributes.position.count) / 3;

  return { mesh, triangles: Math.round(triangles), draws: 1 };
}
