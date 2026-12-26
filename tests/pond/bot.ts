import { distance } from '../../src/sim/math'
import type { PondChapter } from '../../src/sim/pond/rules'
import { CLOTH_STONE, HOUSE, LIGHT_PATH, OPENING, PODS, pondDistance, ringPoint } from '../../src/sim/pond/world'
import type { Point } from '../../src/sim/world'
import { DT, PlayerBot } from '../player-bot'

export { DT }

/** Plays Chapter 1. */
export class Bot extends PlayerBot<PondChapter> {
  /** Runs along the bank instead of swimming across. */
  runRound(target: Point, near = 1.8) {
    const at = (p: Point) => Math.atan2(p.z / 14.5, p.x / 19)
    this.until(() => distance(this.state.player.x, this.state.player.z, target.x, target.z) < near, () => {
      const p = this.state.player, diff = Math.atan2(Math.sin(at(target) - at(p)), Math.cos(at(target) - at(p)))
      if (Math.abs(diff) < 0.25) return this.towards(target)
      const angle = Math.atan2(p.z, p.x) + Math.sign(diff) * 0.3
      return this.towards(ringPoint(angle, Math.max(1.13, Math.min(1.3, pondDistance(p.x, p.z)))))
    }, 60)
  }

  // The scenes, played well -------------------------------------------------

  toWarning() {
    this.chapter.begin()
    this.goTo(CLOTH_STONE, 1.5)
    this.act()
    for (const pod of PODS) {
      this.until(() => this.state.player.breath > 0.95)
      this.goTo(pod, 0.8)
      this.until(() => this.state.pods[PODS.indexOf(pod)]!, { down: true }, 8)
    }
    for (const light of LIGHT_PATH) { this.until(() => this.state.player.breath > 0.7); this.goTo(light, 0.9) }
    this.hide()
    this.until(() => this.state.scene === 'warning')
  }

  leaveTree() { this.act(); this.until(() => this.state.player.breath > 0.9) }

  warn(name: string) {
    this.runRound(this.state.friends.find(f => f.name === name)!)
    this.act()
  }

  hide() {
    this.goTo(OPENING, 0.8)
    this.until(() => this.chapter.action?.kind === 'enterTree', { down: true }, 5)
    this.act()
  }

  /** Goes under at the first footstep and comes up when the man leaves. */
  survive() {
    this.until(() => this.state.scene !== 'search' || this.state.caught > 0, () => ({ down: ['approach', 'look'].includes(this.state.search.phase) }), 150)
  }

  home() { this.act(); this.until(() => this.state.player.breath > 0.9); this.goTo({ x: 18, z: 13 }, 1.5); this.goTo({ x: 28, z: 20 }, 1.5); this.until(() => this.state.scene === 'epilogue', () => this.towards(HOUSE.door)) }
}
