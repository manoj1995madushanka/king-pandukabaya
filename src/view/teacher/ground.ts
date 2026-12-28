import type * as THREE from 'three'
import { distanceToLine } from '../../sim/math'
import { BUTTS, CART, FIELDS, FOOT, GATE, heightAt, HOUSES, PANDULAS_HOUSE, plants, PRACTICE, ROAD, rocks, SLOPE, SPEAKERS, TALL_GRASS, tankDistance } from '../../sim/teacher/world'
import type { Point } from '../../sim/world'
import { makeGround } from '../ground'
import { pigment } from '../paint'
import { clamp, distanceTo, lerp, smoothstep } from '../util'

/** So wide to the north that the tank is not seen a second time in the mirror. */
const PAINTED = { centre: { x: 20, z: -16 }, halfX: 118, halfZ: 80 }

/** From the road to whoever speaks for the village. */
export const PATHS: readonly (readonly Point[])[] = [
  [{ x: -31, z: 2 }, { x: -25, z: -8 }, SPEAKERS.tank, { x: -18.6, z: -39 }], [{ x: 38, z: 4 }, { x: 45, z: -8 }, SPEAKERS.forest, { x: 53, z: -29.5 }],
  [{ x: 1, z: 0 }, { x: 5, z: 14 }, SPEAKERS.rice, CART, { x: 31, z: 38 }],
]
export const trackDistance = (x: number, z: number) => Math.min(distanceToLine(x, z, ROAD) - 0.7, distanceToLine(x, z, SLOPE) - 0.2, ...PATHS.map(p => distanceToLine(x, z, p)))
export const yardDistance = (x: number, z: number) =>
  Math.min(...HOUSES.map(h => distanceTo(x, z, h)), distanceTo(x, z, PANDULAS_HOUSE) - 1, distanceTo(x, z, PRACTICE) + 0.6, distanceTo(x, z, BUTTS) + 2, ...Object.values(SPEAKERS).map(s => distanceTo(x, z, s) + 1.6), distanceTo(x, z, CART) + 1)
/** Below 1 inside a patch of tall grass. */
export const grassEdge = (x: number, z: number) => Math.min(...TALL_GRASS.map(g => Math.hypot((x - g.x) / g.a, (z - g.z) / g.b)))
/** Inside a field, and how far from its nearest side. Below 0 outside. Six fields lie beside each other, with low walls of earth between them. */
export function fieldDepth(x: number, z: number): number {
  const u = (x - FIELDS.x + FIELDS.halfX) / (FIELDS.halfX * 2 / 3), w = (z - FIELDS.z + FIELDS.halfZ) / FIELDS.halfZ
  if (u < 0 || u > 3 || w < 0 || w > 2) return -Math.max(Math.abs(x - FIELDS.x) - FIELDS.halfX, Math.abs(z - FIELDS.z) - FIELDS.halfZ)
  return Math.min(Math.min(u % 1, 1 - (u % 1)) * FIELDS.halfX * 2 / 3, Math.min(w % 1, 1 - (w % 1)) * FIELDS.halfZ) - 0.32
}
/** From 0 in the open to 1 deep in the forest. */
export const forest = (x: number, z: number) => smoothstep(52, 64, x) * smoothstep(-24, -34, z)

/** Land at the end of a dry year: yellow grass, red earth on the road, dark leaves in the forest, bare stone on the mountain. */
export const makeRoadGround = (rich: boolean): THREE.Mesh => makeGround({
  heightAt, seed: 37, strokes: rich ? 48000 : 29000, pixelsX: rich ? 3072 : 2048, under: 0xa09a4c, shadows: { plants, rocks },
  land: { centre: { x: 24, z: -6 }, halfX: 190, halfZ: 118, cellsX: rich ? 330 : 240, cellsZ: rich ? 200 : 150 },
  painted: PAINTED,
  place(i, random) {
    // Every fourth stroke goes along the road, where he is most of the time.
    if (i % 4) return { x: PAINTED.centre.x + (random() * 2 - 1) * PAINTED.halfX, z: PAINTED.centre.z + (random() * 2 - 1) * PAINTED.halfZ }
    const x = lerp(-90, 130, random())
    return { x, z: (random() * 2 - 1) * 9 + 2 }
  },
  along(x, z) {
    if (distanceToLine(x, z, ROAD) < 2.4) return x < 0 && x > GATE.x ? -0.1 : 0.03
    return tankDistance(x, z) < 1.2 || fieldDepth(x, z) > -0.6 ? 0 : null
  },
  colour(x, z, mix, other) {
    const d = tankDistance(x, z)
    if (d < 1) return void mix.set(pigment.sand).lerp(other.set(0x3d6b52), smoothstep(1, 0.6, d))
    const patch = Math.sin(x * 0.13 + 1) * Math.cos(z * 0.19) + Math.sin(x * 0.05 - z * 0.11)
    mix.set(patch > 0.2 ? 0xb8a452 : 0xa39c4a).lerp(other.set(0x7f8f42), clamp(-patch * 0.45, 0, 0.75))
    mix.lerp(other.set(0x66702f), forest(x, z) * 0.85)
    mix.lerp(other.set(0x6d7f3a), Math.max(smoothstep(-64, -76, z), smoothstep(50, 62, z)) * 0.8)
    // The mountain is stone, with moss in long bands.
    mix.lerp(other.set(Math.sin(x * 0.5 + Math.sin(z * 0.3) * 1.4) > 0.35 ? 0x7f8347 : 0xa8916a), smoothstep(97, 110, x) * 0.85)
    mix.lerp(other.set(0x8a7434), smoothstep(1.04, 0.94, grassEdge(x, z)) * 0.85)
    mix.lerp(other.set(pigment.sand), smoothstep(1.18, 1.02, d))
    const field = fieldDepth(x, z)
    if (field > -0.9) mix.set(field > 0 ? 0xb99663 : 0x8d6d3c)
    // Bare earth where the last fight will be, and in the yards.
    mix.lerp(other.set(0xbd9455), smoothstep(12.5, 8, distanceTo(x, z, FOOT)) * 0.7)
    mix.lerp(other.set(0xc58b4c), Math.max(smoothstep(1.9, 0.7, trackDistance(x, z)), smoothstep(7, 4.2, yardDistance(x, z))))
  },
})
