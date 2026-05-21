import { gsap } from "gsap";

export class IdleAnimator {
  static animateReset(machine) {
    machine.fsm.transition("idle");
    machine.balls.forEach((ball) => {
      ball.resetVelocities();

      gsap.to(ball.mesh.position, {
        x: ball.restingPos.x,
        y: ball.restingPos.y,
        z: ball.restingPos.z,
        duration: 1.0,
        ease: "power3.inOut",
      });
      gsap.to(ball.mesh.rotation, {
        x: Math.random() * Math.PI,
        y: Math.random() * Math.PI,
        z: Math.random() * Math.PI,
        duration: 1.0,
      });
    });
  }
}
