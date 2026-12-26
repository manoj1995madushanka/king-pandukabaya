import type * as THREE from 'three'
import { distanceToLine } from '../../sim/math'
import { CAMP, FIREPLACE, heightAt, HOUSE, PATH, plants, rocks, streamX, TALL_GRASS, VILLAGE } from '../../sim/herdsmen/world'
import { makeGround } from '../ground'
import { pigment } from '../paint'
import { clamp, distanceTo, smoothstep } from '../util'

const PAINTED = { centre: { x: 6, z: 6 }, halfX: 76, halfZ: 42 }
const yard = (x: number, z: number) => Math.min(distanceTo(x, z, HOUSE), ...VILLAGE.map(v => distanceTo(x, z, v) + 2), distanceTo(x, z, CAMP), distanceTo(x, z, FIREPLACE) + 2)
/** Below 1 inside a patch of tall grass. */
export const grassEdge = (x: number, z: number) => Math.min(...TALL_GRASS.map(g => Math.hypot((x - g.x) / g.a, (z - g.z) / g.b)))

/** Dry pasture, the path of the cattle, the stream and the river. */
export const makePastureGround = (): THREE.Mesh => makeGround({
  heightAt, seed: 23, strokes: 24000, pixelsX: 2048, under: 0x9a9446, shadows: { plants, rocks },
  land: { centre: { x: 6, z: 4 }, halfX: 132, halfZ: 86, cellsX: 250, cellsZ: 170 },
  painted: PAINTED,
  place(_, random) { return { x: PAINTED.centre.x + (random() * 2 - 1) * PAINTED.halfX, z: PAINTED.centre.z + (random() * 2 - 1) * PAINTED.halfZ } },
  along(x, z) {
    if (Math.abs(x - streamX(z)) < 3.5 && z < 31) return Math.PI / 2
    return z > 29 ? 0 : null
  },
  colour(x, z, mix, other) {
    const h = heightAt(x, z)
    if (h < 0) return void mix.set(pigment.sand).lerp(other.set(0x3d6b52), smoothstep(-0.05, -0.7, h) * 0.8 + 0.2)
    const patch = Math.sin(x * 0.17 + 1) * Math.cos(z * 0.21) + Math.sin(x * 0.06 + z * 0.1)
    mix.set(patch > 0.25 ? 0xb0a551 : 0x9a9d49).lerp(other.set(0x6f8b3f), clamp(-patch * 0.45, 0, 0.7))
    // Stones on the ridge, straw under the tall grass, sand beside the water.
    mix.lerp(other.set(0x9b8a68), smoothstep(-23, -30, z) * 0.75)
    mix.lerp(other.set(0x8a7434), smoothstep(1.04, 0.94, grassEdge(x, z)) * 0.85)
    mix.lerp(other.set(pigment.sand), smoothstep(0.42, 0.12, h))
    mix.lerp(other.set(pigment.ochre), Math.max(smoothstep(2.3, 1, distanceToLine(x, z, PATH)), smoothstep(7, 4.2, yard(x, z))))
  },
})
