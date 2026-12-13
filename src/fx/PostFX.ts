import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import type { QualitySettings } from '../core/contracts';

const FinalShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uResolution: { value: new THREE.Vector2(1600, 1000) },
    uTime: { value: 0 },
    uUnderwater: { value: 0 },
    uDepth: { value: 0 },
    uExposure: { value: 1.0 },
    uGrain: { value: 0.014 },
    uVignette: { value: 0.28 },
    uAberration: { value: 0.0012 },
    uSaturation: { value: 1.04 },
    uWarp: { value: 0.0 },
    uFade: { value: 1.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uTime;
    uniform float uUnderwater;
    uniform float uDepth;
    uniform float uExposure;
    uniform float uGrain;
    uniform float uVignette;
    uniform float uAberration;
    uniform float uSaturation;
    uniform float uWarp;
    uniform float uFade;

    float hash(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    vec3 aces(vec3 x) {
      const float a = 2.51;
      const float b = 0.03;
      const float c = 2.43;
      const float d = 0.59;
      const float e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    vec3 lin2srgb(vec3 c) {
      return mix(12.92 * c, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    }

    void main() {
      vec2 uv = vUv;
      // slow underwater refraction warp (cinematic, extremely subtle)
      if (uUnderwater > 0.5) {
        uv += vec2(sin(uv.y * 18.0 + uTime * 0.61), cos(uv.x * 16.0 - uTime * 0.47)) * 0.00055 * uWarp;
      }
      vec2 centered = uv - 0.5;
      float r2 = dot(centered, centered);
      float ca = uAberration * (0.35 + r2 * 2.2);
      vec3 col;
      col.r = texture2D(tDiffuse, uv + centered * ca).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - centered * ca).b;

      col *= uExposure;

      // depth-dependent grade: warm above, cold below
      vec3 uw = vec3(0.72, 0.93, 1.06);
      vec3 tint = mix(vec3(1.0), uw, uUnderwater * 0.55);
      col *= tint;

      col = aces(col * 1.02);

      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      // gentle filmic contrast
      col = mix(vec3(0.008, 0.011, 0.013), vec3(1.0), pow(col, vec3(0.94)));
      col = mix(vec3(luma), col, uSaturation);

      // lift shadows toward deep cyan, highlights toward warm
      col += vec3(-0.002, 0.004, 0.009) * (1.0 - smoothstep(0.0, 0.35, luma)) * uUnderwater;
      col *= mix(vec3(1.0), vec3(1.025, 1.0, 0.965), smoothstep(0.5, 1.0, luma));

      // vignette
      float vig = 1.0 - uVignette * pow(r2 * 2.0, 1.45);
      col *= vig;

      // grain, stepped at 24 fps for a filmic feel
      float t = floor(uTime * 24.0) / 24.0;
      float g = hash(uv * uResolution + t * 137.0) - 0.5;
      col += g * uGrain * (0.55 + 0.45 * (1.0 - luma));

      col *= uFade;
      gl_FragColor = vec4(lin2srgb(clamp(col, 0.0, 1.0)), 1.0);
    }
  `,
};

export class PostFX {
  composer: EffectComposer;
  bloom: UnrealBloomPass;
  finalPass: ShaderPass;
  fxaaPass: ShaderPass;
  renderPass: RenderPass;
  private pixelRatio = 1;
  private width = 1600;
  private height = 1000;
  private quality: QualitySettings;
  private underwater = false;
  private depth = 0;
  private interior = false;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    quality: QualitySettings,
  ) {
    this.quality = quality;
    const size = renderer.getSize(new THREE.Vector2());
    this.width = size.x;
    this.height = size.y;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, quality.pixelRatio) * quality.renderScale;

    const target = new THREE.WebGLRenderTarget(
      Math.floor(this.width * this.pixelRatio),
      Math.floor(this.height * this.pixelRatio),
      {
        type: THREE.HalfFloatType,
        depthBuffer: true,
        stencilBuffer: false,
        samples: 0,
      },
    );
    this.composer = new EffectComposer(renderer, target);
    this.composer.setPixelRatio(this.pixelRatio);
    this.composer.setSize(this.width, this.height);

    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);

    this.bloom = new UnrealBloomPass(
      new THREE.Vector2(this.width, this.height),
      0.18,
      0.5,
      1.5,
    );
    this.bloom.enabled = quality.bloom;
    this.composer.addPass(this.bloom);

    this.finalPass = new ShaderPass(FinalShader);
    this.finalPass.renderToScreen = false;
    this.composer.addPass(this.finalPass);

    this.fxaaPass = new ShaderPass(FXAAShader);
    this.fxaaPass.material.uniforms.resolution.value.set(
      1 / (this.width * this.pixelRatio),
      1 / (this.height * this.pixelRatio),
    );
    this.fxaaPass.renderToScreen = true;
    this.composer.addPass(this.fxaaPass);

    this.setQuality(quality);
  }

  setSize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.applyPixelRatio();
  }

  setQuality(q: QualitySettings) {
    this.quality = q;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, q.pixelRatio) * q.renderScale;
    this.bloom.enabled = q.bloom;
    this.bloom.strength = q.tier === 'cinematic' ? 0.24 : 0.18;
    this.bloom.radius = 0.5;
    this.bloom.threshold = 1.5;
    const f = this.finalPass.material.uniforms;
    f.uGrain.value = q.tier === 'battery' ? 0.01 : 0.014;
    f.uVignette.value = q.tier === 'battery' ? 0.2 : 0.28;
    f.uAberration.value = q.tier === 'battery' ? 0.0004 : 0.0011;
    this.applyPixelRatio();
  }

  setUnderwater(underwater: boolean, depth: number) {
    this.underwater = underwater;
    this.depth = depth;
    this.applyLook(this.interior);
  }

  /**
   * Inside the pressure hull the world is still water outside the portholes,
   * but the post grade should not wash the warm interior toward cyan.
   */
  setInterior(interior: boolean) {
    if (this.interior === interior) return;
    this.interior = interior;
    this.applyLook(interior);
  }

  private applyLook(interior: boolean) {
    const f = this.finalPass.material.uniforms;
    const under = this.underwater;
    f.uUnderwater.value = under ? (interior ? 0.16 : 1) : 0;
    f.uDepth.value = this.depth;
    f.uWarp.value = under && !interior ? 1 : 0;
    f.uExposure.value = interior ? 0.97 : under ? 1.05 : 0.92;
    f.uVignette.value = interior ? 0.34 : under ? 0.38 : 0.3;
  }

  setTime(time: number) {
    this.finalPass.material.uniforms.uTime.value = time;
  }

  setFade(v: number) {
    this.finalPass.material.uniforms.uFade.value = v;
  }

  private applyPixelRatio() {
    const pr = this.pixelRatio;
    this.composer.setPixelRatio(pr);
    this.composer.setSize(this.width, this.height);
    this.finalPass.material.uniforms.uResolution.value.set(
      this.width * pr,
      this.height * pr,
    );
    this.fxaaPass.material.uniforms.resolution.value.set(
      1 / (this.width * pr),
      1 / (this.height * pr),
    );
  }

  render(dt: number) {
    this.composer.render(dt);
  }
}
