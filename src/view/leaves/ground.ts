import type * as THREE from 'three'
import { distanceToLine } from '../../sim/math'
import { BANYAN, CAMP_FIRES, DRAWINGS, EDGE, GROUPS, heightAt, isMud, isRipe, PALI, plants, RED_FIELD, RIPE_FIELDS, ROAD, rocks, WET_FIELDS } from '../../sim/leaves/world'
import { makeGround } from '../ground'
import { pigment } from '../paint'
import { clamp, distanceTo, lerp, smoothstep } from '../util'

const PAINTED = { centre: { x: 6, z: 1 }, halfX: 118, halfZ: 80 }

export const roadDistance = (x: number, z: number) => distanceToLine(x, z, ROAD) + 0.35 * Math.sin(x * 0.5) * Math.sin(x * 0.17 + 1)
/** How far inside the red field, in metres. Below 0 outside. */
export const redDepth = (x: number, z: number) => Math.min(RED_FIELD.halfX - Math.abs(x - RED_FIELD.x), RED_FIELD.halfZ - Math.abs(z - RED_FIELD.z)) + 0.9 * Math.sin(x * 0.3 + z * 0.7) * Math.sin(z * 0.23)
/** Where many feet have been. */
export const trodden = (x: number, z: number) => Math.min(...CAMP_FIRES.map(f => distanceTo(x, z, f)), ...GROUPS.map(g => distanceTo(x, z, g) + 1.6), distanceTo(x, z, PALI) + 0.5, ...DRAWINGS.map(d => distanceTo(x, z, d) + 2.6))
/** The land round the wet fields. */
const isWetLand = (x: number, z: number) => x > -37 && x < 7 && z > -18 && z < 26

/** Low walls of earth between the harvested fields. They do not run quite straight. Metres to the nearest one. */
export function wallDistance(x: number, z: number): number {
  const u = x + 1.6 * Math.sin(z * 0.11) + 200, w = z + 1.3 * Math.sin(x * 0.09 + 1) + 200, off = (size: number, at: number) => { const t = at % size; return Math.min(t, size - t) }
  return Math.min(off(21, u), off(15, w + 7 * (Math.floor(u / 21) % 2)))
}
/** Whether rice was cut here. */
export const isCut = (x: number, z: number) => x > EDGE.west - 30 && x < 94 && z > -58 && z < 62 && !isMud(x, z) && !isRipe(x, z) && roadDistance(x, z) > 2.2 && trodden(x, z) > 4.6 && distanceTo(x, z, BANYAN) > 9 && (redDepth(x, z) > 0.5 || (!isWetLand(x, z) && wallDistance(x, z) > 0.8))

const inside = (fields: typeof WET_FIELDS, x: number, z: number) => Math.max(...fields.map(f => Math.min(f.halfX - Math.abs(x - f.x), f.halfZ - Math.abs(z - f.z))))

/** Harvest land: gold where the rice was cut, grey brown where it stands in mud, and a field of red earth in the east. */
export const makeHarvestGround = (rich: boolean): THREE.Mesh => makeGround({
  heightAt, seed: 41, strokes: rich ? 56000 : 32000, pixelsX: rich ? 3072 : 2048, under: 0xb99c50, shadows: { plants, rocks },
  land: { centre: { x: 6, z: -4 }, halfX: 190, halfZ: 120, cellsX: rich ? 330 : 240, cellsZ: rich ? 220 : 160 },
  painted: PAINTED,
  place(i, random) {
    if (i % 4) return { x: PAINTED.centre.x + (random() * 2 - 1) * PAINTED.halfX, z: PAINTED.centre.z + (random() * 2 - 1) * PAINTED.halfZ }
    // Every fourth stroke goes where he walks.
    return { x: lerp(EDGE.west, 98, random()), z: (random() * 2 - 1) * 22 + 2 }
  },
  along(x, z) {
    if (roadDistance(x, z) < 2) return -0.03
    return isCut(x, z) || isWetLand(x, z) ? (wallDistance(x, z) < 0.8 && redDepth(x, z) < 0 && !isWetLand(x, z) ? null : 0) : null
  },
  colour(x, z, mix, other) {
    const h = heightAt(x, z), red = redDepth(x, z), patch = Math.sin(x * 0.11 + 1) * Math.cos(z * 0.17) + Math.sin(x * 0.045 - z * 0.09)
    if (x > 90 && h < 0.45) return void mix.set(pigment.sand).lerp(other.set(0x3d6b52), smoothstep(0.1, -0.8, h))
    // Rows of straw that the knives have left.
    const row = 0.5 + 0.5 * Math.sin(z * 7.4 + 0.5 * Math.sin(x * 0.3))
    mix.set(patch > 0.15 ? 0xcfae5e : 0xbf9f52).lerp(other.set(0x9c8f45), clamp(-patch * 0.4, 0, 0.6))
    if (isCut(x, z)) mix.lerp(other.set(row > 0.5 ? 0xe2c272 : 0x9a7a3e), 0.42)
    mix.lerp(other.set(0x8b9446), smoothstep(1.1, 0.4, wallDistance(x, z)) * 0.8)
    mix.lerp(other.set(0x6d7f3a), Math.max(smoothstep(-60, -74, z), smoothstep(58, 70, z)) * 0.85)
    if (isRipe(x, z)) mix.set(0xa8863a)
    // Under the great tree it is dark and cool.
    mix.lerp(other.set(0x7d7040), smoothstep(10, 6, distanceTo(x, z, BANYAN)) * 0.75)
    if (isWetLand(x, z)) mix.set(patch > 0 ? 0xa79648 : 0x8f8d40)
    const mud = inside(WET_FIELDS, x, z)
    if (mud > -0.5) mix.set(mud > 0 ? 0x6d5637 : 0x7e6a3c)
    // Red earth, with straw between.
    mix.lerp(other.set(row > 0.62 ? 0xc98d4a : Math.sin(x * 0.21 + z * 0.13) > 0.2 ? 0xa84a2a : 0xb5532f), smoothstep(-1, 1.5, red))
    mix.lerp(other.set(red > 0 ? 0xb8653a : 0xc59a5a), Math.max(smoothstep(2.1, 0.8, roadDistance(x, z)) * (red > 6 ? 0.55 : 1), smoothstep(4.6, 2.6, trodden(x, z))))
  },
})

/** Somewhere in one of these fields. */
export function somewhereIn(fields: readonly { x: number; z: number; halfX: number; halfZ: number }[], random: () => number) {
  const f = fields[Math.floor(random() * fields.length)]!
  return { x: f.x + (random() * 2 - 1) * f.halfX, z: f.z + (random() * 2 - 1) * f.halfZ }
}
export const ripePatches = RIPE_FIELDS.map(f => ({ x: f.x, z: f.z, a: f.halfX, b: f.halfZ }))
