import * as THREE from 'three';
import type { QualitySettings, SharedUniforms } from '../core/contracts';
import { LANDMARKS } from '../data/landmarks';
import { buildTerrainField, sampleField, type TerrainField } from './terrain/field';
import { buildTerrainMesh } from './terrain/mesh';
import { createTerrainMaterial, type TerrainMaterialUniforms } from './terrain/material';
import { computeSplat, emptySplat, type TerrainSplat } from './terrain/surface';

export interface TerrainAnchor {
  id: string;
  name: string;
  x: number;
  z: number;
  groundY: number;
  radius: number;
}

export interface TerrainOptions {
  seed?: number;
  /** Mesh grid segments. Clamped to 320..360 by the builder. */
  segments?: number;
}

export interface TerrainUpdateContext {
  dt?: number;
  camera?: THREE.Camera;
}

/**
 * The seabed: one 2048 m bathymetry field at 513^2, one indexed mesh sampled
 * from that field, and the shared collision/normal/splat queries.
 *
 * Depths follow src/data/landmarks.ts. The heightfield is deterministic and
 * built synchronously in the constructor; init() exists to satisfy the world
 * module contract and resolves immediately.
 */
export class Terrain {
  group = new THREE.Group();
  readonly mesh: THREE.Mesh;
  readonly material: THREE.ShaderMaterial;
  readonly field: TerrainField;
  readonly anchors: TerrainAnchor[] = [];
  readonly triangles: number;
  readonly vertices: number;

  private own: TerrainMaterialUniforms;
  private floodTarget = 0;
  private floodLevel = 0;
  private qualityTier: QualitySettings['tier'] = 'high';

  constructor(uniforms: SharedUniforms, opts: TerrainOptions = {}) {
    this.field = buildTerrainField({ seed: opts.seed });
    const built = buildTerrainMesh(this.field, { segments: opts.segments });
    const { material, own } = createTerrainMaterial(uniforms);

    this.material = material;
    this.own = own;
    this.triangles = built.triangles;
    this.vertices = built.vertices;

    this.mesh = new THREE.Mesh(built.geometry, material);
    this.mesh.name = 'Seabed';
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = false;
    this.mesh.frustumCulled = true;

    this.group.name = 'Terrain';
    this.group.add(this.mesh);

    for (const l of Object.values(LANDMARKS)) {
      this.anchors.push({
        id: l.id,
        name: l.name,
        x: l.x,
        z: l.z,
        groundY: this.getHeight(l.x, l.z),
        radius: l.radius,
      });
    }
  }

  /** The field is generated in the constructor; this is a no-op hook. */
  init(_ctx?: unknown): Promise<void> {
    return Promise.resolve();
  }

  /** Only the floodlight level is animated; the seabed itself is static. */
  update(ctx?: TerrainUpdateContext): void {
    const dt = ctx && typeof ctx.dt === 'number' ? Math.min(Math.max(ctx.dt, 0), 0.1) : 0;
    if (dt <= 0) return;
    if (Math.abs(this.floodTarget - this.floodLevel) < 0.0015) {
      this.floodLevel = this.floodTarget;
      this.own.uFlood.value = this.floodLevel;
      return;
    }
    const k = 1 - Math.exp(-9 * dt);
    this.floodLevel += (this.floodTarget - this.floodLevel) * k;
    this.own.uFlood.value = this.floodLevel;
  }

  /** Bilinear seabed height in metres. Allocation-free; clamped at the edge. */
  getHeight(x: number, z: number): number {
    return sampleField(this.field.data, this.field.res, this.field.size, x, z);
  }

  /** Alias of getHeight() kept for existing call sites. */
  heightAt(x: number, z: number): number {
    return this.getHeight(x, z);
  }

  /**
   * Height plus a small sediment clearance. Use this for vehicle collision if
   * the caller does not already add its own safety margin.
   */
  getCollisionHeight(x: number, z: number, clearance = 0.35): number {
    return this.getHeight(x, z) + clearance;
  }

  /** Smooth surface normal from central differences of the heightfield. */
  getNormal(x: number, z: number, out: THREE.Vector3 = new THREE.Vector3()): THREE.Vector3 {
    const e = this.field.cell;
    const hW = this.getHeight(x - e, z);
    const hE = this.getHeight(x + e, z);
    const hN = this.getHeight(x, z - e);
    const hS = this.getHeight(x, z + e);
    out.set(hW - hE, 2 * e, hN - hS);
    return out.normalize();
  }

  /** Maximum local gradient (rise/run). 0 is flat, 1 is 45 degrees. */
  getSlope(x: number, z: number): number {
    const e = this.field.cell;
    const dx = (this.getHeight(x + e, z) - this.getHeight(x - e, z)) / (2 * e);
    const dz = (this.getHeight(x, z + e) - this.getHeight(x, z - e)) / (2 * e);
    return Math.hypot(dx, dz);
  }

  /** Material weights/depth/slope for scatter density masks. */
  getSplat(x: number, z: number, out: TerrainSplat = emptySplat()): TerrainSplat {
    const n = this.getNormal(x, z);
    const slope = 1 - n.y;
    const depth = Math.max(0, -this.getHeight(x, z));
    computeSplat(x, z, slope, depth, out);
    return out;
  }

  setQuality(q: QualitySettings | QualitySettings['tier']): void {
    const tier = typeof q === 'string' ? q : q.tier;
    this.qualityTier = tier;
    if (tier === 'cinematic' || tier === 'high') {
      this.own.uDetail.value = 1;
      this.own.uCausticScale.value = 1;
    } else if (tier === 'balanced') {
      this.own.uDetail.value = 0.65;
      this.own.uCausticScale.value = 0.65;
    } else {
      this.own.uDetail.value = 0.28;
      this.own.uCausticScale.value = 0;
    }
  }

  get tier(): QualitySettings['tier'] {
    return this.qualityTier;
  }

  /**
   * Match the submarine's floodlight state. The seabed uses a hand-written
   * shader (so it cannot receive Three's SpotLights), but it evaluates the same
   * two bow lamps analytically. Call with true/false on the L key.
   */
  setFloodlights(v: boolean | number): void {
    this.floodTarget = v === true ? 1 : v === false ? 0 : Math.max(0, Math.min(1, v));
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.group.clear();
  }
}
