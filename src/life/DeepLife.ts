import * as THREE from 'three';
import type { QualitySettings, SubmarineApi } from '../core/contracts';
import { LANDMARKS } from '../data/landmarks';
import {
  type GeometryPart,
  type LifeShared,
  type Rng,
  makeRng,
  instanced,
  finishInstanced,
  lifeMaterial,
  mergeParts,
  loftGeometry,
  tubeGeometry,
  ribbonGeometry,
  paintGeometry,
  setInstanceTransform,
  orientToTangent,
  terrainNormal,
} from './common';
import { LIFE_GLSL } from './shaders';

// -----------------------------------------------------------------------------
// Humboldt squid
// -----------------------------------------------------------------------------

function squidGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const mantle = loftGeometry({
    sections: [
      { z: -0.02, rx: 0.105, ry: 0.118, cy: -0.01 },
      { z: 0.10, rx: 0.150, ry: 0.168, cy: -0.005 },
      { z: 0.28, rx: 0.163, ry: 0.180, cy: 0.0 },
      { z: 0.48, rx: 0.148, ry: 0.162, cy: 0.0 },
      { z: 0.66, rx: 0.108, ry: 0.124, cy: 0.0 },
      { z: 0.82, rx: 0.052, ry: 0.068, cy: 0.0 },
      { z: 0.92, rx: 0.014, ry: 0.020, cy: 0.0 },
    ],
    radial: 7,
    capEnd: true,
    color: (t, a, x, y) => {
      const dorsal = THREE.MathUtils.smoothstep(y, -0.02, 0.16);
      const base = new THREE.Color('#7a3a28').lerp(new THREE.Color('#d8c9b4'), dorsal * 0.55);
      return base.lerp(new THREE.Color('#a44c30'), Math.max(0, Math.sin(t * 10.0 + a * 3.0)) * 0.18);
    },
  });
  parts.push({ geo: mantle, part: 0 });

  // head between mantle opening and the arm crown
  const head = new THREE.SphereGeometry(0.105, 7, 6);
  head.scale(1.0, 0.95, 0.9);
  head.translate(0, 0.0, -0.055);
  paintGeometry(head, (x, y, z) => new THREE.Color('#8c4a32').lerp(new THREE.Color('#e0d3bd'), THREE.MathUtils.smoothstep(y, 0.0, 0.1) * 0.4));
  parts.push({ geo: head, part: 0 });

  // eight arms + two longer tentacles, all tapering to points
  for (let i = 0; i < 10; i++) {
    const tentacle = i >= 8;
    const a = ((i % 8) / 8) * Math.PI * 2 + 0.09;
    const spread = tentacle ? 0.09 : 0.07;
    const len = tentacle ? 0.86 : 0.46 + (i % 3) * 0.05;
    const base = new THREE.Vector3(Math.cos(a) * spread, Math.sin(a) * spread - 0.01, -0.09);
    const pts: THREE.Vector3[] = [base];
    const steps = tentacle ? 4 : 3;
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      const radial = spread + Math.pow(t, 1.6) * (tentacle ? 0.055 : 0.115);
      pts.push(new THREE.Vector3(
        Math.cos(a) * radial,
        Math.sin(a) * radial - t * 0.035 - t * t * 0.02,
        -0.09 - t * len,
      ));
    }
    const radii = pts.map((_, k) => (tentacle ? 0.020 : 0.024) * (1 - (k / steps) * 0.88));
    parts.push({
      geo: tubeGeometry({
        points: pts,
        radii,
        radial: 3,
        color: (t) => new THREE.Color('#b86749').lerp(new THREE.Color('#e5c7ae'), Math.pow(t, 1.6)),
      }),
      part: 1,
    });
    if (tentacle) {
      const club = new THREE.SphereGeometry(0.024, 4, 3);
      club.scale(1.0, 0.7, 1.9);
      club.translate(pts[pts.length - 1].x, pts[pts.length - 1].y, pts[pts.length - 1].z + 0.02);
      paintGeometry(club, new THREE.Color('#d8b295'));
      parts.push({ geo: club, part: 1 });
    }
  }

  // two triangular tail fins at the mantle tip
  for (const side of [-1, 1]) {
    const fin = new THREE.Shape();
    const outline: Array<[number, number]> = [
      [0.0, 0.0],
      [side * 0.20, -0.26],
      [side * 0.10, -0.34],
      [0.0, -0.10],
    ];
    fin.moveTo(outline[0][0], outline[0][1]);
    for (let i = 1; i < outline.length; i++) fin.lineTo(outline[i][0], outline[i][1]);
    fin.closePath();
    const geo = new THREE.ShapeGeometry(fin);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0.0, 0.84);
    paintGeometry(geo, new THREE.Color('#9a5139'));
    parts.push({ geo, part: 2 });
  }

  return mergeParts(parts);
}

// -----------------------------------------------------------------------------
// Anglerfish
// -----------------------------------------------------------------------------

function anglerGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const body = loftGeometry({
    sections: [
      { z: 0.19, rx: 0.012, ry: 0.012 },
      { z: 0.13, rx: 0.052, ry: 0.058 },
      { z: 0.04, rx: 0.083, ry: 0.080 },
      { z: -0.06, rx: 0.070, ry: 0.074 },
      { z: -0.14, rx: 0.036, ry: 0.048 },
      { z: -0.20, rx: 0.010, ry: 0.020 },
    ],
    radial: 6,
    capStart: true,
    capEnd: true,
    color: (t, a, x, y) => new THREE.Color('#2a2118').lerp(new THREE.Color('#4a3726'), THREE.MathUtils.smoothstep(y, -0.04, 0.06) * 0.6),
  });
  parts.push({ geo: body, part: 0 });

  // pectoral fins
  for (const side of [-1, 1]) {
    const fin = new THREE.ConeGeometry(0.035, 0.075, 3);
    fin.rotateZ(side * 1.9);
    fin.rotateY(side * 0.5);
    fin.translate(side * 0.062, -0.03, -0.01);
    paintGeometry(fin, new THREE.Color('#33291d'));
    parts.push({ geo: fin, part: 0 });
  }

  // illicium: arcs up over the head and forward
  const illicium: THREE.Vector3[] = [];
  const radii: number[] = [];
  for (let i = 0; i <= 5; i++) {
    const t = i / 5;
    illicium.push(new THREE.Vector3(
      Math.sin(t * 2.4) * 0.012,
      0.055 + t * 0.13 - t * t * 0.03,
      0.055 + t * 0.17,
    ));
    radii.push(0.007 * (1 - t * 0.55));
  }
  parts.push({
    geo: tubeGeometry({
      points: illicium,
      radii,
      radial: 2,
      color: () => new THREE.Color('#3a2f22'),
    }),
    part: 1,
  });

  const lurePos = illicium[illicium.length - 1];
  const lure = new THREE.SphereGeometry(0.026, 5, 4);
  lure.translate(lurePos.x, lurePos.y + 0.01, lurePos.z + 0.01);
  paintGeometry(lure, new THREE.Color(1, 1, 1));
  parts.push({ geo: lure, part: 2 });

  // a row of needle teeth on the lower jaw
  for (let i = 0; i < 5; i++) {
    const tooth = new THREE.ConeGeometry(0.0035, 0.016, 3);
    tooth.translate(-0.028 + i * 0.014, -0.038, 0.095 + (i % 2) * 0.006);
    tooth.rotateX(0.4);
    paintGeometry(tooth, new THREE.Color('#b8ac91'));
    parts.push({ geo: tooth, part: 0 });
  }

  return mergeParts(parts);
}

// -----------------------------------------------------------------------------
// Dumbo octopus
// -----------------------------------------------------------------------------

function dumboGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];

  const mantle = new THREE.SphereGeometry(0.095, 9, 7);
  mantle.scale(1.0, 0.92, 1.05);
  mantle.translate(0, 0.03, 0);
  paintGeometry(mantle, (x, y, z) => {
    const dorsal = THREE.MathUtils.smoothstep(y, -0.05, 0.12);
    return new THREE.Color('#8c3520').lerp(new THREE.Color('#d98a68'), dorsal * 0.55 + Math.max(0, Math.sin(x * 60.0 + z * 40.0)) * 0.06);
  });
  parts.push({ geo: mantle, part: 0 });

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.12;
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 4; k++) {
      const t = k / 4;
      const radial = 0.035 + t * 0.055;
      pts.push(new THREE.Vector3(
        Math.cos(a) * radial,
        -0.005 - t * 0.19 - t * t * 0.03,
        Math.sin(a) * radial,
      ));
    }
    parts.push({
      geo: tubeGeometry({
        points: pts,
        radii: [0.017, 0.014, 0.010, 0.006, 0.002],
        radial: 3,
        color: (t) => new THREE.Color('#a34528').lerp(new THREE.Color('#e7a383'), Math.pow(t, 1.2)),
      }),
      part: 1,
    });
  }

  // the signature dumbo ears
  for (const side of [-1, 1]) {
    const ear = new THREE.SphereGeometry(0.062, 6, 5);
    ear.scale(1.15, 0.9, 0.42);
    ear.translate(side * 0.085, 0.045, 0.012);
    paintGeometry(ear, (x, y, z) => new THREE.Color('#b25434').lerp(new THREE.Color('#e8b191'), THREE.MathUtils.smoothstep(y, 0.0, 0.1) * 0.5 + Math.abs(x) * 1.2));
    parts.push({ geo: ear, part: 2 });
  }

  return mergeParts(parts);
}

// -----------------------------------------------------------------------------
// Vent tube worms
// -----------------------------------------------------------------------------

function tubeWormTubeGeometry(): THREE.BufferGeometry {
  return tubeGeometry({
    points: [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.018, 0.42, 0.012),
      new THREE.Vector3(0.004, 0.82, -0.006),
      new THREE.Vector3(-0.012, 1.14, 0.0),
    ],
    radii: [0.026, 0.022, 0.018, 0.015],
    radial: 4,
    color: (t) => new THREE.Color('#d8cbba').lerp(new THREE.Color('#f0e3d2'), Math.pow(t, 0.6)),
  });
}

function tubeWormPlumeGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const top = new THREE.Vector3(-0.012, 1.14, 0.0);
  const fronds = 9;
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + 0.15;
    const out = 0.10 + (i % 3) * 0.035;
    const rise = 0.22 + (i % 2) * 0.10;
    const pts: THREE.Vector3[] = [];
    const widths: number[] = [];
    for (let k = 0; k <= 4; k++) {
      const t = k / 4;
      pts.push(new THREE.Vector3(
        top.x + Math.cos(a) * out * Math.pow(t, 0.75) + Math.sin(t * 3.6 + i) * 0.014,
        top.y + t * rise,
        top.z + Math.sin(a) * out * Math.pow(t, 0.75) + Math.cos(t * 3.1 + i) * 0.012,
      ));
      widths.push(0.030 * Math.sin(Math.PI * (0.12 + t * 0.78)) * (1 - t * 0.25));
    }
    parts.push({
      geo: ribbonGeometry({
        points: pts,
        widths,
        side: new THREE.Vector3(-Math.sin(a), 0.12, Math.cos(a)),
        color: (t) => new THREE.Color('#7f1d22').lerp(new THREE.Color('#d9a39a'), Math.pow(t, 0.8)),
      }),
    });
  }
  return mergeParts(parts);
}

// -----------------------------------------------------------------------------
// Vent crab
// -----------------------------------------------------------------------------

function crabGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const shell = new THREE.SphereGeometry(0.075, 7, 5);
  shell.scale(1.35, 0.58, 1.0);
  shell.translate(0, 0.028, 0);
  paintGeometry(shell, (x, y, z) => new THREE.Color('#7a2e18').lerp(new THREE.Color('#c07a4a'), THREE.MathUtils.smoothstep(y, 0.0, 0.06) * 0.6));
  parts.push({ geo: shell, part: 0 });

  for (let i = 0; i < 8; i++) {
    const side = i < 4 ? -1 : 1;
    const k = i % 4;
    const rootX = side * (0.065 + k * 0.012);
    const rootZ = 0.045 - k * 0.036;
    const pts: THREE.Vector3[] = [
      new THREE.Vector3(rootX, 0.02, rootZ),
      new THREE.Vector3(rootX + side * 0.055, 0.012, rootZ - 0.018),
      new THREE.Vector3(rootX + side * 0.095, -0.005, rootZ - 0.048),
    ];
    parts.push({
      geo: tubeGeometry({
        points: pts,
        radii: [0.009, 0.006, 0.003],
        radial: 3,
        color: (t) => new THREE.Color('#8a3a20').lerp(new THREE.Color('#d7a071'), t),
      }),
      part: 1,
    });
  }

  for (const side of [-1, 1]) {
    const root = new THREE.Vector3(side * 0.075, 0.035, 0.055);
    const armPts = [
      root,
      new THREE.Vector3(side * 0.115, 0.045, 0.10),
      new THREE.Vector3(side * 0.14, 0.05, 0.135),
    ];
    parts.push({
      geo: tubeGeometry({
        points: armPts,
        radii: [0.013, 0.010, 0.008],
        radial: 3,
        color: () => new THREE.Color('#9a4527'),
      }),
      part: 2,
    });
    const pincer = new THREE.SphereGeometry(0.020, 5, 4);
    pincer.scale(0.9, 0.7, 1.5);
    pincer.translate(side * 0.145, 0.052, 0.155);
    paintGeometry(pincer, new THREE.Color('#c27a51'));
    parts.push({ geo: pincer, part: 2 });
  }

  return mergeParts(parts);
}

// -----------------------------------------------------------------------------
// Point clouds
// -----------------------------------------------------------------------------

interface PointCluster {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
}

function makePointCloud(
  count: number,
  rng: Rng,
  clusters: PointCluster[],
  sizeRange: [number, number],
): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count * 2);
  const size = new Float32Array(count);
  const speed = new Float32Array(count);
  const phase = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const c = clusters[rng.int(0, clusters.length)];
    const theta = rng.next() * Math.PI * 2;
    const u = rng.range(-1, 1);
    const r = Math.cbrt(rng.next());
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    pos[i * 3] = c.x + Math.cos(theta) * s * r * c.rx;
    pos[i * 3 + 1] = c.y + u * r * c.ry;
    pos[i * 3 + 2] = c.z + Math.sin(theta) * s * r * c.rz;
    seed[i * 2] = rng.next();
    seed[i * 2 + 1] = rng.next();
    size[i] = rng.range(sizeRange[0], sizeRange[1]);
    speed[i] = rng.range(0.15, 1.0);
    phase[i] = rng.next();
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 2));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  return geo;
}

// -----------------------------------------------------------------------------
// Runtime
// -----------------------------------------------------------------------------

interface SquidRuntime {
  baseX: number;
  baseZ: number;
  rx: number;
  rz: number;
  speed: number;
  phase: number;
  yBase: number;
  yAmp: number;
}

export class DeepLife {
  readonly group = new THREE.Group();
  private shared: LifeShared;
  private getHeight: (x: number, z: number) => number;
  private rng: Rng;
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];

  private squid: THREE.InstancedMesh | null = null;
  private anglers: THREE.InstancedMesh | null = null;
  private dumbo: THREE.InstancedMesh | null = null;
  private lanternfish: THREE.Points | null = null;
  private krill: THREE.Points | null = null;
  private tubes: THREE.InstancedMesh | null = null;
  private plumes: THREE.InstancedMesh | null = null;
  private crabs: THREE.InstancedMesh | null = null;

  private squidRuns: SquidRuntime[] = [];
  private squidFlash: THREE.IUniform<number> = { value: 0 };
  private lanternUniforms!: Record<string, THREE.IUniform>;
  private krillUniforms!: Record<string, THREE.IUniform>;
  private lanternGeo: THREE.BufferGeometry | null = null;
  private krillGeo: THREE.BufferGeometry | null = null;
  private lanternCount = 400;
  private krillCount = 4000;
  private wormCount = 900;
  private crabCount = 20;

  private accum = 0;
  private accumAngler = 0;
  private accumDumbo = 0;
  private cullDist = 280;
  private squidCull = 220;
  private wormsCull = 170;

  private tmpPos = new THREE.Vector3();
  private tmpTangent = new THREE.Vector3();
  private tmpMat = new THREE.Matrix4();
  private tmpRoll = new THREE.Matrix4();
  private tmpNormal = new THREE.Vector3();
  private tmpQuat = new THREE.Quaternion();
  private upAxis = new THREE.Vector3(0, 1, 0);

  private static readonly V_WRECK = new THREE.Vector3(LANDMARKS.wreck.x, -LANDMARKS.wreck.depth, LANDMARKS.wreck.z);
  private static readonly V_VENTS = new THREE.Vector3(LANDMARKS.vents.x, -LANDMARKS.vents.depth, LANDMARKS.vents.z);
  private static readonly V_TRENCH = new THREE.Vector3(LANDMARKS.trench.x, -LANDMARKS.trench.depth, LANDMARKS.trench.z);
  private static readonly V_PLAIN = new THREE.Vector3(LANDMARKS.plain.x, -LANDMARKS.plain.depth, LANDMARKS.plain.z);

  constructor(shared: LifeShared, getHeight: (x: number, z: number) => number) {
    this.shared = shared;
    this.getHeight = getHeight;
    this.rng = makeRng(0xdee911fe);
    this.group.name = 'DeepLife';
    this.group.visible = false;
  }

  init(): void {
    this.buildSquid();
    this.buildAnglers();
    this.buildDumbo();
    this.buildLanternfish();
    this.buildKrill();
    this.buildTubeWorms();
    this.buildCrabs();
    this.group.visible = true;
  }

  /**
   * On the authored shelf a fish is clamped above the seabed. While the world
   * still uses the shallow placeholder heightfield, honour the authored depth
   * rather than squashing the abyssal zone onto the placeholder floor.
   */
  private deepY(x: number, z: number, authored: number): number {
    const ground = this.getHeight(x, z);
    const y = ground < authored - 2 ? Math.max(ground + 3.0, authored) : authored;
    return Math.min(-8, y);
  }

  private buildSquid(): void {
    const mat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.squidVert,
      fragmentBody: LIFE_GLSL.squidFrag,
      side: THREE.DoubleSide,
      uniforms: { uFlash: this.squidFlash },
    });
    const geo = squidGeometry();
    const count = 12;
    const phases = new Float32Array(count);
    const tints = new Float32Array(count * 3);
    const rng = this.rng;
    for (let i = 0; i < count; i++) {
      const wreck = i < 8;
      const cx = wreck ? LANDMARKS.wreck.x : LANDMARKS.trench.x - 30;
      const cz = wreck ? LANDMARKS.wreck.z : LANDMARKS.trench.z - 20;
      this.squidRuns.push({
        baseX: cx + rng.range(-40, 40),
        baseZ: cz + rng.range(-40, 40),
        rx: rng.range(10, 34),
        rz: rng.range(8, 26),
        speed: rng.range(0.035, 0.085),
        phase: rng.next() * Math.PI * 2,
        yBase: wreck ? rng.range(-250, -165) : rng.range(-470, -360),
        yAmp: rng.range(3, 11),
      });
      phases[i] = rng.next() * Math.PI * 2;
      tints[i * 3] = rng.range(0.82, 1.12);
      tints[i * 3 + 1] = rng.range(0.78, 1.0);
      tints[i * 3 + 2] = rng.range(0.7, 0.95);
    }
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 3));
    this.squid = instanced(geo, mat, count, 'HumboldtSquid');
    this.group.add(this.squid);
    this.materials.push(mat);
    this.geometries.push(geo);
    this.updateSquid(0);
  }

  private buildAnglers(): void {
    const mat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.anglerVert,
      fragmentBody: LIFE_GLSL.anglerFrag,
      side: THREE.DoubleSide,
    });
    const geo = anglerGeometry();
    const count = 2;
    const phases = new Float32Array([0.7, 3.9]);
    const tints = new Float32Array([1, 1, 1, 0.9, 0.86, 0.9]);
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 3));
    this.anglers = instanced(geo, mat, count, 'Anglerfish');
    this.group.add(this.anglers);
    this.materials.push(mat);
    this.geometries.push(geo);
    this.updateAnglers(0);
  }

  private buildDumbo(): void {
    const mat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.dumboVert,
      fragmentBody: LIFE_GLSL.dumboFrag,
      side: THREE.DoubleSide,
    });
    const geo = dumboGeometry();
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array([1.0, 0.94, 0.9]), 3));
    this.dumbo = instanced(geo, mat, 1, 'DumboOctopus');
    this.group.add(this.dumbo);
    this.materials.push(mat);
    this.geometries.push(geo);
    this.updateDumbo(0);
  }

  private buildLanternfish(): void {
    const geo = makePointCloud(
      400,
      this.rng,
      [
        { x: LANDMARKS.wreck.x + 15, y: -235, z: LANDMARKS.wreck.z + 20, rx: 55, ry: 30, rz: 45 },
        { x: LANDMARKS.plain.x - 30, y: -300, z: LANDMARKS.plain.z - 40, rx: 70, ry: 42, rz: 60 },
        { x: LANDMARKS.trench.x - 60, y: -430, z: LANDMARKS.trench.z - 40, rx: 45, ry: 38, rz: 45 },
      ],
      [1.1, 2.6],
    );
    this.lanternUniforms = {
      uSize: { value: 1.0 },
      uPixelScale: { value: 1 },
      uDrift: { value: 0.4 },
      uBlink: { value: 0.9 },
      uColor: { value: new THREE.Color('#2f8f9e') },
      uCore: { value: new THREE.Color('#aef4ef') },
      uGlow: { value: 3.2 },
    };
    const mat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.deepPointsVert,
      fragmentBody: LIFE_GLSL.deepPointsFrag,
      uniforms: this.lanternUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.lanternfish = new THREE.Points(geo, mat);
    this.lanternfish.name = 'Lanternfish';
    this.lanternfish.frustumCulled = false;
    this.lanternfish.renderOrder = 7;
    this.group.add(this.lanternfish);
    this.lanternGeo = geo;
    this.geometries.push(geo);
    this.materials.push(mat);
  }

  private buildKrill(): void {
    const geo = makePointCloud(
      4000,
      makeRng(0x4b1111),
      [
        { x: LANDMARKS.vents.x - 16, y: -404, z: LANDMARKS.vents.z + 10, rx: 22, ry: 14, rz: 20 },
        { x: LANDMARKS.vents.x + 30, y: -430, z: LANDMARKS.vents.z - 24, rx: 26, ry: 18, rz: 24 },
        { x: LANDMARKS.trench.x - 40, y: -500, z: LANDMARKS.trench.z - 60, rx: 34, ry: 40, rz: 30 },
      ],
      [0.5, 1.1],
    );
    this.krillUniforms = {
      uSize: { value: 1.0 },
      uPixelScale: { value: 1 },
      uDrift: { value: 0.85 },
      uBlink: { value: 0.25 },
      uColor: { value: new THREE.Color('#c27a54') },
      uCore: { value: new THREE.Color('#ffd9b0') },
      uGlow: { value: 1.1 },
    };
    const mat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.deepPointsVert,
      fragmentBody: LIFE_GLSL.deepPointsFrag,
      uniforms: this.krillUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.krill = new THREE.Points(geo, mat);
    this.krill.name = 'VentKrill';
    this.krill.frustumCulled = false;
    this.krill.renderOrder = 7;
    this.group.add(this.krill);
    this.krillGeo = geo;
    this.geometries.push(geo);
    this.materials.push(mat);
  }

  private buildTubeWorms(): void {
    const rng = makeRng(0x70974a11);
    const count = 900;
    const ax = LANDMARKS.vents.x;
    const az = LANDMARKS.vents.z;

    const tubeMat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.benthicVert,
      fragmentBody: LIFE_GLSL.benthicFrag,
      uniforms: {
        uSway: { value: 0 },
        uCausticStrength: { value: 0.2 },
        uTrans: { value: 0.15 },
        uRough: { value: 0.7 },
      },
    });
    const plumeMat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.plumeVert,
      fragmentBody: LIFE_GLSL.benthicFrag,
      uniforms: {
        uCausticStrength: { value: 0.12 },
        uTrans: { value: 0.55 },
        uRough: { value: 0.5 },
      },
      side: THREE.DoubleSide,
    });

    const tubeGeo = tubeWormTubeGeometry();
    const plumeGeo = tubeWormPlumeGeometry();

    const phases = new Float32Array(count);
    const tints = new Float32Array(count * 3);
    const placements: Array<{ x: number; y: number; z: number; yaw: number; s: number; tilt: THREE.Quaternion }> = [];
    const normal = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < count; i++) {
      let placed = false;
      let x = ax;
      let z = az;
      let y = this.getHeight(ax, az);
      for (let attempt = 0; attempt < 24 && !placed; attempt++) {
        const a = rng.next() * Math.PI * 2;
        const r = 1.2 + Math.sqrt(rng.next()) * 13.0;
        x = ax + Math.cos(a) * r;
        z = az + Math.sin(a) * r;
        y = this.getHeight(x, z);
        if (y < -390 && y > -470) placed = true;
      }
      if (!placed) {
        x = ax + rng.range(-14, 14);
        z = az + rng.range(-14, 14);
        y = this.getHeight(x, z);
      }
      terrainNormal(this.getHeight, x, z, normal, 0.7);
      quat.setFromUnitVectors(up, normal);
      placements.push({
        x, y: y + 0.02, z,
        yaw: rng.next() * Math.PI * 2,
        s: rng.range(0.7, 1.5),
        tilt: quat.clone(),
      });
      phases[i] = rng.next() * Math.PI * 2;
      tints[i * 3] = rng.range(0.82, 1.08);
      tints[i * 3 + 1] = rng.range(0.78, 1.0);
      tints[i * 3 + 2] = rng.range(0.76, 0.98);
    }

    for (const geo of [tubeGeo, plumeGeo]) {
      geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
      geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 3));
    }
    this.tubes = instanced(tubeGeo, tubeMat, count, 'RiftiaTubes');
    this.plumes = instanced(plumeGeo, plumeMat, count, 'RiftiaPlumes');
    placements.forEach((p, i) => {
      setInstanceTransform(this.tubes!, i, p.x, p.y, p.z, p.yaw, p.s, p.tilt);
      setInstanceTransform(this.plumes!, i, p.x, p.y, p.z, p.yaw, p.s, p.tilt);
    });
    finishInstanced(this.tubes);
    finishInstanced(this.plumes);
    this.group.add(this.tubes, this.plumes);
    this.materials.push(tubeMat, plumeMat);
    this.geometries.push(tubeGeo, plumeGeo);
  }

  private buildCrabs(): void {
    const rng = makeRng(0xc4ab5);
    const mat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.crabVert,
      fragmentBody: LIFE_GLSL.crabFrag,
      side: THREE.DoubleSide,
    });
    const geo = crabGeometry();
    const count = 20;
    const phases = new Float32Array(count);
    const tints = new Float32Array(count * 3);
    const placements: Array<{ x: number; y: number; z: number; yaw: number; s: number; tilt: THREE.Quaternion }> = [];
    const normal = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < count; i++) {
      const a = rng.next() * Math.PI * 2;
      const r = 4 + Math.sqrt(rng.next()) * 12;
      const x = LANDMARKS.vents.x + Math.cos(a) * r;
      const z = LANDMARKS.vents.z + Math.sin(a) * r;
      const y = this.getHeight(x, z);
      terrainNormal(this.getHeight, x, z, normal, 0.6);
      quat.setFromUnitVectors(up, normal);
      placements.push({
        x, y: y + 0.01, z,
        yaw: rng.next() * Math.PI * 2,
        s: rng.range(1.0, 1.8),
        tilt: quat.clone(),
      });
      phases[i] = rng.next() * Math.PI * 2;
      tints[i * 3] = rng.range(0.7, 1.0);
      tints[i * 3 + 1] = rng.range(0.8, 1.0);
      tints[i * 3 + 2] = rng.range(0.8, 1.0);
    }
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 3));
    this.crabs = instanced(geo, mat, count, 'VentCrabs');
    placements.forEach((p, i) => setInstanceTransform(this.crabs!, i, p.x, p.y, p.z, p.yaw, p.s, p.tilt));
    finishInstanced(this.crabs);
    this.group.add(this.crabs);
    this.materials.push(mat);
    this.geometries.push(geo);
  }

  // ---------------------------------------------------------------------------
  // Per-frame simulation
  // ---------------------------------------------------------------------------

  update(
    time: number,
    dt: number,
    camera: THREE.Camera,
    sub: SubmarineApi | null,
    quality: QualitySettings,
  ): void {
    const q = quality;
    const cam = camera.position;
    const dWreck = Math.hypot(cam.x - LANDMARKS.wreck.x, cam.z - LANDMARKS.wreck.z);
    const dVents = Math.hypot(cam.x - LANDMARKS.vents.x, cam.z - LANDMARKS.vents.z);
    const dTrench = Math.hypot(cam.x - LANDMARKS.trench.x, cam.z - LANDMARKS.trench.z);
    const dPlain = Math.hypot(cam.x - LANDMARKS.plain.x, cam.z - LANDMARKS.plain.z);
    this.cullDist = Math.min(340, Math.max(140, q.lifeDistance * 2.0));
    this.squidCull = Math.min(240, Math.max(90, q.lifeDistance * 1.4));
    this.wormsCull = Math.min(190, Math.max(80, q.lifeDistance * 1.2));

    const near = Math.min(dWreck, dVents, dTrench, dPlain);
    this.group.visible = near < this.cullDist;
    if (!this.group.visible) return;

    if (this.squid) this.squid.visible = dWreck < this.squidCull || dTrench < this.squidCull;
    this.accum += dt;
    if (this.accum >= 0.08) {
      this.accum = 0;
      this.updateSquid(time);
    }
    if (this.squidFlash) {
      const ref = sub ? sub.position : cam;
      const fd = Math.hypot(ref.x - LANDMARKS.wreck.x, ref.z - LANDMARKS.wreck.z);
      this.squidFlash.value = THREE.MathUtils.clamp(1.0 - fd / 45.0, 0, 1) * 0.85;
    }

    if (this.anglers) this.anglers.visible = dVents < 200 || dTrench < 200;
    this.accumAngler += dt;
    if (this.accumAngler >= 0.15) {
      this.accumAngler = 0;
      this.updateAnglers(time);
    }

    if (this.dumbo) this.dumbo.visible = dTrench < 150 || dVents < 160;
    this.accumDumbo += dt;
    if (this.accumDumbo >= 0.1) {
      this.accumDumbo = 0;
      this.updateDumbo(time);
    }

    if (this.lanternfish && this.lanternGeo) {
      this.lanternfish.visible = dWreck < 260 || dPlain < 280 || dTrench < 280;
      this.lanternUniforms.uPixelScale.value = q.pixelRatio * q.renderScale;
      this.lanternGeo.setDrawRange(0, this.lanternCount);
    }
    if (this.krill && this.krillGeo) {
      this.krill.visible = dVents < 250 || dTrench < 260;
      this.krillUniforms.uPixelScale.value = q.pixelRatio * q.renderScale;
      this.krillGeo.setDrawRange(0, this.krillCount);
    }

    const wormsVisible = dVents < this.wormsCull || dTrench < this.wormsCull;
    if (this.tubes) this.tubes.visible = wormsVisible;
    if (this.plumes) this.plumes.visible = wormsVisible;
    if (this.crabs) this.crabs.visible = dVents < 140;
  }

  private updateSquid(time: number): void {
    if (!this.squid) return;
    for (let i = 0; i < this.squidRuns.length; i++) {
      const s = this.squidRuns[i];
      const t = time * s.speed + s.phase;
      const x = s.baseX + Math.cos(t) * s.rx;
      const z = s.baseZ + Math.sin(t * 0.83 + 0.5) * s.rz;
      const authored = s.yBase + Math.sin(t * 0.57 + 1.2) * s.yAmp;
      const y = this.deepY(x, z, authored);
      this.tmpPos.set(x, y, z);
      const dx = -Math.sin(t) * s.rx * s.speed;
      const dz = Math.cos(t * 0.83 + 0.5) * s.rz * 0.83 * s.speed;
      const dy = Math.cos(t * 0.57 + 1.2) * s.yAmp * 0.57 * s.speed;
      this.tmpTangent.set(dx, dy, dz);
      orientToTangent(this.tmpPos, this.tmpTangent, this.tmpMat, 1.0);
      const roll = Math.sin(t * 0.9 + i) * 0.22;
      this.tmpRoll.makeRotationZ(roll);
      this.tmpMat.multiply(this.tmpRoll);
      this.squid.setMatrixAt(i, this.tmpMat);
    }
    this.squid.instanceMatrix.needsUpdate = true;
  }

  private updateAnglers(time: number): void {
    if (!this.anglers) return;
    for (let i = 0; i < 2; i++) {
      const cx = i === 0 ? LANDMARKS.vents.x - 24 : LANDMARKS.trench.x - 55;
      const cz = i === 0 ? LANDMARKS.vents.z + 18 : LANDMARKS.trench.z - 45;
      const speed = i === 0 ? 0.055 : 0.039;
      const t = time * speed + i * 2.2;
      const x = cx + Math.cos(t) * (i === 0 ? 7 : 11);
      const z = cz + Math.sin(t * 0.8) * (i === 0 ? 5 : 9);
      const authored = i === 0 ? -402 + Math.sin(t * 0.5) * 1.2 : -560 + Math.sin(t * 0.37) * 1.8;
      const y = this.deepY(x, z, authored);
      this.tmpPos.set(x, y, z);
      const dx = -Math.sin(t) * (i === 0 ? 7 : 11) * speed;
      const dz = Math.cos(t * 0.8) * (i === 0 ? 5 : 9) * 0.8 * speed;
      this.tmpTangent.set(dx, 0, dz);
      orientToTangent(this.tmpPos, this.tmpTangent, this.tmpMat, i === 0 ? 1.0 : 0.85);
      this.anglers.setMatrixAt(i, this.tmpMat);
    }
    this.anglers.instanceMatrix.needsUpdate = true;
  }

  private updateDumbo(time: number): void {
    if (!this.dumbo) return;
    const t = time * 0.045;
    const x = LANDMARKS.trench.x - 70 + Math.cos(t) * 9;
    const z = LANDMARKS.trench.z - 55 + Math.sin(t * 0.8) * 7;
    const y = this.deepY(x, z, -455 + Math.sin(t * 0.63) * 2.4);
    this.tmpPos.set(x, y, z);
    this.tmpTangent.set(-Math.sin(t) * 9 * 0.045, 0, Math.cos(t * 0.8) * 7 * 0.8 * 0.045);
    orientToTangent(this.tmpPos, this.tmpTangent, this.tmpMat, 2.0);
    this.dumbo.setMatrixAt(0, this.tmpMat);
    this.dumbo.instanceMatrix.needsUpdate = true;
  }

  setQuality(q: QualitySettings): void {
    const deep = q.tier === 'cinematic' ? 1 : q.tier === 'high' ? 0.95 : q.tier === 'balanced' ? 0.65 : 0.42;
    if (this.squid) this.squid.count = Math.max(4, Math.round(12 * deep));
    if (this.anglers) this.anglers.count = q.tier === 'battery' ? 1 : 2;
    if (this.tubes) this.tubes.count = Math.max(280, Math.round(900 * deep));
    if (this.plumes) this.plumes.count = Math.max(280, Math.round(900 * deep));
    this.wormCount = this.tubes ? this.tubes.count : 900;
    this.crabCount = Math.max(8, Math.round(20 * deep));
    if (this.crabs) this.crabs.count = this.crabCount;
    if (this.lanternGeo) {
      this.lanternCount = Math.min(400, Math.max(120, Math.round(q.maxParticles * 0.017)));
      this.lanternGeo.setDrawRange(0, this.lanternCount);
    }
    if (this.krillGeo) {
      this.krillCount = Math.min(4000, Math.max(800, Math.round(q.maxParticles * 0.17)));
      this.krillGeo.setDrawRange(0, this.krillCount);
    }
  }

  get counts(): { squid: number; anglers: number; dumbo: number; lanternfish: number; krill: number; worms: number; crabs: number } {
    return {
      squid: this.squid?.count ?? 0,
      anglers: this.anglers?.count ?? 0,
      dumbo: this.dumbo?.count ?? 0,
      lanternfish: this.lanternCount,
      krill: this.krillCount,
      worms: this.wormCount,
      crabs: this.crabCount,
    };
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
    this.group.clear();
  }
}
