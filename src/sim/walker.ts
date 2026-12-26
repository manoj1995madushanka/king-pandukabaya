import { distance, turnTowards } from './math'
import type { Point } from './world'

/** Somebody who is not the player. */
export interface Walker extends Point { heading: number; moving: boolean }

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
