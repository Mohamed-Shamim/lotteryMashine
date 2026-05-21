import * as THREE from "three";

export class GPUParticleSystem {
  /**
   * @param {THREE.Group} fxLayer 
   */
  constructor(fxLayer) {
    this.fxLayer = fxLayer;
    this.emitters = [];
  }

  init() {
    // Emitters will be registered dynamically
  }

  /**
   * Adds an active emitter to the system.
   * @param {ParticleEmitter} emitter 
   */
  addEmitter(emitter) {
    this.emitters.push(emitter);
    this.fxLayer.add(emitter.instancedMesh);
  }

  /**
   * Removes an emitter from the system.
   * @param {ParticleEmitter} emitter 
   */
  removeEmitter(emitter) {
    const idx = this.emitters.indexOf(emitter);
    if (idx !== -1) {
      this.emitters.splice(idx, 1);
    }
    this.fxLayer.remove(emitter.instancedMesh);
    emitter.dispose();
  }

  update(dt) {
    for (let i = this.emitters.length - 1; i >= 0; i--) {
      const emitter = this.emitters[i];
      emitter.update(dt);
      if (emitter.isDead && emitter.autoDestroy) {
        this.removeEmitter(emitter);
      }
    }
  }

  dispose() {
    this.emitters.forEach((emitter) => {
      this.fxLayer.remove(emitter.instancedMesh);
      emitter.dispose();
    });
    this.emitters = [];
  }
}
