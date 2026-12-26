import { describe, expect, it } from 'vitest'
import {
  alongPath, CAMP, DEER_TRAILS, FORD, GAP_WALK, heightAt, herdsmenWorld, HOUSE, inTallGrass, MEN_LINES, PATH, PATH_LENGTH, pathProgress, plants, RING, rocks,
  SENA_WALKS, SIGNS, SPLIT_ROCK, streamX,
} from '../../src/sim/herdsmen/world'
import { distance, distanceToLine, lerp } from '../../src/sim/math'
import type { Point } from '../../src/sim/world'

const points = (from: Point, to: Point) => Array.from({ length: 101 }, (_, i) => ({ x: lerp(from.x, to.x, i / 100), z: lerp(from.z, to.z, i / 100) }))
const blockedBy = (p: Point) => herdsmenWorld.obstacles.find(o => distance(p.x, p.z, o.x, o.z) < o.radius + 0.3)

describe('the place of chapter 2', () => {
  it('has a stream that can be waded everywhere, and a river that cannot', () => {
    for (let z = -26; z <= 30; z++) {
      expect(heightAt(streamX(z), z)).toBeLessThan(0)
      expect(heightAt(streamX(z), z)).toBeGreaterThan(-0.5)
    }
    expect(heightAt(FORD.x, FORD.z)).toBeGreaterThan(-0.2)
    expect(heightAt(10, 40)).toBeLessThan(-2)
    for (let x = -60; x <= 70; x += 2) expect(heightAt(x, 30)).toBeGreaterThan(-0.5)
  })

  it('leaves every walk free: the path, the men, and Sena', () => {
    const walks = [
      ...PATH.slice(1).map((to, i) => points(PATH[i]!, to)), ...MEN_LINES.map(z => points({ x: -34, z }, { x: 52, z })),
      points({ x: GAP_WALK.x, z: GAP_WALK.from }, { x: GAP_WALK.x, z: GAP_WALK.to }), ...Object.values(SENA_WALKS).map(w => points(w.from, w.to)),
    ]
    for (const p of walks.flat()) expect({ p, blockedBy: blockedBy(p) }).toEqual({ p, blockedBy: undefined })
  })

  it('has a way through the split rock, inside tall grass', () => {
    expect(points({ x: 4, z: 20 }, { x: 12, z: 20 }).some(blockedBy)).toBe(false)
    expect(blockedBy({ x: 8, z: 18 })).toBeDefined()
    expect(inTallGrass(SPLIT_ROCK.x, SPLIT_ROCK.z)).toBe(true)
  })

  it('has deer tracks close enough to find one from the other, and a deer that rests in tall grass', () => {
    let last = DEER_TRAILS[0]!.tracks[0]!
    expect(DEER_TRAILS.map(t => t.tracks.length)).toEqual([6, 3, 3])
    for (const { tracks, rest } of DEER_TRAILS) {
      for (const track of tracks) { expect(distance(track.x, track.z, last.x, last.z)).toBeLessThanOrEqual(9); expect(blockedBy(track)).toBeUndefined(); last = track }
      expect(inTallGrass(rest.x, rest.z)).toBe(true)
      last = rest
    }
  })

  it('has its signs within 8 m of the path', () => {
    for (const sign of Object.values(SIGNS)) { expect(distanceToLine(sign.x, sign.z, PATH)).toBeLessThan(8); expect(blockedBy(sign)).toBeUndefined() }
  })

  it('knows how far along the path somebody is', () => {
    expect(pathProgress(HOUSE.door)).toBeCloseTo(0)
    expect(pathProgress(CAMP)).toBeCloseTo(PATH_LENGTH)
    const p = alongPath(40)
    expect(pathProgress(p)).toBeCloseTo(40)
    expect(pathProgress({ x: p.x, z: p.z + 1 })).toBeCloseTo(40, 0)
  })

  it('has a forest round an open pasture', () => {
    expect(plants.length).toBeGreaterThan(200)
    expect(rocks.length).toBeGreaterThan(50)
    for (const walk of Object.values(SENA_WALKS)) expect(distance(walk.to.x, walk.to.z, CAMP.x, CAMP.z)).toBeLessThan(RING + 0.2)
  })
})
