import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { applyWaterAbsorption } from '../fx/waterAbsorption';
import { applyExteriorDetail } from './exteriorDetail';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { HelmInput, SharedUniforms, SubState, SubmarineApi } from '../core/contracts';
import { clamp } from '../core/MathUtil';
import { SubmarinePhysics } from './Physics';

interface Pivots {
  propeller?: THREE.Object3D;
  rudder?: THREE.Object3D;
  planePort?: THREE.Object3D;
  planeStbd?: THREE.Object3D;
  periscope?: THREE.Object3D;
  radar?: THREE.Object3D;
  manipulator?: THREE.Object3D;
}

/**
 * The submarine: Blender-built exterior when available, procedurally lofted
 * stand-in until then. Owns physics, nav lights, floodlights and the
 * propeller/rudder/plane articulation.
 */
export class Submarine implements SubmarineApi {
  group = new THREE.Group();
  physics = new SubmarinePhysics();
  ready = false;
  usingBlenderArt = false;
  pivots: Pivots = {};
  floodlights: THREE.SpotLight[] = [];
  navLights: THREE.Mesh[] = [];
  private lightCones: THREE.Mesh[] = [];
  private placeholder: THREE.Group | null = null;
  private interiorShellVisible = false;
  private uniforms: SharedUniforms;
  private visuals = { prop: 0, rudder: 0, planes: 0 };
  private loaded!: () => void;
  private loadingPromise: Promise<void>;
  private time = 0;

  constructor(uniforms: SharedUniforms) {
    this.uniforms = uniforms;
    this.group.name = 'Erebus';
    this.group.add(this.physicsGroup());
    this.buildPlaceholder();
    this.ready = true;
    this.loadingPromise = this.loadBlenderExterior().catch((err) => {
      console.info('[sub] Blender exterior unavailable, using procedural stand-in.', err?.message ?? err);
    });
    this.loaded = () => undefined;
  }

  get position() {
    return this.physics.position;
  }

  get quaternion() {
    return this.physics.quaternion;
  }

  get forward() {
    return this.physics.forward;
  }

  get speedKnots() {
    return this.physics.speedKnots;
  }

  get depth() {
    return this.physics.depth;
  }

  get state(): SubState {
    return this.physics.state();
  }

  setHelm(input: Partial<HelmInput>) {
    this.physics.setCommand(input);
  }

  setBallast(v: number) {
    this.physics.runtime.ballast = clamp(v, 0, 1);
    this.physics.runtime.targetBallast = clamp(v, 0, 1);
  }

  setAutoDepth(v: number | null) {
    this.physics.setAutoDepth(v);
  }

  setAutoHeading(v: number | null) {
    this.physics.setAutoHeading(v);
  }

  setLights(flood: boolean, interior: boolean, red: boolean) {
    this.physics.runtime.lightState = [flood, interior, red];
    for (const lamp of this.floodlights) lamp.visible = flood;
    for (const cone of this.lightCones) cone.visible = flood;
    this.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m && m.emissive && o.userData.interiorGlow) {
        m.emissiveIntensity = interior ? (red ? 0.32 : 1.1) : 0;
        if (red) m.emissive.set('#ff2d12');
        else if (!red && o.userData.warmGlow) m.emissive.set('#ffb46a');
      }
    });
  }

  setInteriorVisible(v: boolean) {
    this.interiorShellVisible = v;
    if (this.placeholder) this.placeholder.visible = !v;
  }

  teleport(x: number, y: number, z: number, headingDeg = 0) {
    this.physics.teleport(x, y, z, headingDeg);
    this.syncVisualTransform();
  }

  update(dt: number, time: number) {
    this.time = time;
    const step = 1 / 120;
    this.accumulator += Math.min(dt, 0.1);
    let steps = 0;
    while (this.accumulator >= step && steps < 6) {
      this.physics.update(step, time);
      this.accumulator -= step;
      steps++;
    }
    this.syncVisualTransform();
    this.updateVisuals(dt);
    this.uniforms.uSubPos.value.copy(this.physics.position);
    this.uniforms.uSubVel.value.copy(this.physics.velocity);
    this.uniforms.uSubForward.value.copy(this.physics.forward);
    this.uniforms.uSubThrottle.value = this.physics.runtime.throttle;
  }

  private accumulator = 0;

  private syncVisualTransform() {
    this.group.position.copy(this.physics.position);
    this.group.quaternion.copy(this.physics.quaternion);
  }

  private updateVisuals(dt: number) {
    const r = this.physics.runtime;
    this.visuals.prop += r.rpm * dt * 16.0;
    if (this.pivots.propeller) this.pivots.propeller.rotation.z = this.visuals.prop;
    this.visuals.rudder += (r.rudder - this.visuals.rudder) * (1 - Math.exp(-5 * dt));
    if (this.pivots.rudder) this.pivots.rudder.rotation.y = -this.visuals.rudder * 0.55;
    this.visuals.planes += (r.planes - this.visuals.planes) * (1 - Math.exp(-4 * dt));
    if (this.pivots.planePort) this.pivots.planePort.rotation.x = this.visuals.planes * 0.42;
    if (this.pivots.planeStbd) this.pivots.planeStbd.rotation.x = this.visuals.planes * 0.42;
    if (this.pivots.manipulator) {
      this.pivots.manipulator.rotation.y = Math.sin(this.time * 0.2) * 0.03;
    }
    const floodOn = this.physics.runtime.lightState[0] === true;
    const underwater = this.uniforms.uUnderwater.value > 0.5;
    for (const cone of this.lightCones) {
      const mat = cone.material as THREE.Material & {
        opacity: number;
        uniforms?: Record<string, { value: unknown }>;
      };
      if (mat.uniforms?.uOpacity) {
        // Real-model volumetric beams: only scatter light in the water.
        mat.uniforms.uTime.value = this.time;
        cone.visible = floodOn && underwater && !this.interiorShellVisible;
      } else {
        mat.opacity = 0.028 + Math.max(0, r.throttle) * 0.012;
      }
    }
  }

  private physicsGroup() {
    const g = new THREE.Group();
    g.name = 'PhysicsRoot';
    return g;
  }

  // ------------------------------------------------------------------
  // Procedural stand-in exterior (also a useful silhouette check)
  // ------------------------------------------------------------------
  private buildPlaceholder() {
    const g = new THREE.Group();
    g.name = 'PlaceholderHull';

    const hullMat = new THREE.MeshStandardMaterial({
      color: '#171c21',
      roughness: 0.68,
      metalness: 0.28,
      envMapIntensity: 0.6,
    });
    const paintMat = new THREE.MeshStandardMaterial({
      color: '#59626a',
      roughness: 0.62,
      metalness: 0.3,
      envMapIntensity: 0.7,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#0c0f11', roughness: 0.8, metalness: 0.2 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: '#6d5638', roughness: 0.42, metalness: 0.85 });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#3c4248', roughness: 0.5, metalness: 0.75 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: '#b5892a', roughness: 0.55, metalness: 0.2 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#0a1a1c',
      emissive: '#ffb46a',
      emissiveIntensity: 0.9,
      roughness: 0.15,
      metalness: 0.1,
    });

    // hull loft: bow +Z
    const sections = 64;
    const radial = 48;
    const length = 63;
    const zs: number[] = [];
    const rs: number[] = [];
    for (let i = 0; i <= sections; i++) {
      const t = i / sections;
      const z = -length / 2 + t * length;
      const u = (z / (length / 2));
      // voluptuous midbody, tapered stern, rounded bow
      const mid = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 3.2)));
      let radius = 4.2 * mid;
      if (z > 22) radius *= Math.max(0.1, 1 - (z - 22) / 12.5);
      if (z < -27) radius *= Math.max(0.35, 1 - (-27 - z) / 8);
      if (z > 31) radius *= 0.5;
      zs.push(z);
      rs.push(radius);
    }
    const pos: number[] = [];
    const idx: number[] = [];
    const uv: number[] = [];
    for (let i = 0; i <= sections; i++) {
      const z = zs[i];
      const r = rs[i];
      for (let j = 0; j <= radial; j++) {
        const a = (j / radial) * Math.PI * 2;
        const x = Math.cos(a) * r * 0.98;
        let y = Math.sin(a) * r;
        if (y < 0) y *= 0.88;
        // slightly raised bow/stern centreline
        const rise = z > 20 ? (z - 20) * 0.04 : z < -24 ? (-24 - z) * 0.05 : 0;
        pos.push(x, y + rise, z);
        uv.push(j / radial, i / sections);
      }
    }
    for (let i = 0; i < sections; i++) {
      for (let j = 0; j < radial; j++) {
        const a = i * (radial + 1) + j;
        const b = a + radial + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const hull = new THREE.Mesh(geo, hullMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    hull.name = 'PlaceholderHullMesh';
    g.add(hull);

    // sail
    const sail = new THREE.Mesh(new RoundedBoxGeometry(2.25, 3.9, 8.4, 3, 0.32), paintMat);
    sail.position.set(0, 5.55, 7.6);
    sail.scale.set(1, 1, 1);
    sail.castShadow = true;
    sail.receiveShadow = true;
    g.add(sail);

    const sailTop = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.5, 7.2, 2, 0.18), darkMat);
    sailTop.position.set(0, 7.5, 7.4);
    g.add(sailTop);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.55, 2.5), darkMat);
    bridge.position.set(0, 7.8, 6.5);
    g.add(bridge);

    // bridge coaming, windscreen
    const screen = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.06, 24, 1, true, 0, Math.PI),
      new THREE.MeshStandardMaterial({
        color: '#a9c0bd',
        transparent: true,
        opacity: 0.26,
        roughness: 0.08,
        metalness: 0.1,
        side: THREE.DoubleSide,
      }),
    );
    screen.position.set(0, 8.25, 6.1);
    screen.rotation.x = Math.PI / 2;
    screen.rotation.z = Math.PI;
    g.add(screen);

    // masts & periscopes
    for (const [i, z] of [7.3, 6.2, 5.2, 4.1].entries()) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 2.6 + i * 0.35, 10), steelMat);
      mast.position.set(i % 2 === 0 ? -0.32 : 0.32, 8.2 + i * 0.2, z);
      g.add(mast);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), darkMat);
      cap.position.copy(mast.position);
      cap.position.y += 1.3 + i * 0.18;
      g.add(cap);
    }

    // bow planes (stowed) and stern planes
    const planeGeo = new THREE.BoxGeometry(7.4, 0.2, 2.6);
    const portPivot = new THREE.Group();
    portPivot.name = 'PIVOT_plane_port';
    portPivot.position.set(0, 0, -26);
    const portPlane = new THREE.Mesh(planeGeo, paintMat);
    portPlane.position.x = -0.0;
    portPivot.add(portPlane);
    g.add(portPivot);
    this.pivots.planePort = portPivot;

    const stbdPivot = new THREE.Group();
    stbdPivot.name = 'PIVOT_plane_stbd';
    stbdPivot.position.set(0, 0, -26);
    g.add(stbdPivot);
    this.pivots.planeStbd = stbdPivot;

    const rudderPivot = new THREE.Group();
    rudderPivot.name = 'PIVOT_rudder';
    rudderPivot.position.set(0, 0, -29);
    const rudder = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.3, 2.5), paintMat);
    rudder.position.set(0, 0.7, 0);
    rudderPivot.add(rudder);
    g.add(rudderPivot);
    this.pivots.rudder = rudderPivot;

    // propeller + ring guard
    const propPivot = new THREE.Group();
    propPivot.name = 'PIVOT_propeller';
    propPivot.position.set(0, 0, -32.2);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.32, 1.3, 16), bronzeMat);
    hub.rotation.x = Math.PI / 2;
    propPivot.add(hub);
    for (let i = 0; i < 7; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.1, 0.1), bronzeMat);
      blade.position.y = 1.35;
      blade.rotation.z = 0.5;
      const pivot = new THREE.Group();
      pivot.rotation.z = (i / 7) * Math.PI * 2;
      pivot.add(blade);
      propPivot.add(pivot);
    }
    g.add(propPivot);
    this.pivots.propeller = propPivot;

    const guard = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.16, 10, 40), steelMat);
    guard.position.set(0, 0, -32.2);
    guard.rotation.y = 0;
    g.add(guard);

    // viewports
    for (let i = 0; i < 5; i++) {
      const z = -12 + i * 4.6;
      for (const side of [-1, 1]) {
        const port = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.16, 16), glassMat);
        port.rotation.z = Math.PI / 2;
        port.position.set(side * 4.0, 0.9, z);
        port.userData.interiorGlow = true;
        port.userData.warmGlow = true;
        g.add(port);
      }
    }

    // hatches
    for (const z of [10.5, -12.5]) {
      const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.22, 20), yellowMat);
      hatch.position.set(0, 4.15, z);
      g.add(hatch);
    }

    // floodlight housings + real spots
    const lampMat = new THREE.MeshStandardMaterial({
      color: '#cfd8d0',
      emissive: '#ffe6b8',
      emissiveIntensity: 3,
      roughness: 0.3,
      metalness: 0.4,
    });
    for (const x of [-2.3, 2.3]) {
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.35, 16), steelMat);
      housing.rotation.x = Math.PI / 2;
      housing.position.set(x, 1.1, 27.8);
      g.add(housing);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.24, 16), lampMat);
      lens.position.set(x, 1.1, 27.99);
      g.add(lens);

      const spot = new THREE.SpotLight('#ffe2b0', 0, 120, 0.36, 0.65, 1.25);
      spot.position.set(x, 1.1, 28);
      spot.target.position.set(x * 2.2, -1.2, 68);
      spot.castShadow = false;
      spot.visible = false;
      g.add(spot);
      g.add(spot.target);
      this.floodlights.push(spot);

      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(8.5, 52, 24, 1, true),
        new THREE.MeshBasicMaterial({
          color: '#ffd9a1',
          transparent: true,
          opacity: 0.035,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
          fog: false,
        }),
      );
      cone.position.set(x, 0.2, 55);
      cone.rotation.x = -Math.PI / 2;
      cone.visible = false;
      cone.renderOrder = 3;
      g.add(cone);
      this.lightCones.push(cone);
      spot.intensity = 26000;
    }

    // nav lights
    const red = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#3a0806', emissive: '#ff2a12', emissiveIntensity: 4 }),
    );
    red.position.set(-1.1, 6.8, 3.5);
    const green = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#052009', emissive: '#2aff6a', emissiveIntensity: 4 }),
    );
    green.position.set(1.1, 6.8, 3.5);
    g.add(red, green);
    this.navLights.push(red, green);

    this.placeholder = g;
    this.group.add(g);
  }

  private async loadBlenderExterior() {
    // Public assets are not content-hashed: version the GLB so a rebuilt model
    // is never shadowed by a stale browser cache.
    const version = import.meta.env.DEV ? Date.now() : '20261212';
    const url = `${import.meta.env.BASE_URL}models/sub_exterior.glb?v=${version}`;
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(url);
    const model = gltf.scene;
    model.name = 'BlenderExterior';
    model.updateMatrixWorld(true);
    applyExteriorDetail(model);
    applyWaterAbsorption(model, this.uniforms);

    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    console.info(
      `[sub] loaded exterior ${size.x.toFixed(1)} x ${size.y.toFixed(1)} x ${size.z.toFixed(1)} m`,
    );

    // If the hull came in facing -Z (older Blender convention), correct it.
    if (size.z > 0) {
      // Sanity: keep as exported. Runtime assumes bow +Z.
    }

    model.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && mat.isMeshStandardMaterial) {
          mat.envMapIntensity = 0.85;
          mat.needsUpdate = true;
        }
      }
      const byName = (name: string) => o.getObjectByName(name);
      void byName;
    });

    this.pivots = {
      propeller: model.getObjectByName('PIVOT_propeller') ?? undefined,
      rudder: model.getObjectByName('PIVOT_rudder') ?? undefined,
      planePort: model.getObjectByName('PIVOT_plane_port') ?? undefined,
      planeStbd: model.getObjectByName('PIVOT_plane_stbd') ?? undefined,
      periscope: model.getObjectByName('PIVOT_periscope') ?? undefined,
      radar: model.getObjectByName('PIVOT_mast_radar') ?? undefined,
      manipulator: model.getObjectByName('PIVOT_manipulator') ?? undefined,
    };

    // Locate sockets for the runtime floodlights. The model is not parented to
    // the moving group yet, so model-local space is the only safe frame here.
    model.updateWorldMatrix(true, true);
    const sockets = ['SOCKET_floodlight_1', 'SOCKET_floodlight_2'];
    for (const s of sockets) {
      const node = model.getObjectByName(s);
      if (!node) continue;
      const pos = new THREE.Vector3();
      node.getWorldPosition(pos);
      model.worldToLocal(pos);

      const spot = new THREE.SpotLight('#ffe4b8', 32000, 95, 0.46, 0.62, 1.25);
      spot.position.copy(pos);
      // Work lamps, not searchlights: aim well down so the pool lands on the
      // bottom one boat-length ahead instead of fading out sixty metres away.
      const beamTarget = new THREE.Vector3(0, -26, 46);
      const beamDir = beamTarget.clone().normalize();
      spot.target.position.copy(pos).add(beamTarget);
      spot.visible = true;
      model.add(spot, spot.target);
      this.floodlights.push(spot);

      const beamLen = 46;
      const beamGeo = new THREE.ConeGeometry(8.6, beamLen, 28, 1, true);
      // Put the apex at the lamp: ConeGeometry centres the apex at +h/2.
      beamGeo.translate(0, -beamLen / 2, 0);
      beamGeo.computeVertexNormals();
      const beamMat = new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color('#d9e8e2') },
          uOpacity: { value: 0.24 },
          uTime: { value: 0 },
          uLength: { value: beamLen },
        },
        vertexShader: /* glsl */ `
          uniform float uLength;
          varying vec3 vViewPos;
          varying vec3 vViewNormal;
          varying float vAlong;
          void main() {
            vAlong = clamp(-position.y / uLength, 0.0, 1.0);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = mv.xyz;
            vViewNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uOpacity;
          uniform float uTime;
          varying vec3 vViewPos;
          varying vec3 vViewNormal;
          varying float vAlong;
          void main() {
            vec3 V = normalize(-vViewPos);
            float facing = max(dot(normalize(vViewNormal), V), 0.0);
            // Soft shaft: fade from the cone's silhouette toward a brighter
            // core so the mesh never reads as a solid wedge.
            float radial = smoothstep(0.02, 0.85, facing);
            float head = smoothstep(0.0, 0.16, vAlong);
            float tail = 1.0 - smoothstep(0.42, 1.0, vAlong);
            float flicker = 0.95 + 0.05 * sin(uTime * 6.0 + vAlong * 8.0);
            float a = radial * head * tail * uOpacity * flicker;
            gl_FragColor = vec4(uColor * a, a);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
        fog: false,
      });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.name = `FloodBeam_${s}`;
      beam.position.copy(pos);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), beamDir);
      beam.visible = false;
      beam.renderOrder = 3;
      model.add(beam);
      this.lightCones.push(beam);
    }

    if (this.placeholder) {
      this.group.remove(this.placeholder);
      this.placeholder.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
      });
      this.placeholder = null;
    }
    // Drop every lamp that lived in the placeholder hierarchy.
    const inPlaceholder = (o: THREE.Object3D) => {
      let p: THREE.Object3D | null = o;
      while (p) {
        if (p.name === 'PlaceholderHull') return true;
        p = p.parent;
      }
      return false;
    };
    this.floodlights = this.floodlights.filter((l) => !inPlaceholder(l));
    this.lightCones = this.lightCones.filter((c) => !inPlaceholder(c));
    this.group.add(model);
    this.usingBlenderArt = true;
    const [flood, interior, red] = this.physics.runtime.lightState;
    this.setLights(flood, interior, red);
    this.loaded();
  }

  async whenLoaded() {
    return this.loadingPromise;
  }
}
