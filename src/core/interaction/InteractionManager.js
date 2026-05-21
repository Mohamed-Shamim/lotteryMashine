import * as THREE from "three";
import { RaycastSystem } from "./RaycastSystem.js";
import { HoverSystem } from "./HoverSystem.js";

export class InteractionManager {
  /**
   * @param {HTMLCanvasElement} domElement 
   * @param {THREE.Camera} camera 
   */
  constructor(domElement, camera) {
    this.domElement = domElement;
    this.camera = camera;
    this.raycaster = new RaycastSystem();
    this.hoverTracker = new HoverSystem();

    this.mouse = new THREE.Vector2(-9999, -9999);
    this.interactiveTargets = [];

    this.onSelect = null;
    this.onHoverEnter = null;
    this.onHoverExit = null;

    this.bind();
  }

  bind() {
    this.domElement.addEventListener("mousemove", this.handleMouseMove);
    this.domElement.addEventListener("click", this.handleClick);
  }

  handleMouseMove = (e) => {
    const rect = this.domElement.getBoundingClientRect();
    this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  };

  handleClick = () => {
    if (this.interactiveTargets.length === 0) return;

    const hit = this.raycaster.cast(this.mouse, this.camera, this.interactiveTargets);
    if (hit && this.onSelect) {
      this.onSelect(hit.object, hit);
    }
  };

  /**
   * Add mesh targets for pointer interactions.
   * @param {THREE.Object3D} target 
   */
  addTarget(target) {
    if (!this.interactiveTargets.includes(target)) {
      this.interactiveTargets.push(target);
    }
  }

  /**
   * Remove mesh targets from pointer interactions.
   * @param {THREE.Object3D} target 
   */
  removeTarget(target) {
    const idx = this.interactiveTargets.indexOf(target);
    if (idx !== -1) {
      this.interactiveTargets.splice(idx, 1);
    }
  }

  /**
   * Evaluates interactions on frame tick.
   */
  update() {
    if (this.interactiveTargets.length === 0) return;

    const hit = this.raycaster.cast(this.mouse, this.camera, this.interactiveTargets);
    const hoveredMesh = hit ? hit.object : null;

    this.hoverTracker.update(
      hoveredMesh,
      (mesh) => {
        if (this.onHoverEnter) this.onHoverEnter(mesh);
      },
      (mesh) => {
        if (this.onHoverExit) this.onHoverExit(mesh);
      }
    );
  }

  dispose() {
    this.domElement.removeEventListener("mousemove", this.handleMouseMove);
    this.domElement.removeEventListener("click", this.handleClick);
    this.hoverTracker.clear();
    this.interactiveTargets = [];
  }
}
