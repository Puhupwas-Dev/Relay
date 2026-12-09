import * as THREE from 'three';

export interface SonarEchoShaderUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTime: THREE.IUniform<number>;
  uPulseProgress: THREE.IUniform<number>;
  uWaveColor: THREE.IUniform<THREE.Color>;
  uOpacity: THREE.IUniform<number>;
}

export interface MyceliumSplineShaderUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTime: THREE.IUniform<number>;
  uFlowSpeed: THREE.IUniform<number>;
  uBaseColor: THREE.IUniform<THREE.Color>;
  uPulseColor: THREE.IUniform<THREE.Color>;
}

export interface FogOfSoundUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTime: THREE.IUniform<number>;
  uListenerPos: THREE.IUniform<THREE.Vector2>;
  uAudibleRadius: THREE.IUniform<number>;
  uShadowColor: THREE.IUniform<THREE.Color>;
}

export const SONAR_ECHO_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SONAR_ECHO_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPulseProgress;
  uniform vec3 uWaveColor;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    float dist = length(centered);
    float ringRadius = fract(uPulseProgress + uTime * 0.15);
    float band = smoothstep(0.08, 0.0, abs(dist - ringRadius));
    float edgeFade = 1.0 - smoothstep(0.65, 1.0, dist);
    float alpha = band * edgeFade * uOpacity;
    gl_FragColor = vec4(uWaveColor * (1.0 + band * 0.6), alpha);
  }
`;

export const MYCELIUM_SPLINE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  void main() {
    vUv = uv;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const MYCELIUM_SPLINE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uFlowSpeed;
  uniform vec3 uBaseColor;
  uniform vec3 uPulseColor;
  varying vec2 vUv;
  varying vec3 vNormalView;

  void main() {
    float wave = 0.5 + 0.5 * sin((vUv.x * 12.0) - uTime * uFlowSpeed * 4.0);
    float rim = pow(1.0 - abs(vNormalView.z), 2.0);
    vec3 col = mix(uBaseColor, uPulseColor, pow(wave, 2.0)) + uPulseColor * rim * 0.35;
    gl_FragColor = vec4(col, 0.92);
  }
`;

export const FOG_OF_SOUND_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const FOG_OF_SOUND_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec2 uListenerPos;
  uniform float uAudibleRadius;
  uniform vec3 uShadowColor;
  varying vec2 vUv;

  void main() {
    float d = distance(vUv, uListenerPos);
    float ripple = 0.02 * sin(d * 28.0 - uTime * 3.0);
    float veil = smoothstep(uAudibleRadius * 0.65, uAudibleRadius + 0.15 + ripple, d);
    gl_FragColor = vec4(uShadowColor, veil * 0.65);
  }
`;

export function createSonarEchoShaderMaterial(hexColor = 0x3be8d0): THREE.ShaderMaterial {
  const uniforms: SonarEchoShaderUniforms = {
    uTime: { value: 0 },
    uPulseProgress: { value: 0 },
    uWaveColor: { value: new THREE.Color(hexColor) },
    uOpacity: { value: 0.85 },
  };
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: SONAR_ECHO_VERTEX_SHADER,
    fragmentShader: SONAR_ECHO_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

export function createMyceliumSplineShaderMaterial(
  baseHex = 0x1e3a38,
  pulseHex = 0x6dd3ff,
): THREE.ShaderMaterial {
  const uniforms: MyceliumSplineShaderUniforms = {
    uTime: { value: 0 },
    uFlowSpeed: { value: 1.2 },
    uBaseColor: { value: new THREE.Color(baseHex) },
    uPulseColor: { value: new THREE.Color(pulseHex) },
  };
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: MYCELIUM_SPLINE_VERTEX_SHADER,
    fragmentShader: MYCELIUM_SPLINE_FRAGMENT_SHADER,
    transparent: true,
  });
}

export function createFogOfSoundShaderMaterial(shadowHex = 0x070c12): THREE.ShaderMaterial {
  const uniforms: FogOfSoundUniforms = {
    uTime: { value: 0 },
    uListenerPos: { value: new THREE.Vector2(0.5, 0.5) },
    uAudibleRadius: { value: 0.35 },
    uShadowColor: { value: new THREE.Color(shadowHex) },
  };
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: FOG_OF_SOUND_VERTEX_SHADER,
    fragmentShader: FOG_OF_SOUND_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
  });
}
