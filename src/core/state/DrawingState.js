/**
 * Drawing State — a target ball is being animated up the extraction tube.
 * Physics continues stepping so the remaining balls settle naturally.
 */
export class DrawingState {
  enter() {
    // GSAP animation is driven externally by DrawAnimator
    // Physics will continue stepping in update()
  }

  update(machine, dt) {
    // Continue stepping physics so non-target balls settle under gravity
    machine.world.step(1 / 60, dt, 3);
  }

  exit() {
    // Nothing to clean up
  }
}
