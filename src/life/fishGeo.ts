import * as THREE from 'three';
import { mergeParts, plateGeometry, loftGeometry } from './common';

export type FishKind = 'sardine' | 'yellowtail' | 'chromis';

interface FishProfile {
  sections: Array<{ z: number; rx: number; ry: number }>;
  tail: Array<[number, number]>;
  dorsal: Array<[number, number]>;
  pectoral: number;
  color: THREE.Color;
}

function profiles(kind: FishKind): FishProfile {
  if (kind === 'sardine') {
    return {
      sections: [
        { z: 0.50, rx: 0.008, ry: 0.012 },
        { z: 0.40, rx: 0.035, ry: 0.060 },
        { z: 0.22, rx: 0.048, ry: 0.085 },
        { z: 0.00, rx: 0.038, ry: 0.068 },
        { z: -0.24, rx: 0.018, ry: 0.038 },
        { z: -0.42, rx: 0.008, ry: 0.018 },
      ],
      tail: [[-0.37, 0.0], [-0.58, 0.14], [-0.51, 0.0], [-0.58, -0.14]],
      dorsal: [[0.14, 0.07], [-0.04, 0.13], [-0.14, 0.06]],
      pectoral: 0,
      color: new THREE.Color(0.55, 0.6, 0.62),
    };
  }
  if (kind === 'yellowtail') {
    return {
      sections: [
        { z: 0.50, rx: 0.012, ry: 0.020 },
        { z: 0.38, rx: 0.060, ry: 0.120 },
        { z: 0.16, rx: 0.080, ry: 0.165 },
        { z: -0.10, rx: 0.062, ry: 0.140 },
        { z: -0.32, rx: 0.024, ry: 0.058 },
        { z: -0.44, rx: 0.010, ry: 0.024 },
      ],
      tail: [[-0.40, 0.0], [-0.62, 0.17], [-0.53, 0.0], [-0.62, -0.17]],
      dorsal: [[0.16, 0.10], [-0.02, 0.20], [-0.18, 0.08]],
      pectoral: 0.20,
      color: new THREE.Color(0.46, 0.54, 0.46),
    };
  }
  return {
    sections: [
      { z: 0.46, rx: 0.010, ry: 0.018 },
      { z: 0.34, rx: 0.045, ry: 0.100 },
      { z: 0.12, rx: 0.058, ry: 0.140 },
      { z: -0.10, rx: 0.046, ry: 0.115 },
      { z: -0.28, rx: 0.018, ry: 0.050 },
      { z: -0.40, rx: 0.007, ry: 0.020 },
    ],
    tail: [[-0.36, 0.0], [-0.54, 0.14], [-0.46, 0.0], [-0.54, -0.14]],
    dorsal: [[0.12, 0.09], [-0.05, 0.18], [-0.16, 0.07]],
    pectoral: 0.18,
    color: new THREE.Color(0.34, 0.46, 0.42),
  };
}

export function makeFishGeometry(kind: FishKind): THREE.BufferGeometry {
  const p = profiles(kind);
  const parts: Array<{ geo: THREE.BufferGeometry; color?: THREE.ColorRepresentation }> = [];

  const body = loftGeometry({
    sections: p.sections,
    radial: 4,
    capStart: true,
    capEnd: true,
    color: (t, a, x, y) => {
      const dorsal = THREE.MathUtils.smoothstep(y, -0.02, 0.09);
      return new THREE.Color(0.36, 0.42, 0.46).lerp(new THREE.Color(0.06, 0.10, 0.12), dorsal * 0.8);
    },
  });
  parts.push({ geo: body });

  const tail = plateGeometry({
    outline: p.tail,
    thickness: 0.012,
    normalAxis: 'x',
    color: new THREE.Color(0.26, 0.32, 0.34),
  });
  parts.push({ geo: tail });

  const dorsal = plateGeometry({
    outline: p.dorsal,
    thickness: 0.010,
    normalAxis: 'x',
    color: new THREE.Color(0.15, 0.20, 0.22),
  });
  parts.push({ geo: dorsal });

  if (p.pectoral > 0) {
    const rz = p.pectoral;
    for (const side of [-1, 1]) {
      const outline: Array<[number, number]> = [
        [side * 0.04, 0.10],
        [side * rz, 0.02],
        [side * 0.05, -0.04],
      ];
      const fin = plateGeometry({
        outline,
        thickness: 0.008,
        normalAxis: 'y',
        color: new THREE.Color(0.30, 0.36, 0.37),
      });
      parts.push({ geo: fin });
    }
  }

  const geo = mergeParts(parts);
  geo.computeBoundingSphere();
  return geo;
}

/** Set the six per-instance attributes used by the fish vertex shader. */
export function configureFishInstances(
  geo: THREE.BufferGeometry,
  count: number,
  rng: { range(a: number, b: number): number; next(): number },
  ellipsoid: { x: number; y: number; z: number },
  sizeRange: [number, number],
  tint: THREE.Color,
): void {
  const offsets = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const scales = new Float32Array(count);
  const yaws = new Float32Array(count);
  const tints = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const theta = rng.next() * Math.PI * 2;
    const u = rng.range(-1, 1);
    const r = Math.pow(rng.next(), 0.62);
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    offsets[i * 3] = Math.cos(theta) * s * r * ellipsoid.x;
    offsets[i * 3 + 1] = u * r * ellipsoid.y;
    offsets[i * 3 + 2] = Math.sin(theta) * s * r * ellipsoid.z;
    phases[i] = rng.next() * Math.PI * 2;
    speeds[i] = rng.range(8.5, 14.5);
    const scale = rng.range(sizeRange[0], sizeRange[1]);
    scales[i] = scale;
    yaws[i] = rng.range(-0.28, 0.28);
    const v = rng.range(0.82, 1.14);
    tints[i * 3] = tint.r * v;
    tints[i * 3 + 1] = tint.g * rng.range(0.9, 1.1);
    tints[i * 3 + 2] = tint.b * rng.range(0.9, 1.12);
  }

  geo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
  geo.setAttribute('aSpeed', new THREE.InstancedBufferAttribute(speeds, 1));
  geo.setAttribute('aFishScale', new THREE.InstancedBufferAttribute(scales, 1));
  geo.setAttribute('aYaw', new THREE.InstancedBufferAttribute(yaws, 1));
  geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 3));
}
