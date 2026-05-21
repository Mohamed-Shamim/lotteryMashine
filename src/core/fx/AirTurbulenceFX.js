import * as THREE from "three";
import { ParticleEmitter } from "./ParticleEmitter.js";

export class AirTurbulenceFX extends ParticleEmitter {
  /**
   * @param {THREE.Vector3} centerPosition 
   * @param {number} radius 
   * @param {number} [colorHex] 
   */
  constructor(centerPosition, radius = 1.5, colorHex = 0xaad8ff) {
    super({
      maxParticles: 120,
      lifespan: 0.0, // Infinite loop
      color: new THREE.Color(colorHex),
      autoDestroy: false,
    });
    this.center = centerPosition.clone();
    this.radius = radius;
    this.spawnAmbient();
  }

  spawnAmbient() {
    const pos = new THREE.Vector3();
    const vel = new THREE.Vector3();
    for (let i = 0; i < this.maxParticles; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * this.radius;
      pos.set(
        this.center.x + Math.cos(angle) * r,
        this.center.y + (Math.random() - 0.5) * this.radius * 0.8,
        this.center.z + Math.sin(angle) * r
      );
      vel.set(
        (Math.random() - 0.5) * 0.5,
        Math.random() * 1.2 + 0.6, // updraft
        (Math.random() - 0.5) * 0.5
      );
      const life = Math.random() * 1.8 + 0.6;
      const size = Math.random() * 0.5 + 0.1;
      this.spawn(pos, vel, life, size);
    }
  }

  update(dt) {
    const dummy = new THREE.Object3D();

    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) {
        // Respawn loop at bottom
        const angle = Math.random() * Math.PI * 2;
        const r = Math.random() * this.radius;
        const startPos = new THREE.Vector3(
          this.center.x + Math.cos(angle) * r,
          this.center.y - this.radius * 0.6,
          this.center.z + Math.sin(angle) * r
        );
        const startVel = new THREE.Vector3(
          (Math.random() - 0.5) * 0.4,
          Math.random() * 1.4 + 0.8,
          (Math.random() - 0.5) * 0.4
        );
        const life = Math.random() * 1.5 + 0.5;
        const size = Math.random() * 0.4 + 0.1;
        this.spawn(startPos, startVel, life, size);
        continue;
      }

      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        continue;
      }

      // Add angular velocity around the center (vortex vortex)
      const dx = p.position.x - this.center.x;
      const dz = p.position.z - this.center.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist > 0.05) {
        const speed = 1.5;
        const vx = -dz * speed;
        const vz = dx * speed;
        p.position.x += vx * dt;
        p.position.z += vz * dt;
      }

      // Apply vertical updraft
      p.position.addScaledVector(p.velocity, dt);

      dummy.position.copy(p.position);
      const scale = p.size * (1.0 - p.age / p.maxAge);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      this.instancedMesh.setMatrixAt(i, dummy.matrix);
    }

    this.instancedMesh.instanceMatrix.needsUpdate = true;
  }
}
