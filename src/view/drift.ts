/** Smoke and mist that the wind carries over the ground: many soft clouds in one drawing. */
import * as THREE from 'three'
import type { Point, World } from '../sim/world'
import { clock } from './paint'
import { seededRandom } from './util'

export interface DriftPlan {
  /** Where the clouds come from, and how many of them each place has. */
  from: readonly Point[]
  each: number
  /** How far a cloud is carried before it is gone, and how high it rises, in metres. */
  wind: { x: number; z: number }
  rise: number
  /** How large it is at first and at last, and how many seconds it lives. */
  size: readonly [number, number]
  seconds: number
  /** How thick it is, from 0 to 1. */
  thick: number
  /** How far from its place a cloud may begin. */
  spread: number
}

export class Drift {
  readonly mesh: THREE.Mesh
  private readonly uniforms = { uTime: clock, uColour: { value: new THREE.Color() }, uShown: { value: 1 }, uMove: { value: new THREE.Vector3() }, uWind: { value: new THREE.Vector3() }, uSize: { value: new THREE.Vector2() }, uSeconds: { value: 1 } }

  constructor(heightAt: World['heightAt'], private readonly plan: DriftPlan) {
    const random = seededRandom(77), quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), from: number[] = [], look: number[] = [], { wind, rise, size, seconds } = plan
    for (const p of plan.from) for (let i = 0; i < plan.each; i++) {
      const x = p.x + (random() * 2 - 1) * plan.spread, z = p.z + (random() * 2 - 1) * plan.spread
      from.push(x, Math.max(0, heightAt(x, z)), z, (i + random() * 0.6) / plan.each)
      look.push(random() * 6.3, 0.7 + random() * 0.6, random() * 2 - 1)
    }
    g.index = quad.index
    g.setAttribute('position', quad.attributes.position!)
    g.setAttribute('uv', quad.attributes.uv!)
    g.setAttribute('from', new THREE.InstancedBufferAttribute(new Float32Array(from), 4))
    g.setAttribute('look', new THREE.InstancedBufferAttribute(new Float32Array(look), 3))
    this.uniforms.uWind.value.set(wind.x, rise, wind.z)
    this.uniforms.uSize.value.set(...size)
    this.uniforms.uSeconds.value = seconds
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `attribute vec4 from; attribute vec3 look; uniform float uTime, uSeconds; uniform vec3 uWind, uMove; uniform vec2 uSize; varying vec2 vUv; varying float vAlpha, vLook;
        void main() {
          float t = fract(uTime / uSeconds + from.w), slow = 1.0 - (1.0 - t) * (1.0 - t);
          vec3 at = from.xyz + uMove + vec3(uWind.x * t + look.z * 1.6 * t, uWind.y * slow, uWind.z * t + 0.8 * sin(uTime * 0.3 + look.x) * t);
          float size = mix(uSize.x, uSize.y, slow) * look.y, a = look.x + uTime * 0.05 * look.z;
          vec2 turned = mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy;
          vec4 seen = viewMatrix * vec4(at, 1.0);
          seen.xy += turned * size;
          // Clouds right before the eye would hide everything.
          vAlpha = smoothstep(0.0, 0.14, t) * (1.0 - t) * smoothstep(size * 0.3, size * 0.3 + 5.0, -seen.z);
          vUv = uv; vLook = look.x;
          gl_Position = projectionMatrix * seen;
        }`,
      fragmentShader: /* glsl */ `uniform vec3 uColour; uniform float uShown; varying vec2 vUv; varying float vAlpha, vLook;
        void main() {
          vec2 p = vUv * 2.0 - 1.0; float a = atan(p.y, p.x), edge = 0.78 + 0.1 * sin(a * 3.0 + vLook) + 0.07 * sin(a * 7.0 - vLook * 2.0), d = length(p) / edge;
          // Two flat washes, as smoke is painted on a wall.
          float soft = smoothstep(1.0, 0.45, d) * 0.65 + smoothstep(0.62, 0.5, d) * 0.35;
          gl_FragColor = vec4(uColour * (0.94 + 0.1 * p.y), soft * vAlpha * uShown);
          #include <colorspace_fragment>
        }`,
    }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 4
  }

  /** `shown` from 0 to 1. `move` carries all of it to another place. */
  update(shown: number, colour: THREE.Color, move?: Point) {
    this.mesh.visible = shown > 0.01
    this.uniforms.uShown.value = shown * this.plan.thick
    this.uniforms.uColour.value.copy(colour)
    if (move) this.uniforms.uMove.value.set(move.x, 0, move.z)
  }
}
