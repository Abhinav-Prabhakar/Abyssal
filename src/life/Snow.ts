import * as THREE from 'three';
import type { QualitySettings, SubmarineApi } from '../core/contracts';
import { LANDMARKS } from '../data/landmarks';
import {
  type LifeShared,
  type Rng,
  makeRng,
  lifeMaterial,
  cameraDistance,
} from './common';
import { LIFE_GLSL } from './shaders';

const SNOW_MAX = 11000;
const MOTE_MAX = 2600;
const BLOOM_MAX = 900;
const WAKE_MAX = 500;

interface BloomZone {
  center: THREE.Vector3;
  radius: number;
}

function makeSnowGeometry(count: number, rng: Rng, box: THREE.Vector3): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count * 2);
  const size = new Float32Array(count);
  const speed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = rng.range(-box.x, box.x);
    pos[i * 3 + 1] = rng.range(-box.y, box.y);
    pos[i * 3 + 2] = rng.range(-box.z, box.z);
    seed[i * 2] = rng.next();
    seed[i * 2 + 1] = rng.next();
    size[i] = rng.range(0.18, 0.62);
    speed[i] = rng.range(0.25, 1.6);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 2));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
  return geo;
}

export class Snow {
  readonly group = new THREE.Group();
  private shared: LifeShared;
  private rng: Rng;
  private snow: THREE.Points | null = null;
  private motes: THREE.Points | null = null;
  private bloom: THREE.Points | null = null;
  private wake: THREE.Points | null = null;
  private snowMat: THREE.ShaderMaterial | null = null;
  private moteMat: THREE.ShaderMaterial | null = null;
  private bloomMat: THREE.ShaderMaterial | null = null;
  private wakeMat: THREE.ShaderMaterial | null = null;
  private snowGeo: THREE.BufferGeometry | null = null;
  private moteGeo: THREE.BufferGeometry | null = null;
  private bloomGeo: THREE.BufferGeometry | null = null;
  private wakeGeo: THREE.BufferGeometry | null = null;
  private snowUniforms!: Record<string, THREE.IUniform>;
  private moteUniforms!: Record<string, THREE.IUniform>;
  private bloomUniforms!: Record<string, THREE.IUniform>;
  private wakeUniforms!: Record<string, THREE.IUniform>;
  private snowCount = SNOW_MAX;
  private moteCount = MOTE_MAX;
  private bloomCount = BLOOM_MAX;
  private wakeCount = WAKE_MAX;
  private cursor = 0;
  private emitAccum = 0;
  private zones: BloomZone[] = [];
  private nearestZone: BloomZone | null = null;
  private tmpPos = new THREE.Vector3();
  private tmpRight = new THREE.Vector3();
  private tmpUp = new THREE.Vector3(0, 1, 0);
  private wakeBirth: Float32Array | null = null;
  private wakeVel: Float32Array | null = null;
  private wakeSeed: Float32Array | null = null;
  private wakeSize: Float32Array | null = null;
  private wakePosAttr: THREE.BufferAttribute | null = null;
  private wakeBirthAttr: THREE.BufferAttribute | null = null;
  private wakeVelAttr: THREE.BufferAttribute | null = null;
  private wakeSeedAttr: THREE.BufferAttribute | null = null;
  private wakeSizeAttr: THREE.BufferAttribute | null = null;

  constructor(shared: LifeShared) {
    this.shared = shared;
    this.rng = makeRng(0x5a0f10a);
    this.group.name = 'Particles';
    this.group.visible = false;
    this.buildZones();
  }

  private buildZones(): void {
    this.zones = [
      { center: new THREE.Vector3(LANDMARKS.kelp.x, -22, LANDMARKS.kelp.z), radius: 34 },
      { center: new THREE.Vector3(LANDMARKS.reef.x, -38, LANDMARKS.reef.z), radius: 34 },
      { center: new THREE.Vector3(LANDMARKS.wreck.x, -190, LANDMARKS.wreck.z), radius: 40 },
      { center: new THREE.Vector3(LANDMARKS.trench.x, -540, LANDMARKS.trench.z), radius: 52 },
    ];
  }

  init(): void {
    // ------------------------------------------------------------- snow
    this.snowGeo = makeSnowGeometry(SNOW_MAX, this.rng, new THREE.Vector3(20, 12, 20));
    this.snowUniforms = {
      uCenter: { value: new THREE.Vector3() },
      uBox: { value: new THREE.Vector3(20, 12, 20) },
      uFall: { value: 0.16 },
      uSize: { value: 1.0 },
      uPixelScale: { value: 1 },
      uBrightness: { value: 0.55 },
      uDensity: { value: 0.6 },
      uColor: { value: new THREE.Color('#b7c9c4') },
      uGlow: { value: 0.06 },
    };
    this.snowMat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.snowVert,
      fragmentBody: LIFE_GLSL.snowFrag,
      uniforms: this.snowUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    this.snow = new THREE.Points(this.snowGeo, this.snowMat);
    this.snow.name = 'MarineSnow';
    this.snow.frustumCulled = false;
    this.snow.renderOrder = 7;

    // ------------------------------------------------------ near-hull motes
    this.moteGeo = makeSnowGeometry(MOTE_MAX, this.rng, new THREE.Vector3(5.5, 4.2, 5.5));
    this.moteUniforms = {
      uCenter: { value: new THREE.Vector3() },
      uBox: { value: new THREE.Vector3(5.5, 4.2, 5.5) },
      uFall: { value: 0.07 },
      uSize: { value: 0.55 },
      uPixelScale: { value: 1 },
      uBrightness: { value: 0.8 },
      uDensity: { value: 1 },
      uColor: { value: new THREE.Color('#d9d3b7') },
      uGlow: { value: 0.2 },
    };
    this.moteMat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.snowVert,
      fragmentBody: LIFE_GLSL.snowFrag,
      uniforms: this.moteUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    this.motes = new THREE.Points(this.moteGeo, this.moteMat);
    this.motes.name = 'HullMotes';
    this.motes.frustumCulled = false;
    this.motes.renderOrder = 8;

    // ---------------------------------------------------------- plankton
    this.bloomGeo = makeSnowGeometry(BLOOM_MAX, this.rng, new THREE.Vector3(10, 7, 10));
    this.bloomUniforms = {
      uCenter: { value: new THREE.Vector3() },
      uBox: { value: new THREE.Vector3(10, 7, 10) },
      uFall: { value: 0.02 },
      uSize: { value: 0.4 },
      uPixelScale: { value: 1 },
      uBrightness: { value: 1.1 },
      uDensity: { value: 1 },
      uColor: { value: new THREE.Color('#3fe0b0') },
      uGlow: { value: 1.4 },
    };
    this.bloomMat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.snowVert,
      fragmentBody: LIFE_GLSL.snowFrag,
      uniforms: this.bloomUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.bloom = new THREE.Points(this.bloomGeo, this.bloomMat);
    this.bloom.name = 'PlanktonBloom';
    this.bloom.frustumCulled = false;
    this.bloom.renderOrder = 9;
    this.bloom.visible = false;

    // ------------------------------------------------------------- wake
    const wpos = new Float32Array(WAKE_MAX * 3);
    this.wakeBirth = new Float32Array(WAKE_MAX);
    this.wakeVel = new Float32Array(WAKE_MAX * 3);
    this.wakeSeed = new Float32Array(WAKE_MAX);
    this.wakeSize = new Float32Array(WAKE_MAX);
    this.wakeBirth.fill(-100);
    this.wakeGeo = new THREE.BufferGeometry();
    this.wakePosAttr = new THREE.BufferAttribute(wpos, 3);
    this.wakeBirthAttr = new THREE.BufferAttribute(this.wakeBirth, 1);
    this.wakeVelAttr = new THREE.BufferAttribute(this.wakeVel, 3);
    this.wakeSeedAttr = new THREE.BufferAttribute(this.wakeSeed, 1);
    this.wakeSizeAttr = new THREE.BufferAttribute(this.wakeSize, 1);
    for (const a of [this.wakePosAttr, this.wakeBirthAttr, this.wakeVelAttr, this.wakeSeedAttr, this.wakeSizeAttr]) {
      a.setUsage(THREE.DynamicDrawUsage);
    }
    this.wakeGeo.setAttribute('position', this.wakePosAttr);
    this.wakeGeo.setAttribute('aBirth', this.wakeBirthAttr);
    this.wakeGeo.setAttribute('aVel', this.wakeVelAttr);
    this.wakeGeo.setAttribute('aSeed', this.wakeSeedAttr);
    this.wakeGeo.setAttribute('aSize', this.wakeSizeAttr);
    this.wakeUniforms = {
      uPixelScale: { value: 1 },
      uLife: { value: 6 },
      uSize: { value: 1.0 },
    };
    this.wakeMat = lifeMaterial(this.shared, {
      vertexShader: LIFE_GLSL.wakeVert,
      fragmentBody: LIFE_GLSL.wakeFrag,
      uniforms: this.wakeUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.wake = new THREE.Points(this.wakeGeo, this.wakeMat);
    this.wake.name = 'BioluminescentWake';
    this.wake.frustumCulled = false;
    this.wake.renderOrder = 10;
    this.wake.visible = false;

    this.group.add(this.snow, this.motes, this.bloom, this.wake);
    this.group.visible = true;
  }

  update(
    time: number,
    dt: number,
    camera: THREE.Camera,
    sub: SubmarineApi,
    underwater: boolean,
    quality: QualitySettings,
    cameraDepth: number,
  ): void {
    const pixel = quality.pixelRatio * quality.renderScale;
    this.group.visible = underwater;
    if (!underwater) return;

    const snowU = this.snowUniforms;
    snowU.uPixelScale.value = pixel;
    (snowU.uCenter.value as THREE.Vector3).copy(camera.position);
    snowU.uDensity.value = 0.18 + 0.35 * THREE.MathUtils.smoothstep(cameraDepth, 0, 110);
    if (this.snow && this.snowGeo) this.snow.visible = true;

    const moteU = this.moteUniforms;
    moteU.uPixelScale.value = pixel;
    (moteU.uCenter.value as THREE.Vector3).copy(sub.position);
    if (this.motes) this.motes.visible = camera.position.distanceTo(sub.position) < 34;

    // choose the bloom zone the boat is actually inside
    this.nearestZone = null;
    let nearest = Infinity;
    for (const z of this.zones) {
      const d = z.center.distanceTo(sub.position);
      if (d < z.radius && d < nearest) {
        nearest = d;
        this.nearestZone = z;
      }
    }
    const bloomVisible = !!this.nearestZone && cameraDepth > 105;
    if (this.bloom) {
      this.bloom.visible = bloomVisible;
      if (bloomVisible && this.nearestZone) {
        (this.bloomUniforms.uCenter.value as THREE.Vector3).copy(sub.position);
        this.bloomUniforms.uPixelScale.value = pixel;
      }
    }

    this.updateWake(time, dt, sub, camera, quality);
  }

  private updateWake(time: number, dt: number, sub: SubmarineApi, camera: THREE.Camera, quality: QualitySettings): void {
    if (!this.wake || !this.wakeGeo || !this.wakeBirth || !this.wakeVel || !this.wakeSeed || !this.wakeSize) return;
    const active = sub.depth > 120 && sub.speedKnots > 0.7;
    this.wake.visible = active || this.wake.visible;
    if (!active) {
      let alive = 0;
      for (let i = 0; i < this.wakeCount; i++) {
        if (time - this.wakeBirth[i] < 6) alive++;
      }
      if (alive === 0) this.wake.visible = false;
    }
    this.wakeUniforms.uPixelScale.value = quality.pixelRatio * quality.renderScale;

    if (!active) return;

    const rate = 18 + Math.min(60, sub.speedKnots * 18);
    this.emitAccum += dt * rate;
    const maxThisFrame = 10;
    let spawned = 0;
    const forward = sub.forward;
    this.tmpRight.crossVectors(forward, this.tmpUp).normalize();
    const right = this.tmpRight;

    while (this.emitAccum >= 1 && spawned < maxThisFrame) {
      this.emitAccum -= 1;
      spawned++;
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.wakeCount;
      const back = this.rng.range(4, 31);
      this.tmpPos.copy(sub.position).addScaledVector(forward, -back);
      this.tmpPos.addScaledVector(right, this.rng.range(-2.6, 2.6));
      this.tmpPos.y += this.rng.range(-1.9, 1.9);
      this.wakeBirth[i] = time;
      this.wakeVel[i * 3] = this.rng.range(-0.10, 0.10) - forward.x * this.rng.range(0.0, 0.45);
      this.wakeVel[i * 3 + 1] = this.rng.range(0.02, 0.22);
      this.wakeVel[i * 3 + 2] = this.rng.range(-0.10, 0.10) - forward.z * this.rng.range(0.0, 0.45);
      this.wakeSeed[i] = this.rng.next();
      this.wakeSize[i] = this.rng.range(0.7, 2.0);
      const posArr = this.wakePosAttr!.array as Float32Array;
      posArr[i * 3] = this.tmpPos.x;
      posArr[i * 3 + 1] = this.tmpPos.y;
      posArr[i * 3 + 2] = this.tmpPos.z;
    }
    if (spawned > 0) {
      this.wakePosAttr!.needsUpdate = true;
      this.wakeBirthAttr!.needsUpdate = true;
      this.wakeVelAttr!.needsUpdate = true;
      this.wakeSeedAttr!.needsUpdate = true;
      this.wakeSizeAttr!.needsUpdate = true;
      this.wakeGeo.setDrawRange(0, this.wakeCount);
    }
    this.wake.visible = true;
  }

  setQuality(q: QualitySettings): void {
    const cap = (v: number, tierCap: number) => Math.min(v, tierCap);
    const tier = q.tier;
    this.snowCount = cap(SNOW_MAX, tier === 'cinematic' ? 24000 : tier === 'high' ? 21600 : tier === 'balanced' ? 14400 : 8100);
    this.snowCount = Math.min(this.snowCount, Math.max(2000, Math.round(q.maxParticles * 0.9)));
    this.moteCount = Math.min(MOTE_MAX, Math.max(600, Math.round(q.maxParticles * 0.12)));
    this.bloomCount = tier === 'cinematic' || tier === 'high' ? 900 : tier === 'balanced' ? 600 : 320;
    this.wakeCount = tier === 'cinematic' || tier === 'high' ? 500 : tier === 'balanced' ? 340 : 220;
    this.snowGeo?.setDrawRange(0, this.snowCount);
    this.moteGeo?.setDrawRange(0, this.moteCount);
    this.bloomGeo?.setDrawRange(0, this.bloomCount);
    this.wakeGeo?.setDrawRange(0, this.wakeCount);
    if (this.cursor >= this.wakeCount) this.cursor = 0;
  }

  dispose(): void {
    this.snowGeo?.dispose();
    this.moteGeo?.dispose();
    this.bloomGeo?.dispose();
    this.wakeGeo?.dispose();
    this.snowMat?.dispose();
    this.moteMat?.dispose();
    this.bloomMat?.dispose();
    this.wakeMat?.dispose();
    this.group.clear();
  }
}
