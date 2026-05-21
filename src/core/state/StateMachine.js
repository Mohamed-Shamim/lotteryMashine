/**
 * Generic Finite State Machine engine.
 * Each state must implement: enter(machine, data), update(machine, dt), exit(machine)
 */
export class StateMachine {
  constructor(owner) {
    this.owner = owner;
    this.states = new Map();
    this.currentState = null;
    this.currentStateName = "none";
  }

  addState(name, state) {
    this.states.set(name, state);
  }

  transition(name, data) {
    if (!this.states.has(name)) {
      console.warn(`[FSM] Unknown state: "${name}"`);
      return;
    }

    // Exit current state
    if (this.currentState && this.currentState.exit) {
      this.currentState.exit(this.owner);
    }

    this.currentStateName = name;
    this.currentState = this.states.get(name);

    // Enter new state
    if (this.currentState.enter) {
      this.currentState.enter(this.owner, data);
    }
  }

  update(dt) {
    if (this.currentState && this.currentState.update) {
      this.currentState.update(this.owner, dt);
    }
  }
}
