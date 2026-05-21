import * as THREE from "three";

export class ReplayPlayer {
  /**
   * @param {Array<Ball>} balls 
   * @param {CameraDirector} cameraDirector 
   */
  constructor(balls, cameraDirector) {
    this.balls = balls;
    this.cameraDirector = cameraDirector;
    this.session = null;
    this.isPlaying = false;
    this.currentTime = 0;
  }

  /**
   * Loads a session recording.
   * @param {object} session 
   */
  load(session) {
    this.session = session;
    this.currentTime = 0;
    this.isPlaying = true;
  }

  /**
   * Steps the playback time and interpolates entities.
   * @param {number} dt elapsed delta time
   */
  update(dt) {
    if (!this.isPlaying || !this.session) return;

    this.currentTime += dt;
    const { frames } = this.session;

    if (frames.length === 0) {
      this.isPlaying = false;
      return;
    }

    // Find bounding frames
    let idx = frames.findIndex((f) => f.time > this.currentTime);

    if (idx === -1) {
      // Reached the end of replay
      this.applyFrame(frames[frames.length - 1]);
      this.isPlaying = false;
      return;
    }

    if (idx === 0) {
      this.applyFrame(frames[0]);
      return;
    }

    // Interpolate between frame [idx - 1] and frame [idx]
    const f0 = frames[idx - 1];
    const f1 = frames[idx];
    const ratio = (this.currentTime - f0.time) / (f1.time - f0.time);

    this.applyInterpolated(f0, f1, ratio);
  }

  applyFrame(frame) {
    frame.balls.forEach((bData) => {
      const ball = this.balls.find((b) => b.id === bData.id);
      if (ball) {
        ball.mesh.position.set(bData.pos.x, bData.pos.y, bData.pos.z);
        ball.mesh.quaternion.set(bData.rot.x, bData.rot.y, bData.rot.z, bData.rot.w);
      }
    });

    this.cameraDirector.camera.position.set(frame.camera.pos.x, frame.camera.pos.y, frame.camera.pos.z);
    this.cameraDirector.controls.target.set(frame.camera.target.x, frame.camera.target.y, frame.camera.target.z);
    this.cameraDirector.controls.update();
  }

  applyInterpolated(f0, f1, t) {
    f0.balls.forEach((b0Data) => {
      const b1Data = f1.balls.find((b) => b.id === b0Data.id);
      if (!b1Data) return;

      const ball = this.balls.find((b) => b.id === b0Data.id);
      if (ball) {
        // Lerp position
        ball.mesh.position.lerpVectors(
          new THREE.Vector3(b0Data.pos.x, b0Data.pos.y, b0Data.pos.z),
          new THREE.Vector3(b1Data.pos.x, b1Data.pos.y, b1Data.pos.z),
          t
        );

        // Slerp quaternion
        const q0 = new THREE.Quaternion(b0Data.rot.x, b0Data.rot.y, b0Data.rot.z, b0Data.rot.w);
        const q1 = new THREE.Quaternion(b1Data.rot.x, b1Data.rot.y, b1Data.rot.z, b1Data.rot.w);
        ball.mesh.quaternion.copy(q0).slerp(q1, t);
      }
    });

    // Lerp camera position
    const c0Pos = new THREE.Vector3(f0.camera.pos.x, f0.camera.pos.y, f0.camera.pos.z);
    const c1Pos = new THREE.Vector3(f1.camera.pos.x, f1.camera.pos.y, f1.camera.pos.z);
    this.cameraDirector.camera.position.lerpVectors(c0Pos, c1Pos, t);

    // Lerp camera controls target
    const c0Tgt = new THREE.Vector3(f0.camera.target.x, f0.camera.target.y, f0.camera.target.z);
    const c1Tgt = new THREE.Vector3(f1.camera.target.x, f1.camera.target.y, f1.camera.target.z);
    this.cameraDirector.controls.target.lerpVectors(c0Tgt, c1Tgt, t);

    this.cameraDirector.controls.update();
  }
}
