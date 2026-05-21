import { EventBus, EVENTS } from "./EventBus.js";
import { DrawAnimator } from "../animation/DrawAnimator.js";
import { IdleAnimator } from "../animation/IdleAnimator.js";
import { MixingAnimator } from "../animation/MixingAnimator.js";
import { AudioManager } from "../effects/AudioManager.js";
import { EventEffects } from "../effects/EventEffects.js";

// Global singleton instance of AudioManager
const audio = new AudioManager();

let hasSetup = false;

export function setupEventListeners() {
  if (hasSetup) return;
  hasSetup = true;

  // 1. Animation System Listeners
  EventBus.addEventListener(EVENTS.RESET_MACHINE, (event) => {
    const { machine } = event.detail;
    IdleAnimator.animateReset(machine);
  });

  EventBus.addEventListener(EVENTS.MIX_MACHINE, (event) => {
    const { machine } = event.detail;
    MixingAnimator.triggerMix(machine);
  });

  EventBus.addEventListener(EVENTS.DRAW_START, (event) => {
    const { machine, num } = event.detail;
    DrawAnimator.animateDraw(machine, num);
  });

  // 3. Visual Effects / Milestones Listeners
  EventBus.addEventListener(EVENTS.DRAW_COMPLETE, (event) => {
    const { targetNumber } = event.detail;
    EventEffects.triggerDrawMilestone(`Ball ${targetNumber} drawn!`);
  });
}
