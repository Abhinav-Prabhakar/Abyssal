import * as THREE from 'three';
import type { HelmInput, SubState } from '../core/contracts';
import { clamp, shortestAngle, wrap360 } from '../core/MathUtil';
import { waveHeight, waveSlope } from '../world/waves';

const MASS = 1_860_000;
const G = 9.81;
const RHO = 1025;
const WEIGHT = MASS * G;
const MAX_THRUST = 520_000;

interface Runtime {
  throttle: number;
  rudder: number;
  planes: number;
  targetBallast: number;
  ballast: number;
  rpm: number;
  air: number;
  battery: number;
  autoDepth: number | null;
  autoHeading: number | null;
  lightState: [boolean, boolean, boolean];
}

export class SubmarinePhysics {
  position = new THREE.Vector3(0, 0, -60);
  quaternion = new THREE.Quaternion();
  velocity = new THREE.Vector3();
  angular = new THREE.Vector3();

  runtime: Runtime = {
    throttle: 0,
    rudder: 0,
    planes: 0,
    targetBallast: 0.1,
    ballast: 0.1,
    rpm: 0,
    air: 100,
    battery: 100,
    autoDepth: null,
    autoHeading: null,
    lightState: [false, true, false],
  };

  private command: HelmInput = {
    throttle: 0,
    rudder: 0,
    planes: 0,
    ballastFlood: false,
    ballastBlow: false,
  };
  private helmOffset = 0;
  private time = 0;

  get forward(): THREE.Vector3 {
    return new THREE.Vector3(0, 0, 1).applyQuaternion(this.quaternion);
  }

  get up(): THREE.Vector3 {
    return new THREE.Vector3(0, 1, 0).applyQuaternion(this.quaternion);
  }

  get right(): THREE.Vector3 {
    return new THREE.Vector3(1, 0, 0).applyQuaternion(this.quaternion);
  }

  get depth(): number {
    return -this.position.y;
  }

  get speedKnots(): number {
    return this.velocity.length() * 1.94384;
  }

  setCommand(input: Partial<HelmInput>) {
    Object.assign(this.command, input);
  }

  setAutoDepth(v: number | null) {
    this.runtime.autoDepth = v;
  }

  setAutoHeading(v: number | null) {
    this.runtime.autoHeading = v;
  }

  teleport(x: number, y: number, z: number, headingDeg = 0) {
    this.position.set(x, y, z);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (headingDeg * Math.PI) / 180);
    this.quaternion.copy(q);
    this.velocity.set(0, 0, 0);
    this.angular.set(0, 0, 0);
  }

  state(): SubState {
    const forward = this.forward;
    const right = this.right;
    const pitch = Math.asin(clamp(forward.y, -1, 1));
    const roll = Math.asin(clamp(right.y, -1, 1));
    return {
      depth: this.depth,
      speedKnots: this.speedKnots,
      heading: wrap360((Math.atan2(forward.x, forward.z) * 180) / Math.PI),
      pitch: (pitch * 180) / Math.PI,
      roll: (roll * 180) / Math.PI,
      ballast: this.runtime.ballast,
      battery: this.runtime.battery,
      air: this.runtime.air,
      rpm: this.runtime.rpm,
      autoDepth: this.runtime.autoDepth,
      autoHeading: this.runtime.autoHeading,
    };
  }

  /** dt is expected to be 1/120 from the fixed-step accumulator. */
  update(dt: number, time: number) {
    this.time = time;
    const r = this.runtime;
    const forward = this.forward;
    const up = this.up;

    // ---- commanded throttle / rudder / planes are lagged like the real gear
    const targetThrottle = this.command.throttle;
    r.throttle += (targetThrottle - r.throttle) * (1 - Math.exp(-2.0 * dt));
    r.rpm += (Math.abs(r.throttle) - r.rpm) * (1 - Math.exp(-(r.throttle > r.rpm ? 0.55 : 0.3) * dt));

    let targetRudder = this.command.rudder;
    let targetPlanes = this.command.planes;

    if (r.autoHeading !== null) {
      const err = shortestAngle(wrap360(this.state().heading), r.autoHeading);
      targetRudder = clamp(err * 0.018, -1, 1);
    }
    if (r.autoDepth !== null) {
      const depthErr = r.autoDepth - this.depth;
      const forwardY = forward.y;
      const desiredPitch = clamp(depthErr * 0.035, -0.35, 0.35); // + = nose up target
      // planes input +1 = dive, so counter the pitch error
      targetPlanes = clamp(-(desiredPitch - forwardY) * 3.2, -1, 1);
    }

    r.rudder += (targetRudder - r.rudder) * (1 - Math.exp(-2.8 * dt));
    r.planes += (targetPlanes - r.planes) * (1 - Math.exp(-2.2 * dt));

    // ---- ballast (flood / blow through the vent manifold)
    const flooding = this.command.ballastFlood;
    const blowing = this.command.ballastBlow;
    if (flooding && r.air > 2) r.ballast = Math.min(1, r.ballast + dt / 18);
    if (blowing) r.ballast = Math.max(0, r.ballast - dt / 12);
    if (blowing && r.ballast > 0.02) r.air = Math.max(0, r.air - dt * 1.7);
    if (!blowing && this.position.y > -4 && r.air < 100) r.air = Math.min(100, r.air + dt * 2.5);
    if (!flooding && !blowing) {
      // trim slowly toward neutral if neither vent is held? No: water stays put.
    }

    // ---- forces
    const force = new THREE.Vector3(0, -WEIGHT, 0);
    const submerged = THREE.MathUtils.smoothstep(-this.position.y, -4.4, 4.4);
    const buoyFactor = 1 + (0.5 - r.ballast) * 0.36;
    const buoyancy = WEIGHT * buoyFactor * submerged;
    force.y += buoyancy;

    // Reserve buoyancy only when the tanks are actually blown. A neutral boat
    // must be free to submerge; otherwise the surface never releases it.
    if (this.position.y > -3 && r.ballast < 0.4) {
      const reserve = (0.4 - r.ballast) * 2.2 * clamp((this.position.y + 4) / 4, 0, 1);
      force.y += WEIGHT * reserve;
    }

    // wave bobbing only when actually floating on the surface
    if (this.position.y > -2.5 && r.ballast < 0.4) {
      const wave = waveHeight(this.position.x, this.position.z, time, 1.0);
      const heel = Math.exp(-Math.max(this.position.y, -4.5) / 4.0);
      force.y += (wave - this.position.y * 0.6) * WEIGHT * 0.18 * heel;
      force.y -= this.velocity.y * MASS * 1.5 * heel;
      const [sx, sz] = waveSlope(this.position.x, this.position.z, time, 1.0);
      const pitchSlope = sx * 0.45;
      const rollSlope = sz * 0.55;
      // gentle wave-driven pitch/roll torques (body axes)
      const bodyTorque = new THREE.Vector3(
        -pitchSlope * WEIGHT * 0.8,
        0,
        -rollSlope * WEIGHT * 0.8,
      ).applyQuaternion(this.quaternion.clone().invert());
      force.x += 0; // handled below

      // ---- thrust & anisotropic drag in body space
      const qInv = this.quaternion.clone().invert();
      const velBody = this.velocity.clone().applyQuaternion(qInv);
      const dragBody = new THREE.Vector3(
        -0.5 * RHO * 170 * velBody.x * Math.abs(velBody.x),
        -0.5 * RHO * 620 * velBody.y * Math.abs(velBody.y),
        -0.5 * RHO * 18 * velBody.z * Math.abs(velBody.z),
      );
      const dragWorld = dragBody.applyQuaternion(this.quaternion);
      force.add(dragWorld);
      force.addScaledVector(forward, r.throttle * MAX_THRUST * (0.3 + 0.7 * r.rpm));

      // vertical damping / added mass
      force.y -= this.velocity.y * MASS * 0.18;

      // Planes and hull angle of attack generate a vertical force. Without it
      // a pitched boat coasts along its axis and never changes depth.
      const velLen = Math.max(this.velocity.length(), 0.4);
      const velPitch = Math.asin(clamp(this.velocity.y / velLen, -1, 1));
      const aoa = Math.asin(clamp(forward.y, -1, 1)) - velPitch;
      force.y += Math.sin(aoa) * Math.min(velLen, 8) * 4.2e6;
      force.y -= r.planes * Math.min(velLen, 8) * 1.1e6;

      const accel = force.divideScalar(MASS * 1.12);
      this.velocity.addScaledVector(accel, dt);
      this.position.addScaledVector(this.velocity, dt);

      // torques
      const speed = Math.max(this.velocity.length(), 0.2);
      const torque = new THREE.Vector3();
      const q = Math.min(speed, 6.0);
      torque.x += r.planes * 8.0e6 * q * q;
      torque.y += r.rudder * 6.0e6 * q * q;
      // heel outward in turns + metacentric restoring
      const fwdY = forward.y;
      torque.x += fwdY * 3.0e8;
      const right = this.right;
      const roll = Math.asin(clamp(right.y, -1, 1));
      torque.z += this.angular.y * speed * 4.0e7;
      torque.z -= roll * 1.4e8;
      torque.add(bodyTorque);

      // angular damping
      torque.x -= this.angular.x * 1.35e9;
      torque.y -= this.angular.y * 1.5e9;
      torque.z -= this.angular.z * 7.0e7;

      const inertia = new THREE.Vector3(9.0e8, 9.0e8, 8.0e7);
      this.angular.x += (torque.x / inertia.x) * dt;
      this.angular.y += (torque.y / inertia.y) * dt;
      this.angular.z += (torque.z / inertia.z) * dt;
      this.integrateRotation(dt);

      // battery
      r.battery = Math.max(0, r.battery - dt * (0.003 + 0.012 * Math.abs(r.throttle)));
      return;
    }

    // ---- fully submerged: the same core forces, richer drag
    const qInv = this.quaternion.clone().invert();
    const velBody = this.velocity.clone().applyQuaternion(qInv);
    const dragBody = new THREE.Vector3(
      -0.5 * RHO * 190 * velBody.x * Math.abs(velBody.x),
      -0.5 * RHO * 800 * velBody.y * Math.abs(velBody.y),
      -0.5 * RHO * 18 * velBody.z * Math.abs(velBody.z),
    );
    force.add(dragBody.applyQuaternion(this.quaternion));
    force.addScaledVector(forward, r.throttle * MAX_THRUST * (0.3 + 0.7 * r.rpm));
    force.y -= this.velocity.y * MASS * 0.35;

    // Hydrodynamic lift from angle of attack: this is what turns a pitch
    // command into a change of depth once the boat has way on.
    const velLen = Math.max(this.velocity.length(), 0.4);
    const velPitch = Math.asin(clamp(this.velocity.y / velLen, -1, 1));
    const aoa = Math.asin(clamp(forward.y, -1, 1)) - velPitch;
    force.y += Math.sin(aoa) * Math.min(velLen, 8) * 1.5e7;
    force.y -= r.planes * Math.min(velLen, 8) * 3.4e6;

    const accel = force.divideScalar(MASS * 1.15);
    this.velocity.addScaledVector(accel, dt);
    this.position.addScaledVector(this.velocity, dt);

    const speed = Math.max(this.velocity.length(), 0.2);
    const torque = new THREE.Vector3();
    const q = Math.min(speed, 6.0);
    torque.x += r.planes * 8.0e6 * q * q;
    torque.y += r.rudder * 6.0e6 * q * q;
    torque.x += forward.y * 3.0e8;
    const right = this.right;
    const roll = Math.asin(clamp(right.y, -1, 1));
    torque.z += this.angular.y * speed * 4.2e7;
    torque.z -= roll * 1.6e8;
    torque.x -= this.angular.x * 1.4e9;
    torque.y -= this.angular.y * 1.55e9;
    torque.z -= this.angular.z * 7.5e7;

    const inertia = new THREE.Vector3(9.0e8, 9.0e8, 8.0e7);
    this.angular.x += (torque.x / inertia.x) * dt;
    this.angular.y += (torque.y / inertia.y) * dt;
    this.angular.z += (torque.z / inertia.z) * dt;
    this.integrateRotation(dt);

    r.battery = Math.max(0, r.battery - dt * (0.0025 + 0.011 * Math.abs(r.throttle)));
  }

  private integrateRotation(dt: number) {
    const wx = this.angular.x * dt;
    const wy = this.angular.y * dt;
    const wz = this.angular.z * dt;
    const dq = new THREE.Quaternion().setFromEuler(new THREE.Euler(wx, wy, wz, 'XYZ'));
    this.quaternion.multiply(dq);
    this.quaternion.normalize();
  }

  /** Keeps the boat out of the seabed. `heightAt` returns seabed Y. */
  resolveGround(heightAt: (x: number, z: number) => number) {
    const points = [
      [0, 0, 28],
      [0, 0, 18],
      [0, 0, 0],
      [0, 0, -18],
      [0, 0, -28],
      [0, -4.2, 0],
      [4.2, 0, 0],
      [-4.2, 0, 0],
    ];
    for (const [lx, ly, lz] of points) {
      const local = new THREE.Vector3(lx, ly, lz).applyQuaternion(this.quaternion).add(this.position);
      const ground = heightAt(local.x, local.z);
      const clearance = local.y - ground;
      if (clearance < 0.9) {
        this.position.y += 0.9 - clearance;
        if (this.velocity.y < 0) this.velocity.y *= -0.15;
        this.velocity.multiplyScalar(0.992);
      }
    }
  }
}
