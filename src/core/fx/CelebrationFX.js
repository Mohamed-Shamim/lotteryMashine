import * as THREE from "three";
import { ParticleEmitter } from "./ParticleEmitter.js";

export class CelebrationFX extends ParticleEmitter {
  /**
   * @param {THREE.Vector3} position 
   * @param {number} [colorHex] 
   */
  constructor(position, colorHex = 0xffd700) {
    super({
      maxParticles: 150,
      lifespan: 2.5,
      color: new THREE.Color(colorHex),
      autoDestroy: true,
    });
    this.spawnBurst(position);
  }

  spawnBurst(position) {
    const vel = new THREE.Vector3();
    for (let i = 0; i < this.maxParticles; i++) {
      // Direct outward explosion velocity
      vel.set(
        (Math.random() - 0.5) * 5.0,
        Math.random() * 4.5 + 2.5,
        (Math.random() - 0.5) * 5.0
      );
      const life = Math.random() * 1.2 + 0.8;
      const size = Math.random() * 1.5 + 0.5;
      this.spawn(position, vel, life, size);
    }
  }

  update(dt) {
    // Custom physics: apply gravity and drag
    const dummy = new THREE.Object3D();

    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) continue;

      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        dummy.position.set(0, -9999, 0);
        dummy.updateMatrix();
        this.instancedMesh.setMatrixAt(i, dummy.matrix);
        continue;
      }

      // Physics integration (gravity + drag)
      p.velocity.y -= 4.9 * dt;
      p.velocity.multiplyScalar(0.98); // drag
      p.position.addScaledVector(p.velocity, dt);

      dummy.position.copy(p.position);
      const scale = p.size * (1.0 - p.age / p.maxAge);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      this.instancedMesh.setMatrixAt(i, dummy.matrix);
    }

    this.instancedMesh.instanceMatrix.needsUpdate = true;
    
    // Call super's basic timing increment
    this.timeElapsed += dt;
    if (this.emitterLifespan > 0 && this.timeElapsed >= this.emitterLifespan) {
      this.isDead = true;
    }
  }
}
