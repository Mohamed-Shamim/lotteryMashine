import RAPIER from "@dimforge/rapier3d-compat";

export class PhysicsWorld {
  constructor(gravityY = -9.82) {
    this.gravityY = gravityY;
    this.world = null;
    this.isInitialized = false;
    this.accumulator = 0;
    this.fixedTimeStep = 1 / 60;
  }

  /**
   * Initializes the Rapier WASM module and creates the physics world.
   */
  async init() {
    if (this.isInitialized) return;
    await RAPIER.init();
    const gravity = new RAPIER.Vector3(0.0, this.gravityY, 0.0);
    this.world = new RAPIER.World(gravity);
    this.isInitialized = true;
  }

  /**
   * Steps the physics world with a fixed timestep accumulator to maintain determinism.
   * @param {number} dt elapsed delta time in seconds
   */
  step(dt) {
    if (!this.isInitialized || !this.world) return;

    // Cap delta time to prevent spiraling on low-frame rate spikes
    const clampedDt = Math.min(dt, 0.1);
    this.accumulator += clampedDt;

    while (this.accumulator >= this.fixedTimeStep) {
      this.world.step();
      this.accumulator -= this.fixedTimeStep;
    }
  }

  /**
   * Registers a rigid body into the world.
   * @param {RAPIER.RigidBody} body 
   */
  addBody(body) {
    // Body is automatically registered in world upon creation via factory,
    // but this maintains the Cannon-like API mapping.
  }

  /**
   * Removes a rigid body from the world.
   * @param {RAPIER.RigidBody} body 
   */
  removeBody(body) {
    if (this.world && body) {
      this.world.removeRigidBody(body);
    }
  }

  /**
   * Resets the entire physics world simulation.
   */
  reset() {
    if (this.world) {
      this.world.free();
      const gravity = new RAPIER.Vector3(0.0, this.gravityY, 0.0);
      this.world = new RAPIER.World(gravity);
    }
  }

  dispose() {
    if (this.world) {
      this.world.free();
      this.world = null;
    }
  }
}
