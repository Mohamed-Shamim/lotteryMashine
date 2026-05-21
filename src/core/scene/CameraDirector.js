import * as THREE from "three";
import { gsap } from "gsap";
import { EventBus, EVENTS } from "../events/EventBus.js";

export const SHOT_STATES = {
  IDLE: "IDLE",
  TRANSITION: "TRANSITION",
  SETTLING: "SETTLING",
  LOCKED: "LOCKED",
  TRACKING: "TRACKING",
  RELEASE: "RELEASE",
};

const WIDE_SHOT = {
  position: { x: 0, y: 0.85, z: 28 }, // Standardized camera height
  target: { x: 0, y: 0.8, z: 0 }, // Consistent target height
  fov: 22,
};

export class CameraDirector {
  constructor(camera, controls) {
    this.camera = camera;
    this.controls = controls;
    this.focusObject = null;
    this.focusPoint = new THREE.Vector3();
    this.activeTimeline = null;
    this.disposed = false;
    this.isBusy = false;

    // Camera Rig Physics properties
    this.positionVelocity = new THREE.Vector3();
    this.targetVelocity = new THREE.Vector3();
    this.targetPosition = new THREE.Vector3().copy(this.camera.position);
    this.targetLookAt = new THREE.Vector3().copy(this.controls.target);
    this.currentState = SHOT_STATES.IDLE;
    this.noiseTime = 0;

    this.playIntroSequence();
  }

  setState(state) {
    console.log(`[CameraDirector] State transition: ${this.currentState} -> ${state}`);
    this.currentState = state;
  }

  async waitUntilFree() {
    while (this.isBusy && !this.disposed) {
      await new Promise((r) => setTimeout(r, 30));
    }
  }

  async waitForImportantMoment(percent) {
    if (!this.activeTimeline || !this.isBusy) return;
    
    while (this.activeTimeline && this.activeTimeline.progress() < percent && !this.disposed) {
      await new Promise((r) => setTimeout(r, 30));
    }
  }

  playIntroSequence() {
    this.clearFocus();
    
    // Teleport both the target anchors and physical state to prevent visual pops
    this.camera.position.set(-2.5, 2.0, 34);
    this.controls.target.set(0, 0.7, 0);
    this.targetPosition.set(-2.5, 2.0, 34);
    this.targetLookAt.set(0, 0.7, 0);
    this.positionVelocity.set(0, 0, 0);
    this.targetVelocity.set(0, 0, 0);
    
    this.camera.fov = 26;
    this.camera.updateProjectionMatrix();

    this.playShot({
      ...WIDE_SHOT,
      duration: 1.2, // Snappier intro
      ease: "power2.out",
    });
  }

  playDrawOverview() {
    this.clearFocus();
    this.playShot({
      position: { x: 0, y: 0.85, z: 24 },
      target: { x: 0, y: 0.8, z: 0 }, // Consistent target height
      fov: 23,
      duration: 0.35, // Snappier
      ease: "power2.out",
    });
  }

  playGroupIntro(group) {
    this.clearFocus();
    const groupPosition = new THREE.Vector3();
    group.group.getWorldPosition(groupPosition);
    this.playShot({
      position: { x: groupPosition.x * 0.8, y: 0.85, z: 18.0 }, // Lowered height for flatter movement
      target: { x: groupPosition.x, y: 0.8, z: 0.0 }, // Consistent target height
      fov: 22,
      duration: 0.45, // Snappier group zoom-in for fast pick (lowered from 0.8s)
      ease: "power2.out",
    });
  }

  playTransitionShot() {
    this.clearFocus();
    this.playShot({
      position: { x: 0, y: 0.85, z: 22.0 }, // Lowered height for flatter transition
      target: { x: 0, y: 0.8, z: 0.0 },
      fov: 25,
      duration: 0.4, // Snappier transition (lowered from 0.7s)
      ease: "power2.out",
    });
  }

  playDrawCloseup(machine, targetNumber) {
    if (!machine?.group) return;

    this.clearFocus();

    const machinePosition = new THREE.Vector3();
    machine.group.getWorldPosition(machinePosition);
    const cameraX = THREE.MathUtils.clamp(machinePosition.x * 0.65, -7, 7);
    const targetBall = machine.balls.find((ball) => ball.id === targetNumber);

    this.playShot({
      position: { x: cameraX, y: 0.85, z: 11.5 }, // Lowered Y height to align with intro framing
      target: { x: machinePosition.x, y: 0.8, z: 0 }, // Consistent target height
      fov: 20,
      duration: 0.35, // Snappier zoom-in for closeup (lowered from 0.6s)
      ease: "power2.out",
      onComplete: () => {
        this.focusObject = targetBall?.mesh || null;
        if (this.focusObject) {
          this.setState(SHOT_STATES.TRACKING);
        }
      },
    });
  }

  playCelebrationZoom() {
    this.clearFocus();

    this.playShot({
      position: { x: 0, y: 0.85, z: 17 }, // Lowered Y height for flat tracking
      target: { x: 0, y: 0.8, z: 0 }, // Consistent target height
      fov: 18,
      duration: 0.35, // Snappier zoom at end (lowered from 0.6s)
      ease: "power2.out",
      onComplete: () => {
        gsap.delayedCall(0.1, () => { // Snappier transition to wide shot (lowered from 0.4s)
          if (!this.disposed) this.returnToWideShot();
        });
      },
    });
  }

  returnToWideShot() {
    this.clearFocus();
    this.playShot({
      ...WIDE_SHOT,
      duration: 0.7, // Snappier pullback at end (lowered from 1.3s)
      ease: "power2.inOut",
    });
  }

  cutTo(position, target) {
    this.clearFocus();
    if (this.activeTimeline) this.activeTimeline.kill();
    this.isBusy = false;
    
    this.targetPosition.copy(position);
    this.targetLookAt.copy(target);
    this.camera.position.copy(position);
    this.controls.target.copy(target);
    this.positionVelocity.set(0, 0, 0);
    this.targetVelocity.set(0, 0, 0);
    
    this.camera.updateProjectionMatrix();
    this.setState(SHOT_STATES.LOCKED);
  }

  panTo(position, target, duration = 0.6, ease = "power2.out") {
    this.playShot({ position, target, duration, ease });
  }

  startIdleMovement() {
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.5;
  }

  stopIdleMovement() {
    this.controls.autoRotate = false;
  }

  playShot({ position, target, fov, duration = 0.6, ease = "power2.out", onComplete }) {
    if (this.disposed) return;

    this.isBusy = true;
    this.setState(SHOT_STATES.TRANSITION);

    if (this.activeTimeline) this.activeTimeline.kill();

    const self = this;
    this.activeTimeline = gsap.timeline({
      onComplete: () => {
        self.setState(SHOT_STATES.SETTLING);
        
        // Smoothly settle over 0.25 seconds
        gsap.delayedCall(0.25, () => {
          if (self.disposed) return;
          self.isBusy = false;
          if (self.focusObject) {
            self.setState(SHOT_STATES.TRACKING);
          } else {
            self.setState(SHOT_STATES.LOCKED);
          }
          if (onComplete) onComplete();
        });
      },
    });

    this.activeTimeline.to(this.targetPosition, { x: position.x, y: position.y, z: position.z, duration, ease }, 0);
    this.activeTimeline.to(this.targetLookAt, { x: target.x, y: target.y, z: target.z, duration, ease }, 0);

    if (fov !== undefined) {
      this.activeTimeline.to(
        this.camera,
        {
          fov,
          duration,
          ease,
          onUpdate: () => this.camera.updateProjectionMatrix(),
        },
        0
      );
    }
  }

  update(dt) {
    if (this.disposed) return;

    // Responsive physics spring parameters per state (removing heavy & laggy feel)
    let stiffness = 25.0;
    let damping = 9.0;
    let driftAmount = 0.0;
    let noiseSpeed = 0.0;
    let rollAmount = 0.0015;

    switch (this.currentState) {
      case SHOT_STATES.TRANSITION:
        stiffness = 20.0; // Responsive tracking, low lag (up from 5.0)
        damping = 5.5;    // Snappy physical momentum
        driftAmount = 0.0;
        rollAmount = 0.002;
        break;
      case SHOT_STATES.SETTLING:
        stiffness = 28.0; // High stiffness to resolve overshoot quickly
        damping = 9.5;
        driftAmount = 0.02;
        rollAmount = 0.0015;
        break;
      case SHOT_STATES.LOCKED:
        stiffness = 35.0; // Firm lock
        damping = 12.0;
        driftAmount = 0.06;
        noiseSpeed = 0.4;
        rollAmount = 0.001;
        break;
      case SHOT_STATES.TRACKING:
        stiffness = 26.0; // Snappy look-ahead following
        damping = 8.5;
        driftAmount = 0.08;
        noiseSpeed = 0.7;
        rollAmount = 0.002;
        break;
      case SHOT_STATES.RELEASE:
        stiffness = 12.0; // Eases off target responsively
        damping = 4.5;
        driftAmount = 0.1;
        rollAmount = 0.0015;
        break;
      case SHOT_STATES.IDLE:
      default:
        stiffness = 25.0;
        damping = 9.0;
        driftAmount = 0.08;
        noiseSpeed = 0.3;
        rollAmount = 0.0015;
        break;
    }

    // 1. If tracking, update the targetLookAt to include predicted position (operator lag)
    if (this.currentState === SHOT_STATES.TRACKING && this.focusObject) {
      this.focusObject.getWorldPosition(this.focusPoint);
      this.focusPoint.y += 0.15; // Offset to center the ball number perfectly

      const ball = this.focusObject.userData;
      if (ball && ball.physicsBody) {
        const vel = ball.physicsBody.velocity;
        const predictionTime = 0.08; // look-ahead tracking operator prediction
        this.focusPoint.x += vel.x * predictionTime;
        this.focusPoint.y += vel.y * predictionTime;
        this.focusPoint.z += vel.z * predictionTime;
      }
      // Keep vertical up-down tracking subtle to avoid excessive tilting
      const trackingScaleY = 0.15; // Follow only 15% of vertical height variations
      this.targetLookAt.copy(this.focusPoint);
      this.targetLookAt.y = 0.8 + (this.focusPoint.y - 0.8) * trackingScaleY;
    }

    // 2. Spring-Damper Physics Integration for Camera Position
    const diffPos = new THREE.Vector3().copy(this.targetPosition).sub(this.camera.position);
    const accelPos = diffPos.multiplyScalar(stiffness).sub(new THREE.Vector3().copy(this.positionVelocity).multiplyScalar(damping));
    this.positionVelocity.addScaledVector(accelPos, dt);
    this.camera.position.addScaledVector(this.positionVelocity, dt);

    // 3. Spring-Damper Physics Integration for Camera Look-At target
    const diffTarget = new THREE.Vector3().copy(this.targetLookAt).sub(this.controls.target);
    const accelTarget = diffTarget.multiplyScalar(stiffness).sub(new THREE.Vector3().copy(this.targetVelocity).multiplyScalar(damping));
    this.targetVelocity.addScaledVector(accelTarget, dt);
    this.controls.target.addScaledVector(this.targetVelocity, dt);

    // 4. Update OrbitControls to calculate projection matrix based on position and target changes
    this.controls.update();

    // 5. Apply Breathing / Handheld Drift
    this.noiseTime += dt;
    if (driftAmount > 0) {
      const breathingSpeed = noiseSpeed || 0.5;
      const breathingX = Math.sin(this.noiseTime * breathingSpeed * 1.5) * 0.02 * driftAmount;
      const breathingY = Math.cos(this.noiseTime * breathingSpeed * 1.1) * 0.02 * driftAmount;
      const breathingZ = Math.sin(this.noiseTime * breathingSpeed * 0.8) * 0.015 * driftAmount;

      this.camera.position.x += breathingX;
      this.camera.position.y += breathingY;
      this.camera.position.z += breathingZ;
    }

    // Apply camera Z-axis roll after controls update
    this.camera.rotation.z = Math.sin(this.noiseTime * 0.2) * rollAmount;
  }

  clearFocus() {
    if (this.focusObject && this.currentState === SHOT_STATES.TRACKING) {
      this.setState(SHOT_STATES.RELEASE);
      gsap.delayedCall(0.25, () => {
        if (this.currentState === SHOT_STATES.RELEASE) {
          this.setState(SHOT_STATES.LOCKED);
        }
      });
    }
    this.focusObject = null;
  }

  dispose() {
    this.disposed = true;
    this.clearFocus();
    if (this.activeTimeline) this.activeTimeline.kill();
  }
}
