import * as THREE from 'three';
import type { SubmarineApi } from '../core/contracts';
import { clamp, damp, shortestAngle, wrap360 } from '../core/MathUtil';
import { waveHeight } from '../world/waves';

export type CameraMode = 'title' | 'chase' | 'orbit' | 'helm' | 'walk' | 'photo';

export interface CameraInput {
  mouseDX: number;
  mouseDY: number;
  wheel: number;
  down(code: string): boolean;
}

/**
 * Camera director: title orbit, spring chase, free orbit, helm and walk.
 * Interior modes can be overridden by the walk controller once it is loaded.
 */
export class CameraDirector {
  mode: CameraMode = 'title';
  private orbitYaw = 3.62;
  private orbitPitch = 0.12;
  private orbitRadius = 34;
  private chasePos = new THREE.Vector3(0, 8, -80);
  private chaseLook = new THREE.Vector3();
  private lookYaw = 0;
  private lookPitch = 0;
  private titleTime = 0;
  private currentPos = new THREE.Vector3(30, 10, -80);
  private currentLook = new THREE.Vector3(0, 0, -60);
  private transition = 1;
  private transitionFromPos = new THREE.Vector3();
  private transitionFromLook = new THREE.Vector3();
  private desiredPos = new THREE.Vector3();
  private desiredLook = new THREE.Vector3();
  helmSeat = new THREE.Vector3(0.55, 1.38, 18.4);

  setMode(mode: CameraMode) {
    if (mode === this.mode) return;
    this.transitionFromPos.copy(this.currentPos);
    this.transitionFromLook.copy(this.currentLook);
    this.transition = 0;
    this.mode = mode;
    if (mode === 'chase') {
      this.chasePos.copy(this.currentPos);
    }
  }

  cycleDriveMode() {
    const order: CameraMode[] = ['chase', 'orbit', 'helm'];
    const idx = order.indexOf(this.mode);
    this.setMode(order[(idx + 1) % order.length] ?? 'chase');
  }

  update(camera: THREE.PerspectiveCamera, sub: SubmarineApi, dt: number, input: CameraInput, time: number) {
    const speed = sub.speedKnots;
    const forward = sub.forward.clone().setY(0).normalize();
    const up = new THREE.Vector3(0, 1, 0);

    if (this.mode === 'title') {
      this.titleTime += dt;
      this.orbitYaw += dt * 0.055;
      const radius = 43;
      const target = sub.position.clone().add(new THREE.Vector3(0, 2.6, 0));
      const wave = waveHeight(sub.position.x + 4, sub.position.z, time, 0.8) * 0.6;
      this.desiredPos.set(
        target.x + Math.sin(this.orbitYaw) * radius,
        7.2 + Math.sin(this.titleTime * 0.11) * 2.2 + wave,
        target.z + Math.cos(this.orbitYaw) * radius,
      );
      this.desiredLook.copy(target).add(new THREE.Vector3(0, 0.4, 0));
    } else if (this.mode === 'chase') {
      const flatForward = forward.clone().setY(0).normalize();
      const side = new THREE.Vector3(0, 1, 0).cross(flatForward).normalize();
      const distance = 46 + clamp(speed, 0, 14) * 1.2;
      this.desiredPos
        .copy(sub.position)
        .addScaledVector(flatForward, -distance)
        .addScaledVector(side, 6.5)
        .add(new THREE.Vector3(0, 9.2 + clamp(speed, 0, 14) * 0.1, 0));
      // A submerged boat keeps its chase camera below the waterline: a camera
      // bobbing on the surface cannot see the hull and breaks the illusion.
      if (sub.depth > 4.5) this.desiredPos.y = Math.min(this.desiredPos.y, -1.8);
      this.desiredLook.copy(sub.position).addScaledVector(flatForward, 10).add(new THREE.Vector3(0, 1.5, 0));
      // damped spring arm
      const k = 1 - Math.exp(-2.1 * dt);
      this.chasePos.lerp(this.desiredPos, k);
      this.chaseLook.lerp(this.desiredLook, 1 - Math.exp(-3.2 * dt));
      this.desiredPos.copy(this.chasePos);
      this.desiredLook.copy(this.chaseLook);
      // ocean bob, subtle
      this.desiredPos.y += Math.sin(time * 0.8) * 0.08;
    } else if (this.mode === 'orbit') {
      this.orbitYaw -= input.mouseDX * 1.2;
      this.orbitPitch = clamp(this.orbitPitch + input.mouseDY * 0.7, -0.5, 0.75);
      this.orbitRadius = clamp(this.orbitRadius + input.wheel * 4, 10, 110);
      const target = sub.position.clone().add(new THREE.Vector3(0, 2, 0));
      const cp = Math.cos(this.orbitPitch);
      this.desiredPos.set(
        target.x + Math.sin(this.orbitYaw) * this.orbitRadius * cp,
        target.y + Math.sin(this.orbitPitch) * this.orbitRadius + 4,
        target.z + Math.cos(this.orbitYaw) * this.orbitRadius * cp,
      );
      this.desiredPos.y = Math.max(this.desiredPos.y, -sub.depth - 0.5 + 3);
      this.desiredLook.copy(target);
    } else if (this.mode === 'helm') {
      const seat = this.helmSeat.clone().applyMatrix4(sub.group.matrixWorld);
      this.lookYaw = clamp(this.lookYaw - input.mouseDX, -2.3, 2.3);
      this.lookPitch = clamp(this.lookPitch - input.mouseDY, -0.6, 0.5);
      this.desiredPos.copy(seat);
      // hull vibration and the sea's slow breath
      const rpm = sub.state.rpm;
      this.desiredPos.y += Math.sin(time * 43) * rpm * 0.0015 + Math.sin(time * 0.6) * 0.008;
      const dir = new THREE.Vector3(0, 0, 1)
        .applyAxisAngle(up, this.lookYaw)
        .applyAxisAngle(new THREE.Vector3(1, 0, 0), this.lookPitch);
      dir.applyQuaternion(sub.quaternion);
      this.desiredLook.copy(seat).addScaledVector(dir, 5);
    } else if (this.mode === 'photo') {
      this.orbitYaw -= input.mouseDX;
      this.orbitPitch = clamp(this.orbitPitch + input.mouseDY, -1.2, 1.2);
      const target = sub.position.clone();
      this.desiredPos.set(
        target.x + Math.sin(this.orbitYaw) * this.orbitRadius,
        target.y + Math.sin(this.orbitPitch) * this.orbitRadius,
        target.z + Math.cos(this.orbitYaw) * this.orbitRadius,
      );
      this.desiredLook.copy(target);
    } else {
      // walk mode is driven externally by the walk controller through snap()
      this.desiredPos.copy(this.currentPos);
      this.desiredLook.copy(this.currentLook);
    }

    // transition easing
    if (this.transition < 1) {
      this.transition = Math.min(1, this.transition + dt / 0.8);
      const t = this.transition;
      const e = t * t * (3 - 2 * t);
      this.currentPos.lerpVectors(this.transitionFromPos, this.desiredPos, e);
      this.currentLook.lerpVectors(this.transitionFromLook, this.desiredLook, e);
    } else {
      // follow desired directly for title/chase (already damped), damp for others
      const posK = this.mode === 'chase' ? 1 : 1 - Math.exp(-9 * dt);
      const lookK = this.mode === 'chase' ? 1 : 1 - Math.exp(-12 * dt);
      this.currentPos.lerp(this.desiredPos, posK);
      this.currentLook.lerp(this.desiredLook, lookK);
    }

    camera.position.copy(this.currentPos);
    camera.lookAt(this.currentLook);

    // camera-relative roll for chase: a hint of bank
    if (this.mode === 'chase') {
      const bank = sub.state.roll * 0.0016;
      camera.rotateZ(bank);
    }
    void shortestAngle;
    void wrap360;
    void damp;
  }

  snap(pos: THREE.Vector3, look: THREE.Vector3, mode: CameraMode = 'walk') {
    this.mode = mode;
    this.currentPos.copy(pos);
    this.currentLook.copy(look);
    this.desiredPos.copy(pos);
    this.desiredLook.copy(look);
    this.transition = 1;
  }
}
