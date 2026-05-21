import * as THREE from "three";

export class PhysicsDebugger {
  /**
   * @param {RAPIER.World} world 
   * @param {THREE.Group} debugLayerGroup 
   */
  constructor(world, debugLayerGroup) {
    this.world = world;
    this.debugLayerGroup = debugLayerGroup;
    this.geometry = new THREE.BufferGeometry();
    this.material = new THREE.LineBasicMaterial({
      color: 0x00ff00,
      vertexColors: true,
    });
    this.lineSegments = new THREE.LineSegments(this.geometry, this.material);
    this.debugLayerGroup.add(this.lineSegments);
    this.lineSegments.visible = false;
  }

  setVisible(visible) {
    this.lineSegments.visible = visible;
  }

  toggle() {
    this.lineSegments.visible = !this.lineSegments.visible;
  }

  update() {
    if (!this.world || !this.lineSegments.visible) return;

    const { vertices, colors } = this.world.debugRender();
    this.geometry.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
    this.geometry.setAttribute("color", new THREE.BufferAttribute(colors, 4));
  }

  dispose() {
    this.debugLayerGroup.remove(this.lineSegments);
    this.geometry.dispose();
    this.material.dispose();
  }
}
