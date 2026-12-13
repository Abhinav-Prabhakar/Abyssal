import * as THREE from 'three';
import type { QualitySettings } from '../core/contracts';
import { LANDMARKS, SPAWN } from '../data/landmarks';
import {
  type LifeShared,
  type Rng,
  makeRng,
  instanced,
  finishInstanced,
  lifeMaterial,
  mergeParts,
  setInstanceTransform,
  terrainNormal,
  ridgeMask,
  orientToTangent,
  slopeAt,
} from './common';
import {
  brainCoralGeometry,
  staghornGeometry,
  tableCoralGeometry,
  seaFanGeometry,
  spongeGeometry,
  anemoneGeometry,
  turtleGeometry,
  mantaGeometry,
  sharkGeometry,
} from './reefGeo';
import { makeFishGeometry, configureFishInstances } from './fishGeo';
import { LIFE_GLSL } from './shaders';

interface Placement {
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
  phase: number;
  normal: THREE.Vector3;
  tint: THREE.Color;
}

interface ReefFishSchool {
  name: string;
  count: number;
  ax: number;
  ay: number;
  az: number;
  rx: number;
  ry: number;
  rz: number;
  speed: number;
  phase: number;
  ellipsoid: { x: number; y: number; z: number };
  size: [number, number];
  tint: string;
  mesh: THREE.InstancedMesh | null;
  material: THREE.ShaderMaterial | null;
  uniforms: {
    uSchoolCenter: THREE.IUniform<THREE.Vector3>;
    uSchoolRight: THREE.IUniform<THREE.Vector3>;
    uSchoolUp: THREE.IUniform<THREE.Vector3>;
    uSchoolForward: THREE.IUniform<THREE.Vector3>;
  };
  center: THREE.Vector3;
  forward: THREE.Vector3;
  right: THREE.Vector3;
  up: THREE.Vector3;
}

export class Reef {
  readonly group = new THREE.Group();
  private shared: LifeShared;
  private getHeight: (x: number, z: number) => number;
  private rng: Rng;
  private capRng: Rng;
  private materials: THREE.Material[] = [];
  private geometries: THREE.BufferGeometry[] = [];
  private corals: Array<{ mesh: THREE.InstancedMesh; count: number }> = [];
  private turtles: THREE.InstancedMesh | null = null;
  private turtleCount = 2;
  private manta: THREE.Mesh | null = null;
  private mantaMat: THREE.ShaderMaterial | null = null;
  private sharks: THREE.InstancedMesh | null = null;
  private sharkCount = 2;
  private reefFish: ReefFishSchool[] = [];
  private occupied: Array<{ x: number; z: number }> = [];
  private clusters: Array<{ x: number; z: number; r: number }> = [];
  private cullDist = 150;
  private fishCull = 90;

  // reusable update state
  private upAxis = new THREE.Vector3(0, 1, 0);
  private tmpTangent = new THREE.Vector3();
  private tmpPos = new THREE.Vector3();
  private tmpMat = new THREE.Matrix4();
  private qTilt = new THREE.Quaternion();
  private qYaw = new THREE.Quaternion();
  private slowAccum = 0;
  private turtleAccum = 0;
  private sharkAccum = 0;
  private static readonly V_REEF = new THREE.Vector3(LANDMARKS.reef.x, -LANDMARKS.reef.depth, LANDMARKS.reef.z);
  private static readonly V_KELP = new THREE.Vector3(LANDMARKS.kelp.x, -LANDMARKS.kelp.depth, LANDMARKS.kelp.z);

  constructor(shared: LifeShared, getHeight: (x: number, z: number) => number) {
    this.shared = shared;
    this.getHeight = getHeight;
    this.rng = makeRng(0x2ee5a17);
    this.capRng = makeRng(0x7a1c0de);
    this.group.name = 'CoralTerrace';
    this.group.visible = false;
  }

  init(): void {
    this.buildClusters();
    this.buildCorals();
    this.buildTurtles();
    this.buildManta();
    this.buildSharks();
    this.buildReefFish();
    this.group.visible = true;
  }

  private benthicMaterial(sway: number, caustic: number, trans: number, doubleSide = false): THREE.ShaderMaterial {
    const mat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.benthicVert,
      fragmentBody: LIFE_GLSL.benthicFrag,
      side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      uniforms: {
        uSway: { value: sway },
        uCausticStrength: { value: caustic },
        uTrans: { value: trans },
        uRough: { value: 0.55 },
        uPigment: { value: 1 },
      },
    });
    this.materials.push(mat);
    return mat;
  }

  /**
   * A reef is a handful of dense bommies on the ridge, not 350 corals spread
   * evenly over a 130 m disc. Pre-seed deterministic cluster centres, then
   * scatter each species inside those patches.
   */
  private buildClusters(): void {
    if (this.clusters.length > 0) return;
    const cx = LANDMARKS.reef.x;
    const cz = LANDMARKS.reef.z;
    const rng = makeRng(0x51ee7);
    let tries = 0;
    while (this.clusters.length < 16 && tries++ < 1400) {
      const a = rng.next() * Math.PI * 2;
      const r = 7 + Math.sqrt(rng.next()) * 56;
      const x = cx + Math.cos(a) * r;
      const z = cz + Math.sin(a) * r;
      if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 24) continue;
      const y = this.getHeight(x, z);
      if (y > -26 || y < -70) continue;
      if (ridgeMask(x, z, cx, cz) < 0.24) continue;
      let ok = true;
      for (let i = 0; i < this.clusters.length; i++) {
        const c = this.clusters[i];
        if (Math.hypot(c.x - x, c.z - z) < c.r + 6) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      this.clusters.push({ x, z, r: 4.2 + rng.next() * 4.8 });
    }
    // A flat or placeholder terrain can reject every ridge sample; keep the
    // terrace populated regardless.
    if (this.clusters.length < 4) {
      const fallback: Array<[number, number]> = [
        [-22, 10], [18, -12], [8, 26], [-14, -22], [30, 18], [-28, -8],
      ];
      for (let i = 0; i < fallback.length; i++) {
        const x = cx + fallback[i][0];
        const z = cz + fallback[i][1];
        if (this.getHeight(x, z) > -10) continue;
        this.clusters.push({ x, z, r: 6.5 });
      }
    }
  }

  private samplePlacement(opts: {
    count: number;
    radius: number;
    depthMin: number;
    depthMax: number;
    minDistance?: number;
    preferSlope?: boolean;
    scaleMin: number;
    scaleMax: number;
    tint: () => THREE.Color;
  }): Placement[] {
    const out: Placement[] = [];
    const cx = LANDMARKS.reef.x;
    const cz = LANDMARKS.reef.z;
    const attemptLimit = opts.count * 26;
    const normal = new THREE.Vector3();
    const pick = (): [number, number] => {
      // 86% inside a bommie, 14% along the wider ridge for continuity.
      if (this.clusters.length > 0 && this.rng.next() < 0.86) {
        const c = this.clusters[this.rng.int(0, this.clusters.length)];
        const a = this.rng.next() * Math.PI * 2;
        const r = Math.sqrt(this.rng.next()) * c.r;
        return [c.x + Math.cos(a) * r, c.z + Math.sin(a) * r];
      }
      const a = this.rng.next() * Math.PI * 2;
      const r = Math.sqrt(this.rng.next()) * opts.radius;
      return [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
    };
    for (let i = 0; i < attemptLimit && out.length < opts.count; i++) {
      const [x, z] = pick();
      if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 22) continue;
      const y = this.getHeight(x, z);
      if (y > opts.depthMin || y < opts.depthMax) continue;
      const ridge = ridgeMask(x, z, cx, cz);
      // Corals colonise the current-exposed ridge lines, not the flat sand.
      if (ridge < 0.08) continue;
      if (this.rng.next() > 0.3 + ridge) continue;
      if (opts.preferSlope && slopeAt(this.getHeight, x, z) < 0.09) continue;
      const minD = opts.minDistance ?? 1.5;
      let blocked = false;
      for (let k = 0; k < this.occupied.length; k++) {
        const o = this.occupied[k];
        if (Math.abs(o.x - x) < minD && Math.abs(o.z - z) < minD) {
          if (Math.hypot(o.x - x, o.z - z) < minD) {
            blocked = true;
            break;
          }
        }
      }
      if (blocked) continue;
      this.occupied.push({ x, z });
      terrainNormal(this.getHeight, x, z, normal);
      out.push({
        x,
        y,
        z,
        yaw: this.rng.next() * Math.PI * 2,
        scale: this.rng.range(opts.scaleMin, opts.scaleMax),
        phase: this.rng.next() * Math.PI * 2,
        normal: normal.clone(),
        tint: opts.tint(),
      });
    }
    // Relaxation: fill the remainder inside the clusters, not on open sand.
    for (let i = 0; out.length < opts.count && i < opts.count * 12; i++) {
      let x: number;
      let z: number;
      if (this.clusters.length > 0) {
        const c = this.clusters[this.rng.int(0, this.clusters.length)];
        const a = this.rng.next() * Math.PI * 2;
        const r = Math.sqrt(this.rng.next()) * c.r;
        x = c.x + Math.cos(a) * r;
        z = c.z + Math.sin(a) * r;
      } else {
        const a = this.rng.next() * Math.PI * 2;
        const r = Math.sqrt(this.rng.next()) * opts.radius;
        x = cx + Math.cos(a) * r;
        z = cz + Math.sin(a) * r;
      }
      const y = this.getHeight(x, z);
      if (y > opts.depthMin || y < opts.depthMax) continue;
      if (this.rng.next() > 0.55) continue;
      terrainNormal(this.getHeight, x, z, normal);
      out.push({
        x, y, z,
        yaw: this.rng.next() * Math.PI * 2,
        scale: this.rng.range(opts.scaleMin, opts.scaleMax),
        phase: this.rng.next() * Math.PI * 2,
        normal: normal.clone(),
        tint: opts.tint(),
      });
    }
    return out;
  }

  private buildInstanced(
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    placements: Placement[],
    name: string,
  ): THREE.InstancedMesh {
    const phases = new Float32Array(placements.length);
    const tints = new Float32Array(placements.length * 3);
    const mesh = instanced(geo, mat, placements.length, name);
    placements.forEach((p, i) => {
      this.qTilt.setFromUnitVectors(this.upAxis, p.normal);
      setInstanceTransform(mesh, i, p.x, p.y, p.z, p.yaw, p.scale, this.qTilt);
      phases[i] = p.phase;
      tints[i * 3] = p.tint.r;
      tints[i * 3 + 1] = p.tint.g;
      tints[i * 3 + 2] = p.tint.b;
    });
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 3));
    finishInstanced(mesh);
    this.group.add(mesh);
    this.geometries.push(geo);
    this.corals.push({ mesh, count: placements.length });
    return mesh;
  }

  private buildCorals(): void {
    const matCoral = this.benthicMaterial(0, 1.0, 0.08);
    const matFan = this.benthicMaterial(0.13, 0.8, 0.16, true);
    const matSponge = this.benthicMaterial(0.02, 0.55, 0.1, true);
    const matAnemone = this.benthicMaterial(0.2, 0.4, 0.55, true);

    const brain = this.samplePlacement({
      count: 80, radius: 132, depthMin: -14, depthMax: -82,
      scaleMin: 0.72, scaleMax: 1.35,
      tint: () => new THREE.Color().setHSL(this.rng.range(0.09, 0.13), this.rng.range(0.18, 0.34), this.rng.range(0.30, 0.42)),
    });
    this.buildInstanced(brainCoralGeometry(3), matCoral, brain, 'BrainCoral');

    const staghorn = this.samplePlacement({
      count: 120, radius: 136, depthMin: -12, depthMax: -78,
      scaleMin: 0.65, scaleMax: 1.5,
      tint: () => new THREE.Color().setHSL(this.rng.range(0.03, 0.08), this.rng.range(0.24, 0.42), this.rng.range(0.34, 0.48)),
    });
    this.buildInstanced(staghornGeometry(), matCoral, staghorn, 'StaghornCoral');

    const table = this.samplePlacement({
      count: 50, radius: 130, depthMin: -16, depthMax: -86,
      scaleMin: 0.7, scaleMax: 1.25,
      tint: () => new THREE.Color().setHSL(this.rng.range(0.07, 0.11), this.rng.range(0.16, 0.30), this.rng.range(0.28, 0.40)),
    });
    this.buildInstanced(tableCoralGeometry(), matCoral, table, 'TableCoral');

    const fans = this.samplePlacement({
      count: 100, radius: 138, depthMin: -18, depthMax: -90, preferSlope: true,
      scaleMin: 0.6, scaleMax: 1.45,
      tint: () => new THREE.Color().setHSL(this.rng.range(0.94, 1.0), this.rng.range(0.25, 0.45), this.rng.range(0.30, 0.42)),
    });
    this.buildInstanced(seaFanGeometry(), matFan, fans, 'SeaFans');

    const sponges = this.samplePlacement({
      count: 90, radius: 132, depthMin: -14, depthMax: -88,
      scaleMin: 0.55, scaleMax: 1.28,
      tint: () => new THREE.Color().setHSL(this.rng.range(0.06, 0.1), this.rng.range(0.28, 0.52), this.rng.range(0.28, 0.42)),
    });
    this.buildInstanced(spongeGeometry(), matSponge, sponges, 'TubeSponges');

    const anemones = this.samplePlacement({
      count: 260, radius: 134, depthMin: -14, depthMax: -84, minDistance: 0.9,
      scaleMin: 0.5, scaleMax: 1.15,
      tint: () => new THREE.Color().setHSL(this.rng.range(0.95, 1.02), this.rng.range(0.30, 0.55), this.rng.range(0.34, 0.48)),
    });
    this.buildInstanced(anemoneGeometry(), matAnemone, anemones, 'Anemones');
  }

  private buildTurtles(): void {
    const mat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.turtleVert,
      fragmentBody: LIFE_GLSL.turtleFrag,
      side: THREE.DoubleSide,
    });
    const geo = turtleGeometry();
    const count = 2;
    const phases = new Float32Array([0.4, 2.7]);
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    this.turtles = instanced(geo, mat, count, 'GreenSeaTurtles');
    finishInstanced(this.turtles);
    this.group.add(this.turtles);
    this.materials.push(mat);
    this.geometries.push(geo);
    this.updateTurtles(0);
  }

  private buildManta(): void {
    const mat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.mantaVert,
      fragmentBody: LIFE_GLSL.mantaFrag,
      side: THREE.DoubleSide,
      uniforms: { uPhase: { value: 1.1 } },
    });
    const geo = mantaGeometry();
    this.manta = new THREE.Mesh(geo, mat);
    this.manta.name = 'MantaRay';
    this.manta.frustumCulled = false;
    this.manta.scale.setScalar(1.0);
    this.group.add(this.manta);
    this.mantaMat = mat;
    this.materials.push(mat);
    this.geometries.push(geo);
  }

  private buildSharks(): void {
    const mat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.sharkVert,
      fragmentBody: LIFE_GLSL.sharkFrag,
      side: THREE.DoubleSide,
    });
    const geo = sharkGeometry();
    const count = 2;
    const phases = new Float32Array([1.3, 4.1]);
    const tints = new Float32Array([1, 1, 1, 0.85, 0.9, 0.86]);
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 3));
    this.sharks = instanced(geo, mat, count, 'LeopardSharks');
    finishInstanced(this.sharks);
    this.group.add(this.sharks);
    this.materials.push(mat);
    this.geometries.push(geo);
    this.updateSharks(0);
  }

  private buildReefFish(): void {
    const defs: Array<Omit<ReefFishSchool, 'mesh' | 'material' | 'uniforms' | 'center' | 'forward' | 'right' | 'up'>> = [
      {
        name: 'Yellowtail', count: 120,
        ax: LANDMARKS.reef.x - 18, ay: -34, az: LANDMARKS.reef.z + 14,
        rx: 16, ry: 2.0, rz: 13, speed: 0.07, phase: 1.2,
        ellipsoid: { x: 4.6, y: 1.3, z: 5.2 },
        size: [0.42, 0.62], tint: '#c9b64f',
      },
      {
        name: 'Chromis', count: 80,
        ax: LANDMARKS.reef.x + 10, ay: -41, az: LANDMARKS.reef.z - 8,
        rx: 7, ry: 1.1, rz: 6, speed: 0.085, phase: 3.6,
        ellipsoid: { x: 1.9, y: 0.8, z: 2.3 },
        size: [0.12, 0.19], tint: '#5f8f95',
      },
    ];
    for (const def of defs) {
      const geo = makeFishGeometry(def.name === 'Yellowtail' ? 'yellowtail' : 'chromis');
      configureFishInstances(geo, def.count, this.capRng, def.ellipsoid, def.size, new THREE.Color(def.tint));
      const uniforms = {
        uSchoolCenter: { value: new THREE.Vector3() },
        uSchoolRight: { value: new THREE.Vector3(1, 0, 0) },
        uSchoolUp: { value: new THREE.Vector3(0, 1, 0) },
        uSchoolForward: { value: new THREE.Vector3(0, 0, 1) },
      };
      const material = lifeMaterial(this.shared, {
        vertexShader: LIFE_GLSL.fishVert,
        fragmentBody: LIFE_GLSL.fishFrag,
        uniforms,
      });
      const mesh = instanced(geo, material, def.count, `ReefFish_${def.name}`);
      finishInstanced(mesh);
      this.group.add(mesh);
      this.materials.push(material);
      this.geometries.push(geo);
      this.reefFish.push({
        ...def,
        mesh,
        material,
        uniforms,
        center: new THREE.Vector3(def.ax, def.ay, def.az),
        forward: new THREE.Vector3(0, 0, 1),
        right: new THREE.Vector3(1, 0, 0),
        up: new THREE.Vector3(0, 1, 0),
      });
    }
  }

  update(time: number, dt: number, camera: THREE.Camera, quality: QualitySettings): void {
    this.cullDist = Math.min(180, Math.max(90, quality.lifeDistance * 1.3));
    this.fishCull = Math.min(90, Math.max(40, quality.lifeDistance * 0.7));
    const cam = camera.position;
    const dReef = Math.hypot(cam.x - LANDMARKS.reef.x, cam.z - LANDMARKS.reef.z);
    const dKelp = Math.hypot(cam.x - LANDMARKS.kelp.x, cam.z - LANDMARKS.kelp.z);
    this.group.visible = dReef < this.cullDist || dKelp < this.cullDist;
    if (!this.group.visible) return;

    const reefNear = dReef < this.cullDist;
    if (this.turtles) this.turtles.visible = reefNear || dKelp < this.cullDist;
    if (this.sharks) this.sharks.visible = reefNear;

    // hero motion is updated every frame; distant turtles/sharks at 10 Hz
    this.updateManta(time);
    if (this.manta) this.manta.visible = this.manta.position.distanceTo(cam) < 120;
    this.updateReefFish(time, camera);
    this.turtleAccum += dt;
    if (this.turtleAccum >= 0.1) {
      this.turtleAccum = 0;
      this.updateTurtles(time);
    }
    this.sharkAccum += dt;
    if (this.sharkAccum >= 0.12) {
      this.sharkAccum = 0;
      this.updateSharks(time);
    }

    for (const c of this.corals) {
      c.mesh.visible = dReef < this.cullDist;
    }
  }

  private updateManta(time: number): void {
    if (!this.manta) return;
    const c = this.manta;
    const cx = LANDMARKS.kelp.x;
    const cz = LANDMARKS.kelp.z - 25;
    const t = time * 0.047 + 0.8;
    const x = cx + Math.cos(t) * 38;
    const z = cz + Math.sin(t * 0.87) * 27;
    const y = -13.5 + Math.sin(t * 0.47) * 2.2;
    this.tmpPos.set(x, y, z);
    const dx = -Math.sin(t) * 38 * 0.047;
    const dz = Math.cos(t * 0.87) * 27 * 0.87 * 0.047;
    const dy = Math.cos(t * 0.47) * 2.2 * 0.47;
    this.tmpTangent.set(dx, dy, dz);
    orientToTangent(this.tmpPos, this.tmpTangent, this.tmpMat, 1.0);
    c.position.copy(this.tmpPos);
    c.quaternion.setFromRotationMatrix(this.tmpMat);
  }

  private updateTurtles(time: number): void {
    if (!this.turtles) return;
    for (let i = 0; i < 2; i++) {
      const reef = i === 0;
      const cx = reef ? LANDMARKS.reef.x - 24 : LANDMARKS.kelp.x + 20;
      const cz = reef ? LANDMARKS.reef.z + 18 : LANDMARKS.kelp.z - 40;
      const speed = reef ? 0.036 : 0.052;
      const t = time * speed + i * 2.4;
      const x = cx + Math.cos(t) * (reef ? 12 : 22);
      const z = cz + Math.sin(t) * (reef ? 9 : 17);
      const ground = this.getHeight(x, z);
      const targetY = reef ? ground + 1.15 : -8.5 + Math.sin(t * 0.7) * 1.3;
      const y = Math.max(ground + 1.05, targetY);
      this.tmpPos.set(x, y, z);
      const dx = -Math.sin(t) * (reef ? 12 : 22) * speed;
      const dz = Math.cos(t) * (reef ? 9 : 17) * speed;
      const dy = reef ? 0 : Math.cos(t * 0.7) * 1.3 * 0.7 * speed;
      this.tmpTangent.set(dx, dy, dz);
      orientToTangent(this.tmpPos, this.tmpTangent, this.tmpMat, reef ? 0.9 : 1.0);
      this.turtles.setMatrixAt(i, this.tmpMat);
    }
    this.turtles.instanceMatrix.needsUpdate = true;
  }

  private updateSharks(time: number): void {
    if (!this.sharks) return;
    for (let i = 0; i < 2; i++) {
      const cx = LANDMARKS.reef.x - (i === 0 ? 5 : 40);
      const cz = LANDMARKS.reef.z + (i === 0 ? 30 : -25);
      const rx = i === 0 ? 22 : 32;
      const rz = i === 0 ? 16 : 24;
      const speed = i === 0 ? 0.055 : 0.041;
      const t = time * speed + i * 3.0;
      const x = cx + Math.cos(t) * rx;
      const z = cz + Math.sin(t) * rz;
      const y = this.getHeight(x, z) + 2.4;
      this.tmpPos.set(x, y, z);
      const dx = -Math.sin(t) * rx * speed;
      const dz = Math.cos(t) * rz * speed;
      this.tmpTangent.set(dx, 0, dz);
      orientToTangent(this.tmpPos, this.tmpTangent, this.tmpMat, i === 0 ? 1.0 : 0.88);
      this.sharks.setMatrixAt(i, this.tmpMat);
    }
    this.sharks.instanceMatrix.needsUpdate = true;
  }

  private updateReefFish(time: number, camera: THREE.Camera): void {
    for (const s of this.reefFish) {
      if (!s.mesh) continue;
      const t = time * s.speed + s.phase;
      const cx = s.ax + Math.sin(t) * s.rx + Math.sin(t * 0.39 + 1.1) * s.rx * 0.12;
      const cz = s.az + Math.cos(t * 0.86) * s.rz;
      let cy = s.ay + Math.sin(t * 0.63 + 0.7) * s.ry;
      const ground = this.getHeight(cx, cz) + 4.2;
      if (cy < ground) cy = ground;
      s.center.set(cx, cy, cz);
      const dx = Math.cos(t) * s.rx;
      const dz = -Math.sin(t * 0.86) * s.rz * 0.86;
      const dy = Math.cos(t * 0.63 + 0.7) * s.ry * 0.63;
      this.tmpTangent.set(dx, dy, dz);
      if (this.tmpTangent.lengthSq() < 1e-6) this.tmpTangent.set(0, 0, 1);
      s.forward.copy(this.tmpTangent).normalize();
      s.right.crossVectors(this.upAxis, s.forward).normalize();
      s.up.crossVectors(s.forward, s.right).normalize();
      s.uniforms.uSchoolCenter.value.copy(s.center);
      s.uniforms.uSchoolForward.value.copy(s.forward);
      s.uniforms.uSchoolRight.value.copy(s.right);
      s.uniforms.uSchoolUp.value.copy(s.up);
      const d = camera.position.distanceTo(s.center);
      s.mesh.visible = d < this.fishCull + 8;
    }
  }

  setQuality(q: QualitySettings): void {
    const scale = q.tier === 'cinematic' ? 1 : q.tier === 'high' ? 1 : q.tier === 'balanced' ? 0.76 : 0.5;
    const counts = [80, 120, 50, 100, 90, 260];
    this.corals.forEach((c, i) => {
      c.mesh.count = Math.max(8, Math.round((counts[i] ?? c.count) * scale));
    });
    if (this.turtles) this.turtles.count = this.turtleCount;
    if (this.sharks) this.sharks.count = this.sharkCount;
    for (const s of this.reefFish) {
      if (s.mesh) s.mesh.count = Math.max(20, Math.round(s.count * scale));
    }
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.group.clear();
  }
}
