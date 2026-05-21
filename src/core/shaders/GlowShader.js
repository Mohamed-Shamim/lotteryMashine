import * as THREE from "three";
import { ShaderLibrary } from "./ShaderLibrary.js";

export const GlowShader = {
  uniforms: {
    uGlowColor: { value: new THREE.Color(0x00aaff) },
    uGlowPower: { value: 2.5 },
    uTime: { value: 0.0 },
    uPulseSpeed: { value: 2.0 },
  },

  vertexShader: `
    varying vec3 vNormal;
    varying vec3 vViewPosition;

    void main() {
      vNormal = normalize(normalMatrix * normal);
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      vViewPosition = -mvPosition.xyz;
      gl_Position = projectionMatrix * mvPosition;
    }
  `,

  fragmentShader: `
    uniform vec3 uGlowColor;
    uniform float uGlowPower;
    uniform float uTime;
    uniform float uPulseSpeed;

    varying vec3 vNormal;
    varying vec3 vViewPosition;

    ${ShaderLibrary.noise3D}

    void main() {
      vec3 normal = normalize(vNormal);
      vec3 viewDir = normalize(vViewPosition);

      // Pulse modulation via noise
      float noiseVal = snoise(normal * 4.0 + vec3(0.0, uTime * uPulseSpeed, 0.0)) * 0.2;

      // Glow calculation
      float glow = pow(1.0 - max(dot(viewDir, normal), 0.0), uGlowPower);
      float intensity = clamp(glow + noiseVal, 0.0, 1.0);

      gl_FragColor = vec4(uGlowColor * (1.0 + noiseVal * 0.4), intensity);
    }
  `,
};
