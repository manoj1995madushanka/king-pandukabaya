import type * as THREE from 'three'
import { distanceToLine } from '../../sim/math'
import { heightAt, HOUSE, PATH, plants, pondDistance, ROAD, rocks, VILLAGE } from '../../sim/pond/world'
import { makeGround } from '../ground'
import { pigment } from '../paint'
import { clamp, distanceTo, smoothstep } from '../util'

const HALF = 66, HERE = { x: 0, z: 0 }
const yard = (x: number, z: number) => Math.min(distanceTo(x, z, HOUSE), ...VILLAGE.map(v => distanceTo(x, z, v) + 2))

/** The bank of the pond, the paths and the yards. */
export const makePondGround = (): THREE.Mesh => makeGround({
  heightAt, seed: 9, strokes: 26000, pixelsX: 2048, under: pigment.moss, shadows: { plants, rocks },
  land: { centre: HERE, halfX: 106, halfZ: 106, cellsX: 190, cellsZ: 190 },
  painted: { centre: HERE, halfX: HALF, halfZ: HALF },
  // Every third stroke goes near the pond, so that it gets the finest detail.
  place(i, random) { const near = i % 3 === 0; return { x: (random() * 2 - 1) * (near ? 26 : HALF), z: (random() * 2 - 1) * (near ? 22 : HALF) } },
  along: (x, z) => (pondDistance(x, z) < 1.25 ? Math.atan2(z, x) + Math.PI / 2 : null),
  colour(x, z, mix, other) {
    const d = pondDistance(x, z), track = Math.min(distanceToLine(x, z, PATH), distanceToLine(x, z, ROAD) - 0.4)
    if (d < 1) return void mix.set(pigment.sand).lerp(other.set(0x3d6b52), smoothstep(1, 0.45, d))
    const patch = Math.sin(x * 0.21 + 2) * Math.cos(z * 0.17) + Math.sin(x * 0.07 - z * 0.09)
    mix.set(patch > 0.2 ? 0x93994a : pigment.moss).lerp(other.set(pigment.leaf), clamp(-patch * 0.4, 0, 0.6))
    mix.lerp(other.set(0x55692f), smoothstep(30, 56, Math.hypot(x, z)))
    mix.lerp(other.set(pigment.sand), smoothstep(1.28, 1.02, d))
    mix.lerp(other.set(pigment.ochre), Math.max(smoothstep(2.4, 1.1, track), smoothstep(7.5, 4.5, yard(x, z))))
  },
})
