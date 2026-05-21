import { SequenceTrack } from "./SequenceTrack.js";

export class AudioTrack extends SequenceTrack {
  constructor() {
    super("Audio");
  }

  /**
   * Triggers audio operations on keyframe hit.
   * @param {string} action 
   * @param {any} value 
   * @param {any} context 
   */
  trigger(action, value, context) {
    const audio = context.audioManager;
    if (!audio) return;

    if (action === "play") {
      audio.play(value.clipName, value.busName || "sfx", value.options);
    } else if (action === "fade") {
      audio.fadeBus(value.busName, value.targetVolume, value.duration);
    }
  }
}
