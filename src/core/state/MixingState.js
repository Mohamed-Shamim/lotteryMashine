import * as CANNON from "cannon-es";
import { PHYSICS_CONFIG } from "../config/machineConfig.js";

/**
 * Mixing State — balls are dynamic and vortex wind forces keep them airborne.
 */
export class MixingState {
  enter(machine) {
    // Set all ball bodies to DYNAMIC and apply random initial velocities
    machine.balls.forEach((ball) => {
      if (ball.physicsBody) {
        ball.physicsBody.type = CANNON.Body.DYNAMIC;
        ball.physicsBody.velocity.set(
          (Math.random() - 0.5) * 4.5,
          Math.random() * 5.0 + 4.5,
          (Math.random() - 0.5) * 4.5
        );
        ball.physicsBody.angularVelocity.set(
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 6
        );
      }
    });
  }

  update(machine, dt) {
    // Step physics world
    machine.world.step(1 / 60, dt, 3);

    // Track mixing time on the machine to drive procedural sine waves
    if (machine.mixingTime === undefined) {
      machine.mixingTime = 0;
    }
    machine.mixingTime += dt;

    const intensity = machine.mixingIntensity !== undefined ? machine.mixingIntensity : 1.0;
    const time = machine.mixingTime;
    const offset = machine.turbulenceOffset || 0.0;

    // 1. Procedural breathing: Gust frequency of ~4Hz, scaled by offset
    const gustFactor = 1.0 + 0.35 * Math.sin(time * 4.0 + offset);

    // 2. High-frequency turbulence noise (independent X/Z seeds)
    const turbX = Math.sin(time * 12.0 + offset * 1.3) * 0.25;
    const turbZ = Math.cos(time * 10.0 + offset * 0.7) * 0.25;

    // Apply vortex wind forces scaled by the current mixing intensity and gust factor
    const windForce = PHYSICS_CONFIG.windUpwardForce * 12.0 * intensity * gustFactor;
    const windTurb = PHYSICS_CONFIG.windTurbulence * 8.0 * intensity * gustFactor;

    machine.balls.forEach((ball) => {
      if (ball.physicsBody && ball.physicsBody.type === CANNON.Body.DYNAMIC) {
        const pos = ball.physicsBody.position;
        const distFromCenter = Math.sqrt(pos.x ** 2 + pos.z ** 2);

        if (distFromCenter < 0.65 && pos.y < machine.bounds.minY + 1.8) {
          // Inner vortex lift & rotation with unique turbulence noise
          ball.physicsBody.applyForce(
            new CANNON.Vec3(
              pos.z * windTurb * 1.5 + turbX * 2.0,
              windForce + (Math.random() - 0.1) * 2.0 * intensity,
              -pos.x * windTurb * 1.5 + turbZ * 2.0
            ),
            new CANNON.Vec3(0, 0, 0)
          );
        } else {
          // Outer chamber gravity drag and random wind pushing
          ball.physicsBody.applyForce(
            new CANNON.Vec3(
              ((Math.random() - 0.5) * 0.45 + turbX * 0.2) * intensity,
              ((Math.random() - 0.3) * 0.35) * intensity,
              ((Math.random() - 0.5) * 0.45 + turbZ * 0.2) * intensity
            ),
            new CANNON.Vec3(0, 0, 0)
          );
        }
      }
    });
  }

  exit() {
    // Nothing to clean up — drawing state handles target ball selection
  }
}
