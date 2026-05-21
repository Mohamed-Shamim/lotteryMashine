import { SequenceTrack } from "./SequenceTrack.js";
import * as THREE from "three";

export class CameraTrack extends SequenceTrack {
  constructor() {
    super("Camera");
  }

  /**
   * Triggers camera updates via CameraDirector.
   * @param {string} action 
   * @param {any} value 
   * @param {any} context 
   */
  trigger(action, value, context) {
    const director = context.cameraDirector;
    if (!director) return;

    switch (action) {
      case "cut": {
        const pos = new THREE.Vector3(value.position.x, value.position.y, value.position.z);
        const tgt = new THREE.Vector3(value.target.x, value.target.y, value.target.z);
        director.cutTo(pos, tgt);
        if (value.fov) {
          director.camera.fov = value.fov;
          director.camera.updateProjectionMatrix();
        }
        break;
      }
      case "pan": {
        const pos = new THREE.Vector3(value.position.x, value.position.y, value.position.z);
        const tgt = new THREE.Vector3(value.target.x, value.target.y, value.target.z);
        director.panTo(pos, tgt, value.duration, value.ease);
        break;
      }
      case "focus": {
        director.focusObject = value;
        break;
      }
      case "clear_focus": {
        director.clearFocus();
        break;
      }
      case "idle_on": {
        director.startIdleMovement();
        break;
      }
      case "idle_off": {
        director.stopIdleMovement();
        break;
      }
    }
  }
}
