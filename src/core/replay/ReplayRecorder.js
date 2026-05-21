/**
 * Captures physics, camera, and event ticks to log a replayable session.
 */
export class ReplayRecorder {
  constructor() {
    this.isRecording = false;
    this.session = null;
    this.lastTickTime = 0;
    this.tickInterval = 1 / 20; // Record 20 times per second (50ms) to keep file compact
  }

  /**
   * Starts logging a new session.
   * @param {number} seed RNG seed used
   */
  startRecording(seed) {
    this.session = {
      seed,
      timestamp: Date.now(),
      frames: [],
      events: [],
    };
    this.isRecording = true;
    this.lastTickTime = 0;
  }

  /**
   * Capture a single timeline state frame.
   * @param {number} totalTime elapsed seconds
   * @param {Array<Ball>} balls 
   * @param {CameraDirector} cameraDirector 
   */
  recordFrame(totalTime, balls, cameraDirector) {
    if (!this.isRecording || !this.session) return;

    if (totalTime - this.lastTickTime < this.tickInterval) return;
    this.lastTickTime = totalTime;

    const frame = {
      time: totalTime,
      balls: balls.map((b) => ({
        id: b.id,
        pos: { x: b.mesh.position.x, y: b.mesh.position.y, z: b.mesh.position.z },
        rot: { x: b.mesh.quaternion.x, y: b.mesh.quaternion.y, z: b.mesh.quaternion.z, w: b.mesh.quaternion.w },
      })),
      camera: {
        pos: { x: cameraDirector.camera.position.x, y: cameraDirector.camera.position.y, z: cameraDirector.camera.position.z },
        target: { x: cameraDirector.controls.target.x, y: cameraDirector.controls.target.y, z: cameraDirector.controls.target.z },
      },
    };

    this.session.frames.push(frame);
  }

  /**
   * Log an event marker on the timeline.
   * @param {number} time 
   * @param {string} type 
   * @param {any} detail 
   */
  recordEvent(time, type, detail) {
    if (!this.isRecording || !this.session) return;
    this.session.events.push({
      time,
      type,
      detail,
    });
  }

  /**
   * Stops recording and returns the session object.
   * @returns {object}
   */
  stopRecording() {
    this.isRecording = false;
    const finalSession = this.session;
    this.session = null;
    return finalSession;
  }
}
