import * as THREE from 'three';
import type { QualitySettings } from '../core/contracts';
import { LANDMARKS } from '../data/landmarks';
import {
  type LifeShared,
  type GeometryPart,
  makeRng,
  instanced,
  finishInstanced,
  lifeMaterial,
  mergeParts,
  loftGeometry,
  plateGeometry,
  paintGeometry,
  orientToTangent,
} from './common';
import { LIFE_GLSL } from './shaders';

interface WhalePath {
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  speed: number;
  phase: number;
  yBase: number;
  yAmp: number;
  roll: number;
}

const PATHS: WhalePath[] = [
  // The close pass: this ellipse crosses within ~20 m of the whale-road anchor.
  { cx: LANDMARKS.whales.x - 18, cz: LANDMARKS.whales.z - 52, rx: 72, rz: 42, speed: 0.023, phase: 1.1, yBase: 0, yAmp: 6.5, roll: 0.05 },
  { cx: LANDMARKS.whales.x + 55, cz: LANDMARKS.whales.z - 15, rx: 105, rz: 68, speed: 0.0165, phase: 3.4, yBase: -9, yAmp: 5.0, roll: 0.035 },
  { cx: LANDMARKS.whales.x - 20, cz: LANDMARKS.whales.z + 40, rx: 58, rz: 40, speed: 0.026, phase: 5.2, yBase: -24, yAmp: 4.0, roll: 0.04 },
];

function whaleProfileSections(): Array<{ z: number; rx: number; ry: number; cy: number }> {
  const controls: Array<{ z: number; rx: number; ry: number; cy: number }> = [
    { z: 7.0, rx: 0.04, ry: 0.06, cy: -0.05 },
    { z: 6.75, rx: 0.40, ry: 0.42, cy: -0.08 },
    { z: 6.30, rx: 0.82, ry: 0.80, cy: -0.12 },
    { z: 5.70, rx: 1.16, ry: 1.08, cy: -0.16 },
    { z: 4.90, rx: 1.42, ry: 1.30, cy: -0.18 },
    { z: 3.90, rx: 1.58, ry: 1.45, cy: -0.16 },
    { z: 2.60, rx: 1.69, ry: 1.55, cy: -0.12 },
    { z: 1.20, rx: 1.72, ry: 1.58, cy: -0.10 },
    { z: -0.30, rx: 1.64, ry: 1.55, cy: -0.08 },
    { z: -1.80, rx: 1.44, ry: 1.42, cy: -0.06 },
    { z: -3.10, rx: 1.12, ry: 1.16, cy: -0.04 },
    { z: -4.25, rx: 0.76, ry: 0.86, cy: -0.02 },
    { z: -5.25, rx: 0.43, ry: 0.55, cy: 0.00 },
    { z: -6.10, rx: 0.22, ry: 0.30, cy: 0.00 },
    { z: -6.75, rx: 0.10, ry: 0.14, cy: 0.00 },
  ];
  const out: Array<{ z: number; rx: number; ry: number; cy: number }> = [];
  const rings = 30;
  for (let i = 0; i <= rings; i++) {
    const z = 7.0 - (i / rings) * 13.75;
    let a = controls[0];
    let b = controls[controls.length - 1];
    for (let k = 0; k < controls.length - 1; k++) {
      if (z <= controls[k].z && z >= controls[k + 1].z) {
        a = controls[k];
        b = controls[k + 1];
        break;
      }
    }
    const span = a.z - b.z || 1;
    const t = THREE.MathUtils.clamp((a.z - z) / span, 0, 1);
    const e = t * t * (3 - 2 * t);
    out.push({
      z,
      rx: THREE.MathUtils.lerp(a.rx, b.rx, e),
      ry: THREE.MathUtils.lerp(a.ry, b.ry, e),
      cy: THREE.MathUtils.lerp(a.cy, b.cy, e),
    });
  }
  return out;
}

function heroWhaleGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const body = loftGeometry({
    sections: whaleProfileSections(),
    radial: 20,
    capStart: true,
    capEnd: true,
    color: (t, a, x, y) => new THREE.Color('#1a2226').lerp(new THREE.Color('#9a9c93'), THREE.MathUtils.smoothstep(-y, -0.5, 1.1)),
  });
  parts.push({ geo: body, part: 0 });

  // long humpback pectorals with a knobbly leading edge
  for (const side of [-1, 1]) {
    const outline: Array<[number, number]> = [
      [side * 1.30, 1.05],
      [side * 2.10, 1.22],
      [side * 2.70, 1.05],
      [side * 3.08, 0.78],
      [side * 3.35, 0.40],
      [side * 3.30, 0.10],
      [side * 2.85, -0.10],
      [side * 2.28, -0.55],
      [side * 1.80, -0.82],
      [side * 1.28, -0.45],
      [side * 1.05, 0.10],
    ].map(([x, z]) => [x, -z]);
    const fin = plateGeometry({
      outline,
      thickness: 0.075,
      normalAxis: 'y',
      color: new THREE.Color('#c2c1b5'),
    });
    // Humpback pectorals are long, knobbly and droop away from the flank; a
    // flat horizontal wing disappears in side silhouette.
    fin.rotateZ(side * -0.46);
    fin.rotateY(side * 0.16);
    fin.translate(0, -0.55, 1.55);
    parts.push({ geo: fin, part: side < 0 ? 1 : 2 });
  }

  // fluke: two lobes with a central notch
  const flukeOutline: Array<[number, number]> = [
    [0.0, -5.85],
    [0.62, -6.05],
    [1.55, -6.65],
    [2.30, -7.10],
    [2.05, -7.55],
    [1.10, -7.28],
    [0.30, -7.02],
    [0.0, -7.20],
    [-0.30, -7.02],
    [-1.10, -7.28],
    [-2.05, -7.55],
    [-2.30, -7.10],
    [-1.55, -6.65],
    [-0.62, -6.05],
  ].map(([x, z]) => [x, -z]);
  const fluke = plateGeometry({
    outline: flukeOutline,
    thickness: 0.10,
    normalAxis: 'y',
    color: new THREE.Color('#242c2f'),
  });
  fluke.translate(0, -0.02, 0);
  parts.push({ geo: fluke, part: 3 });

  const dorsal = plateGeometry({
    outline: [[0.30, 0.10], [0.08, 0.42], [-0.20, 0.12], [-0.28, 0.04]],
    thickness: 0.05,
    normalAxis: 'x',
    color: new THREE.Color('#1d2529'),
  });
  dorsal.translate(0, 1.25, -2.6);
  parts.push({ geo: dorsal, part: 4 });

  // head tubercles: small pale knobs along the rostrum
  const tubercles: Array<{ geo: THREE.BufferGeometry; part: number }> = [];
  for (let i = 0; i < 12; i++) {
    const a = i * 2.399;
    const z = 5.9 + (i % 4) * 0.34;
    const rr = 0.25 + (i % 3) * 0.12;
    const knob = new THREE.OctahedronGeometry(0.075 + (i % 2) * 0.025, 0);
    knob.translate(Math.cos(a) * rr, 0.22 + Math.sin(a * 1.7) * 0.18, z);
    paintGeometry(knob, new THREE.Color('#7d8178'));
    tubercles.push({ geo: knob, part: 5 });
  }
  for (const t of tubercles) parts.push(t);

  return mergeParts(parts);
}

function farWhaleGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const body = loftGeometry({
    sections: [
      { z: 7.0, rx: 0.06, ry: 0.08 },
      { z: 5.8, rx: 1.15, ry: 1.05 },
      { z: 3.0, rx: 1.68, ry: 1.55 },
      { z: 0.0, rx: 1.62, ry: 1.52 },
      { z: -3.2, rx: 1.05, ry: 1.10 },
      { z: -5.5, rx: 0.35, ry: 0.44 },
      { z: -6.7, rx: 0.08, ry: 0.12 },
    ],
    radial: 7,
    capStart: true,
    capEnd: true,
    color: () => new THREE.Color('#2a3337'),
  });
  parts.push({ geo: body, part: 0 });
  const finOutline: Array<[number, number]> = [
    [1.2, 1.2],
    [3.2, 0.2],
    [2.2, -0.6],
    [1.0, 0.1],
  ];
  for (const side of [-1, 1]) {
    const fin = plateGeometry({
      outline: finOutline.map(([x, z]) => [side * x, -z]),
      thickness: 0.04,
      normalAxis: 'y',
      color: new THREE.Color('#343c40'),
    });
    fin.rotateZ(side * -0.46);
    fin.rotateY(side * 0.16);
    fin.translate(0, -0.55, 1.5);
    parts.push({ geo: fin, part: side < 0 ? 1 : 2 });
  }
  const fluke = plateGeometry({
    outline: [[0, -6.0], [2.2, -7.2], [1.2, -7.6], [0, -7.3], [-1.2, -7.6], [-2.2, -7.2]].map(([x, z]) => [x, -z]),
    thickness: 0.08,
    normalAxis: 'y',
    color: new THREE.Color('#2c3438'),
  });
  parts.push({ geo: fluke, part: 3 });
  return mergeParts(parts);
}

interface WhaleRuntime {
  path: WhalePath;
  phase: number;
}

export class Whales {
  readonly group = new THREE.Group();
  readonly anchor = new THREE.Vector3(LANDMARKS.whales.x, -LANDMARKS.whales.depth, LANDMARKS.whales.z);
  private shared: LifeShared;
  private rng: ReturnType<typeof makeRng>;
  private getHeight: (x: number, z: number) => number;
  private hero: THREE.InstancedMesh | null = null;
  private far: THREE.InstancedMesh | null = null;
  private heroMat: THREE.ShaderMaterial | null = null;
  private heroGeo: THREE.BufferGeometry | null = null;
  private farGeo: THREE.BufferGeometry | null = null;
  private heroPhases: THREE.InstancedBufferAttribute | null = null;
  private farPhases: THREE.InstancedBufferAttribute | null = null;
  private whales: WhaleRuntime[] = [];
  private accum = 1;
  private cullDist = 300;
  private tmpPos = new THREE.Vector3();
  private tmpTangent = new THREE.Vector3();
  private tmpMat = new THREE.Matrix4();
  private tmpRoll = new THREE.Matrix4();

  constructor(shared: LifeShared, getHeight: (x: number, z: number) => number) {
    this.shared = shared;
    this.getHeight = getHeight;
    this.rng = makeRng(0x00a1e);
    this.group.name = 'HumpbackPod';
    this.group.visible = false;
  }

  init(): void {
    this.heroMat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.whaleVert,
      fragmentBody: LIFE_GLSL.whaleFrag,
      side: THREE.DoubleSide,
    });
    this.heroGeo = heroWhaleGeometry();
    this.farGeo = farWhaleGeometry();
    const heroPhases = new Float32Array(3);
    const farPhases = new Float32Array(3);
    this.heroPhases = new THREE.InstancedBufferAttribute(heroPhases, 1);
    this.farPhases = new THREE.InstancedBufferAttribute(farPhases, 1);
    this.heroGeo.setAttribute('aPhase', this.heroPhases);
    this.farGeo.setAttribute('aPhase', this.farPhases);
    const tints = new Float32Array([1.0, 1.0, 1.0, 0.9, 0.92, 0.92, 1.05, 1.02, 0.98]);
    this.heroGeo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 3));
    this.farGeo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 3));

    this.hero = instanced(this.heroGeo, this.heroMat, 3, 'WhalesHero');
    this.far = instanced(this.farGeo, this.heroMat, 3, 'WhalesFar');
    finishInstanced(this.hero);
    finishInstanced(this.far);
    this.group.add(this.hero, this.far);
    for (let i = 0; i < 3; i++) {
      this.whales.push({ path: PATHS[i], phase: this.rng.next() * Math.PI * 2 });
    }
    // Place every whale on its path before the first frame so nothing pops in
    // at the world origin.
    const heroPhaseArr = this.heroPhases.array as Float32Array;
    for (let i = 0; i < 3; i++) {
      this.poseWhale(i, 0);
      this.hero.setMatrixAt(i, this.tmpMat);
      heroPhaseArr[i] = this.whales[i].phase;
    }
    this.hero.count = 3;
    this.far.count = 0;
    this.hero.visible = true;
    this.far.visible = false;
    this.hero.instanceMatrix.needsUpdate = true;
    this.heroPhases.needsUpdate = true;
    this.group.visible = false;
    this.accum = 1;
  }

  /** Write whale `i`'s current pose into `this.tmpMat` (shared scratch). */
  private poseWhale(i: number, time: number): void {
    const w = this.whales[i];
    const p = w.path;
    const t = time * p.speed + p.phase;
    const x = p.cx + Math.cos(t) * p.rx;
    const z = p.cz + Math.sin(t) * p.rz;
    const y = this.whaleY(x, z, p.yBase + Math.sin(t * 0.47 + 1.4) * p.yAmp);
    this.tmpPos.set(x, y, z);
    const dx = -Math.sin(t) * p.rx * p.speed;
    const dz = Math.cos(t) * p.rz * p.speed;
    const dy = Math.cos(t * 0.47 + 1.4) * p.yAmp * 0.47 * p.speed;
    this.tmpTangent.set(dx, dy, dz);
    orientToTangent(this.tmpPos, this.tmpTangent, this.tmpMat, 1.0);
    const roll = Math.sin(t * 0.7 + p.phase) * p.roll;
    this.tmpRoll.makeRotationZ(roll);
    this.tmpMat.multiply(this.tmpRoll);
  }

  private whaleY(x: number, z: number, base: number): number {
    const ground = this.getHeight(x, z);
    // On the authored terrain the plain sits ~75 m below the road. Until the
    // terrain lands, keep the pod below the surface rather than in the sky.
    return Math.min(-12, Math.max(ground + 10, -LANDMARKS.whales.depth + base));
  }

  update(time: number, dt: number, camera: THREE.Camera, quality: QualitySettings): void {
    if (!this.hero || !this.far) return;
    this.cullDist = Math.min(340, Math.max(180, quality.lifeDistance * 2.2));
    const dist = Math.hypot(camera.position.x - this.anchor.x, camera.position.z - this.anchor.z);
    this.group.visible = dist < this.cullDist;
    if (!this.group.visible) return;

    this.accum += dt;
    if (this.accum < 0.05) return;
    this.accum = 0;

    let heroCount = 0;
    let farCount = 0;
    const heroPhaseArr = this.heroPhases!.array as Float32Array;
    const farPhaseArr = this.farPhases!.array as Float32Array;

    for (let i = 0; i < 3; i++) {
      this.poseWhale(i, time);
      const w = this.whales[i];
      const d = camera.position.distanceTo(this.tmpPos);
      if (d < 82) {
        this.hero!.setMatrixAt(heroCount, this.tmpMat);
        heroPhaseArr[heroCount] = w.phase;
        heroCount++;
      } else {
        this.far!.setMatrixAt(farCount, this.tmpMat);
        farPhaseArr[farCount] = w.phase;
        farCount++;
      }
    }
    this.hero.count = heroCount;
    this.far.count = farCount;
    this.hero.visible = heroCount > 0;
    this.far.visible = farCount > 0;
    this.hero.instanceMatrix.needsUpdate = true;
    this.far.instanceMatrix.needsUpdate = true;
    this.heroPhases!.needsUpdate = true;
    this.farPhases!.needsUpdate = true;
  }

  setQuality(q: QualitySettings): void {
    this.cullDist = Math.min(340, Math.max(180, q.lifeDistance * 2.2));
  }

  dispose(): void {
    this.heroGeo?.dispose();
    this.farGeo?.dispose();
    this.heroMat?.dispose();
    this.group.clear();
  }
}
