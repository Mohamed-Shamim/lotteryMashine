/**
 * Abstract Base Class for state machine states.
 */
export class State {
  constructor(name) {
    this.name = name;
  }

  /**
   * Called when entering the state.
   * @param {any} context 
   * @param {any} [data] 
   */
  enter(context, data) {
    // Override in subclass
  }

  /**
   * Called on every frame update.
   * @param {any} context 
   * @param {number} dt 
   */
  update(context, dt) {
    // Override in subclass
  }

  /**
   * Called when leaving the state.
   * @param {any} context 
   */
  exit(context) {
    // Override in subclass
  }
}
