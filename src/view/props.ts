/** Things that any chapter can put in its world. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point, World } from '../sim/world'
import { canvasTexture, clock, css, inked, INK, paint, pigment, tint } from './paint'
import { limb, smooth } from './plants'
import type { MoodColours } from './sky'
import { distance, lerp, seededRandom } from './util'

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

/** What a house is painted and covered with. */
export interface HouseColours { wall: number; band: number; roof: number }
const CLAY: HouseColours = { wall: pigment.clay, band: pigment.cream, roof: pigment.thatch }

const pictures = new Map<string, THREE.CanvasTexture>()
/** Paints a picture, or takes it when it has been painted before. */
function picture(name: string, draw: () => THREE.CanvasTexture) {
  if (!pictures.has(name)) pictures.set(name, draw())
  return pictures.get(name)!
}

/** Clay, with a painted band, as houses are decorated. */
const clayWall = ({ wall, band }: HouseColours) => picture(`wall ${wall} ${band}`, () => canvasTexture(512, 256, g => {
  const random = seededRandom(31), between = (other: number, t: number) => new THREE.Color(wall).lerp(new THREE.Color(other), t).getHex()
  const [bright, dark] = wall === CLAY.wall ? [0xd28a55, 0x8b4325] : [between(0xffffff, 0.3), between(0x7a4a2c, 0.4)]
  g.fillStyle = css(wall); g.fillRect(0, 0, 512, 256)
  for (let i = 0; i < 700; i++) {
    g.fillStyle = random() < 0.5 ? css(bright, 0.22) : css(dark, 0.2)
    g.beginPath(); g.ellipse(random() * 512, random() * 256, 6 + random() * 22, 2 + random() * 6, random() - 0.5, 0, 7); g.fill()
  }
  g.fillStyle = css(band, 0.9); g.fillRect(0, 196, 512, 9)
  for (let i = 0; i < 32; i++) { g.beginPath(); g.moveTo(i * 16, 190); g.lineTo(i * 16 + 8, 174); g.lineTo(i * 16 + 16, 190); g.closePath(); g.fill() }
}))

const thatchRoof = ({ roof }: HouseColours) => picture(`roof ${roof}`, () => {
  const thatch = canvasTexture(512, 256, g => {
    const random = seededRandom(8)
    g.fillStyle = css(roof); g.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 1500; i++) {
      g.strokeStyle = [css(0x8f6230, 0.5), css(0xe6bd72, 0.5), css(0x6d4622, 0.4)][i % 3]!
      g.lineWidth = 1 + random() * 2
      const x = random() * 512, y = random() * 256
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + random() * 6 - 3, y + 18 + random() * 26); g.stroke()
    }
  })
  thatch.wrapS = THREE.RepeatWrapping
  return thatch
})

/** `y` is the height of the ground. */
export function makeHouse(x: number, y: number, z: number, turn: number, grand: boolean, colours = CLAY): THREE.Group {
  const group = new THREE.Group(), w = grand ? 4.6 : 3.7, d = grand ? 3.7 : 3.2, h = 2.05, clay = clayWall(colours), thatch = thatchRoof(colours)
  const base = new THREE.BoxGeometry(w + 1.5, 0.5, d + 1.9).translate(0, 0, 0.2)
  const box = new THREE.BoxGeometry(w, h, d).translate(0, h / 2 + 0.2, 0)
  group.add(inked(tint(base, 0xc98a55, 0x8f5530), paint({ vertexColors: true }), 0.03), inked(box, paint({ map: clay }), 0.03))

  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.55), new THREE.MeshBasicMaterial({ color: 0x2b130c }))
  door.position.set(0, 1.03, d / 2 + 0.012)
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.7), new THREE.MeshBasicMaterial({ color: 0x5f3219 }))
  frame.position.set(0, 1.06, d / 2 + 0.006)
  group.add(frame, door)

  // Thatch in two layers, sagging a little.
  for (const [size, y, high] of [[1, 2.05, 1.75], [0.62, 2.95, 1.2]] as const) {
    const roof = new THREE.CylinderGeometry(0.16, 1, 1, 28, 5, true), p = roof.attributes.position!
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getZ(i))
      const square = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.55
      p.setXYZ(i, Math.cos(a) * r * square * (w / 2 + 1.15) * size, t * high - 0.12 * Math.sin(t * Math.PI), Math.sin(a) * r * square * (d / 2 + 1.35) * size)
    }
    const mesh = inked(smooth(roof), paint({ map: thatch, side: THREE.DoubleSide }), 0.04)
    mesh.position.y = y
    group.add(mesh)
  }
  const posts = [-1, -0.36, 0.36, 1].map(k => limb(v(k * (w / 2 + 0.35), 0.1, d / 2 + 0.85), v(k * (w / 2 + 0.35), 2.35, d / 2 + 0.85), 0.09, 0.075))
  group.add(inked(tint(mergeGeometries(posts), 0x8a5a34), paint({ vertexColors: true }), 0.02))
  if (grand) {
    const pot = new THREE.LatheGeometry([[0, 0], [0.2, 0.02], [0.31, 0.2], [0.26, 0.4], [0.13, 0.5], [0.19, 0.58]].map(([a, b]) => new THREE.Vector2(a, b)), 14)
    const pots = ([[-1.9, 0.25, 2.55, 1], [-1.35, 0.25, 2.75, 0.7], [1.95, 0.25, 2.6, 1.15]] as const).map(([px, py, pz, s]) => pot.clone().scale(s, s, s).translate(px, py, pz))
    group.add(inked(tint(mergeGeometries(pots), 0xc4643a, 0x7d3319), paint({ vertexColors: true, side: THREE.DoubleSide }), 0.02))
  }
  group.position.set(x, y + 0.05, z)
  group.rotation.y = turn
  return group
}

/** A folded cloth lying on the ground. */
export function makeCloth(colour: number): THREE.Group {
  const g = new THREE.BoxGeometry(0.62, 0.07, 0.42, 6, 1, 4), p = g.attributes.position!
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.022 * Math.sin(p.getX(i) * 11) + 0.018 * Math.cos(p.getZ(i) * 13))
  const stripe = new THREE.BoxGeometry(0.1, 0.085, 0.43).translate(0.2, 0.012, 0)
  return inked(smooth(mergeGeometries([tint(g, colour), tint(stripe, pigment.cream)])), paint({ vertexColors: true }), 0.014)
}

let halo: THREE.CanvasTexture | undefined
/** `forward` is how many metres of ground, or of anything else in front of it, cannot cut the glow off. */
export function makeGlow(colour: number, size: number, forward = 0): THREE.Sprite {
  halo ??= canvasTexture(128, 128, g => {
    const fade = g.createRadialGradient(64, 64, 2, 64, 64, 64)
    fade.addColorStop(0, 'rgba(255,255,255,1)'); fade.addColorStop(0.22, 'rgba(255,255,255,0.55)'); fade.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = fade; g.fillRect(0, 0, 128, 128)
  })
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: colour, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))
  if (forward) {
    sprite.material.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <logdepthbuf_vertex>', `#include <logdepthbuf_vertex>
        vec4 nearer = projectionMatrix * vec4(mvPosition.xy, min(mvPosition.z + ${forward.toFixed(2)}, -0.1), 1.0);
        gl_Position.z = nearer.z / nearer.w * gl_Position.w;`)
    }
    sprite.material.customProgramCacheKey = () => `glow${forward}`
  }
  sprite.scale.setScalar(size)
  sprite.renderOrder = 5
  return sprite
}

/** One of the two yakkhas: a small flame with a glow. */
export function makeLight(colour: number): THREE.Group {
  const flame = new THREE.SphereGeometry(0.09, 10, 8), p = flame.attributes.position!
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { const t = p.getY(i) / 0.09; p.setXYZ(i, p.getX(i) * (1 - t * 0.5), p.getY(i) * 2.3, p.getZ(i) * (1 - t * 0.5)) }
  const group = new THREE.Group()
  group.add(new THREE.Mesh(flame, new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).lerp(new THREE.Color(0xffffff), 0.55), fog: false })), makeGlow(colour, 1.9))
  return group
}

/** Soft round shade under a person. */
export function makeShade(size: number): THREE.Mesh {
  const texture = canvasTexture(64, 64, g => {
    const fade = g.createRadialGradient(32, 32, 4, 32, 32, 32)
    fade.addColorStop(0, css(INK, 0.55)); fade.addColorStop(0.6, css(INK, 0.35)); fade.addColorStop(1, css(INK, 0))
    g.fillStyle = fade; g.fillRect(0, 0, 64, 64)
  })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }))
  mesh.renderOrder = 1
  return mesh
}

/** Posts and rails along lines on the ground. */
export function makeFence(lines: readonly (readonly Point[])[], heightAt: World['heightAt']): THREE.Object3D {
  const wood: THREE.BufferGeometry[] = [], random = seededRandom(61)
  for (const [a, b] of lines) {
    const count = Math.ceil(distance(a!.x, a!.z, b!.x, b!.z) / 0.9)
    const at = (i: number, up: number) => { const x = lerp(a!.x, b!.x, i / count), z = lerp(a!.z, b!.z, i / count); return v(x, heightAt(x, z) + up, z) }
    for (let i = 0; i <= count; i++) wood.push(tint(limb(at(i, -0.2), at(i, 1.05 + random() * 0.25), 0.065, 0.045, random() * 0.08 - 0.04, 6, 3), 0xa77b4d, 0x5b3a22))
    for (let i = 0; i < count; i++) for (const up of [0.38, 0.82]) {
      wood.push(tint(limb(at(i - 0.15, up + random() * 0.08), at(i + 1.15, up + random() * 0.08), 0.035, 0.03, (i % 2 ? 0.06 : -0.06), 5, 3), 0xb98d5a, 0x7d5633))
    }
  }
  return inked(mergeGeometries(wood), paint({ vertexColors: true }), 0.02)
}

/** A thin line of smoke. */
export class Smoke {
  readonly group = new THREE.Group()
  private readonly puffs: THREE.Sprite[]

  /** `high` is how far it rises, in metres. */
  constructor(private readonly high: number, count = 9) {
    const soft = canvasTexture(64, 64, g => {
      const fade = g.createRadialGradient(32, 32, 2, 32, 32, 31)
      fade.addColorStop(0, 'rgba(255,255,255,0.85)'); fade.addColorStop(0.55, 'rgba(255,255,255,0.45)'); fade.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = fade; g.fillRect(0, 0, 64, 64)
    })
    this.puffs = Array.from({ length: count }, () => {
      const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, transparent: true, depthWrite: false }))
      puff.renderOrder = 4
      return puff
    })
    this.group.add(...this.puffs)
  }

  update(mood: MoodColours) {
    this.puffs.forEach((puff, i) => {
      const t = (clock.value * 0.16 + i / this.puffs.length) % 1, drift = t * t
      puff.position.set(0.5 * drift * this.high * 0.5 + 0.08 * Math.sin(clock.value * 1.3 + i * 2 + t * 5), t * this.high, 0.1 * Math.sin(clock.value + i))
      puff.scale.setScalar(this.high * (0.05 + 0.15 * t))
      puff.material.opacity = 0.7 * Math.min(1, t * 8) * (1 - t)
      puff.material.color.copy(mood.low).lerp(mood.light, 0.6)
    })
  }
}
