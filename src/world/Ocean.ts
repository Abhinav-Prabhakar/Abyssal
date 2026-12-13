import * as THREE from 'three';
import type { SharedUniforms } from '../core/contracts';
import { WATER_COMMON_GLSL } from '../core/uniforms';

interface OceanOptions {
  uniforms: SharedUniforms;
  radius?: number;
  rings?: number;
  segments?: number;
}

/** A camera-centred radial grid: dense near the hull, coarse at the horizon. */
function buildRadialGrid(radius: number, rings: number, segments: number): THREE.BufferGeometry {
  const positions: number[] = [0, 0, 0];
  const indices: number[] = [];
  const innerStart = 0.7;
  for (let i = 1; i <= rings; i++) {
    const t = i / rings;
    const r = innerStart + (radius - innerStart) * Math.pow(t, 2.0);
    for (let j = 0; j < segments; j++) {
      const a = (j / segments) * Math.PI * 2;
      positions.push(Math.cos(a) * r, 0, Math.sin(a) * r);
    }
  }
  // centre fan
  for (let j = 0; j < segments; j++) {
    const next = (j + 1) % segments;
    indices.push(0, 1 + j, 1 + next);
  }
  // ring strips
  for (let i = 1; i < rings; i++) {
    const rowA = 1 + (i - 1) * segments;
    const rowB = 1 + i * segments;
    for (let j = 0; j < segments; j++) {
      const next = (j + 1) % segments;
      const a = rowA + j;
      const b = rowA + next;
      const c = rowB + j;
      const d = rowB + next;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  return geo;
}

export class Ocean {
  group = new THREE.Group();
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  horizon: THREE.Mesh;
  /** Linear-space water colour behind everything underwater. */
  backdrop: THREE.Mesh;
  backdropMaterial: THREE.ShaderMaterial;
  private uniforms: SharedUniforms;

  constructor(uniforms: SharedUniforms, opts: Partial<OceanOptions> = {}) {
    this.uniforms = uniforms;
    const radius = opts.radius ?? 3600;
    const rings = opts.rings ?? 150;
    const segments = opts.segments ?? 220;
    const geometry = buildRadialGrid(radius, rings, segments);

    this.material = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: false,
      depthWrite: true,
      uniforms: {
        uTime: uniforms.uTime,
        uSunDir: uniforms.uSunDir,
        uSunColor: uniforms.uSunColor,
        uSkyZenith: uniforms.uSkyZenith,
        uSkyHorizon: uniforms.uSkyHorizon,
        uWaterDeep: uniforms.uWaterDeep,
        uWaterShallow: uniforms.uWaterShallow,
        uWaterAbsorb: uniforms.uWaterAbsorb,
        uScatter: uniforms.uScatter,
        uFogDensity: uniforms.uFogDensity,
        uCaustic: uniforms.uCaustic,
        uUnderwater: uniforms.uUnderwater,
        uCameraDepth: uniforms.uCameraDepth,
        uSeaState: uniforms.uSeaState,
        uSubPos: uniforms.uSubPos,
        uSubVel: uniforms.uSubVel,
        uSubForward: uniforms.uSubForward,
        uSubThrottle: uniforms.uSubThrottle,
      },
      vertexShader: /* glsl */ `
        precision highp float;
        uniform float uTime;
        uniform float uSeaState;
        varying vec3 vWorldPos;
        varying vec3 vNormalW;
        varying float vHeight;
        varying float vFoam;
        varying float vDist;

        const int NW = 7;
        // angle, wavelength, amplitude, steepness
        const vec4 WAVES[NW] = vec4[NW](
          vec4( 0.18, 63.0, 0.300, 0.35),
          vec4( 1.02, 41.0, 0.220, 0.42),
          vec4(-0.55, 27.0, 0.160, 0.46),
          vec4( 2.30, 17.5, 0.100, 0.50),
          vec4(-1.85, 11.0, 0.065, 0.55),
          vec4( 0.62,  7.0, 0.040, 0.58),
          vec4( 2.90,  4.3, 0.025, 0.60)
        );

        float waveHeight(vec2 p, float t) {
          float h = 0.0;
          for (int i = 0; i < NW; i++) {
            vec4 w = WAVES[i];
            float k = 6.2831853 / w.y;
            float c = sqrt(9.81 / k);
            vec2 d = vec2(cos(w.x), sin(w.x));
            float phase = k * dot(d, p) - c * k * t;
            h += w.z * uSeaState * sin(phase);
          }
          return h;
        }

        void main() {
          vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
          float t = uTime;
          float h = 0.0;
          vec2 disp = vec2(0.0);
          float jac = 0.0;
          float hx = 0.0;
          float hz = 0.0;
          const float eps = 0.55;
          for (int i = 0; i < NW; i++) {
            vec4 w = WAVES[i];
            float k = 6.2831853 / w.y;
            float c = sqrt(9.81 / k);
            vec2 d = vec2(cos(w.x), sin(w.x));
            float amp = w.z * uSeaState;
            float phase = k * dot(d, wp.xz) - c * k * t + float(i) * 0.73;
            h += amp * sin(phase);
            disp += d * (w.w * amp * cos(phase));
            jac += w.w * k * amp * sin(phase);
            hx += amp * k * d.x * cos(phase);
            hz += amp * k * d.y * cos(phase);
          }
          vec3 displaced = wp;
          displaced.y += h;
          displaced.xz += disp * 0.55;
          // analytic-ish normal from height gradient
          vec3 N = normalize(vec3(-hx * 1.25, 1.0, -hz * 1.25));
          vWorldPos = displaced;
          vNormalW = N;
          vHeight = h;
          vFoam = smoothstep(1.05, 2.05, jac) * (0.35 + 0.5 * smoothstep(0.55, 1.25, uSeaState));
          vDist = length(cameraPosition - displaced);
          vec4 mv = viewMatrix * vec4(displaced, 1.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        ${WATER_COMMON_GLSL}
        uniform vec3 uSkyZenith;
        uniform vec3 uSkyHorizon;
        uniform vec3 uSubPos;
        uniform vec3 uSubVel;
        uniform vec3 uSubForward;
        uniform float uSubThrottle;
        varying vec3 vWorldPos;
        varying vec3 vNormalW;
        varying float vHeight;
        varying float vFoam;
        varying float vDist;

        vec3 skyReflect(vec3 dir) {
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 c = mix(uSkyHorizon, uSkyZenith, pow(h, 0.5));
          // The sea's mirror is a touch cooler than the sky it samples: a
          // straight copy of the peach horizon turns the whole bay sepia.
          c = mix(c, c * vec3(0.88, 0.96, 1.10), smoothstep(0.0, 0.30, h));
          float s = max(dot(dir, uSunDir), 0.0);
          c += uSunColor * (0.018 * pow(s, 8.0) + 0.32 * pow(s, 420.0));
          return c;
        }

        void main() {
          vec3 wp = vWorldPos;
          vec3 toCam = cameraPosition - wp;
          vec3 V = normalize(toCam);
          float dist = length(toCam);

          // Detail normal: sample a metre-scale wind-ripple height field and
          // convert its screen-space derivatives back into a world-space
          // gradient. This stays resolution independent (it flattens instead
          // of shimmering as the pixel footprint grows with distance).
          vec2 p = wp.xz;
          float hDetail = 0.085 * fbm(p * 0.30 + vec2(uTime * 0.028, uTime * 0.013))
                        + 0.028 * fbm(p * 1.15 - vec2(uTime * 0.019, uTime * 0.041));
          vec2 ddx = dFdx(wp.xz);
          vec2 ddy = dFdy(wp.xz);
          float det = ddx.x * ddy.y - ddx.y * ddy.x;
          vec2 grad = vec2(0.0);
          if (abs(det) > 1e-7) {
            float dhx = dFdx(hDetail);
            float dhy = dFdy(hDetail);
            grad = vec2(
              (ddy.y * dhx - ddx.y * dhy) / det,
              (-ddy.x * dhx + ddx.x * dhy) / det
            );
          }
          float detailFade = exp(-dist / 420.0);
          vec3 N = normalize(vNormalW + vec3(-grad.x, 0.0, -grad.y) * (2.6 * detailFade));
          vec3 Nup = normalize(vNormalW);

          float speed = length(uSubVel.xz);
          float speedFactor = smoothstep(0.25, 1.8, speed) * clamp(uSubThrottle + 0.2, 0.0, 1.0);
          vec2 boat = uSubPos.xz;
          vec2 dir = normalize(uSubVel.xz + vec2(0.0001, 0.0));
          vec2 perpendicular = vec2(-dir.y, dir.x);
          vec2 rel = wp.xz - boat;
          float behind = -dot(rel, dir);
          float lateral = dot(rel, perpendicular);

          // wake: turbulent centre line + Kelvin arms + hull ring
          float width = 2.2 + max(behind, 0.0) * 0.16;
          float centre = exp(-pow(abs(lateral) / width, 2.0)) * smoothstep(-4.0, 9.0, behind) * exp(-max(behind, 0.0) / 68.0);
          float armDist = abs(abs(lateral) - (2.2 + max(behind, 0.0) * 0.28));
          float arm = exp(-pow(armDist / 2.1, 2.0)) * smoothstep(4.0, 22.0, behind) * exp(-max(behind, 0.0) / 50.0);
          float hullRing = exp(-pow(length(rel - uSubForward.xz * 4.0) - 5.2, 2.0) / 5.0) * smoothstep(0.1, 1.2, speed);
          float wake = (centre * 0.85 + arm * 0.45 + hullRing * 0.6) * speedFactor;

          float foamNoise = fbm(wp.xz * 0.55 + vec2(uTime * 0.04, -uTime * 0.02));
          float foamNoise2 = fbm(wp.xz * 2.4 - vec2(uTime * 0.07, uTime * 0.03));
          float foam = clamp(vFoam * (0.35 + 0.9 * foamNoise2), 0.0, 1.0);
          foam = max(foam, wake * smoothstep(0.35, 0.8, foamNoise + foamNoise2 * 0.4));

          vec3 foamCol = vec3(0.78, 0.83, 0.82) * (0.55 + 0.65 * max(dot(N, uSunDir), 0.0));

          if (uUnderwater < 0.5) {
            float NdV = clamp(dot(N, V), 0.0, 1.0);
            float fres = 0.02 + 0.98 * pow(1.0 - NdV, 5.0);
            vec3 R = reflect(-V, N);
            R.y = abs(R.y);
            vec3 refl = skyReflect(R);

            float crest = clamp(vHeight * 0.32 + 0.5, 0.0, 1.0);
            // Dawn water is nearly black between the crests; only the highest
            // faces pick up the shallow teal.
            vec3 deep = mix(uWaterDeep * 0.92, uWaterShallow * 0.5, 0.10 + 0.42 * crest * crest);
            float sss = pow(crest, 3.0) * pow(max(dot(V, -uSunDir), 0.0), 2.0);
            deep += uWaterShallow * sss * 0.5;

            // A mirror at grazing angles would erase the sea entirely and
            // leave a flat peach sheet. Keep a share of the body colour in
            // the mix so the surface reads as water all the way out.
            float reflShare = min(fres * 0.88, 0.72);
            vec3 body = mix(deep, refl, reflShare);

            vec3 H = normalize(V + uSunDir);
            float NdH = max(dot(N, H), 0.0);
            float glint = pow(NdH, 1400.0) * 7.0 + pow(NdH, 120.0) * 0.30;
            glint *= 0.45 + 0.85 * foamNoise;
            vec3 spec = uSunColor * glint;

            vec3 col = body + spec;
            col = mix(col, foamCol, foam * 0.92);

            // A narrow, slightly cool haze band at the geometric horizon; the
            // bright sky lives above it, not inside the sea.
            float haze = 1.0 - exp(-dist * 0.00024);
            vec3 farSea = mix(uWaterDeep * 2.4, uSkyHorizon * 0.34, 0.52);
            farSea = mix(farSea, uScatter * 0.30, 0.28);
            col = mix(col, farSea, haze);
            gl_FragColor = vec4(col, 1.0);
          } else {
            // Underside: Snell's window and total internal reflection.
            // A wave crest seen from below is not a cloud: outside the ~48.6
            // degree window the surface mirrors the dim water column, and
            // anything far enough away dissolves into the seabed's haze.
            float depth = max(uCameraDepth, 0.0);
            vec3 I = normalize(wp - cameraPosition);
            float cosI = clamp(dot(I, Nup), 0.0, 1.0);
            float window = smoothstep(0.60, 0.78, cosI);
            window *= mix(1.0, 0.4, smoothstep(8.0, 120.0, depth));

            vec3 T = refract(I, -Nup, 1.333);
            vec3 through = skyReflect(normalize(vec3(T.x, max(T.y, 0.14), T.z)));
            // A tight sun spot through the window, not a broad band.
            through += uSunColor * 0.18 * pow(max(dot(normalize(T), uSunDir), 0.0), 160.0);
            // Light entering from above is attenuated on its way down.
            through *= exp(-depth * vec3(0.03, 0.012, 0.008));

            // TIR mirrors the water column: mostly the deep colour with the
            // faintest scatter modulation so it still feels alive.
            vec3 R = reflect(I, Nup);
            float scatter = clamp(R.y * 0.5 + 0.5, 0.0, 1.0);
            vec3 tir = mix(uWaterDeep * 0.5, uScatter * 0.2, scatter * 0.45);
            tir += uScatter * 0.03 * (0.5 + 0.5 * sin(wp.x * 0.21 + uTime * 0.35) * sin(wp.z * 0.17 - uTime * 0.27));

            vec3 col = mix(tir, through, window);
            // Foam only survives the first few metres below the surface.
            float foamBelow = foam * exp(-depth / 7.0) * 0.25;
            col = mix(col, uWaterShallow * 0.55 + foamCol * 0.12, foamBelow);

            // At grazing angles the surface is hundreds of metres away and the
            // water between is opaque: fade the ceiling into the same scatter
            // colour the fog uses everywhere else.
            vec3 scatterCol = mix(uScatter * 0.52, uWaterDeep * 0.95, clamp(depth / 300.0, 0.0, 1.0));
            float fogAmt = 1.0 - exp(-dist * mix(0.006, 0.016, clamp(depth / 450.0, 0.0, 1.0)));
            col = mix(col, scatterCol, fogAmt);
            gl_FragColor = vec4(col, 1.0);
          }
        }
      `,
    });

    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.mesh.name = 'Ocean';
    this.group.add(this.mesh);

    // A cheap ring hides the geometric edge at the horizon.
    const horizonGeo = new THREE.RingGeometry(radius - 90, 24000, 96, 1);
    horizonGeo.rotateX(-Math.PI / 2);
    const horizonMat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uSkyHorizon: uniforms.uSkyHorizon,
        uSkyZenith: uniforms.uSkyZenith,
        uSunDir: uniforms.uSunDir,
        uSunColor: uniforms.uSunColor,
        uWaterDeep: uniforms.uWaterDeep,
        uScatter: uniforms.uScatter,
      },
      vertexShader: /* glsl */ `
        varying vec3 vW;
        void main() {
          vW = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vW;
        uniform vec3 uSkyHorizon;
        uniform vec3 uSkyZenith;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uWaterDeep;
        uniform vec3 uScatter;
        void main() {
          // Same far-water tone as the ocean shader's horizon haze, so the
          // ring disappears into the surface instead of banding above it.
          vec3 farSea = mix(uWaterDeep * 2.4, uSkyHorizon * 0.34, 0.52);
          farSea = mix(farSea, uScatter * 0.30, 0.28);
          vec3 V = normalize(vW - cameraPosition);
          float s = max(dot(normalize(vec3(V.x, -V.y * 4.0, V.z)), uSunDir), 0.0);
          farSea += uSunColor * pow(s, 40.0) * 0.02;
          gl_FragColor = vec4(farSea, 1.0);
        }
      `,
    });
    this.horizon = new THREE.Mesh(horizonGeo, horizonMat);
    this.horizon.position.y = -0.55;
    this.horizon.frustumCulled = false;
    this.horizon.renderOrder = 4;
    this.group.add(this.horizon);

    // The clear colour is written in display space and then lifted by the
    // post grade, which is why a "dark teal" clear reads as pale cyan fog.
    // A backdrop mesh outputs a linear colour instead, so the far water, the
    // seabed fog and the ocean ceiling all agree at the horizon.
    const backdropGeo = new THREE.SphereGeometry(5200, 24, 16);
    backdropGeo.scale(-1, 1, 1);
    this.backdropMaterial = new THREE.ShaderMaterial({
      side: THREE.FrontSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
      uniforms: {
        uColor: { value: new THREE.Color(0, 0, 0) },
        uTime: uniforms.uTime,
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uTime;
        varying vec3 vDir;
        void main() {
          // A whisper of large-scale variation stops the water reading as a
          // flat fill while staying close enough to the fog colour to vanish.
          float n = sin(vDir.x * 8.0 + uTime * 0.03)
                  * sin(vDir.y * 6.0 - uTime * 0.02)
                  * sin(vDir.z * 7.0 + uTime * 0.035);
          gl_FragColor = vec4(uColor * (0.97 + 0.07 * n), 1.0);
        }
      `,
    });
    this.backdrop = new THREE.Mesh(backdropGeo, this.backdropMaterial);
    this.backdrop.name = 'WaterBackdrop';
    this.backdrop.renderOrder = -100;
    this.backdrop.frustumCulled = false;
    this.backdrop.visible = false;
    this.group.add(this.backdrop);
  }

  update(camera: THREE.Camera) {
    // Follow the camera horizontally; the shader displaces in world space so
    // waves stay world-locked.
    this.mesh.position.x = camera.position.x;
    this.mesh.position.z = camera.position.z;
    this.horizon.position.x = camera.position.x;
    this.horizon.position.z = camera.position.z;
    this.backdrop.position.copy(camera.position);
  }

  setQuality(underwater: boolean) {
    // no-op hook: ocean LOD is fixed; quality is handled by render scale
    void underwater;
  }
}
