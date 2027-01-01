import { describe, expect, it } from 'vitest'
import { distance, distanceToLine, lerp } from '../../src/sim/math'
import {
  BANYAN, BOAT, CANDA_FIELD, CANDA_SITS, COME_FROM, DRAWINGS, EDGE, FATHER, FATHER_COMES, FIELD_BACK, FIELD_STAND, GOLDEN_LEAF, GROUPS, heightAt, HIS_PLACE, isMud, isRipe, LEAVES, PALI, PALI_DRAWS,
  PALI_SHORE, placeOn, PLANTED, plants, RED_FIELD, RIPE_FIELDS, ROAD, SHORE_START, SOLDIERS, STAND, STAND_BACK, START, STRAW, WAGON, WAGON_LATER, WET_FIELDS,
} from '../../src/sim/leaves/world'
import type { Point } from '../../src/sim/world'

const points = (line: readonly Point[]) => line.slice(1).flatMap((to, n) => Array.from({ length: 81 }, (_, i) => ({ x: lerp(line[n]!.x, to.x, i / 80), z: lerp(line[n]!.z, to.z, i / 80) })))
const blockedBy = (day: 'first' | 'later', p: Point, room = 0.3) => placeOn(day).obstacles.find(o => distance(p.x, p.z, o.x, o.z) < o.radius + room)

describe('the place of chapter 4', () => {
  it('leaves the road free, and everywhere else that people walk', () => {
    for (const p of [ROAD, [START, PALI], [STAND_BACK, STAND, SOLDIERS.east], [SOLDIERS.north, { x: -15, z: 4 }]].flatMap(points)) expect({ p, blockedBy: blockedBy('first', p) }).toEqual({ p, blockedBy: undefined })
    for (const p of [[FIELD_STAND, SHORE_START, PALI_SHORE, BOAT], [FATHER_COMES, FATHER], [CANDA_FIELD, FIELD_STAND]].flatMap(points)) expect({ p, blockedBy: blockedBy('later', p) }).toEqual({ p, blockedBy: undefined })
  })

  it('leaves room for everybody who stands or sits somewhere', () => {
    const early = [START, PALI, ...LEAVES, ...GROUPS, PALI_DRAWS, ...DRAWINGS, CANDA_SITS, GOLDEN_LEAF, HIS_PLACE, STAND, STAND_BACK, ...Object.values(SOLDIERS)]
    for (const p of early) { expect({ p, blockedBy: blockedBy('first', p) }).toEqual({ p, blockedBy: undefined }); expect(heightAt(p.x, p.z)).toBeGreaterThan(0.2) }
    for (const p of [FIELD_STAND, FIELD_BACK, CANDA_FIELD, FATHER, FATHER_COMES, SHORE_START, PALI_SHORE, ...COME_FROM, ...PLANTED]) { expect({ p, blockedBy: blockedBy('later', p) }).toEqual({ p, blockedBy: undefined }); expect(heightAt(p.x, p.z)).toBeGreaterThan(0) }
  })

  it('has an open red field, as flat as a table, with straw that burns only at its edge', () => {
    for (let x = 5; x <= 91; x += 2) for (let z = -35; z <= 35; z += 2) expect(Math.abs(heightAt(x, z) - 0.5)).toBeLessThan(0.02)
    for (const p of plants) expect(Math.abs(p.x - RED_FIELD.x) > RED_FIELD.halfX + 5 || Math.abs(p.z - RED_FIELD.z) > RED_FIELD.halfZ + 5).toBe(true)
    for (const o of STRAW) for (const p of [...COME_FROM, FIELD_STAND]) expect(distance(o.x, o.z, p.x, p.z)).toBeGreaterThan(8)
  })

  it('puts the brothers so far apart that the way between them costs time', () => {
    for (const a of COME_FROM) for (const b of COME_FROM) if (a !== b) expect(distance(a.x, a.z, b.x, b.z)).toBeGreaterThan(25)
  })

  it('has wet fields with dry banks between them', () => {
    for (const f of WET_FIELDS) { expect(isMud(f.x, f.z)).toBe(true); expect(heightAt(f.x, f.z)).toBeLessThan(0); expect(heightAt(f.x, f.z)).toBeGreaterThan(-0.3) }
    for (const p of points([{ x: -15, z: -18 }, { x: -15, z: 24 }])) { expect(isMud(p.x, p.z)).toBe(false); expect(heightAt(p.x, p.z)).toBeCloseTo(0.5, 1) }
    expect(isMud(STAND.x, STAND.z)).toBe(false)
  })

  it('has a river that nobody walks into, and a boat at its edge', () => {
    expect(heightAt(112, 5)).toBeLessThan(-2)
    for (const p of [{ x: 200, z: 5 }, { x: 105, z: 200 }, { x: -300, z: -300 }]) { placeOn('later').keepInside(p); expect(heightAt(p.x, p.z)).toBeGreaterThan(-0.5); expect(p.z).toBeLessThanOrEqual(EDGE.south) }
    expect(distance(BOAT.x, BOAT.z, EDGE.east, BOAT.z)).toBeLessThan(3)
  })

  it('has ripe fields, and nothing that matters stands in them', () => {
    const places = [START, PALI, ...LEAVES, ...GROUPS, PALI_DRAWS, ...DRAWINGS, CANDA_SITS, GOLDEN_LEAF, HIS_PLACE, STAND, STAND_BACK, ...Object.values(SOLDIERS)]
    for (const p of [...places, ...points(ROAD)]) expect(isRipe(p.x, p.z)).toBe(false)
    for (const f of RIPE_FIELDS) expect(isRipe(f.x, f.z) && !isMud(f.x, f.z)).toBe(true)
  })

  it('is wide open land, where he cannot hide', () => {
    const inside = plants.filter(p => p.x > EDGE.west && p.x < EDGE.east && p.z > EDGE.north && p.z < EDGE.south)
    expect(inside.length).toBeLessThan(25)
    expect(placeOn('first').inTallGrass(0, 0)).toBe(false)
    for (const p of plants) expect(distanceToLine(p.x, p.z, ROAD)).toBeGreaterThan(3)
    expect(distance(BANYAN.x, BANYAN.z, WAGON.x, WAGON.z)).toBeLessThan(12)
    expect(distance(WAGON_LATER.x, WAGON_LATER.z, FIELD_STAND.x, FIELD_STAND.z)).toBeLessThan(12)
  })
})
