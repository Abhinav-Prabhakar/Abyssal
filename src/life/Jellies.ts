import * as THREE from 'three';
import type { QualitySettings } from '../core/contracts';
import { LANDMARKS } from '../data/landmarks';
import {
  type LifeShared,
  type Rng,
  makeRng,
  instanced,
  finishInstanced,
  lifeMaterial,
  mergeParts,
  ribbonGeometry,
} from './common';
import { LIFE_GLSL } from './shaders';

const JELLY_COUNT = 60;

function bellGeometry(): THREE.BufferGeometry {
  const segs = 18;
  const rings = [
    { r: 0.170, y: 0.000 },
    { r: 0.162, y: 0.024 },
    { r: 0.138, y: 0.060 },
    { r: 0.098, y: 0.095 },
    { r: 0.050, y: 0.120 },
    { r: 0.000, y: 0.132 },
  ];
  const pos: number[] = [];
  const uv: number[] = [];
  const cols: number[] = [];
  const indices: number[] = [];
  const c = new THREE.Color();
  for (let i = 0; i < rings.length; i++) {
    const ring = rings[i];
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs) * Math.PI * 2;
      const scallop = 1.0 + Math.sin(a * 8.0) * 0.045;
      pos.push(Math.cos(a) * ring.r * scallop, ring.y, Math.sin(a) * ring.r * scallop);
      uv.push(j / segs, i / (rings.length - 1));
      c.set('#b9c2c1').lerp(new THREE.Color('#d7b7bd'), 0.25 + 0.3 * Math.sin(a * 3.0 + i));
      cols.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < segs; j++) {
      const a = i * (segs + 1) + j;
      const b = a + segs + 1;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  // underside: a shallow concave disk, darker
  const center = pos.length / 3;
  pos.push(0, -0.018, 0);
  uv.push(0.5, 0.5);
  cols.push(0.36, 0.38, 0.38);
  for (let j = 0; j < segs; j++) {
    const a = (j / segs) * Math.PI * 2;
    pos.push(Math.cos(a) * 0.148, -0.010, Math.sin(a) * 0.148);
    uv.push(0.5, 0.5);
    cols.push(0.44, 0.44, 0.43);
  }
  for (let j = 0; j < segs; j++) {
    const n = (j + 1) % segs;
    indices.push(center, center + 1 + j, center + 1 + n);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aCol', new THREE.Float32BufferAttribute(cols, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function tentacleGeometry(): THREE.BufferGeometry {
  const parts: Array<{ geo: THREE.BufferGeometry; color?: THREE.ColorRepresentation }> = [];
  // four long trailing tentacles
  for (let i = 0; i < 4; i++) {
    const yaw = (i / 4) * Math.PI * 2 + 0.2;
    const dx = Math.cos(yaw);
    const dz = Math.sin(yaw);
    const pts: THREE.Vector3[] = [];
    const widths: number[] = [];
    for (let k = 0; k < 9; k++) {
      const t = k / 8;
      const radial = 0.15 + t * 0.10;
      pts.push(new THREE.Vector3(
        dx * radial + Math.sin(t * 5.0 + i) * 0.035 * t,
        -0.005 - t * 0.95,
        dz * radial + Math.cos(t * 4.3 + i) * 0.035 * t,
      ));
      widths.push(0.013 * (1 - t * 0.82));
    }
    const side = new THREE.Vector3(-dz, 0, dx);
    parts.push({
      geo: ribbonGeometry({
        points: pts,
        widths,
        side,
        color: (t) => new THREE.Color('#c7bfb7').lerp(new THREE.Color('#ad8e93'), t * 0.6),
      }),
    });
  }
  // four frilly oral arms, shorter and wider
  for (let i = 0; i < 4; i++) {
    const yaw = (i / 4) * Math.PI * 2 + 0.75;
    const dx = Math.cos(yaw);
    const dz = Math.sin(yaw);
    const pts: THREE.Vector3[] = [];
    const widths: number[] = [];
    for (let k = 0; k < 7; k++) {
      const t = k / 6;
      const radial = 0.07 + t * 0.05;
      pts.push(new THREE.Vector3(
        dx * radial + Math.sin(t * 7.0 + i) * 0.03,
        -0.01 - t * 0.34,
        dz * radial + Math.cos(t * 6.1 + i) * 0.03,
      ));
      widths.push(0.027 * Math.sin(Math.PI * (0.15 + t * 0.8)) * (1 - t * 0.35));
    }
    const side = new THREE.Vector3(-dz, 0, dx);
    parts.push({
      geo: ribbonGeometry({
        points: pts,
        widths,
        side,
        color: (t) => new THREE.Color('#b99e9c').lerp(new THREE.Color('#d9b9b4'), t),
      }),
    });
  }
  return mergeParts(parts);
}

export class Jellies {
  readonly group = new THREE.Group();
  private shared: LifeShared;
  private rng: Rng;
  private getHeight: (x: number, z: number) => number;
  private bell: THREE.InstancedMesh | null = null;
  private tentacles: THREE.InstancedMesh | null = null;
  private bellMat: THREE.Material | null = null;
  private tentMat: THREE.Material | null = null;
  private bellGeo: THREE.BufferGeometry | null = null;
  private tentGeo: THREE.BufferGeometry | null = null;
  private count = JELLY_COUNT;
  private cullDist = 170;

  constructor(shared: LifeShared, getHeight: (x: number, z: number) => number) {
    this.shared = shared;
    this.getHeight = getHeight;
    this.rng = makeRng(0x1e11f15);
    this.group.name = 'MoonJellies';
    this.group.visible = false;
  }

  init(): void {
    const bases: number[] = [];
    const phases = new Float32Array(JELLY_COUNT);
    const scales = new Float32Array(JELLY_COUNT);
    const hues = new Float32Array(JELLY_COUNT);

    for (let i = 0; i < JELLY_COUNT; i++) {
      let ax: number;
      let az: number;
      let ay: number;
      if (i < 24) {
        ax = LANDMARKS.kelp.x + this.rng.range(-115, 115);
        az = LANDMARKS.kelp.z + this.rng.range(-95, 115);
        ay = this.rng.range(-6, -24);
      } else if (i < 46) {
        ax = LANDMARKS.reef.x + this.rng.range(-110, 110);
        az = LANDMARKS.reef.z + this.rng.range(-110, 110);
        ay = this.rng.range(-20, -44);
      } else {
        ax = LANDMARKS.wreck.x + this.rng.range(-80, 80);
        az = LANDMARKS.wreck.z + this.rng.range(-80, 80);
        ay = this.rng.range(-140, -285);
      }
      const ground = this.getHeight(ax, az);
      const y = Math.min(-2.2, Math.max(ground + 2.6, ay));
      bases.push(ax, y, az);
      phases[i] = this.rng.next() * Math.PI * 2;
      scales[i] = this.rng.range(0.72, 1.55);
      hues[i] = this.rng.next();
    }

    this.bellGeo = bellGeometry();
    this.tentGeo = tentacleGeometry();
    for (const geo of [this.bellGeo, this.tentGeo]) {
      geo.setAttribute('aBase', new THREE.InstancedBufferAttribute(new Float32Array(bases), 3));
      geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(new Float32Array(phases), 1));
      geo.setAttribute('aJScale', new THREE.InstancedBufferAttribute(new Float32Array(scales), 1));
      geo.setAttribute('aHue', new THREE.InstancedBufferAttribute(new Float32Array(hues), 1));
    }

    this.bellMat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.jellyBellVert,
      fragmentBody: LIFE_GLSL.jellyBellFrag,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
    });
    this.tentMat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.jellyTentacleVert,
      fragmentBody: LIFE_GLSL.jellyTentacleFrag,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
    });

    this.bell = instanced(this.bellGeo, this.bellMat, JELLY_COUNT, 'JellyBells');
    this.bell.renderOrder = 6;
    this.tentacles = instanced(this.tentGeo, this.tentMat, JELLY_COUNT, 'JellyTentacles');
    this.tentacles.renderOrder = 7;
    finishInstanced(this.bell);
    finishInstanced(this.tentacles);
    this.group.add(this.bell, this.tentacles);
    this.group.visible = true;
  }

  update(camera: THREE.Camera, quality: QualitySettings): void {
    this.cullDist = Math.min(180, Math.max(80, quality.lifeDistance * 1.3));
    const cam = camera.position;
    const dKelp = Math.hypot(cam.x - LANDMARKS.kelp.x, cam.z - LANDMARKS.kelp.z);
    const dReef = Math.hypot(cam.x - LANDMARKS.reef.x, cam.z - LANDMARKS.reef.z);
    const dWreck = Math.hypot(cam.x - LANDMARKS.wreck.x, cam.z - LANDMARKS.wreck.z);
    this.group.visible = dKelp < this.cullDist || dReef < this.cullDist || dWreck < this.cullDist;
  }

  setQuality(q: QualitySettings): void {
    this.count = q.tier === 'cinematic' || q.tier === 'high' ? 60 : q.tier === 'balanced' ? 42 : 26;
    if (this.bell) this.bell.count = this.count;
    if (this.tentacles) this.tentacles.count = this.count;
  }

  dispose(): void {
    this.bellGeo?.dispose();
    this.tentGeo?.dispose();
    this.bellMat?.dispose();
    this.tentMat?.dispose();
    this.group.clear();
  }
}
