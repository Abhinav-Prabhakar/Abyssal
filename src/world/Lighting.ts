import * as THREE from 'three';
import type { SharedUniforms } from '../core/contracts';
import { SUN_DIRECTION } from '../core/uniforms';
import { waveHeight } from '../world/waves';

const ANTI_SUN = SUN_DIRECTION.clone().negate().setY(0.62).normalize();

/**
 * Light entering the water is refracted toward the vertical: at 20 m the
 * directional key is effectively overhead, not at the 11-degree dawn angle.
 * Shading the seabed with the raw solar direction makes the whole shelf read
 * as if it were in shadow.
 */
const UNDERWATER_SUN = new THREE.Vector3(-0.3, 1.0, -0.42).normalize();

/**
 * Exterior light rig. One sun with a shadow cascade that follows the boat
 * above water; underwater the sun becomes a cool depth-filtered key with no
 * shadow map. Interior lights are owned by the interior module.
 */
export class Lighting {
  sun: THREE.DirectionalLight;
  fill: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  ambient: THREE.AmbientLight;
  target = new THREE.Object3D();
  private uniforms: SharedUniforms;
  private interior = false;

  setInterior(interior: boolean) {
    this.interior = interior;
  }

  constructor(scene: THREE.Scene, uniforms: SharedUniforms, envMap: THREE.Texture | null) {
    this.uniforms = uniforms;
    this.sun = new THREE.DirectionalLight('#ffd7a0', 3.1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 260;
    this.sun.shadow.camera.left = -46;
    this.sun.shadow.camera.right = 46;
    this.sun.shadow.camera.top = 46;
    this.sun.shadow.camera.bottom = -46;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.035;
    this.sun.shadow.radius = 3;
    this.target.position.set(0, 0, 0);
    scene.add(this.sun, this.target, this.sun.target);
    this.sun.target = this.target;

    // The boat is often backlit at dawn; a soft anti-solar fill keeps the hull
    // readable without a second shadow map.
    this.fill = new THREE.DirectionalLight('#9db6c4', 0.52);
    this.fill.castShadow = false;
    this.fill.position.set(42, 19, 88);
    this.fill.target = this.target;
    scene.add(this.fill);

    this.hemi = new THREE.HemisphereLight('#a7c6d4', '#172023', 0.55);
    scene.add(this.hemi);

    this.ambient = new THREE.AmbientLight('#5f7f8a', 0.18);
    scene.add(this.ambient);

    if (envMap) scene.environment = envMap;
    scene.environmentIntensity = 0.75;
  }

  update(subPosition: THREE.Vector3, underwater: boolean, time: number) {
    this.target.position.copy(subPosition);
    this.sun.position.copy(subPosition).addScaledVector(SUN_DIRECTION, 150);
    this.sun.target.updateMatrixWorld();
    this.fill.position.copy(subPosition).addScaledVector(ANTI_SUN, 120);
    this.fill.target.updateMatrixWorld();

    if (underwater) {
      // below the surface: no shadow map, cold key that fades with depth
      const depth = Math.max(0, -subPosition.y);
      const fade = Math.exp(-depth / 260);
      this.sun.intensity = 1.0 + 1.1 * fade;
      this.sun.color.setRGB(0.42, 0.68, 0.78);
      this.sun.castShadow = false;
      this.hemi.color.setRGB(0.1, 0.28, 0.34);
      this.hemi.groundColor.setRGB(0.008, 0.022, 0.026);
      this.hemi.intensity = 0.8 + 0.35 * fade;
      this.ambient.intensity = 0.26;
      this.ambient.color.setRGB(0.14, 0.27, 0.31);
      this.fill.intensity = 0.85 + 0.25 * fade;
      this.fill.color.setRGB(0.42, 0.62, 0.68);
    } else {
      this.sun.intensity = 3.15;
      this.sun.color.setRGB(1.0, 0.84, 0.63);
      this.sun.castShadow = true;
      this.hemi.color.setRGB(0.5, 0.72, 0.83);
      this.hemi.groundColor.setRGB(0.05, 0.075, 0.08);
      this.hemi.intensity = 0.62;
      this.ambient.intensity = 0.16;
      this.ambient.color.setRGB(0.45, 0.58, 0.62);
      this.fill.intensity = 0.52;
      this.fill.color.set('#9db6c4');
    }
    // gentle sun shimmer above the surface
    if (!underwater) {
      const h = waveHeight(subPosition.x, subPosition.z, time, 1);
      this.sun.position.y += h * 0.2;
    }
    // Inside the pressure hull the exterior rig must not blow out the warm
    // practicals. The dimmed rig still provides a whisper of shape to metal.
    if (this.interior) {
      this.sun.intensity *= 0.035;
      this.hemi.intensity *= 0.05;
      this.ambient.intensity *= 0.08;
      this.fill.intensity *= 0.05;
    }
    this.uniforms.uSunDir.value.copy(underwater ? UNDERWATER_SUN : SUN_DIRECTION);
  }
}
