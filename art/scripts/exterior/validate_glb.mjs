/**
 * Validate the exported exterior GLBs with the same loader the app uses.
 *
 * Three.js GLTFLoader reserves `extras.pivot` for an array written by Blender's
 * own exporter.  A string value there replaces the node translation with NaN,
 * so this check fails loudly if that key ever comes back.
 *
 * Usage (from the project root):
 *   node art/scripts/exterior/validate_glb.mjs
 */
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const MODELS = [
  { file: "sub_exterior.glb", tris: 71032 },
  { file: "sub_exterior_lod1.glb", tris: 29745 },
  { file: "sub_exterior_lod2.glb", tris: 8390 },
];

const PIVOT_POS = {
  PIVOT_propeller: [0, 0, -30.55],
  PIVOT_rudder: [0, 0, -31.24],
  PIVOT_plane_port: [-1.75, -0.2, -26.4],
  PIVOT_plane_stbd: [1.75, -0.2, -26.4],
  PIVOT_periscope: [-0.35, 6.08, 8.3],
  PIVOT_mast_radar: [0.35, 6.08, 7.2],
  PIVOT_manipulator: [2.2, -3.55, 22.0],
};

const SOCKETS = [
  "SOCKET_floodlight_1", "SOCKET_floodlight_2",
  "SOCKET_floodlight_3", "SOCKET_floodlight_4",
  "SOCKET_nav_port", "SOCKET_nav_stbd", "SOCKET_strobe",
  "SOCKET_hatch_bridge", "SOCKET_hatch_forward", "SOCKET_docking",
];

const MODEL_DIR = new URL("../../../public/models/", import.meta.url);

function fail(message) {
  throw new Error(message);
}

function close(a, b, tol = 1e-3) {
  return Math.abs(a - b) <= tol;
}

function readGlb(name) {
  const data = fs.readFileSync(fileURLToPath(new URL(name, MODEL_DIR)));
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  if (magic !== 0x46546c67 || version !== 2) fail(`${name}: not a GLB v2`);
  let offset = 12;
  let json = null;
  let binLength = 0;
  while (offset < data.byteLength) {
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    offset += 8;
    const chunk = data.subarray(offset, offset + length);
    offset += length;
    if (type === 0x4e4f534a) {
      const text = new TextDecoder().decode(chunk);
      if (text.includes("NaN") || text.includes("Infinity")) {
        fail(`${name}: non-JSON numeric literal in JSON chunk`);
      }
      json = JSON.parse(text);
    } else if (type === 0x004e4942) {
      binLength = length;
    }
  }
  if (!json) fail(`${name}: missing JSON chunk`);
  return { data, json, binLength };
}

function triangleCount(json) {
  let tris = 0;
  const used = new Set();
  for (const node of json.nodes || []) {
    if (node.mesh === undefined || used.has(node.mesh)) continue;
    used.add(node.mesh);
    for (const prim of json.meshes[node.mesh].primitives) {
      const count = prim.indices !== undefined
        ? json.accessors[prim.indices].count
        : json.accessors[prim.attributes.POSITION].count;
      tris += count / 3;
    }
  }
  return tris;
}

function loadWithThree(data) {
  const buffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
  return new Promise((resolve, reject) => {
    new GLTFLoader().parse(buffer, "", resolve, reject);
  });
}

let bad = 0;
for (const spec of MODELS) {
  try {
    const { data, json } = readGlb(spec.file);
    const nodes = json.nodes || [];
    const byName = new Map(nodes.map((n) => [n.name, n]));

    // 1. raw JSON checks
    for (const name of Object.keys(PIVOT_POS)) {
      const node = byName.get(name);
      if (!node) fail(`${spec.file}: missing node ${name}`);
      if (!Array.isArray(node.translation) || node.translation.length !== 3) {
        fail(`${spec.file}: ${name} has no translation array`);
      }
      if (!node.translation.every(Number.isFinite)) {
        fail(`${spec.file}: ${name} has non-finite translation ${node.translation}`);
      }
      const extras = node.extras || {};
      if (extras.pivot !== undefined) {
        fail(`${spec.file}: ${name} uses reserved extras.pivot`);
      }
      if (extras.pivot_name !== name) {
        fail(`${spec.file}: ${name} missing extras.pivot_name`);
      }
      const want = PIVOT_POS[name];
      for (let i = 0; i < 3; i++) {
        if (!close(node.translation[i], want[i], 0.002)) {
          fail(`${spec.file}: ${name} translation ${node.translation} != ${want}`);
        }
      }
    }
    for (const name of SOCKETS) {
      const node = byName.get(name);
      if (!node) fail(`${spec.file}: missing socket node ${name}`);
      if (node.extras?.socket !== undefined) {
        fail(`${spec.file}: ${name} uses reserved extras.socket`);
      }
      if (node.extras?.socket_name !== name) {
        fail(`${spec.file}: ${name} missing extras.socket_name`);
      }
    }

    // 2. three.js load path
    const gltf = await loadWithThree(data);
    gltf.scene.updateMatrixWorld(true);
    const found = [];
    gltf.scene.traverse((o) => {
      if (o.name.startsWith("PIVOT_")) found.push(o);
    });
    if (found.length !== Object.keys(PIVOT_POS).length) {
      fail(`${spec.file}: three found ${found.length} pivots`);
    }
    for (const pivot of found) {
      if (!pivot.position.toArray().every(Number.isFinite)) {
        fail(`${spec.file}: three ${pivot.name} position is ${pivot.position.toArray()}`);
      }
      const want = PIVOT_POS[pivot.name];
      if (!want) fail(`${spec.file}: unexpected pivot ${pivot.name}`);
      for (let i = 0; i < 3; i++) {
        if (!close(pivot.position.getComponent(i), want[i], 0.002)) {
          fail(`${spec.file}: three ${pivot.name} position ${pivot.position.toArray()}`);
        }
      }
      if (pivot.children.length !== 1) {
        fail(`${spec.file}: ${pivot.name} has ${pivot.children.length} children`);
      }
    }

    // 3. child geometry must be attached at the pivot, not at the origin
    const prop = gltf.scene.getObjectByName("PIVOT_propeller");
    const propBox = new THREE.Box3().setFromObject(prop.children[0]);
    if (propBox.max.z > -28 || propBox.min.z < -33) {
      fail(`${spec.file}: propeller body is not at the stern (${propBox.min.z}..${propBox.max.z})`);
    }
    const rudder = gltf.scene.getObjectByName("PIVOT_rudder");
    const rudderBox = new THREE.Box3().setFromObject(rudder.children[0]);
    if (rudderBox.max.z > -30.5) {
      fail(`${spec.file}: rudder body is not at the stern (${rudderBox.max.z})`);
    }

    // 4. rotating the pivot must keep the child at the pivot
    const before = prop.position.clone();
    prop.rotation.z = Math.PI / 4;
    gltf.scene.updateMatrixWorld(true);
    if (!prop.position.equals(before)) fail(`${spec.file}: propeller pivot moved`);
    if (!prop.children[0].getWorldPosition(new THREE.Vector3()).equals(before)) {
      fail(`${spec.file}: propeller child left its pivot`);
    }

    // 5. overall envelope
    const box = new THREE.Box3().setFromObject(gltf.scene);
    const size = box.getSize(new THREE.Vector3());
    if (Math.abs(size.z - 64) > 0.2) fail(`${spec.file}: length ${size.z}`);
    if (Math.abs(size.y - 17.6) > 0.2) fail(`${spec.file}: height ${size.y}`);
    if (Math.abs(size.x - 10.8) > 0.2) fail(`${spec.file}: width ${size.x}`);
    if (box.max.z < 31.5) fail(`${spec.file}: bow not at +Z`);

    const tris = triangleCount(json);
    if (tris !== spec.tris) fail(`${spec.file}: ${tris} tris != ${spec.tris}`);
    console.log(`OK ${spec.file}: ${tris} tris, bbox ${size.toArray().map(v => v.toFixed(3)).join(" x ")}, 7 finite pivots, 10 sockets`);
  } catch (error) {
    bad++;
    console.error(`FAIL ${spec.file}: ${error.message}`);
  }
}

if (bad > 0) process.exit(1);
console.log("All exterior GLBs parsed clean with three.js GLTFLoader.");
