/**
 * Idle State — balls are at rest on shelves, physics world is paused.
 */
export class IdleState {
  enter() {
    // Nothing to do — ball reset animations are driven by IdleAnimator via GSAP
  }

  update() {
    // Physics world is NOT stepped during idle — balls are kinematic and at rest
  }

  exit() {
    // Nothing to clean up
  }
}
