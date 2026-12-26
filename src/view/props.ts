/** Things that any chapter can put in its world. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasTexture, css, inked, INK, paint, pigment, tint } from './paint'
import { limb, smooth } from './plants'
import { seededRandom } from './util'

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

/** `y` is the height of the ground. */
export function makeHouse(x: number, y: number, z: number, turn: number, grand: boolean): THREE.Group {
  const group = new THREE.Group(), w = grand ? 4.6 : 3.7, d = grand ? 3.7 : 3.2, h = 2.05
  const clay = canvasTexture(512, 256, g => {
    const random = seededRandom(31)
    g.fillStyle = css(pigment.clay); g.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 700; i++) {
      g.fillStyle = random() < 0.5 ? css(0xd28a55, 0.22) : css(0x8b4325, 0.2)
      g.beginPath(); g.ellipse(random() * 512, random() * 256, 6 + random() * 22, 2 + random() * 6, random() - 0.5, 0, 7); g.fill()
    }
    // A painted band of white, as houses are decorated.
    g.fillStyle = css(pigment.cream, 0.9); g.fillRect(0, 196, 512, 9)
    for (let i = 0; i < 32; i++) { g.beginPath(); g.moveTo(i * 16, 190); g.lineTo(i * 16 + 8, 174); g.lineTo(i * 16 + 16, 190); g.closePath(); g.fill() }
  })
  const base = new THREE.BoxGeometry(w + 1.5, 0.5, d + 1.9).translate(0, 0, 0.2)
  const walls = new THREE.BoxGeometry(w, h, d).translate(0, h / 2 + 0.2, 0)
  group.add(inked(tint(base, 0xc98a55, 0x8f5530), paint({ vertexColors: true }), 0.03), inked(walls, paint({ map: clay }), 0.03))

  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.55), new THREE.MeshBasicMaterial({ color: 0x2b130c }))
  door.position.set(0, 1.03, d / 2 + 0.012)
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.7), new THREE.MeshBasicMaterial({ color: 0x5f3219 }))
  frame.position.set(0, 1.06, d / 2 + 0.006)
  group.add(frame, door)

  // Thatch in two layers, sagging a little.
  const thatch = canvasTexture(512, 256, g => {
    const random = seededRandom(8)
    g.fillStyle = css(pigment.thatch); g.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 1500; i++) {
      g.strokeStyle = [css(0x8f6230, 0.5), css(0xe6bd72, 0.5), css(0x6d4622, 0.4)][i % 3]!
      g.lineWidth = 1 + random() * 2
      const x = random() * 512, y = random() * 256
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + random() * 6 - 3, y + 18 + random() * 26); g.stroke()
    }
  })
  thatch.wrapS = THREE.RepeatWrapping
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
export function makeGlow(colour: number, size: number): THREE.Sprite {
  halo ??= canvasTexture(128, 128, g => {
    const fade = g.createRadialGradient(64, 64, 2, 64, 64, 64)
    fade.addColorStop(0, 'rgba(255,255,255,1)'); fade.addColorStop(0.22, 'rgba(255,255,255,0.55)'); fade.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = fade; g.fillRect(0, 0, 128, 128)
  })
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: colour, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))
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
