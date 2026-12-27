import * as THREE from 'three'
import { clock } from './paint'

const RIPPLES = 10

const vertexShader = /* glsl */ `
  attribute float depth;
  attribute float shore;
  varying float vDepth, vShore;
  varying vec3 vWorld;
  void main() {
    vDepth = depth;
    vShore = shore;
    vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }`

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uShallow, uDeep, uSky, uFogColor;
  uniform float uFogNear, uFogFar, uClear;
  uniform vec4 uRipples[${RIPPLES}];
  varying float vDepth, vShore;
  varying vec3 vWorld;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  // Water as the old painters drew it: rows of wavy lines, broken by the brush.
  float strokes(vec2 p, float t) {
    float wave = p.y * 0.95 + 0.2 * sin(p.x * 1.9 + t * 0.8) + 0.09 * sin(p.x * 4.3 - t * 1.1);
    float line = abs(fract(wave) - 0.5);
    float gaps = noise(vec2(p.x * 0.55 + floor(wave) * 7.3, floor(wave) * 3.1 + t * 0.08));
    return smoothstep(0.085, 0.045, line) * smoothstep(0.44, 0.6, gaps);
  }
  void main() {
    // Metres from the edge of the water, moving in and out a little.
    float lap = vShore + 0.13 * sin(uTime * 1.1 + vWorld.x * 0.9 + vWorld.z * 0.7) + 0.1 * noise(vWorld.xz * 2.2);
    if (lap < 0.0) discard;
    vec3 view = normalize(cameraPosition - vWorld);
    float below = step(cameraPosition.y, 0.0);
    float glance = pow(1.0 - abs(view.y), 2.5);
    vec3 colour = mix(uShallow, uDeep, smoothstep(0.1, 3.4, vDepth));
    colour = mix(colour, uSky, glance * 0.62);
    float line = strokes(vWorld.xz, uTime);
    colour = mix(colour, mix(uSky, vec3(1.0), 0.35), line * 0.55);
    float alpha = mix(0.3, 0.88, smoothstep(0.0, 2.2, vDepth));
    alpha = max(alpha, glance * 0.95 * smoothstep(0.0, 1.6, lap));

    for (int i = 0; i < ${RIPPLES}; i++) {
      vec4 r = uRipples[i];
      float age = uTime - r.z;
      if (r.w <= 0.0 || age > 2.6) continue;
      float ring = abs(distance(vWorld.xz, r.xy) - age * 1.15 * r.w);
      float mark = smoothstep(0.075, 0.03, ring) * (1.0 - age / 2.6);
      colour = mix(colour, vec3(1.0, 0.97, 0.88), mark * 0.85);
      alpha = max(alpha, mark * 0.9);
    }
    float foam = max(smoothstep(0.075, 0.04, abs(lap - 0.07)), 0.5 * smoothstep(0.05, 0.02, abs(lap - 0.55 - 0.15 * noise(vWorld.xz * 1.3))));
    colour = mix(colour, vec3(0.98, 0.94, 0.82), foam * 0.9);
    alpha = max(alpha, foam * 0.85);

    // Seen from below, the surface is a bright moving ceiling.
    colour = mix(colour, mix(uSky, vec3(1.0), 0.25) * (0.72 + 0.3 * line), below * 0.75);
    alpha = mix(alpha, 0.82 - uClear, below);
    float fog = smoothstep(uFogNear, uFogFar, distance(cameraPosition, vWorld));
    gl_FragColor = vec4(mix(colour, uFogColor, fog), alpha);
    #include <colorspace_fragment>
  }`

/** Painted water at y = 0, with foam along the bank and rings where somebody moves. */
export class Water {
  readonly mesh: THREE.Mesh
  readonly uniforms = {
    uTime: clock,
    uShallow: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() }, uSky: { value: new THREE.Color() },
    uFogColor: { value: new THREE.Color() }, uFogNear: { value: 1 }, uFogFar: { value: 100 }, uClear: { value: 0 },
    uRipples: { value: Array.from({ length: RIPPLES }, () => new THREE.Vector4(0, 0, -99, 0)) },
  }
  private next = 0

  /** `surface` is flat. `depth` is in metres, and `shore` is how many metres away the bank is, below 0 on land. */
  constructor(surface: THREE.BufferGeometry, depth: (x: number, z: number) => number, shore: (x: number, z: number) => number) {
    const position = surface.attributes.position!
    const measure = (of: (x: number, z: number) => number) =>
      new THREE.BufferAttribute(Float32Array.from({ length: position.count }, (_, i) => of(position.getX(i), position.getZ(i))), 1)
    surface.setAttribute('shore', measure(shore))
    surface.setAttribute('depth', measure(depth))
    this.mesh = new THREE.Mesh(surface, new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader, fragmentShader, transparent: true, side: THREE.DoubleSide, depthWrite: false,
    }))
    this.mesh.renderOrder = 2
  }

  /** Takes on the colours of the sky and the air. */
  light(mood: { shallow: THREE.Color; deep: THREE.Color; low: THREE.Color; top: THREE.Color }, fog: THREE.Fog) {
    const u = this.uniforms
    u.uShallow.value.copy(mood.shallow); u.uDeep.value.copy(mood.deep); u.uSky.value.copy(mood.low).lerp(mood.top, 0.25)
    u.uFogColor.value.copy(fog.color); u.uFogNear.value = fog.near; u.uFogFar.value = fog.far
  }

  ripple(x: number, z: number, strength = 1) {
    this.uniforms.uRipples.value[this.next]!.set(x, z, clock.value, strength)
    this.next = (this.next + 1) % RIPPLES
  }
}
