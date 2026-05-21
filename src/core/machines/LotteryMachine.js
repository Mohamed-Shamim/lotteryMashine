import * as THREE from "three";
import * as CANNON from "cannon-es";
import { MACHINE_GEOMETRY } from "../config/machineConfig.js";
import { AcrylicChamber } from "./AcrylicChamber.js";
import { ExtractionTube } from "./ExtractionTube.js";
import { Ball } from "./Ball.js";
import { StateMachine } from "../state/StateMachine.js";
import { IdleState } from "../state/IdleState.js";
import { MixingState } from "../state/MixingState.js";
import { DrawingState } from "../state/DrawingState.js";
import { DrawnState } from "../state/DrawnState.js";

export class LotteryMachine {
  constructor(config, materials, positionX) {
    this.config = config;
    this.materials = materials;
    this.group = new THREE.Group();
    this.group.position.set(positionX, 0, 0);

    this.balls = [];
    this.turbulenceOffset = Math.random() * 1000;
    this.mixingIntensity = 0.0;

    const r = MACHINE_GEOMETRY.ballRadius;
    const t = MACHINE_GEOMETRY.wallThickness;
    const h = MACHINE_GEOMETRY.height;
    const d = MACHINE_GEOMETRY.depth;

    this.bounds = {
      minX: -MACHINE_GEOMETRY.width / 2 + r + t,
      maxX: MACHINE_GEOMETRY.width / 2 - r - t,
      minY: -h / 2 + r + t,
      maxY: h / 2 - 1.2,
      minZ: -d / 2 + r + t,
      maxZ: d / 2 - r - t,
    };

    // Shared geometry for all balls (GPU optimization — 1 allocation instead of 10)
    this.sharedBallGeometry = new THREE.SphereGeometry(r, 64, 64);

    this.initPhysics();
    this.initFSM();
    this.buildStructure();
    this.buildBalls();
  }

  initFSM() {
    this.fsm = new StateMachine(this);
    this.fsm.addState("idle", new IdleState());
    this.fsm.addState("mixing", new MixingState());
    this.fsm.addState("drawing", new DrawingState());
    this.fsm.addState("drawn", new DrawnState());
    this.fsm.transition("idle");
  }

  /**
   * Backward-compatible state getter.
   * External code (e.g. DrawController) can still read `machine.state`.
   */
  get state() {
    return this.fsm.currentStateName;
  }

  initPhysics() {
    const { width, height, depth } = MACHINE_GEOMETRY;

    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(0, -9.82, 0),
    });

    const wallMaterial = new CANNON.Material();
    const ballMaterial = new CANNON.Material();
    
    const contactMaterial = new CANNON.ContactMaterial(ballMaterial, wallMaterial, {
      friction: 0.05,
      restitution: 0.8,
    });
    this.world.addContactMaterial(contactMaterial);

    const ballBallContactMaterial = new CANNON.ContactMaterial(ballMaterial, ballMaterial, {
      friction: 0.05,
      restitution: 0.8,
    });
    this.world.addContactMaterial(ballBallContactMaterial);

    const wallThickness = 0.5;

    // Bottom plane
    const bottomBody = new CANNON.Body({
      mass: 0,
      shape: new CANNON.Box(new CANNON.Vec3(width / 2, wallThickness, depth / 2)),
      position: new CANNON.Vec3(0, this.bounds.minY - wallThickness, 0),
      material: wallMaterial,
    });
    this.world.addBody(bottomBody);

    // Top plane
    const topBody = new CANNON.Body({
      mass: 0,
      shape: new CANNON.Box(new CANNON.Vec3(width / 2, wallThickness, depth / 2)),
      position: new CANNON.Vec3(0, this.bounds.maxY + wallThickness, 0),
      material: wallMaterial,
    });
    this.world.addBody(topBody);

    // Left wall
    const leftBody = new CANNON.Body({
      mass: 0,
      shape: new CANNON.Box(new CANNON.Vec3(wallThickness, height / 2, depth / 2)),
      position: new CANNON.Vec3(this.bounds.minX - wallThickness, 0, 0),
      material: wallMaterial,
    });
    this.world.addBody(leftBody);

    // Right wall
    const rightBody = new CANNON.Body({
      mass: 0,
      shape: new CANNON.Box(new CANNON.Vec3(wallThickness, height / 2, depth / 2)),
      position: new CANNON.Vec3(this.bounds.maxX + wallThickness, 0, 0),
      material: wallMaterial,
    });
    this.world.addBody(rightBody);

    // Back wall
    const backBody = new CANNON.Body({
      mass: 0,
      shape: new CANNON.Box(new CANNON.Vec3(width / 2, height / 2, wallThickness)),
      position: new CANNON.Vec3(0, 0, this.bounds.minZ - wallThickness),
      material: wallMaterial,
    });
    this.world.addBody(backBody);

    // Front wall
    const frontBody = new CANNON.Body({
      mass: 0,
      shape: new CANNON.Box(new CANNON.Vec3(width / 2, height / 2, wallThickness)),
      position: new CANNON.Vec3(0, 0, this.bounds.maxZ + wallThickness),
      material: wallMaterial,
    });
    this.world.addBody(frontBody);
  }

  buildStructure() {
    this.chamber = new AcrylicChamber(this.materials);
    this.group.add(this.chamber.group);

    this.tube = new ExtractionTube(this.materials);
    this.group.add(this.tube.group);
  }

  buildBalls() {
    const { ballRadius } = MACHINE_GEOMETRY;
    const cols = 5;
    const spacing = ballRadius * 2 + 0.03;
    const startX = -(cols * spacing) / 2 + spacing / 2;

    const shelves = [-1.5, -0.9]; // shelf1Y, shelf2Y

    for (let r = 0; r < 2; r++) {
      const startY = shelves[r];
      for (let c = 0; c < cols; c++) {
        const number = r === 1 ? c : c + 5;
        const restingPos = new THREE.Vector3(startX + c * spacing, startY, 0);
        const ball = new Ball(
          number,
          this.config.ballColor,
          this.materials,
          restingPos,
          this.sharedBallGeometry
        );
        this.balls.push(ball);
        this.group.add(ball.mesh);
        if (this.world) {
          this.world.addBody(ball.physicsBody);
        }
      }
    }
  }

  startMixing() {
    this.fsm.transition("mixing");
  }

  updatePhysics(dt) {
    // Dynamic ball damping based on current machine state & mixing intensity
    let linearDamping = 0.25;
    let angularDamping = 0.25;
    
    if (this.state === "idle") {
      linearDamping = 0.85;
      angularDamping = 0.85;
    } else if (this.state === "mixing") {
      const intensity = this.mixingIntensity !== undefined ? this.mixingIntensity : 1.0;
      linearDamping = THREE.MathUtils.lerp(0.55, 0.02, intensity);
      angularDamping = THREE.MathUtils.lerp(0.55, 0.02, intensity);
    } else if (this.state === "drawing" || this.state === "drawn") {
      linearDamping = 0.25;
      angularDamping = 0.25;
    }
    
    this.balls.forEach((ball) => {
      if (ball.physicsBody) {
        ball.physicsBody.linearDamping = linearDamping;
        ball.physicsBody.angularDamping = angularDamping;
      }
    });

    // Delegate state-specific physics behavior to the FSM
    this.fsm.update(dt);

    // Common mesh ↔ physics body synchronization (MUST RUN ALWAYS)
    this.balls.forEach((ball) => {
      if (ball.physicsBody) {
        if (ball.physicsBody.type === CANNON.Body.DYNAMIC) {
          // Clamp velocity to prevent tunneling
          const speed = ball.physicsBody.velocity.length();
          const MAX_SPEED = 6.0;
          if (speed > MAX_SPEED) {
            ball.physicsBody.velocity.scale(MAX_SPEED / speed, ball.physicsBody.velocity);
          }

          ball.mesh.position.copy(ball.physicsBody.position);
          ball.mesh.quaternion.copy(ball.physicsBody.quaternion);
        } else {
          // If body is kinematic, update physics body to match animated mesh
          ball.physicsBody.position.copy(ball.mesh.position);
          ball.physicsBody.quaternion.copy(ball.mesh.quaternion);

          // Clear residual velocities
          ball.physicsBody.velocity.set(0, 0, 0);
          ball.physicsBody.angularVelocity.set(0, 0, 0);
        }
      }
    });
  }

  dispose() {
    if (this.chamber) this.chamber.dispose();
    if (this.tube) this.tube.dispose();
    this.balls.forEach((ball) => {
      if (this.world && ball.physicsBody) {
        this.world.removeBody(ball.physicsBody);
      }
      ball.dispose();
    });
    this.balls = [];
    this.world = null;

    // Dispose shared geometry
    if (this.sharedBallGeometry) {
      this.sharedBallGeometry.dispose();
      this.sharedBallGeometry = null;
    }
  }
}
