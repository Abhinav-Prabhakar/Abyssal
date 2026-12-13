import * as THREE from 'three';
import type { QualitySettings } from './contracts';
import { PostFX } from '../fx/PostFX';

/** WebGL2 renderer, scene, camera and post pipeline. Owns resize + quality. */
export class Engine {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  post: PostFX;
  quality: QualitySettings;
  private container: HTMLElement;
  private width = 1280;
  private height = 800;

  constructor(container: HTMLElement, quality: QualitySettings) {
    this.container = container;
    this.quality = quality;

    const canvas = document.createElement('canvas');
    canvas.id = 'viewport';
    container.appendChild(canvas);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true,
      alpha: false,
      preserveDrawingBuffer: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.info.autoReset = false;
    this.renderer.setClearColor('#05080a', 1);

    this.width = Math.max(1, container.clientWidth);
    this.height = Math.max(1, container.clientHeight);
    const pr = Math.min(window.devicePixelRatio || 1, quality.pixelRatio) * quality.renderScale;
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(this.width, this.height, false);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(52, this.width / this.height, 0.08, 7000);
    this.camera.position.set(30, 10, -80);

    this.post = new PostFX(this.renderer, this.scene, this.camera, quality);

    window.addEventListener('resize', this.onResize);
    this.onResize();
  }

  private onResize = () => {
    this.width = Math.max(1, this.container.clientWidth);
    this.height = Math.max(1, this.container.clientHeight);
    const pr = Math.min(window.devicePixelRatio || 1, this.quality.pixelRatio) * this.quality.renderScale;
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.post.setSize(this.width, this.height);
  };

  applyQuality(q: QualitySettings) {
    this.quality = q;
    const pr = Math.min(window.devicePixelRatio || 1, q.pixelRatio) * q.renderScale;
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(this.width, this.height, false);
    this.post.setQuality(q);
    this.onResize();
  }

  setUnderwater(underwater: boolean, depth: number) {
    this.post.setUnderwater(underwater, depth);
  }

  render(dt: number) {
    this.renderer.info.reset();
    this.post.render(dt);
  }

  get fpsHeight() {
    return this.height;
  }

  dispose() {
    window.removeEventListener('resize', this.onResize);
    this.renderer.dispose();
  }
}
