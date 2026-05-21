import * as THREE from "three";

export class ParticleEmitter {
  /**
   * @param {object} config 
   * @param {number} [config.maxParticles] 
   * @param {number} [config.lifespan] seconds
   * @param {THREE.Color} [config.color] 
   * @param {boolean} [config.autoDestroy] 
   */
  constructor(config = {}) {
    this.maxParticles = config.maxParticles || 100;
    this.emitterLifespan = config.lifespan || 2.0; // 0 for infinite
    this.color = config.color || new THREE.Color(0xffffff);
    this.autoDestroy = config.autoDestroy !== false;

    this.particles = [];
    this.timeElapsed = 0;
    this.isDead = false;

    // Create a dynamic radial gradient texture for soft particles
    const tex = ParticleEmitter.createParticleTexture();

    // Standard geometry/material configuration
    const geom = new THREE.PlaneGeometry(0.12, 0.12);
    const mat = new THREE.MeshBasicMaterial({
      color: this.color,
      map: tex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.instancedMesh = new THREE.InstancedMesh(geom, mat, this.maxParticles);
    this.instancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    // Initialize particle arrays
    for (let i = 0; i < this.maxParticles; i++) {
      this.particles.push({
        position: new THREE.Vector3(0, 0, 0),
        velocity: new THREE.Vector3(0, 0, 0),
        color: this.color.clone(),
        size: 1.0,
        age: 0.0,
        maxAge: 0.0,
        active: false,
      });

      // Initially hide off-screen
      const dummy = new THREE.Object3D();
      dummy.position.set(0, -9999, 0);
      dummy.updateMatrix();
      this.instancedMesh.setMatrixAt(i, dummy.matrix);
    }
  }

  static createParticleTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext("2d");
    const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.5, "rgba(255, 255, 255, 0.4)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  /**
   * Spawn a new particle.
   * @param {THREE.Vector3} position 
   * @param {THREE.Vector3} velocity 
   * @param {number} maxAge seconds
   * @param {number} size 
   */
  spawn(position, velocity, maxAge, size = 1.0) {
    const p = this.particles.find((item) => !item.active);
    if (!p) return; // No inactive slots

    p.active = true;
    p.position.copy(position);
    p.velocity.copy(velocity);
    p.age = 0.0;
    p.maxAge = maxAge;
    p.size = size;
  }

  update(dt) {
    this.timeElapsed += dt;
    if (this.emitterLifespan > 0 && this.timeElapsed >= this.emitterLifespan) {
      this.isDead = true;
    }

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

      // Physics/Euler integration
      p.position.addScaledVector(p.velocity, dt);

      // Simple drag or gravity can be added by presets in sub-classes
      // Render
      dummy.position.copy(p.position);
      const scale = p.size * (1.0 - p.age / p.maxAge); // Shrink over lifespan
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      this.instancedMesh.setMatrixAt(i, dummy.matrix);
    }

    this.instancedMesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    if (this.instancedMesh) {
      if (this.instancedMesh.geometry) this.instancedMesh.geometry.dispose();
      if (this.instancedMesh.material) {
        if (this.instancedMesh.material.map) this.instancedMesh.material.map.dispose();
        this.instancedMesh.material.dispose();
      }
    }
  }
}
