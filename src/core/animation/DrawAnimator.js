import { gsap } from "gsap";
import * as CANNON from "cannon-es";
import { MACHINE_GEOMETRY } from "../config/machineConfig.js";
import { EventBus, EVENTS } from "../events/EventBus.js";

export class DrawAnimator {
  static animateDraw(machine, targetNumber) {
    return new Promise((resolve) => {
      machine.fsm.transition("drawing");
      const targetBall = machine.balls.find((b) => b.id === targetNumber);

      if (targetBall && targetBall.physicsBody) {
        targetBall.physicsBody.type = CANNON.Body.KINEMATIC;
        targetBall.physicsBody.velocity.set(0, 0, 0);
        targetBall.physicsBody.angularVelocity.set(0, 0, 0);
      }

      const tl = gsap.timeline({
        onComplete: () => {
          machine.fsm.transition("drawn");
          EventBus.dispatchEvent(
            new CustomEvent(EVENTS.DRAW_COMPLETE, {
              detail: { machine, targetNumber },
            })
          );
          resolve();
        },
      });

      tl.to(
        targetBall.mesh.position,
        {
          x: 0,
          y: machine.bounds.minY + 0.2,
          z: 0,
          duration: 0.4,
          ease: "power2.inOut",
        },
        0
      );
      tl.to(
        targetBall.mesh.rotation,
        { x: 0, y: 0, z: 0, duration: 0.4, ease: "power2.out" },
        0
      );

      const displayY = MACHINE_GEOMETRY.height / 2 - 0.4;
      tl.to(
        targetBall.mesh.position,
        {
          y: displayY,
          duration: 0.9,
          ease: "back.out(1.2)",
          onComplete: () => {
            EventBus.dispatchEvent(
              new CustomEvent(EVENTS.BALL_ENTERED_TUBE, {
                detail: { machine },
              })
            );
          }
        },
        "+=0.1"
      );
    });
  }
}
