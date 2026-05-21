import * as THREE from "three";
import { EventBus, EVENTS } from "../events/EventBus.js";
import { TIMING_CONFIG } from "../config/drawConfig.js";
import { CelebrationFX } from "../fx/CelebrationFX.js";

export class MasterShowDirector {
  constructor(sceneManager) {
    this.sceneManager = sceneManager;
  }

  /**
   * Execute the full broadcast-quality draw show in sequence.
   * @param {object} resultsConfig { "pick-3": [...], "pick-4": [...] }
   */
  async executeShow(resultsConfig) {
    if (!this.sceneManager || !this.sceneManager.isReady) return;

    console.log("[MasterShowDirector] Initiating broadcast draw show sequence...");
    EventBus.dispatchEvent(new CustomEvent(EVENTS.DRAW_SEQUENCE_START));

    const groupIds = ["pick-3", "pick-4"];
    const groups = groupIds.map(id => this.sceneManager.groups[id]).filter(Boolean);
    const allMachines = groups.flatMap(group => group.machines);

    // 1. Reset all machines if already drawn
    const needsReset = allMachines.some(m => m.state === "drawn");
    if (needsReset) {
      console.log("[MasterShowDirector] Resetting machines to idle...");
      allMachines.forEach(m => {
        EventBus.dispatchEvent(new CustomEvent(EVENTS.RESET_MACHINE, { detail: { machine: m } }));
      });
      // Allow reset animation to finish
      await new Promise(r => setTimeout(r, TIMING_CONFIG.resetDurationMs || 1200));
    }

    // 2. Start mixing all machines simultaneously (transition to mixing FSM state)
    console.log("[MasterShowDirector] Activating blowers and background mixing...");
    allMachines.forEach(m => {
      EventBus.dispatchEvent(new CustomEvent(EVENTS.MIX_MACHINE, { detail: { machine: m } }));
    });

    // Set correct TV-style initial flow states:
    // Group 1: 0.3 ambient (PREPARING)
    // Group 2: 0.08 barely alive (IDLE)
    const g1 = this.sceneManager.groups["pick-3"];
    const g2 = this.sceneManager.groups["pick-4"];
    if (g1) g1.setGroupState("PREPARING", 0);
    if (g2) g2.setGroupState("IDLE", 0);

    // Start audio blower loops for both groups matching their initial states
    if (this.sceneManager.audioManager) {
      this.sceneManager.audioManager.startBlower("pick-3", -5.5, 0.6); // 60% of baseVolume for preparing machine
      this.sceneManager.audioManager.startBlower("pick-4", 4.4, 0.2);  // 20% of baseVolume for idle machine hum
    }

    // Let the balls mix and blower build up for a brief period
    await new Promise(r => setTimeout(r, 800)); // Lowered delay for faster startup

    // 3. Execute Group Sequences Serially
    for (let i = 0; i < groups.length; i++) {
      const group = groups[i];
      const targetNumbers = resultsConfig[group.config.id] || [];

      // If it's the second group, play transition camera pan first
      if (i > 0) {
        await this.playTransition(group); // Pass next group to pan directly to its intro
      } else {
        // First group intro shot
        if (this.sceneManager.cameraDirector) {
          this.sceneManager.cameraDirector.playGroupIntro(group);
          await this.sceneManager.cameraDirector.waitForImportantMoment(0.8);
        }
      }

      await this.executeGroupSequence(group, targetNumbers, i > 0);
    }

    // 4. Play Final Reveal / Celebration
    await this.playFinalReveal(resultsConfig);

    console.log("[MasterShowDirector] Show sequence completed successfully!");
    EventBus.dispatchEvent(new CustomEvent(EVENTS.DRAW_SEQUENCE_COMPLETE));
  }

  /**
   * Orchestrates a single group's draw and results reveal.
   */
  async executeGroupSequence(group, targetNumbers, skipIntro = false) {
    const groupId = group.config.id;
    console.log(`[MasterShowDirector] Focusing on Group: ${groupId}`);

    // Set Lighting focus
    if (this.sceneManager.lightingManager) {
      this.sceneManager.lightingManager.setFocusGroup(groupId);
    }

    // Set Audio emphasis (duck inactive group's blower)
    if (this.sceneManager.audioManager) {
      this.sceneManager.audioManager.setGroupAudioEmphasis(groupId);
    }

    // Transition this group to ACTIVE over 1.0 seconds
    group.setGroupState("ACTIVE", 1.0);
    if (this.sceneManager.audioManager) {
      this.sceneManager.audioManager.rampBlower(groupId, 1.0, 1.0);
    }

    // Play Group Cinematic Intro Pan only if not skipped
    if (!skipIntro && this.sceneManager.cameraDirector) {
      this.sceneManager.cameraDirector.playGroupIntro(group);
      await this.sceneManager.cameraDirector.waitForImportantMoment(0.8);
    }

    // Draw machines in this group one-by-one
    for (let j = 0; j < group.machines.length; j++) {
      const machine = group.machines[j];
      const num = targetNumbers[j] !== undefined ? targetNumbers[j] : Math.floor(Math.random() * 10);

      await this.executeMachineSequence(machine, num);
    }

    // Small pause to celebrate group reveal
    await new Promise(r => setTimeout(r, 600)); // Lowered from 1000ms
  }

  /**
   * Handles close-up, triggers extraction, and waits for a specific machine to finish drawing.
   */
  async executeMachineSequence(machine, num) {
    console.log(`[MasterShowDirector] Drawing machine: ${machine.config.id} -> target number: ${num}`);

    // Play closeup camera shot focusing on target machine
    if (this.sceneManager.cameraDirector) {
      this.sceneManager.cameraDirector.playDrawCloseup(machine, num);
      // Overlap camera: Trigger draw start at 80% closeup completion for snappier physical flow
      await this.sceneManager.cameraDirector.waitForImportantMoment(0.8);
    }

    // Start drawing
    EventBus.dispatchEvent(new CustomEvent(EVENTS.DRAW_START, { detail: { machine, num } }));

    // Wait until the draw complete event is fired for this specific machine
    await new Promise((resolve) => {
      const onDrawComplete = (event) => {
        if (event.detail && event.detail.machine === machine) {
          EventBus.removeEventListener(EVENTS.DRAW_COMPLETE, onDrawComplete);
          resolve();
        }
      };
      EventBus.addEventListener(EVENTS.DRAW_COMPLETE, onDrawComplete);
    });

    // Pacing pause: Let the ball be viewed in the tube before next action
    await new Promise(r => setTimeout(r, 500)); // Lowered from 800ms
  }

  /**
   * Plays cinematic pan transition and audio swoosh between groups.
   */
  async playTransition(nextGroup) {
    console.log("[MasterShowDirector] Swooshing to next group...");
    
    // TV-Style Flow: Ramp Group 1 down to COOLDOWN (0.2) and Group 2 up to ACTIVE (1.0) over 1.0s
    const g1 = this.sceneManager.groups["pick-3"];
    const g2 = this.sceneManager.groups["pick-4"];
    if (g1) g1.setGroupState("COOLDOWN", 1.0);
    if (g2) g2.setGroupState("ACTIVE", 1.0);

    if (this.sceneManager.audioManager) {
      this.sceneManager.audioManager.play("transition_swoosh", "sfx");
      this.sceneManager.audioManager.rampBlower("pick-3", 0.3, 1.0);  // Cooldown volume at 30%
      this.sceneManager.audioManager.rampBlower("pick-4", 1.0, 1.0);  // Active volume at 100%
    }

    if (this.sceneManager.cameraDirector) {
      // Pan directly from Group 1 to Group 2's intro framing (no extra pullback overview shot)
      this.sceneManager.cameraDirector.playGroupIntro(nextGroup);
      await this.sceneManager.cameraDirector.waitForImportantMoment(0.8);
    }
  }

  /**
   * Triggers global wide celebration, spotlight boosts, zooms and particle effects.
   */
  async playFinalReveal(resultsConfig) {
    console.log("[MasterShowDirector] Show final reveal celebration!");

    // Smoothly transition all machines back to IDLE over 1.0s to let balls settle naturally
    const g1 = this.sceneManager.groups["pick-3"];
    const g2 = this.sceneManager.groups["pick-4"];
    if (g1) g1.setGroupState("IDLE", 1.0);
    if (g2) g2.setGroupState("IDLE", 1.0);

    // Fade out audio blower loops to silence over 1.0 seconds
    if (this.sceneManager.audioManager) {
      this.sceneManager.audioManager.rampBlower("pick-3", 0.0, 1.0);
      this.sceneManager.audioManager.rampBlower("pick-4", 0.0, 1.0);
      
      setTimeout(() => {
        if (this.sceneManager.audioManager) {
          this.sceneManager.audioManager.stopAllBlowers();
        }
      }, 1100);
    }

    // Restore wide celebration lighting
    if (this.sceneManager.lightingManager) {
      this.sceneManager.lightingManager.setFocusWide(true);
    }

    // Zoom camera to final overview presentation
    if (this.sceneManager.cameraDirector) {
      this.sceneManager.cameraDirector.playCelebrationZoom();
    }

    // Emit celebration event to trigger winner banner (UI) with the last drawn number or total info
    const pick3Results = resultsConfig["pick-3"] || [];
    const pick4Results = resultsConfig["pick-4"] || [];
    const combinedString = `${pick3Results.join("")} - ${pick4Results.join("")}`;
    
    EventBus.emit(EVENTS.CELEBRATION_TRIGGERED, { targetNumber: combinedString });

    // Spawn rich particle system celebration presets
    const pSystem = this.sceneManager.particleSystem;
    if (pSystem) {
      pSystem.addEmitter(new CelebrationFX(new THREE.Vector3(-5.5, 1.2, 0), 0xffd700));
      pSystem.addEmitter(new CelebrationFX(new THREE.Vector3(4.4, 1.2, 0), 0xffd700));
      pSystem.addEmitter(new CelebrationFX(new THREE.Vector3(0, 1.5, 0), 0x00ffaa));
    }

    // Wait for cinematic zoom sequence to finish
    if (this.sceneManager.cameraDirector) {
      await this.sceneManager.cameraDirector.waitUntilFree();
    }
  }
}
