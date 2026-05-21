import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { gsap } from "gsap";

export class LightingManager {
  constructor(scene) {
    this.scene = scene;
    this.lights = [];
    this.init();
  }

  init() {
    RectAreaLightUniformsLib.init();

    this.ambient = new THREE.AmbientLight(0xffffff, 0.1);
    this.scene.add(this.ambient);
    this.lights.push(this.ambient);

    this.godRay = new THREE.SpotLight(
      0xfff6ed,
      25.0,
      50,
      Math.PI / 8,
      0.6,
      1.2,
    );
    this.godRay.position.set(-8, 12, 12);
    this.godRay.castShadow = true;
    this.godRay.shadow.mapSize.set(2048, 2048);
    this.godRay.shadow.bias = -0.0005;
    this.godRay.shadow.radius = 3;
    this.scene.add(this.godRay);
    this.lights.push(this.godRay);

    this.rim = new THREE.DirectionalLight(0xffffff, 1.2);
    this.rim.position.set(0, 4, -8);
    this.scene.add(this.rim);
    this.lights.push(this.rim);

    // Group 1 Spot (Pick 3) - position offset -5.5
    this.group1Spot = new THREE.SpotLight(
      0xffffff,
      15.0,
      35,
      Math.PI / 6,
      0.5,
      1.0
    );
    this.group1Spot.position.set(-5.5, 12, 10);
    this.group1SpotTarget = new THREE.Object3D();
    this.group1SpotTarget.position.set(-5.5, 0, 0);
    this.scene.add(this.group1SpotTarget);
    this.group1Spot.target = this.group1SpotTarget;
    this.group1Spot.castShadow = true;
    this.group1Spot.shadow.mapSize.set(1024, 1024);
    this.scene.add(this.group1Spot);
    this.lights.push(this.group1Spot);

    // Group 2 Spot (Pick 4) - position offset 4.4
    this.group2Spot = new THREE.SpotLight(
      0xffffff,
      15.0,
      35,
      Math.PI / 6,
      0.5,
      1.0
    );
    this.group2Spot.position.set(4.4, 12, 10);
    this.group2SpotTarget = new THREE.Object3D();
    this.group2SpotTarget.position.set(4.4, 0, 0);
    this.scene.add(this.group2SpotTarget);
    this.group2Spot.target = this.group2SpotTarget;
    this.group2Spot.castShadow = true;
    this.group2Spot.shadow.mapSize.set(1024, 1024);
    this.scene.add(this.group2Spot);
    this.lights.push(this.group2Spot);
  }

  setFocusGroup(groupId) {
    const duration = 1.0;
    if (groupId === "pick-3") {
      gsap.to(this.group1Spot, { intensity: 45.0, duration, ease: "power2.inOut" });
      gsap.to(this.group2Spot, { intensity: 4.0, duration, ease: "power2.inOut" });
      gsap.to(this.godRay, { intensity: 10.0, duration, ease: "power2.inOut" });
    } else if (groupId === "pick-4") {
      gsap.to(this.group1Spot, { intensity: 4.0, duration, ease: "power2.inOut" });
      gsap.to(this.group2Spot, { intensity: 45.0, duration, ease: "power2.inOut" });
      gsap.to(this.godRay, { intensity: 10.0, duration, ease: "power2.inOut" });
    }
  }

  setFocusWide(celebration = false) {
    const duration = 1.2;
    const targetIntensity = celebration ? 35.0 : 25.0;
    gsap.to(this.group1Spot, { intensity: 15.0, duration, ease: "power2.inOut" });
    gsap.to(this.group2Spot, { intensity: 15.0, duration, ease: "power2.inOut" });
    gsap.to(this.godRay, { intensity: targetIntensity, duration, ease: "power2.inOut" });
  }

  dispose() {
    this.lights.forEach((light) => {
      this.scene.remove(light);
      if (light.dispose) light.dispose();
    });
    this.lights = [];
    if (this.group1SpotTarget) this.scene.remove(this.group1SpotTarget);
    if (this.group2SpotTarget) this.scene.remove(this.group2SpotTarget);
  }
}
