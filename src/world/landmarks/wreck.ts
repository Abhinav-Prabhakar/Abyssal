import * as THREE from 'three';
import type { Terrain } from '../Terrain';
import { hash2i, valueNoise } from '../terrain/noise';
import {
  makeBrassMaterial,
  makeGlassMaterial,
  makeSteelMaterial,
  mergeParts,
  paint,
  transformed,
  type ColorInput,
} from './build';

export interface WreckBuild {
  group: THREE.Group;
  triangles: number;
  materials: {
    steel: THREE.MeshStandardMaterial;
    brass: THREE.MeshStandardMaterial;
    glass: THREE.MeshStandardMaterial;
  };
}

const BREAK_Z = 4;
const BOW_TIP = 58;
const STERN_TIP = -58;

const PROFILE_CONTROL: ReadonlyArray<readonly [number, number]> = [
  [-1.0, 1.0],
  [-1.0, 0.92],
  [-1.0, 0.82],
  [-0.995, 0.68],
  [-0.985, 0.52],
  [-0.965, 0.37],
  [-0.93, 0.24],
  [-0.87, 0.13],
  [-0.77, 0.055],
  [-0.62, 0.015],
  [-0.42, 0.0],
  [0.0, 0.0],
  [0.42, 0.0],
  [0.62, 0.015],
  [0.77, 0.055],
  [0.87, 0.13],
  [0.93, 0.24],
  [0.965, 0.37],
  [0.985, 0.52],
  [0.995, 0.68],
  [1.0, 0.82],
  [1.0, 0.92],
  [1.0, 1.0],
];

/** Smooth 57-point section through the control points, flattened at the keel. */
const PROFILE: ReadonlyArray<readonly [number, number]> = (() => {
  const curve = new THREE.CatmullRomCurve3(
    PROFILE_CONTROL.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    false,
    'centripetal',
  );
  const pts = curve.getSpacedPoints(56);
  return pts.map((p) => [p.x, Math.max(0, Math.min(1, p.y))] as const);
})();

const PROFILE_N = PROFILE.length;

/** Nearest sampled-profile index for each raised plate seam. */
const SEAM_INDICES: readonly number[] = [3, 6, 9, 16, 19, 21].map((ci) => {
  const [tx, ty] = PROFILE_CONTROL[ci];
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < PROFILE_N; i++) {
    const dx = PROFILE[i][0] - tx;
    const dy = PROFILE[i][1] - ty;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
});

interface Station {
  z: number;
  beam: number;
  deck: number;
  keel: number;
  breakJag: number;
}

function stationAt(bow: boolean, t: number): Station {
  if (bow) {
    const taper = Math.pow(Math.max(0, Math.min(1, (t - 0.5) / 0.5)), 1.25);
    return {
      z: BREAK_Z + (BOW_TIP - BREAK_Z) * t,
      beam: 8.15 * (1 - 0.955 * taper),
      deck: 9.05 + 1.15 * smooth01((t - 0.55) / 0.45),
      keel: 0.15 + 1.55 * Math.pow(smooth01((t - 0.42) / 0.58), 1.7),
      breakJag: 0,
    };
  }
  const taper = Math.pow(Math.max(0, Math.min(1, (t - 0.6) / 0.4)), 1.25);
  return {
    z: -BREAK_Z - (Math.abs(STERN_TIP) - BREAK_Z) * t,
    beam: 8.15 * (1 - 0.8 * taper),
    deck: 9.0 - 0.95 * smooth01((t - 0.35) / 0.65),
    keel: 0.15 + 1.5 * Math.pow(smooth01((t - 0.45) / 0.55), 1.6),
    breakJag: 0,
  };
}

function smooth01(v: number): number {
  const t = v < 0 ? 0 : v > 1 ? 1 : v;
  return t * t * (3 - 2 * t);
}

function ringPoint(st: Station, profileIndex: number, sectionSeed: number): THREE.Vector3 {
  const [px, py] = PROFILE[profileIndex];
  const x = px * st.beam;
  const y = st.keel + py * (st.deck - st.keel);
  let z = st.z;
  if (st.breakJag > 0) {
    z += (hash2i(profileIndex, sectionSeed, 17) - 0.5) * st.breakJag;
  }
  return new THREE.Vector3(x, y, z);
}

/** Lofted shell + deck + plate seams for one broken half. */
function buildSection(
  steel: THREE.BufferGeometry[],
  bow: boolean,
  seed: number,
): { stations: Station[]; ringCount: number; rings: THREE.Vector3[][] } {
  const stations: Station[] = [];
  const count = 112;
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const st = stationAt(bow, t);
    if (i === 0) st.breakJag = 3.0;
    stations.push(st);
  }

  const rings: THREE.Vector3[][] = stations.map((st) =>
    PROFILE.map((_, k) => ringPoint(st, k, seed)),
  );

  // shell
  const pos: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j < rings.length; j++) {
    for (let k = 0; k < PROFILE_N; k++) {
      const p = rings[j][k];
      pos.push(p.x, p.y, p.z);
    }
  }
  const ringVerts = PROFILE_N;
  for (let j = 0; j < rings.length - 1; j++) {
    for (let k = 0; k < ringVerts - 1; k++) {
      const a = j * ringVerts + k;
      const b = a + 1;
      const c = (j + 1) * ringVerts + k;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const shell = new THREE.BufferGeometry();
  shell.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  shell.setIndex(idx);
  shell.computeVertexNormals();
  steel.push(paint(shell, '#5b584f', 0.2, 0.85, seed * 3 + 1));

  // deck: four lateral strips with camber
  const deckPos: number[] = [];
  const deckIdx: number[] = [];
  const lateral = 14;
  for (let j = 0; j < rings.length; j++) {
    const st = stations[j];
    for (let u = 0; u <= lateral; u++) {
      const uu = (u / lateral) * 2 - 1;
      const x = uu * st.beam * 0.995;
      const camber = 0.32 * (1 - uu * uu);
      let z = st.z;
      if (j === 0) z += (hash2i(u, seed, 29) - 0.5) * 2.8;
      deckPos.push(x, st.deck + camber, z);
    }
  }
  for (let j = 0; j < rings.length - 1; j++) {
    for (let u = 0; u < lateral; u++) {
      const row = (lateral + 1);
      const a = j * row + u;
      const b = a + 1;
      const c = (j + 1) * row + u;
      const d = c + 1;
      deckIdx.push(a, c, b, b, c, d);
    }
  }
  const deck = new THREE.BufferGeometry();
  deck.setAttribute('position', new THREE.Float32BufferAttribute(deckPos, 3));
  deck.setIndex(deckIdx);
  deck.computeVertexNormals();
  steel.push(paint(deck, '#67655b', 0.22, 0.7, seed * 3 + 2));

  // raised longitudinal plate seams (four strakes per side)
  const makeSeam = (profileK: number) => {
    const sp: number[] = [];
    const si: number[] = [];
    for (let j = 0; j < rings.length; j++) {
      const p = rings[j][profileK];
      const prev = rings[j][Math.max(0, profileK - 1)];
      const next = rings[j][Math.min(profileK + 1, PROFILE_N - 1)];
      const tx = next.x - prev.x;
      const ty = next.y - prev.y;
      const len = Math.hypot(tx, ty) || 1;
      // outward normal in the cross-section plane
      const nx = ty / len;
      const ny = -tx / len;
      const off = 0.045;
      const w = 0.055;
      sp.push(
        p.x + nx * off - (tx / len) * w,
        p.y + ny * off - (ty / len) * w,
        p.z,
        p.x + nx * off + (tx / len) * w,
        p.y + ny * off + (ty / len) * w,
        p.z,
      );
    }
    for (let j = 0; j < rings.length - 1; j++) {
      const a = j * 2;
      si.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const seam = new THREE.BufferGeometry();
    seam.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    seam.setIndex(si);
    seam.computeVertexNormals();
    steel.push(paint(seam, '#3b3027', 0.18, 0.9, seed + 40 + profileK));
  };
  for (const k of SEAM_INDICES) makeSeam(k);

  // transverse butt seams at a few stations
  for (let j = 8; j < rings.length - 6; j += 9) {
    const sp: number[] = [];
    const si: number[] = [];
    for (let k = 0; k < PROFILE_N; k++) {
      const p = rings[j][k];
      sp.push(p.x * 1.006, p.y + 0.015, p.z);
      sp.push(p.x * 1.006, p.y + 0.015, p.z + 0.12);
    }
    for (let k = 0; k < PROFILE_N - 1; k++) {
      const a = k * 2;
      si.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
    const butt = new THREE.BufferGeometry();
    butt.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    butt.setIndex(si);
    butt.computeVertexNormals();
    steel.push(paint(butt, '#3f3429', 0.16, 0.9, seed + 80 + j));
  }

  // torn plate shards at the break
  const shardBase = rings[0];
  for (let k = 0; k < shardBase.length - 1; k++) {
    if (hash2i(k, seed, 41) < 0.62) continue;
    const a = shardBase[k];
    const b = shardBase[k + 1];
    const out = 0.5 + hash2i(k, seed, 43) * 1.5;
    const inward = 0.2 + hash2i(k, seed, 47) * 0.9;
    const tipA = new THREE.Vector3(a.x, a.y, a.z + (bow ? inward : -inward));
    const tipB = new THREE.Vector3(b.x, b.y, b.z + (bow ? out : -out));
    const shard = new THREE.BufferGeometry();
    shard.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [a.x, a.y, a.z, b.x, b.y, b.z, tipA.x, tipA.y, tipA.z, tipB.x, tipB.y, tipB.z],
        3,
      ),
    );
    shard.setIndex([0, 1, 2, 1, 3, 2]);
    shard.computeVertexNormals();
    steel.push(paint(shard, '#6b3f2b', 0.22, 1.2, seed + 120 + k));
  }

  // bulwark along both deck edges, with gaps
  for (const side of [-1, 1]) {
    const bp: number[] = [];
    const bi: number[] = [];
    for (let j = 0; j < stations.length; j++) {
      const st = stations[j];
      const x = side * st.beam * 0.998;
      let z = st.z;
      if (j === 0) z += (hash2i(side + 2, seed, 59) - 0.5) * 2.4;
      bp.push(x, st.deck, z, x, st.deck + (j < stations.length - 2 ? 0.82 : 0.36), z);
      if (j > 0 && hash2i(j, seed + side * 13, 61) > 0.83) {
        // collapsed section: keep the top edge low
        bp[bp.length - 2] = st.deck + 0.2;
      }
    }
    for (let j = 0; j < stations.length - 1; j++) {
      const a = j * 2;
      bi.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const bw = new THREE.BufferGeometry();
    bw.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
    bw.setIndex(bi);
    bw.computeVertexNormals();

    steel.push(paint(bw, '#5f5a4f', 0.18, 0.8, seed + 160 + side));
  }

  // ---- rivets: two bands along every strake, plus rings at the butt joints
  const rivetGeo = new THREE.SphereGeometry(1, 5, 3);
  const addRivet = (x: number, y: number, z: number, size: number, tint: string) => {
    const g = rivetGeo.clone();
    g.scale(size, size, size);
    g.translate(x, y, z);
    steel.push(paint(g, tint, 0.16, 1.1, seed + Math.round(z * 7 + x * 13)));
  };
  const seamRivet = (j: number, k: number) => {
    const p = rings[j][k];
    const prev = rings[j][Math.max(0, k - 1)];
    const next = rings[j][Math.min(PROFILE_N - 1, k + 1)];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    const nx = ty / len;
    const ny = -tx / len;
    addRivet(p.x + nx * 0.075, p.y + ny * 0.075, p.z, 0.062, '#443528');
  };
  for (const k of SEAM_INDICES) {
    for (let j = 2; j < rings.length - 1; j += 4) seamRivet(j, k);
  }
  for (let j = 10; j < rings.length - 8; j += 20) {
    for (let k = 1; k < PROFILE_N - 1; k++) seamRivet(j, k);
  }

  // ---- exposed frames and deck beams inside the break
  const frameCount = 5;
  for (let f = 0; f < frameCount; f++) {
    const j = 1 + f * 4;
    const st = stations[j];
    const pts: THREE.Vector3[] = [];
    for (let k = 2; k < PROFILE_N - 2; k += 2) {
      const p = rings[j][k];
      // pull the frame inboard, and keep it above the plating it sits behind
      pts.push(new THREE.Vector3(p.x * 0.9, p.y + (p.y < st.keel + 0.4 ? 0.3 : 0), p.z));
    }
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const frame = new THREE.TubeGeometry(curve, 48, 0.16, 4, false);
    steel.push(paint(frame, '#392d21', 0.2, 1.1, seed + 200 + f));
    const beam = transformed(
      new THREE.BoxGeometry(st.beam * 1.82, 0.28, 0.3),
      0,
      st.deck - 0.45,
      st.z,
    );
    steel.push(paint(beam, '#33281e', 0.18, 1.0, seed + 210 + f));
    for (const side of [-1, 1]) {
      const knee = transformed(
        new THREE.BoxGeometry(0.22, 1.15, 0.26),
        side * (st.beam * 0.88),
        st.deck - 1.05,
        st.z,
      );
      steel.push(paint(knee, '#2f251b', 0.18, 1.0, seed + 215 + f));
    }
  }

  return { stations, ringCount: count, rings };
}

function addSuperstructure(
  steel: THREE.BufferGeometry[],
  brass: THREE.BufferGeometry[],
  glass: THREE.BufferGeometry[],
  bowInfo: { stations: Station[]; rings: THREE.Vector3[][] },
): void {
  const deckY = 9.35;
  const seed = 900;

  // wheelhouse / accommodation block, close to the break
  const house = transformed(new THREE.BoxGeometry(10.4, 5.2, 11.5, 1, 1, 1), 0, deckY + 2.6, 13.0);
  steel.push(paint(house, '#726b5b', 0.2, 0.75, seed + 1));
  const roof = transformed(new THREE.BoxGeometry(11.4, 0.35, 12.5), 0, deckY + 5.25, 13.0);
  steel.push(paint(roof, '#5a4b3b', 0.14, 0.8, seed + 2));
  const lowerHouse = transformed(new THREE.BoxGeometry(11.6, 2.8, 9.6), 0, deckY + 1.3, 10.8);
  steel.push(paint(lowerHouse, '#6b6455', 0.2, 0.8, seed + 3));

  // bridge wings
  for (const side of [-1, 1]) {
    const wing = transformed(new THREE.BoxGeometry(5.2, 0.28, 4.2), side * 7.4, deckY + 4.55, 16.4);
    steel.push(paint(wing, '#665f51', 0.16, 0.7, seed + 4 + side));
    const brace = transformed(new THREE.BoxGeometry(0.18, 2.2, 3.2), side * 8.4, deckY + 3.1, 16.2);
    steel.push(paint(brace, '#4d463b', 0.18, 0.8, seed + 5 + side));
  }

  // front windows (wheelhouse)
  for (let i = 0; i < 5; i++) {
    const x = -3.9 + i * 1.95;
    const pane = transformed(new THREE.BoxGeometry(1.55, 1.1, 0.08), x, deckY + 3.2, 18.78);
    glass.push(paint(pane, '#0b1416', 0.08, 0.1, seed + 10 + i));
    const frame = transformed(new THREE.BoxGeometry(1.75, 1.3, 0.12), x, deckY + 3.2, 18.72);
    steel.push(paint(frame, '#3b332a', 0.1, 0.9, seed + 20 + i));
  }
  // side windows
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const pane = transformed(new THREE.BoxGeometry(0.08, 0.9, 1.35), side * 5.22, deckY + 3.25, 10.2 + i * 2.1);
      glass.push(paint(pane, '#0a1214', 0.06, 0.1, seed + 30 + i));
    }
  }

  // open bridge railing
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = side * (5.7 + i * 0.6);
      const post = transformed(new THREE.CylinderGeometry(0.035, 0.035, 1.05, 5), x, deckY + 5.5, 18.4);
      steel.push(paint(post, '#4c3b2b', 0.12, 1.0, seed + 40 + i));
    }
    const rail = transformed(new THREE.CylinderGeometry(0.03, 0.03, 3.1, 5), side * 7.2, deckY + 6.0, 18.4, 0, 0, Math.PI / 2);
    steel.push(paint(rail, '#4a3827', 0.1, 1.0, seed + 60 + side));
  }

  // bridge ladder (bent)
  for (const x of [-0.55, 0.55]) {
    const rung = transformed(new THREE.CylinderGeometry(0.035, 0.035, 5.4, 5), x, deckY + 2.4, 19.2, 0.12, 0, 0);
    steel.push(paint(rung, '#6a5334', 0.12, 1.0, seed + 80));
  }
  for (let i = 0; i < 8; i++) {
    const rung = transformed(new THREE.CylinderGeometry(0.025, 0.025, 1.15, 4), 0, deckY + 0.5 + i * 0.62, 19.2, 0, 0, Math.PI / 2);
    steel.push(paint(rung, '#5f4a31', 0.14, 1.0, seed + 90 + i));
  }

  // brass telegraph on the starboard bridge wing
  const tx = 1.0;
  const ty = deckY + 5.45;
  const tz = 17.0;
  brass.push(paint(transformed(new THREE.CylinderGeometry(0.34, 0.42, 0.16, 14), tx, ty + 0.08, tz), '#8b6b38', 0.1, 0.2, seed + 100));
  brass.push(paint(transformed(new THREE.CylinderGeometry(0.1, 0.14, 0.82, 10), tx, ty + 0.57, tz), '#a07a40', 0.08, 0.15, seed + 101));
  brass.push(paint(transformed(new THREE.BoxGeometry(0.52, 0.34, 0.18), tx, ty + 1.03, tz), '#b48a45', 0.08, 0.1, seed + 102));
  const dial = transformed(new THREE.CircleGeometry(0.17, 16), tx, ty + 1.03, tz + 0.095);
  brass.push(paint(dial, '#c8b070', 0.05, 0.1, seed + 103));
  const lever = transformed(new THREE.BoxGeometry(0.055, 0.06, 0.62), tx, ty + 1.03, tz + 0.24, -0.5, 0, 0);
  brass.push(paint(lever, '#c9a35b', 0.06, 0.1, seed + 104));
  brass.push(
    paint(transformed(new THREE.SphereGeometry(0.075, 8, 6), tx, ty + 1.16, tz + 0.48), '#e0c58a', 0.04, 0, seed + 105),
  );
  // repeater dials
  for (const side of [-1, 1]) {
    brass.push(
      paint(
        transformed(new THREE.CylinderGeometry(0.11, 0.12, 0.06, 12), tx + side * 0.65, ty + 0.35, tz - 0.1),
        '#9b7a43',
        0.06,
        0.1,
        seed + 106 + side,
      ),
    );
  }

  // binnacle + wheel (wheel is a photogenic close-up)
  brass.push(
    paint(transformed(new THREE.CylinderGeometry(0.3, 0.42, 0.9, 12), -1.7, ty + 0.45, 17.0), '#7d6136', 0.1, 0.2, seed + 110),
  );
  brass.push(paint(transformed(new THREE.SphereGeometry(0.34, 12, 8), -1.7, ty + 1.0, 17.0), '#8c6c3c', 0.06, 0.1, seed + 111));
  const wheel = transformed(new THREE.TorusGeometry(0.52, 0.055, 5, 14), -1.7, ty + 1.35, 17.0, 0, 0, 0);
  brass.push(paint(wheel, '#a27c42', 0.07, 0.1, seed + 112));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spoke = transformed(
      new THREE.CylinderGeometry(0.025, 0.025, 0.95, 4),
      -1.7 + Math.cos(a) * 0.47,
      ty + 1.35 + Math.sin(a) * 0.47,
      17.0,
      0,
      0,
      a,
    );
    brass.push(paint(spoke, '#96713b', 0.08, 0.15, seed + 113 + i));
  }
  // wheel pedestal
  brass.push(
    paint(transformed(new THREE.CylinderGeometry(0.12, 0.16, 1.3, 8), -1.7, ty + 0.65, 17.0), '#6f5732', 0.1, 0.2, seed + 122),
  );

  // searchlight on the wheelhouse roof
  steel.push(
    paint(transformed(new THREE.CylinderGeometry(0.38, 0.44, 0.55, 12), -3.2, deckY + 5.8, 15.0, Math.PI / 2, 0, 0), '#4d4b44', 0.1, 0.7, seed + 130),
  );
  const lens = transformed(new THREE.CircleGeometry(0.33, 14), -3.2, deckY + 5.8, 15.3);
  glass.push(paint(lens, '#182a2c', 0.05, 0.05, seed + 131));

  // broken foremast and crosstree
  const mast = transformed(new THREE.CylinderGeometry(0.16, 0.26, 9.5, 8), 0.6, deckY + 8.6, 13.5, 0.1, 0, 0.06);
  steel.push(paint(mast, '#5a4e3c', 0.15, 0.9, seed + 140));
  const cross = transformed(new THREE.CylinderGeometry(0.1, 0.12, 5.8, 6), 0.6, deckY + 11.0, 13.5, 0, 0, Math.PI / 2);
  steel.push(paint(cross, '#4f4435', 0.12, 0.9, seed + 141));
  const crosstip = transformed(new THREE.CylinderGeometry(0.07, 0.1, 2.8, 6), 0.6, deckY + 12.1, 13.8, 0.5, 0, 0);
  steel.push(paint(crosstip, '#4b4032', 0.14, 0.9, seed + 142));
}

function addDeckGear(
  steel: THREE.BufferGeometry[],
  brass: THREE.BufferGeometry[],
  glass: THREE.BufferGeometry[],
): void {
  const deck = 9.25;
  const seed = 1300;

  // cargo coaming and open hold, bow section
  const holdZ = 30.0;
  const coaming = (z: number, w: number, len: number) => {
    for (const side of [-1, 1]) {
      const wall = transformed(new THREE.BoxGeometry(0.28, 0.75, len), side * w * 0.5, deck + 0.35, z);
      steel.push(paint(wall, '#51483a', 0.14, 0.9, seed + 1 + side));
      const wall2 = transformed(new THREE.BoxGeometry(w, 0.75, 0.28), 0, deck + 0.35, z + side * len * 0.5);
      steel.push(paint(wall2, '#51483a', 0.14, 0.9, seed + 3 + side));
    }
    // dark hold interior
    const dark = transformed(new THREE.BoxGeometry(w - 0.45, 0.16, len - 0.45), 0, deck - 0.06, z);
    glass.push(paint(dark, '#080c0c', 0.05, 0.05, seed + 5));
    // a couple of fallen beams
    for (let i = 0; i < 3; i++) {
      const beam = transformed(new THREE.BoxGeometry(0.22, 0.2, len * 0.7), -w * 0.28 + i * w * 0.22, deck + 0.15 + i * 0.06, z + 0.6, 0.1 + i * 0.08, 0.2, 0);
      steel.push(paint(beam, '#3e3328', 0.16, 1.0, seed + 6 + i));
    }
  };
  coaming(holdZ, 5.8, 9.5);
  coaming(-29.0, 5.6, 8.5);

  // cargo masts + booms
  const mastGeo = (x: number, z: number, h: number) => {
    const mast = transformed(new THREE.CylinderGeometry(0.2, 0.34, h, 8), x, deck + h * 0.5, z);
    steel.push(paint(mast, '#594c3a', 0.15, 0.9, seed + 20 + x));
    const cap = transformed(new THREE.CylinderGeometry(0.42, 0.42, 0.32, 10), x, deck + h, z);
    steel.push(paint(cap, '#453a2d', 0.12, 0.8, seed + 21 + x));
  };
  mastGeo(0, 35.5, 12.0);
  mastGeo(0, -34.0, 11.0);
  // booms, one hanging outboard
  const boom = transformed(new THREE.CylinderGeometry(0.16, 0.26, 11.0, 7), 4.4, deck + 8.6, 30.5, 0.9, 0.4, Math.PI / 2.6);
  steel.push(paint(boom, '#5e4c35', 0.16, 0.9, seed + 30));
  const boom2 = transformed(new THREE.CylinderGeometry(0.15, 0.24, 9.0, 7), -3.8, deck + 7.2, -30.0, 0.6, -0.5, -Math.PI / 2.8);
  steel.push(paint(boom2, '#5a4a34', 0.16, 0.9, seed + 31));
  // rigging wires
  for (const [x0, y0, z0, x1, y1, z1] of [
    [0, deck + 12, 35.5, 6.5, deck + 0.3, 24],
    [0, deck + 12, 35.5, -6.5, deck + 0.6, 25],
    [0, deck + 11, -34, 6.0, deck + 0.5, -25],
  ]) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    const wire = new THREE.CylinderGeometry(0.022, 0.022, len, 4);
    const mid = new THREE.Vector3(x0 + dx * 0.5, y0 + dy * 0.5, z0 + dz * 0.5);
    // orient a Y-axis cylinder along the wire
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(dx, dy, dz).normalize(),
    );
    wire.applyQuaternion(q);
    wire.translate(mid.x, mid.y, mid.z);
    steel.push(paint(wire, '#3c3a34', 0.1, 0.7, seed + 40));
  }

  // deck winches
  for (const [x, z] of [
    [3.4, 24.5],
    [-3.2, -24.0],
    [2.9, -36.0],
  ]) {
    const drum = transformed(new THREE.CylinderGeometry(0.7, 0.7, 1.9, 12), x, deck + 0.9, z, 0, 0, Math.PI / 2);
    steel.push(paint(drum, '#4c4439', 0.12, 0.8, seed + 50 + x));
    for (const s of [-1, 1]) {
      const plate = transformed(new THREE.BoxGeometry(0.18, 1.5, 1.8), x + s * 1.05, deck + 0.75, z);
      steel.push(paint(plate, '#51463a', 0.12, 0.8, seed + 51 + s));
    }
    const motor = transformed(new THREE.BoxGeometry(1.0, 0.8, 0.9), x, deck + 0.45, z + 1.45);
    steel.push(paint(motor, '#433b31', 0.14, 0.85, seed + 52));
  }

  // bollards, ventilators, mushroom cowls
  for (const z of [-48, -22, -8, 20, 44, 50]) {
    for (const side of [-1, 1]) {
      const x = side * 6.9;
      const bollard = transformed(new THREE.CylinderGeometry(0.16, 0.22, 0.65, 8), x, deck + 0.32, z);
      steel.push(paint(bollard, '#3f382e', 0.12, 0.9, seed + 60 + z));
      const head = transformed(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 8), x, deck + 0.68, z);
      steel.push(paint(head, '#51463a', 0.1, 0.8, seed + 61 + z));
    }
  }
  for (const [x, z] of [
    [-4.6, 22.0],
    [4.8, 22.0],
    [-4.8, -20.0],
    [4.6, -20.0],
    [-2.8, 4.0],
    [2.2, -6.5],
  ]) {
    const stem = transformed(new THREE.CylinderGeometry(0.12, 0.2, 1.0, 7), x, deck + 0.5, z);
    steel.push(paint(stem, '#4b4437', 0.12, 0.85, seed + 70 + x));
    const cowl = transformed(new THREE.CylinderGeometry(0.45, 0.2, 0.4, 10), x, deck + 1.05, z);
    steel.push(paint(cowl, '#554c3e', 0.12, 0.8, seed + 71 + z));
  }

  // railing remnants along the forecastle
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const z = 44 + i * 1.55;
      const x = side * 7.5;
      const post = transformed(new THREE.CylinderGeometry(0.028, 0.032, 0.95, 5), x, deck + 0.95, z, 0.08 * (hash2i(i, side, 1) - 0.5), 0, 0);
      steel.push(paint(post, '#4d3b28', 0.14, 1.0, seed + 80 + i));
      if (i % 3 !== 1) {
        const rail = transformed(new THREE.CylinderGeometry(0.022, 0.022, 1.6, 4), x, deck + 1.4, z + 0.75, 0, 0, 0);
        steel.push(paint(rail, '#4b3927', 0.12, 1.0, seed + 90 + i));
      }
    }
  }

  // hawse pipes and a length of chain at the bow
  for (const side of [-1, 1]) {
    const hawse = transformed(new THREE.CylinderGeometry(0.3, 0.34, 0.7, 10), side * 5.5, deck + 0.5, 52.0, Math.PI / 2, 0, 0);
    steel.push(paint(hawse, '#27302c', 0.12, 0.6, seed + 100 + side));
    for (let i = 0; i < 4; i++) {
      const link = transformed(new THREE.TorusGeometry(0.2, 0.05, 4, 8), side * 5.4, deck + 0.25 - i * 0.32, 52.9 + i * 0.1, i % 2 === 0 ? 0 : Math.PI / 2, 0, 0);
      steel.push(paint(link, '#3a2f25', 0.12, 1.0, seed + 110 + i));
    }
  }

  // broken propeller and rudder at the stern
  const shaft = transformed(new THREE.CylinderGeometry(0.28, 0.34, 5.0, 10), 0, 2.7, -56.5, Math.PI / 2, 0, 0);
  steel.push(paint(shaft, '#4e4437', 0.12, 0.85, seed + 120));
  const hub = transformed(new THREE.ConeGeometry(0.62, 1.1, 9), 0, 2.7, -59.0, Math.PI / 2, 0, 0);
  steel.push(paint(hub, '#7a5c34', 0.14, 0.7, seed + 121));
  const blade = new THREE.BoxGeometry(0.16, 2.9, 0.9);
  blade.translate(0, 1.35, 0);
  const bladePts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const g = blade.clone();
    g.rotateY(a * 0.2);
    g.rotateZ(a);
    g.rotateX(0.35);
    g.translate(0, 2.7, -59.2);
    bladePts.push(g);
  }
  for (let i = 0; i < bladePts.length; i++) steel.push(paint(bladePts[i], '#705634', 0.16, 0.8, seed + 122 + i));
  const rudder = transformed(new THREE.BoxGeometry(0.28, 4.5, 3.0), 0, 2.0, -56.6, 0.1, 0.25, 0.12);
  steel.push(paint(rudder, '#4d443a', 0.14, 0.8, seed + 130));

  // silt drifts on deck and in the break
  const siltColor = '#5a5446';
  for (const [x, y, z, sx, sy, sz] of [
    [1.5, deck + 0.12, 21.0, 3.2, 0.24, 5.0],
    [-3.0, deck + 0.15, 4.8, 2.4, 0.3, 3.4],
    [4.0, deck + 0.1, -14.0, 3.4, 0.22, 5.5],
    [-2.5, deck + 0.1, -38.0, 2.8, 0.2, 4.0],
    [0.0, deck + 0.12, 23.0, 2.0, 0.25, 3.2],
  ]) {
    const drift = transformed(new THREE.SphereGeometry(1, 9, 5), x, y, z, 0, 0, 0, sx, sy, sz);
    steel.push(paint(drift, siltColor, 0.12, 0.15, seed + 140));
  }

  // portholes: brass rims and dark glass along the bow accommodation
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = 8.8 + i * 2.1;
      const x = side * 5.225;
      const rim = transformed(new THREE.TorusGeometry(0.35, 0.055, 5, 12), x, deckYForPorthole(z), z, 0, Math.PI / 2, 0);
      brass.push(paint(rim, '#9d7b42', 0.08, 0.2, seed + 150 + i));
      const pane = transformed(new THREE.CircleGeometry(0.31, 12), x, deckYForPorthole(z), z, 0, side > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
      glass.push(paint(pane, '#0c1718', 0.06, 0, seed + 160 + i));
    }
  }
}

function deckYForPorthole(z: number): number {
  // portholes sit in the lower accommodation block side
  return 12.1 + (z - 8.8) * 0.02;
}

export function buildWreck(terrain: Terrain): WreckBuild {
  const steel: THREE.BufferGeometry[] = [];
  const brass: THREE.BufferGeometry[] = [];
  const glass: THREE.BufferGeometry[] = [];

  const bow = buildSection(steel, true, 11);
  buildSection(steel, false, 23);
  addSuperstructure(steel, brass, glass, bow);
  addDeckGear(steel, brass, glass);

  const group = new THREE.Group();
  group.name = 'TheVerglas';

  const steelMat = makeSteelMaterial();
  const brassMat = makeBrassMaterial();
  const glassMat = makeGlassMaterial();

  const steelMesh = new THREE.Mesh(mergeParts(steel), steelMat);
  steelMesh.name = 'VerglasHull';
  const brassMesh = new THREE.Mesh(mergeParts(brass), brassMat);
  brassMesh.name = 'VerglasBrass';
  const glassMesh = new THREE.Mesh(mergeParts(glass), glassMat);
  glassMesh.name = 'VerglasGlass';
  group.add(steelMesh, brassMesh, glassMesh);

  // ---- placement on the shelf slope
  const cx = -290;
  const cz = 330;
  const cy = terrain.getHeight(cx, cz);

  // Pick the heading with the strongest rise over the hull's length, so the
  // bow is guaranteed to point uphill rather than downhill.
  let bestYaw = 0;
  let bestRise = -Infinity;
  const halfLen = 52;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const ax = cx + Math.sin(a) * halfLen;
    const az = cz + Math.cos(a) * halfLen;
    const bx = cx - Math.sin(a) * halfLen;
    const bz = cz - Math.cos(a) * halfLen;
    const rise = terrain.getHeight(ax, az) - terrain.getHeight(bx, bz);
    if (rise > bestRise) {
      bestRise = rise;
      bestYaw = a;
    }
  }
  const pitch = -Math.atan2(bestRise, halfLen * 2) * 0.9;
  const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), bestYaw);
  const qPitch = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), pitch);
  const qList = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), THREE.MathUtils.degToRad(28));

  group.position.set(cx, cy + 1.55, cz);
  group.quaternion.copy(qYaw).multiply(qPitch).multiply(qList);

  let triangles = 0;
  for (const m of [steelMesh, brassMesh, glassMesh]) {
    triangles += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  }

  return {
    group,
    triangles: Math.round(triangles),
    materials: { steel: steelMat, brass: brassMat, glass: glassMat },
  };
}
