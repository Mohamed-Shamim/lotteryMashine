/**
 * Drawn State — the target ball is displayed in the tube.
 * Physics continues stepping so remaining balls settle completely.
 */
export class DrawnState {
  enter() {
    // DRAW_COMPLETE event is dispatched by DrawAnimator on animation completion
  }

  update(machine, dt) {
    // Continue stepping physics so non-target balls finish settling
    machine.world.step(1 / 60, dt, 3);
  }

  exit() {
    // Nothing to clean up
  }
}
