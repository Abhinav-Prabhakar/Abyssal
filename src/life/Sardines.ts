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
} from './common';
import { configureFishInstances, makeFishGeometry } from './fishGeo';
import { LIFE_GLSL } from './shaders';

interface SchoolDef {
  name: string;
  ax: number;
  ay: number;
  az: number;
  rx: number;
  ry: number;
  rz: number;
  speed: number;
  phase: number;
  count: number;
  size: [number, number];
  ellipsoid: { x: number; y: number; z: number };
  tint: string;
}

interface School {
  def: SchoolDef;
  mesh: THREE.InstancedMesh;
  material: THREE.ShaderMaterial;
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

const SCHOOL_DEFS: SchoolDef[] = [
  {
    name: 'CathedralColumn',
    ax: LANDMARKS.kelp.x - 6,
    ay: -13,
    az: LANDMARKS.kelp.z + 2,
    rx: 13,
    ry: 2.4,
    rz: 10,
    speed: 0.062,
    phase: 0.4,
    count: 420,
    size: [0.15, 0.20],
    ellipsoid: { x: 4.6, y: 1.55, z: 6.8 },
    tint: '#9fb6b0',
  },
  {
    name: 'CathedralOuter',
    ax: LANDMARKS.kelp.x + 26,
    ay: -19,
    az: LANDMARKS.kelp.z - 30,
    rx: 20,
    ry: 3.2,
    rz: 15,
    speed: 0.047,
    phase: 2.1,
    count: 320,
    size: [0.16, 0.21],
    ellipsoid: { x: 4.2, y: 1.7, z: 6.0 },
    tint: '#91aca8',
  },
  {
    name: 'ReefSweep',
    ax: LANDMARKS.reef.x - 24,
    ay: -33,
    az: LANDMARKS.reef.z + 18,
    rx: 26,
    ry: 3.0,
    rz: 18,
    speed: 0.055,
    phase: 4.0,
    count: 380,
    size: [0.16, 0.22],
    ellipsoid: { x: 5.2, y: 1.8, z: 7.4 },
    tint: '#a6b8b2',
  },
  {
    name: 'ShelfEdge',
    ax: -70,
    ay: -92,
    az: 250,
    rx: 30,
    ry: 4.5,
    rz: 25,
    speed: 0.039,
    phase: 1.2,
    count: 360,
    size: [0.17, 0.23],
    ellipsoid: { x: 5.6, y: 1.9, z: 7.8 },
    tint: '#8fa7a6',
  },
  {
    name: 'WestBank',
    ax: LANDMARKS.kelp.x - 80,
    ay: -41,
    az: LANDMARKS.kelp.z - 55,
    rx: 22,
    ry: 3.6,
    rz: 18,
    speed: 0.051,
    phase: 5.1,
    count: 320,
    size: [0.15, 0.20],
    ellipsoid: { x: 4.8, y: 1.6, z: 6.4 },
    tint: '#a3b5b0',
  },
];

export class Sardines {
  readonly group = new THREE.Group();
  private shared: LifeShared;
  private getHeight: (x: number, z: number) => number;
  private rng: Rng;
  private schools: School[] = [];
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.ShaderMaterial[] = [];
  private cullDist = 90;
  private readonly upAxis = new THREE.Vector3(0, 1, 0);
  private tmpTangent = new THREE.Vector3();

  constructor(shared: LifeShared, getHeight: (x: number, z: number) => number) {
    this.shared = shared;
    this.getHeight = getHeight;
    this.rng = makeRng(0x5a2d1ae);
    this.group.name = 'SardineSchools';
    this.group.visible = false;
  }

  init(): void {
    const geoBase = makeFishGeometry('sardine');
    for (let i = 0; i < SCHOOL_DEFS.length; i++) {
      const def = SCHOOL_DEFS[i];
      const geo = geoBase.clone();
      configureFishInstances(geo, def.count, this.rng, def.ellipsoid, def.size, new THREE.Color(def.tint));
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
        side: THREE.FrontSide,
      });
      const mesh = instanced(geo, material, def.count, `Sardines_${def.name}`);
      finishInstanced(mesh);
      // the shader places every fish from school uniforms + aOffset
      this.group.add(mesh);
      this.schools.push({
        def,
        mesh,
        material,
        uniforms,
        center: new THREE.Vector3(def.ax, def.ay, def.az),
        forward: new THREE.Vector3(0, 0, 1),
        right: new THREE.Vector3(1, 0, 0),
        up: new THREE.Vector3(0, 1, 0),
      });
      this.geometries.push(geo);
      this.materials.push(material);
    }
    geoBase.dispose();
    this.group.visible = true;
  }

  update(time: number, camera: THREE.Camera, quality: QualitySettings): void {
    this.cullDist = Math.min(90, Math.max(40, quality.lifeDistance * 0.7));
    for (const s of this.schools) {
      const d = s.def;
      const t = time * d.speed + d.phase;
      const cx = d.ax + Math.sin(t) * d.rx + Math.sin(t * 0.41 + 1.7) * d.rx * 0.16;
      const cz = d.az + Math.cos(t * 0.83) * d.rz + Math.cos(t * 0.29 + 0.4) * d.rz * 0.14;
      let cy = d.ay + Math.sin(t * 0.61 + 0.8) * d.ry;
      const ground = this.getHeight(cx, cz) + 6.5;
      if (cy < ground) cy = ground;
      if (cy > -5) cy = -5;
      s.center.set(cx, cy, cz);

      const dx = Math.cos(t) * d.rx + Math.cos(t * 0.41 + 1.7) * d.rx * 0.16 * 0.41;
      const dz = -Math.sin(t * 0.83) * d.rz * 0.83 - Math.sin(t * 0.29 + 0.4) * d.rz * 0.14 * 0.29;
      const dy = Math.cos(t * 0.61 + 0.8) * d.ry * 0.61;
      this.tmpTangent.set(dx, dy, dz);
      if (this.tmpTangent.lengthSq() < 1e-6) this.tmpTangent.set(0, 0, 1);
      s.forward.copy(this.tmpTangent).normalize();
      s.right.crossVectors(this.upAxis, s.forward).normalize();
      s.up.crossVectors(s.forward, s.right).normalize();
      s.uniforms.uSchoolCenter.value.copy(s.center);
      s.uniforms.uSchoolForward.value.copy(s.forward);
      s.uniforms.uSchoolRight.value.copy(s.right);
      s.uniforms.uSchoolUp.value.copy(s.up);

      const camDist = camera.position.distanceTo(s.center);
      s.mesh.visible = camDist < this.cullDist + 9;
    }
    let any = false;
    for (const s of this.schools) {
      if (s.mesh.visible) {
        any = true;
        break;
      }
    }
    this.group.visible = any;
  }

  setQuality(q: QualitySettings): void {
    const factor = q.tier === 'cinematic' ? 1 : q.tier === 'high' ? 1 : q.tier === 'balanced' ? 0.75 : 0.52;
    for (const s of this.schools) {
      s.mesh.count = Math.max(40, Math.round(s.def.count * factor));
    }
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.group.clear();
  }
}
