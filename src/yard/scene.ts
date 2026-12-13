import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Analysis } from '../design/analysis';
import type { Design, LiveryId, ViewId } from '../design/types';
import { mountHeight } from '../design/analysis/mass';

const TAU = Math.PI * 2;
const SUN_DIR = new THREE.Vector3(-0.52, 0.2, -0.83).normalize();

interface Livery {
  upper: string;
  lower: string;
  stripe: string;
  accent: string;
}

const LIVERIES: Record<LiveryId, Livery> = {
  survey: { upper: '#e3dcc9', lower: '#2f4c4b', stripe: '#d9a441', accent: '#b4432f' },
  navy: { upper: '#6f7c7d', lower: '#222a2c', stripe: '#c9a25a', accent: '#8b3f34' },
  rescue: { upper: '#d9782f', lower: '#262b2b', stripe: '#efe5cb', accent: '#f2b23c' },
  scientific: { upper: '#d8d2c2', lower: '#2d5a57', stripe: '#b4432f', accent: '#7fb58a' },
};

function hash(n: number): number {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

function makeWaterNormal(): THREE.Texture {
  const S = 256;
  const height = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = (x / S) * TAU;
      const v = (y / S) * TAU;
      height[y * S + x] =
        Math.sin(u * 3 + Math.sin(v * 2) * 2) * 0.5 +
        Math.sin(v * 5 + Math.cos(u * 3) * 1.5) * 0.3 +
        Math.sin((u + v) * 8) * 0.12 +
        (hash(x * 12.9898 + y * 78.233) - 0.5) * 0.09;
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const l = height[y * S + ((x - 1 + S) % S)]!;
      const r = height[y * S + ((x + 1) % S)]!;
      const d = height[((y - 1 + S) % S) * S + x]!;
      const u = height[((y + 1) % S) * S + x]!;
      const nx = (l - r) * 1.6;
      const ny = (d - u) * 1.6;
      const nz = 1;
      const len = Math.hypot(nx, ny, nz);
      const i = (y * S + x) * 4;
      img.data[i] = ((nx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((nz / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(56, 56);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeSand(): THREE.Texture {
  const S = 512;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#6d5b43';
  ctx.fillRect(0, 0, S, S);
  const img = ctx.getImageData(0, 0, S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const ripple = Math.sin((x / S) * TAU * 11 + Math.sin((y / S) * TAU * 3) * 1.7) * 7;
      const n = (hash(x * 1.37 + y * 4.91) - 0.5) * 22;
      img.data[i] = Math.min(255, Math.max(0, img.data[i]! + ripple + n));
      img.data[i + 1] = Math.min(255, Math.max(0, img.data[i + 1]! + ripple * 0.8 + n));
      img.data[i + 2] = Math.min(255, Math.max(0, img.data[i + 2]! + ripple * 0.5 + n * 0.8));
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function skyMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color('#16292e') },
      uHorizon: { value: new THREE.Color('#d8b98e') },
      uBelow: { value: new THREE.Color('#0b1517') },
      uSun: { value: SUN_DIR.clone() },
      uSunColor: { value: new THREE.Color('#ffd8a2') },
    },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 uTop, uHorizon, uBelow, uSun, uSunColor;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col;
        if (h < 0.0) {
          col = mix(uHorizon, uBelow, smoothstep(0.0, -0.18, h));
        } else {
          col = mix(uHorizon, uTop, smoothstep(0.0, 0.55, pow(h, 0.72)));
        }
        float sd = max(dot(d, normalize(uSun)), 0.0);
        float disc = pow(sd, 900.0) * 2.2;
        float halo = pow(sd, 18.0) * 0.30;
        col += uSunColor * (disc + halo) * mix(1.0, 0.35, smoothstep(0.0, 0.35, h));
        float band = exp(-abs(h) * 28.0) * 0.16;
        col += uSunColor * band;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
}

function labelTexture(title: string, subtitle: string, accent: string): { tex: THREE.Texture; aspect: number } {
  const W = 640;
  const H = 150;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(9,13,14,0.72)';
  ctx.beginPath();
  ctx.roundRect(1, 1, W - 2, H - 2, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(233,228,215,0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.fillRect(22, 28, 4, 92);
  ctx.fillStyle = '#e9e4d7';
  ctx.font = '500 34px "Instrument Sans Variable", "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(title.length > 24 ? `${title.slice(0, 23)}…` : title, 44, 62);
  ctx.fillStyle = 'rgba(233,228,215,0.62)';
  ctx.font = '400 22px "JetBrains Mono Variable", "SFMono-Regular", Menlo, monospace';
  ctx.fillText(subtitle, 44, 102);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, aspect: W / H };
}

function applyUnderwaterTint(mat: THREE.MeshPhysicalMaterial) {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = `varying vec3 vYardWorld;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n vYardWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;',
    );
    shader.fragmentShader = `varying vec3 vYardWorld;\n${shader.fragmentShader}`.replace(
      '#include <dithering_fragment>',
      `#include <dithering_fragment>
       float yardSub = clamp((-vYardWorld.y) / 0.62, 0.0, 1.0);
       gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.035, 0.135, 0.14), yardSub * 0.66);`,
    );
  };
  mat.customProgramCacheKey = () => 'yard-underwater';
}

function makeWaterRing(): THREE.Texture {
  const W = 604;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const r = H / 2;
  const capsule = () => {
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(W - r, 0);
    ctx.arc(W - r, r, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(r, H);
    ctx.arc(r, r, r, Math.PI / 2, Math.PI * 1.5);
    ctx.closePath();
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const strokes: Array<[number, number, string]> = [
    [16, 0.12, 'rgba(196,230,222,1)'],
    [9, 0.2, 'rgba(208,238,230,1)'],
    [3.4, 0.38, 'rgba(230,248,242,1)'],
  ];
  for (const [width, alpha, color] of strokes) {
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    capsule();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

interface ComponentProxy {
  group: THREE.Group;
  base: THREE.Vector3;
  offset: THREE.Vector3;
  line: THREE.Line;
  lineMat: THREE.LineBasicMaterial;
}

interface Callout {
  el: HTMLDivElement;
  proxy: ComponentProxy;
  sx: number;
  sy: number;
  side: 'left' | 'right';
}

export class YardScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private raf = 0;
  private ro: ResizeObserver;
  private disposed = false;

  private sky: THREE.Mesh;
  private water: THREE.Mesh;
  private waterNormal: THREE.Texture;
  private waterline: THREE.Mesh;
  private seabed: THREE.Mesh;
  private grid: THREE.GridHelper;
  private rocks: THREE.Group;
  private kelp: THREE.Group;
  private sun: THREE.DirectionalLight;

  private boat = new THREE.Group();
  private hullGroup = new THREE.Group();
  private detailGroup = new THREE.Group();
  private payloadGroup = new THREE.Group();
  private explodedGroup = new THREE.Group();
  private leaderGroup = new THREE.Group();
  private calloutLayer: HTMLDivElement;
  private calloutSvg: SVGSVGElement;
  private callouts: Callout[] = [];

  private proxies: ComponentProxy[] = [];
  private prop: THREE.Object3D | null = null;
  private beaconMats: THREE.MeshStandardMaterial[] = [];
  private sailDepth = 0.4;

  private boatY = 0;
  private boatYTarget = 0;
  private diveHold = false;
  private diveDepth = 0;
  private pitch = 0;
  private pitchTarget = 0;
  private bob = 0;
  private explode = 0;
  private explodeTarget = 0;
  private time = 0;
  private view: ViewId = '3d';

  private theta = 0.62;
  private phi = 1.13;
  private dist = 9;
  private distTarget = 9;
  private targetY = 0;
  private targetYNow = 0;
  private dragging = false;
  private lastX = 0;
  private lastY = 0;
  private lastPointer = new Map<number, { x: number; y: number }>();
  private pinchStart = 0;
  private pinchDist = 0;
  private userTurned = false;

  private designSig = '';
  private hullSig = '';
  private analysis: Analysis | null = null;
  private boatLength = 3.4;
  private boatDia = 0.8;
  private hullOutline: THREE.LineSegments | null = null;

  onFrame?: (ms: number) => void;

  constructor(container: HTMLElement) {
    this.container = container;
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.className = 'yard-canvas';
    container.appendChild(this.renderer.domElement);

    this.calloutLayer = document.createElement('div');
    this.calloutLayer.className = 'callout-layer';
    this.calloutLayer.innerHTML = '<svg class="callout-lines" aria-hidden="true"></svg>';
    this.calloutSvg = this.calloutLayer.querySelector('svg')!;
    container.appendChild(this.calloutLayer);

    this.camera = new THREE.PerspectiveCamera(34, w / h, 0.05, 260);
    this.scene.fog = new THREE.FogExp2(0x223436, 0.01);

    this.sky = new THREE.Mesh(new THREE.SphereGeometry(180, 40, 24), skyMaterial());
    this.sky.renderOrder = -10;
    this.scene.add(this.sky);

    this.scene.environment = this.bakeEnvironment();
    this.scene.environmentIntensity = 0.72;

    const hemi = new THREE.HemisphereLight(0xc8ddd8, 0x2b2419, 1.05);
    this.scene.add(hemi);
    this.sun = new THREE.DirectionalLight(0xffd9ae, 3.4);
    this.sun.position.copy(SUN_DIR).multiplyScalar(26);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -14;
    this.sun.shadow.camera.right = 14;
    this.sun.shadow.camera.top = 14;
    this.sun.shadow.camera.bottom = -14;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 70;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun);

    const fill = new THREE.DirectionalLight(0x8fb7c2, 1.3);
    fill.position.set(12, 7, 10);
    this.scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffb779, 1.2);
    rim.position.set(-14, 4, 12);
    this.scene.add(rim);

    const sandTex = makeSand();
    this.seabed = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240, 1, 1),
      new THREE.MeshStandardMaterial({ map: sandTex, color: 0xbcb191, roughness: 0.97, metalness: 0 }),
    );
    this.seabed.rotation.x = -Math.PI / 2;
    this.seabed.position.y = -5.2;
    this.seabed.receiveShadow = true;
    this.scene.add(this.seabed);

    this.waterNormal = makeWaterNormal();
    this.water = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240, 1, 1),
      new THREE.MeshPhysicalMaterial({
        color: 0x2b6f6e,
        roughness: 0.08,
        metalness: 0.0,
        transparent: true,
        opacity: 0.6,
        envMapIntensity: 1.15,
        clearcoat: 0.6,
        clearcoatRoughness: 0.05,
        normalMap: this.waterNormal,
        normalScale: new THREE.Vector2(0.2, 0.2),
        side: THREE.DoubleSide,
      }),
    );
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.y = 0;
    this.scene.add(this.water);

    this.waterline = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: makeWaterRing(),
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.waterline.rotation.x = -Math.PI / 2;
    this.waterline.position.y = 0.012;
    this.waterline.renderOrder = 3;
    this.scene.add(this.waterline);

    this.grid = new THREE.GridHelper(44, 88, 0x405454, 0x223030);
    this.grid.position.y = -1.6;
    this.grid.visible = false;
    this.scene.add(this.grid);

    this.rocks = this.makeRocks();
    this.scene.add(this.rocks);
    this.kelp = this.makeKelp();
    this.scene.add(this.kelp);

    this.boat.add(this.hullGroup, this.detailGroup, this.payloadGroup);
    this.scene.add(this.boat, this.explodedGroup, this.leaderGroup);
    this.explodedGroup.visible = false;
    this.leaderGroup.visible = false;

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.bindPointer();

    this.theta = 0.66;
    this.phi = 1.02;
    this.animate();
  }

  private bakeEnvironment(): THREE.Texture {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 20), skyMaterial());
    envScene.add(sky);
    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe0b0 }),
    );
    sunMesh.position.copy(SUN_DIR).multiplyScalar(42);
    envScene.add(sunMesh);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 120),
      new THREE.MeshBasicMaterial({ color: 0x3d3528 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -7;
    envScene.add(floor);
    const rt = pmrem.fromScene(envScene, 0.03, 0.1, 120);
    pmrem.dispose();
    sky.geometry.dispose();
    (sky.material as THREE.Material).dispose();
    sunMesh.geometry.dispose();
    (sunMesh.material as THREE.Material).dispose();
    floor.geometry.dispose();
    (floor.material as THREE.Material).dispose();
    return rt.texture;
  }

  private makeRocks(): THREE.Group {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x3d433c, roughness: 0.95, metalness: 0 });
    for (let i = 0; i < 18; i++) {
      const r = 0.35 + hash(i * 3.1) * 1.4;
      const geo = new THREE.IcosahedronGeometry(r, 1);
      const rock = new THREE.Mesh(geo, mat);
      const a = hash(i * 7.7) * TAU;
      const d = 18 + hash(i * 5.3) * 30;
      rock.position.set(Math.cos(a) * d, -5.2 + r * 0.35, Math.sin(a) * d);
      rock.scale.set(1 + hash(i) * 0.8, 0.55 + hash(i * 2) * 0.3, 1 + hash(i * 4) * 0.6);
      rock.rotation.set(hash(i * 9) * 0.4, hash(i * 11) * TAU, hash(i * 13) * 0.3);
      rock.castShadow = false;
      rock.receiveShadow = true;
      group.add(rock);
    }
    return group;
  }

  private makeKelp(): THREE.Group {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: 0x3b5d43, roughness: 0.9, metalness: 0, side: THREE.DoubleSide,
      transparent: true, opacity: 0.82,
    });
    for (let i = 0; i < 16; i++) {
      const a = hash(i * 3.9) * TAU;
      const d = 16 + hash(i * 8.1) * 28;
      const base = new THREE.Group();
      base.position.set(Math.cos(a) * d, -5.1, Math.sin(a) * d);
      const blades = 2 + Math.floor(hash(i * 2.2) * 3);
      for (let b = 0; b < blades; b++) {
        const h = 2.2 + hash(i * 5 + b) * 4;
        const geo = new THREE.PlaneGeometry(0.12, h, 1, 8);
        const pos = geo.attributes.position as THREE.BufferAttribute;
        for (let v = 0; v < pos.count; v++) {
          const y = pos.getY(v);
          const t = (y + h / 2) / h;
          pos.setZ(v, Math.sin(t * 5 + b * 1.3 + i) * 0.12 * t);
          pos.setX(v, pos.getX(v) * (1 - t * 0.35));
        }
        geo.computeVertexNormals();
        const blade = new THREE.Mesh(geo, mat);
        blade.position.set((b - blades / 2) * 0.14, h / 2, 0);
        blade.rotation.y = hash(i + b) * 1.2;
        base.add(blade);
      }
      group.add(base);
    }
    return group;
  }

  private bindPointer() {
    const el = this.renderer.domElement;
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.userTurned = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.lastPointer.set(e.pointerId, { x: e.clientX, y: e.clientY });
      el.setPointerCapture(e.pointerId);
      if (this.lastPointer.size === 2) {
        const pts = [...this.lastPointer.values()];
        this.pinchStart = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
        this.pinchDist = this.distTarget;
      }
    });
    el.addEventListener('pointermove', (e) => {
      this.lastPointer.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!this.dragging) return;
      if (this.lastPointer.size === 2) {
        const pts = [...this.lastPointer.values()];
        const d = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
        if (this.pinchStart > 0) {
          this.distTarget = THREE.MathUtils.clamp(this.pinchDist * (this.pinchStart / Math.max(1, d)), 2.2, 60);
        }
        return;
      }
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.theta -= dx * 0.006;
      this.phi = THREE.MathUtils.clamp(this.phi - dy * 0.005, 0.28, 1.47);
    });
    const release = (e: PointerEvent) => {
      this.lastPointer.delete(e.pointerId);
      if (this.lastPointer.size === 0) this.dragging = false;
      this.pinchStart = 0;
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.userTurned = true;
      this.distTarget = THREE.MathUtils.clamp(this.distTarget * (1 + e.deltaY * 0.0012), 2.2, 60);
    }, { passive: false });
    el.addEventListener('dblclick', () => this.resetCamera());
  }

  private resetCamera() {
    this.theta = 0.66;
    this.phi = 1.02;
    this.distTarget = this.fitDistance();
    this.userTurned = false;
  }

  private resize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private fitDistance(): number {
    const L = this.boatLength;
    const D = this.boatDia;
    return THREE.MathUtils.clamp(Math.max(L * 2.05 + D * 1.4, D * 5.8), 4.8, 36);
  }

  setDiveActive(active: boolean) {
    this.diveHold = active;
    if (!active) this.diveDepth = 0;
  }

  setDiveDepth(depth: number) {
    this.diveDepth = Math.max(0, depth);
  }

  setView(view: ViewId) {
    if (this.view === view) return;
    this.view = view;
    const exploded = view === 'exploded';
    this.explodeTarget = exploded ? 1 : 0;
    this.water.visible = !exploded;
    this.waterline.visible = !exploded;
    this.seabed.visible = !exploded;
    this.rocks.visible = !exploded;
    this.kelp.visible = !exploded;
    this.grid.visible = exploded;
    this.explodedGroup.visible = exploded;
    this.leaderGroup.visible = exploded;
    this.scene.fog = exploded
      ? new THREE.FogExp2(0x0a1011, 0.022)
      : new THREE.FogExp2(0x223436, 0.013);
    (this.sky.material as THREE.ShaderMaterial).uniforms.uTop!.value.set(exploded ? '#0c1416' : '#16292e');
    (this.sky.material as THREE.ShaderMaterial).uniforms.uHorizon!.value.set(exploded ? '#1c2b2c' : '#d8b98e');
    this.sun.intensity = exploded ? 2.0 : 3.4;
    if (exploded) {
      this.theta = 0.82;
      this.phi = 1.05;
      this.distTarget = Math.max(this.boatLength * 2.0 + 4, 8);
    } else {
      this.distTarget = this.fitDistance();
    }
  }

  setAnalysis(a: Analysis) {
    this.analysis = a;
    const d = a.design;
    const hullSig = [
      d.hull.form, d.hull.length, d.hull.diameter, d.hull.noseTaper, d.hull.tailTaper,
      d.hull.noseFullness, d.hull.boxiness, d.material.id, d.material.thickness,
      d.livery.palette, d.livery.finish, d.name, d.hullNumber, d.livery.showName,
    ].join('|');
    const detailSig = [
      hullSig, d.crew.count, d.energy.motorId, d.energy.propId, d.energy.blades,
      d.hotel.airL, d.hotel.skids, d.hotel.beacon, d.hotel.lights,
      d.payload.map((p) => p.defId + p.station + p.mount).join(','),
      d.ballast.tanks.map((t) => t.volumeL + ':' + t.station).join(','),
      d.trim.map((t) => t.massKg + ':' + t.mount + ':' + t.station).join(','),
    ].join('|');
    if (detailSig !== this.designSig) {
      this.designSig = detailSig;
      this.hullSig = hullSig;
      this.rebuildBoat(a);
    }

    this.boatLength = d.hull.length;
    this.boatDia = d.hull.diameter;
    this.waterline.scale.set(d.hull.length * 1.012, Math.max(0.55, d.hull.diameter * 1.12), 1);
    this.boatYTarget = d.hull.diameter / 2 - a.mass.waterline.draft;
    if (this.view === 'exploded') this.boatYTarget = 0;
    const trimPitch = THREE.MathUtils.clamp(
      (a.mass.trimKgM / Math.max(1, a.mass.allUpKg * d.hull.length)) * 0.7,
      -0.055, 0.055,
    );
    this.pitchTarget = this.view === 'exploded' ? 0 : trimPitch;
    this.distTarget = this.view === 'exploded'
      ? Math.max(d.hull.length * 1.72 + 3, 7)
      : this.fitDistance();
    this.targetY = this.view === 'exploded' ? d.hull.diameter * 0.85 : 0;
  }

  /* ------------------------------------------------------------- rebuild boat */

  private clearGroup(g: THREE.Group) {
    for (const child of [...g.children]) {
      child.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      g.remove(child);
    }
  }

  private rebuildBoat(a: Analysis) {
    this.clearGroup(this.hullGroup);
    this.clearGroup(this.detailGroup);
    this.clearGroup(this.payloadGroup);
    this.clearGroup(this.explodedGroup);
    this.clearGroup(this.leaderGroup);
    this.calloutLayer.querySelectorAll('.callout').forEach((el) => el.remove());
    this.callouts = [];
    this.proxies = [];
    this.prop = null;
    this.beaconMats = [];
    this.hullOutline = null;

    const d = a.design;
    const L = d.hull.length;
    const D = d.hull.diameter;
    const frame = d.hull.form === 'frame';
    this.boatLength = L;
    this.boatDia = D;
    this.sailDepth = D * 0.62;

    const liv = LIVERIES[d.livery.palette] ?? LIVERIES.survey;

    if (frame) {
      this.buildFrameHull(a, liv);
    } else {
      this.buildSmoothHull(a, liv);
    }
    this.buildDetails(a, liv, frame);
    this.buildPayload(a, liv);
    this.buildExploded(a, liv);
    if (this.view === 'exploded') {
      this.explodedGroup.visible = true;
      this.leaderGroup.visible = true;
    }
  }

  private hullMaterial(a: Analysis, vertexColors = true): THREE.MeshPhysicalMaterial {
    const d = a.design;
    const mat = (a.design.material.id === 'acrylic' ? 'acrylic' : d.material.id);
    const look: Record<string, { rough: number; metal: number; clear: number }> = {
      acrylic: { rough: 0.22, metal: 0.02, clear: 0.9 },
      aluminium: { rough: 0.34, metal: 0.7, clear: 0.35 },
      steel: { rough: 0.4, metal: 0.85, clear: 0.2 },
      composite: { rough: 0.4, metal: 0.05, clear: 0.65 },
    };
    const l = look[mat] ?? look.aluminium!;
    const worn = d.livery.finish === 'worn';
    const gloss = d.livery.finish === 'gloss';
    return new THREE.MeshPhysicalMaterial({
      vertexColors,
      roughness: THREE.MathUtils.clamp(l.rough + (worn ? 0.16 : 0) - (gloss ? 0.12 : 0), 0.08, 0.9),
      metalness: l.metal,
      clearcoat: gloss ? 1 : l.clear,
      clearcoatRoughness: worn ? 0.5 : 0.12,
      envMapIntensity: 0.95,
    });
  }

  private buildSmoothHull(a: Analysis, liv: Livery) {
    const stations = a.hull.stations;
    const D = a.design.hull.diameter;
    const ringN = 44;
    const verts: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    const upper = new THREE.Color(liv.upper);
    const lower = new THREE.Color(liv.lower);
    const stripe = new THREE.Color(liv.stripe);
    const paintLine = D * 0.30;
    const stripeHalf = Math.max(0.008, D * 0.012);

    const valid = stations.filter((st) => st.a > 1e-4);
    const ringStart: number[] = [];
    valid.forEach((st) => {
      ringStart.push(verts.length / 3);
      for (let k = 0; k < ringN; k++) {
        const ang = (k / ringN) * TAU;
        const sy = Math.sin(ang);
        const cz = Math.cos(ang);
        const y = st.a * Math.sign(sy) * Math.pow(Math.abs(sy), 2 / st.p);
        const z = st.b * Math.sign(cz) * Math.pow(Math.abs(cz), 2 / st.p);
        verts.push(st.x, y, z);
        const c = y < paintLine - stripeHalf
          ? lower
          : y < paintLine + stripeHalf
            ? stripe
            : upper;
        colors.push(c.r, c.g, c.b);
      }
    });
    for (let i = 0; i < valid.length - 1; i++) {
      const a0 = ringStart[i]!;
      const b0 = ringStart[i + 1]!;
      for (let k = 0; k < ringN; k++) {
        const k2 = (k + 1) % ringN;
        indices.push(a0 + k, b0 + k, b0 + k2);
        indices.push(a0 + k, b0 + k2, a0 + k2);
      }
    }
    // cap both tips
    const capFan = (ring: number, x: number, reverse: boolean) => {
      const center = verts.length / 3;
      verts.push(x, 0, 0);
      colors.push(upper.r, upper.g, upper.b);
      for (let k = 0; k < ringN; k++) {
        const k2 = (k + 1) % ringN;
        if (reverse) indices.push(center, ring + k2, ring + k);
        else indices.push(center, ring + k, ring + k2);
      }
    };
    capFan(ringStart[0]!, valid[0]!.x - 0.0001, true);
    capFan(ringStart[valid.length - 1]!, valid[valid.length - 1]!.x + 0.0001, false);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();

    const hullMat = this.hullMaterial(a);
    applyUnderwaterTint(hullMat);
    const hull = new THREE.Mesh(geo, hullMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    this.hullGroup.add(hull);

    // technical lines for the exploded view
    const lineVerts: number[] = [];
    const step = Math.max(2, Math.floor(valid.length / 14));
    const chosen = valid.filter((_, i) => i % step === 0);
    chosen.forEach((st) => {
      for (let k = 0; k < ringN; k++) {
        const a0 = (k / ringN) * TAU;
        const a1 = ((k + 1) / ringN) * TAU;
        const pt = (ang: number) => {
          const sy = Math.sin(ang);
          const cz = Math.cos(ang);
          return new THREE.Vector3(
            st.x,
            st.a * Math.sign(sy) * Math.pow(Math.abs(sy), 2 / st.p),
            st.b * Math.sign(cz) * Math.pow(Math.abs(cz), 2 / st.p),
          );
        };
        lineVerts.push(...pt(a0).toArray(), ...pt(a1).toArray());
      }
    });
    for (let k = 0; k < ringN; k += Math.max(1, Math.floor(ringN / 8))) {
      const ang = (k / ringN) * TAU;
      const pts = valid.map((st) => {
        const sy = Math.sin(ang);
        const cz = Math.cos(ang);
        return new THREE.Vector3(
          st.x,
          st.a * Math.sign(sy) * Math.pow(Math.abs(sy), 2 / st.p),
          st.b * Math.sign(cz) * Math.pow(Math.abs(cz), 2 / st.p),
        );
      });
      for (let i = 0; i < pts.length - 1; i++) lineVerts.push(...pts[i]!.toArray(), ...pts[i + 1]!.toArray());
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineVerts, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xe8e3d8, transparent: true, opacity: 0.32, depthWrite: false,
    });
    this.hullOutline = new THREE.LineSegments(lineGeo, lineMat);
    this.hullOutline.visible = this.view === 'exploded';
    this.hullGroup.add(this.hullOutline);

  }

  private buildFrameHull(a: Analysis, liv: Livery) {
    const d = a.design;
    const L = d.hull.length;
    const D = d.hull.diameter;
    const tubeMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(liv.stripe), roughness: 0.38, metalness: 0.65, clearcoat: 0.4,
    });
    const floatMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(liv.upper), roughness: 0.42, metalness: 0.05, clearcoat: 0.5,
    });
    const vesselMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#d8d5c9'), roughness: 0.3, metalness: 0.25, clearcoat: 0.6,
    });

    const tubeR = Math.max(0.018, D * 0.035);
    const frameW = D * 0.48;
    const frameH = D * 0.4;
    const y0 = -D * 0.16;

    const addTube = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) => {
      const p1 = new THREE.Vector3(x1, y1, z1);
      const p2 = new THREE.Vector3(x2, y2, z2);
      const dir = new THREE.Vector3().subVectors(p2, p1);
      const len = dir.length();
      const geo = new THREE.CylinderGeometry(tubeR, tubeR, len, 8);
      const mesh = new THREE.Mesh(geo, tubeMat);
      mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.hullGroup.add(mesh);
    };
    const zs = [-frameW / 2, frameW / 2];
    zs.forEach((z) => {
      addTube(-L * 0.44, y0, z, L * 0.44, y0, z);
      addTube(-L * 0.44, y0 + frameH, z, L * 0.44, y0 + frameH, z);
    });
    for (let i = 0; i <= 4; i++) {
      const x = -L * 0.44 + (L * 0.88 * i) / 4;
      addTube(x, y0, zs[0]!, x, y0, zs[1]!);
      addTube(x, y0 + frameH, zs[0]!, x, y0 + frameH, zs[1]!);
      addTube(x, y0, zs[0]!, x, y0 + frameH, zs[0]!);
      addTube(x, y0, zs[1]!, x, y0 + frameH, zs[1]!);
    }
    // pressure cylinders
    const cylLen = L * 0.54;
    const cylR = D * 0.12;
    [-D * 0.13, D * 0.13].forEach((z) => {
      const geo = new THREE.CapsuleGeometry(cylR, cylLen, 8, 18);
      geo.rotateZ(Math.PI / 2);
      const cyl = new THREE.Mesh(geo, vesselMat);
      cyl.position.set(L * 0.04, y0 + frameH * 0.42, z);
      cyl.castShadow = true;
      cyl.receiveShadow = true;
      this.hullGroup.add(cyl);
    });
    // flotation block
    const float = new THREE.Mesh(new THREE.BoxGeometry(L * 0.3, D * 0.24, frameW * 0.86), floatMat);
    float.position.set(-L * 0.18, y0 + frameH + D * 0.1, 0);
    float.castShadow = true;
    float.receiveShadow = true;
    this.hullGroup.add(float);
    const float2 = new THREE.Mesh(new THREE.BoxGeometry(L * 0.16, D * 0.2, frameW * 0.86), floatMat);
    float2.position.set(L * 0.24, y0 + frameH + D * 0.08, 0);
    float2.castShadow = true;
    this.hullGroup.add(float2);

    const lineGeo = new THREE.BufferGeometry();
    this.hullOutline = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: 0xe8e3d8, transparent: true, opacity: 0.28 }));
    this.hullOutline.visible = this.view === 'exploded';
    this.hullGroup.add(this.hullOutline);
  }

  private buildDetails(a: Analysis, liv: Livery, frame: boolean) {
    const d = a.design;
    const L = d.hull.length;
    const D = d.hull.diameter;
    const yTop = frame ? D * 0.08 : D / 2;
    const upperMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(liv.upper), roughness: d.livery.finish === 'gloss' ? 0.22 : 0.42,
      metalness: 0.08, clearcoat: d.livery.finish === 'gloss' ? 1 : 0.5,
      clearcoatRoughness: 0.15,
    });
    const darkMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(liv.lower), roughness: 0.38, metalness: 0.45, clearcoat: 0.4,
    });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xa9b3b2, roughness: 0.3, metalness: 0.85 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0c1a1d, roughness: 0.04, metalness: 0.1, clearcoat: 1,
      clearcoatRoughness: 0.03, envMapIntensity: 1.8,
    });
    const accentMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(liv.accent), roughness: 0.45, metalness: 0.1 });

    if (!frame && d.crew.count > 0) {
      const sailL = Math.min(L * 0.22, D * 0.92);
      const sailH = D * 0.48;
      const sailD = D * 0.56;
      this.sailDepth = sailD;
      const sailGeo = new RoundedBoxGeometry(sailL, sailH, sailD, 5, Math.min(sailD, sailH) * 0.16);
      const sail = new THREE.Mesh(sailGeo, upperMat);
      sail.position.set(L * 0.05, yTop + sailH / 2 - D * 0.03, 0);
      sail.castShadow = true;
      sail.receiveShadow = true;
      this.detailGroup.add(sail);

      const windowGeo = new RoundedBoxGeometry(sailL * 0.6, sailH * 0.24, sailD * 1.01, 4, Math.min(sailD, sailH) * 0.1);
      const win = new THREE.Mesh(windowGeo, glassMat);
      win.position.set(L * 0.05 + sailL * 0.04, yTop + sailH * 0.62, 0);
      this.detailGroup.add(win);

      const deckGeo = new RoundedBoxGeometry(sailL * 0.82, sailH * 0.1, sailD * 0.9, 4, 0.02);
      const deck = new THREE.Mesh(deckGeo, darkMat);
      deck.position.set(L * 0.05, yTop + sailH * 0.94, 0);
      this.detailGroup.add(deck);

      // name plate
      if (d.livery.showName) {
        const { tex, aspect } = labelTexture(d.name.toUpperCase(), `${d.hullNumber} · ${d.crew.count} CREW`, liv.accent);
        const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
        const h = sailH * 0.42;
        const w = h * aspect;
        const planeGeo = new THREE.PlaneGeometry(w, h);
        const s1 = new THREE.Mesh(planeGeo, mat);
        s1.position.set(L * 0.05, yTop + sailH * 0.26, sailD / 2 + 0.002);
        const s2 = new THREE.Mesh(planeGeo, mat);
        s2.position.set(L * 0.05, yTop + sailH * 0.26, -sailD / 2 - 0.002);
        s2.rotation.y = Math.PI;
        this.detailGroup.add(s1, s2);
      }

      // mast + lights
      const mastGeo = new THREE.CylinderGeometry(0.008 * D + 0.008, 0.012 * D + 0.01, sailH * 0.48, 8);
      const mast = new THREE.Mesh(mastGeo, metalMat);
      mast.position.set(L * 0.05 - sailL * 0.24, yTop + sailH * 1.1, 0);
      this.detailGroup.add(mast);

      if (d.hotel.beacon) {
        const beaconMat = new THREE.MeshStandardMaterial({
          color: 0xffa63d, emissive: 0xff8a1e, emissiveIntensity: 2.4, roughness: 0.3,
        });
        this.beaconMats.push(beaconMat);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.018 * D + 0.012, 12, 8), beaconMat);
        beacon.position.set(mast.position.x, yTop + sailH * 1.34, 0);
        this.detailGroup.add(beacon);
      }
      const navGeo = new THREE.SphereGeometry(0.012 * D + 0.008, 8, 6);
      const port = new THREE.Mesh(navGeo, new THREE.MeshBasicMaterial({ color: 0xd14b3a }));
      port.position.set(L * 0.05 + sailL * 0.46, yTop + sailH * 0.8, sailD * 0.52);
      const star = new THREE.Mesh(navGeo, new THREE.MeshBasicMaterial({ color: 0x5fb87a }));
      star.position.set(L * 0.05 + sailL * 0.46, yTop + sailH * 0.8, -sailD * 0.52);
      this.detailGroup.add(port, star);
    }

    if (frame) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, D * 0.7, 8), metalMat);
      mast.position.set(L * 0.18, D * 0.42, 0);
      this.detailGroup.add(mast);
      if (d.hotel.beacon) {
        const beaconMat = new THREE.MeshStandardMaterial({
          color: 0xffa63d, emissive: 0xff8a1e, emissiveIntensity: 2.4, roughness: 0.3,
        });
        this.beaconMats.push(beaconMat);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), beaconMat);
        beacon.position.set(L * 0.18, D * 0.78, 0);
        this.detailGroup.add(beacon);
      }
      // small thrusters
      [-L * 0.2, L * 0.2].forEach((x) => {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(D * 0.08, D * 0.08, D * 0.1, 12), darkMat);
        t.rotation.z = Math.PI / 2;
        t.position.set(x, -D * 0.02, 0);
        this.detailGroup.add(t);
      });
    }

    // fins (cross configuration)
    if (!frame) {
      const finX = -L * 0.4;
      const finChord = Math.min(L * 0.15, D * 0.55);
      const finSpan = D * 0.52;
      const finThick = Math.max(0.014, D * 0.025);
      const hFin = new THREE.Mesh(new THREE.BoxGeometry(finChord, finThick, finSpan * 2 + D * 0.4), upperMat);
      hFin.position.set(finX, 0, 0);
      hFin.castShadow = true;
      this.detailGroup.add(hFin);
      const vFin = new THREE.Mesh(new THREE.BoxGeometry(finChord, finSpan + D * 0.48, finThick), upperMat);
      vFin.position.set(finX, 0, 0);
      vFin.castShadow = true;
      this.detailGroup.add(vFin);
      // fin tips
      [1, -1].forEach((s) => {
        const tip = new THREE.Mesh(new THREE.BoxGeometry(finChord * 0.7, finThick * 1.1, D * 0.1), accentMat);
        tip.position.set(finX, 0, s * (finSpan + D * 0.24));
        this.detailGroup.add(tip);
      });
    }

    // prop + shaft
    const propGroup = new THREE.Group();
    propGroup.position.set(-L / 2 - D * 0.03, 0, 0);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(D * 0.022, D * 0.028, D * 0.2, 10), metalMat);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.x = D * 0.08;
    propGroup.add(shaft);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(D * 0.045, D * 0.035, D * 0.1, 12), metalMat);
    hub.rotation.z = Math.PI / 2;
    propGroup.add(hub);
    const blades = d.energy.blades;
    const propD = (d.energy.propId === 'prop-20' ? 0.2
      : d.energy.propId === 'prop-28' ? 0.28
        : d.energy.propId === 'prop-35' ? 0.35
          : d.energy.propId === 'prop-45' ? 0.45
            : d.energy.propId === 'prop-60' ? 0.6 : 0.9);
    const bladeLen = Math.min(propD, D * 0.9) * 0.44;
    for (let i = 0; i < blades; i++) {
      const holder = new THREE.Group();
      holder.rotation.x = (i / blades) * TAU;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(D * 0.018, bladeLen, Math.max(0.02, D * 0.06)), darkMat);
      blade.position.y = bladeLen * 0.55;
      blade.rotation.x = 0.5;
      holder.add(blade);
      propGroup.add(holder);
    }
    if (propD > 0.4) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(bladeLen * 1.05, Math.max(0.008, D * 0.012), 8, 32),
        metalMat,
      );
      ring.rotation.y = Math.PI / 2;
      propGroup.add(ring);
    }
    this.prop = propGroup;
    this.detailGroup.add(propGroup);

    // skids
    if (d.hotel.skids && !frame) {
      const skidLen = L * 0.56;
      const skidR = Math.max(0.018, D * 0.035);
      [-1, 1].forEach((s) => {
        const geo = new THREE.CapsuleGeometry(skidR, skidLen, 6, 10);
        geo.rotateZ(Math.PI / 2);
        const skid = new THREE.Mesh(geo, darkMat);
        skid.position.set(0, -D / 2 - D * 0.03, s * D * 0.24);
        skid.castShadow = true;
        this.detailGroup.add(skid);
        [-1, 1].forEach((sx) => {
          const strut = new THREE.Mesh(new THREE.BoxGeometry(D * 0.035, D * 0.16, D * 0.03), darkMat);
          strut.position.set(sx * skidLen * 0.35, -D / 2 + D * 0.04, s * D * 0.24);
          this.detailGroup.add(strut);
        });
      });
    }

    // air reservoir on deck
    if (d.hotel.airL > 0 && !frame) {
      const r = Math.max(0.035, D * 0.07);
      const len = Math.min(L * 0.2, D * 0.6);
      const cyl = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 12), metalMat);
      cyl.rotation.z = Math.PI / 2;
      cyl.position.set(-L * 0.28, yTop + r * 0.8, 0);
      cyl.castShadow = true;
      this.detailGroup.add(cyl);
    }

    // subtle deck hatches
    if (!frame && d.crew.count > 0) {
      const hatch = new THREE.Mesh(new THREE.CylinderGeometry(D * 0.1, D * 0.1, D * 0.02, 20), darkMat);
      hatch.position.set(-L * 0.16, yTop + 0.004, 0);
      this.detailGroup.add(hatch);
    }
  }

  private buildPayload(a: Analysis, liv: Livery) {
    const d = a.design;
    const L = d.hull.length;
    const D = d.hull.diameter;
    const frame = d.hull.form === 'frame';
    const dark = new THREE.MeshStandardMaterial({ color: 0x252d2e, roughness: 0.45, metalness: 0.5 });
    const bright = new THREE.MeshStandardMaterial({ color: new THREE.Color(liv.accent), roughness: 0.4, metalness: 0.2 });
    const lens = new THREE.MeshPhysicalMaterial({
      color: 0x061012, roughness: 0.05, metalness: 0.2, clearcoat: 1, envMapIntensity: 2,
    });
    const seen = new Set<string>();

    d.payload.forEach((pl) => {
      if (seen.has(pl.defId)) return;
      seen.add(pl.defId);
      const x = pl.station * L;
      const y = mountHeight(pl.mount, D) - D / 2;
      if (frame) {
        // clamp payload to the frame rails
        const box = new THREE.Mesh(new THREE.BoxGeometry(L * 0.1, D * 0.12, D * 0.3), dark);
        box.position.set(x, -D * 0.02, 0);
        box.castShadow = true;
        this.payloadGroup.add(box);
        return;
      }
      switch (pl.defId) {
        case 'pay-cam':
        case 'pay-cam4k': {
          const pod = new THREE.Mesh(new THREE.CylinderGeometry(D * 0.055, D * 0.06, D * 0.12, 16), dark);
          pod.rotation.z = Math.PI / 2;
          pod.position.set(L * 0.44, D * 0.2, 0);
          const glass = new THREE.Mesh(new THREE.SphereGeometry(D * 0.045, 14, 10), lens);
          glass.position.set(L * 0.51, D * 0.2, 0);
          glass.scale.x = 0.5;
          this.payloadGroup.add(pod, glass);
          break;
        }
        case 'pay-sonar': {
          const pod = new THREE.Mesh(new THREE.CylinderGeometry(D * 0.05, D * 0.05, D * 0.14, 14), dark);
          pod.rotation.z = Math.PI / 2;
          pod.position.set(L * 0.46, -D * 0.22, 0);
          this.payloadGroup.add(pod);
          break;
        }
        case 'pay-sidescan': {
          [-1, 1].forEach((s) => {
            const pod = new THREE.Mesh(new THREE.CapsuleGeometry(D * 0.028, L * 0.16, 5, 10), dark);
            pod.rotation.z = Math.PI / 2;
            pod.position.set(L * 0.02, -D * 0.15, s * D * 0.3);
            this.payloadGroup.add(pod);
          });
          break;
        }
        case 'pay-arm': {
          const base = new THREE.Mesh(new THREE.CylinderGeometry(D * 0.04, D * 0.04, D * 0.08, 10), bright);
          base.rotation.z = Math.PI / 2;
          base.position.set(L * 0.45, -D * 0.25, 0);
          const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(D * 0.022, D * 0.022, D * 0.28, 8), dark);
          seg1.rotation.z = -0.7;
          seg1.position.set(L * 0.52, -D * 0.35, 0);
          const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(D * 0.018, D * 0.018, D * 0.24, 8), dark);
          seg2.rotation.z = 0.9;
          seg2.position.set(L * 0.57, -D * 0.44, 0);
          this.payloadGroup.add(base, seg1, seg2);
          break;
        }
        case 'pay-drop': {
          const drop = new THREE.Mesh(new THREE.BoxGeometry(L * 0.06, D * 0.07, D * 0.18), dark);
          drop.position.set(x, -D * 0.52, 0);
          this.payloadGroup.add(drop);
          break;
        }
        case 'pay-ctd': {
          const ctd = new THREE.Mesh(new THREE.CylinderGeometry(D * 0.035, D * 0.035, D * 0.12, 12), bright);
          ctd.position.set(L * 0.38, -D * 0.2, D * 0.16);
          this.payloadGroup.add(ctd);
          break;
        }
        case 'pay-o2': {
          const tank = new THREE.Mesh(new THREE.CapsuleGeometry(D * 0.04, D * 0.16, 5, 10), bright);
          tank.rotation.z = Math.PI / 2;
          tank.position.set(x, D * 0.18, D * 0.18);
          this.payloadGroup.add(tank);
          break;
        }
        default: {
          const box = new THREE.Mesh(new THREE.BoxGeometry(L * 0.08, D * 0.1, D * 0.12), dark);
          box.position.set(x, y, 0);
          this.payloadGroup.add(box);
        }
      }
    });
  }

  private buildExploded(a: Analysis, liv: Livery) {
    const d = a.design;
    const L = d.hull.length;
    const D = d.hull.diameter;
    const proxies: Array<{
      title: string; sub: string; color: string; size: THREE.Vector3;
      base: THREE.Vector3; shape: 'box' | 'cyl';
    }> = [];

    d.ballast.tanks.forEach((t, i) => {
      proxies.push({
        title: `Tank ${i + 1}`,
        sub: `${Math.round(t.volumeL)} L · ${Math.round(t.fill * 100)}%`,
        color: '#4b8a8a',
        size: new THREE.Vector3(L * 0.42, D * 0.2, D * 0.46),
        base: new THREE.Vector3(t.station * L, -D * 0.22, 0),
        shape: 'cyl',
      });
    });
    const batL = d.energy.capacityKwh;
    proxies.push({
      title: 'Battery',
      sub: `${batL.toFixed(1)} kWh · ${Math.round((batL * 1000) / (d.energy.storage === 'life' ? 110 : d.energy.storage === 'ion' ? 180 : 30))} kg`,
      color: '#c9a25a',
      size: new THREE.Vector3(L * 0.16, D * 0.18, D * 0.26),
      base: new THREE.Vector3((d.layout.battery?.station ?? -0.02) * L, -D * 0.25, 0),
      shape: 'box',
    });
    proxies.push({
      title: 'Motor',
      sub: d.energy.motorId.replace('mot-', '') + ' kW · shaft',
      color: '#a9b3b2',
      size: new THREE.Vector3(L * 0.12, D * 0.14, D * 0.14),
      base: new THREE.Vector3((d.layout.motor?.station ?? 0.35) * L, -D * 0.12, 0),
      shape: 'cyl',
    });
    if (d.crew.count > 0) {
      proxies.push({
        title: 'Crew',
        sub: `${d.crew.count} × 95 kg + gear`,
        color: '#d8d0bc',
        size: new THREE.Vector3(L * 0.1, D * 0.2, D * 0.16),
        base: new THREE.Vector3((d.layout.crew?.station ?? 0.02) * L, D * 0.06, 0),
        shape: 'box',
      });
      proxies.push({
        title: 'Life support',
        sub: '72 h · O₂ + scrubber',
        color: '#7fb58a',
        size: new THREE.Vector3(L * 0.12, D * 0.16, D * 0.2),
        base: new THREE.Vector3((d.layout.lifeSupport?.station ?? -0.08) * L, D * 0.06, 0),
        shape: 'box',
      });
    }
    d.payload.slice(0, 6).forEach((pl, i) => {
      proxies.push({
        title: pl.defId.replace('pay-', ''),
        sub: `${pl.station.toFixed(2)} L · ${pl.mount}`,
        color: liv.accent,
        size: new THREE.Vector3(L * 0.08, D * 0.1, D * 0.12),
        base: new THREE.Vector3(pl.station * L, (pl.mount === 'keel' ? -0.4 : 0.2) * D, i % 2 ? D * 0.14 : -D * 0.14),
        shape: 'box',
      });
    });
    const trimTotal = d.trim.reduce((s, t) => s + t.massKg, 0);
    if (trimTotal > 0) {
      proxies.push({
        title: 'Trim lead',
        sub: `${Math.round(trimTotal)} kg · keel`,
        color: '#6b7777',
        size: new THREE.Vector3(L * 0.16, D * 0.08, D * 0.18),
        base: new THREE.Vector3(0, -D * 0.46, 0),
        shape: 'box',
      });
    }
    if (d.hotel.airL > 0) {
      proxies.push({
        title: 'Air bank',
        sub: `${(d.hotel.airL * 200).toLocaleString('en-US')} free L`,
        color: '#8fb7c2',
        size: new THREE.Vector3(L * 0.2, D * 0.08, D * 0.08),
        base: new THREE.Vector3(-L * 0.3, D * 0.5, 0),
        shape: 'cyl',
      });
    }
    const reach = D * 0.95 + Math.min(0.5, L * 0.09);
    proxies.forEach((p, i) => {
      const group = new THREE.Group();
      const geo = p.shape === 'cyl'
        ? new THREE.CylinderGeometry(p.size.y / 2, p.size.y / 2, p.size.x, 20)
        : new RoundedBoxGeometry(p.size.x, p.size.y, p.size.z, 3, Math.min(...p.size.toArray()) * 0.12);
      if (p.shape === 'cyl') geo.rotateZ(Math.PI / 2);
      const mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(p.color), roughness: 0.36, metalness: 0.35,
        transparent: true, opacity: 0.94, clearcoat: 0.4,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      group.add(mesh);
      const base = p.base.clone();
      const dir = base.clone();
      dir.x *= 0.32;
      dir.y = base.y + D * 0.14;
      dir.z *= 0.9;
      if (dir.lengthSq() < 1e-6) dir.set(0, 1, 0);
      dir.normalize();
      const offset = new THREE.Vector3(
        dir.x * reach,
        dir.y * reach + D * 0.26,
        dir.z * reach + (i % 2 ? 1 : -1) * D * 0.2,
      );
      group.position.copy(base);
      this.explodedGroup.add(group);

      const lineGeo = new THREE.BufferGeometry().setFromPoints([base, base.clone().add(offset)]);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x8fb7b0, transparent: true, opacity: 0.6, depthWrite: false,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      this.leaderGroup.add(line);

      const proxy: ComponentProxy = { group, base, offset, line, lineMat };
      this.proxies.push(proxy);

      const callout = document.createElement('div');
      callout.className = 'callout';
      callout.innerHTML = `<b>${String(i + 1).padStart(2, '0')}</b><span>${p.title}</span><em>${p.sub}</em>`;
      this.calloutLayer.appendChild(callout);
      this.callouts.push({ el: callout, proxy, sx: 0, sy: 0, side: 'left' });
    });
  }

  /* ---------------------------------------------------------------- callouts */

  private layoutCallouts() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    const padTop = 96;
    const padBottom = 66;
    const gap = 64;
    const v = new THREE.Vector3();
    const groups: Record<'left' | 'right', Callout[]> = { left: [], right: [] };
    this.callouts.forEach((c) => {
      v.copy(c.proxy.group.position).project(this.camera);
      c.sx = (v.x * 0.5 + 0.5) * w;
      c.sy = (-v.y * 0.5 + 0.5) * h;
      c.side = c.sx < w * 0.52 ? 'left' : 'right';
      groups[c.side].push(c);
    });
    const colW = 210;
    let paths = '';
    const dots: string[] = [];
    (['left', 'right'] as const).forEach((side) => {
      const list = groups[side].sort((a, b) => a.sy - b.sy);
      if (!list.length) return;
      const step = Math.min(150, Math.max(gap, (h - padTop - padBottom) / Math.max(1, list.length - 1)));
      const block = step * (list.length - 1);
      const mid = list.reduce((sum, c) => sum + Math.min(h - padBottom, Math.max(padTop, c.sy)), 0) / list.length;
      let top = Math.min(h - padBottom - block, Math.max(padTop, mid - block / 2));
      const x = side === 'left' ? 18 : w - colW - 18;
      list.forEach((c, k) => {
        const y = top + k * step;
        c.el.style.left = `${x}px`;
        c.el.style.top = `${y}px`;
        c.el.style.width = `${colW}px`;
        c.el.classList.toggle('right', side === 'right');
        const edge = side === 'left' ? x + colW : x;
        const elbow = side === 'left' ? edge + 22 : edge - 22;
        const ly = y + 21;
        paths += `M${edge.toFixed(1)} ${ly.toFixed(1)} L${elbow.toFixed(1)} ${ly.toFixed(1)} L${c.sx.toFixed(1)} ${c.sy.toFixed(1)} `;
        dots.push(`<circle cx="${c.sx.toFixed(1)}" cy="${c.sy.toFixed(1)}" r="3"/>`);
      });
    });
    this.calloutSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    this.calloutSvg.setAttribute('width', `${w}`);
    this.calloutSvg.setAttribute('height', `${h}`);
    this.calloutSvg.innerHTML = `<path d="${paths}"/>${dots.join('')}`;
  }

  /* ---------------------------------------------------------------- animation */

  private animate = () => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.animate);
    const dt = Math.min(0.05, this.clock.getDelta());
    this.time += dt;

    this.waterNormal.offset.x += dt * 0.0045;
    this.waterNormal.offset.y += dt * 0.0025;

    const ease = 1 - Math.exp(-dt * 3.2);
    const diveSink = Math.min(0.5, this.diveDepth * 0.013);
    this.boatY += (this.boatYTarget - diveSink - this.boatY) * ease;
    this.pitch += (this.pitchTarget - this.pitch) * (1 - Math.exp(-dt * 2.6));
    this.bob = Math.sin(this.time * 0.52) * 0.012 * this.boatDia;
    this.boat.position.y = this.boatY + this.bob * (1 - this.explode);
    this.boat.rotation.z = this.pitch;
    this.boat.rotation.y = 0;
    if (this.view === 'exploded') {
      this.boatY += (0 - this.boatY) * ease;
    }

    this.explode += (this.explodeTarget - this.explode) * (1 - Math.exp(-dt * 4));
    const e = this.explode;
    if (this.hullOutline) this.hullOutline.visible = e > 0.02;
    const hullMesh = this.hullGroup.children.find((c) => (c as THREE.Mesh).isMesh) as THREE.Mesh | undefined;
    if (hullMesh?.material) {
      const mat = hullMesh.material as THREE.MeshPhysicalMaterial;
      mat.transparent = e > 0.02;
      mat.opacity = 1 - e * 0.76;
      mat.depthWrite = e < 0.3;
      mat.needsUpdate = mat.transparent !== (e > 0.02);
    }
    this.calloutLayer.style.opacity = String(Math.max(0, (e - 0.35) / 0.65));
    if (e > 0.4) this.layoutCallouts();
    this.detailGroup.visible = e < 0.72;
    this.payloadGroup.visible = e < 0.72;

    this.proxies.forEach((p, i) => {
      const off = p.offset.clone().multiplyScalar(e);
      off.y += Math.sin(this.time * 0.6 + i) * 0.01 * e;
      p.group.position.copy(p.base).add(off);
      const pts = p.line.geometry.attributes.position as THREE.BufferAttribute;
      pts.setXYZ(0, p.base.x, p.base.y, p.base.z);
      pts.setXYZ(1, p.group.position.x, p.group.position.y, p.group.position.z);
      pts.needsUpdate = true;
      p.lineMat.opacity = 0.5 * e;
    });

    if (this.prop) this.prop.rotation.x += dt * 1.2;
    this.beaconMats.forEach((m, i) => {
      m.emissiveIntensity = 0.5 + Math.max(0, Math.sin(this.time * 2.4 + i)) * 3;
    });

    if (this.view !== 'exploded') {
      if (!this.diveHold) {
        this.theta += dt * 0.018;
        this.phi += (1.12 - this.phi) * (this.userTurned ? 0 : dt * 0.08);
      }
    } else {
      this.theta += dt * 0.05;
    }
    this.dist += (this.distTarget - this.dist) * (1 - Math.exp(-dt * 3.4));
    this.targetYNow += (this.targetY - this.targetYNow) * (1 - Math.exp(-dt * 3));
    const cy = this.targetYNow;
    const x = Math.sin(this.theta) * Math.cos(this.phi) * this.dist;
    const z = Math.cos(this.theta) * Math.cos(this.phi) * this.dist;
    const y = Math.sin(this.phi) * this.dist + cy * 0.55;
    this.camera.position.set(x, Math.max(0.6, y), z);
    this.camera.lookAt(0, cy, 0);
    this.sky.position.copy(this.camera.position);

    this.sun.position.copy(SUN_DIR).multiplyScalar(26).add(new THREE.Vector3(0, 0, 0));
    this.sun.target.position.set(0, 0, 0);
    this.sun.target.updateMatrixWorld();

    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.clearGroup(this.hullGroup);
    this.clearGroup(this.detailGroup);
    this.clearGroup(this.payloadGroup);
    this.clearGroup(this.explodedGroup);
    this.clearGroup(this.leaderGroup);
    this.calloutLayer.remove();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
