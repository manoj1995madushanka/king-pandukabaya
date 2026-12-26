import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { CLOTH_STONE, FRIEND_SPOTS, heightAt, HOUSE, LOG, PODS, TREE, VILLAGE } from '../sim/world'
import { canvasTexture, clock, css, inked, INK, paint, pigment, tint } from './paint'
import { limb, smooth } from './plants'
import { clamp, seededRandom } from './util'

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

/** The old kumbuk tree in the water: a thick ribbed trunk with an opening below the surface. */
export function makeHollowTree(leafy: boolean): THREE.Group {
  const group = new THREE.Group(), random = seededRandom(12)
  const bottom = heightAt(TREE.x, TREE.z) - 0.6, top = 5.2, rows = 26, sides = 40
  const trunk = new THREE.CylinderGeometry(1, 1, top - bottom, sides, rows, true).translate(0, (top + bottom) / 2, 0)
  const p = trunk.attributes.position!
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i))
    const flare = 1 + 0.55 * Math.exp(-(y - bottom) * 0.9), taper = 1 - 0.32 * clamp(y / top, 0, 1)
    const ribs = 1 + 0.075 * Math.sin(a * 9 + y * 0.5) + 0.05 * Math.sin(a * 5 - y * 0.9)
    const r = (TREE.outer - 0.15) * flare * taper * ribs
    p.setX(i, Math.cos(a) * r + 0.12 * Math.max(0, y)); p.setZ(i, Math.sin(a) * r)
  }
  // Cut the opening out of the trunk.
  const index = trunk.index!, keep: number[] = []
  for (let i = 0; i < index.count; i += 3) {
    let x = 0, y = 0, z = 0
    for (let k = 0; k < 3; k++) { const j = index.getX(i + k); x += p.getX(j) / 3; y += p.getY(j) / 3; z += p.getZ(j) / 3 }
    const off = Math.atan2(Math.sin(Math.atan2(z, x) - TREE.openingAngle), Math.cos(Math.atan2(z, x) - TREE.openingAngle))
    const inside = (off / 0.42) ** 2 + ((y + 1.55) / 0.78) ** 2 < 1
    if (!inside) keep.push(index.getX(i), index.getX(i + 1), index.getX(i + 2))
  }
  trunk.setIndex(keep)
  smooth(trunk)
  group.add(inked(tint(trunk, 0x93683f, 0x4a2f1f), paint({ vertexColors: true, side: THREE.DoubleSide }), 0.045))

  // Darkness inside, and a pale worn rim so the opening can be found in dim water.
  const dark = new THREE.Mesh(new THREE.CylinderGeometry(TREE.inner, TREE.inner, 1.4 - bottom, 20, 1).translate(0, (1.4 + bottom) / 2, 0), new THREE.MeshBasicMaterial({ color: 0x120806, fog: false }))
  const rim = new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, i) => {
    const t = (i / 14) * Math.PI * 2, a = TREE.openingAngle + Math.cos(t) * 0.44, y = -1.55 + Math.sin(t) * 0.82
    const r = (TREE.outer - 0.12) * (1 + 0.55 * Math.exp(-(y - bottom) * 0.9)) + 0.03
    return v(Math.cos(a) * r, y, Math.sin(a) * r)
  }), true)
  group.add(dark, inked(tint(new THREE.TubeGeometry(rim, 40, 0.1, 7, true), 0xe0b071, 0xb07c48), paint({ vertexColors: true }), 0.03))

  const parts: THREE.BufferGeometry[] = []
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3
    if (Math.abs(Math.atan2(Math.sin(a - TREE.openingAngle), Math.cos(a - TREE.openingAngle))) < 0.6) continue
    parts.push(tint(limb(v(Math.cos(a) * 1.35, 0.35 + (i % 3) * 0.3, Math.sin(a) * 1.35), v(Math.cos(a) * 3.1, bottom + 0.5, Math.sin(a) * 3.1), 0.3, 0.1, 0.22), 0x8a6240, 0x4a2f1f))
  }
  const boughs: [number, number, number, number][] = [[2.6, 7.6, 0.6, 1.9], [-1.8, 7.9, 1.6, 1.8], [-0.6, 7.2, -2.5, 1.75], [0.9, 9.1, -0.4, 2.1], [2.0, 6.7, 2.6, 1.4], [-2.8, 6.6, -0.7, 1.4]]
  for (const [x, y, z] of boughs) parts.push(tint(limb(v(0.6, 4.3, 0), v(x * 0.85 + 0.3, y - 0.6, z * 0.85), 0.5, 0.14, 0.2), 0x8a6240, 0x6d4a2e))
  group.add(inked(mergeGeometries(parts), paint({ vertexColors: true }), 0.04))
  if (leafy) {
    const crowns = boughs.map(([x, y, z, r]) => {
      const g = new THREE.SphereGeometry(r, 14, 9), q = g.attributes.position!, k = random() * 9
      for (let i = 0; i < q.count; i++) {
        const n = 1 + 0.12 * Math.sin(q.getX(i) * 3 + k) + 0.1 * Math.sin(q.getZ(i) * 3.4 + q.getY(i) * 2)
        q.setXYZ(i, q.getX(i) * n, q.getY(i) * n * 0.7, q.getZ(i) * n)
      }
      g.translate(x, y, z)
      return tint(smooth(g), 0x9fb552, 0x33603a)
    })
    group.add(inked(mergeGeometries(crowns), paint({ vertexColors: true }), 0.055))
  }
  group.position.set(TREE.x, 0, TREE.z)
  return group
}

export function makeLog(): THREE.Object3D {
  const a = v(LOG.from.x, 0.55, LOG.from.z), b = v(LOG.to.x, 0.62, LOG.to.z)
  return inked(tint(smooth(limb(a, b, 0.34, 0.27, 0.12, 10, 8)), 0xa57a4e, 0x5e3d25), paint({ vertexColors: true }), 0.035)
}

/** What the boy sees from inside: dark ribbed wood, and one crack of daylight. */
export class HollowInside {
  readonly group = new THREE.Group()
  private readonly texture: THREE.CanvasTexture
  private readonly wood: THREE.MeshBasicMaterial
  private readonly shaft: THREE.MeshBasicMaterial
  private readonly pen: CanvasRenderingContext2D
  private shade = 0

  constructor(crackHeading: number) {
    const wall = new THREE.CylinderGeometry(1.15, 1.25, 6, 44, 24, true).translate(0, 0.6, 0), p = wall.attributes.position!
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i)
      const r = Math.hypot(p.getX(i), p.getZ(i)) * (1 + 0.06 * Math.sin(a * 11 + Math.sin(y * 1.7)) + 0.04 * Math.sin(a * 23 + y * 2.1))
      p.setX(i, Math.cos(a) * r); p.setZ(i, Math.sin(a) * r)
    }
    const woodGrain = canvasTexture(512, 512, g => {
      const random = seededRandom(5)
      g.fillStyle = '#6b4128'; g.fillRect(0, 0, 512, 512)
      for (let i = 0; i < 260; i++) {
        const x = random() * 512, w = 1 + random() * 6
        g.strokeStyle = random() < 0.5 ? css(0x3a1f12, 0.55) : css(0xa06a40, 0.35)
        g.lineWidth = w
        g.beginPath(); g.moveTo(x, -10)
        for (let y = 0; y <= 520; y += 65) g.lineTo(x + Math.sin(y * 0.02 + i) * 9, y)
        g.stroke()
      }
    })
    woodGrain.wrapS = THREE.RepeatWrapping
    woodGrain.repeat.set(3, 1)
    this.wood = new THREE.MeshBasicMaterial({ map: woodGrain, side: THREE.DoubleSide })
    this.group.add(new THREE.Mesh(wall, this.wood))

    const canvas = document.createElement('canvas')
    canvas.width = 192; canvas.height = 512
    this.pen = canvas.getContext('2d', { willReadFrequently: true })!
    this.texture = new THREE.CanvasTexture(canvas)
    this.texture.colorSpace = THREE.SRGBColorSpace
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.5), new THREE.MeshBasicMaterial({ map: this.texture, transparent: true }))
    crack.position.set(Math.sin(crackHeading) * 1.0, 0.86, Math.cos(crackHeading) * 1.0)
    crack.rotation.y = crackHeading + Math.PI
    // Slanting light that fades out before it reaches the water.
    this.shaft = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    const beam = new THREE.BufferGeometry(), points: number[] = [], shades: number[] = [], order: number[] = []
    for (const [i, wide] of [0.5, 0.32, 0.16].entries()) {
      points.push(-wide * 0.35, 1.5, 0.97, wide * 0.35, 1.5, 0.97, wide, 0.02, 0.1, -wide, 0.02, 0.1)
      shades.push(1, 0.84, 0.5, 1, 0.84, 0.5, 0, 0, 0, 0, 0, 0)
      order.push(...[0, 1, 2, 0, 2, 3].map(k => k + i * 4))
    }
    beam.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    beam.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3))
    beam.setIndex(order)
    const shaft = new THREE.Mesh(beam, this.shaft)
    shaft.rotation.y = crackHeading
    shaft.renderOrder = 4
    const lid = new THREE.Mesh(new THREE.CircleGeometry(1.4, 20).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x140906 }))
    lid.position.y = 3.2
    this.group.add(crack, shaft, lid)
    this.group.position.set(TREE.x, 0, TREE.z)
    this.group.visible = false
  }

  /** `cover` is how much of the crack the man blocks; `eye` is true while he looks in. */
  update(dt: number, cover: number, eye: boolean, daylight: THREE.Color) {
    this.shade += (cover - this.shade) * Math.min(1, dt * 7)
    const g = this.pen, W = 192, H = 512, t = clock.value
    g.globalCompositeOperation = 'source-over'
    g.clearRect(0, 0, W, H)
    g.fillStyle = `#${daylight.getHexString()}`
    g.fillRect(0, 0, W, H)
    g.fillStyle = 'rgba(255,250,225,0.65)'
    g.fillRect(W * 0.3, 0, W * 0.4, H)
    if (this.shade > 0.02) {
      const x = W * (1.35 - 1.1 * this.shade)
      g.fillStyle = '#24100b'
      g.beginPath(); g.ellipse(x, H * 0.5, W * 0.95, H * 0.34, 0, 0, 7); g.fill()
      g.fillRect(x - W * 0.8, H * 0.6, W * 1.8, H)
      if (eye) {
        const cx = W * 0.5, cy = H * 0.45, wander = Math.sin(t * 1.7) * 13 + Math.sin(t * 4.1) * 4, open = Math.sin(t * 0.9) > 0.985 ? 0.1 : 1
        g.save()
        g.translate(cx, cy); g.scale(1, open)
        g.beginPath(); g.moveTo(-74, 6); g.quadraticCurveTo(0, -46, 74, 0); g.quadraticCurveTo(0, 42, -74, 6)
        g.fillStyle = '#ffeec4'; g.fill()
        g.save(); g.clip()
        g.beginPath(); g.arc(wander, 0, 23, 0, 7); g.fillStyle = '#7d2416'; g.fill()
        g.beginPath(); g.arc(wander, 0, 12, 0, 7); g.fillStyle = '#150806'; g.fill()
        g.restore()
        g.strokeStyle = '#8b3a22'; g.lineWidth = 7; g.stroke()
        g.restore()
      }
    }
    // Keep only the ragged shape of the crack.
    g.globalCompositeOperation = 'destination-in'
    g.beginPath()
    const edge = (y: number, side: number) => W / 2 + side * (Math.sin((y / H) * Math.PI) ** 0.6 * 60 + 7 * Math.sin(y * 0.05 + side) + 4 * Math.sin(y * 0.13)) * (y > 0 && y < H ? 1 : 0)
    g.moveTo(W / 2, 0)
    for (let y = 8; y < H; y += 12) g.lineTo(edge(y, 1), y)
    g.lineTo(W / 2, H)
    for (let y = H - 8; y > 0; y -= 12) g.lineTo(edge(y, -1), y)
    g.closePath(); g.fill()
    g.globalCompositeOperation = 'source-over'
    this.texture.needsUpdate = true
    this.wood.color.setScalar(0.62 - 0.4 * this.shade)
    this.shaft.opacity = 0.13 * (1 - this.shade)
  }
}

export function makeHouse(x: number, z: number, turn: number, grand: boolean): THREE.Group {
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
  group.position.set(x, heightAt(x, z) + 0.05, z)
  group.rotation.y = turn
  return group
}

export function makeVillage(): THREE.Group {
  const group = new THREE.Group()
  group.add(makeHouse(HOUSE.x, HOUSE.z, Math.atan2(HOUSE.door.x - HOUSE.x, HOUSE.door.z - HOUSE.z), true))
  for (const place of VILLAGE) group.add(makeHouse(place.x, place.z, -2 + place.turn * 0.3, false))
  return group
}

/** A folded cloth lying on the ground. */
export function makeCloth(colour: number): THREE.Group {
  const g = new THREE.BoxGeometry(0.62, 0.07, 0.42, 6, 1, 4), p = g.attributes.position!
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.022 * Math.sin(p.getX(i) * 11) + 0.018 * Math.cos(p.getZ(i) * 13))
  const stripe = new THREE.BoxGeometry(0.1, 0.085, 0.43).translate(0.2, 0.012, 0)
  return inked(smooth(mergeGeometries([tint(g, colour), tint(stripe, pigment.cream)])), paint({ vertexColors: true }), 0.014)
}

export function makeClothStone(): THREE.Object3D {
  const g = new THREE.SphereGeometry(1, 16, 8).scale(1.05, 0.3, 0.8), p = g.attributes.position!
  for (let i = 0; i < p.count; i++) p.setY(i, Math.min(p.getY(i), 0.2) + 0.02 * Math.sin(p.getX(i) * 7))
  const stone = inked(tint(smooth(g), 0xc7b594, 0x7d6d57), paint({ vertexColors: true }), 0.03)
  stone.position.set(CLOTH_STONE.x, clothStoneTop() - 0.2, CLOTH_STONE.z)
  return stone
}
export const clothStoneTop = () => heightAt(CLOTH_STONE.x, CLOTH_STONE.z) + 0.3

export function makePods(): THREE.Group[] {
  return PODS.map(pod => {
    const head = new THREE.CylinderGeometry(0.19, 0.06, 0.2, 12).translate(0, 0.46, 0)
    const seeds = [0, 1, 2, 3, 4, 5].map(i => new THREE.SphereGeometry(0.03, 6, 5).translate(Math.cos(i * 1.05) * 0.11, 0.565, Math.sin(i * 1.05) * 0.11))
    const group = inked(smooth(mergeGeometries([tint(head, 0xa9c25a, 0x5f7f35), tint(limb(v(0, -0.1, 0), v(0, 0.4, 0), 0.025, 0.025, 0.05), 0x5f7f35), ...seeds.map(s => tint(s, pigment.gold))])), paint({ vertexColors: true }), 0.014)
    const glow = makeGlow(0xffe08a, 1.5)
    glow.position.y = 0.5
    group.add(glow)
    group.position.set(pod.x, heightAt(pod.x, pod.z), pod.z)
    return group
  })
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

export class Fish {
  readonly mesh: THREE.InstancedMesh
  private readonly at = new THREE.Object3D()
  constructor(count = 22) {
    const body = new THREE.SphereGeometry(0.15, 9, 6).scale(0.42, 0.72, 1.5), tail = new THREE.ConeGeometry(0.12, 0.17, 4).scale(0.3, 1, 1).rotateX(Math.PI / 2).translate(0, 0, -0.27)
    this.mesh = new THREE.InstancedMesh(mergeGeometries([tint(body, 0xe2773c, 0xf7d9a0), tint(tail, 0xb5341f)]), paint({ vertexColors: true }), count)
    this.mesh.frustumCulled = false
  }
  update() {
    for (let i = 0; i < this.mesh.count; i++) {
      const school = i % 3, speed = (0.11 + school * 0.03) * (school === 1 ? -1 : 1), a = clock.value * speed + school * 2.1 + (i / this.mesh.count) * 1.7
      const r = 0.34 + school * 0.1 + 0.05 * Math.sin(i * 7.7), x = Math.cos(a) * 19 * r + Math.sin(i * 3.3) * 0.8, z = Math.sin(a) * 14.5 * r + Math.cos(i * 5.1) * 0.8
      this.at.position.set(x, Math.max(heightAt(x, z) + 0.45, -2.4 + 0.5 * Math.sin(i * 2.3 + clock.value * 0.4)), z)
      this.at.rotation.set(0, Math.atan2(-Math.sin(a) * 19, Math.cos(a) * 14.5) + (speed < 0 ? Math.PI : 0) + 0.2 * Math.sin(clock.value * 7 + i), 0)
      this.at.updateMatrix()
      this.mesh.setMatrixAt(i, this.at.matrix)
    }
    this.mesh.instanceMatrix.needsUpdate = true
  }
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

export const friendClothSpot = (i: number) => {
  const f = FRIEND_SPOTS[i]!, a = Math.atan2(f.z, f.x) + 0.06, r = Math.hypot(f.x, f.z) + 0.9
  const x = Math.cos(a) * r, z = Math.sin(a) * r
  return new THREE.Vector3(x, heightAt(x, z) + 0.06, z)
}
