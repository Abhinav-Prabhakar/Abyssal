import * as THREE from 'three';

/**
 * Runtime surface detail for the Blender exterior.
 *
 * The GLB uses flat Principled materials with no textures (deliberately, so the
 * download stays small and Blender builds stay fast). At close range that reads
 * as plastic. This patch adds procedural anechoic-tile seams, paint mottling,
 * rust streaks and a waterline algae film directly in the standard material,
 * using world position so the pattern is continuous across every mesh.
 */
const NOISE_GLSL = /* glsl */ `
  varying vec3 vHullWorld;
  float hullHash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float hullNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hullHash(i), hullHash(i + vec2(1.0, 0.0)), f.x),
               mix(hullHash(i + vec2(0.0, 1.0)), hullHash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float hullFbm(vec2 p) {
    float v = 0.0;
    float a = 0.55;
    for (int i = 0; i < 3; i++) {
      v += a * hullNoise(p);
      p = p * 2.03 + 17.1;
      a *= 0.5;
    }
    return v;
  }
`;

const VERTEX_PATCH = /* glsl */ `
  #include <begin_vertex>
  vHullWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
`;

function patchAnechoic(material: THREE.MeshStandardMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `varying vec3 vHullWorld;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      VERTEX_PATCH,
    );
    shader.fragmentShader = `${NOISE_GLSL}\n${shader.fragmentShader}`;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      /* glsl */ `#include <color_fragment>
      {
        vec3 wp = vHullWorld;
        float n1 = hullFbm(wp.xz * 1.7 + wp.y * 0.42);
        float broad = hullFbm(wp.xz * 0.22 + wp.y * 0.07);
        float n2 = hullNoise(wp.xy * 4.7 + wp.z * 1.9);
        // 0.24 m tile grid; grout lines read as individual anechoic tiles.
        vec2 tile = fract(wp.xz * 4.166 + vec2(wp.y * 0.12));
        float edge = min(min(tile.x, 1.0 - tile.x), min(tile.y, 1.0 - tile.y));
        float seam = smoothstep(0.015, 0.07, edge);
        diffuseColor.rgb *= 0.76 + 0.32 * n1;
        diffuseColor.rgb *= 0.82 + 0.30 * broad;
        diffuseColor.rgb *= mix(0.42, 1.0, seam);
        // circumferential welds every 3.2 m, longitudinal every 5.5 m
        float weldH = abs(fract(wp.y / 3.2 + 0.5) - 0.5);
        float weldV = abs(fract((wp.z + wp.x * 0.35) / 5.5 + 0.5) - 0.5);
        float weld = smoothstep(0.012, 0.0, weldH) + smoothstep(0.006, 0.0, weldV);
        diffuseColor.rgb *= 1.0 - clamp(weld, 0.0, 1.0) * 0.32;
        // marine growth: a soft film that lives near the waterline
        float algae = smoothstep(2.5, -0.3, wp.y) * smoothstep(-3.2, -0.6, wp.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.052, 0.078, 0.042), algae * 0.52);
        // rust bleeding down from the casing and fittings
        float rustStreak = smoothstep(0.68, 0.95, hullNoise(vec2((wp.x + wp.z) * 1.4, wp.y * 0.09)));
        float rustBand = smoothstep(4.2, 1.0, wp.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.12, 0.06, 0.032), rustStreak * rustBand * 0.4);
        // chipped / replaced panels, a little warmer
        float panelPatch = smoothstep(0.73, 0.86, hullNoise(wp.xz * 0.33 + 9.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.105, 0.11, 0.112), panelPatch * 0.35);
      }`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      /* glsl */ `#include <roughnessmap_fragment>
      {
        float rn = hullNoise(vHullWorld.xz * 3.1 + vHullWorld.y * 1.4);
        roughnessFactor = clamp(roughnessFactor * (0.82 + 0.34 * rn), 0.08, 1.0);
        float wet = smoothstep(1.2, -0.5, vHullWorld.y) * smoothstep(-2.8, -0.4, vHullWorld.y);
        roughnessFactor = mix(roughnessFactor, 0.34, wet * 0.7);
      }`,
    );
  };
  material.customProgramCacheKey = () => 'abyssal-anechoic-v1';
}

function patchPaint(material: THREE.MeshStandardMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `varying vec3 vHullWorld;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      VERTEX_PATCH,
    );
    shader.fragmentShader = `${NOISE_GLSL}\n${shader.fragmentShader}`;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      /* glsl */ `#include <color_fragment>
      {
        vec3 wp = vHullWorld;
        float grime = hullFbm(wp.xz * 0.75 + wp.y * 0.21);
        float streak = hullNoise(vec2(wp.x * 5.2 + wp.z * 5.2, wp.y * 0.42));
        float rust = smoothstep(0.56, 0.92, streak) * smoothstep(7.0, -1.0, wp.y);
        diffuseColor.rgb *= 0.86 + 0.25 * grime;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.19, 0.085, 0.035), rust * 0.55);
        // sun-bleached upper works
        diffuseColor.rgb *= mix(1.0, 1.1, smoothstep(6.0, 10.0, wp.y));
      }`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      /* glsl */ `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor * (0.85 + 0.28 * hullNoise(vHullWorld.xz * 1.9)), 0.1, 1.0);
      `,
    );
  };
  material.customProgramCacheKey = () => 'abyssal-paint-v1';
}

export function applyExteriorDetail(model: THREE.Object3D): void {
  const seen = new Set<string>();
  model.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      const standard = material as THREE.MeshStandardMaterial;
      if (!standard.isMeshStandardMaterial || seen.has(standard.uuid)) continue;
      seen.add(standard.uuid);
      if (standard.name === 'hull_anechoic') patchAnechoic(standard);
      else if (standard.name === 'hull_paint') patchPaint(standard);
      standard.needsUpdate = true;
    }
  });
}
