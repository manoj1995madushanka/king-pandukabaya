import { distance, turnTowards } from './math'
import type { Player } from './player'
import type { Point } from './world'

/** Somebody who is not the player. */
export interface Walker extends Point { heading: number; moving: boolean }

/** Where somebody has just been, the newest place first. Whoever follows him walks here. */
export type Trail = Point[]

export function leaveTrail(trail: Trail, { x, z }: Point) {
  const last = trail[0]
  if (last && distance(last.x, last.z, x, z) <= 0.25) return
  trail.unshift({ x, z })
  trail.length = Math.min(trail.length, 14)
}

/** Walks where `leader` has walked, some metres behind him. */
export function follow(w: Walker, leader: Player, trail: Trail, behind: number, dt: number) {
  const speed = Math.max(Math.hypot(leader.vx, leader.vz), 1.2) * 1.15
  if (distance(w.x, w.z, leader.x, leader.z) <= behind) { w.moving = false; return }
  // The newest place on his trail that is at least this far from him.
  const to = trail.find(t => distance(t.x, t.z, leader.x, leader.z) >= behind) ?? trail[trail.length - 1]!
  walk(w, to, speed, dt)
}

/** Walks straight towards a point. Returns true on arrival. */
export function walk(w: Walker, to: Point, speed: number, dt: number): boolean {
  const d = distance(w.x, w.z, to.x, to.z)
  w.moving = d > 0.15
  if (!w.moving) return true
  const step = Math.min(d, speed * dt)
  w.heading = turnTowards(w.heading, Math.atan2(to.x - w.x, to.z - w.z), dt * 8)
  w.x += ((to.x - w.x) / d) * step
  w.z += ((to.z - w.z) / d) * step
  return false
}
