import * as THREE from "three";
import * as CANNON from "cannon-es";
import { MACHINE_GEOMETRY } from "../config/machineConfig.js";
import { EventBus, EVENTS } from "../events/EventBus.js";
import { AudioManager } from "../effects/AudioManager.js";

export class Ball {
  constructor(number, colorHex, materials, restingPos, sharedGeometry) {
    this.id = number;
    this.restingPos = restingPos.clone();
    this.vel = new THREE.Vector3(0, 0, 0);
    this.rotVel = new THREE.Vector3(0, 0, 0);

    const r = MACHINE_GEOMETRY.ballRadius;

    // Use shared geometry if provided, otherwise create one (fallback)
    const geometry = sharedGeometry || new THREE.SphereGeometry(r, 64, 64);
    const mat = materials.getBallMaterial(number, colorHex);

    this.mesh = new THREE.Mesh(geometry, mat);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.position.copy(this.restingPos);
    this.mesh.rotation.set(
      Math.random() * Math.PI,
      Math.random() * Math.PI,
      Math.random() * Math.PI
    );

    // Create Cannon Physics Body (initially KINEMATIC to stay in resting place)
    this.physicsBody = new CANNON.Body({
      mass: 0.1,
      type: CANNON.Body.KINEMATIC,
      shape: new CANNON.Sphere(r),
      linearDamping: 0.55,
      angularDamping: 0.55,
    });
    this.physicsBody.position.copy(this.restingPos);
    this.physicsBody.quaternion.copy(this.mesh.quaternion);

    // Collision sound events with cooldown and force threshold
    this._lastCollisionTime = 0;
    this.physicsBody.addEventListener("collide", (e) => {
      const audio = new AudioManager();
      const threshold = audio.config ? audio.config.collisionThreshold : 1.5;
      const cooldown = audio.config ? audio.config.collisionCooldown : 100;

      const now = performance.now();
      if (now - this._lastCollisionTime < cooldown) return;

      let impactForce = 0;
      if (e.contact) {
        const bi = e.contact.bi;
        const bj = e.contact.bj;
        const relVel = new CANNON.Vec3();
        bi.velocity.vsub(bj.velocity, relVel);
        impactForce = relVel.length();
      } else {
        impactForce = this.physicsBody.velocity.length();
      }

      if (impactForce > threshold) {
        this._lastCollisionTime = now;
        const position = new THREE.Vector3().copy(this.physicsBody.position);
        EventBus.emit(EVENTS.BALL_COLLISION, {
          ballId: this.id,
          position: position,
          impactForce: impactForce
        });
      }
    });

    // Keep direct link for compatibility
    this.mesh.userData = this;

    // Track whether we own the geometry (for disposal)
    this._ownsGeometry = !sharedGeometry;
  }

  resetVelocities() {
    this.vel.set(0, 0, 0);
    this.rotVel.set(0, 0, 0);
    if (this.physicsBody) {
      this.physicsBody.type = CANNON.Body.KINEMATIC;
      this.physicsBody.velocity.set(0, 0, 0);
      this.physicsBody.angularVelocity.set(0, 0, 0);
    }
  }

  dispose() {
    if (this.mesh) {
      // Only dispose geometry if this ball created it (not shared)
      if (this._ownsGeometry && this.mesh.geometry) {
        this.mesh.geometry.dispose();
      }
      // Materials are cached and disposed by MaterialManager
    }
  }
}
