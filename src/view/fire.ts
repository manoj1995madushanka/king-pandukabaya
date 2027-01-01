/** Fires: far away by the hundred, one alone with its light on the ground, and camp fires with logs to sit on. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point, World } from '../sim/world'
import { onGround } from './marks'
import { canvasTexture, clock, inked, paint, tint } from './paint'
import { limb } from './plants'
import { makeGlow, Smoke } from './props'
import type { MoodColours } from './sky'

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

const flameVertex = /* glsl */ `
  attribute vec4 flame; varying vec2 vAt; varying float vShown, vLook; uniform float uTime, uLit;
  void main() {
    vAt = position.xy;
    // The number of fires that burn grows with uLit.
    vShown = step(flame.w, uLit); vLook = flame.w;
    float flicker = 0.88 + 0.12 * sin(uTime * (7.0 + flame.w * 5.0) + flame.w * 40.0);
    vec4 at = viewMatrix * vec4(flame.xyz, 1.0);
    at.xy += position.xy * vec2(0.8, 1.0) * flicker * max(1.0, -at.z * 0.014);
    gl_Position = projectionMatrix * at;
  }`
const flameFragment = /* glsl */ `
  varying vec2 vAt; varying float vShown, vLook;
  void main() {
    float d = length(vAt);
    float core = smoothstep(0.34, 0.12, length(vAt * vec2(1.5, 0.9) + vec2(0.0, 0.05)));
    float glow = pow(max(0.0, 1.0 - d), 3.0) * 0.6;
    vec3 c = mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.86, 0.5), core);
    gl_FragColor = vec4(c * (glow + core), 1.0) * vShown;
    #include <colorspace_fragment>
  }`

/** Hundreds of camp fires, far away, in one drawing. */
export class FarFires {
  readonly mesh: THREE.Mesh
  private readonly uniforms = { uTime: clock, uLit: { value: 0 } }

  /** The first ones are lit first. */
  constructor(heightAt: World['heightAt'], spots: readonly Point[]) {
    const quad = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(), fires = spots.flatMap(({ x, z }, i) => [x, heightAt(x, z) + 0.5, z, 0.02 + (i / spots.length) * 0.98])
    g.index = quad.index
    g.setAttribute('position', quad.attributes.position!)
    g.setAttribute('flame', new THREE.InstancedBufferAttribute(new Float32Array(fires), 4))
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: flameVertex, fragmentShader: flameFragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 4
  }

  /** `lit` is how many of them burn, from 0 to 1. */
  update(lit: number) { this.uniforms.uLit.value = lit; this.mesh.visible = lit > 0 }
}

/** Tongues of fire in three flat colours, as they are painted on temple walls. They always turn to the camera. */
const flames = (seed: number) => new THREE.ShaderMaterial({
  uniforms: { uTime: clock, uSeed: { value: seed } }, side: THREE.DoubleSide,
  vertexShader: /* glsl */ `varying vec2 vAt;
    void main() {
      vAt = position.xy;
      vec4 at = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      // It stands upright, and is not turned by the ground.
      vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), side = normalize(cross(up, vec3(0.0, 0.0, 1.0)));
      at.xyz += (side * position.x + up * position.y) * length(modelMatrix[0].xyz);
      gl_Position = projectionMatrix * at;
    }`,
  fragmentShader: /* glsl */ `uniform float uTime, uSeed; varying vec2 vAt;
    /** How far inside the flame a place is. The flame is smaller for higher values of small. */
    float inside(vec2 p, float small) {
      float t = uTime * 5.0 + uSeed * 9.0, h = p.y / (1.55 - small * 0.95);
      p.x += (0.1 * sin(p.y * 5.0 - t) + 0.05 * sin(p.y * 11.0 - t * 1.7)) * h;
      float tongue = 0.75 + 0.25 * sin(p.x * 13.0 + t * 0.9 + sin(t * 0.6) * 2.0);
      float wide = (0.44 - small * 0.3) * sqrt(max(0.0, h * 5.0 + 0.35)) * pow(max(0.0, 1.0 - h * mix(1.0, 1.3, 1.0 - tongue)), 0.8) * 1.05;
      return min(wide, 0.5) - abs(p.x);
    }
    void main() {
      if (inside(vAt, 0.0) < 0.0) discard;
      vec3 c = vec3(0.9, 0.2, 0.06);
      if (inside(vAt, 0.22) > 0.0) c = vec3(1.0, 0.42, 0.08);
      if (inside(vAt, 0.62) > 0.0) c = vec3(1.0, 0.84, 0.36);
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
})

/** A flame with its light on the ground round it. */
export class Flame {
  readonly group = new THREE.Group()
  private readonly flame: THREE.Mesh
  private readonly glow: THREE.Sprite
  private readonly light: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>

  /** `up` is how high it burns over the ground, and `reach` how far its light falls. */
  constructor(heightAt: World['heightAt'], { x, z }: Point, up: number, private readonly size: number, reach: number) {
    this.flame = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.7, 1, 1).translate(0, 0.78, 0), flames(x * 0.37 + z))
    this.glow = makeGlow(0xff8a3a, 1, 3)
    const y = heightAt(x, z)
    this.flame.position.set(x, y + up, z)
    this.flame.scale.setScalar(size)
    this.glow.position.set(x, y + up + 0.45 * size, z)
    this.light = onGround(heightAt, { x, z }, reach * 2, 0, warmth()) as typeof this.light
    this.light.position.y = 0.05
    this.group.add(this.flame, this.glow, this.light)
  }

  update(i: number) {
    const flicker = 0.1 * Math.sin(clock.value * 9 + i * 2.3) + 0.07 * Math.sin(clock.value * 17 + i)
    this.glow.scale.setScalar(this.size * (4.6 + flicker))
    this.light.material.opacity = 0.5 + 0.6 * flicker
  }
}
const warmth = () => new THREE.MeshBasicMaterial({
  map: canvasTexture(128, 128, g => {
    const fade = g.createRadialGradient(64, 64, 4, 64, 64, 64)
    fade.addColorStop(0, 'rgba(255,170,90,1)'); fade.addColorStop(0.5, 'rgba(255,130,60,0.4)'); fade.addColorStop(1, 'rgba(255,110,40,0)')
    g.fillStyle = fade; g.fillRect(0, 0, 128, 128)
  }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -90,
})

/** Camp fires with logs to sit on. `seats` says where the logs lie round each fire. */
export class CampFires {
  readonly group = new THREE.Group()
  private readonly flames: Flame[]
  private readonly smoke: Smoke[]

  constructor(heightAt: World['heightAt'], fires: readonly Point[], seats: (fire: number) => readonly (Point & { turn: number })[]) {
    this.flames = fires.map(at => new Flame(heightAt, at, 0.22, 0.95, 8))
    this.smoke = fires.map(({ x, z }) => { const smoke = new Smoke(6, 7); smoke.group.position.set(x, heightAt(x, z) + 0.9, z); return smoke })
    const logs = fires.flatMap(({ x, z }, f) => [
      ...Array.from({ length: 6 }, (_, i) => tint(limb(v(x + Math.sin(i) * 0.6, heightAt(x, z) + 0.05, z + Math.cos(i) * 0.6), v(x + Math.sin(i + 2.6) * 0.12, heightAt(x, z) + 0.5, z + Math.cos(i + 2.6) * 0.12), 0.07, 0.05, 0.03, 6, 3), 0x5b3a26, 0x20130d)),
      ...seats(f).map(({ x: sx, z: sz, turn }) => tint(limb(v(-0.75, 0, 0), v(0.75, 0.02, 0), 0.19, 0.17, 0.04, 8, 4).rotateY(turn).translate(sx, heightAt(sx, sz) + 0.13, sz), 0xa3764a, 0x5e3d25)),
    ])
    this.group.add(inked(mergeGeometries(logs), paint({ vertexColors: true }), 0.018), ...this.flames.map(f => f.group), ...this.smoke.map(s => s.group))
  }

  update(shown: boolean, mood: MoodColours) {
    this.group.visible = shown
    if (!shown) return
    this.flames.forEach((f, i) => f.update(i + 20))
    this.smoke.forEach(s => s.update(mood))
  }
}
