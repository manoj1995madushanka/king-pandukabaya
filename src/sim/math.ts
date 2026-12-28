import type { Point } from './world'

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smoothstep = (from: number, to: number, v: number) => {
  const t = clamp((v - from) / (to - from), 0, 1)
  return t * t * (3 - 2 * t)
}
export const distance = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz)

export function distanceToLine(x: number, z: number, line: readonly Point[]): number {
  let best = Infinity
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!, b = line[i]!
    const dx = b.x - a.x, dz = b.z - a.z
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1)
    best = Math.min(best, distance(x, z, a.x + dx * t, a.z + dz * t))
  }
  return best
}

/** Moves `from` towards `to` by at most `step`. */
export const approach = (from: number, to: number, step: number) =>
  from < to ? Math.min(to, from + step) : Math.max(to, from - step)

/** Turns an angle towards another the short way round. */
export const turnTowards = (from: number, to: number, step: number) => {
  const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return from + clamp(diff, -step, step)
}

/** Small repeatable random number generator, so the forest is the same every time. */
export const seededRandom = (seed: number) => {
  const state = { seed }
  return () => roll(state)
}

/** The next random number from 0 to 1, for something that keeps its own seed and can be saved. */
export function roll(state: { seed: number }): number {
  const seed = (state.seed = (state.seed + 0x6d2b79f5) | 0)
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** How far apart two directions are, from 0 to π. */
export const angleBetween = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
