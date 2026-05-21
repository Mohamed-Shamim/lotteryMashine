import * as THREE from "three";

export class RaycastSystem {
  constructor() {
    this.raycaster = new THREE.Raycaster();
  }

  /**
   * Cast a ray against targets.
   * @param {THREE.Vector2} mouseCoords normalized [-1, 1] mouse position
   * @param {THREE.Camera} camera 
   * @param {Array<THREE.Object3D>} targets 
   * @param {boolean} [recursive] 
   * @returns {THREE.Intersection|null}
   */
  cast(mouseCoords, camera, targets, recursive = true) {
    this.raycaster.setFromCamera(mouseCoords, camera);
    const intersects = this.raycaster.intersectObjects(targets, recursive);
    return intersects.length > 0 ? intersects[0] : null;
  }
}
