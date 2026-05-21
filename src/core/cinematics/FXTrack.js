import { SequenceTrack } from "./SequenceTrack.js";
import { CelebrationFX } from "../fx/CelebrationFX.js";
import { SparkFX } from "../fx/SparkFX.js";
import * as THREE from "three";

export class FXTrack extends SequenceTrack {
  constructor() {
    super("FX");
  }

  /**
   * Triggers particle effects on keyframe hit.
   * @param {string} action 
   * @param {any} value 
   * @param {any} context 
   */
  trigger(action, value, context) {
    const sys = context.particleSystem;
    if (!sys) return;

    const pos = new THREE.Vector3(value.x || 0, value.y || 0, value.z || 0);

    if (action === "celebration") {
      const fx = new CelebrationFX(pos, value.color || 0xffd700);
      sys.addEmitter(fx);
    } else if (action === "spark") {
      const fx = new SparkFX(pos, value.color || 0xffaa00);
      sys.addEmitter(fx);
    }
  }
}
