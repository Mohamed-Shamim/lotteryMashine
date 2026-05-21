import * as THREE from "three";
import { MACHINE_GEOMETRY } from "../config/machineConfig.js";

export class ExtractionTube {
  constructor(materials) {
    this.group = new THREE.Group();
    this.materials = materials;
    this.meshes = [];
    this.build();
  }

  build() {
    const {
      width,
      height,
      depth,
      wallThickness: t,
      tubeRadius,
      hopperHeight,
      extractionTubeHeight: tubeH,
      bellHeight: bellH,
    } = MACHINE_GEOMETRY;

    const { thinGlass, acrylic, silver } = this.materials;

    const hopperTopR = (width - 0.5) / 2;
    const hopperBotR = tubeRadius;

    const hopperGeo = new THREE.CylinderGeometry(
      hopperTopR,
      hopperBotR,
      hopperHeight,
      32,
      1,
      true
    );
    const hopper = new THREE.Mesh(hopperGeo, thinGlass);
    hopper.position.y = height / 2 - t - hopperHeight / 2 - 0.15;
    this.group.add(hopper);
    this.meshes.push(hopper);

    const tubeGeo = new THREE.CylinderGeometry(
      tubeRadius,
      tubeRadius,
      tubeH,
      32,
      1,
      true
    );
    const tube = new THREE.Mesh(tubeGeo, thinGlass);
    tube.position.y = hopper.position.y - hopperHeight / 2 - tubeH / 2;
    this.group.add(tube);
    this.meshes.push(tube);

    const bellGeo = new THREE.CylinderGeometry(
      tubeRadius,
      tubeRadius * 2.2,
      bellH,
      32,
      1,
      true
    );
    const bell = new THREE.Mesh(bellGeo, thinGlass);
    bell.position.y = tube.position.y - tubeH / 2 - bellH / 2;
    this.group.add(bell);
    this.meshes.push(bell);

    const collarGeo = new THREE.TorusGeometry(tubeRadius + 0.015, 0.04, 16, 32);

    const topCollar = new THREE.Mesh(collarGeo, acrylic);
    topCollar.rotation.x = Math.PI / 2;
    topCollar.position.y = hopper.position.y - hopperHeight / 2;
    this.group.add(topCollar);
    this.meshes.push(topCollar);

    const bottomCollar = new THREE.Mesh(collarGeo, acrylic);
    bottomCollar.rotation.x = Math.PI / 2;
    bottomCollar.position.y = tube.position.y - tubeH / 2;
    this.group.add(bottomCollar);
    this.meshes.push(bottomCollar);

    const topMech = new THREE.Group();
    topMech.position.y = height / 2; // POS.boxTop

    const flange = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.08, 32),
      acrylic
    );
    flange.position.y = 0.04;
    topMech.add(flange);
    this.meshes.push(flange);

    const housing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.55, 32),
      acrylic
    );
    housing.position.y = 0.08 + 0.275;
    topMech.add(housing);
    this.meshes.push(housing);

    const spindle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.5, 32),
      silver
    );
    spindle.position.y = 0.08 + 0.25;
    topMech.add(spindle);
    this.meshes.push(spindle);

    const cap1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.05, 32),
      acrylic
    );
    cap1.position.y = 0.63 + 0.025;
    topMech.add(cap1);
    this.meshes.push(cap1);

    const cap2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.1, 32),
      acrylic
    );
    cap2.position.y = 0.68 + 0.05;
    topMech.add(cap2);
    this.meshes.push(cap2);

    const wireCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.22, 0.45, 0),
      new THREE.Vector3(-0.45, 0.35, 0),
      new THREE.Vector3(-0.35, 0.08, 0)
    );
    const wire = new THREE.Mesh(
      new THREE.TubeGeometry(wireCurve, 16, 0.012, 8, false),
      new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5 })
    );
    topMech.add(wire);
    this.meshes.push(wire);

    const bracketGeo = new THREE.BoxGeometry(0.1, 0.05, 0.08);
    const b1 = new THREE.Mesh(bracketGeo, silver);
    b1.position.set(-0.38, 0.04, 0);
    topMech.add(b1);
    this.meshes.push(b1);

    const b2 = new THREE.Mesh(bracketGeo, silver);
    b2.position.set(0.38, 0.04, 0);
    topMech.add(b2);
    this.meshes.push(b2);

    this.group.add(topMech);

    // Structural boundary rivets
    const numRivets = 18;
    const rivetGeo = new THREE.SphereGeometry(0.02, 16, 16);

    for (let i = 0; i < numRivets; i++) {
      const y = -height / 2 + 0.25 + i * ((height - 0.5) / (numRivets - 1));

      const rFL = new THREE.Mesh(rivetGeo, silver);
      rFL.position.set(-width / 2 + t / 2, y, depth / 2 + 0.015);
      this.group.add(rFL);
      this.meshes.push(rFL);

      const rFR = new THREE.Mesh(rivetGeo, silver);
      rFR.position.set(width / 2 - t / 2, y, depth / 2 + 0.015);
      this.group.add(rFR);
      this.meshes.push(rFR);
    }
  }

  dispose() {
    this.meshes.forEach((mesh) => {
      if (mesh.geometry) mesh.geometry.dispose();
      // Only dispose materials we instantiated locally, standard ones are disposed by MaterialManager
      if (mesh.material && mesh.material.dispose && 
          mesh.material !== this.materials.acrylic && 
          mesh.material !== this.materials.thinGlass && 
          mesh.material !== this.materials.silver &&
          mesh.material !== this.materials.acrylicSides &&
          mesh.material !== this.materials.podiumWhite) {
        mesh.material.dispose();
      }
    });
    this.meshes = [];
  }
}
