import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { QualitySettings } from '../core/contracts';
import type { Input } from '../core/Input';
import { clamp } from '../core/MathUtil';

interface Vec3Json {
  0: number;
  1: number;
  2: number;
  length: number;
}

interface ColliderJson {
  comp: string;
  name: string;
  kind: string;
  walk_block: boolean;
  center_gltf: Vec3Json;
  half_extents_gltf: Vec3Json;
}

interface StationJson {
  name: string;
  comp: string;
  deck: 'upper' | 'lower';
  position_gltf: Vec3Json;
  look_gltf: Vec3Json;
  eye_height_m: number;
}

interface LadderEndJson {
  deck: 'upper' | 'lower';
  position_gltf: Vec3Json;
}

interface LadderJson {
  id: string;
  comp: string;
  top: LadderEndJson;
  bottom: LadderEndJson;
}

interface DoorJson {
  id: string;
  between?: [string, string];
  deck?: 'upper' | 'lower';
  center_gltf: Vec3Json;
  width_m?: number;
  height_m?: number;
}

interface CompartmentJson {
  id: string;
  name: string;
  file: string;
  triangles: number;
  range_gltf_z: [number, number];
  materials: string[];
}

interface ManifestJson {
  compartments: CompartmentJson[];
  ladders: LadderJson[];
  doors: DoorJson[];
  stations: StationJson[];
  colliders: ColliderJson[];
}

interface Box {
  cx: number;
  cy: number;
  cz: number;
  hx: number;
  hy: number;
  hz: number;
  kind: string;
}

interface Floor extends Box {
  top: number;
}

interface Station extends StationJson {
  pos: THREE.Vector3;
  look: THREE.Vector3;
}

interface LadderEnd {
  deck: 'upper' | 'lower';
  pos: THREE.Vector3;
}

interface Ladder {
  id: string;
  comp: string;
  top: LadderEnd;
  bottom: LadderEnd;
}

interface Climb {
  from: THREE.Vector3;
  to: THREE.Vector3;
  t: number;
  dur: number;
}

export interface InteriorHud {
  comp: string;
  prompt: string;
  station: string;
  detail: string;
  deck: string;
}

const STATION_LABELS: Record<string, [string, string]> = {  helm: ['Helm', 'W/S throttle · A/D rudder · arrows planes · C flood · Space blow'],
  dive: ['Dive station', 'Planes wheel · ballast board · guarded emergency blow'],
  periscope: ['Periscope well', 'Optics stowed and dogged for dive'],
  chart: ['Chart table', 'The Verglas bears 312°, 2.1 km · chart lamp lit'],
  captain: ["Captain's chair", 'Worn leather, repeater panel in the armrest'],
  radio: ['Radio room', 'HF tuned to the survey net · clock stopped at 04:12'],
  sonar: ['Sonar shack', 'Passive array live · waterfall crawling with biologics'],
  server: ['Server room', 'Survey racks · cold blue light behind glass'],
  battery_aisle: ['Battery aisle', '120 lead-acid cells · watering caps and hydrometer'],
  wardroom: ['Wardroom', 'Oilcloth, paperback library, porthole on the shelf'],
  galley: ['Galley', 'Percolator on the gimbal · fiddle rails full'],
  captain_cabin: ["Captain's cabin", 'Bunk, brass lamp, drawer that never quite closes'],
  officer_cabin: ['Officer cabin', 'Fold-down sink · letters under the lamp'],
  lower_mess: ['Lower mess', 'The porthole is the only light down here'],
  berths: ['Crew berths', 'Six two-tier alcoves · curtains and photographs'],
  laundry: ['Laundry', 'Two washers · uniforms drying in the warm air'],
  engine: ['Diesel generator', '12-cylinder turbo-diesel on rubber mounts'],
  switchboard: ['Switchboard', 'Dead-front panels · brass labels · amber meters'],
  workshop: ['Workshop', 'Lathe, drill press, vice with brass soft jaws'],
  machinery_escape: ['Escape trunk', 'Aft casing ladder · hand-painted MIND YOUR HEAD'],
  motor_room: ['Motor room', 'Two 1.6 MW DC motors · forced-air ducts'],
  battery_bay: ['Battery bay', 'Cells under the grating · watering manifold'],
  torpedo_control: ['Torpedo control', 'Survey drill racks · analogue repeaters'],
  sonar_blister: ['Sonar blister', 'Transducer backs · matte black window'],
  aft_tiller: ['Emergency tiller', 'Red manual tiller · depth gauge'],
  aft_escape: ['Aft escape', 'Casing hatch ladder up to the deck'],
};

/**
 * Where each console actually sits relative to its eye point. The manifest
 * gives a heading, not a target; without these offsets the helm view points
 * over the gauges at the bulkhead and the chart table is out of frame.
 */
const STATION_PITCH: Record<string, number> = {
  helm: -0.30,
  dive: -0.34,
  periscope: 0.14,
  chart: -0.52,
  captain: -0.08,
  radio: -0.10,
  sonar: -0.12,
  server: -0.10,
  wardroom: -0.20,
  galley: -0.26,
  captain_cabin: -0.18,
  officer_cabin: -0.18,
  lower_mess: -0.16,
  berths: -0.06,
  laundry: -0.10,
  engine: -0.30,
  switchboard: -0.08,
  workshop: -0.22,
  machinery_escape: 0.10,
  motor_room: -0.12,
  battery_bay: -0.14,
  torpedo_control: -0.12,
  sonar_blister: 0.02,
  aft_tiller: -0.12,
  aft_escape: 0.08,
};

const STATION_BACK: Record<string, number> = {
  helm: 1.0,
  dive: 0.68,
  chart: 0.62,
  periscope: 0.5,
  captain: 0.12,
  radio: 0.16,
  sonar: 0.2,
  server: 0.22,
  wardroom: 0.3,
  galley: 0.5,
  captain_cabin: 0.2,
  officer_cabin: 0.2,
  lower_mess: 0.24,
  berths: 0.16,
  laundry: 0.16,
  engine: 0.55,
  switchboard: 0.2,
  workshop: 0.28,
  machinery_escape: 0.24,
  motor_room: 0.24,
  battery_bay: 0.2,
  torpedo_control: 0.24,
  sonar_blister: 0.2,
  aft_tiller: 0.2,
  aft_escape: 0.2,
};
const EYE_STAND = 1.62;
const EYE_CROUCH = 0.96;
const RADIUS = 0.27;
const WALK_SPEED = 2.35;
const SPRINT_SPEED = 3.3;

/**
 * Walkable pressure-hull interior. Loads the five compartment GLBs plus the
 * manifest floorplan, owns first-person movement, collision against the
 * manifest boxes, ladder climbs and station focus.
 */
export class Interior {
  readonly group = new THREE.Group();
  private subGroup: THREE.Group;
  private loader = new GLTFLoader();
  private manifest: ManifestJson | null = null;
  private comps = new Map<string, THREE.Group>();
  private boxes: Box[] = [];
  private floors: Floor[] = [];
  private stations: Station[] = [];  private ladders: Ladder[] = [];
  private doors: DoorJson[] = [];
  private labels = new Map<string, { name: string; minZ: number; maxZ: number }>();
  private adjacent = new Map<string, Set<string>>();
  private lights: THREE.Light[] = [];
  private lightComps: Array<string | null> = [];

  private loadedFlag = false;
  private loadingPromise: Promise<void> | null = null;
  active = false;

  // first-person state, hull-local
  private feet = new THREE.Vector3(0, -0.9, 17.4);
  private yaw = 0;
  private pitch = -0.02;
  private crouch = 0;
  private eyeOffset = EYE_STAND;
  private bob = 0;
  private stepPhase = 0;
  private climb: Climb | null = null;
  private focus: Station | null = null;
  private focusYaw = 0;
  private focusPitch = 0;
  private currentComp = 'control';
  private nearLadder: { ladder: Ladder; to: LadderEnd } | null = null;
  private nearStation: Station | null = null;
  private quality: QualitySettings;
  private footstep: ((level: number) => void) | null = null;
  private interiorMats = new Set<THREE.Material>();

  hud: InteriorHud = { comp: 'Control Room', prompt: '', station: '', detail: '', deck: 'Upper deck' };
  onModeChange: ((active: boolean) => void) | null = null;

  constructor(subGroup: THREE.Group, quality: QualitySettings) {
    this.subGroup = subGroup;
    this.quality = quality;
    this.group.name = 'Interior';
    this.group.visible = false;
    subGroup.add(this.group);
  }

  get loaded() {
    return this.loadedFlag;
  }

  get atHelm() {
    return this.active && (this.focus?.name === 'helm' || this.focus?.name === 'dive');
  }

  setQuality(q: QualitySettings) {
    this.quality = q;
  }

  setFootstep(fn: (level: number) => void) {
    this.footstep = fn;
  }

  preload(): Promise<void> {
    if (this.loadedFlag) return Promise.resolve();
    if (this.loadingPromise) return this.loadingPromise;
    this.loadingPromise = this.load();
    return this.loadingPromise;
  }

  private async load() {
    const base = import.meta.env.BASE_URL;
    const res = await fetch(`${base}models/manifest_interior.json`);
    if (!res.ok) throw new Error(`interior manifest ${res.status}`);
    const m = (await res.json()) as ManifestJson;
    this.manifest = m;

    for (const c of m.compartments) {
      this.labels.set(c.id, {
        name: c.name,
        minZ: Math.min(c.range_gltf_z[0], c.range_gltf_z[1]),
        maxZ: Math.max(c.range_gltf_z[0], c.range_gltf_z[1]),
      });
    }

    for (const d of m.doors) {
      if (!d.between) continue;
      for (const [a, b] of [
        [d.between[0], d.between[1]] as const,
        [d.between[1], d.between[0]] as const,
      ]) {
        if (!this.adjacent.has(a)) this.adjacent.set(a, new Set());
        this.adjacent.get(a)!.add(b);
      }
    }

    this.boxes = m.colliders.map((c) => ({
      cx: c.center_gltf[0],
      cy: c.center_gltf[1],
      cz: c.center_gltf[2],
      hx: Math.abs(c.half_extents_gltf[0]),
      hy: Math.abs(c.half_extents_gltf[1]),
      hz: Math.abs(c.half_extents_gltf[2]),
      kind: c.kind,
    }));
    this.floors = this.boxes
      .filter((b) => b.kind === 'floor')
      .map((b) => ({ ...b, top: b.cy + b.hy }));
    this.stations = m.stations.map((s) => ({
      ...s,
      pos: new THREE.Vector3(s.position_gltf[0], s.position_gltf[1], s.position_gltf[2]),
      look: new THREE.Vector3(s.look_gltf[0], s.look_gltf[1], s.look_gltf[2]).normalize(),
    }));
    this.ladders = m.ladders.map((l) => ({
      id: l.id,
      comp: l.comp,
      top: {
        deck: 'upper',
        pos: new THREE.Vector3(l.top.position_gltf[0], l.top.position_gltf[1], l.top.position_gltf[2]),
      },
      bottom: {
        deck: 'lower',
        pos: new THREE.Vector3(l.bottom.position_gltf[0], l.bottom.position_gltf[1], l.bottom.position_gltf[2]),
      },
    }));
    this.doors = m.doors;

    // Load compartments in parallel; parse cost is one-off, at boot.
    await Promise.all(
      m.compartments.map(async (c) => {
        const version = import.meta.env.DEV ? `?v=${Date.now()}` : '';
        const gltf = await this.loader.loadAsync(`${base}models/${c.file}${version}`);
        const g = gltf.scene;
        g.name = `INT_${c.id}`;
        g.visible = false;
        this.prepareMaterials(g);
        this.comps.set(c.id, g);
        this.group.add(g);
      }),
    );

    this.buildLights();
    // The control-room glass sheet spans the forward console and reads as a
    // floating shard under the practicals. The dial faces behind it are solid,
    // so drop that one pane but keep porthole glass elsewhere.
    const controlGlass = this.group.getObjectByName('INT_control_int_glass');
    if (controlGlass) controlGlass.visible = false;
    this.loadedFlag = true;
    (window as unknown as Record<string, unknown>).__ABYSSAL_INTERIOR_READY__ = true;
    console.info(`[interior] loaded ${m.compartments.length} compartments from manifest`);
  }

  private prepareMaterials(root: THREE.Object3D) {
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const raw of mats) {
        const mat = raw as THREE.MeshStandardMaterial;
        if (!mat || !mat.isMeshStandardMaterial) continue;
        // Indoors the sky environment is wrong; practicals do the lighting.
        mat.envMapIntensity = 0.12;
        mat.roughness = clamp(mat.roughness, 0.18, 0.92);
        if (mat.name === 'int_emissive') {
          mat.emissiveIntensity = 1.15;
          mat.toneMapped = false;
        }
        if (mat.name === 'int_glass') {
          // Leave a faint front-face sheen on the portholes and gauge covers;
          // the oversized control-room pane that caught the sonar spill as a
          // bright shard is hidden by mesh name after loading.
          mat.transparent = true;
          mat.opacity = 0.14;
          mat.side = THREE.FrontSide;
          mat.depthWrite = false;
          mat.roughness = 0.08;
          mat.metalness = 0.12;
        }
        if (mat.name === 'int_paper') {
          // The chart sheets are large untextured planes; under the dome lamp
          // they clipped to pure white. Knock them back to aged manila.
          mat.color.set('#978c73');
          mat.roughness = 0.9;
        }
        if (mat.name === 'int_red') {
          mat.color.set('#5a1712');
          mat.emissive.set('#240604');
          mat.emissiveIntensity = 0.4;
        }
        if (mat.name !== 'int_emissive' && !this.interiorMats.has(mat)) {
          this.interiorMats.add(mat);
          this.addInteriorGrime(mat);
        }
        mat.needsUpdate = true;
      }
    });
  }

  /**
   * No baked AO came out of the Blender build, so fake the part that matters
   * most at eye height: darken toward the deck plates and deckhead, add broad
   * grime and a scuffed band where boots meet the bulkheads.
   */
  private addInteriorGrime(mat: THREE.MeshStandardMaterial) {
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vIntPos;',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvIntPos = position;',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vIntPos;
          float intHash(vec3 p) {
            p = fract(p * 0.3183099 + 0.1);
            p *= 17.0;
            return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
          }
          float intNoise(vec3 x) {
            vec3 i = floor(x);
            vec3 f = fract(x);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(mix(intHash(i), intHash(i + vec3(1,0,0)), f.x),
                  mix(intHash(i + vec3(0,1,0)), intHash(i + vec3(1,1,0)), f.x), f.y),
              mix(mix(intHash(i + vec3(0,0,1)), intHash(i + vec3(1,0,1)), f.x),
                  mix(intHash(i + vec3(0,1,1)), intHash(i + vec3(1,1,1)), f.x), f.y),
              f.z);
          }`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float intY = vIntPos.y;
          float low = smoothstep(-3.34, -2.15, intY);
          float high = smoothstep(1.82, 0.95, intY);
          float ao = mix(0.58, 1.0, low) * mix(0.74, 1.0, high);
          float kick = smoothstep(-3.34, -3.02, intY) * (1.0 - smoothstep(-2.5, -2.1, intY));
          float grime = 0.90 + 0.15 * intNoise(vIntPos * 2.4)
                      + 0.06 * intNoise(vIntPos * 9.0);
          diffuseColor.rgb *= ao * grime * mix(1.0, 0.86, kick * 0.55);`,
        );
    };
    mat.customProgramCacheKey = () => `interior-grime-v1-${mat.name}`;
  }

  private buildLights() {
    const warm = '#ffc98a';
    const add = (
      comp: string,
      x: number,
      y: number,
      z: number,
      color: string,
      intensity: number,
      distance: number,
    ) => {
      const light = new THREE.PointLight(color, intensity, distance, 1.7);
      light.position.set(x, y, z);
      light.castShadow = false;
      this.group.add(light);
      this.lights.push(light);
      this.lightComps.push(comp);
      return light;
    };
    // Control: dome light over the helm plus a chart lamp and a green sonar spill.
    add('control', -1.2, 1.35, 16.8, warm, 7.5, 15);
    add('control', 0.4, 1.25, 11.6, '#ffd7ac', 6, 13);
    add('control', -1.5, 0.2, 16.6, '#6b7c78', 1.2, 6);
    // Living: wardroom and galley warmth, lower mess glow.
    add('living', 0.4, 1.3, 4.2, warm, 7, 14);
    add('living', 1.8, 1.25, -0.4, '#ffc482', 6, 13);
    add('living', 0.6, -0.4, -3.4, '#ffb877', 4.5, 12);
    // Machinery: cool fluorescent with a hot work lamp.
    add('machinery', 0.6, 1.3, -13.4, '#d9f1ff', 7, 15);
    add('machinery', -1.4, -0.4, -15.2, '#b9d8e6', 5, 12);
    // Torpedo room: cold cage lamps, one warm work lamp.
    add('torpedo', -1.4, 1.3, 24.2, '#e7f5ff', 7, 16);
    add('torpedo', 1.9, 0.9, 26.4, '#ffd2a1', 3.5, 9);
    // Aft tunnel: a single red lamp.
    add('aft', 0.2, 1.15, -25.6, '#ff3b22', 2.5, 10);

    // Ambient so the dark corners retain shape without extra point lights.
    const amb = new THREE.AmbientLight('#5f6f74', 0.09);
    this.group.add(amb);
    this.lights.push(amb);
    this.lightComps.push(null);
    const hemi = new THREE.HemisphereLight('#cdd6d2', '#221c15', 0.34);
    hemi.position.set(0, 0.8, 0);
    this.group.add(hemi);
    this.lights.push(hemi);
    this.lightComps.push(null);
  }

  async enter(): Promise<boolean> {
    if (!this.loadedFlag) {
      try {
        await this.preload();
      } catch (err) {
        console.error('[interior] failed to load', err);
        return false;
      }
    }
    this.active = true;
    this.group.visible = true;
    this.climb = null;
    this.focus = null;
    // Just inside the control room, facing forward down the spine: the
    // periscope stand and helm read immediately, with the chart table left.
    this.feet.set(-0.6, -0.9, 8.55);
    this.yaw = 0.06;
    this.pitch = -0.02;
    this.eyeOffset = EYE_STAND;
    this.crouch = 0;
    this.updateCompartment();
    this.applyVisibility();
    this.onModeChange?.(true);
    return true;
  }

  exit() {
    if (!this.active) return;
    this.active = false;
    this.group.visible = false;
    this.focus = null;
    this.climb = null;
    this.hud.prompt = '';
    this.hud.station = '';
    this.hud.detail = '';
    this.onModeChange?.(false);
  }

  /** Feed one frame of first-person input and write the camera. */
  update(dt: number, camera: THREE.PerspectiveCamera, input: Input) {
    if (!this.active) return;
    dt = Math.min(dt, 0.05);

    if (this.focus) {
      this.updateFocus(dt, input);
    } else if (this.climb) {
      this.updateClimb(dt);
    } else {
      this.updateWalk(dt, input);
    }

    this.updateHud();
    this.applyVisibility();

    const eye = this.eyeLocal(this.feet);
    const localQuat = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(this.pitch, this.yaw + Math.PI, 0, 'YXZ'),
    );
    const worldPos = eye.clone().applyQuaternion(this.subGroup.quaternion).add(this.subGroup.position);
    const worldQuat = this.subGroup.quaternion.clone().multiply(localQuat);
    camera.position.copy(worldPos);
    camera.quaternion.copy(worldQuat);
  }

  private eyeLocal(feet: THREE.Vector3) {
    const out = feet.clone();
    out.y += this.eyeOffset + this.bob;
    return out;
  }

  private updateWalk(dt: number, input: Input) {
    // look
    this.yaw -= input.mouseDX;
    this.pitch = clamp(this.pitch - input.mouseDY, -1.15, 1.15);

    const doorCrouch = this.nearDoor();
    const crouchTarget = doorCrouch ? 1 : 0;
    this.crouch += (crouchTarget - this.crouch) * (1 - Math.exp(-9 * dt));
    const standingEye = THREE.MathUtils.lerp(EYE_STAND, EYE_CROUCH, this.crouch);
    this.eyeOffset += (standingEye - this.eyeOffset) * (1 - Math.exp(-12 * dt));

    const forward = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const right = new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
    const wish = new THREE.Vector3();
    if (input.down('KeyW')) wish.add(forward);
    if (input.down('KeyS')) wish.sub(forward);
    if (input.down('KeyD')) wish.add(right);
    if (input.down('KeyA')) wish.sub(right);
    const moving = wish.lengthSq() > 0;
    if (moving) {
      wish.normalize();
      const sprint = input.down('ShiftLeft') || input.down('ShiftRight');
      const speed = (this.crouch > 0.4 ? WALK_SPEED * 0.62 : sprint ? SPRINT_SPEED : WALK_SPEED);
      const step = speed * dt;
      // Axis-separated movement: slide along bulkheads and furniture instead of
      // being shoved sideways by the minimum-penetration solution.
      this.feet.x += wish.x * step;
      this.resolveAxis('x');
      this.feet.z += wish.z * step;
      this.resolveAxis('z');
      this.stepPhase += step * 2.6;
      this.bob = Math.sin(this.stepPhase) * 0.022 * (this.crouch > 0.4 ? 0.5 : 1);
      if (this.footstep && Math.sin(this.stepPhase) > 0.96) this.footstep(0.35);
    } else {
      this.bob *= Math.exp(-8 * dt);
    }

    // ground snap to the highest walkable floor under the player. Only floors
    // within a step of the current deck count, so ladder openings do not drop
    // the walker through the deck; ladders are explicit climbs.
    let ground = -Infinity;
    for (const f of this.floors) {
      if (Math.abs(this.feet.x - f.cx) > f.hx + 0.12) continue;
      if (Math.abs(this.feet.z - f.cz) > f.hz + 0.12) continue;
      if (f.top > this.feet.y + 0.35) continue;
      if (f.top < this.feet.y - 0.5) continue;
      if (f.top > ground) ground = f.top;
    }
    if (ground > -Infinity) this.feet.y = ground;

    // Find ladder and station affordances.
    this.nearLadder = null;
    let best = 0.95;
    for (const l of this.ladders) {
      for (const end of [l.top, l.bottom] as LadderEnd[]) {
        const d = Math.hypot(this.feet.x - end.pos.x, this.feet.z - end.pos.z) + Math.abs(this.feet.y - end.pos.y) * 0.4;
        if (d < best) {
          best = d;
          const to = end === l.top ? l.bottom : l.top;
          this.nearLadder = { ladder: l, to };
        }
      }
    }
    this.nearStation = null;
    let bestS = 1.65;
    const eyeY = this.feet.y + this.eyeOffset;
    for (const s of this.stations) {
      const d = Math.hypot(this.feet.x - s.pos.x, this.feet.z - s.pos.z);
      if (d < bestS && Math.abs(eyeY - s.pos.y) < 1.25) {
        bestS = d;
        this.nearStation = s;
      }
    }

    if (input.consumePressed('KeyE')) {
      // Stations win over ladders when both are in reach: the chart table
      // sits beside the aft ladder, and climbing was swallowing its prompt.
      if (this.nearStation) {
        this.beginFocus(this.nearStation);
      } else if (this.nearLadder) {
        this.beginClimb(this.nearLadder.to);
      }
    }

    this.updateCompartment();
  }

  private nearDoor() {
    if (this.climb) return false;
    const upper = this.feet.y > -1.6;
    for (const d of this.doors) {
      if (!d.deck) continue;
      if ((d.deck === 'upper') !== upper) continue;
      if (Math.abs(this.feet.z - d.center_gltf[2]) < 0.85) return true;
    }
    return false;
  }

  private resolveAxis(axis: 'x' | 'z') {
    const feetY = this.feet.y;
    const topY = feetY + this.eyeOffset - 0.03;
    for (const b of this.boxes) {
      if (!this.canBlock(b)) continue;
      const bottom = b.cy - b.hy;
      const top = b.cy + b.hy;
      if (top < feetY + 0.14) continue;
      if (bottom > topY) continue;
      const minX = b.cx - b.hx - RADIUS;
      const maxX = b.cx + b.hx + RADIUS;
      const minZ = b.cz - b.hz - RADIUS;
      const maxZ = b.cz + b.hz + RADIUS;
      if (this.feet.x <= minX || this.feet.x >= maxX) continue;
      if (this.feet.z <= minZ || this.feet.z >= maxZ) continue;
      if (axis === 'x') {
        // Push to whichever x face is nearer; the call site moves only x this
        // step, so this becomes a clean stop against a bulkhead.
        this.feet.x = this.feet.x - minX < maxX - this.feet.x ? minX : maxX;
      } else {
        this.feet.z = this.feet.z - minZ < maxZ - this.feet.z ? minZ : maxZ;
      }
    }
  }

  private canBlock(b: Box) {
    if (b.kind === 'floor' || b.kind === 'ladder') return false;
    // The generated bulkhead boxes overlap at the two offset door apertures.
    // While crouched in a doorway, let the player pass through the thin
    // bulkhead slice that otherwise clips the opening.
    if (this.doorPassage(b)) return false;
    return true;
  }

  private doorPassage(b: Box): boolean {
    if (this.crouch < 0.55) return false;
    if (Math.abs(b.hz) > 0.45) return false;
    for (const d of this.doors) {
      if (!d.deck) continue;
      const upper = this.feet.y > -1.6;
      if ((d.deck === 'upper') !== upper) continue;
      if (Math.abs(this.feet.z - d.center_gltf[2]) > 0.9) continue;
      if (Math.abs(b.cz - d.center_gltf[2]) > 0.35) continue;
      const halfWidth = (d.width_m ?? 1.55) * 0.5 - RADIUS * 0.4;
      if (Math.abs(this.feet.x - d.center_gltf[0]) > halfWidth) continue;
      return true;
    }
    return false;
  }

  private beginClimb(to: LadderEnd) {
    const from = this.feet.clone();
    this.climb = {
      from,
      to: to.pos.clone(),
      t: 0,
      dur: 1.25,
    };
    this.eyeOffset = 1.35;
    this.yaw = Math.atan2(to.pos.x - from.x, to.pos.z - from.z);
  }

  private updateClimb(dt: number) {
    if (!this.climb) return;
    this.climb.t += dt;
    const k = clamp(this.climb.t / this.climb.dur, 0, 1);
    const e = k * k * (3 - 2 * k);
    this.feet.x = THREE.MathUtils.lerp(this.climb.from.x, this.climb.to.x, e);
    this.feet.y = THREE.MathUtils.lerp(this.climb.from.y, this.climb.to.y, e);
    this.feet.z = THREE.MathUtils.lerp(this.climb.from.z, this.climb.to.z, e);
    this.eyeOffset = THREE.MathUtils.lerp(1.35, EYE_STAND, e);
    this.bob = Math.sin(this.climb.t * 9.0) * 0.012;
    if (k >= 1) {
      this.feet.copy(this.climb.to);
      this.feet.y = this.climb.to.y;
      this.eyeOffset = EYE_STAND;
      this.bob = 0;
      this.climb = null;
      this.updateCompartment();
    }
  }

  private beginFocus(s: Station) {
    this.focus = s;
    this.focusYaw = 0;
    this.focusPitch = 0;
    const baseYaw = Math.atan2(s.look.x, s.look.z);
    this.yaw = baseYaw;
    this.pitch = Math.asin(clamp(s.look.y, -1, 1)) + (STATION_PITCH[s.name] ?? 0);
    // Stand at the station point (or a pace back, where the console is too
    // close to frame); the camera is the eye.
    const back = STATION_BACK[s.name] ?? 0;
    this.feet.set(s.pos.x - s.look.x * back, s.pos.y - s.eye_height_m, s.pos.z - s.look.z * back);
    this.eyeOffset = s.eye_height_m;
    this.bob = 0;
    this.hud.station = STATION_LABELS[s.name]?.[0] ?? s.name;
    this.hud.detail = STATION_LABELS[s.name]?.[1] ?? '';
  }

  private updateFocus(dt: number, input: Input) {
    const s = this.focus!;
    this.focusYaw = clamp(this.focusYaw - input.mouseDX, -1.05, 1.05);
    this.focusPitch = clamp(this.focusPitch - input.mouseDY, -0.55, 0.55);
    this.yaw = Math.atan2(s.look.x, s.look.z) + this.focusYaw;
    this.pitch = Math.asin(clamp(s.look.y, -1, 1)) + (STATION_PITCH[s.name] ?? 0) + this.focusPitch;
    const back = STATION_BACK[s.name] ?? 0;
    this.feet.set(s.pos.x - s.look.x * back, s.pos.y - s.eye_height_m, s.pos.z - s.look.z * back);
    this.eyeOffset = s.eye_height_m;
    this.bob = 0;
    if (input.consumePressed('KeyE')) {
      this.focus = null;
      this.hud.station = '';
      this.hud.detail = '';
      this.yaw = Math.atan2(s.look.x, s.look.z);
      this.pitch = 0;
      this.feet.set(s.pos.x, s.pos.y - EYE_STAND, s.pos.z);
      this.feet.x -= s.look.x * 0.8;
      this.feet.z -= s.look.z * 0.8;
      this.eyeOffset = EYE_STAND;
    }
    this.updateCompartment();
  }

  private updateCompartment() {
    for (const [id, l] of this.labels) {
      if (this.feet.z >= l.minZ - 0.4 && this.feet.z <= l.maxZ + 0.4) {
        this.currentComp = id;
        this.hud.comp = l.name;
        this.hud.deck = this.feet.y < -1.6 ? 'Lower deck' : 'Upper deck';
        break;
      }
    }
  }

  private applyVisibility() {
    if (!this.active) return;
    const visible = new Set<string>([this.currentComp]);
    const adj = this.adjacent.get(this.currentComp);
    if (adj) for (const a of adj) visible.add(a);
    for (const [id, g] of this.comps) g.visible = visible.has(id);
    // Only the current compartment's practicals are in the light list. Every
    // extra point light is a full PBR evaluation on every lit fragment, so
    // keeping all eleven alive made the interior fragment-bound at 2560×1600.
    for (let i = 0; i < this.lights.length; i++) {
      const comp = this.lightComps[i];
      this.lights[i].visible = comp ? comp === this.currentComp : true;
    }
  }

  private updateHud() {
    if (this.focus) {
      this.hud.prompt = 'E — step back';
      return;
    }
    if (this.climb) {
      this.hud.prompt = 'Climbing…';
      return;
    }
    if (this.nearStation) {
      this.hud.prompt = `E — ${STATION_LABELS[this.nearStation.name]?.[0] ?? this.nearStation.name}`;
      return;
    }
    if (this.nearLadder) {
      this.hud.prompt = `E — climb ${this.nearLadder.to.deck === 'upper' ? 'up' : 'down'}`;
      return;
    }
    this.hud.prompt = '';
  }

  get currentCompartment() {
    return this.currentComp;
  }

  dispose() {
    this.group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) m?.dispose?.();
    });
    this.group.removeFromParent();
  }
}
