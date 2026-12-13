import * as THREE from 'three';
import {
  type GeometryPart,
  mergeParts,
  plateGeometry,
  ribbonGeometry,
  tubeGeometry,
  loftGeometry,
  paintGeometry,
} from './common';

// -----------------------------------------------------------------------------
// Corals
// -----------------------------------------------------------------------------

export function brainCoralGeometry(seed: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(0.58, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.set(pos.getX(i), pos.getY(i), pos.getZ(i));
    v.normalize();
    const ridged = Math.sin(v.x * 17.0 + seed) * Math.sin(v.y * 21.0 + v.z * 13.0);
    const ridge2 = Math.sin(v.z * 24.0 - v.x * 7.0);
    const r = 0.58 * (1.0 + 0.075 * ridged + 0.045 * ridge2);
    v.multiplyScalar(r);
    v.y = Math.max(v.y * 0.62, -0.2);
    v.y += 0.24;
    pos.setXYZ(i, v.x * 1.08, v.y, v.z);
  }
  geo.computeVertexNormals();
  paintGeometry(geo, (x, y, z) => {
    const ridge = Math.sin(x * 22 + z * 19) * Math.sin(z * 17 - y * 8);
    const c = new THREE.Color('#7a6c3e').lerp(new THREE.Color('#4f5b35'), 0.4 + 0.35 * ridge);
    return c.multiplyScalar(0.8 + Math.max(0, y) * 0.25);
  });
  return geo;
}

function staghornBranch(
  parts: GeometryPart[],
  from: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  radius: number,
  depth: number,
  seed: number,
): void {
  const rng = (n: number) => {
    const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const end = from.clone().addScaledVector(dir, length);
  end.x += (rng(depth + 1) - 0.5) * length * 0.35;
  end.z += (rng(depth + 4) - 0.5) * length * 0.35;
  end.y += length * 0.25;
  const mid = from.clone().lerp(end, 0.5);
  mid.x += (rng(depth + 9) - 0.5) * length * 0.3;
  mid.z += (rng(depth + 13) - 0.5) * length * 0.3;
  const pts = [from.clone(), mid, end];
  parts.push({
    geo: tubeGeometry({
      points: pts,
      radii: [radius, radius * 0.72, radius * 0.38],
      radial: 4,
      color: (t) => new THREE.Color('#6d5a39').lerp(new THREE.Color('#d7b098'), Math.pow(t, 1.4)),
    }),
  });
  if (depth <= 0) return;
  const baseDir = dir.clone().normalize();
  for (let i = 0; i < 2; i++) {
    const a = (rng(depth * 7 + i) - 0.5) * 2.4;
    const nd = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
    nd.y = Math.max(0.18, nd.y + (rng(depth + i + 3) - 0.3) * 0.5);
    nd.normalize();
    staghornBranch(parts, end, nd, length * 0.62, radius * 0.66, depth - 1, seed + i * 13);
  }
}

export function staghornGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const start = new THREE.Vector3(0, 0, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    const dir = new THREE.Vector3(Math.cos(a) * 0.55, 1.0, Math.sin(a) * 0.55).normalize();
    staghornBranch(parts, start, dir, 0.54, 0.058, 2, i * 7 + 1);
  }
  return mergeParts(parts);
}

export function tableCoralGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const stalkPts: THREE.Vector3[] = [];
  const stalkRadii: number[] = [];
  for (let i = 0; i <= 4; i++) {
    const t = i / 4;
    stalkPts.push(new THREE.Vector3(0.06 * Math.sin(t * 3.0), t * 0.45, 0.04 * Math.cos(t * 2.0)));
    stalkRadii.push(0.11 * (1 - t * 0.55));
  }
  parts.push({
    geo: tubeGeometry({
      points: stalkPts,
      radii: stalkRadii,
      radial: 4,
      color: () => new THREE.Color('#766745'),
    }),
  });

  const segs = 24;
  const y = 0.47;
  const pos: number[] = [];
  const uv: number[] = [];
  const cols: number[] = [];
  const indices: number[] = [];
  const topCenter = 0;
  pos.push(0, y + 0.04, 0); uv.push(0.5, 0.5); cols.push(0.72, 0.65, 0.42);
  const rng = (n: number) => {
    const x = Math.sin(n * 91.7 + 4.1) * 43758.5453;
    return x - Math.floor(x);
  };
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const r = 1.02 + Math.sin(a * 5.0 + 1.3) * 0.13 + (rng(i) - 0.5) * 0.12;
    const yy = y + Math.sin(a * 3.0) * 0.035;
    pos.push(Math.cos(a) * r, yy, Math.sin(a) * r);
    uv.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
    const c = new THREE.Color('#a28b58').lerp(new THREE.Color('#c6b082'), rng(i) * 0.5);
    cols.push(c.r, c.g, c.b);
  }
  // underside, slightly smaller and darker
  const botCenter = pos.length / 3;
  pos.push(0, y - 0.05, 0); uv.push(0.5, 0.5); cols.push(0.30, 0.28, 0.21);
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const r = (1.02 + Math.sin(a * 5.0 + 1.3) * 0.13) * 0.94;
    pos.push(Math.cos(a) * r, y - 0.06, Math.sin(a) * r);
    uv.push(0.5, 0.5);
    cols.push(0.28, 0.25, 0.18);
  }
  for (let i = 0; i < segs; i++) {
    const n = (i + 1) % segs;
    indices.push(topCenter, 1 + i, 1 + n);
    indices.push(botCenter, botCenter + 1 + n, botCenter + 1 + i);
    indices.push(1 + i, botCenter + 1 + i, 1 + n);
    indices.push(1 + n, botCenter + 1 + i, botCenter + 1 + n);
  }
  const plate = new THREE.BufferGeometry();
  plate.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  plate.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  plate.setAttribute('aCol', new THREE.Float32BufferAttribute(cols, 3));
  plate.setIndex(indices);
  plate.computeVertexNormals();
  parts.push({ geo: plate });
  return mergeParts(parts);
}

export function seaFanGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const branchCount = 9;
  for (let i = 0; i < branchCount; i++) {
    const a = -0.95 + (i / (branchCount - 1)) * 1.9;
    const len = 0.9 + (1 - Math.abs(a)) * 0.45;
    const dx = Math.sin(a);
    const dy = Math.cos(a) * 0.9 + 0.1;
    const pts: THREE.Vector3[] = [];
    const widths: number[] = [];
    const steps = 6;
    for (let k = 0; k < steps; k++) {
      const t = k / (steps - 1);
      const curve = t * len;
      pts.push(new THREE.Vector3(
        dx * curve + Math.sin(t * 3.4 + i) * 0.035,
        0.05 + dy * curve,
        Math.sin(t * 2.1 + i * 1.7) * 0.045,
      ));
      widths.push(0.022 * (1 - t * 0.72));
    }
    const side = new THREE.Vector3(-dy, dx, 0).normalize();
    parts.push({
      geo: ribbonGeometry({
        points: pts,
        widths,
        side,
        color: (t) => new THREE.Color('#4a1820').lerp(new THREE.Color('#b85a52'), Math.pow(t, 0.8)),
      }),
    });
  }
  // small holdfast knot
  const knot = new THREE.IcosahedronGeometry(0.09, 0);
  knot.scale(1.6, 0.8, 1.2);
  paintGeometry(knot, new THREE.Color('#2f1a18'));
  parts.push({ geo: knot });
  return mergeParts(parts);
}

export function spongeGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    const r = 0.17 + (i % 2) * 0.1;
    const h = 0.55 + (i % 3) * 0.22;
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 4; k++) {
      const t = k / 4;
      pts.push(new THREE.Vector3(
        Math.cos(a) * r * (0.7 + t * 0.3) + Math.sin(t * 2.0 + i) * 0.04,
        t * h,
        Math.sin(a) * r * (0.7 + t * 0.3) + Math.cos(t * 2.3 + i) * 0.04,
      ));
    }
    parts.push({
      geo: tubeGeometry({
        points: pts,
        radii: [0.06, 0.05, 0.04, 0.033, 0.028],
        radial: 4,
        color: (t) => new THREE.Color('#7c4c26').lerp(new THREE.Color('#c69a5e'), t),
      }),
    });
  }
  return mergeParts(parts);
}

export function anemoneGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const base = new THREE.CylinderGeometry(0.16, 0.21, 0.13, 8, 1, true);
  base.translate(0, 0.065, 0);
  paintGeometry(base, new THREE.Color('#4a2a22'));
  parts.push({ geo: base });

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.1;
    const outward = 0.16 + (i % 3) * 0.03;
    const pts: THREE.Vector3[] = [];
    const widths: number[] = [];
    const steps = 4;
    for (let k = 0; k < steps; k++) {
      const t = k / (steps - 1);
      const radial = outward + t * 0.11;
      pts.push(new THREE.Vector3(
        Math.cos(a) * radial,
        0.12 + t * 0.26 - t * t * 0.06,
        Math.sin(a) * radial,
      ));
      widths.push(0.017 * (1 - t * 0.7));
    }
    const side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
    parts.push({
      geo: ribbonGeometry({
        points: pts,
        widths,
        side,
        color: (t) => new THREE.Color('#6f2f2a').lerp(new THREE.Color('#e0a07a'), Math.pow(t, 0.9)),
      }),
    });
  }
  return mergeParts(parts);
}

// -----------------------------------------------------------------------------
// Vertebrates
// -----------------------------------------------------------------------------

export function turtleGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const shell = loftGeometry({
    sections: [
      { z: 0.54, rx: 0.08, ry: 0.05, cy: 0.02 },
      { z: 0.42, rx: 0.31, ry: 0.12, cy: 0.03 },
      { z: 0.12, rx: 0.47, ry: 0.19, cy: 0.04 },
      { z: -0.22, rx: 0.42, ry: 0.17, cy: 0.03 },
      { z: -0.46, rx: 0.20, ry: 0.09, cy: 0.02 },
    ],
    radial: 10,
    capStart: true,
    capEnd: true,
    color: (t, a, x, y) => new THREE.Color('#2d321b').lerp(new THREE.Color('#5a5126'), t * 0.6 + Math.max(0, y) * 1.2),
  });
  parts.push({ geo: shell, part: 0 });

  const plastron = loftGeometry({
    sections: [
      { z: 0.38, rx: 0.27, ry: 0.03, cy: -0.10 },
      { z: 0.10, rx: 0.39, ry: 0.035, cy: -0.12 },
      { z: -0.28, rx: 0.32, ry: 0.03, cy: -0.10 },
    ],
    radial: 8,
    capEnd: true,
    color: () => new THREE.Color('#8a7c4b'),
  });
  parts.push({ geo: plastron, part: 0 });

  // front flippers
  for (const side of [-1, 1]) {
    const outline: Array<[number, number]> = [
      [side * 0.20, 0.18],
      [side * 0.82, 0.30],
      [side * 0.98, 0.12],
      [side * 0.55, -0.10],
      [side * 0.18, -0.06],
    ];
    const fin = plateGeometry({ outline, thickness: 0.028, normalAxis: 'y', color: new THREE.Color('#4b4d31') });
    fin.translate(0, 0.015, 0.08);
    parts.push({ geo: fin, part: side < 0 ? 1 : 2 });
  }
  // rear paddles
  for (const side of [-1, 1]) {
    const outline: Array<[number, number]> = [
      [side * 0.16, 0.26],
      [side * 0.58, 0.32],
      [side * 0.48, 0.50],
      [side * 0.14, 0.44],
    ];
    const fin = plateGeometry({ outline, thickness: 0.022, normalAxis: 'y', color: new THREE.Color('#43422a') });
    fin.translate(0, 0.01, 0);
    parts.push({ geo: fin, part: side < 0 ? 3 : 4 });
  }
  // head
  const head = new THREE.SphereGeometry(0.12, 7, 5);
  head.scale(1.05, 0.82, 1.35);
  head.translate(0, 0.08, 0.62);
  paintGeometry(head, new THREE.Color('#545536'));
  parts.push({ geo: head, part: 5 });

  return mergeParts(parts);
}

export function mantaGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const wing = plateGeometry({
    outline: [
      [0.0, -0.92],
      [1.20, -0.73],
      [2.35, -0.34],
      [2.62, 0.00],
      [1.55, 0.55],
      [0.38, 0.88],
      [-0.38, 0.88],
      [-1.55, 0.55],
      [-2.62, 0.00],
      [-2.35, -0.34],
      [-1.20, -0.73],
    ],
    thickness: 0.055,
    normalAxis: 'y',
    color: new THREE.Color('#2a3238'),
  });
  parts.push({ geo: wing });

  // central body bump
  const body = new THREE.SphereGeometry(0.36, 9, 6);
  body.scale(1.0, 0.55, 1.9);
  body.translate(0, 0.055, 0.10);
  paintGeometry(body, new THREE.Color('#242c32'));
  parts.push({ geo: body });

  // cephalic fins
  for (const side of [-1, 1]) {
    const cf = plateGeometry({
      outline: [
        [side * 0.10, -0.70],
        [side * 0.42, -0.92],
        [side * 0.48, -0.78],
        [side * 0.18, -0.62],
      ],
      thickness: 0.026,
      normalAxis: 'y',
      color: new THREE.Color('#313b42'),
    });
    parts.push({ geo: cf });
  }

  // whip tail
  const pts: THREE.Vector3[] = [];
  const widths: number[] = [];
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    pts.push(new THREE.Vector3(0, 0.02 - t * 0.06, -0.72 - t * 2.1));
    widths.push(0.035 * (1 - t * 0.9));
  }
  parts.push({
    geo: ribbonGeometry({
      points: pts,
      widths,
      side: new THREE.Vector3(1, 0, 0),
      color: () => new THREE.Color('#2a3238'),
    }),
  });
  return mergeParts(parts);
}

export function sharkGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const body = loftGeometry({
    sections: [
      { z: 1.00, rx: 0.010, ry: 0.012 },
      { z: 0.78, rx: 0.085, ry: 0.070 },
      { z: 0.45, rx: 0.150, ry: 0.135 },
      { z: 0.05, rx: 0.180, ry: 0.165 },
      { z: -0.38, rx: 0.125, ry: 0.120 },
      { z: -0.72, rx: 0.060, ry: 0.060 },
      { z: -0.92, rx: 0.018, ry: 0.030 },
    ],
    radial: 5,
    capStart: true,
    capEnd: true,
    color: (t, a, x, y) => new THREE.Color('#3a3527').lerp(new THREE.Color('#8a8468'), THREE.MathUtils.smoothstep(-y, 0.0, 0.14)),
  });
  parts.push({ geo: body });

  const dorsal = plateGeometry({
    outline: [[0.28, 0.08], [0.02, 0.28], [-0.28, 0.10], [-0.34, 0.04]],
    thickness: 0.02,
    normalAxis: 'x',
    color: new THREE.Color('#343024'),
  });
  parts.push({ geo: dorsal });

  const tail = plateGeometry({
    outline: [[-0.80, 0.02], [-1.02, 0.28], [-0.90, 0.0], [-1.05, -0.18]],
    thickness: 0.018,
    normalAxis: 'x',
    color: new THREE.Color('#343024'),
  });
  parts.push({ geo: tail });

  for (const side of [-1, 1]) {
    const pec = plateGeometry({
      outline: [[side * 0.10, 0.22], [side * 0.42, 0.02], [side * 0.30, -0.12], [side * 0.10, -0.06]],
      thickness: 0.014,
      normalAxis: 'y',
      color: new THREE.Color('#3c3728'),
    });
    parts.push({ geo: pec });
  }

  return mergeParts(parts);
}
