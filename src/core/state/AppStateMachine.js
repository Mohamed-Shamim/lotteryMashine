import { State } from "./State.js";
import { Transition } from "./Transition.js";
import { EventBus, EVENTS } from "../events/EventBus.js";

export class AppStateMachine {
  constructor(context) {
    this.context = context;
    this.states = new Map();
    this.transitions = [];
    this.currentState = null;
    this.currentStateName = "BOOT";
    this.isDebugging = true;
  }

  addState(name, stateInstance) {
    this.states.set(name, stateInstance);
  }

  addTransition(from, to, guard) {
    this.transitions.push(new Transition(from, to, guard));
  }

  transition(toStateName, data) {
    const from = this.currentStateName;
    if (from === toStateName) return;

    // Find valid transition
    const validTransition = this.transitions.find(
      (t) => (t.from === "*" || t.from === from) && t.to === toStateName
    );

    if (!validTransition) {
      if (this.isDebugging) {
        console.warn(`[AppFSM] Invalid state transition requested: ${from} -> ${toStateName}`);
      }
      return false;
    }

    if (!validTransition.isAllowed(this.context, data)) {
      if (this.isDebugging) {
        console.warn(`[AppFSM] Transition ${from} -> ${toStateName} was blocked by guard.`);
      }
      return false;
    }

    if (this.isDebugging) {
      console.log(`[AppFSM] Transitioning: ${from} -> ${toStateName}`);
    }

    // Exit old state
    if (this.currentState && this.currentState.exit) {
      this.currentState.exit(this.context);
    }

    const previousStateName = this.currentStateName;
    this.currentStateName = toStateName;
    this.currentState = this.states.get(toStateName) || null;

    // Enter new state
    if (this.currentState && this.currentState.enter) {
      this.currentState.enter(this.context, data);
    }

    // Notify other systems via EventBus
    EventBus.emit("APP_STATE_CHANGED", {
      from: previousStateName,
      to: toStateName,
      data,
    });

    return true;
  }

  update(dt) {
    if (this.currentState && this.currentState.update) {
      this.currentState.update(this.context, dt);
    }
  }
}

// --------------------------------------------------
// Concrete State Classes for App State Machine
// --------------------------------------------------

export class BootState extends State {
  constructor() { super("BOOT"); }
  enter(app, data) {
    if (app.isDebugging) console.log("[AppFSM:Boot] Initializing subsystem layouts...");
  }
}

export class IntroState extends State {
  constructor() { super("INTRO"); }
  enter(app, data) {
    EventBus.emit(EVENTS.CAMERA_SEQUENCE_START, { sequenceName: "intro" });
  }
}

export class IdleState extends State {
  constructor() { super("IDLE"); }
  enter(app, data) {
    // Stage is ready, waiting for player
  }
}

export class MixingState extends State {
  constructor() { super("MIXING"); }
  enter(app, data) {
    // Notify all machines to start mixing
  }
}

export class DrawingState extends State {
  constructor() { super("DRAWING"); }
  enter(app, data) {
    // Orchestrate draw sequencing
  }
}

export class CelebrationState extends State {
  constructor() { super("CELEBRATION"); }
  enter(app, data) {
    EventBus.emit(EVENTS.CELEBRATION_TRIGGERED, data);
  }
}

export class ResettingState extends State {
  constructor() { super("RESETTING"); }
  enter(app, data) {
    // Return all systems back to idle states
  }
}
