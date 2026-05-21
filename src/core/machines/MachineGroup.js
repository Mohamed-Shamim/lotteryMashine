import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { gsap } from "gsap";
import { MACHINE_GEOMETRY } from "../config/machineConfig.js";
import { LotteryMachine } from "./LotteryMachine.js";

export class MachineGroup {
  constructor(groupConfig, materials) {
    this.config = groupConfig;
    this.materials = materials;
    this.group = new THREE.Group();
    this.group.position.x = groupConfig.offsetX || 0;
    this.machines = [];
    this.meshes = [];
    this.state = "IDLE";
    this.build();
  }

  build() {
    const count = this.config.machines.length;
    const w = MACHINE_GEOMETRY.width;
    const gap = MACHINE_GEOMETRY.gap;
    const depth = MACHINE_GEOMETRY.depth;
    const totalWidth = count * w + (count - 1) * gap;
    const startX = -totalWidth / 2 + w / 2;
    const boxBot = -MACHINE_GEOMETRY.height / 2;
    const boxTop = MACHINE_GEOMETRY.height / 2;

    const pTop = new THREE.Mesh(
      new RoundedBoxGeometry(
        totalWidth + 1.2,
        0.2,
        depth + 0.4,
        4,
        0.02
      ),
      this.materials.podiumWhite
    );
    pTop.position.y = boxBot - 0.1;
    pTop.receiveShadow = true;
    this.group.add(pTop);
    this.meshes.push(pTop);

    const pMid = new THREE.Mesh(
      new RoundedBoxGeometry(
        totalWidth + 1.1,
        0.1,
        depth + 0.3,
        4,
        0.01
      ),
      this.materials.silver
    );
    pMid.position.y = boxBot - 0.25;
    this.group.add(pMid);
    this.meshes.push(pMid);

    const pBase = new THREE.Mesh(
      new RoundedBoxGeometry(
        totalWidth + 1.4,
        0.4,
        depth + 0.6,
        4,
        0.02
      ),
      this.materials.podiumWhite
    );
    pBase.position.y = boxBot - 0.5;
    pBase.receiveShadow = true;
    this.group.add(pBase);
    this.meshes.push(pBase);

    const titleMat = this.materials.getGroupTitleMaterial(
      this.config.groupLabel,
      this.config.name
    );
    const titleMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(6.0, 1.5),
      titleMat
    );
    titleMesh.position.set(0, boxTop + 0.8, 0);
    this.group.add(titleMesh);
    this.meshes.push(titleMesh);

    this.config.machines.forEach((mConfig, i) => {
      const posX = startX + i * (w + gap);
      const machine = new LotteryMachine(mConfig, this.materials, posX);
      this.machines.push(machine);
      this.group.add(machine.group);

      const labelMat = this.materials.getLabelMaterial(
        mConfig.label,
        mConfig.labelColor
      );
      const labelMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.0, 0.5),
        labelMat
      );
      labelMesh.position.set(
        posX,
        boxBot - 0.11,
        depth / 2 + 0.21
      );
      this.group.add(labelMesh);
      this.meshes.push(labelMesh);
    });
  }

  setGroupState(state, duration = 1.5) {
    this.state = state;
    
    // Map group state to target mixing intensity
    let targetIntensity = 0.08;
    if (state === "ACTIVE") {
      targetIntensity = 1.0;
    } else if (state === "PREPARING") {
      targetIntensity = 0.3; // Ambient active
    } else if (state === "COOLDOWN") {
      targetIntensity = 0.2;
    } else if (state === "IDLE") {
      targetIntensity = 0.08; // Barely alive
    }

    console.log(`[MachineGroup] Transitioning group ${this.config.id} to ${state} (mixingIntensity = ${targetIntensity})`);

    // Smoothly transition all machines in the group to the target intensity
    this.machines.forEach(machine => {
      if (duration > 0) {
        gsap.to(machine, {
          mixingIntensity: targetIntensity,
          duration: duration,
          ease: "power2.out"
        });
      } else {
        machine.mixingIntensity = targetIntensity;
      }
    });
  }

  updatePhysics(dt) {
    this.machines.forEach((machine) => machine.updatePhysics(dt));
  }

  dispose() {
    this.meshes.forEach((mesh) => {
      if (mesh.geometry) mesh.geometry.dispose();
      // Materials are cached and disposed by MaterialManager
    });
    this.meshes = [];

    this.machines.forEach((machine) => machine.dispose());
    this.machines = [];
  }
}
