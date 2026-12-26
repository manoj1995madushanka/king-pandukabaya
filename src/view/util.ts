import type { Point } from '../sim/world'
import { distance } from '../sim/math'
export { approach, clamp, distance, lerp, seededRandom, smoothstep, turnTowards } from '../sim/math'
export const distanceTo = (x: number, z: number, p: Point) => distance(x, z, p.x, p.z)
