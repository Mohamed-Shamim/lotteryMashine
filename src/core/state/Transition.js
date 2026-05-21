/**
 * Encapsulates state transitions and guard conditions.
 */
export class Transition {
  /**
   * @param {string} fromStateName 
   * @param {string} toStateName 
   * @param {Function} [guard] Optional predicate returning boolean to allow transition
   */
  constructor(fromStateName, toStateName, guard = () => true) {
    this.from = fromStateName;
    this.to = toStateName;
    this.guard = guard;
  }

  /**
   * Checks if this transition is allowed.
   * @param {any} context 
   * @param {any} [data] 
   * @returns {boolean}
   */
  isAllowed(context, data) {
    try {
      return this.guard(context, data);
    } catch (err) {
      console.error(`[Transition] Guard error on transition ${this.from} -> ${this.to}:`, err);
      return false;
    }
  }
}
