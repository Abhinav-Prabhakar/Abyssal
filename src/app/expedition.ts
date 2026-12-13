import '@fontsource-variable/instrument-sans';
import '@fontsource/instrument-serif/400.css';
import '@fontsource-variable/jetbrains-mono';
import '../styles/main.css';

import * as THREE from 'three';
import { Engine } from '../core/Engine';
import { Input } from '../core/Input';
import { QualityController } from '../core/Quality';
import { sharedUniforms } from '../core/uniforms';
import { Sky } from '../world/Sky';
import { Ocean } from '../world/Ocean';
import { Lighting } from '../world/Lighting';
import { Terrain } from '../world/Terrain';
import { Landmarks } from '../world/Landmarks';
import { RockScatter } from '../world/RockScatter';
import { Life } from '../life/Life';
import { Submarine } from '../sub/Submarine';
import { AudioEngine } from '../audio/AudioEngine';
import { applyWaterAbsorption } from '../fx/waterAbsorption';
import { CameraDirector, type CameraMode } from '../camera/CameraDirector';
import { Interior } from '../interior/Interior';
import { clamp, wrap360 } from '../core/MathUtil';

const app = document.getElementById('app')!;
const boot = document.getElementById('boot')!;
const bootBar = document.getElementById('boot-bar') as HTMLElement;
const bootLabel = document.getElementById('boot-label') as HTMLElement;

function bootProgress(p: number, label: string) {
  bootBar.style.width = `${Math.round(p * 100)}%`;
  bootLabel.textContent = label;
}

bootProgress(0.08, 'Starting the plant');
const qualityCtrl = new QualityController('high');
const engine = new Engine(app, qualityCtrl.settings);
bootProgress(0.24, 'Fitting out the boat');

const uniforms = sharedUniforms;
const scene = engine.scene;
const camera = engine.camera;

const sky = new Sky(uniforms);
scene.add(sky.mesh);
bootProgress(0.34, 'Painting the sky');
const envMap = sky.bakeEnvironment(engine.renderer);
scene.environment = envMap;
scene.environmentIntensity = 0.72;

const lighting = new Lighting(scene, uniforms, envMap);
const ocean = new Ocean(uniforms);
scene.add(ocean.group);
const terrain = new Terrain(uniforms);
scene.add(terrain.group);
const landmarks = new Landmarks(uniforms, terrain);
scene.add(landmarks.group);
const rocks = new RockScatter(terrain);
scene.add(rocks.group);
bootProgress(0.46, 'Sounding the shelf');
const life = new Life();
life.init({ uniforms, getHeight: (x, z) => terrain.getHeight(x, z), scene });
bootProgress(0.56, 'Seeding the water column');

const audio = new AudioEngine();

const sub = new Submarine(uniforms);
sub.teleport(0, 0.4, -60, 24);
scene.add(sub.group);
// Landmarks and scatter use plain PBR materials; give them the same
// per-channel water absorption as the shader-built seabed and life.
applyWaterAbsorption(landmarks.group, uniforms);
applyWaterAbsorption(rocks.group, uniforms);
void sub.whenLoaded().then(() => {
  sub.setLights(floodLights, interiorLights, redLights);
  if (sub.usingBlenderArt) toast('RV Erebus exterior loaded');
});
const interior = new Interior(sub.group, qualityCtrl.settings);
void interior.preload().catch((err) => console.warn('[interior] preload failed', err));
bootProgress(0.68, 'Loading survey charts');

const director = new CameraDirector();
const input = new Input(app, {
  onLockChange: (locked) => {
    if (!locked && started && !paused) {
      // pointer lock lost (Esc): show the pause panel rather than trapping input
      setPaused(true);
    }
  },
});

// ------------------------------------------------------------------ UI shell
const ui = document.createElement('div');
ui.innerHTML = `
  <div id="title">
    <div class="kicker">Kermadec Survey · 05:52 local · sea state 3</div>
    <h1>ABYSSAL</h1>
    <div class="sub">RV Erebus · deep ocean research submarine</div>
    <div class="menu">
      <button id="begin">Begin expedition <small>Enter</small></button>
      <button id="yard-btn">Design lab <small>Yard</small></button>
      <button id="controls-btn">Controls <small>?</small></button>
      <button id="about-btn">The boat <small>Info</small></button>
    </div>
    <div class="foot"><b>60 FPS target</b><br/>Apple M2 · WebGL2</div>
  </div>
  <div id="hud">
    <div class="hud-corner hud-tl">
      <div class="hud-readout"><span class="label">Depth</span><span class="value" id="hud-depth">0.0<em>m</em></span></div>
      <div class="hud-readout"><span class="label">Speed</span><span class="value" id="hud-speed">0.0<em>kn</em></span></div>
      <div class="hud-readout"><span class="label">Ballast</span><span class="value" id="hud-ballast">10<em>%</em></span><div class="hud-bar"><i id="hud-ballast-bar"></i></div></div>
    </div>
    <div id="heading-strip"><span>HDG</span><span class="deg" id="hud-heading">024°</span><span class="card" id="hud-cardinal">NNE</span><span class="auto" id="hud-auto">AUTOPILOT</span></div>
    <div class="hud-corner hud-tr">
      <div class="hud-system"><span class="dot" id="dot-flood"></span>Floodlights</div>
      <div class="hud-system"><span class="dot on" id="dot-interior"></span>Interior</div>
      <div class="hud-system"><span class="dot" id="dot-red"></span>Night mode</div>
      <div class="hud-system"><span class="dot on"></span>Telemetry</div>
    </div>
    <div id="prompt"></div>
    <div id="mode-label">CHASE CAMERA · TAB TO CYCLE</div>
  </div>
  <div id="pause">
    <div class="panel">
      <h2>All stop.</h2>
      <p>Esc to resume · the boat is holding station</p>
      <button id="resume">Resume expedition</button>
    </div>
  </div>
  <div id="interior-hud">
    <div class="ih-top"><span id="ih-comp">CONTROL ROOM</span><span id="ih-deck">UPPER DECK</span></div>
    <div id="ih-prompt"></div>
    <div id="ih-card"><h3></h3><p></p></div>
  </div>
  <div id="toast"></div>
  <div id="stats"></div>
`;
app.appendChild(ui);

const titleEl = document.getElementById('title') as HTMLElement;
const hudEl = document.getElementById('hud') as HTMLElement;
const pauseEl = document.getElementById('pause') as HTMLElement;
const promptEl = document.getElementById('prompt') as HTMLElement;
const modeLabel = document.getElementById('mode-label') as HTMLElement;
const toastEl = document.getElementById('toast') as HTMLElement;
const statsEl = document.getElementById('stats') as HTMLElement;
const interiorHudEl = document.getElementById('interior-hud') as HTMLElement;
const ihComp = document.getElementById('ih-comp') as HTMLElement;
const ihDeck = document.getElementById('ih-deck') as HTMLElement;
const ihPrompt = document.getElementById('ih-prompt') as HTMLElement;
const ihCard = document.getElementById('ih-card') as HTMLElement;
const ihCardTitle = ihCard.querySelector('h3') as HTMLElement;
const ihCardBody = ihCard.querySelector('p') as HTMLElement;

let started = false;
let paused = false;
let redLights = false;
let interiorLights = true;
let floodLights = false;
let toastTimer = 0;
let promptTimer = 9;
let simTime = 0;
let throttle = 0;
let rudder = 0;
let planes = 0;
let statsOn = new URLSearchParams(location.search).has('stats');
let freeCamera: { pos: THREE.Vector3; look: THREE.Vector3 } | null = null;

function toast(text: string, ms = 3200) {
  toastEl.textContent = text;
  toastEl.classList.add('visible');
  toastTimer = ms / 1000;
}

function setPaused(v: boolean) {
  if (!started) return;
  paused = v;
  pauseEl.classList.toggle('visible', v);
  input.setEnabled(!v);
  if (v) input.releaseLock();
  else input.requestLock();
  audio.setPaused(v);
}

let interiorLoading = false;
async function toggleInterior() {
  if (interiorLoading) return;
  if (interior.active) {
    interior.exit();
    setCameraMode('chase');
    return;
  }
  interiorLoading = true;
  if (!interior.loaded) toast('Fitting out the pressure hull…', 6000);
  const ok = await interior.enter();
  interiorLoading = false;
  if (ok) {
    setCameraMode('walk');
    modeLabel.textContent = 'ON FOOT · E INTERACT · I EXIT';
    toast('Inside the pressure hull. Walk, climb, look around.', 3400);
    input.requestLock();
  } else {
    toast('Interior failed to load — check the console', 4000);
  }
}

interior.onModeChange = (active) => {
  interiorHudEl.classList.toggle('visible', active);
  document.body.classList.toggle('interior-walk', active);
  if (!active) {
    ihCard.classList.remove('visible');
    ihPrompt.textContent = '';
  }
};
interior.setFootstep((level) => audio.click(150, level * 0.22));

function applyHelmControls(dt: number) {
  if (input.down('KeyW')) throttle += dt * 0.55;
  if (input.down('KeyS')) throttle -= dt * 0.75;
  throttle = clamp(throttle, -0.35, 1);
  if (input.down('ShiftLeft') || input.down('ShiftRight')) throttle = Math.min(1, throttle + dt * 0.5);

  const rudderTarget = (input.down('KeyD') ? 1 : 0) - (input.down('KeyA') ? 1 : 0);
  rudder += (rudderTarget - rudder) * (1 - Math.exp(-4 * dt));
  const planesTarget = (input.down('ArrowDown') ? 1 : 0) - (input.down('ArrowUp') ? 1 : 0);
  planes += (planesTarget - planes) * (1 - Math.exp(-3.2 * dt));

  sub.setHelm({
    throttle,
    rudder,
    planes,
    ballastFlood: input.down('KeyC'),
    ballastBlow: input.down('Space'),
  });
}

function startExpedition() {
  if (started) return;
  started = true;
  boot.classList.add('hide');
  titleEl.classList.add('hidden');
  hudEl.classList.add('visible');
  setTimeout(() => (titleEl.style.display = 'none'), 650);
  director.setMode('chase');
  sub.setBallast(0.5);
  audio.init();
  promptEl.innerHTML =
    '<kbd>W</kbd> throttle &nbsp; <kbd>A</kbd><kbd>D</kbd> rudder &nbsp; <kbd>SPACE</kbd> blow &nbsp; <kbd>C</kbd> flood &nbsp; <kbd>I</kbd> interior &nbsp; <kbd>TAB</kbd> camera';
  promptEl.classList.add('visible');
  promptTimer = 12;
  toast('Cleared to dive. All hands, stations.', 4200);
}
document.getElementById('begin')!.addEventListener('click', startExpedition);
document.getElementById('yard-btn')!.addEventListener('click', () => {
  location.hash = '#/yard';
});
document.getElementById('controls-btn')!.addEventListener('click', () => {
  toast('WASD helm · arrows planes · Space blow · C flood · L lights · I interior · E interact · Tab camera', 7000);
});
document.getElementById('about-btn')!.addEventListener('click', () => {
  toast('RV Erebus · 64 m · 1,860 t · test depth 650 m · diesel-electric', 5200);
});
document.getElementById('resume')!.addEventListener('click', () => setPaused(false));
window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' && !started) startExpedition();
  if (e.code === 'Escape' && started) setPaused(!paused);
  if (e.code === 'Backquote') {
    statsOn = !statsOn;
    statsEl.classList.toggle('visible', statsOn);
  }
});

// ------------------------------------------------------------------ game loop
let lastFrame = performance.now();
let fpsAvg = 60;
let hudAccum = 0;
let ready = false;
let frameCount = 0;
const fogAbove = new THREE.Color('#93a9ad');
const fogDeep = new THREE.Color('#06131c');
const waterBgShallow = new THREE.Color('#0a2d35');
const waterBg = new THREE.Color();
const skyBg = new THREE.Color('#05080a');
const backdropColor = new THREE.Color();
const backdropDeep = new THREE.Color();
const fog = new THREE.FogExp2(fogAbove.getHex(), 0.00065);
scene.fog = fog;

function setCameraMode(mode: CameraMode) {
  director.setMode(mode);
  const names: Record<CameraMode, string> = {
    title: 'TITLE',
    chase: 'CHASE CAMERA',
    orbit: 'ORBIT CAMERA',
    helm: 'HELM',
    walk: 'ON FOOT',
    photo: 'PHOTO MODE',
  };
  modeLabel.textContent = `${names[mode]} · TAB TO CYCLE`;
  promptEl.classList.remove('visible');
}

function updateControls(dt: number) {
  if (!started || paused) return;

  if (input.consumePressed('KeyI')) {
    void toggleInterior();
    return;
  }
  if (interior.active) {
    if (interior.atHelm) applyHelmControls(dt);
    return;
  }

  applyHelmControls(dt);

  if (input.consumePressed('Tab')) {
    const order: CameraMode[] = ['chase', 'orbit'];
    const idx = order.indexOf(director.mode);
    setCameraMode(order[(idx + 1) % order.length] ?? 'chase');
    if (director.mode === 'orbit') toast('Drag to orbit · scroll to pull back', 2600);
  }
  if (input.consumePressed('KeyL')) {
    floodLights = !floodLights;
    sub.setLights(floodLights, interiorLights, redLights);
    terrain.setFloodlights(floodLights);
    life.setFloodlights(floodLights ? 1 : 0);
    (document.getElementById('dot-flood') as HTMLElement).classList.toggle('on', floodLights);
    toast(floodLights ? 'Floodlights on' : 'Floodlights off', 1200);
  }
  if (input.consumePressed('KeyK')) {
    interiorLights = !interiorLights;
    sub.setLights(floodLights, interiorLights, redLights);
    (document.getElementById('dot-interior') as HTMLElement).classList.toggle('on', interiorLights);
    toast(interiorLights ? 'Interior lighting on' : 'Interior lighting off', 1200);
  }
  if (input.consumePressed('KeyN')) {
    redLights = !redLights;
    sub.setLights(floodLights, interiorLights, redLights);
    (document.getElementById('dot-red') as HTMLElement).classList.toggle('on', redLights);
    document.body.classList.toggle('night-red', redLights);
    toast(redLights ? 'Red night lighting' : 'White lighting', 1200);
  }
  if (input.consumePressed('KeyG')) {
    if (sub.state.autoDepth !== null) {
      sub.setAutoDepth(null);
      toast('Autopilot depth disengaged', 1500);
    } else {
      sub.setAutoDepth(Math.max(4, sub.state.depth));
      toast(`Autopilot holding ${sub.state.depth.toFixed(0)} m`, 1800);
    }
    (document.getElementById('hud-auto') as HTMLElement).classList.toggle('on', sub.state.autoDepth !== null);
  }
  if (input.consumePressed('KeyH')) {
    if (sub.state.autoHeading !== null) {
      sub.setAutoHeading(null);
      toast('Autopilot heading disengaged', 1500);
    } else {
      sub.setAutoHeading(wrap360(sub.state.heading));
      toast(`Autopilot heading ${wrap360(sub.state.heading).toFixed(0)}°`, 1800);
    }
  }
}

function updateHud(dt: number) {
  hudAccum += dt;
  if (hudAccum < 0.1) return;
  hudAccum = 0;
  const s = sub.state;
  (document.getElementById('hud-depth') as HTMLElement).innerHTML = `${Math.max(0, s.depth).toFixed(1)}<em>m</em>`;
  (document.getElementById('hud-speed') as HTMLElement).innerHTML = `${s.speedKnots.toFixed(1)}<em>kn</em>`;
  (document.getElementById('hud-ballast') as HTMLElement).innerHTML = `${Math.round(s.ballast * 100)}<em>%</em>`;
  (document.getElementById('hud-ballast-bar') as HTMLElement).style.width = `${Math.round(s.ballast * 100)}%`;
  (document.getElementById('hud-heading') as HTMLElement).textContent = `${Math.round(wrap360(s.heading)).toString().padStart(3, '0')}°`;
  const cardinals = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  (document.getElementById('hud-cardinal') as HTMLElement).textContent = cardinals[Math.round(wrap360(s.heading) / 22.5) % 16];
  (document.getElementById('hud-auto') as HTMLElement).classList.toggle('on', s.autoDepth !== null || s.autoHeading !== null);

  if (interior.active) {
    const h = interior.hud;
    if (ihComp.textContent !== h.comp) ihComp.textContent = h.comp;
    if (ihDeck.textContent !== h.deck.toUpperCase()) ihDeck.textContent = h.deck.toUpperCase();
    if (ihPrompt.textContent !== h.prompt) ihPrompt.textContent = h.prompt;
    const cardOn = Boolean(h.station);
    ihCard.classList.toggle('visible', cardOn);
    if (cardOn) {
      if (ihCardTitle.textContent !== h.station) ihCardTitle.textContent = h.station;
      if (ihCardBody.textContent !== h.detail) ihCardBody.textContent = h.detail;
    }
  }

  if (promptTimer > 0) {
    promptTimer -= hudAccum + 0.1;
    if (promptTimer <= 0) promptEl.classList.remove('visible');
  }
}

function updateStats() {
  if (!statsOn) return;
  const info = engine.renderer.info;
  const q = qualityCtrl.settings;
  const fps = fpsAvg.toFixed(0);
  statsEl.textContent =
    `ABYSSAL / ${q.tier.toUpperCase()} / scale ${q.renderScale.toFixed(2)}\n` +
    `fps ${fps}  draws ${info.render.calls}  tris ${(info.render.triangles / 1e6).toFixed(2)}M\n` +
    `depth ${sub.state.depth.toFixed(1)}m  spd ${sub.state.speedKnots.toFixed(1)}kn  hdg ${sub.state.heading.toFixed(0)}°\n` +
    `mode ${director.mode}${interior.active ? ` / ${interior.currentCompartment}` : ''}  ballast ${(sub.state.ballast * 100).toFixed(0)}%  camera y ${camera.position.y.toFixed(1)}`;
}

qualityCtrl.onChange = (q) => {
  engine.applyQuality(q);
  ocean.setQuality(q.renderScale < 1);
  terrain.setQuality(q);
  landmarks.setQuality(q);
  rocks.setQuality(q);
  life.setQuality(q);
  interior.setQuality(q);
};

function stepWorld(dt: number, withAudio = true) {
  if (dt > 0) {
    sub.update(dt, simTime);
    sub.physics.resolveGround((x, z) => terrain.getHeight(x, z));
    lighting.update(sub.position, sub.depth > 1.5, simTime);
    terrain.update({ dt, camera });
  }

  ocean.update(camera);
  sky.update(camera);
  if (interior.active) {
    interior.update(dt, camera, input);
  } else if (freeCamera) {
    camera.position.copy(freeCamera.pos);
    camera.lookAt(freeCamera.look);
  } else {
    director.update(camera, sub, Math.min(dt, 0.05), input, simTime);
    // camera stays above the seabed in exterior views
    if (director.mode === 'chase' || director.mode === 'orbit' || director.mode === 'title') {
      const floor = terrain.getHeight(camera.position.x, camera.position.z) + 1.4;
      if (camera.position.y < floor) camera.position.y = floor;
    }
  }

  const camUnderwater = camera.position.y < 0.15;
  // A camera-side fill underwater: the key light is above, so without this a
  // near hull in shadow becomes a flat silhouette. It follows the viewer like
  // a dive light's spill, without adding another shadow-casting light.
  if (camUnderwater) {
    lighting.fill.position.copy(camera.position);
    lighting.fill.position.y += 14;
    lighting.fill.position.x += 9;
    lighting.fill.position.z -= 6;
  }
  uniforms.uUnderwater.value = camUnderwater ? 1 : 0;
  uniforms.uCameraDepth.value = Math.max(0, -camera.position.y);
  uniforms.uFogDensity.value = camUnderwater
    ? 0.005 + Math.min(0.006, uniforms.uCameraDepth.value * 0.000012)
    : 0.0005;
  // The dome and the seam ring are above-water props: from below, the ocean
  // surface itself closes the view and the sky is only reachable through a
  // bright Snell window computed in the water shader.
  sky.mesh.visible = !camUnderwater;
  ocean.horizon.visible = !camUnderwater;

  engine.setUnderwater(camUnderwater, Math.max(0, -camera.position.y));
  engine.post.setInterior(interior.active);
  lighting.setInterior(interior.active);
  scene.environmentIntensity = interior.active ? 0.16 : camUnderwater ? 0.5 : 0.72;
  // Underwater, the per-channel absorption in the water-aware materials does
  // the fogging; Three's grey FogExp2 would double-count and wash it out. The
  // clear colour matches the far scatter so the ocean's horizon seam vanishes.
  if (camUnderwater) {
    const d = clamp(-camera.position.y / 520, 0, 1);
    waterBg.copy(waterBgShallow).lerp(fogDeep, d);
    engine.renderer.setClearColor(skyBg, 1);
    fog.color.copy(waterBg);
    fog.density = 0.00001;

    // Match the water backdrop to the far scatter used by waterFog().
    backdropColor.copy(uniforms.uScatter.value).multiplyScalar(0.52);
    backdropDeep.copy(uniforms.uWaterDeep.value).multiplyScalar(0.95);
    backdropColor.lerp(backdropDeep, clamp(-camera.position.y / 300, 0, 1));
    ocean.backdropMaterial.uniforms.uColor.value.copy(backdropColor);
    ocean.backdrop.visible = true;
  } else {
    engine.renderer.setClearColor(skyBg, 1);
    fog.color.copy(fogAbove);
    fog.density = 0.00065;
    ocean.backdrop.visible = false;
  }

  engine.post.setTime(simTime);

  life.update({
    time: simTime,
    dt,
    camera,
    sub,
    underwater: camUnderwater && !interior.active,
    quality: qualityCtrl.settings,
  });

  if (withAudio) {
    const subState = sub.state;
    audio.update(dt, {
      throttle,
      rpm: subState.rpm,
      speedKnots: subState.speedKnots,
      depth: Math.max(0, subState.depth),
      underwater: camUnderwater,
    });
  }
}

function animate() {
  requestAnimationFrame(animate);
  const now = performance.now();
  const rawDt = Math.min((now - lastFrame) / 1000, 0.1);
  lastFrame = now;
  if (rawDt > 0.0005) fpsAvg = fpsAvg * 0.92 + (1 / rawDt) * 0.08;
  const dt = paused ? 0 : rawDt;
  simTime += dt;
  uniforms.uTime.value = simTime;
  uniforms.uWaveTime.value = simTime;

  updateControls(rawDt);
  stepWorld(dt);

  if (!ready) {
    bootProgress(0.9, 'Compiling shaders');
  }

  engine.render(rawDt);
  frameCount++;

  if (!ready && frameCount >= 2) {
    ready = true;
    bootProgress(1, 'Ready');
    setTimeout(() => boot.classList.add('hide'), 300);
    (window as unknown as Record<string, unknown>).__ABYSSAL_READY__ = true;
  }

  qualityCtrl.sample(rawDt * 1000);
  updateHud(rawDt);
  updateStats();
  input.endFrame();

  if (toastTimer > 0) {
    toastTimer -= rawDt;
    if (toastTimer <= 0) toastEl.classList.remove('visible');
  }
}

// debugging / QA API
const api = {
  THREE,
  engine,
  scene,
  camera,
  sub,
  interior,
  director,
  uniforms,
  terrain,
  landmarks,
  rocks,
  life,
  audio,
  /** Reads back a 32x32 direct scene render (no post) as coarse RGB stats. */
  probe: () => {
    const size = 32;
    const rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.UnsignedByteType });
    const prev = engine.renderer.getRenderTarget();
    engine.renderer.setRenderTarget(rt);
    engine.renderer.render(scene, camera);
    const buf = new Uint8Array(size * size * 4);
    engine.renderer.readRenderTargetPixels(rt, 0, 0, size, size, buf);
    engine.renderer.setRenderTarget(prev);
    rt.dispose();
    let r = 0, g = 0, b = 0, white = 0;
    const grid: string[] = [];
    for (let i = 0; i < size * size; i++) {
      const cr = buf[i * 4], cg = buf[i * 4 + 1], cb = buf[i * 4 + 2];
      r += cr; g += cg; b += cb;
      if (cr > 240 && cg > 240 && cb > 240) white++;
      if (i % 16 === 0) grid.push(`${cr},${cg},${cb}`);
    }
    const n = size * size;
    return {
      avg: [Math.round(r / n), Math.round(g / n), Math.round(b / n)],
      whitePct: Math.round((white / n) * 100),
      row0: grid.slice(0, 4).join(' | '),
      fog: scene.fog ? (scene.fog as THREE.FogExp2).color.getHexString() : null,
      clear: engine.renderer.getClearColor(new THREE.Color()).getHexString(),
      camY: +camera.position.y.toFixed(2),
      objects: scene.children.map((o) => `${o.name || o.type}${o.visible ? '' : '(off)'}`),
    };
  },
  setMode: (m: CameraMode) => setCameraMode(m),
  teleport: (x: number, y: number, z: number, heading = 0) => sub.teleport(x, y, z, heading),
  setStarted: () => startExpedition(),
  toggleInterior: () => void toggleInterior(),
  setPaused,
  setFreeCamera: (pos: [number, number, number], look: [number, number, number]) => {
    freeCamera = {
      pos: new THREE.Vector3(pos[0], pos[1], pos[2]),
      look: new THREE.Vector3(look[0], look[1], look[2]),
    };
    if (!started) startExpedition();
  },
  clearFreeCamera: () => {
    freeCamera = null;
  },
  /** Advance simulation + camera synchronously (tab-throttling-proof QA). */
  simulate: (seconds: number, step = 1 / 60) => {
    const n = Math.max(1, Math.min(9000, Math.ceil(seconds / step)));
    for (let i = 0; i < n; i++) {
      simTime += step;
      uniforms.uTime.value = simTime;
      uniforms.uWaveTime.value = simTime;
      // Helm keys act on the simulation, not on the render loop: without this
      // a QA script can hold W forever and the boat never moves.
      if (started && !interior.active) applyHelmControls(step);
      stepWorld(step, false);
      input.endFrame();
    }
    engine.post.setTime(simTime);
    engine.render(step);
    return {
      time: +simTime.toFixed(2),
      cam: camera.position.toArray().map((v) => +v.toFixed(1)),
      sub: sub.position.toArray().map((v) => +v.toFixed(1)),
      state: sub.state,
    };
  },
  quality: qualityCtrl,
};
(window as unknown as Record<string, unknown>).__ABYSSAL__ = api;

animate();
