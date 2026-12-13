import * as THREE from 'three';
import type { SharedUniforms } from '../core/contracts';

/**
 * Procedural dawn sky. A 4 km dome with Rayleigh-ish gradient, sun disc,
 * horizon haze and two layers of cirrus. Used for the background and, once,
 * to bake a PMREM environment probe for PBR surfaces.
 */
export class Sky {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  envMap: THREE.Texture | null = null;

  constructor(uniforms: SharedUniforms) {
    this.material = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTime: uniforms.uTime,
        uSunDir: uniforms.uSunDir,
        uSunColor: uniforms.uSunColor,
        uSkyZenith: uniforms.uSkyZenith,
        uSkyHorizon: uniforms.uSkyHorizon,
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        varying vec3 vDir;
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uSkyZenith;
        uniform vec3 uSkyHorizon;

        float hash12(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash12(i), b = hash12(i + vec2(1,0)), c = hash12(i + vec2(0,1)), d = hash12(i + vec2(1,1));
          return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
        }
        float fbm(vec2 p) {
          float v = 0.0, a = 0.5;
          for (int i = 0; i < 5; i++) { v += a * vnoise(p); p = p * 2.03 + 11.7; a *= 0.5; }
          return v;
        }

        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -0.08, 1.0);
          float sunDot = max(dot(d, uSunDir), 0.0);
          float upward = max(h, 0.0);

          // Deep blue overhead with a warm band that stays close to the
          // horizon instead of washing the whole dome beige.
          float t = smoothstep(0.0, 0.42, upward);
          vec3 col = mix(uSkyHorizon, uSkyZenith, pow(t, 0.6));
          float warmBand = exp(-upward * 34.0);
          vec3 bandCol = mix(uSkyHorizon * 0.92, uSunColor * 0.42, pow(sunDot, 5.0) * 0.55);
          col = mix(col, bandCol, warmBand * 0.85);

          // Tight sun glow above the horizon haze.
          col += uSunColor * (0.018 * pow(sunDot, 8.0) + 0.22 * pow(sunDot, 300.0));
          float disc = smoothstep(0.99972, 0.99994, sunDot);
          col += uSunColor * disc * 8.0;

          // cirrus: project direction onto a cloud plane
          if (d.y > 0.012) {
            vec2 cp = d.xz / (d.y + 0.06) * 0.9;
            float c1 = fbm(cp * 1.25 + vec2(uTime * 0.0032, 0.0));
            float c2 = fbm(cp * 2.7 - vec2(uTime * 0.0018, uTime * 0.0009));
            float cloud = smoothstep(0.54, 0.80, c1 * 0.72 + c2 * 0.42);
            cloud *= smoothstep(0.012, 0.14, d.y) * (1.0 - smoothstep(0.55, 0.98, d.y) * 0.35);
            vec3 cloudCol = mix(uSkyHorizon * 0.66, uSunColor * 0.34, pow(sunDot, 3.0) * 0.5 + 0.08);
            col = mix(col, cloudCol, cloud * 0.46);
          }

          // below horizon fades to a deep sea tone (the ocean covers it anyway)
          col = mix(vec3(0.012, 0.024, 0.03), col, smoothstep(-0.08, 0.03, d.y));

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(4000, 64, 32), this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1000;
    this.mesh.name = 'SkyDome';
  }

  /** Bake a one-off environment probe from this sky for PBR materials. */
  bakeEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const tmp = new THREE.Scene();
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(50, 32, 16),
      this.material.clone() as THREE.ShaderMaterial,
    );
    dome.material.side = THREE.BackSide;
    dome.material.depthWrite = false;
    // freeze the dome material's time uniform at the instant of capture
    (dome.material.uniforms.uTime as THREE.IUniform).value = 0;
    tmp.add(dome);
    const rt = pmrem.fromScene(tmp, 0.02, 0.1, 200);
    this.envMap = rt.texture;
    pmrem.dispose();
    dome.geometry.dispose();
    (dome.material as THREE.Material).dispose();
    return rt.texture;
  }

  update(camera: THREE.Camera) {
    this.mesh.position.copy(camera.position);
  }
}
