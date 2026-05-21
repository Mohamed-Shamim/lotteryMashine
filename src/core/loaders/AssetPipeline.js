import * as THREE from "three";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export class AssetPipeline {
  constructor() {
    this.queueList = [];
    this.assets = new Map();
  }

  queue(name, type, url, options = {}) {
    this.queueList.push({ name, type, url, options });
    return this;
  }

  get(name) {
    return this.assets.get(name);
  }

  async loadAll(onProgress) {
    if (this.queueList.length === 0) {
      if (onProgress) onProgress(1);
      return this.assets;
    }

    const totalCount = this.queueList.length;
    const progressMap = new Map();

    const updateOverallProgress = () => {
      if (!onProgress) return;
      let totalProgress = 0;
      progressMap.forEach((val) => {
        totalProgress += val;
      });
      onProgress(totalProgress / totalCount);
    };

    const loadPromises = this.queueList.map(async (item) => {
      progressMap.set(item.name, 0);
      try {
        const asset = await this.loadAsset(item, (p) => {
          progressMap.set(item.name, p);
          updateOverallProgress();
        });
        this.assets.set(item.name, asset);
      } catch (err) {
        console.warn(`[AssetPipeline] Failed to load "${item.name}" from ${item.url}. Using fallback if available.`, err);
        progressMap.set(item.name, 1);
        updateOverallProgress();

        const fallback = this.getFallback(item);
        if (fallback) {
          this.assets.set(item.name, fallback);
        }
      }
    });

    await Promise.all(loadPromises);
    return this.assets;
  }

  loadAsset(item, onProgressCallback) {
    return new Promise((resolve, reject) => {
      let loader;
      switch (item.type) {
        case "exr":
          loader = new EXRLoader();
          break;
        case "texture":
          loader = new THREE.TextureLoader();
          break;
        case "gltf":
        case "glb":
          loader = new GLTFLoader();
          break;
        default:
          reject(new Error(`Unknown asset type: ${item.type}`));
          return;
      }

      loader.load(
        item.url,
        (loadedAsset) => {
          onProgressCallback(1);
          resolve(loadedAsset);
        },
        (xhr) => {
          if (xhr.lengthComputable) {
            const ratio = xhr.loaded / xhr.total;
            onProgressCallback(ratio);
          }
        },
        (error) => {
          reject(error);
        }
      );
    });
  }

  getFallback(item) {
    if (item.type === "texture") {
      const canvas = document.createElement("canvas");
      canvas.width = 2;
      canvas.height = 2;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ff00ff";
      ctx.fillRect(0, 0, 2, 2);
      const texture = new THREE.CanvasTexture(canvas);
      return texture;
    }
    return null;
  }

  async warmup(renderer, scene, camera) {
    console.log("[AssetPipeline] Performing GPU Warmup...");
    this.assets.forEach((asset) => {
      if (asset instanceof THREE.Texture) {
        renderer.initTexture(asset);
      }
    });
    renderer.compile(scene, camera);
    console.log("[AssetPipeline] GPU Warmup Complete.");
  }
}
