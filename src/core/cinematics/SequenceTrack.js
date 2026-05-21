/**
 * Base class for a track in the cinematic timeline sequencer.
 */
export class SequenceTrack {
  constructor(name) {
    this.name = name;
    this.keyframes = [];
  }

  /**
   * Registers a keyframed event on the timeline.
   * @param {number} time time offset in seconds from sequence start
   * @param {string} action action identifier
   * @param {any} value payload data
   */
  addKeyframe(time, action, value) {
    this.keyframes.push({
      time,
      action,
      value,
      triggered: false,
    });
    this.keyframes.sort((a, b) => a.time - b.time);
  }

  reset() {
    this.keyframes.forEach((kf) => {
      kf.triggered = false;
    });
  }

  /**
   * Check and trigger keyframes.
   * @param {number} time elapsed time of the timeline
   * @param {any} context sequencer state context
   */
  update(time, context) {
    this.keyframes.forEach((kf) => {
      if (!kf.triggered && time >= kf.time) {
        kf.triggered = true;
        this.trigger(kf.action, kf.value, context);
      }
    });
  }

  /**
   * Action trigger hook.
   * @param {string} action 
   * @param {any} value 
   * @param {any} context 
   */
  trigger(action, value, context) {
    // Override in subclass
  }
}
