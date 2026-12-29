import * as THREE from 'three'
import type { Player } from '../sim/player'
import { type Hollow, WATER_Y, type World } from '../sim/world'
import { clamp, distance, lerp, turnTowards } from './util'

/** How to look at the player: the height of his eyes over his feet, from how far, and how far past his right side. `look` is where the view turns to by itself. */
export interface Shot { eye: number; far: number; under: boolean; side?: number; look?: { yaw: number; pitch: number } }

export class FollowCamera {
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.08, 620)
  /** Direction the camera looks along the ground. */
  yaw = -2.1
  private pitch = 0.2
  private readonly focus = new THREE.Vector3()
  private restSeconds = 9
  private started = false
  private side = 0
  /** How far tree trunks push the camera aside. */
  private readonly aside = new THREE.Vector2()

  constructor(public world: World) {}

  /** Turns the view, in radians. */
  look(dx: number, dy: number) {
    this.yaw -= dx
    this.pitch = clamp(this.pitch + dy, -0.35, 1.1)
    this.restSeconds = 0
  }

  /** Which way to shoot from beside him, so that the arrow comes to the middle of the picture. */
  get aim() { return this.yaw - Math.atan2(this.side, 12) }

  /** Looks the way he looks, or past what stands behind him. For when he has just appeared somewhere. */
  face({ x, z, heading, place }: Player) {
    // The hollow tree turns the view itself.
    if (place !== 'land') return
    const free = (yaw: number) => [1.6, 3.2].every(d => this.world.blocksView.every(b => distance(x - Math.sin(yaw) * d, z - Math.cos(yaw) * d, b.x, b.z) > b.radius + 0.5))
    this.yaw = heading + ([0, -0.35, 0.35, -0.7, 0.7].find(turn => free(heading + turn)) ?? 0)
  }

  resize(width: number, height: number) {
    this.camera.aspect = width / height
    // Tall phone screens need a wider view.
    this.camera.fov = width < height ? 72 : 58
    this.camera.updateProjectionMatrix()
  }

  /** Somebody else has moved the camera. Next time, start afresh behind the player. */
  letGo() { this.started = false }

  follow(p: Player, { eye, far, under, side = 0, look }: Shot, dt: number) {
    const { hollow, blocksView, heightAt } = this.world
    if (p.place === 'hollow' && hollow) return this.insideHollow(p, hollow, dt)
    this.side = side
    this.restSeconds += dt
    const speed = Math.hypot(p.vx, p.vz)
    if (look && this.restSeconds > 0.5) {
      const off = Math.abs(Math.atan2(Math.sin(look.yaw - this.yaw), Math.cos(look.yaw - this.yaw)))
      this.yaw = turnTowards(this.yaw, look.yaw, dt * 0.6 * Math.min(1, off))
      this.pitch = lerp(this.pitch, look.pitch, dt * 0.7)
    }
    // Drift back behind him when the player leaves the camera alone.
    if (this.restSeconds > 1.6 && speed > 0.8) {
      const off = Math.abs(Math.atan2(Math.sin(p.heading - this.yaw), Math.cos(p.heading - this.yaw)))
      // Not when he runs towards the camera: that would spin the view round.
      if (off < 2.3) this.yaw = turnTowards(this.yaw, p.heading, dt * 0.85 * Math.min(1, off))
      this.pitch = lerp(this.pitch, under ? 0.3 : 0.24, dt * 0.6)
    }
    const goal = new THREE.Vector3(p.x - Math.cos(this.yaw) * side, p.y + eye, p.z + Math.sin(this.yaw) * side)
    if (!this.started || this.focus.distanceTo(goal) > 6) { this.focus.copy(goal); this.started = true }
    else this.focus.lerp(goal, 1 - Math.exp(-dt * 9))

    // Come closer when something big is in the way, and never look out from inside it.
    const at = (d: number) => new THREE.Vector3(
      this.focus.x - Math.sin(this.yaw) * Math.cos(this.pitch) * d, this.focus.y + Math.sin(this.pitch) * d, this.focus.z - Math.cos(this.yaw) * Math.cos(this.pitch) * d)
    const big = blocksView.filter(b => b.radius > 1), inside = (p: THREE.Vector3) => big.some(b => distance(p.x, p.z, b.x, b.z) < b.radius + 0.6)
    while (far > 2.2 && inside(at(far))) far -= 0.2
    const position = at(far)
    // It slips past tree trunks. It does so gently, because they come and go quickly.
    const push = new THREE.Vector2()
    for (const b of blocksView) if (b.radius <= 1) {
      const dx = position.x - b.x, dz = position.z - b.z, away = Math.hypot(dx, dz) || 1, room = b.radius + 0.55
      if (away < room) push.set((dx / away) * (room - away), (dz / away) * (room - away))
    }
    this.aside.lerp(push, 1 - Math.exp(-dt * 10))
    position.x += this.aside.x
    position.z += this.aside.y
    for (const b of big) {
      const away = distance(position.x, position.z, b.x, b.z), room = b.radius + 0.6
      if (away < room) {
        position.x = b.x + ((position.x - b.x) / (away || 1)) * room
        position.z = b.z + ((position.z - b.z) / (away || 1)) * room
      }
    }
    position.y = Math.max(position.y, heightAt(position.x, position.z) + 0.4)
    // Never leave the lens half in the water.
    if (heightAt(position.x, position.z) < WATER_Y) position.y = under ? Math.min(position.y, WATER_Y - 0.22) : Math.max(position.y, WATER_Y + 0.35)
    this.camera.position.copy(position)
    this.camera.lookAt(this.focus.x, this.focus.y + (under ? 0 : 0.15), this.focus.z)
  }

  private insideHollow(p: Player, hollow: Hollow, dt: number) {
    const back = 0.62, a = hollow.facing
    this.restSeconds += dt
    if (this.restSeconds > 1) this.pitch = lerp(this.pitch, 0, dt)
    this.camera.position.set(hollow.x - Math.sin(a) * back, p.y + 1.12, hollow.z - Math.cos(a) * back)
    this.camera.lookAt(hollow.x + Math.sin(a), this.camera.position.y + 0.35 - this.pitch * 0.7 + (p.y < -1.1 ? 0.4 : 0), hollow.z + Math.cos(a))
    this.yaw = hollow.wayOut
    this.started = false
  }
}
