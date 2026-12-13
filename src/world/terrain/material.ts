import * as THREE from 'three';
import type { SharedUniforms } from '../../core/contracts';
import { WATER_COMMON_GLSL } from '../../core/uniforms';

/**
 * Seabed material.
 *
 * A single procedural shader: no textures, no tiling. Splat weights are baked
 * per vertex from slope/depth/region; the fragment shader adds sediment
 * ripples, rock cracks, coral rubble, vent mats, caustics and depth fog.
 * The shared WATER_COMMON_GLSL supplies fog, caustics and noise so the seabed
 * agrees with the ocean and every other water-aware material.
 */
export interface TerrainMaterialUniforms {
  uFlood: THREE.IUniform<number>;
  uFloodColor: THREE.IUniform<THREE.Color>;
  uDetail: THREE.IUniform<number>;
  uCausticScale: THREE.IUniform<number>;
}

export function createTerrainMaterial(
  uniforms: SharedUniforms,
): { material: THREE.ShaderMaterial; own: TerrainMaterialUniforms } {
  const own: TerrainMaterialUniforms = {
    uFlood: { value: 0 },
    uFloodColor: { value: new THREE.Color(1.0, 0.84, 0.62) },
    uDetail: { value: 1 },
    uCausticScale: { value: 1 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...own,
      uTime: uniforms.uTime,
      uSunDir: uniforms.uSunDir,
      uSunColor: uniforms.uSunColor,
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
      uSubForward: uniforms.uSubForward,
    },
    vertexShader: /* glsl */ `
      precision highp float;
      attribute vec3 aColor;
      attribute vec4 aSplat;
      attribute float aVent;

      varying vec3 vWorld;
      varying vec3 vNormalW;
      varying vec3 vColor;
      varying vec4 vSplat;
      varying float vVent;

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vColor = aColor;
        vSplat = aSplat;
        vVent = aVent;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      ${WATER_COMMON_GLSL}

      uniform vec3 uSubPos;
      uniform vec3 uSubForward;
      uniform float uFlood;
      uniform vec3 uFloodColor;
      uniform float uDetail;
      uniform float uCausticScale;

      varying vec3 vWorld;
      varying vec3 vNormalW;
      varying vec3 vColor;
      varying vec4 vSplat;
      varying float vVent;

      // cheap 3-octave variants keep the seabed affordable at 60 FPS
      float fbm3(vec2 p) {
        float v = 0.0;
        v += 0.55 * vnoise(p);
        p = vec2(p.x * 0.8 - p.y * 0.6, p.x * 0.6 + p.y * 0.8) * 2.03 + 13.1;
        v += 0.28 * vnoise(p);
        p = vec2(p.x * 0.8 - p.y * 0.6, p.x * 0.6 + p.y * 0.8) * 2.03 + 7.3;
        v += 0.14 * vnoise(p);
        return v / 0.97;
      }

      float ridgeN(vec2 p) {
        return 1.0 - abs(vnoise(p) * 2.0 - 1.0);
      }

      void main() {
        vec2 p = vWorld.xz;
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vWorld);
        float dist = length(cameraPosition - vWorld);
        float depth = max(-vWorld.y, 0.0);

        float macro = fbm3(p * 0.0125 + vec2(3.1, 7.7));
        float mid = fbm3(p * 0.082 + vec2(macro * 3.4, -macro * 2.2) + 11.0);
        float fine = vnoise(p * 0.72 + macro * 9.0);
        float micro = vnoise(p * 2.9 + mid * 3.0);
        float crack = pow(1.0 - abs(fbm3(p * 0.27 + vec2(5.3, -2.1)) * 2.0 - 1.0), 5.0);

        // weights are baked per vertex, then broken up at higher frequency
        float sandW = vSplat.x;
        float siltW = vSplat.y;
        float rockW = vSplat.z;
        float rubbleW = vSplat.w;
        sandW *= 0.82 + 0.26 * mid;
        siltW *= 0.84 + 0.22 * fine;
        rockW *= 0.72 + 0.44 * ridgeN(p * 0.19);
        rubbleW *= 0.78 + 0.32 * fine;
        float wsum = max(sandW + siltW + rockW + rubbleW, 0.0001);
        sandW /= wsum; siltW /= wsum; rockW /= wsum; rubbleW /= wsum;

        // --- sediment / rock / rubble palette (linear working space)
        vec3 sandA = vec3(0.36, 0.325, 0.255);
        vec3 sandB = vec3(0.235, 0.22, 0.18);
        vec3 sandCol = mix(sandB, sandA, smoothstep(0.28, 0.72, macro * 0.72 + mid * 0.4));

        vec3 siltA = vec3(0.19, 0.185, 0.16);
        vec3 siltB = vec3(0.125, 0.128, 0.115);
        vec3 siltCol = mix(siltB, siltA, smoothstep(0.25, 0.78, mid * 0.8 + fine * 0.3));

        vec3 rockA = vec3(0.175, 0.178, 0.168);
        vec3 rockB = vec3(0.075, 0.082, 0.08);
        vec3 rockCol = mix(rockB, rockA, smoothstep(0.18, 0.82, ridgeN(p * 0.42 + vec2(1.7, 8.3))));
        rockCol = mix(rockCol, vec3(0.045, 0.05, 0.048), crack * 0.55);
        // manganese / lichen-like speckle
        rockCol += vec3(0.05, 0.052, 0.035) * smoothstep(0.72, 0.95, ridgeN(p * 1.7));

        vec3 rubbleA = vec3(0.28, 0.22, 0.16);
        vec3 rubbleB = vec3(0.15, 0.155, 0.12);
        vec3 rubbleCol = mix(rubbleB, rubbleA, smoothstep(0.2, 0.8, fine));
        rubbleCol = mix(rubbleCol, vec3(0.32, 0.245, 0.22), smoothstep(0.78, 0.96, fine) * 0.5);
        rubbleCol *= 0.82 + 0.3 * smoothstep(0.2, 0.8, mid);

        vec3 albedo = sandCol * sandW + siltCol * siltW + rockCol * rockW + rubbleCol * rubbleW;
        albedo *= vColor;

        // Drift lines of dark organic detritus break up the sediment flats.
        float drift = smoothstep(0.58, 0.86, fbm3(p * 0.16 + vec2(-4.0, 2.0)));
        albedo = mix(albedo, vec3(0.075, 0.072, 0.052), drift * 0.38);
        // Gravel speckle near the camera.
        float pebble = smoothstep(0.80, 0.96, vnoise(p * 6.5 + fine * 2.0));
        albedo = mix(albedo, vec3(0.07, 0.068, 0.055), pebble * 0.45 * rubbleW * exp(-dist / 40.0));

        // Near-field grain and shell hash: without it the sediment is a flat
        // mint sheet under the caustics.
        float grainFade = exp(-dist / 55.0);
        float grain = vnoise(p * 3.7 + mid * 3.0);
        albedo *= 1.0 - (0.20 * grain + 0.10 * vnoise(p * 11.0 + 7.0)) * grainFade;
        float shells = smoothstep(0.86, 0.97, vnoise(p * 9.0 + 31.0)) * smoothstep(0.3, 0.9, sandW) * grainFade;
        albedo = mix(albedo, vec3(0.48, 0.46, 0.40), shells * 0.55);

        // --- bacterial mats and mineral crusts around the vent field
        float vent = smoothstep(0.08, 0.8, vVent);
        float matPatch = vent * smoothstep(0.32, 0.68, mid + 0.18);
        vec3 matCol = mix(vec3(0.055, 0.068, 0.035), vec3(0.27, 0.28, 0.22), smoothstep(0.55, 0.9, fine));
        albedo = mix(albedo, matCol, matPatch * 0.88);
        float crust = vent * smoothstep(0.66, 0.94, ridgeN(p * 0.9 + 4.0));
        albedo = mix(albedo, vec3(0.34, 0.33, 0.29), crust * 0.55);
        // pale mat veils
        albedo = mix(albedo, vec3(0.38, 0.375, 0.33), vent * smoothstep(0.82, 0.98, fine) * 0.35);

        // --- detail height & normals
        float sedW = clamp(sandW + siltW * 0.85 + rubbleW * 0.25, 0.0, 1.0);
        float ripAngle = 0.55 + (macro - 0.5) * 1.4;
        vec2 ripDir = vec2(cos(ripAngle), sin(ripAngle));
        float ripPhase = dot(p, ripDir) * 3.1 + fbm3(p * 0.055 + macro * 3.0) * 6.5;
        float rip = sin(ripPhase);
        float ripCos = cos(ripPhase);
        // A second, longer dune train gives the bottom readable relief at
        // 20-50 m instead of a flat green sheet.
        float dunePhase = dot(p, vec2(0.86, 0.51)) * 0.62 + fbm3(p * 0.022) * 4.2;
        float dune = sin(dunePhase);

        float detailH = rip * 0.075 * sedW;
        detailH += dune * 0.16 * sedW;
        detailH += (micro - 0.5) * 0.024 * sedW;
        detailH += (ridgeN(p * 0.85 + fine * 2.0) - 0.5) * 0.085 * rubbleW;
        detailH += (ridgeN(p * 0.42 + 3.7) - 0.5) * 0.12 * rockW;

        float detailFade = exp(-dist / 70.0);
        float amp = (0.9 + 0.55 * rockW) * detailFade * uDetail;

        vec3 dpx = dFdx(vWorld);
        vec3 dpy = dFdy(vWorld);
        float dhx = dFdx(detailH);
        float dhy = dFdy(detailH);
        float det = dpx.x * dpy.z - dpx.z * dpy.x;
        float gx = 0.0;
        float gz = 0.0;
        if (abs(det) > 1e-7) {
          gx = (dhx * dpy.z - dpx.z * dhy) / det;
          gz = (dpx.x * dhy - dhy * 0.0 - dhy * 0.0 - dhx * dpy.x) / det;
        }
        N = normalize(vec3(N.x - gx * amp, N.y, N.z - gz * amp));

        // a touch of ripple shading even where derivatives are unstable
        N.xz -= ripDir * ripCos * 0.075 * sedW * detailFade * uDetail;
        N.xz -= vec2(0.86, 0.51) * cos(dunePhase) * 0.07 * sedW * detailFade * uDetail;

        // --- lighting (matches the underwater light rig closely enough)
        float ndl = max(dot(N, uSunDir), 0.0);
        float sunDepth = exp(-depth / 48.0);
        vec3 sun = uSunColor * ndl * sunDepth * 0.46;
        vec3 ambient = mix(uScatter * 0.58, uWaterDeep * 1.9, clamp(depth / 330.0, 0.0, 1.0));
        ambient *= 0.58 + 0.42 * max(N.y, 0.0);
        ambient += uWaterShallow * 0.035 * exp(-depth / 55.0);

        // broad sediment albedo lift where the bottom faces the surface
        albedo *= 0.88 + 0.14 * N.y;
        vec3 col = albedo * (ambient + sun);
        // Fake the self-shadowing of the ripple train: an up-facing trough
        // under an overhead sun would otherwise read completely flat.
        float relief = clamp(0.5 + detailH * 2.4, 0.0, 1.0);
        col *= 0.55 + 0.75 * relief;
        // Steep faces fall away into the water column.
        col *= 0.62 + 0.52 * clamp(N.y, 0.0, 1.0);

        // --- caustics: only upward faces, only where sun reaches
        vec3 caus = caustic(p * 2.5 + macro * 0.6, uTime);
        float ci = causticIntensity(depth) * uCausticScale * smoothstep(0.12, 0.72, N.y);
        vec3 causTint = uSunColor * vec3(0.62, 0.88, 1.0);
        col += albedo * caus.x * causTint * ci * 0.45;

        // wet specular sheen on silt and polished rock
        vec3 H = normalize(V + uSunDir);
        float spec = pow(max(dot(N, H), 0.0), 46.0);
        col += uSunColor * spec * (0.035 + 0.05 * siltW) * sunDepth;

        // --- vessel floodlights (two virtual lamps on the bow)
        if (uFlood > 0.001) {
          vec3 fwd = normalize(uSubForward);
          vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
          vec3 lampDir = normalize(fwd - vec3(0.0, 0.52, 0.0));
          vec3 lampBase = uSubPos + fwd * 24.5;
          vec3 lp0 = lampBase + right * 2.3;
          vec3 lp1 = lampBase - right * 2.3;
          vec3 L0 = lp0 - vWorld;
          vec3 L1 = lp1 - vWorld;
          float d0 = dot(L0, L0);
          float d1 = dot(L1, L1);
          float c0 = smoothstep(0.78, 0.95, dot(normalize(-L0), lampDir));
          float c1 = smoothstep(0.78, 0.95, dot(normalize(-L1), lampDir));
          float a0 = uFlood * 120.0 / (1.0 + d0 * 0.36);
          float a1 = uFlood * 120.0 / (1.0 + d1 * 0.36);
          col += albedo * uFloodColor * (c0 * a0 + c1 * a1);
        }

        // --- shared water fog, identical to ocean and life
        col = waterFog(col, dist, vWorld);

        // tiny dither against banding in the deep
        col += (hash12(gl_FragCoord.xy) - 0.5) * (1.0 / 255.0);
        gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
      }
    `,
  });

  // ShaderMaterial has no built-in tone-mapping/colour-space output; the
  // renderer's output pass handles sRGB, but tone mapping must be applied for
  // consistency with the PBR landmarks. Set via the material hook.
  material.toneMapped = true;

  return { material, own };
}
