import * as THREE from 'three'
import type { Player } from '../sim/player'
import { type Hollow, WATER_Y, type World } from '../sim/world'
import { clamp, distance, lerp, turnTowards } from './util'

/** How to look at the player: the height of his eyes over his feet, and from how far. */
export interface Shot { eye: number; far: number; under: boolean }

export class FollowCamera {
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.08, 620)
  /** Direction the camera looks along the ground. */
  yaw = -2.1
  private pitch = 0.2
  private readonly focus = new THREE.Vector3()
  private restSeconds = 9
  private started = false

  constructor(private readonly world: World) {}

  /** Turns the view, in radians. */
  look(dx: number, dy: number) {
    this.yaw -= dx
    this.pitch = clamp(this.pitch + dy, -0.35, 1.1)
    this.restSeconds = 0
  }

  resize(width: number, height: number) {
    this.camera.aspect = width / height
    // Tall phone screens need a wider view.
    this.camera.fov = width < height ? 72 : 58
    this.camera.updateProjectionMatrix()
  }

  /** Somebody else has moved the camera. Next time, start afresh behind the player. */
  letGo() { this.started = false }

  follow(p: Player, { eye, far, under }: Shot, dt: number) {
    const { hollow, heightAt } = this.world
    if (p.place === 'hollow' && hollow) return this.insideHollow(p, hollow, dt)
    this.restSeconds += dt
    const speed = Math.hypot(p.vx, p.vz)
    // Drift back behind him when the player leaves the camera alone.
    if (this.restSeconds > 1.6 && speed > 0.8) {
      const off = Math.abs(Math.atan2(Math.sin(p.heading - this.yaw), Math.cos(p.heading - this.yaw)))
      // Not when he runs towards the camera: that would spin the view round.
      if (off < 2.3) this.yaw = turnTowards(this.yaw, p.heading, dt * 0.85 * Math.min(1, off))
      this.pitch = lerp(this.pitch, under ? 0.3 : 0.24, dt * 0.6)
    }
    const goal = new THREE.Vector3(p.x, p.y + eye, p.z)
    if (!this.started || this.focus.distanceTo(goal) > 6) { this.focus.copy(goal); this.started = true }
    else this.focus.lerp(goal, 1 - Math.exp(-dt * 9))

    // Come closer when the old tree is in the way, and never look out from inside its trunk.
    const at = (d: number) => new THREE.Vector3(
      this.focus.x - Math.sin(this.yaw) * Math.cos(this.pitch) * d, this.focus.y + Math.sin(this.pitch) * d, this.focus.z - Math.cos(this.yaw) * Math.cos(this.pitch) * d)
    if (hollow) while (far > 2.2 && distance(at(far).x, at(far).z, hollow.x, hollow.z) < hollow.outer + 0.6) far -= 0.2
    const position = at(far)
    if (hollow) {
      const fromTree = distance(position.x, position.z, hollow.x, hollow.z), room = hollow.outer + 0.6
      if (fromTree < room) {
        position.x = hollow.x + ((position.x - hollow.x) / (fromTree || 1)) * room
        position.z = hollow.z + ((position.z - hollow.z) / (fromTree || 1)) * room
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
