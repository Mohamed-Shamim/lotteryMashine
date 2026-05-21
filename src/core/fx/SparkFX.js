import * as THREE from "three";
import { ParticleEmitter } from "./ParticleEmitter.js";

export class SparkFX extends ParticleEmitter {
  /**
   * @param {THREE.Vector3} position 
   * @param {number} [colorHex] 
   */
  constructor(position, colorHex = 0xffaa00) {
    super({
      maxParticles: 75,
      lifespan: 1.0,
      color: new THREE.Color(colorHex),
      autoDestroy: true,
    });
    this.spawnBurst(position);
  }

  spawnBurst(position) {
    const vel = new THREE.Vector3();
    for (let i = 0; i < this.maxParticles; i++) {
      vel.set(
        (Math.random() - 0.5) * 6.0,
        (Math.random() - 0.5) * 6.0,
        (Math.random() - 0.5) * 6.0
      );
      const life = Math.random() * 0.5 + 0.3;
      const size = Math.random() * 0.7 + 0.1;
      this.spawn(position, vel, life, size);
    }
  }

  update(dt) {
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

      // Heavy gravity + drag
      p.velocity.y -= 12.0 * dt;
      p.velocity.multiplyScalar(0.97);
      p.position.addScaledVector(p.velocity, dt);

      dummy.position.copy(p.position);
      const scale = p.size * (1.0 - p.age / p.maxAge);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      this.instancedMesh.setMatrixAt(i, dummy.matrix);
    }

    this.instancedMesh.instanceMatrix.needsUpdate = true;
    
    this.timeElapsed += dt;
    if (this.emitterLifespan > 0 && this.timeElapsed >= this.emitterLifespan) {
      this.isDead = true;
    }
  }
}
