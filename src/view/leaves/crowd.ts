/** Twelve hundred men. Those who are far away are only painted on the slopes, each of them in a few strokes. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { heightAt, plants } from '../../sim/leaves/world'
import type { Point } from '../../sim/world'
import { canvasTexture, clock, ink, paint, pigment, tint } from '../paint'
import { setInstance } from '../plants'
import { distanceTo, seededRandom } from '../util'

/** Somebody who sits on the ground, looks along z, and bends over his food. */
function sitting(): THREE.BufferGeometry {
  const ball = (r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, colour: number, dark = colour) => tint(new THREE.SphereGeometry(r, 9, 7).scale(sx, sy, sz).translate(x, y, z), colour, dark)
  const parts = [
    ball(0.42, 1, 0.42, 0.85, 0, 0.16, 0.08, 0xffffff, 0xb9a98a), ball(0.24, 0.95, 1.25, 0.7, 0, 0.52, -0.02, 0xa8683f, 0x7c4829), ball(0.15, 0.95, 1.1, 1, 0, 0.94, 0.07, 0x9a5f3a, 0x7c4829),
    ball(0.155, 1, 0.9, 1, 0, 1, 0.03, pigment.hair), ball(0.07, 1, 1, 1, 0.02, 1.15, 0, pigment.hair),
  ]
  for (const x of [-1, 1]) parts.push(tint(new THREE.CapsuleGeometry(0.05, 0.34, 3, 6).rotateX(1.1).translate(x * 0.24, 0.48, 0.2), 0x9a5f3a))
  return mergeGeometries(parts.map(g => { g.deleteAttribute('uv'); return g }))
}

const CLOTHS = [0xf3e6c4, 0xe9d6a8, 0xf6efdc, 0xd9c08a, 0xe2c9a0]

export class Crowd {
  readonly group = new THREE.Group()
  /** What shines before each of them. */
  private readonly leaves: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>
  private readonly men: number

  constructor(rich: boolean) {
    const random = seededRandom(1200), seats: (Point & { turn: number })[] = [], rings: Point[] = [], all = rich ? 300 : 160
    for (let tries = 0; seats.length < all && tries < 4000; tries++) {
      // On the slope in the south, and on the one in the west.
      const south = random() < 0.72, at = south ? { x: -104 + random() * 84, z: 51 + random() * 40 } : { x: -130 + random() * 30, z: -34 + random() * 84 }
      if (rings.some(r => distanceTo(at.x, at.z, r) < 5.2) || plants.some(p => distanceTo(at.x, at.z, p) < 3)) continue
      rings.push(at)
      for (let i = 0, turn = random() * 6; i < 6; i++, turn += 1.047) seats.push({ x: at.x + Math.sin(turn) * 1.6, z: at.z + Math.cos(turn) * 1.6, turn: turn + Math.PI })
    }
    this.men = seats.length
    const shape = sitting(), body = new THREE.InstancedMesh(shape, paint({ vertexColors: true }), this.men), line = new THREE.InstancedMesh(shape, ink(0.014), this.men), colour = new THREE.Color()
    const shine = canvasTexture(64, 64, g => { const fade = g.createRadialGradient(32, 32, 1, 32, 32, 32); fade.addColorStop(0, 'rgba(255,246,200,1)'); fade.addColorStop(0.2, 'rgba(255,214,96,0.9)'); fade.addColorStop(0.45, 'rgba(255,186,60,0.25)'); fade.addColorStop(1, 'rgba(255,170,40,0)'); g.fillStyle = fade; g.fillRect(0, 0, 64, 64) }), at: number[] = []
    seats.forEach(({ x, z, turn }, i) => {
      const y = heightAt(x, z)
      for (const mesh of [body, line]) setInstance(mesh, i, x, y, z, 0.95 + random() * 0.14, turn)
      body.setColorAt(i, colour.set(CLOTHS[i % CLOTHS.length]!))
      at.push(x + Math.sin(turn) * 0.6, y + 0.45, z + Math.cos(turn) * 0.6)
    })
    this.leaves = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)), new THREE.PointsMaterial({ map: shine, size: 2.1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))
    for (const thing of [body, line, this.leaves]) thing.frustumCulled = false
    this.group.add(body, line, this.leaves)
  }

  /** `gold` from 0 to 1: it runs up the slope. */
  update(shown: boolean, gold: number) {
    this.group.visible = shown
    this.leaves.visible = gold > 0
    this.leaves.geometry.setDrawRange(0, Math.floor(this.men * gold))
    this.leaves.material.opacity = 0.85 + 0.15 * Math.sin(clock.value * 2.6)
  }
}
