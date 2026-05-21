import { CameraTrack } from "./CameraTrack.js";
import { FXTrack } from "./FXTrack.js";
import { AudioTrack } from "./AudioTrack.js";

export class CinematicSequencer {
  /**
   * @param {object} context 
   * @param {CameraDirector} context.cameraDirector 
   * @param {GPUParticleSystem} context.particleSystem 
   * @param {AudioManager} context.audioManager 
   */
  constructor(context) {
    this.context = context;
    this.tracks = [];
    this.currentTime = 0;
    this.isPlaying = false;
    this.duration = 0;
    this.onCompleteCallback = null;

    this.initTracks();
  }

  initTracks() {
    this.cameraTrack = new CameraTrack();
    this.fxTrack = new FXTrack();
    this.audioTrack = new AudioTrack();

    this.tracks = [this.cameraTrack, this.fxTrack, this.audioTrack];
  }

  /**
   * Load and play a pre-defined cinematic sequence.
   * @param {string} name 'intro' | 'draw' | 'celebration'
   * @param {object} [options] 
   * @param {Function} [onComplete] 
   */
  play(name, options = {}, onComplete = null) {
    this.stop();
    this.onCompleteCallback = onComplete;
    this.currentTime = 0;
    this.isPlaying = true;

    // Load keyframes based on sequence name
    if (name === "intro") {
      this.setupIntroSequence();
    } else if (name === "draw") {
      this.setupDrawSequence(options.machinePosition, options.targetNumber);
    } else if (name === "celebration") {
      this.setupCelebrationSequence();
    }
  }

  setupIntroSequence() {
    this.duration = 4.0;
    this.cameraTrack.addKeyframe(0, "cut", {
      position: { x: -5, y: 3, z: 32 },
      target: { x: 0, y: 0.5, z: 0 },
      fov: 26,
    });
    this.cameraTrack.addKeyframe(0.2, "pan", {
      position: { x: 0, y: 0.3, z: 28 },
      target: { x: 0, y: 0.0, z: 0 },
      duration: 3.5,
      ease: "power2.inOut",
    });
    this.audioTrack.addKeyframe(0.1, "play", { clipName: "intro_sweep", busName: "sfx" });
    this.fxTrack.addKeyframe(1.0, "spark", { x: 0, y: 1.0, z: 0, color: 0x00ffaa });
  }

  setupDrawSequence(machinePos = { x: 0, y: 0, z: 0 }, targetNumber = 7) {
    this.duration = 3.0;

    // Camera cut to closeup of target machine
    this.cameraTrack.addKeyframe(0, "pan", {
      position: { x: machinePos.x * 0.7, y: 1.1, z: 12 },
      target: { x: machinePos.x, y: 0.25, z: 0 },
      duration: 0.6,
      ease: "power2.inOut",
    });

    // Sparks when starting mix/draw
    this.fxTrack.addKeyframe(0.2, "spark", { x: machinePos.x, y: 0.2, z: 0, color: 0xff8800 });
    this.audioTrack.addKeyframe(0.1, "play", { clipName: "draw_start", busName: "sfx" });

    // Focus on drawn ball ascending
    this.cameraTrack.addKeyframe(0.8, "pan", {
      position: { x: machinePos.x * 0.5, y: 1.8, z: 9 },
      target: { x: machinePos.x, y: 1.2, z: 0 },
      duration: 1.2,
      ease: "power1.out",
    });

    this.audioTrack.addKeyframe(1.8, "play", { clipName: "draw_complete", busName: "sfx" });
    this.fxTrack.addKeyframe(2.0, "celebration", { x: machinePos.x, y: 1.8, z: 0, color: 0xffd700 });
  }

  setupCelebrationSequence() {
    this.duration = 5.0;
    this.cameraTrack.addKeyframe(0, "pan", {
      position: { x: 0, y: 1.3, z: 16 },
      target: { x: 0, y: 0.4, z: 0 },
      duration: 2.0,
      ease: "power3.out",
    });
    this.fxTrack.addKeyframe(0.1, "celebration", { x: -3, y: 1.0, z: 0, color: 0xff00ff });
    this.fxTrack.addKeyframe(0.5, "celebration", { x: 3, y: 1.0, z: 0, color: 0x00ffff });
    this.fxTrack.addKeyframe(1.0, "celebration", { x: 0, y: 1.5, z: 0, color: 0xffff00 });
    this.audioTrack.addKeyframe(0.0, "play", { clipName: "fanfare", busName: "voice" });
  }

  update(dt) {
    if (!this.isPlaying) return;

    this.currentTime += dt;
    this.tracks.forEach((track) => {
      track.update(this.currentTime, this.context);
    });

    if (this.currentTime >= this.duration) {
      this.isPlaying = false;
      if (this.onCompleteCallback) {
        this.onCompleteCallback();
      }
    }
  }

  stop() {
    this.isPlaying = false;
    this.tracks.forEach((track) => {
      track.reset();
      track.keyframes = []; // Clear current setup
    });
  }

  dispose() {
    this.stop();
  }
}
