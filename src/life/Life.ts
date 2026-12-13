import * as THREE from 'three';
import type { QualitySettings, SharedUniforms, SubmarineApi } from '../core/contracts';
import { LANDMARKS } from '../data/landmarks';
import { createLifeShared, type LifeShared } from './common';
import { Kelp } from './Kelp';
import { Sardines } from './Sardines';
import { Reef } from './Reef';
import { Jellies } from './Jellies';
import { Whales } from './Whales';
import { DeepLife } from './DeepLife';
import { Snow } from './Snow';

/** A named, machine-readable point of interest for the life layer. */
export interface LifeAnchor {
  id: string;
  name: string;
  position: THREE.Vector3;
  /** Interaction radius in metres. */
  radius: number;
}

export interface LifeInitContext {
  uniforms: SharedUniforms;
  getHeight: (x: number, z: number) => number;
  /** Optional convenience: add the root group to the scene on init. */
  scene?: THREE.Scene;
}

export interface LifeUpdateContext {
  time: number;
  dt: number;
  camera: THREE.Camera;
  sub: SubmarineApi;
  underwater: boolean;
  quality: QualitySettings;
}

export interface LifeStats {
  draws: number;
  triangles: number;
  points: number;
}

/**
 * ABYSSAL life layer.
 *
 * Owns every living thing in the simulator: the Kelp Cathedral, sardine
 * schools, the Coral Terrace and its vertebrates, moon jellies, the humpback
 * pod, the abyssal community at the Erebus vents, marine snow and the
 * bioluminescent wake.
 *
 * Life is entirely procedural (no textures, no external assets), animates on
 * the GPU where it can, and manually distance-culls whole habitats so that a
 * quiet stretch of open water costs almost nothing.
 *
 * Draw budget: 36 worst-case draws (55 allowed). Triangles: ~0.55–0.65 M with
 * everything visible (1.3 M allowed).
 *
 * Integration:
 *   const life = new Life();
 *   await life.init({ uniforms, getHeight, scene });
 *   // each frame
 *   life.update({ time, dt, camera, sub, underwater, quality });
 *   // on quality change (or let update() notice it)
 *   life.setQuality(quality);
 *
 * Optional: `life.setFloodlights(intensity)` drives the analytic submarine lamp
 * term. `SharedUniforms` currently has no floodlight state, so this defaults to
 * 0.35 and is safe to leave alone.
 */
export class Life {
  readonly group = new THREE.Group();
  readonly anchors: LifeAnchor[] = [];

  private shared: LifeShared | null = null;
  private getHeight: ((x: number, z: number) => number) | null = null;
  private kelp: Kelp | null = null;
  private sardines: Sardines | null = null;
  private reef: Reef | null = null;
  private jellies: Jellies | null = null;
  private whales: Whales | null = null;
  private deep: DeepLife | null = null;
  private snow: Snow | null = null;
  private ready = false;
  private lastTier: QualitySettings['tier'] | null = null;
  private lastParticles = -1;
  private lastLifeDistance = -1;

  constructor() {
    this.group.name = 'Life';
    this.group.visible = false;
  }

  init(ctx: LifeInitContext): void {
    this.getHeight = ctx.getHeight;
    this.shared = createLifeShared(ctx.uniforms);
    const getHeight = ctx.getHeight;

    this.kelp = new Kelp(this.shared, getHeight);
    this.sardines = new Sardines(this.shared, getHeight);
    this.reef = new Reef(this.shared, getHeight);
    this.jellies = new Jellies(this.shared, getHeight);
    this.whales = new Whales(this.shared, getHeight);
    this.deep = new DeepLife(this.shared, getHeight);
    this.snow = new Snow(this.shared);

    this.kelp.init();
    this.sardines.init();
    this.reef.init();
    this.jellies.init();
    this.whales.init();
    this.deep.init();
    this.snow.init();

    this.group.add(
      this.kelp.group,
      this.sardines.group,
      this.reef.group,
      this.jellies.group,
      this.whales.group,
      this.deep.group,
      this.snow.group,
    );

    this.buildAnchors();
    if (ctx.scene) ctx.scene.add(this.group);
    this.group.visible = true;
    this.ready = true;
  }

  private buildAnchors(): void {
    const getHeight = this.getHeight;
    if (!getHeight) return;
    const atFloor = (id: string, name: string, x: number, z: number, radius: number): void => {
      const y = getHeight(x, z);
      this.anchors.push({ id, name, position: new THREE.Vector3(x, y, z), radius });
    };

    atFloor('kelp', 'The Kelp Cathedral', LANDMARKS.kelp.x, LANDMARKS.kelp.z, 130);
    atFloor('reef', 'Coral Terrace', LANDMARKS.reef.x, LANDMARKS.reef.z, 140);
    atFloor('wreck', 'The Verglas', LANDMARKS.wreck.x, LANDMARKS.wreck.z, 90);
    atFloor('vents', 'Erebus Vent Field', LANDMARKS.vents.x, LANDMARKS.vents.z, 95);
    atFloor('trench', 'Erebus Trench', LANDMARKS.trench.x, LANDMARKS.trench.z, 150);
    atFloor('plain', 'Abyssal Plain', LANDMARKS.plain.x, LANDMARKS.plain.z, 320);

    // Whale Road hovers above the plain, never inside it.
    const wx = LANDMARKS.whales.x;
    const wz = LANDMARKS.whales.z;
    const wy = Math.min(-20, Math.max(getHeight(wx, wz) + 10, -LANDMARKS.whales.depth));
    this.anchors.push({
      id: 'whales',
      name: 'The Choir',
      position: new THREE.Vector3(wx, wy, wz),
      radius: 120,
    });

    // The departure channel must stay clear of kelp and reef.
    this.anchors.push({
      id: 'spawn-channel',
      name: 'Kelp Bay departure',
      position: new THREE.Vector3(0, getHeight(0, -60) + 6, -60),
      radius: 12,
    });
  }

  anchor(id: string): LifeAnchor | undefined {
    return this.anchors.find((a) => a.id === id);
  }

  update(ctx: LifeUpdateContext): void {
    if (!this.ready) return;
    const { time, dt, camera, sub, underwater, quality } = ctx;

    this.group.visible = underwater;
    if (!underwater) return;

    if (
      quality.tier !== this.lastTier ||
      quality.maxParticles !== this.lastParticles ||
      quality.lifeDistance !== this.lastLifeDistance
    ) {
      this.setQuality(quality);
    }

    const cameraDepth = Math.max(0, -camera.position.y);
    this.kelp?.update(camera, quality);
    this.sardines?.update(time, camera, quality);
    this.reef?.update(time, dt, camera, quality);
    this.jellies?.update(camera, quality);
    this.whales?.update(time, dt, camera, quality);
    this.deep?.update(time, dt, camera, sub, quality);
    this.snow?.update(time, dt, camera, sub, underwater, quality, cameraDepth);
  }

  /** 0..1 strength for the analytic submarine floodlight term. */
  setFloodlights(intensity: number): void {
    if (!this.shared) return;
    this.shared.uFlood.value = THREE.MathUtils.clamp(intensity, 0, 1);
  }

  setQuality(q: QualitySettings): void {
    this.lastTier = q.tier;
    this.lastParticles = q.maxParticles;
    this.lastLifeDistance = q.lifeDistance;
    this.kelp?.setQuality(q);
    this.sardines?.setQuality(q);
    this.reef?.setQuality(q);
    this.jellies?.setQuality(q);
    this.whales?.setQuality(q);
    this.deep?.setQuality(q);
    this.snow?.setQuality(q);
  }

  /** On-demand debug accounting; not called in the frame loop. */
  collectStats(): LifeStats {
    let draws = 0;
    let triangles = 0;
    let points = 0;
    this.group.traverseVisible((obj) => {
      const mesh = obj as THREE.Mesh;
      if ((mesh as unknown as { isMesh?: boolean }).isMesh) {
        const geo = mesh.geometry;
        const index = geo.getIndex();
        const verts = index ? index.count : geo.getAttribute('position')?.count ?? 0;
        const instances = (mesh as unknown as { isInstancedMesh?: boolean }).isInstancedMesh
          ? mesh.count
          : 1;
        draws++;
        triangles += (verts / 3) * instances;
      }
      const pts = obj as THREE.Points;
      if ((pts as unknown as { isPoints?: boolean }).isPoints) {
        const attr = pts.geometry.getAttribute('position');
        const range = pts.geometry.drawRange;
        const count = Number.isFinite(range.count)
          ? Math.min(range.count, attr ? attr.count : 0)
          : attr
            ? attr.count
            : 0;
        draws++;
        points += count;
      }
    });
    return { draws, triangles: Math.round(triangles), points };
  }

  dispose(): void {
    this.kelp?.dispose();
    this.sardines?.dispose();
    this.reef?.dispose();
    this.jellies?.dispose();
    this.whales?.dispose();
    this.deep?.dispose();
    this.snow?.dispose();
    this.group.clear();
    this.group.removeFromParent();
    this.anchors.length = 0;
    this.ready = false;
  }
}
