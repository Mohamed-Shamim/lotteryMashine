import * as THREE from "three";

export const AcrylicShader = {
  uniforms: {
    uColor: { value: new THREE.Color(0xffffff) },
    uOpacity: { value: 0.25 },
    uFresnelColor: { value: new THREE.Color(0xffffff) },
    uFresnelBias: { value: 0.1 },
    uFresnelScale: { value: 1.2 },
    uFresnelPower: { value: 3.0 },
    uGlossiness: { value: 30.0 },
  },

  vertexShader: `
    varying vec3 vNormal;
    varying vec3 vViewPosition;
    varying vec3 vFresnelNormal;
    varying vec3 vFresnelView;

    void main() {
      vNormal = normalize(normalMatrix * normal);
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      vViewPosition = -mvPosition.xyz;

      vFresnelNormal = vNormal;
      vFresnelView = normalize(-mvPosition.xyz);

      gl_Position = projectionMatrix * mvPosition;
    }
  `,

  fragmentShader: `
    uniform vec3 uColor;
    uniform float uOpacity;
    uniform vec3 uFresnelColor;
    uniform float uFresnelBias;
    uniform float uFresnelScale;
    uniform float uFresnelPower;
    uniform float uGlossiness;

    varying vec3 vNormal;
    varying vec3 vViewPosition;
    varying vec3 vFresnelNormal;
    varying vec3 vFresnelView;

    void main() {
      vec3 normal = normalize(vNormal);
      vec3 viewDir = normalize(vViewPosition);
      vec3 lightDir = normalize(vec3(3.0, 6.0, 3.0));
      vec3 halfDir = normalize(lightDir + viewDir);

      // Specular highlight
      float spec = pow(max(dot(normal, halfDir), 0.0), uGlossiness);

      // Fresnel edge lighting calculation
      float fresnel = uFresnelBias + uFresnelScale * pow(1.0 - max(dot(viewDir, normal), 0.0), uFresnelPower);
      fresnel = clamp(fresnel, 0.0, 1.0);

      vec3 finalColor = mix(uColor, uFresnelColor, fresnel);
      finalColor += vec3(spec * 0.7);

      float finalAlpha = clamp(uOpacity + fresnel * 0.4, 0.0, 1.0);
      gl_FragColor = vec4(finalColor, finalAlpha);
    }
  `,
};
