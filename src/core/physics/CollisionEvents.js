import RAPIER from "@dimforge/rapier3d-compat";

export class CollisionEvents {
  /**
   * @param {RAPIER.World} world 
   */
  constructor(world) {
    this.world = world;
    this.eventQueue = new RAPIER.EventQueue(true);
  }

  /**
   * Drains physics collisions and triggers handlers.
   * @param {Function} [onCollisionStart] (bodyA, bodyB) => void
   * @param {Function} [onCollisionEnd] (bodyA, bodyB) => void
   */
  drainEvents(onCollisionStart, onCollisionEnd) {
    if (!this.world || !this.eventQueue) return;

    this.world.step(this.eventQueue);

    this.eventQueue.drainCollisionEvents((handle1, handle2, started) => {
      const col1 = this.world.getCollider(handle1);
      const col2 = this.world.getCollider(handle2);
      if (!col1 || !col2) return;

      const body1 = col1.parent();
      const body2 = col2.parent();

      if (started) {
        if (onCollisionStart) onCollisionStart(body1, body2);
      } else {
        if (onCollisionEnd) onCollisionEnd(body1, body2);
      }
    });
  }
}
