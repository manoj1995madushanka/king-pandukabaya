import { describe, expect, it } from 'vitest'
import { distance, distanceToLine } from '../../src/sim/math'
import { FRIEND_SPOTS, heightAt, OPENING, PATH, plants, PODS, pondDistance, ringPoint, ROAD, rocks, TREE } from '../../src/sim/pond/world'

describe('the place', () => {
  it('has a pond that gets deeper towards the middle', () => {
    expect(heightAt(0, 0)).toBeLessThan(-4)
    expect(heightAt(TREE.x, TREE.z)).toBeLessThan(-1.9)
    expect(heightAt(30, 0)).toBeGreaterThan(0)
    const depths = PODS.map(p => heightAt(p.x, p.z))
    expect(depths).toEqual([...depths].sort((a, b) => b - a))
  })
  it('puts the ring where it says', () => {
    for (let a = 0; a < 6; a += 0.7) { const p = ringPoint(a, 1.2); expect(pondDistance(p.x, p.z)).toBeCloseTo(1.2, 5) }
  })
  it('keeps the opening in deep water, outside the trunk', () => {
    expect(heightAt(OPENING.x, OPENING.z)).toBeLessThan(-1.8)
    expect(distance(OPENING.x, OPENING.z, TREE.x, TREE.z)).toBeGreaterThan(TREE.outer + 0.3)
  })
  it('has friends on dry land and clear paths', () => {
    for (const f of FRIEND_SPOTS) expect(heightAt(f.x, f.z)).toBeGreaterThan(-0.3)
    for (const thing of [...plants, ...rocks]) {
      expect(distanceToLine(thing.x, thing.z, PATH)).toBeGreaterThan(2)
      expect(distanceToLine(thing.x, thing.z, ROAD)).toBeGreaterThan(2)
      expect(pondDistance(thing.x, thing.z)).toBeGreaterThan(1.4)
    }
    expect(plants.length).toBeGreaterThan(250)
  })
})
