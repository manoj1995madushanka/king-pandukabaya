import * as THREE from 'three'
import { CRACK_HEADING } from '../sim/chapter'
import { isUnderWater, type Player } from '../sim/player'
import { heightAt, TREE, WATER_Y } from '../sim/world'
import { clamp, distance, lerp, turnTowards } from './util'

export class FollowCamera {
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.08, 620)
  /** Direction the camera looks along the ground. */
  yaw = -2.1
  private pitch = 0.2
  private readonly focus = new THREE.Vector3()
  private restSeconds = 9
  private started = false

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

  /** Looks slowly round the pond, for the title screen. */
  orbit(seconds: number) {
    const a = 0.5 + seconds * 0.022
    this.camera.position.set(Math.cos(a) * 21, 4.6, Math.sin(a) * 17)
    this.camera.position.y = Math.max(4.6, heightAt(this.camera.position.x, this.camera.position.z) + 2.5)
    this.camera.lookAt(TREE.x * 0.7, 2.2, TREE.z * 0.7)
    this.started = false
  }

  follow(p: Player, dt: number) {
    if (p.place === 'hollow') return this.insideTree(p, dt)
    this.restSeconds += dt
    const speed = Math.hypot(p.vx, p.vz), under = isUnderWater(p)
    // Drift back behind him when the player leaves the camera alone.
    if (this.restSeconds > 1.6 && speed > 0.8) {
      const off = Math.abs(Math.atan2(Math.sin(p.heading - this.yaw), Math.cos(p.heading - this.yaw)))
      // Not when he runs towards the camera: that would spin the view round.
      if (off < 2.3) this.yaw = turnTowards(this.yaw, p.heading, dt * 0.85 * Math.min(1, off))
      this.pitch = lerp(this.pitch, under ? 0.3 : 0.24, dt * 0.6)
    }
    const eye = p.place === 'water' ? 0.75 : 1.0
    const goal = new THREE.Vector3(p.x, p.y + eye, p.z)
    if (!this.started || this.focus.distanceTo(goal) > 6) { this.focus.copy(goal); this.started = true }
    else this.focus.lerp(goal, 1 - Math.exp(-dt * 9))

    let far = under ? 3.1 : p.place === 'water' ? 4.3 : 4.5
    // Come closer when the old tree is in the way, and never look out from inside its trunk.
    const at = (d: number) => new THREE.Vector3(
      this.focus.x - Math.sin(this.yaw) * Math.cos(this.pitch) * d, this.focus.y + Math.sin(this.pitch) * d, this.focus.z - Math.cos(this.yaw) * Math.cos(this.pitch) * d)
    while (far > 2.2 && distance(at(far).x, at(far).z, TREE.x, TREE.z) < TREE.outer + 0.6) far -= 0.2
    const position = at(far)
    const fromTree = distance(position.x, position.z, TREE.x, TREE.z), room = TREE.outer + 0.6
    if (fromTree < room) {
      position.x = TREE.x + ((position.x - TREE.x) / (fromTree || 1)) * room
      position.z = TREE.z + ((position.z - TREE.z) / (fromTree || 1)) * room
    }
    position.y = Math.max(position.y, heightAt(position.x, position.z) + 0.4)
    // Never leave the lens half in the water.
    if (heightAt(position.x, position.z) < WATER_Y) position.y = under ? Math.min(position.y, WATER_Y - 0.22) : Math.max(position.y, WATER_Y + 0.35)
    this.camera.position.copy(position)
    this.camera.lookAt(this.focus.x, this.focus.y + (under ? 0 : 0.15), this.focus.z)
  }

  private insideTree(p: Player, dt: number) {
    const back = 0.62, a = CRACK_HEADING
    this.restSeconds += dt
    if (this.restSeconds > 1) this.pitch = lerp(this.pitch, 0, dt)
    this.camera.position.set(TREE.x - Math.sin(a) * back, p.y + 1.12, TREE.z - Math.cos(a) * back)
    this.camera.lookAt(TREE.x + Math.sin(a), this.camera.position.y + 0.35 - this.pitch * 0.7 + (p.y < -1.1 ? 0.4 : 0), TREE.z + Math.cos(a))
    this.yaw = Math.PI / 2 - TREE.openingAngle
    this.started = false
  }
}
