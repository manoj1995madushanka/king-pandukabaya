import { describe, expect, it } from 'vitest'
import { distance, distanceToLine, lerp } from '../../src/sim/math'
import {
  BANK, BUTTS, CART, CHUTI, EDGE, FENCE, FIELDS, FIRES, FOOT, FOOT_ROOM, GATE, HOUSES, heightAt, inTallGrass, MOUTH, PANDULA, plants, POTS, PRACTICE, RICE_POSTS, ROAD, rocks,
  SLOPE, SPEAKERS, STONES, swingAt, TANK, tankDistance, teacherWorld, TRACKS, villageAt, VILLAGES, WAKES, WALKS,
} from '../../src/sim/teacher/world'
import type { Point } from '../../src/sim/world'

const points = (line: readonly Point[]) => line.slice(1).flatMap((to, n) => Array.from({ length: 81 }, (_, i) => ({ x: lerp(line[n]!.x, to.x, i / 80), z: lerp(line[n]!.z, to.z, i / 80) })))
const blockedBy = (p: Point, room = 0.3) => teacherWorld.obstacles.find(o => distance(p.x, p.z, o.x, o.z) < o.radius + room)

describe('the place of chapter 3', () => {
  it('leaves every walk free: the road, the way up, and the men', () => {
    for (const p of [ROAD, ...Object.values(WALKS), [SLOPE[0]!, FOOT]].flatMap(points)) expect({ p, blockedBy: blockedBy(p) }).toEqual({ p, blockedBy: undefined })
    for (const p of points(SLOPE)) expect(blockedBy(p)).toBeUndefined()
  })

  it('leaves room for everybody who stands somewhere', () => {
    const spots = [PANDULA, GATE, PRACTICE, BUTTS, FOOT, CHUTI, ...Object.values(SPEAKERS), ...Object.values(WAKES), ...Object.values(RICE_POSTS), ...TRACKS]
    for (const p of spots) { expect({ p, blockedBy: blockedBy(p) }).toEqual({ p, blockedBy: undefined }); expect(heightAt(p.x, p.z)).toBeGreaterThan(0.2) }
  })

  it('has open ground for the last fight', () => {
    for (const o of teacherWorld.obstacles) expect(distance(o.x, o.z, FOOT.x, FOOT.z)).toBeGreaterThan(FOOT_ROOM)
  })

  it('has a fence round the yard, with one gate', () => {
    for (const p of FENCE.flatMap(points)) expect(blockedBy(p)).toBeDefined()
    for (let z = GATE.z - 2; z <= GATE.z + 2; z += 0.5) expect(blockedBy({ x: GATE.x, z })).toBeUndefined()
  })

  it('shows every pot from the place where he shoots', () => {
    const hidden = (to: Point) => points([BUTTS, to]).some(p => distance(p.x, p.z, to.x, to.z) > 1 && blockedBy(p, 0))
    for (const pot of [...POTS, swingAt(0), swingAt(1), swingAt(3)]) { expect(hidden(pot)).toBe(false); expect(distance(BUTTS.x, BUTTS.z, pot.x, pot.z)).toBeLessThan(30) }
  })

  it('has a tank that is deep enough to dive in, with its stones on the ground', () => {
    for (const stone of STONES) expect(heightAt(stone.x, stone.z)).toBeLessThan(-1.8)
    expect(heightAt(TANK.x, TANK.z)).toBeCloseTo(-TANK.depth)
    // The bank stands higher than the water, and the fields lie lower than the bank.
    for (let x = BANK.from + 3; x < BANK.to - 3; x += 2) expect(heightAt(x, BANK.z)).toBeGreaterThan(1.4)
    expect(heightAt(FIELDS.x, FIELDS.z)).toBeLessThan(0.6)
    expect(tankDistance(MOUTH.x, MOUTH.z)).toBeGreaterThan(0.9)
  })

  it('has small footprints close enough to find one from the other, and a girl at their end', () => {
    expect(distance(SPEAKERS.forest.x, SPEAKERS.forest.z, TRACKS[0]!.x, TRACKS[0]!.z)).toBeLessThan(10)
    ;[...TRACKS, CHUTI].reduce((a, b) => { expect(distance(a.x, a.z, b.x, b.z)).toBeLessThanOrEqual(9); return b })
  })

  it('knows whose ground it is', () => {
    for (const v of VILLAGES) { expect(villageAt(SPEAKERS[v])).toBe(v); expect(HOUSES.filter(h => h.village === v && villageAt(h) === v)).toHaveLength(3) }
    for (const p of points(ROAD)) expect(villageAt(p)).toBeNull()
    for (const p of [...STONES, MOUTH]) expect(villageAt(p)).toBe('tank')
    for (const p of [...TRACKS, CHUTI]) expect(villageAt(p)).toBe('forest')
    expect(villageAt(CART)).toBe('rice')
  })

  it('has tall grass beside the road, by the tank and in the forest', () => {
    const beside = (from: number, to: number) => { let covered = 0; for (let x = from; x < to; x++) if ([-12, -9, -7, 9, 11, 13].some(z => inTallGrass(x, z))) covered++; return covered / (to - from) }
    expect(beside(-52, 76)).toBeGreaterThan(0.6)
    expect(inTallGrass(-47, -45)).toBe(true)
    expect(TRACKS.filter(t => inTallGrass(t.x, t.z)).length).toBeGreaterThanOrEqual(2)
  })

  it('leads up the mountain on one way only, past the fires', () => {
    const wide = { x: 115, z: 40 }, up = SLOPE.map(p => heightAt(p.x, p.z))
    teacherWorld.keepInside(wide)
    expect(wide.z).toBeLessThanOrEqual(11)
    expect(up).toEqual([...up].sort((a, b) => a - b))
    for (const fire of FIRES) expect(distanceToLine(fire.x, fire.z, SLOPE)).toBeLessThan(7)
  })

  it('has trees and rocks, and nothing outside its edges can be touched', () => {
    expect(plants.length).toBeGreaterThan(300)
    expect(rocks.length).toBeGreaterThan(50)
    const p = { x: 999, z: -999 }
    teacherWorld.keepInside(p)
    expect(p.x).toBeLessThanOrEqual(EDGE.east)
  })
})
