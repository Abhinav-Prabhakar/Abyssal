import * as THREE from 'three';
import type { FrameContext, SharedUniforms } from '../core/contracts';
import { LANDMARKS } from '../data/landmarks';
import type { Terrain } from './Terrain';
import { buildWreck } from './landmarks/wreck';
import { buildVents } from './landmarks/vents';
import { buildWhaleFall } from './landmarks/whalefall';
import { buildBuoy, buildCoast } from './landmarks/surface';
import { buildDepthCharge } from './landmarks/depthcharge';

export interface LandmarkAnchor {
  id: string;
  name: string;
  x: number;
  z: number;
  groundY: number;
  radius: number;
}

export interface LandmarkBuild {
  name: string;
  triangles: number;
  draws: number;
}

/**
 * Authored set-pieces: the Verglas, the Erebus vent field, the whale fall,
 * the spawn buoy, the eastern coastline and the trench depth charge.
 *
 * All placement is sampled from Terrain, so the pieces agree with collision
 * and with the seabed shader. Materials are MeshStandardMaterial with baked
 * vertex colour; only the vent plumes are custom shaders.
 */
export class Landmarks {
  group = new THREE.Group();
  readonly anchors: LandmarkAnchor[] = [];
  readonly builds: LandmarkBuild[] = [];
  readonly triangles: number;
  readonly draws: number;

  private readonly materials = new Set<THREE.Material>();

  constructor(uniforms: SharedUniforms, terrain: Terrain) {
    this.group.name = 'Landmarks';

    const wreck = buildWreck(terrain);
    this.group.add(wreck.group);
    this.builds.push({ name: 'wreck', triangles: wreck.triangles, draws: wreck.group.children.length });
    this.track(wreck.materials.steel, wreck.materials.brass, wreck.materials.glass);

    const vents = buildVents(terrain, uniforms);
    this.group.add(vents.group);
    this.builds.push({ name: 'vents', triangles: vents.triangles, draws: vents.draws });

    const whale = buildWhaleFall(terrain);
    this.group.add(whale.group);
    this.builds.push({ name: 'whalefall', triangles: whale.triangles, draws: whale.draws });
    whale.group.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        const m = o.material as THREE.Material | THREE.Material[];
        if (Array.isArray(m)) m.forEach((mm) => this.materials.add(mm));
        else this.materials.add(m);
      }
    });

    const lampMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ffe2b0'),
      emissive: new THREE.Color('#ff9e45'),
      emissiveIntensity: 5.5,
      roughness: 0.24,
      metalness: 0.08,
      toneMapped: true,
    });
    this.materials.add(lampMaterial);
    const buoy = buildBuoy(terrain, wreck.materials.steel, lampMaterial);
    this.group.add(buoy.group);
    this.builds.push({ name: 'buoy', triangles: buoy.triangles, draws: buoy.draws });

    const coast = buildCoast();
    this.group.add(coast.mesh);
    this.builds.push({ name: 'coast', triangles: coast.triangles, draws: coast.draws });
    this.materials.add(coast.mesh.material as THREE.Material);

    const charge = buildDepthCharge(terrain, wreck.materials.steel);
    this.group.add(charge.mesh);
    this.builds.push({ name: 'depthcharge', triangles: charge.triangles, draws: charge.draws });

    // Vent geometries/materials are owned by the vents builder. Collect them
    // for disposal without sharing steel twice.
    vents.group.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
        const m = o.material as THREE.Material | THREE.Material[];
        if (Array.isArray(m)) m.forEach((mm) => this.materials.add(mm));
        else this.materials.add(m);
      }
    });

    for (const l of Object.values(LANDMARKS)) {
      this.anchors.push({
        id: l.id,
        name: l.name,
        x: l.x,
        z: l.z,
        groundY: terrain.getHeight(l.x, l.z),
        radius: l.radius,
      });
    }
    // The buoy is a landmark too, even though it is not in the expedition chart.
    this.anchors.push({
      id: 'buoy',
      name: 'Departure Buoy',
      x: 0,
      z: 20,
      groundY: terrain.getHeight(0, 20),
      radius: 14,
    });

    this.triangles = this.builds.reduce((sum, b) => sum + b.triangles, 0);
    this.draws = this.builds.reduce((sum, b) => sum + b.draws, 0);
  }

  private track(...mats: THREE.Material[]): void {
    for (const m of mats) this.materials.add(m);
  }

  /** Everything is authored synchronously in the constructor. */
  init(_ctx?: unknown): Promise<void> {
    return Promise.resolve();
  }

  /** Static set-pieces; plumes animate from the shared uTime uniform. */
  update(_ctx: FrameContext): void {
    // no per-frame work
  }

  setQuality(q: { tier: string }): void {
    // The distant coast is the first thing to go on the battery profile.
    const coast = this.group.getObjectByName('EastCoast');
    if (coast) coast.visible = q.tier !== 'battery';
  }

  anchor(id: string): LandmarkAnchor | undefined {
    return this.anchors.find((a) => a.id === id);
  }

  dispose(): void {
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
        o.geometry.dispose();
      }
    });
    for (const m of this.materials) m.dispose();
    this.materials.clear();
    this.group.clear();
  }
}
