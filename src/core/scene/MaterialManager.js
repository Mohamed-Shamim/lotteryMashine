import * as THREE from "three";
import { BallTextureAtlas } from "./BallTextureAtlas.js";
import { AcrylicShader } from "../shaders/AcrylicShader.js";
import { FresnelShader } from "../shaders/FresnelShader.js";
import { GlowShader } from "../shaders/GlowShader.js";

export class MaterialManager {
  constructor(renderer, resourceTracker, options = {}) {
    this.renderer = renderer;
    this.resources = resourceTracker;
    this.cache = new Map();
    this.ballAtlas = new BallTextureAtlas(
      renderer,
      options.ballColors || [],
      resourceTracker
    );

    // Custom cinematic shader materials (optional editor modes)
    this.acrylicShaderMat = this.track(new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.clone(AcrylicShader.uniforms),
      vertexShader: AcrylicShader.vertexShader,
      fragmentShader: AcrylicShader.fragmentShader,
      transparent: true,
      depthWrite: false,
    }));

    this.fresnelShaderMat = this.track(new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.clone(FresnelShader.uniforms),
      vertexShader: FresnelShader.vertexShader,
      fragmentShader: FresnelShader.fragmentShader,
    }));

    this.glowShaderMat = this.track(new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.clone(GlowShader.uniforms),
      vertexShader: GlowShader.vertexShader,
      fragmentShader: GlowShader.fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));

    // 1. Fully transmissive front/back glass
    this.acrylic = this.track(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 1.0,
      transparent: true,
      opacity: 1,
      ior: 1.52,
      roughness: 0.02,
      metalness: 0.05,
      thickness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.0,
      attenuationColor: new THREE.Color("#ffffff"),
      attenuationDistance: 2.0,
      depthWrite: true,
    }));

    // 2. Special sides/top glass to render *behind* the front transmission
    this.acrylicSides = this.track(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 1.0,
      transparent: true,
      opacity: 0.1, // Adjusted transparency
      ior: 1.52,
      roughness: 0.04,
      metalness: 0.1,
      thickness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 0.5,
      attenuationColor: new THREE.Color("#ffffff"),
      attenuationDistance: 2.0,
      depthWrite: false, // The magic key that prevents occlusion
      side: THREE.DoubleSide, // Ensures the inside edges are drawn
    }));

    this.thinGlass = this.track(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 1.0,
      transparent: true,
      opacity: 1,
      roughness: 0.03,
      metalness: 0.05,
      thickness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.0,
      ior: 1.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));

    this.podiumWhite = this.track(new THREE.MeshStandardMaterial({
      color: 0xdddddd, // PBR-compliant off-white
      roughness: 0.45,  // Matte finish
      metalness: 0.0,   // Non-metallic podium base
      envMapIntensity: 0.4,
    }));

    this.silver = this.track(new THREE.MeshStandardMaterial({
      color: 0xdddddd,
      roughness: 0.25,
      metalness: 0.9,   // Metallic chrome look
      envMapIntensity: 1.0,
    }));

    this.ballBase = this.track(new THREE.MeshPhysicalMaterial({
      roughness: 0.02,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      reflectivity: 1.0,
      envMapIntensity: 1.0,
    }));
  }

  getBallMaterial(number, colorHex) {
    const key = `${number}-${colorHex}`;
    if (this.cache.has(key)) return this.cache.get(key);

    const atlasCell = this.ballAtlas.getCell(number, colorHex);
    const mat = this.track(this.ballBase.clone());
    mat.map = atlasCell.texture;
    mat.userData.ballAtlasRect = atlasCell.rect;
    this.applyBallAtlasUv(mat, atlasCell.rect);

    this.cache.set(key, mat);
    return mat;
  }

  getLabelMaterial(text, colorHex) {
    const key = `label-${text}-${colorHex}`;
    if (this.cache.has(key)) return this.cache.get(key);

    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "rgba(0,0,0,0)";
    ctx.fillRect(0, 0, 512, 128);

    ctx.fillStyle = colorHex;
    ctx.font = 'bold 50px "Inter", "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 256, 64);

    const texture = this.track(new THREE.CanvasTexture(canvas));
    texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    texture.colorSpace = THREE.SRGBColorSpace;

    const mat = this.track(new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }));
    this.cache.set(key, mat);
    return mat;
  }

  getGroupTitleMaterial(groupText, pickText) {
    const key = `title-${groupText}-${pickText}`;
    if (this.cache.has(key)) return this.cache.get(key);

    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "rgba(0,0,0,0)";
    ctx.fillRect(0, 0, 1024, 256);

    ctx.fillStyle = "#6b46c1";
    ctx.beginPath();
    ctx.roundRect(140, 80, 240, 90, 20);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = 'bold 36px "Inter", "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(groupText, 260, 128);

    ctx.fillStyle = "#ffffff";
    ctx.font = 'bold 64px "Inter", "Segoe UI", sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(pickText, 420, 128);

    const texture = this.track(new THREE.CanvasTexture(canvas));
    texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    texture.colorSpace = THREE.SRGBColorSpace;

    const mat = this.track(new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }));
    this.cache.set(key, mat);
    return mat;
  }

  applyBallAtlasUv(material, atlasRect) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.ballAtlasRect = { value: atlasRect };
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform vec4 ballAtlasRect;"
        )
        .replace(
          "#include <uv_vertex>",
          [
            "#include <uv_vertex>",
            "#ifdef USE_MAP",
            "  vMapUv = ballAtlasRect.xy + clamp(vMapUv, vec2(0.0), vec2(1.0)) * ballAtlasRect.zw;",
            "#endif",
          ].join("\n")
        );
    };
    material.customProgramCacheKey = () => "ball-atlas-uv-v1";
  }

  track(resource) {
    return this.resources ? this.resources.track(resource) : resource;
  }

  dispose() {
    this.acrylic.dispose();
    this.acrylicSides.dispose();
    this.thinGlass.dispose();
    this.podiumWhite.dispose();
    this.silver.dispose();
    this.ballBase.dispose();
    if (this.acrylicShaderMat) this.acrylicShaderMat.dispose();
    if (this.fresnelShaderMat) this.fresnelShaderMat.dispose();
    if (this.glowShaderMat) this.glowShaderMat.dispose();

    for (const key of this.cache.keys()) {
      const mat = this.cache.get(key);
      if (mat.map && mat.map !== this.ballAtlas.texture) mat.map.dispose();
      mat.dispose();
    }
    this.cache.clear();
    this.ballAtlas.dispose();
  }
}
