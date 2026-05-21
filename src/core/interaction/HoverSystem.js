/**
 * Tracks enter and exit hover transitions for 3D meshes.
 */
export class HoverSystem {
  constructor() {
    this.hoveredObject = null;
  }

  /**
   * Updates state based on raycast hit.
   * @param {THREE.Object3D|null} activeObject 
   * @param {Function} [onEnter] (object) => void
   * @param {Function} [onExit] (object) => void
   */
  update(activeObject, onEnter, onExit) {
    if (this.hoveredObject !== activeObject) {
      if (this.hoveredObject && onExit) {
        try { onExit(this.hoveredObject); } catch (e) {}
      }
      this.hoveredObject = activeObject;
      if (this.hoveredObject && onEnter) {
        try { onEnter(this.hoveredObject); } catch (e) {}
      }
    }
  }

  clear(onExit) {
    if (this.hoveredObject && onExit) {
      try { onExit(this.hoveredObject); } catch (e) {}
    }
    this.hoveredObject = null;
  }
}
