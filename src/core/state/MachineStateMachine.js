import { State } from "./State.js";
import { Transition } from "./Transition.js";
import { EventBus } from "../events/EventBus.js";

export class MachineStateMachine {
  constructor(machine) {
    this.machine = machine;
    this.states = new Map();
    this.transitions = [];
    this.currentState = null;
    this.currentStateName = "idle";
    this.isDebugging = false;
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

    const validTransition = this.transitions.find(
      (t) => (t.from === "*" || t.from === from) && t.to === toStateName
    );

    if (!validTransition) {
      if (this.isDebugging) {
        console.warn(`[MachineFSM] Invalid state transition: ${from} -> ${toStateName}`);
      }
      return false;
    }

    if (!validTransition.isAllowed(this.machine, data)) {
      if (this.isDebugging) {
        console.warn(`[MachineFSM] Transition ${from} -> ${toStateName} was blocked by guard.`);
      }
      return false;
    }

    // Exit old state
    if (this.currentState && this.currentState.exit) {
      this.currentState.exit(this.machine);
    }

    const previousStateName = this.currentStateName;
    this.currentStateName = toStateName;
    this.currentState = this.states.get(toStateName) || null;

    // Enter new state
    if (this.currentState && this.currentState.enter) {
      this.currentState.enter(this.machine, data);
    }

    // Notify listeners
    EventBus.emit("MACHINE_STATE_CHANGED", {
      machineId: this.machine.config.id,
      from: previousStateName,
      to: toStateName,
      data,
    });

    return true;
  }

  update(dt) {
    if (this.currentState && this.currentState.update) {
      this.currentState.update(this.machine, dt);
    }
  }
}
