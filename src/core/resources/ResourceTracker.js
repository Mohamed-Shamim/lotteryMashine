import * as THREE from "three";

const TEXTURE_SLOTS = [
  "alphaMap",
  "aoMap",
  "bumpMap",
  "clearcoatMap",
  "clearcoatNormalMap",
  "clearcoatRoughnessMap",
  "displacementMap",
  "emissiveMap",
  "envMap",
  "iridescenceMap",
  "iridescenceThicknessMap",
  "lightMap",
  "map",
  "matcap",
  "metalnessMap",
  "normalMap",
  "roughnessMap",
  "sheenColorMap",
  "sheenRoughnessMap",
  "specularColorMap",
  "specularIntensityMap",
  "specularMap",
  "thicknessMap",
  "transmissionMap",
];

export class ResourceTracker {
  constructor() {
    this.resources = new Set();
    this.disposeHandlers = new WeakMap();
  }

  track(resource) {
    if (!resource) return resource;

    if (Array.isArray(resource)) {
      resource.forEach((item) => this.track(item));
      return resource;
    }

    if (resource.isObject3D) {
      resource.traverse((object) => {
        if (object.geometry) this.track(object.geometry);
        if (object.material) this.track(object.material);
      });
      return resource;
    }

    if (resource.isMaterial) {
      this.trackMaterialTextures(resource);
      return this.trackDisposable(resource);
    }

    if (resource.isWebGLRenderTarget) {
      this.track(resource.texture);
      return this.trackDisposable(resource);
    }

    if (
      resource.isBufferGeometry ||
      resource.isTexture ||
      resource instanceof THREE.WebGLRenderTarget
    ) {
      return this.trackDisposable(resource);
    }

    return resource;
  }

  untrack(resource) {
    if (!resource) return resource;

    if (Array.isArray(resource)) {
      resource.forEach((item) => this.untrack(item));
      return resource;
    }

    if (resource.isObject3D) {
      resource.traverse((object) => {
        if (object.geometry) this.untrack(object.geometry);
        if (object.material) this.untrack(object.material);
      });
      return resource;
    }

    if (resource.isMaterial) {
      this.untrackMaterialTextures(resource);
    }

    this.removeDisposeHandler(resource);
    this.resources.delete(resource);
    return resource;
  }

  trackMaterialTextures(material) {
    TEXTURE_SLOTS.forEach((slot) => {
      if (material[slot]) this.track(material[slot]);
    });
  }

  untrackMaterialTextures(material) {
    TEXTURE_SLOTS.forEach((slot) => {
      if (material[slot]) this.untrack(material[slot]);
    });
  }

  trackDisposable(resource) {
    this.resources.add(resource);

    if (resource.addEventListener && !this.disposeHandlers.has(resource)) {
      const handler = () => {
        resource.removeEventListener("dispose", handler);
        this.resources.delete(resource);
        this.disposeHandlers.delete(resource);
      };
      resource.addEventListener("dispose", handler);
      this.disposeHandlers.set(resource, handler);
    }

    return resource;
  }

  removeDisposeHandler(resource) {
    const handler = this.disposeHandlers.get(resource);
    if (handler && resource.removeEventListener) {
      resource.removeEventListener("dispose", handler);
    }
    this.disposeHandlers.delete(resource);
  }

  dispose() {
    const disposableResources = Array.from(this.resources);
    this.resources.clear();

    disposableResources.forEach((resource) => {
      this.removeDisposeHandler(resource);
      if (resource.dispose) resource.dispose();
    });
  }
}
