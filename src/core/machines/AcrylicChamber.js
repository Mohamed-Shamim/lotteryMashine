import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { MACHINE_GEOMETRY } from "../config/machineConfig.js";

export class AcrylicChamber {
  constructor(materials) {
    this.group = new THREE.Group();
    this.materials = materials;
    this.meshes = [];
    this.build();
  }

  build() {
    const { width, height, depth, wallThickness: t, ballRadius } = MACHINE_GEOMETRY;
    const { acrylic, acrylicSides, thinGlass } = this.materials;
    const radius = 0.04;

    // Side Walls (Use specialized acrylicSides so they render behind front transmission)
    const leftW = new THREE.Mesh(
      new RoundedBoxGeometry(t, height, depth, 4, radius),
      acrylicSides
    );
    leftW.position.set(-width / 2 + t / 2, 0, 0);

    const rightW = new THREE.Mesh(
      new RoundedBoxGeometry(t, height, depth, 4, radius),
      acrylicSides
    );
    rightW.position.set(width / 2 - t / 2, 0, 0);

    // Front/Back Walls (Use pure, high-quality acrylic transmission)
    const backW = new THREE.Mesh(
      new RoundedBoxGeometry(width - 2 * t, height, t, 4, radius),
      acrylic
    );
    backW.position.set(0, 0, -depth / 2 + t / 2);

    const frontW = new THREE.Mesh(
      new RoundedBoxGeometry(width - 2 * t, height, t, 4, radius),
      acrylic
    );
    frontW.position.set(0, 0, depth / 2 - t / 2);

    // Top Wall (Use specialized acrylicSides)
    const topW = new THREE.Mesh(
      new RoundedBoxGeometry(width - 2 * t, t, depth - 2 * t, 4, radius),
      acrylicSides
    );
    topW.position.set(0, height / 2 - t / 2, 0);

    this.meshes = [leftW, rightW, backW, frontW, topW];
    this.meshes.forEach((wall) => {
      wall.castShadow = true;
      wall.receiveShadow = true;
      this.group.add(wall);
    });

    const shelfGeo = new RoundedBoxGeometry(
      width - 2 * t - 0.02,
      0.04,
      depth - 2 * t - 0.02,
      2,
      0.01
    );

    const shelf1 = new THREE.Mesh(shelfGeo, thinGlass);
    shelf1.position.y = -1.5 - ballRadius;
    this.group.add(shelf1);
    this.meshes.push(shelf1);

    const shelf2 = new THREE.Mesh(shelfGeo, thinGlass);
    shelf2.position.y = -0.9 - ballRadius;
    this.group.add(shelf2);
    this.meshes.push(shelf2);
  }

  dispose() {
    this.meshes.forEach((mesh) => {
      if (mesh.geometry) mesh.geometry.dispose();
      // Materials are cached and disposed by MaterialManager
    });
    this.meshes = [];
  }
}
