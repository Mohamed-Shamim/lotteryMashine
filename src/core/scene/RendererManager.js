import * as THREE from "three";

export class RendererManager {
  constructor(container) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      logarithmicDepthBuffer: false,
    });
    this.init();
  }

  init() {
    const r = this.renderer;
    r.setSize(window.innerWidth, window.innerHeight);
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.physicallyCorrectLights = true;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.15;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.VSMShadowMap;
    this.container.appendChild(r.domElement);
  }

  setSize(width, height) {
    this.renderer.setSize(width, height);
  }

  getDomElement() {
    return this.renderer.domElement;
  }

  render(scene, camera) {
    this.renderer.render(scene, camera);
  }

  dispose() {
    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement && this.renderer.domElement.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
      }
    }
  }
}
