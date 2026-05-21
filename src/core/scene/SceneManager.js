import * as THREE from "three";
import { GUI } from "lil-gui";
import { RendererManager } from "./RendererManager.js";
import { CameraManager } from "./CameraManager.js";
import { LightingManager } from "./LightingManager.js";
import { MaterialManager } from "./MaterialManager.js";
import { MachineGroup } from "../machines/MachineGroup.js";
import { DRAW_GROUPS } from "../config/drawConfig.js";
import { ResourceTracker } from "../resources/ResourceTracker.js";

// Cinematic Broadcast Engine Imports
import { CameraDirector } from "./CameraDirector.js";
import { CinematicSequencer } from "../cinematics/CinematicSequencer.js";
import { AudioManager } from "../effects/AudioManager.js";
import { GPUParticleSystem } from "../fx/GPUParticleSystem.js";
import { InteractionManager } from "../interaction/InteractionManager.js";
import { AssetStreamingManager } from "../assets/AssetStreamingManager.js";
import { SocketManager } from "../network/SocketManager.js";
import { SyncManager } from "../network/SyncManager.js";
import { ReplayRecorder } from "../replay/ReplayRecorder.js";

export class SceneManager {
  constructor(container, pipeline, onReady) {
    this.container = container;
    this.pipeline = pipeline;
    this.onReady = onReady;
    this.isReady = false;
    this.timer = new THREE.Timer();
    this.timer.connect(document);
    this.groups = {};
    this.resources = new ResourceTracker();
    this.init();
  }

  async init() {
    this.scene = new THREE.Scene();
    this.layers = this.createSceneLayers();

    // Setup Canvas background
    const bgCanvas = document.createElement("canvas");
    bgCanvas.width = 1024;
    bgCanvas.height = 512;
    const bgCtx = bgCanvas.getContext("2d");
    const bgGrad = bgCtx.createRadialGradient(512, 256, 10, 512, 256, 600);
    bgGrad.addColorStop(0, "#2c3045");
    bgGrad.addColorStop(0.6, "#12141c");
    bgGrad.addColorStop(1, "#050608");
    bgCtx.fillStyle = bgGrad;
    bgCtx.fillRect(0, 0, 1024, 512);
    const bgTexture = this.resources.track(new THREE.CanvasTexture(bgCanvas));
    bgTexture.colorSpace = THREE.SRGBColorSpace;
    this.scene.background = bgTexture;

    // Managers
    this.rendererManager = new RendererManager(this.container);
    this.cameraManager = new CameraManager(this.rendererManager.getDomElement());
    this.lightingManager = new LightingManager(this.lightingLayer);
    this.materials = new MaterialManager(
      this.rendererManager.renderer,
      this.resources,
      { ballColors: this.getConfiguredBallColors() }
    );

    // Environment Setup via Pipeline
    const envMap = this.pipeline.get("envMap");
    if (envMap) {
      this.resources.track(envMap);
      envMap.mapping = THREE.EquirectangularReflectionMapping;
      this.scene.environment = envMap;
    } else {
      console.warn("[SceneManager] Environment map missing, falling back to procedural env.");
      this.setupProceduralEnvironment();
    }

    // Floor Mesh
    this.floorGeo = this.resources.track(new THREE.PlaneGeometry(100, 100));
    this.floorMat = this.resources.track(new THREE.ShadowMaterial({ opacity: 0.35 }));
    this.floor = new THREE.Mesh(this.floorGeo, this.floorMat);
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.y = -3.1;
    this.floor.receiveShadow = true;
    this.worldLayer.add(this.floor);
    this.resources.track(this.floor);

    // Build Machine Groups from config
    DRAW_GROUPS.forEach((gConfig) => {
      const group = new MachineGroup(gConfig, this.materials);
      this.groups[gConfig.id] = group;
      this.worldLayer.add(group.group);
    });

    // Initialize Cinematic & Broadcast Engine Subsystems
    this.cameraDirector = new CameraDirector(this.cameraManager.camera, this.cameraManager.controls);
    this.particleSystem = new GPUParticleSystem(this.scene, this.resources);
    this.audioManager = new AudioManager();
    if (this.cameraManager && this.cameraManager.camera && this.audioManager.listener) {
      this.cameraManager.camera.add(this.audioManager.listener);
    }
    this.sequencer = new CinematicSequencer({
      cameraDirector: this.cameraDirector,
      particleSystem: this.particleSystem,
      audioManager: this.audioManager,
    });
    this.interaction = new InteractionManager(
      this.rendererManager.getDomElement(),
      this.cameraManager.camera
    );
    this.assets = new AssetStreamingManager();
    this.assets.start();

    this.socket = new SocketManager();
    this.socket.connect();
    this.sync = new SyncManager(this.socket, null);

    this.recorder = new ReplayRecorder();

    // Register Chamber meshes as interactive elements
    Object.values(this.groups).forEach((group) => {
      group.machines.forEach((mach) => {
        if (mach.chamber && mach.chamber.meshes) {
          mach.chamber.meshes.forEach((mesh) => {
            this.interaction.addTarget(mesh);
          });
        }
      });
    });

    this.interaction.onSelect = (mesh) => {
      Object.values(this.groups).forEach((group) => {
        const found = group.machines.find(
          (m) => m.chamber && m.chamber.meshes.includes(mesh)
        );
        if (found) {
          console.log("[SceneManager] Clicked machine base, starting mix!");
          found.startMixing();
        }
      });
    };

    this.interaction.onHoverEnter = (mesh) => {
      document.body.style.cursor = "pointer";
    };

    this.interaction.onHoverExit = (mesh) => {
      document.body.style.cursor = "default";
    };

    this.resources.track(this.scene);

    this.onResize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      this.cameraManager.updateAspect(width, height);
      this.rendererManager.setSize(width, height);
    };
    window.addEventListener("resize", this.onResize);

    // Setup Audio Debug GUI on the left side of the screen
    try {
      const gui = new GUI({ title: "🔊 Cinematic Audio Debug" });
      gui.domElement.style.left = "15px";
      gui.domElement.style.right = "auto";
      gui.domElement.style.top = "15px";
      gui.domElement.style.zIndex = "9999";

      const config = this.audioManager.config;

      // Master Volume
      gui.add(config, "masterVolume", 0.0, 1.0, 0.05)
        .name("Master Vol")
        .onChange(() => this.audioManager.updateBusVolumes());

      // Bus Volumes
      const busFolder = gui.addFolder("Mixer Buses");
      busFolder.add(config.busVolumes, "ambient", 0.0, 1.0, 0.05)
        .name("Ambient Bus")
        .onChange(() => this.audioManager.updateBusVolumes());
      busFolder.add(config.busVolumes, "sfx", 0.0, 1.0, 0.05)
        .name("SFX Bus")
        .onChange(() => this.audioManager.updateBusVolumes());
      busFolder.add(config.busVolumes, "ui", 0.0, 1.0, 0.05)
        .name("UI Bus")
        .onChange(() => this.audioManager.updateBusVolumes());
      busFolder.add(config.busVolumes, "voice", 0.0, 1.0, 0.05)
        .name("Voice Bus")
        .onChange(() => this.audioManager.updateBusVolumes());

      // Spatial & Effects
      const spatialFolder = gui.addFolder("Spatial & Effects");
      spatialFolder.add(config, "positionalFalloff", 0.1, 5.0, 0.1)
        .name("Spatial Falloff");
      spatialFolder.add(config, "positionalRefDistance", 0.5, 10.0, 0.5)
        .name("Ref Distance");
      spatialFolder.add(config, "duckingStrength", 0.0, 1.0, 0.05)
        .name("Ducking Force");
      spatialFolder.add(config, "ambienceIntensity", 0.0, 2.0, 0.1)
        .name("Ambience Boost")
        .onChange(() => {
          Object.keys(this.audioManager.blowers).forEach((id) => {
            const blower = this.audioManager.blowers[id];
            if (blower && blower.blowerGain) {
              blower.blowerGain.gain.setValueAtTime(
                blower.originalVolume * config.ambienceIntensity,
                this.audioManager.ctx.currentTime
              );
            }
          });
        });

      // Collisions
      const colFolder = gui.addFolder("Ball Collisions");
      colFolder.add(config, "collisionThreshold", 0.1, 5.0, 0.1)
        .name("Force Thresh");
      colFolder.add(config, "collisionCooldown", 10, 500, 10)
        .name("Cooldown (ms)");

      // Variance
      const varFolder = gui.addFolder("Randomization & Speed");
      varFolder.add(config, "playbackSpeed", 0.25, 2.0, 0.05)
        .name("Speed Multiplier");
      varFolder.add(config, "pitchRandomization", 0.0, 0.5, 0.01)
        .name("Pitch Variance");
      varFolder.add(config, "volumeRandomization", 0.0, 0.5, 0.01)
        .name("Volume Variance");

      gui.open();
      this.gui = gui;
    } catch (err) {
      console.warn("[SceneManager] Failed to load lil-gui panel:", err);
    }

    // Perform GPU warmup
    await this.pipeline.warmup(
      this.rendererManager.renderer,
      this.scene,
      this.cameraManager.camera
    );

    this.isReady = true;
    if (this.onReady) {
      this.onReady();
    }
    this.animate();
  }

  createSceneLayers() {
    const layerNames = [
      "worldLayer",
      "fxLayer",
      "uiLayer",
      "debugLayer",
      "lightingLayer",
    ];

    return layerNames.reduce((layers, name) => {
      const layer = new THREE.Group();
      layer.name = name;
      this.scene.add(layer);
      this[name] = layer;
      layers[name] = layer;
      return layers;
    }, {});
  }

  getConfiguredBallColors() {
    return [
      ...new Set(
        DRAW_GROUPS.flatMap((group) =>
          group.machines.map((machine) => machine.ballColor)
        )
      ),
    ];
  }

  setupProceduralEnvironment() {
    const canvas = document.createElement("canvas");
    canvas.width = 2048;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#050508";
    ctx.fillRect(0, 0, 2048, 1024);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(512, 0, 1024, 250);
    ctx.fillRect(200, 250, 150, 600);
    ctx.fillRect(1698, 250, 150, 600);
    ctx.fillRect(800, 400, 150, 200);
    ctx.fillRect(1098, 400, 150, 200);

    const envTexture = this.resources.track(new THREE.CanvasTexture(canvas));
    envTexture.mapping = THREE.EquirectangularReflectionMapping;
    envTexture.colorSpace = THREE.SRGBColorSpace;
    this.scene.environment = envTexture;
  }

  animate = (timestamp) => {
    this.animationId = requestAnimationFrame(this.animate);
    this.timer.update(timestamp);

    // Clamp dt to prevent physics explosions on low FPS or tab-switch spikes
    const dt = Math.min(this.timer.getDelta(), 1 / 30);

    // 1. Update camera director and controls
    if (this.cameraDirector) {
      this.cameraDirector.update(dt);
    } else if (this.cameraManager) {
      this.cameraManager.update(dt);
    }

    // Update Web Audio Listener position/orientation to match active camera
    if (this.audioManager && this.cameraManager && this.cameraManager.camera) {
      this.audioManager.updateListener(this.cameraManager.camera);
    }

    // 2. Update physics simulation in each group
    Object.values(this.groups).forEach((group) => {
      group.updatePhysics(dt);
    });

    // 3. Update GPUParticles and Sequencer
    if (this.particleSystem) this.particleSystem.update(dt);
    if (this.sequencer) this.sequencer.update(dt);

    // 4. Update Interaction Raycasting Hover State
    if (this.interaction) this.interaction.update();

    // 5. Update Replay Logging
    const elapsed = this.timer.getElapsed();
    if (this.recorder && this.recorder.isRecording) {
      const allBalls = Object.values(this.groups).flatMap((g) => g.balls || []);
      this.recorder.recordFrame(elapsed, allBalls, this.cameraDirector);
    }
    if (this.player && this.player.isPlaying) {
      this.player.update(dt);
    }

    // 6. Direct WebGL rendering (post-processing disabled)
    this.rendererManager.render(this.scene, this.cameraManager.camera);
  };

  dispose() {
    window.removeEventListener("resize", this.onResize);
    if (this.animationId) cancelAnimationFrame(this.animationId);

    // Dispose all machine groups
    Object.values(this.groups).forEach((group) => {
      group.dispose();
    });
    this.groups = {};

    // Floor disposal
    if (this.floorGeo) this.floorGeo.dispose();
    if (this.floorMat) this.floorMat.dispose();

    // Cinematic & Broadcast Subsystems
    if (this.cameraDirector) this.cameraDirector.dispose();
    if (this.particleSystem) this.particleSystem.dispose();
    if (this.audioManager) this.audioManager.dispose();
    if (this.sequencer) this.sequencer.dispose();
    if (this.interaction) this.interaction.dispose();
    if (this.assets) this.assets.dispose();
    if (this.socket) this.socket.dispose();
    if (this.sync) this.sync.dispose();

    // Subsystems disposal
    if (this.materials) this.materials.dispose();
    if (this.lightingManager) this.lightingManager.dispose();
    if (this.cameraManager) this.cameraManager.dispose();

    if (this.scene.background && this.scene.background.dispose) {
      this.scene.background.dispose();
    }
    if (this.scene.environment && this.scene.environment.dispose) {
      this.scene.environment.dispose();
    }

    if (this.gui) {
      this.gui.destroy();
      this.gui = null;
    }

    if (this.resources) this.resources.dispose();
    if (this.rendererManager) this.rendererManager.dispose();
  }
}
