import * as THREE from "three";
import { LoadingQueue } from "./LoadingQueue.js";
import { AssetRegistry } from "./AssetRegistry.js";

export class AssetStreamingManager {
  constructor() {
    this.queue = new LoadingQueue();
    this.texLoader = new THREE.TextureLoader();
    this.cache = new Map();
  }

  /**
   * Schedules a texture asset to be streamed in.
   * @param {string} key registry texture key
   * @param {Function} callback (texture) => void
   * @param {number} [priority] loading priority offset
   */
  streamTexture(key, callback, priority = 1) {
    const config = AssetRegistry.textures[key];
    if (!config) {
      console.warn(`[AssetStreaming] Texture key "${key}" not in registry.`);
      return;
    }

    this.queue.addTask(async () => {
      if (this.cache.has(key)) {
        callback(this.cache.get(key));
        return;
      }

      return new Promise((resolve) => {
        this.texLoader.load(
          config.url,
          (texture) => {
            texture.colorSpace = THREE.SRGBColorSpace;
            this.cache.set(key, texture);
            callback(texture);
            resolve();
          },
          undefined,
          (err) => {
            console.warn(`[AssetStreaming] Failed loading texture "${key}":`, err);
            resolve(); // Resolve to prevent queue block
          }
        );
      });
    }, priority);
  }

  /**
   * Kicks off queued streams.
   */
  start() {
    this.queue.process();
  }

  dispose() {
    this.cache.forEach((texture) => {
      texture.dispose();
    });
    this.cache.clear();
    this.queue.reset();
  }
}
