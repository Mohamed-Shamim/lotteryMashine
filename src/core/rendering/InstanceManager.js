import * as THREE from "three";

export class InstanceManager {
  /**
   * @param {THREE.Group} layerGroup The target scene graph layer (e.g. worldLayer)
   */
  constructor(layerGroup) {
    this.layerGroup = layerGroup;
    this.registry = new Map(); // key -> { geometry, material, instances: [] }
    this.meshes = new Map(); // key -> THREE.InstancedMesh
  }

  init() {
    // Registered dynamically
  }

  /**
   * Registers a mesh type for instanced drawing.
   * @param {string} key 
   * @param {THREE.BufferGeometry} geometry 
   * @param {THREE.Material} material 
   */
  registerType(key, geometry, material) {
    if (this.registry.has(key)) return;
    this.registry.set(key, {
      geometry,
      material,
      instances: [],
    });
  }

  /**
   * Add a placement instance definition.
   * @param {string} key 
   * @param {THREE.Vector3} position 
   * @param {THREE.Euler|THREE.Quaternion} rotation 
   * @param {THREE.Vector3} [scale] 
   */
  addInstance(key, position, rotation, scale = new THREE.Vector3(1, 1, 1)) {
    const typeDef = this.registry.get(key);
    if (!typeDef) {
      console.warn(`[InstanceManager] Type key "${key}" not registered.`);
      return;
    }

    const q = rotation instanceof THREE.Quaternion ? rotation.clone() : new THREE.Quaternion().setFromEuler(rotation);

    typeDef.instances.push({
      position: position.clone(),
      rotation: q,
      scale: scale.clone(),
    });
  }

  /**
   * Finalizes instantiation and attaches meshes to the rendering layer.
   */
  build() {
    this.registry.forEach((typeDef, key) => {
      // Clean up previous mesh if rebuilding
      if (this.meshes.has(key)) {
        const oldMesh = this.meshes.get(key);
        this.layerGroup.remove(oldMesh);
        oldMesh.dispose();
      }

      const count = typeDef.instances.length;
      if (count === 0) return;

      const instMesh = new THREE.InstancedMesh(
        typeDef.geometry,
        typeDef.material,
        count
      );
      instMesh.castShadow = true;
      instMesh.receiveShadow = true;

      const dummy = new THREE.Object3D();
      typeDef.instances.forEach((inst, index) => {
        dummy.position.copy(inst.position);
        dummy.quaternion.copy(inst.rotation);
        dummy.scale.copy(inst.scale);
        dummy.updateMatrix();
        instMesh.setMatrixAt(index, dummy.matrix);
      });

      instMesh.instanceMatrix.needsUpdate = true;
      this.layerGroup.add(instMesh);
      this.meshes.set(key, instMesh);
    });
  }

  dispose() {
    this.meshes.forEach((mesh) => {
      this.layerGroup.remove(mesh);
      mesh.geometry.dispose();
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    });
    this.meshes.clear();
    this.registry.clear();
  }
}
