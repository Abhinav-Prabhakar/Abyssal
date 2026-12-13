import * as THREE from 'three';
import type { SharedUniforms } from '../core/contracts';
import { fbm2 } from '../core/MathUtil';
import { WATER_COMMON_GLSL } from '../core/uniforms';

/**
 * Temporary seabed used until the authored terrain module lands. Gives the
 * water something to caustic-onto and the boat something to hover over.
 */
export class SeabedPlaceholder {
  meshes: THREE.Mesh[] = [];
  group = new THREE.Group();
  private uniforms: SharedUniforms;
  private baseHeight = -42;

  constructor(uniforms: SharedUniforms) {
    this.uniforms = uniforms;
    const size = 3600;
    const segments = 220;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = this.heightAt(x, z);
      pos.setY(i, h);
    }
    geo.computeVertexNormals();

    const mat = new THREE.ShaderMaterial({
      uniforms: {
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
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorld;
        varying vec3 vNormalW;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          vWorld = w.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * w;
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        ${WATER_COMMON_GLSL}
        varying vec3 vWorld;
        varying vec3 vNormalW;

        void main() {
          vec3 N = normalize(vNormalW);
          vec3 V = normalize(cameraPosition - vWorld);
          float dist = length(cameraPosition - vWorld);
          float slope = 1.0 - N.y;
          float grain = fbm(vWorld.xz * 0.11);
          float grain2 = fbm(vWorld.xz * 0.9 + 31.0);

          vec3 sand = vec3(0.27, 0.245, 0.195);
          vec3 silt = vec3(0.16, 0.15, 0.125);
          vec3 rock = vec3(0.10, 0.105, 0.10);
          vec3 col = mix(sand, silt, smoothstep(0.35, 0.75, grain));
          col = mix(col, rock, smoothstep(0.12, 0.42, slope) * 0.85);
          col *= 0.82 + 0.32 * grain2;

          // damp ripples catch the light
          float ripple = sin(vWorld.x * 1.3 + fbm(vWorld.xz * 0.18) * 8.0)
                       * sin(vWorld.z * 1.1 + fbm(vWorld.xz * 0.15 + 9.0) * 7.0);
          N = normalize(N + vec3(ripple * 0.035, 0.0, ripple * 0.035));

          float sunDiff = max(dot(N, uSunDir), 0.0);
          float depthHere = -vWorld.y;
          vec3 sun = uSunColor * sunDiff * 0.24 * exp(-depthHere / 55.0);
          vec3 ambient = uScatter * 0.30 + uWaterDeep * 0.22;

          float caus = 0.0;
          if (uUnderwater > 0.5) {
            vec3 c = caustic(vWorld.xz * 1.4, uTime);
            caus = c.x * causticIntensity(depthHere) * max(dot(N, uSunDir), 0.0);
          }
          vec3 colLit = col * (ambient + sun) + col * caus * uSunColor * 0.55;

          // fine sparkle from suspended mica
          float sparkle = step(0.996, fbm(vWorld.xz * 14.0 + uTime * 0.03));
          colLit += sparkle * uSunColor * 0.03 * exp(-depthHere / 30.0);

          float fog = 1.0 - exp(-pow(max(dist - 1.0, 0.0) * 0.018, 1.35));
          vec3 fogColor = mix(uScatter, uWaterDeep, clamp(uCameraDepth / 260.0, 0.0, 1.0));
          colLit = mix(colLit, fogColor, fog);
          gl_FragColor = vec4(colLit, 1.0);
        }
      `,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.name = 'SeabedPlaceholder';
    this.group.add(mesh);
    this.meshes.push(mesh);
  }

  heightAt(x: number, z: number): number {
    const broad = (fbm2(x * 0.0025, z * 0.0025, 4, 17) - 0.5) * 22;
    const dunes = (fbm2(x * 0.012, z * 0.012, 3, 41) - 0.5) * 4;
    const ripple = Math.sin(x * 0.08 + z * 0.05) * 0.35;
    return this.baseHeight + broad + dunes + ripple;
  }

  update() {
    // static
  }
}
