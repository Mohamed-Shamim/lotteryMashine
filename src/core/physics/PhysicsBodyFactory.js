import RAPIER from "@dimforge/rapier3d-compat";

export class PhysicsBodyFactory {
  /**
   * Creates a ball physics body (Sphere geometry).
   * @param {RAPIER.World} world 
   * @param {number} radius 
   * @param {THREE.Vector3} position 
   * @param {THREE.Quaternion} rotation 
   * @returns {RAPIER.RigidBody}
   */
  static createBall(world, radius, position, rotation) {
    const bodyDesc = RAPIER.RigidBodyDesc.kinematicPositionBased()
      .setTranslation(position.x, position.y, position.z)
      .setRotation(rotation)
      .setLinearDamping(0.55)
      .setAngularDamping(0.55);
    
    const body = world.createRigidBody(bodyDesc);

    const colliderDesc = RAPIER.ColliderDesc.ball(radius)
      .setRestitution(0.8)
      .setFriction(0.05)
      .setDensity(1.0);
    
    world.createCollider(colliderDesc, body);
    return body;
  }

  /**
   * Creates a static wall body (Box geometry).
   * @param {RAPIER.World} world 
   * @param {THREE.Vector3} size half-extents
   * @param {THREE.Vector3} position 
   * @returns {RAPIER.RigidBody}
   */
  static createWall(world, size, position) {
    const bodyDesc = RAPIER.RigidBodyDesc.fixed()
      .setTranslation(position.x, position.y, position.z);
    
    const body = world.createRigidBody(bodyDesc);

    const colliderDesc = RAPIER.ColliderDesc.cuboid(size.x, size.y, size.z)
      .setRestitution(0.8)
      .setFriction(0.05);
    
    world.createCollider(colliderDesc, body);
    return body;
  }
}
