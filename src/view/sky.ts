import * as THREE from 'three'
import { canvasTexture } from './paint'
import { seededRandom } from './util'

/** The colours of one time of day. */
export interface Mood {
  top: number; low: number; sun: number; hills: number
  light: number; lightPower: number; shade: number; shadePower: number
  shallow: number; deep: number
  /** Height of the sun: 0 on the horizon, 1 halfway up the sky, and more towards noon. */
  sunHeight: number
  /** How many stars there are, from 0 to 1. Then the sun is the moon. */
  stars?: number
}

export const moods = {
  morning: { top: 0x6fb7b0, low: 0xfbe6b2, sun: 0xfff3c4, hills: 0xb4bf93, light: 0xfff0cd, lightPower: 2.5, shade: 0xbfd0b4, shadePower: 1.25, shallow: 0x7fc4a4, deep: 0x17636a, sunHeight: 0.42 },
  noon: { top: 0x5fb0c4, low: 0xfdf3cf, sun: 0xfffbe6, hills: 0xc3c99c, light: 0xfffaea, lightPower: 2.9, shade: 0xc9d3bd, shadePower: 1.3, shallow: 0x8fd0b4, deep: 0x1b6f7c, sunHeight: 1.5 },
  alarm: { top: 0x8aa88c, low: 0xf6c877, sun: 0xffdf8f, hills: 0xb0a672, light: 0xffdc9a, lightPower: 2.4, shade: 0xb7ab8a, shadePower: 1.15, shallow: 0x86b488, deep: 0x1c5a58, sunHeight: 0.3 },
  dusk: { top: 0x7a2f2a, low: 0xf09a4e, sun: 0xffc05a, hills: 0x6e3a35, light: 0xffa866, lightPower: 2.1, shade: 0x9a6f72, shadePower: 1.2, shallow: 0xc08a62, deep: 0x40384a, sunHeight: 0.1 },
  late: { top: 0x6f9fae, low: 0xf9d892, sun: 0xffe7a6, hills: 0xb9a473, light: 0xffe2a6, lightPower: 2.7, shade: 0xc4b798, shadePower: 1.2, shallow: 0x8fc09a, deep: 0x20606a, sunHeight: 0.62 },
  sunset: { top: 0x84525a, low: 0xf5a552, sun: 0xffcb62, hills: 0x8c5143, light: 0xffb870, lightPower: 2.3, shade: 0xab8478, shadePower: 1.2, shallow: 0xc79a6a, deep: 0x453f50, sunHeight: 0.05 },
  torches: { top: 0x3a2947, low: 0xb9634a, sun: 0xff9a55, hills: 0x4b2f42, light: 0xffa870, lightPower: 1.7, shade: 0x8a6f8c, shadePower: 1.35, shallow: 0x8a6a68, deep: 0x2c2a40, sunHeight: 0.01, stars: 0.35 },
  harvest: { top: 0x5fa8bd, low: 0xfbe5ad, sun: 0xfff2c0, hills: 0xbfa772, light: 0xffeec2, lightPower: 2.75, shade: 0xc9bb95, shadePower: 1.25, shallow: 0x8fc4a0, deep: 0x20656c, sunHeight: 0.85 },
  redMorning: { top: 0x93636a, low: 0xf7a777, sun: 0xffe0a0, hills: 0x8a5a55, light: 0xffc894, lightPower: 2.35, shade: 0xb08c86, shadePower: 1.25, shallow: 0xc99a82, deep: 0x4d4a5c, sunHeight: 0.12 },
  mist: { top: 0xa9bcbb, low: 0xe9e4d2, sun: 0xfffbea, hills: 0xbfc6bb, light: 0xf6efdc, lightPower: 2.05, shade: 0xc3ccc6, shadePower: 1.45, shallow: 0xa9c6bb, deep: 0x4f7a80, sunHeight: 0.5 },
  night: { top: 0x101a3c, low: 0x33406e, sun: 0xfff1cf, hills: 0x1b2446, light: 0x9db4e6, lightPower: 1.15, shade: 0x6272a8, shadePower: 1.3, shallow: 0x4a6a8a, deep: 0x131c38, sunHeight: 0.62, stars: 1 },
} satisfies Record<string, Mood>

/** A time of day between two others. */
export function between(a: Mood, b: Mood, t: number): Mood {
  const from = new THREE.Color(), to = new THREE.Color(), mixed = { ...a }
  for (const key of ['top', 'low', 'sun', 'hills', 'light', 'shade', 'shallow', 'deep'] as const) mixed[key] = from.set(a[key]).lerp(to.set(b[key]), t).getHex()
  for (const key of ['lightPower', 'shadePower', 'sunHeight'] as const) mixed[key] = a[key] + (b[key] - a[key]) * t
  return mixed
}

/** The sun goes down in the west, a little to the north. */
const SUN_ANGLE = 3.75

export class Sky {
  readonly group = new THREE.Group()
  readonly sunDirection = new THREE.Vector3()
  private readonly uniforms = {
    uTop: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uSunAt: { value: new THREE.Vector3() }, uStars: { value: 0 },
  }
  private readonly hills: THREE.MeshBasicMaterial
  /** The hills at the edge of the land, with one great flat rock in the north. */
  readonly horizon: THREE.Object3D
  private readonly clouds: THREE.MeshBasicMaterial

  constructor() {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({
      uniforms: this.uniforms, side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform vec3 uTop, uLow, uSun, uSunAt; uniform float uStars; varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y * 1.7 + 0.02, 0.0, 1.0);
          // Bands of colour, laid on in flat washes.
          float bands = floor(h * 7.0 + 0.35 * sin(atan(d.x, d.z) * 9.0 + h * 8.0)) / 7.0;
          vec3 c = mix(uLow, uTop, mix(h, bands, 0.5));
          if (uStars > 0.0) {
            vec3 cell = floor(d * 75.0);
            float bright = fract(sin(dot(cell, vec3(12.9, 78.2, 37.7))) * 43758.5);
            c += uStars * vec3(1.0, 0.95, 0.8) * smoothstep(0.978, 1.0, bright) * smoothstep(0.34, 0.12, length(fract(d * 75.0) - 0.5)) * smoothstep(0.05, 0.3, d.y);
          }
          float a = acos(clamp(dot(d, uSunAt), -1.0, 1.0));
          c = mix(c, uSun, smoothstep(0.5, 0.0, a) * 0.4);
          float turn = atan(cross(uSunAt, d).y, dot(cross(uSunAt, vec3(0, 1, 0)), d));
          float ray = 0.125 + 0.018 * step(0.0, sin(turn * 22.0));
          c = mix(c, uSun * 0.94 + 0.04, smoothstep(ray, ray - 0.004, a) * 0.55);
          c = mix(c, uSun, smoothstep(0.094, 0.09, a));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }))
    dome.renderOrder = -3

    const random = seededRandom(21)
    const hillTexture = canvasTexture(2048, 256, g => {
      for (let layer = 0; layer < 3; layer++) {
        const base = 120 + layer * 38, value = 255 - layer * 34
        g.fillStyle = `rgb(${value},${value},${value})`
        g.beginPath(); g.moveTo(0, 256)
        for (let x = 0; x <= 2048; x += 8) {
          const a = (x / 2048) * Math.PI * 2
          let y = base - 24 * Math.sin(a * (3 + layer) + layer) - 13 * Math.sin(a * (8 + layer * 3)) - 5 * Math.sin(a * 23)
          // One great flat-topped rock far away.
          if (layer === 0) y -= 78 * Math.max(0, Math.min(1, (0.085 - Math.abs(a - 2.7)) / 0.028))
          g.lineTo(x, y)
        }
        g.lineTo(2048, 256); g.closePath(); g.fill()
        g.strokeStyle = 'rgba(60,40,30,0.5)'; g.lineWidth = 3; g.stroke()
      }
    })
    this.hills = new THREE.MeshBasicMaterial({ map: hillTexture, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false })
    const hills = new THREE.Mesh(new THREE.CylinderGeometry(260, 260, 74, 64, 1, true).translate(0, 25, 0), this.hills)
    hills.renderOrder = -2
    this.horizon = hills

    const cloudTexture = canvasTexture(1024, 256, g => {
      for (let i = 0; i < 6; i++) {
        const x = 90 + i * 168, y = 90 + random() * 90, s = 0.6 + random() * 0.6
        g.save(); g.translate(x, y); g.scale(s, s)
        // Curled clouds, as on temple ceilings.
        g.fillStyle = 'rgba(255,255,255,0.92)'; g.strokeStyle = 'rgba(120,70,50,0.55)'; g.lineWidth = 3
        for (const [cx, cy, r] of [[-52, 8, 20], [-24, -8, 27], [10, -16, 32], [44, -2, 24], [68, 11, 15]] as const) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill() }
        g.beginPath(); g.roundRect(-76, 8, 162, 20, 10); g.fill()
        for (const [cx, cy, r] of [[-24, -6, 15], [12, -14, 18], [44, 0, 12]] as const) { g.beginPath(); g.arc(cx, cy, r, 2.4, 7.4); g.stroke() }
        g.restore()
      }
    })
    cloudTexture.wrapS = THREE.RepeatWrapping
    cloudTexture.repeat.x = 2
    this.clouds = new THREE.MeshBasicMaterial({ map: cloudTexture, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false, opacity: 0.8 })
    const clouds = new THREE.Mesh(new THREE.CylinderGeometry(250, 285, 100, 48, 1, true).translate(0, 128, 0), this.clouds)
    clouds.renderOrder = -2
    this.group.add(dome, hills, clouds)
  }

  update(mood: MoodColours, camera: THREE.Camera, dt: number) {
    this.group.position.copy(camera.position).setY(0)
    this.uniforms.uTop.value.copy(mood.top); this.uniforms.uLow.value.copy(mood.low); this.uniforms.uSun.value.copy(mood.sun)
    this.sunDirection.set(Math.sin(SUN_ANGLE), mood.sunHeight, Math.cos(SUN_ANGLE)).normalize()
    this.uniforms.uSunAt.value.copy(this.sunDirection)
    this.uniforms.uStars.value = mood.stars < 0.01 ? 0 : mood.stars
    this.hills.color.copy(mood.hills)
    this.clouds.color.copy(mood.low).lerp(new THREE.Color(0xffffff), 0.45 * (1 - 0.85 * mood.stars))
    this.group.children[2]!.rotation.y += dt * 0.004
  }
}

/** The current mood, moving slowly from one time of day to the next. */
export class MoodColours {
  readonly top = new THREE.Color(); readonly low = new THREE.Color(); readonly sun = new THREE.Color(); readonly hills = new THREE.Color()
  readonly light = new THREE.Color(); readonly shade = new THREE.Color(); readonly shallow = new THREE.Color(); readonly deep = new THREE.Color()
  lightPower = 1; shadePower = 1; sunHeight = 1; stars = 0

  constructor(mood: Mood) { this.towards(mood, 1) }

  towards(mood: Mood, amount: number) {
    const other = new THREE.Color()
    for (const key of ['top', 'low', 'sun', 'hills', 'light', 'shade', 'shallow', 'deep'] as const) this[key].lerp(other.set(mood[key]), amount)
    for (const key of ['lightPower', 'shadePower', 'sunHeight'] as const) this[key] += (mood[key] - this[key]) * amount
    this.stars += ((mood.stars ?? 0) - this.stars) * amount
  }
}
