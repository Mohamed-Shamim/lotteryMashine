import * as THREE from "three";

export const FresnelShader = {
  uniforms: {
    uBaseColor: { value: new THREE.Color(0x0a0a0a) },
    uRimColor: { value: new THREE.Color(0xffffff) },
    uRimPower: { value: 3.5 },
    uRimIntensity: { value: 1.2 },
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
    uniform vec3 uBaseColor;
    uniform vec3 uRimColor;
    uniform float uRimPower;
    uniform float uRimIntensity;

    varying vec3 vNormal;
    varying vec3 vViewPosition;

    void main() {
      vec3 normal = normalize(vNormal);
      vec3 viewDir = normalize(vViewPosition);

      // standard silhouette outline calculation
      float rim = 1.0 - max(dot(viewDir, normal), 0.0);
      float rimFactor = pow(rim, uRimPower) * uRimIntensity;

      vec3 color = mix(uBaseColor, uRimColor, rimFactor);
      gl_FragColor = vec4(color, 1.0);
    }
  `,
};
