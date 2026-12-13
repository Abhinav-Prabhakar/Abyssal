import * as THREE from 'three';
import type { SharedUniforms } from '../core/contracts';

/**
 * Per-channel water absorption for PBR materials.
 *
 * The hand-written ocean/seabed/life shaders all call waterFog(), but anything
 * loaded as a MeshStandardMaterial (landmarks, rocks, the Blender hull) only
 * sees Three's grey FogExp2. Underwater that leaves warm sand and rust colours
 * floating in a teal void. This patch injects the same per-channel extinction
 * and in-scatter into the standard material, in linear space before tonemapping.
 *
 * Above the surface it is a no-op, so ordinary scene haze still applies.
 */
export function applyWaterAbsorption(
  root: THREE.Object3D,
  uniforms: SharedUniforms,
): void {
  const seen = new Set<string>();

  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      const standard = material as THREE.MeshStandardMaterial;
      if (!standard || !standard.isMeshStandardMaterial) continue;
      if (seen.has(standard.uuid)) continue;
      seen.add(standard.uuid);
      patchStandardMaterial(standard, uniforms);
    }
  });
}

function patchStandardMaterial(
  material: THREE.MeshStandardMaterial,
  uniforms: SharedUniforms,
): void {
  if (material.userData.__abyssWaterAbsorbed) return;
  material.userData.__abyssWaterAbsorbed = true;

  const previousCompile = material.onBeforeCompile?.bind(material);
  const previousKey = material.customProgramCacheKey?.bind(material);

  material.onBeforeCompile = (shader, renderer) => {
    previousCompile?.(shader, renderer);

    shader.uniforms.uAbyssUnder = uniforms.uUnderwater;
    shader.uniforms.uAbyssCamDepth = uniforms.uCameraDepth;
    shader.uniforms.uAbyssAbsorb = uniforms.uWaterAbsorb;
    shader.uniforms.uAbyssScatter = uniforms.uScatter;
    shader.uniforms.uAbyssDeep = uniforms.uWaterDeep;
    shader.uniforms.uAbyssFogDensity = uniforms.uFogDensity;

    shader.vertexShader = `varying vec3 vAbyssWorld;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      /* glsl */ `#include <begin_vertex>
      vAbyssWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
    );

    shader.fragmentShader = /* glsl */ `
      varying vec3 vAbyssWorld;
      uniform float uAbyssUnder;
      uniform float uAbyssCamDepth;
      uniform vec3 uAbyssAbsorb;
      uniform vec3 uAbyssScatter;
      uniform vec3 uAbyssDeep;
      uniform float uAbyssFogDensity;

      vec3 abyssWaterFog(vec3 color, float dist) {
        float d = max(uAbyssCamDepth, 0.0);
        vec3 sigma = uAbyssAbsorb * (0.85 + 0.45 * exp(-d / 55.0));
        vec3 trans = exp(-sigma * dist * (0.75 + uAbyssFogDensity * 12.0));
        float scatterAmount = 1.0 - exp(-dist * mix(0.006, 0.016, clamp(d / 450.0, 0.0, 1.0)));
        vec3 scatterCol = mix(uAbyssScatter * 0.52, uAbyssDeep * 0.95, clamp(d / 300.0, 0.0, 1.0));
        return color * trans + scatterCol * scatterAmount;
      }
      \n${shader.fragmentShader}`;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <tonemapping_fragment>',
      /* glsl */ `if (uAbyssUnder > 0.5) {
        float abyssDist = length(cameraPosition - vAbyssWorld);
        gl_FragColor.rgb = abyssWaterFog(gl_FragColor.rgb, abyssDist);
      }
      #include <tonemapping_fragment>`,
    );
  };

  material.customProgramCacheKey = () => {
    const base = previousKey ? previousKey() : '';
    return `${base}|abyss-water-v1`;
  };

  material.needsUpdate = true;
}
