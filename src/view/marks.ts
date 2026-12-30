/** Marks that help the player to read the world: who has noticed something, how loud he is, and where a trail goes. */
import * as THREE from 'three'
import type { Point, World } from '../sim/world'
import { canvasTexture, clock, css, INK, pigment } from './paint'
import { lerp } from './util'

/** Red strokes over somebody who has noticed something. They stand above the grass, where the dogs cannot be seen. */
export function makeAlarmMark(): THREE.Sprite {
  const map = canvasTexture(128, 128, g => {
    for (const [x, y, turn, long] of [[64, 66, 0, 46], [30, 78, -0.55, 34], [98, 78, 0.55, 34]] as const) {
      g.save(); g.translate(x, y); g.rotate(turn)
      g.beginPath(); g.moveTo(-4, 26); g.lineTo(-11, 26 - long); g.lineTo(9, 20 - long); g.lineTo(4, 26); g.closePath()
      g.lineJoin = 'round'; g.strokeStyle = css(INK); g.lineWidth = 9; g.stroke()
      g.fillStyle = '#e8432c'; g.fill()
      g.restore()
    }
  })
  const mark = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false }))
  mark.renderOrder = 6
  return mark
}

/** Three gold leaves that turn over the head of somebody who cannot defend himself right now. */
export function makeOpenMark(): THREE.Sprite {
  const map = canvasTexture(128, 128, g => {
    g.translate(64, 64); g.lineJoin = 'round'
    for (let i = 0; i < 3; i++) {
      g.rotate((Math.PI * 2) / 3)
      g.beginPath(); g.moveTo(0, -16); g.quadraticCurveTo(30, -26, 20, -56); g.quadraticCurveTo(-12, -46, 0, -16); g.closePath()
      g.strokeStyle = css(INK); g.lineWidth = 9; g.stroke(); g.fillStyle = css(pigment.gold); g.fill()
    }
  })
  const mark = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false }))
  mark.renderOrder = 6
  return mark
}

/** Something flat on the ground that follows its hills. */
export function onGround(heightAt: World['heightAt'], { x, z }: Point, size: number, turn: number, material: THREE.Material): THREE.Mesh {
  const g = new THREE.PlaneGeometry(size, size, 8, 8).rotateX(-Math.PI / 2).rotateY(turn), p = g.attributes.position!
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + x, heightAt(p.getX(i) + x, p.getZ(i) + z) + 0.035, p.getZ(i) + z)
  const mesh = new THREE.Mesh(g, material)
  mesh.renderOrder = 1
  return mesh
}
/** A picture that lies on the ground. */
export const decal = (draw: (g: CanvasRenderingContext2D) => void) =>
  new THREE.MeshBasicMaterial({ map: canvasTexture(256, 256, draw), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })

/** A print of something round. */
export function pad(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, turn = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, 7); g.fill() }

/** Tracks to read, and a gold ring round the one that comes next. */
export class Tracks {
  readonly group = new THREE.Group()
  private readonly trails: THREE.Group[]
  private readonly ring: THREE.Mesh
  private readonly gold = new THREE.MeshBasicMaterial({ color: pigment.gold, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12, side: THREE.DoubleSide })

  /** Each trail leads to its `end`. `size` is how wide the prints are, in metres. */
  constructor(private readonly heightAt: World['heightAt'], trails: readonly { tracks: readonly Point[]; end: Point }[], prints: THREE.Material, size: number) {
    this.trails = trails.map(({ tracks, end }) => {
      const trail = new THREE.Group()
      tracks.forEach((t, i) => { const to = tracks[i + 1] ?? end; trail.add(onGround(heightAt, t, size, Math.atan2(to.x - t.x, to.z - t.z) + Math.PI, prints)) })
      return trail
    })
    this.ring = new THREE.Mesh(new THREE.BufferGeometry(), this.gold)
    this.ring.renderOrder = 2
    this.group.add(...this.trails, this.ring)
  }

  /** `trail` is the one to follow, or null when there is nothing to track. */
  update(trail: number | null, next: Point | null) {
    const { heightAt } = this
    this.trails.forEach((t, i) => { t.visible = i === trail })
    this.ring.visible = next !== null
    if (!next) return
    if (this.ring.userData.at !== next) {
      this.ring.userData.at = next
      this.ring.geometry.dispose()
      const g = new THREE.RingGeometry(0.8, 0.88, 40, 1).rotateX(-Math.PI / 2), p = g.attributes.position!
      for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + next.x, heightAt(p.getX(i) + next.x, p.getZ(i) + next.z) + 0.06, p.getZ(i) + next.z)
      this.ring.geometry = g
    }
    this.gold.opacity = 0.72 + 0.28 * Math.sin(clock.value * 3)
  }
}

/** A thin ring of ink on the ground. It shows how far away he can be heard. */
export class NoiseRing {
  readonly mesh: THREE.Mesh
  private readonly ink = new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false })
  private readonly calm = new THREE.Color(INK)
  private readonly alarm = new THREE.Color(0xd8402a)
  private reach = 0

  constructor(private readonly heightAt: World['heightAt'], private readonly steps = 120) {
    const g = new THREE.BufferGeometry(), order: number[] = []
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((steps + 1) * 6), 3))
    for (let i = 0; i < steps; i++) order.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    g.setIndex(order)
    this.mesh = new THREE.Mesh(g, this.ink)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 7
  }

  /** `reach` is in metres. `heard` is true when somebody has heard him. */
  update({ x, z }: Point, reach: number, near: boolean, heard: boolean, dt: number) {
    this.reach = lerp(this.reach, reach, 1 - Math.exp(-dt * 9))
    this.ink.opacity = lerp(this.ink.opacity, near && this.reach > 0.7 ? 0.62 : 0, 1 - Math.exp(-dt * 7))
    this.ink.color.lerpColors(this.calm, this.alarm, heard ? 1 : 0)
    this.mesh.visible = this.ink.opacity > 0.02
    if (!this.mesh.visible) return
    const p = this.mesh.geometry.attributes.position!
    for (let i = 0; i <= this.steps; i++) {
      // The line is thicker here and thinner there, as a brush draws it.
      const a = (i / this.steps) * Math.PI * 2, wide = (0.009 + this.reach * 0.0055) * (1 + 0.4 * Math.sin(a * 5 + 1) + 0.25 * Math.sin(a * 11))
      for (const side of [-1, 1]) {
        const r = this.reach + side * wide, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r
        p.setXYZ(i * 2 + (side > 0 ? 1 : 0), px, Math.max(this.heightAt(px, pz), 0) + 0.07, pz)
      }
    }
    p.needsUpdate = true
  }
}
