import * as THREE from "three";
import { gsap } from "gsap";
import { EventBus, EVENTS } from "../events/EventBus.js";

let instance = null;

const AUDIO_ASSETS = {
  blower_fan: "/audiofils/799531__thetechtinkerer__hvac-blower-fan.wav",
  vacuum_hum: "/audiofils/702820__silverillusionist__vacuum-tube-low-note-d0.wav",
  servo_motor: "/audiofils/808932__designerschoice__motrsrvo-samsung-galaxy-smartphone-cu_servo-motor-desk-raise_nicholas-judy_tdc.wav",
  whoosh_short: "/audiofils/391449__saturdaysoundguy__ukulele-whoosh-3.wav",
  whoosh_long: "/audiofils/854088__alexzavesa__swoosh-long.wav",
  acrylic_tap: "/audiofils/431535__annafalzzzz__acrylic-nails-tapping-str.wav",
  ping_pong: "/audiofils/149731__beskhu__balle-ping-pong-3.aiff",
  ceramic_tick: "/audiofils/371278__mafon2__eramic-lick.wav",
  air_vent: "/audiofils/50901__rutgermuller__car-air-vent.wav",
  success_sting: "/audiofils/413629__djlprojects__video-game-sfx-positive-action-long-tail.wav",
  button_click: "/audiofils/499075__16fpanskavyskocil_tom__pc-start-button-heating-2-versions.wav"
};

export class AudioManager {
  constructor() {
    if (instance) {
      return instance;
    }
    instance = this;

    this.ctx = null;
    this.listener = null;
    this.buses = {};
    this.buffers = new Map();
    this.activeSources = new Set();
    this.blowers = {};
    this.pannerPool = [];
    this.poolSize = 24;

    // Configurable parameters (exposed to Debug GUI)
    this.config = {
      masterVolume: 1.0, // Increased default
      busVolumes: {
        ambient: 0.7,    // Raised from 0.4 for clearer background presence
        sfx: 1.0,        // Raised from 0.7 for punchy sound effects
        ui: 1.0,        // Raised from 0.7 for clear start button clicking
        voice: 1.0       // Raised from 0.8
      },
      positionalFalloff: 0.5,       // Lowered from 1.2 to reduce distance-based attenuation
      positionalRefDistance: 12.0,  // Raised from 2.0 so sounds remain audible at camera depths (12-28 units)
      duckingStrength: 0.5,         // Reduced from 0.7 so ambient loops are not fully silenced during reveals
      collisionThreshold: 1.2,      // Lowered slightly to play more bounce audio
      collisionCooldown: 80,        // ms
      ambienceIntensity: 1.3,       // Boosted default ambience intensity
      playbackSpeed: 1.0,
      pitchRandomization: 0.12,
      volumeRandomization: 0.08
    };

    this.init();
    this.preloadAssets();
    this.setupEventBindings();
  }

  init() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        console.warn("[AudioManager] Web Audio API is not supported in this browser.");
        return;
      }

      this.ctx = new AudioCtx();
      this.listener = new THREE.AudioListener();

      // Create Mixer GainNodes
      const masterGain = this.ctx.createGain();
      const sfxGain = this.ctx.createGain();
      const ambientGain = this.ctx.createGain();
      const uiGain = this.ctx.createGain();
      const voiceGain = this.ctx.createGain();

      // Connect Buses
      sfxGain.connect(masterGain);
      ambientGain.connect(masterGain);
      uiGain.connect(masterGain);
      voiceGain.connect(masterGain);

      // Dynamics Compressor on Master to prevent clipping and glue mix together
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-24, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(30, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(12, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.25, this.ctx.currentTime);

      masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      // Save buses with multiple naming schemes for compatibility
      this.buses = {
        master: masterGain,
        sfx: sfxGain,
        ambient: ambientGain,
        ui: uiGain,
        voice: voiceGain,
        MasterBus: masterGain,
        SFXBus: sfxGain,
        AmbientBus: ambientGain,
        UIBus: uiGain,
        VoiceBus: voiceGain
      };

      // Set default gain values
      this.updateBusVolumes();

      // Setup Panner Pool to avoid garbage collection stuttering during heavy SFX
      for (let i = 0; i < this.poolSize; i++) {
        const gain = this.ctx.createGain();
        const panner = this.ctx.createPanner();

        panner.panningModel = "HRTF";
        panner.distanceModel = "inverse";
        panner.refDistance = this.config.positionalRefDistance;
        panner.maxDistance = 100.0;
        panner.rolloffFactor = this.config.positionalFalloff;

        gain.connect(panner);
        panner.connect(sfxGain);

        this.pannerPool.push({
          gain,
          panner,
          inUse: false,
          activeBus: sfxGain
        });
      }

      console.log("[AudioManager] Web Audio mixer buses and panner pool initialized.");
    } catch (e) {
      console.error("[AudioManager] Critical failure during Web Audio initialization:", e);
    }

    // Auto-resume AudioContext on first user interaction gesture
    const unlock = () => {
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().then(() => {
          console.log("[AudioManager] AudioContext unlocked and running.");
        });
      }
      ["click", "touchstart", "mousedown"].forEach((e) => {
        document.removeEventListener(e, unlock);
      });
    };
    ["click", "touchstart", "mousedown"].forEach((e) => {
      document.addEventListener(e, unlock);
    });
  }

  async preloadAssets() {
    if (!this.ctx) return;
    console.log("[AudioManager] Preloading audio files...");
    const loadPromises = Object.entries(AUDIO_ASSETS).map(async ([key, url]) => {
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error ${response.status}`);
        const arrayBuffer = await response.arrayBuffer();
        const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);
        this.buffers.set(key, audioBuffer);
        console.log(`[AudioManager] Preloaded asset: ${key}`);
      } catch (err) {
        console.warn(`[AudioManager] Error loading asset "${key}" (${url}). Synthesizer fallbacks will be used:`, err);
      }
    });
    await Promise.all(loadPromises);
    console.log(`[AudioManager] Preload sequence finished. Loaded ${this.buffers.size}/${Object.keys(AUDIO_ASSETS).length} files.`);
  }

  setupEventBindings() {
    // 1. Reset Machine
    EventBus.subscribe(EVENTS.RESET_MACHINE, () => {
      this.play("button_click", "ui", { volumeScale: 0.5 });
    });

    // 2. Mix Machine
    EventBus.subscribe(EVENTS.MIX_MACHINE, (detail) => {
      this.play("button_click", "ui", { volumeScale: 0.8 });
    });

    // 3. Draw Start (Extraction Triggered)
    EventBus.subscribe(EVENTS.DRAW_START, (detail) => {
      const machine = detail?.machine;
      const pos = new THREE.Vector3();
      if (machine && machine.group) {
        machine.group.getWorldPosition(pos);
      }

      // Air burst, servo motor startup, swoosh transition
      this.playSpatial("air_vent", pos, "sfx", { volumeScale: 1.0 });
      this.playSpatial("servo_motor", pos, "sfx", { volumeScale: 0.75 });
      this.playSpatial("whoosh_short", pos, "sfx", { volumeScale: 0.9, pitchVariance: true });

      // Duck ambient audio to focus on extraction details
      this.duckBuses(true, 0.3);
    });

    // 4. Ball Entered Tube
    EventBus.subscribe(EVENTS.BALL_ENTERED_TUBE, (detail) => {
      const machine = detail?.machine;
      const pos = new THREE.Vector3();
      if (machine && machine.tube && machine.tube.group) {
        machine.tube.group.getWorldPosition(pos);
      } else if (machine && machine.group) {
        machine.group.getWorldPosition(pos);
        pos.y += 2.0;
      }

      // Play stronger impact collision and mechanical tick
      this.playSpatial("ping_pong", pos, "sfx", { volumeScale: 1.3, pitchVariance: true });
      this.playSpatial("servo_motor", pos, "sfx", { volumeScale: 0.5, playbackSpeed: 1.5 });
    });

    // 5. Draw Complete (Individual Machine result shown)
    EventBus.subscribe(EVENTS.DRAW_COMPLETE, (detail) => {
      const machine = detail?.machine;
      const pos = new THREE.Vector3();
      if (machine && machine.group) {
        machine.group.getWorldPosition(pos);
      }

      // Cinematic swoop, positive chime, and metallic detail
      this.playSpatial("whoosh_long", pos, "sfx", { volumeScale: 0.8 });
      this.playSpatial("ceramic_tick", pos, "sfx", { volumeScale: 1.1, pitchVariance: true });
      this.play("success_sting", "ui", { volumeScale: 0.65 });

      // Restore normal volumes after a brief hold
      setTimeout(() => {
        this.duckBuses(false, 1.2);
      }, 1500);
    });

    // 6. Celebration Triggered (Whole show complete)
    EventBus.subscribe(EVENTS.CELEBRATION_TRIGGERED, () => {
      this.play("success_sting", "ui", { volumeScale: 1.2, pitchVariance: false });
      this.play("whoosh_long", "sfx", { volumeScale: 1.0 });

      // Duck blowers down to silence completely
      this.duckBuses(true, 0.4);
    });

    // 7. Ball Physics Collisions
    EventBus.subscribe(EVENTS.BALL_COLLISION, (detail) => {
      const { position, impactForce } = detail;
      if (!position) return;

      // Select random impact material sound
      const clips = ["acrylic_tap", "ping_pong", "ceramic_tick"];
      const randomClip = clips[Math.floor(Math.random() * clips.length)];

      // Scale volume based on force (threshold is normally 1.5)
      const scale = THREE.MathUtils.clamp((impactForce - this.config.collisionThreshold) / 2.0 + 0.1, 0.1, 1.0);

      this.playSpatial(randomClip, position, "sfx", {
        volumeScale: scale,
        pitchVariance: true,
        volumeVariance: true
      });
    });
  }

  getPannerFromPool(busNode) {
    let pannerItem = this.pannerPool.find(p => !p.inUse);
    if (!pannerItem) {
      // Pool overflow fallback: create on the fly
      const gain = this.ctx.createGain();
      const panner = this.ctx.createPanner();

      panner.panningModel = "HRTF";
      panner.distanceModel = "inverse";
      panner.refDistance = this.config.positionalRefDistance;
      panner.maxDistance = 100.0;
      panner.rolloffFactor = this.config.positionalFalloff;

      gain.connect(panner);
      panner.connect(busNode);

      pannerItem = { gain, panner, inUse: true, activeBus: busNode };
      this.pannerPool.push(pannerItem);
      return pannerItem;
    }

    pannerItem.inUse = true;

    // Connect to correct bus if needed
    if (pannerItem.activeBus !== busNode) {
      try { pannerItem.panner.disconnect(); } catch (e) {}
      pannerItem.panner.connect(busNode);
      pannerItem.activeBus = busNode;
    }

    // Update spatial parameters to latest settings
    pannerItem.panner.refDistance = this.config.positionalRefDistance;
    pannerItem.panner.rolloffFactor = this.config.positionalFalloff;

    return pannerItem;
  }

  updateBusVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.buses.master.gain.setValueAtTime(this.config.masterVolume, now);
    this.buses.ambient.gain.setValueAtTime(this.config.busVolumes.ambient, now);
    this.buses.sfx.gain.setValueAtTime(this.config.busVolumes.sfx, now);
    this.buses.ui.gain.setValueAtTime(this.config.busVolumes.ui, now);
    this.buses.voice.gain.setValueAtTime(this.config.busVolumes.voice, now);
  }

  /**
   * Play a stereo sound clip. Uses synthetic synthesis if file buffer fails to preload.
   */
  play(clipName, busName = "sfx", options = {}) {
    if (!this.ctx) return null;

    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    const busNode = this.buses[busName] || this.buses.sfx;
    const now = this.ctx.currentTime;

    const gainNode = this.ctx.createGain();
    const baseVolume = options.volumeScale !== undefined ? options.volumeScale : 1.0;
    const volRand = options.volumeVariance !== false
      ? (1.0 + (Math.random() * 2 - 1) * this.config.volumeRandomization)
      : 1.0;

    gainNode.gain.setValueAtTime(baseVolume * volRand, now);
    gainNode.connect(busNode);

    // Resolve legacy clip names to new preloaded assets
    let resolvedClip = clipName;
    if (clipName === "transition_swoosh") resolvedClip = "whoosh_long";
    else if (clipName === "draw_start" || clipName === "mix" || clipName === "reset") resolvedClip = "button_click";
    else if (clipName === "draw_complete") resolvedClip = "success_sting";

    if (this.buffers.has(resolvedClip)) {
      const source = this.ctx.createBufferSource();
      source.buffer = this.buffers.get(resolvedClip);
      source.loop = !!options.loop;

      const pitchRand = options.pitchVariance !== false
        ? (1.0 + (Math.random() * 2 - 1) * this.config.pitchRandomization)
        : 1.0;
      source.playbackRate.setValueAtTime(this.config.playbackSpeed * pitchRand, now);

      source.connect(gainNode);
      source.start();

      this.activeSources.add(source);
      source.onended = () => {
        try { gainNode.disconnect(); } catch (e) {}
        this.activeSources.delete(source);
      };
      return source;
    } else {
      // Fallback synthesizer
      this.synthesizeSound(clipName, gainNode, options);
      return null;
    }
  }

  /**
   * Play a spatial 3D sound clip at the given position.
   */
  playSpatial(clipName, position, busName = "sfx", options = {}) {
    if (!this.ctx) return null;

    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    const busNode = this.buses[busName] || this.buses.sfx;
    const pannerItem = this.getPannerFromPool(busNode);

    const now = this.ctx.currentTime;
    if (position) {
      pannerItem.panner.positionX.setValueAtTime(position.x || 0, now);
      pannerItem.panner.positionY.setValueAtTime(position.y || 0, now);
      pannerItem.panner.positionZ.setValueAtTime(position.z || 0, now);
    }

    const baseVolume = options.volumeScale !== undefined ? options.volumeScale : 1.0;
    const volRand = options.volumeVariance !== false
      ? (1.0 + (Math.random() * 2 - 1) * this.config.volumeRandomization)
      : 1.0;
    pannerItem.gain.gain.setValueAtTime(baseVolume * volRand, now);

    // Resolve legacy clip names to new preloaded assets
    let resolvedClip = clipName;
    if (clipName === "transition_swoosh") resolvedClip = "whoosh_long";
    else if (clipName === "draw_start" || clipName === "mix" || clipName === "reset") resolvedClip = "button_click";
    else if (clipName === "draw_complete") resolvedClip = "success_sting";

    if (this.buffers.has(resolvedClip)) {
      const source = this.ctx.createBufferSource();
      source.buffer = this.buffers.get(resolvedClip);
      source.loop = !!options.loop;

      const pitchRand = options.pitchVariance !== false
        ? (1.0 + (Math.random() * 2 - 1) * this.config.pitchRandomization)
        : 1.0;
      source.playbackRate.setValueAtTime(this.config.playbackSpeed * pitchRand, now);

      source.connect(pannerItem.gain);
      source.start();

      this.activeSources.add(source);
      source.onended = () => {
        pannerItem.inUse = false;
        this.activeSources.delete(source);
      };
      return source;
    } else {
      // Fallback spatial synthesizer
      this.synthesizeSpatialFallback(clipName, pannerItem, options);
      return null;
    }
  }

  synthesizeSound(type, gainNode, options) {
    const osc = this.ctx.createOscillator();
    osc.connect(gainNode);
    const now = this.ctx.currentTime;

    if (type === "draw_start" || type === "mix") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(800, now + 0.8);
      gainNode.gain.setValueAtTime(0.3, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      osc.start(now);
      osc.stop(now + 0.8);
      osc.onended = () => gainNode.disconnect();
    } else if (type === "draw_complete" || type === "success_sting" || type === "fanfare") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.15);
      gainNode.gain.setValueAtTime(0.4, now);
      gainNode.gain.setValueAtTime(0.4, now + 0.15);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.start(now);
      osc.stop(now + 0.6);
      osc.onended = () => gainNode.disconnect();
    } else if (type === "transition_swoosh" || type === "whoosh_long" || type === "whoosh_short") {
      osc.type = "sine";
      const duration = type === "whoosh_short" ? 0.4 : 0.8;
      osc.frequency.setValueAtTime(80, now);
      osc.frequency.exponentialRampToValueAtTime(450, now + duration / 2);
      osc.frequency.exponentialRampToValueAtTime(80, now + duration);
      gainNode.gain.setValueAtTime(0.01, now);
      gainNode.gain.linearRampToValueAtTime(0.35, now + duration / 2);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.start(now);
      osc.stop(now + duration);
      osc.onended = () => gainNode.disconnect();
    } else if (type === "button_click") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(200, now + 0.15);
      gainNode.gain.setValueAtTime(0.25, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
      osc.onended = () => gainNode.disconnect();
    } else {
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, now);
      gainNode.gain.setValueAtTime(0.1, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
      osc.onended = () => gainNode.disconnect();
    }
  }

  synthesizeSpatialFallback(clipName, pannerItem, options) {
    const osc = this.ctx.createOscillator();
    osc.connect(pannerItem.gain);
    const now = this.ctx.currentTime;

    if (clipName === "acrylic_tap" || clipName === "ping_pong" || clipName === "ceramic_tick") {
      osc.type = "sine";
      const baseFreq = clipName === "acrylic_tap" ? 800 : (clipName === "ping_pong" ? 1000 : 1200);
      const pitchRand = 1.0 + (Math.random() * 2 - 1) * this.config.pitchRandomization;
      osc.frequency.setValueAtTime(baseFreq * pitchRand, now);
      pannerItem.gain.gain.setValueAtTime(pannerItem.gain.gain.value * 0.15, now);
      pannerItem.gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
      osc.onended = () => { pannerItem.inUse = false; };
    } else if (clipName === "servo_motor") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(100, now);
      osc.frequency.linearRampToValueAtTime(150, now + 0.4);
      pannerItem.gain.gain.setValueAtTime(pannerItem.gain.gain.value * 0.08, now);
      pannerItem.gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
      osc.onended = () => { pannerItem.inUse = false; };
    } else if (clipName === "whoosh_short" || clipName === "whoosh_long") {
      osc.type = "sine";
      const duration = clipName === "whoosh_short" ? 0.35 : 0.75;
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(600, now + duration / 2);
      osc.frequency.exponentialRampToValueAtTime(150, now + duration);
      pannerItem.gain.gain.setValueAtTime(0.01, now);
      pannerItem.gain.gain.linearRampToValueAtTime(pannerItem.gain.gain.value * 0.25, now + duration / 2);
      pannerItem.gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.start(now);
      osc.stop(now + duration);
      osc.onended = () => { pannerItem.inUse = false; };
    } else if (clipName === "air_vent") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(60, now);
      pannerItem.gain.gain.setValueAtTime(pannerItem.gain.gain.value * 0.3, now);
      pannerItem.gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.start(now);
      osc.stop(now + 0.5);
      osc.onended = () => { pannerItem.inUse = false; };
    } else {
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, now);
      pannerItem.gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
      osc.onended = () => { pannerItem.inUse = false; };
    }
  }

  /**
   * Spatial looping blower/vacuum hum sound setups.
   */
  startBlower(groupId, xPos, initialVolumeMultiplier = 1.0) {
    if (!this.ctx) return;
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    if (this.blowers[groupId]) {
      this.stopBlower(groupId);
    }

    const blowerGain = this.ctx.createGain();
    const panner = this.ctx.createPanner();

    panner.panningModel = "HRTF";
    panner.distanceModel = "inverse";
    panner.refDistance = this.config.positionalRefDistance;
    panner.maxDistance = 100.0;
    panner.rolloffFactor = this.config.positionalFalloff;

    panner.positionX.setValueAtTime(xPos, this.ctx.currentTime);
    panner.positionY.setValueAtTime(0.5, this.ctx.currentTime);
    panner.positionZ.setValueAtTime(3.0, this.ctx.currentTime);

    blowerGain.connect(panner);
    panner.connect(this.buses.ambient);

    const baseVolume = 0.55;
    blowerGain.gain.value = baseVolume * initialVolumeMultiplier * this.config.ambienceIntensity;

    const sources = [];

    const hasBlowerFile = this.buffers.has("blower_fan");
    const hasHumFile = this.buffers.has("vacuum_hum");

    if (hasBlowerFile && hasHumFile) {
      const blowerSource = this.ctx.createBufferSource();
      blowerSource.buffer = this.buffers.get("blower_fan");
      blowerSource.loop = true;

      const humSource = this.ctx.createBufferSource();
      humSource.buffer = this.buffers.get("vacuum_hum");
      humSource.loop = true;

      blowerSource.connect(blowerGain);
      humSource.connect(blowerGain);

      blowerSource.start();
      humSource.start();

      sources.push(blowerSource, humSource);
      console.log(`[AudioManager] Started real blower loops for ${groupId} at x:${xPos}`);
    } else {
      // Synthesizer fallback
      const oscLow = this.ctx.createOscillator();
      const oscHigh = this.ctx.createOscillator();
      const noiseGain = this.ctx.createGain();

      oscLow.type = "triangle";
      oscLow.frequency.setValueAtTime(75, this.ctx.currentTime);

      oscHigh.type = "sine";
      oscHigh.frequency.setValueAtTime(160, this.ctx.currentTime);

      const bufferSize = this.ctx.sampleRate * 1.0;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      const noiseSource = this.ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 220;
      filter.Q.value = 1.0;

      noiseSource.connect(filter);
      filter.connect(noiseGain);

      const oscLowGain = this.ctx.createGain();
      oscLowGain.gain.value = 0.45;
      oscLow.connect(oscLowGain);

      const oscHighGain = this.ctx.createGain();
      oscHighGain.gain.value = 0.25;
      oscHigh.connect(oscHighGain);

      oscLowGain.connect(blowerGain);
      oscHighGain.connect(blowerGain);
      noiseGain.connect(blowerGain);

      noiseGain.gain.value = 0.05;

      oscLow.start();
      oscHigh.start();
      noiseSource.start();

      sources.push(oscLow, oscHigh, noiseSource);
      console.log(`[AudioManager] Started synthetic blower loops fallback for ${groupId} at x:${xPos}`);
    }

    this.blowers[groupId] = {
      sources,
      blowerGain,
      panner,
      originalVolume: baseVolume,
    };
  }

  stopBlower(groupId) {
    const blower = this.blowers[groupId];
    if (!blower) return;

    const now = this.ctx.currentTime;
    try {
      blower.blowerGain.gain.setValueAtTime(blower.blowerGain.gain.value, now);
      blower.blowerGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    } catch (e) {}

    setTimeout(() => {
      blower.sources.forEach((src) => {
        try { src.stop(); } catch (e) {}
        try { src.disconnect(); } catch (e) {}
      });
      try { blower.blowerGain.disconnect(); } catch (e) {}
      try { blower.panner.disconnect(); } catch (e) {}
    }, 600);

    delete this.blowers[groupId];
  }

  rampBlower(groupId, targetVolumeMultiplier, duration = 1.5) {
    const blower = this.blowers[groupId];
    if (!blower) return;

    const targetVolume = blower.originalVolume * targetVolumeMultiplier * this.config.ambienceIntensity;
    console.log(`[AudioManager] Ramping blower ${groupId} to ${targetVolume} (multiplier: ${targetVolumeMultiplier}) over ${duration}s`);

    gsap.to(blower.blowerGain.gain, {
      value: targetVolume,
      duration: duration,
      ease: "power2.out"
    });
  }

  setGroupAudioEmphasis(activeGroupId) {
    if (!this.ctx) return;
    Object.keys(this.blowers).forEach((groupId) => {
      const blower = this.blowers[groupId];
      if (!blower) return;
      const targetVolume = (groupId === activeGroupId)
        ? blower.originalVolume * 1.5
        : blower.originalVolume * 0.2;

      gsap.to(blower.blowerGain.gain, {
        value: targetVolume * this.config.ambienceIntensity,
        duration: 0.8,
        ease: "power2.out"
      });
    });
  }

  stopAllBlowers() {
    Object.keys(this.blowers).forEach((groupId) => {
      this.stopBlower(groupId);
    });
  }

  fadeBus(busName, targetVolume, duration) {
    const bus = this.buses[busName];
    if (!bus) return;

    gsap.to(bus.gain, {
      value: targetVolume,
      duration,
      ease: "power1.inOut",
    });
  }

  /**
   * Duck background ambience and SFX during announcements, wins, or reveals.
   */
  duckBuses(isDucked, duration = 0.4) {
    if (!this.ctx) return;

    const strength = this.config.duckingStrength;
    const normalAmbient = this.config.busVolumes.ambient;
    const normalSFX = this.config.busVolumes.sfx;

    const targetAmbient = isDucked ? normalAmbient * (1.0 - strength) : normalAmbient;
    const targetSFX = isDucked ? normalSFX * (1.0 - strength * 0.4) : normalSFX;

    gsap.to(this.buses.ambient.gain, {
      value: targetAmbient,
      duration: duration,
      ease: "power2.out"
    });

    gsap.to(this.buses.sfx.gain, {
      value: targetSFX,
      duration: duration,
      ease: "power2.out"
    });
  }

  /**
   * Dynamically update Web Audio listener to match the camera matrix.
   */
  updateListener(camera) {
    if (!this.ctx || !this.ctx.listener) return;

    const wp = new THREE.Vector3();
    camera.getWorldPosition(wp);

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);

    const listener = this.ctx.listener;
    const now = this.ctx.currentTime;

    if (listener.positionX) {
      // Modern Web Audio API
      listener.positionX.setValueAtTime(wp.x, now);
      listener.positionY.setValueAtTime(wp.y, now);
      listener.positionZ.setValueAtTime(wp.z, now);
      listener.forwardX.setValueAtTime(forward.x, now);
      listener.forwardY.setValueAtTime(forward.y, now);
      listener.forwardZ.setValueAtTime(forward.z, now);
      listener.upX.setValueAtTime(up.x, now);
      listener.upY.setValueAtTime(up.y, now);
      listener.upZ.setValueAtTime(up.z, now);
    } else {
      // Legacy Web Audio API fallback
      listener.setPosition(wp.x, wp.y, wp.z);
      listener.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
    }
  }

  dispose() {
    this.stopAllBlowers();
    this.activeSources.forEach((src) => {
      try { src.stop(); } catch (e) {}
    });
    this.activeSources.clear();

    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
    instance = null;
  }
}
