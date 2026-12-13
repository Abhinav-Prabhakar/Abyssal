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
  paintGeometry,
  ribbonGeometry,
  tubeGeometry,
  rockGeometry,
  setInstanceTransform,
} from './common';
import { LIFE_GLSL } from './shaders';

const KELP_HEIGHT = 26;

function bladeGeometry(
  base: THREE.Vector3,
  yaw: number,
  length: number,
  width: number,
  seed: number,
): THREE.BufferGeometry {
  const rng = makeRng(seed);
  const dir = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
  // Blades are broad vertical ribbons: their width axis is roughly vertical,
  // so the flat face catches the current and reads from the side rather than
  // collapsing to a twig.
  const side = new THREE.Vector3(-dir.z * 0.32, 1, dir.x * 0.32).normalize();
  const points: THREE.Vector3[] = [];
  const widths: number[] = [];
  const steps = 15;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const radial = Math.sin(t * 1.02) * length * 0.72;
    const up = Math.sin(t * 1.35) * length * 0.33 - t * t * length * 0.42;
    const flutter = Math.sin(t * 9.5 + seed * 1.7) * width * 0.55 * t;
    const p = base.clone()
      .addScaledVector(dir, radial)
      .addScaledVector(side, flutter);
    p.y += up;
    p.x += Math.sin(t * 5.0 + seed) * 0.16 * t;
    p.z += Math.cos(t * 4.2 + seed) * 0.13 * t;
    points.push(p);
    // lanceolate: narrow at the holdfast, widest a third along, tapering to a tip
    const profile = Math.pow(Math.sin(Math.PI * THREE.MathUtils.clamp(0.14 + t * 0.80, 0, 1)), 0.45);
    widths.push(width * profile * (0.82 + rng.next() * 0.34));
  }
  return ribbonGeometry({
    points,
    widths,
    side,
    twist: seed,
    twistAngle: 0.55 + (seed % 5) * 0.11,
    color: (t) => {
      const c = new THREE.Color('#1f2810').lerp(new THREE.Color('#55481f'), Math.pow(t, 0.75));
      return c;
    },
  });
}

function giantKelpGeometry(): THREE.BufferGeometry {
  const parts: Array<{ geo: THREE.BufferGeometry; color?: THREE.ColorRepresentation }> = [];
  const stipePoints: THREE.Vector3[] = [];
  const stipeRadii: number[] = [];
  for (let i = 0; i <= 11; i++) {
    const t = i / 11;
    stipePoints.push(new THREE.Vector3(
      Math.sin(t * 2.4) * 0.32,
      t * KELP_HEIGHT,
      Math.cos(t * 1.9) * 0.26,
    ));
    stipeRadii.push(0.085 * (1 - t) + 0.016);
  }
  parts.push({
    geo: tubeGeometry({
      points: stipePoints,
      radii: stipeRadii,
      radial: 4,
      color: (t) => new THREE.Color('#35401a').lerp(new THREE.Color('#5d5a28'), t),
    }),
  });

  const bladeCount = 26;
  for (let i = 0; i < bladeCount; i++) {
    const attach = 0.20 + (i / (bladeCount - 1)) * 0.78;
    const h = attach * KELP_HEIGHT;
    const stipeX = Math.sin((h / KELP_HEIGHT) * 2.4) * 0.32;
    const stipeZ = Math.cos((h / KELP_HEIGHT) * 1.9) * 0.26;
    const base = new THREE.Vector3(stipeX, h, stipeZ);
    // Golden-angle spiral: blades attach singly all the way up the stipe
    // instead of forming a palm-like whorl.
    const yaw = (i * 2.399963) % (Math.PI * 2) + (i % 3) * 0.10;
    const length = 3.4 + (i / (bladeCount - 1)) * 4.0;
    const width = 0.22 + (i / (bladeCount - 1)) * 0.16;
    parts.push({ geo: bladeGeometry(base, yaw, length, width, i * 17 + 3) });

    // gas bladder at the blade base
    const bladder = new THREE.OctahedronGeometry(0.105, 0);
    bladder.scale(1.0, 0.82, 1.35);
    bladder.translate(
      base.x + Math.cos(yaw) * 0.10,
      base.y + 0.10,
      base.z + Math.sin(yaw) * 0.10,
    );
    paintGeometry(bladder, new THREE.Color('#7a742f'));
    parts.push({ geo: bladder });
  }

  const geo = mergeParts(parts);

  // soften the silhouette with a few side stipes: Macrocystis self-shades
  return geo;
}

/** A single stipe with a floating bulb and a crown of blades. */
function bullKelpGeometry(): THREE.BufferGeometry {
  const parts: Array<{ geo: THREE.BufferGeometry; color?: THREE.ColorRepresentation }> = [];
  const h = 12.5;
  const points: THREE.Vector3[] = [];
  const radii: number[] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    points.push(new THREE.Vector3(Math.sin(t * 2.1) * 0.24, t * h, Math.cos(t * 1.6) * 0.18));
    radii.push(0.08 * (1 - t * 0.7));
  }
  parts.push({
    geo: tubeGeometry({
      points,
      radii,
      radial: 4,
      color: () => new THREE.Color('#4c4a1f'),
    }),
  });

  const bulb = new THREE.SphereGeometry(0.24, 7, 5);
  bulb.scale(1.15, 0.9, 1.25);
  bulb.translate(points[points.length - 1].x, h + 0.10, points[points.length - 1].z);
  paintGeometry(bulb, new THREE.Color('#7d6b2d'));
  parts.push({ geo: bulb });

  const origin = new THREE.Vector3(points[points.length - 1].x, h + 0.22, points[points.length - 1].z);
  for (let i = 0; i < 20; i++) {
    const yaw = (i / 20) * Math.PI * 2 + 0.2;
    const length = 2.2 + (i % 4) * 0.32;
    const dir = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
    const side = new THREE.Vector3(-dir.z * 0.3, 1, dir.x * 0.3).normalize();
    const pts: THREE.Vector3[] = [];
    const widths: number[] = [];
    for (let k = 0; k < 7; k++) {
      const t = k / 6;
      pts.push(new THREE.Vector3(
        origin.x + dir.x * t * length * 0.9 + Math.sin(t * 4.0 + i) * 0.06,
        origin.y + t * length * 0.42 - t * t * length * 0.2,
        origin.z + dir.z * t * length * 0.9,
      ));
      widths.push(0.16 * Math.sin(Math.PI * (0.1 + t * 0.85)) * (1 - t * 0.45));
    }
    parts.push({
      geo: ribbonGeometry({
        points: pts,
        widths,
        side,
        twistAngle: 0.5 + (i % 4) * 0.12,
        color: (t) => new THREE.Color('#2c3214').lerp(new THREE.Color('#645a26'), t),
      }),
    });
  }
  return mergeParts(parts);
}

function eelgrassGeometry(): THREE.BufferGeometry {
  const parts: Array<{ geo: THREE.BufferGeometry; color?: THREE.ColorRepresentation }> = [];
  for (let i = 0; i < 4; i++) {
    const yaw = (i / 4) * Math.PI * 2 + 0.35;
    const dir = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    const pts: THREE.Vector3[] = [];
    const widths: number[] = [];
    const h = 0.72 + (i % 2) * 0.18;
    for (let k = 0; k < 4; k++) {
      const t = k / 3;
      pts.push(new THREE.Vector3(
        dir.x * t * 0.16 + Math.sin(t * 2.3 + i) * 0.035,
        t * h,
        dir.z * t * 0.16 + Math.cos(t * 2.1 + i) * 0.03,
      ));
      widths.push(0.034 * (1 - t * 0.8));
    }
    parts.push({
      geo: ribbonGeometry({
        points: pts,
        widths,
        side,
        color: (t) => new THREE.Color('#243b16').lerp(new THREE.Color('#657b34'), t),
      }),
    });
  }
  return mergeParts(parts);
}

interface KelpInstanceData {
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
  height: number;
  phase: number;
  tint: THREE.Color;
}

export class Kelp {
  readonly group = new THREE.Group();
  private shared: LifeShared;
  private getHeight: (x: number, z: number) => number;
  private rng: Rng;
  private giant: THREE.InstancedMesh | null = null;
  private bull: THREE.InstancedMesh | null = null;
  private grass: THREE.InstancedMesh | null = null;
  private rocks: THREE.InstancedMesh | null = null;
  private materials: THREE.Material[] = [];
  private geometries: THREE.BufferGeometry[] = [];
  private giantCount = 0;
  private bullCount = 0;
  private grassCount = 0;
  private cullDist = 220;
  private grassCullDist = 90;
  private readonly anchor = new THREE.Vector3(LANDMARKS.kelp.x, -LANDMARKS.kelp.depth, LANDMARKS.kelp.z);
  private readonly reefAnchor = new THREE.Vector3(LANDMARKS.reef.x, -LANDMARKS.reef.depth, LANDMARKS.reef.z);

  constructor(shared: LifeShared, getHeight: (x: number, z: number) => number) {
    this.shared = shared;
    this.getHeight = getHeight;
    this.rng = makeRng(0x5ea4c17);
    this.group.name = 'KelpCathedral';
    this.group.visible = false;
  }

  init(): void {
    const placements = this.placeGiantKelp();
    this.giantCount = placements.length;
    this.giant = this.buildGiant(placements);
    this.bull = this.buildBull();
    this.grass = this.buildGrass();
    this.rocks = this.buildRocks(placements);
    this.group.add(this.giant, this.bull, this.grass, this.rocks);
    this.group.visible = true;
    this.anchor.y = this.getHeight(this.anchor.x, this.anchor.z) + 24;
  }

  private placeGiantKelp(): KelpInstanceData[] {
    const rng = makeRng(0x11fa9ce);
    const out: KelpInstanceData[] = [];
    const ax = LANDMARKS.kelp.x;
    const az = LANDMARKS.kelp.z;
    const clusters: Array<{ x: number; z: number; r: number }> = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const rr = 34 + (i % 3) * 24;
      clusters.push({
        x: ax + Math.cos(a) * rr + rng.range(-8, 8),
        z: az + Math.sin(a) * rr + rng.range(-8, 8),
        r: 14 + (i % 2) * 7,
      });
    }

    const spawnDistance = (x: number, z: number) => Math.hypot(x - SPAWN.x, z - SPAWN.z);
    const tryPlace = (respectDepth: boolean): void => {
      for (let attempt = 0; attempt < 4000 && out.length < 220; attempt++) {
        const c = clusters[rng.int(0, clusters.length)];
        const a = rng.next() * Math.PI * 2;
        const r = Math.sqrt(rng.next()) * c.r + 1.0;
        const x = c.x + Math.cos(a) * r;
        const z = c.z + Math.sin(a) * r;
        if (Math.hypot(x - ax, z - az) > 130) continue;
        if (spawnDistance(x, z) < 13) continue;
        // keep a navigable hole at the heart of the cathedral
        if (Math.hypot(x - ax, z - az) < 11) continue;
        const y = this.getHeight(x, z);
        if (respectDepth && (y > -9 || y < -58)) continue;
        if (y > -3) continue; // never plant above the waterline
        const height = rng.range(20, 29.5);
        out.push({
          x, y, z,
          yaw: rng.next() * Math.PI * 2,
          scale: rng.range(0.82, 1.18),
          height,
          phase: rng.next() * Math.PI * 2,
          tint: new THREE.Color(
            rng.range(0.78, 1.08),
            rng.range(0.86, 1.14),
            rng.range(0.72, 1.02),
          ),
        });
      }
    };
    tryPlace(true);
    if (out.length < 220) tryPlace(false);
    return out;
  }

  private buildGiant(data: KelpInstanceData[]): THREE.InstancedMesh {
    const mat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.kelpVert,
      fragmentBody: LIFE_GLSL.kelpFrag,
      side: THREE.DoubleSide,
      depthWrite: true,
    });
    const geo = giantKelpGeometry();
    const phases = new Float32Array(data.length);
    const heights = new Float32Array(data.length);
    const tints = new Float32Array(data.length * 3);
    data.forEach((d, i) => {
      phases[i] = d.phase;
      heights[i] = KELP_HEIGHT;
      tints[i * 3] = d.tint.r;
      tints[i * 3 + 1] = d.tint.g;
      tints[i * 3 + 2] = d.tint.b;
    });
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    geo.setAttribute('aHeight', new THREE.InstancedBufferAttribute(heights, 1));
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 3));
    const mesh = instanced(geo, mat, data.length, 'GiantKelp');
    data.forEach((d, i) => {
      setInstanceTransform(mesh, i, d.x, d.y, d.z, d.yaw, d.scale);
      // non-uniform height scaling keeps the holdfast in place
      const m = new THREE.Matrix4();
      mesh.getMatrixAt(i, m);
      const sy = (d.height / KELP_HEIGHT) * d.scale;
      m.scale(new THREE.Vector3(1, sy, 1));
      mesh.setMatrixAt(i, m);
    });
    finishInstanced(mesh);
    this.materials.push(mat);
    this.geometries.push(geo);
    return mesh;
  }

  private buildBull(): THREE.InstancedMesh {
    const rng = makeRng(0xb011ca1);
    const mat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.kelpVert,
      fragmentBody: LIFE_GLSL.kelpFrag,
      side: THREE.DoubleSide,
      depthWrite: true,
    });
    const geo = bullKelpGeometry();
    const count = 140;
    const phases = new Float32Array(count);
    const heights = new Float32Array(count);
    const tints = new Float32Array(count * 3);
    const positions: Array<{ x: number; y: number; z: number; yaw: number; s: number }> = [];
    const ax = LANDMARKS.kelp.x;
    const az = LANDMARKS.kelp.z;
    for (let i = 0; i < count; i++) {
      let placed = false;
      for (let attempt = 0; attempt < 40 && !placed; attempt++) {
        const a = rng.next() * Math.PI * 2;
        const r = 45 + Math.sqrt(rng.next()) * 88;
        const x = ax + Math.cos(a) * r;
        const z = az + Math.sin(a) * r;
        if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 16) continue;
        const y = this.getHeight(x, z);
        if (y > -2) continue;
        positions.push({ x, y, z, yaw: rng.next() * Math.PI * 2, s: rng.range(0.8, 1.22) });
        placed = true;
      }
      if (!placed) {
        const x = ax + rng.range(-70, 70);
        const z = az + rng.range(-70, 70);
        positions.push({ x, y: this.getHeight(x, z), z, yaw: 0, s: 1 });
      }
      phases[i] = rng.next() * Math.PI * 2;
      heights[i] = 12.8;
      tints[i * 3] = rng.range(0.8, 1.1);
      tints[i * 3 + 1] = rng.range(0.86, 1.16);
      tints[i * 3 + 2] = rng.range(0.7, 1.04);
    }
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    geo.setAttribute('aHeight', new THREE.InstancedBufferAttribute(heights, 1));
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 3));
    const mesh = instanced(geo, mat, count, 'BullKelp');
    positions.forEach((p, i) => setInstanceTransform(mesh, i, p.x, p.y, p.z, p.yaw, p.s));
    finishInstanced(mesh);
    this.materials.push(mat);
    this.geometries.push(geo);
    this.bullCount = count;
    return mesh;
  }

  private buildGrass(): THREE.InstancedMesh {
    const rng = makeRng(0x6ea55);
    const mat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.grassVert,
      fragmentBody: LIFE_GLSL.grassFrag,
      side: THREE.DoubleSide,
      depthWrite: true,
    });
    const geo = eelgrassGeometry();
    const count = 4000;
    const phases = new Float32Array(count);
    const heights = new Float32Array(count);
    const tints = new Float32Array(count * 3);
    const mesh = instanced(geo, mat, count, 'Eelgrass');
    const anchors = [this.anchor, this.reefAnchor];
    for (let i = 0; i < count; i++) {
      const anchor = anchors[i % 3 === 0 ? 1 : 0];
      let x = 0;
      let z = 0;
      let y = 0;
      for (let attempt = 0; attempt < 30; attempt++) {
        const a = rng.next() * Math.PI * 2;
        const r = Math.sqrt(rng.next()) * 118;
        x = anchor.x + Math.cos(a) * r;
        z = anchor.z + Math.sin(a) * r;
        y = this.getHeight(x, z);
        if (Math.hypot(x - SPAWN.x, z - SPAWN.z) > 12 && y < -2) break;
      }
      phases[i] = rng.next() * Math.PI * 2;
      const h = rng.range(0.45, 1.05);
      heights[i] = h;
      tints[i * 3] = rng.range(0.75, 1.08);
      tints[i * 3 + 1] = rng.range(0.82, 1.12);
      tints[i * 3 + 2] = rng.range(0.7, 1.0);
      setInstanceTransform(mesh, i, x, y, z, rng.next() * Math.PI * 2, h / 0.8);
    }
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    geo.setAttribute('aHeight', new THREE.InstancedBufferAttribute(heights, 1));
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 3));
    finishInstanced(mesh);
    this.materials.push(mat);
    this.geometries.push(geo);
    this.grassCount = count;
    return mesh;
  }

  private buildRocks(data: KelpInstanceData[]): THREE.InstancedMesh {
    const mat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.benthicVert,
      fragmentBody: LIFE_GLSL.benthicFrag,
      side: THREE.FrontSide,
      uniforms: {
        uSway: { value: 0 },
        uCausticStrength: { value: 0.8 },
        uTrans: { value: 0 },
        uRough: { value: 0.8 },
      },
    });
    const geo = rockGeometry(0xdeadf00d, 1);
    paintGeometry(geo, (x, y, z) => {
      const n = 0.5 + 0.5 * Math.sin(x * 8.3 + y * 4.1 + z * 6.7);
      return new THREE.Color('#22251c').lerp(new THREE.Color('#4b4b39'), n * 0.7);
    });
    const merged = mergeParts([{ geo, keepSource: false }]);
    const count = Math.min(72, data.length);
    const phases = new Float32Array(count);
    const tints = new Float32Array(count * 3);
    const mesh = instanced(merged, mat, count, 'HoldfastRocks');
    const rng = makeRng(0x40c5);
    phases.forEach((_, i) => {
      const d = data[(i * 17) % data.length];
      const s = rng.range(0.55, 1.3);
      setInstanceTransform(mesh, i, d.x + rng.range(-0.8, 0.8), d.y - 0.1, d.z + rng.range(-0.8, 0.8), rng.next() * 6.28, s);
      tints[i * 3] = rng.range(0.75, 1.05);
      tints[i * 3 + 1] = rng.range(0.78, 1.08);
      tints[i * 3 + 2] = rng.range(0.7, 1.0);
    });
    merged.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    merged.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 3));
    finishInstanced(mesh);
    this.materials.push(mat);
    this.geometries.push(merged);
    return mesh;
  }

  update(camera: THREE.Camera, quality: QualitySettings): void {
    this.cullDist = Math.min(220, Math.max(110, quality.lifeDistance * 1.6));
    this.grassCullDist = Math.min(120, quality.lifeDistance * 0.8);
    const dKelp = Math.hypot(camera.position.x - LANDMARKS.kelp.x, camera.position.z - LANDMARKS.kelp.z);
    const dReef = Math.hypot(camera.position.x - LANDMARKS.reef.x, camera.position.z - LANDMARKS.reef.z);
    this.group.visible = dKelp < this.cullDist || dReef < this.grassCullDist;
    if (this.grass) this.grass.visible = dKelp < this.grassCullDist || dReef < this.grassCullDist;
    if (this.bull) this.bull.visible = dKelp < this.cullDist;
    if (this.giant) this.giant.visible = dKelp < this.cullDist;
    if (this.rocks) this.rocks.visible = dKelp < this.cullDist;
  }

  setQuality(q: QualitySettings): void {
    const giantCount = q.tier === 'battery' ? 150 : q.tier === 'balanced' ? 185 : 220;
    if (this.giant) this.giant.count = Math.min(this.giantCount, giantCount);
    if (this.bull) this.bull.count = Math.min(this.bullCount, q.tier === 'battery' ? 80 : q.tier === 'balanced' ? 110 : 140);
    if (this.grass) {
      const gc = q.tier === 'battery' ? 1400 : q.tier === 'balanced' ? 2400 : 4000;
      this.grass.count = Math.min(this.grassCount, gc);
    }
    if (this.rocks) this.rocks.count = q.tier === 'battery' ? 36 : q.tier === 'balanced' ? 54 : 72;
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
    this.group.clear();
  }
}
