import * as THREE from 'three';

export type QualityTierName = 'cinematic' | 'high' | 'balanced' | 'battery';

export interface QualitySettings {
  tier: QualityTierName;
  renderScale: number;
  pixelRatio: number;
  lifeDistance: number;
  scatterDistance: number;
  maxParticles: number;
  godRays: boolean;
  bloom: boolean;
  bloomMips: number;
  shadows: boolean;
  shadowSize: number;
  caustics: boolean;
  volumetricLights: boolean;
}

export interface SharedUniforms {
  uTime: { value: number };
  uSunDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
  uSkyZenith: { value: THREE.Color };
  uSkyHorizon: { value: THREE.Color };
  uWaterDeep: { value: THREE.Color };
  uWaterShallow: { value: THREE.Color };
  uWaterAbsorb: { value: THREE.Vector3 };
  uScatter: { value: THREE.Color };
  uFogDensity: { value: number };
  uCaustic: { value: number };
  uUnderwater: { value: number };
  uCameraDepth: { value: number };
  uSubPos: { value: THREE.Vector3 };
  uSubVel: { value: THREE.Vector3 };
  uSubForward: { value: THREE.Vector3 };
  uSubThrottle: { value: number };
  uLightPool: { value: THREE.Texture | null };
  uSeaState: { value: number };
  uWaveTime: { value: number };
}

export interface HelmInput {
  throttle: number;
  rudder: number;
  planes: number;
  ballastFlood: boolean;
  ballastBlow: boolean;
}

export interface SubState {
  depth: number;
  speedKnots: number;
  heading: number;
  pitch: number;
  roll: number;
  ballast: number;
  battery: number;
  air: number;
  rpm: number;
  autoDepth: number | null;
  autoHeading: number | null;
}

export interface SubmarineApi {
  group: THREE.Group;
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  forward: THREE.Vector3;
  speedKnots: number;
  depth: number;
  state: SubState;
  ready: boolean;
  setHelm(input: Partial<HelmInput>): void;
  setLights(flood: boolean, interior: boolean, red: boolean): void;
  teleport(x: number, y: number, z: number, headingDeg?: number): void;
  update(dt: number, time: number): void;
}

export interface FrameContext {
  time: number;
  dt: number;
  camera: THREE.Camera;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  quality: QualitySettings;
  underwater: boolean;
  sub: SubmarineApi;
  input: InputApi;
}

export interface InputApi {
  down(code: string): boolean;
  pressed(code: string): boolean;
  consumePressed(code: string): boolean;
  key(code: string): string;
  mouseDX: number;
  mouseDY: number;
  wheel: number;
  endFrame(): void;
  requestLock(): void;
  releaseLock(): void;
  locked: boolean;
}

export interface WorldContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  uniforms: SharedUniforms;
  sub: SubmarineApi;
  quality: QualitySettings;
  getHeight(x: number, z: number): number;
}

export interface WorldModule {
  group: THREE.Group;
  init(ctx: WorldContext): Promise<void>;
  update(ctx: FrameContext): void;
  setQuality(q: QualitySettings): void;
  dispose(): void;
}
