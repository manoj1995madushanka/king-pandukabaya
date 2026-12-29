import { describe, expect, it, vi } from 'vitest'
import { DRAW, type Fight, type FightMoment, FOOTING, isOn, newFight, newFighter, rouse, scatter, stepFight } from '../src/sim/fight'
import { type Body, type Input, noInput, type Player } from '../src/sim/player'
import type { World } from '../src/sim/world'
import { FightingHand, type Skill, skills } from './fighter'

// Whole games are played here. A busy computer needs more than the usual five seconds.
vi.setConfig({ testTimeout: 30_000 })

const DT = 1 / 60
const body: Body = { radius: 0.3, low: 1.8, walk: 3, run: 6, wade: 2, swim: 2.4, swimFast: 3.1, dive: 2.8, breathSeconds: 20, refillSeconds: 3, swimDepth: 1.1, floatY: -1.2, headUnderY: -1.55 }
/** A flat, empty field, with one tree. */
const field: World = { heightAt: () => 0.5, obstacles: [{ x: -10, z: 10, radius: 0.5 }], keepInside: () => {}, hollow: null, inTallGrass: () => false, blocksView: [] }
const aba = (): Player => ({ x: 0, y: 0.5, z: 0, vx: 0, vz: 0, heading: 0, place: 'land', breath: 1, gasping: false })

/** Aba at 0, 0, looking along +z, and some men in front of him. */
class Arena {
  readonly fight: Fight
  readonly player = aba()
  readonly moments: FightMoment[] = []
  seconds = 0
  constructor(men: ReturnType<typeof newFighter>[], seed = 1, readonly dt = DT) {
    this.fight = { ...newFight(seed), sword: true, bow: true, men }
  }
  press(input: Partial<Input> = {}) { this.moments.push(...stepFight(this.fight, this.player, { ...noInput(), ...input }, body, field, this.dt)); this.seconds += this.dt }
  wait(seconds: number, input: Partial<Input> = {}) { for (let t = 0; t < seconds - 1e-9; t += this.dt) this.press(input) }
  until(done: () => boolean, input: Partial<Input> | (() => Partial<Input>) = {}, limit = 20) {
    for (let t = 0; t < limit; t += this.dt) { if (done()) return; this.press(typeof input === 'function' ? input() : input) }
    throw new Error(`Nothing happened for ${limit}s: ${JSON.stringify(this.fight)}`)
  }
  count(moment: FightMoment) { return this.moments.filter(m => m === moment).length }
}
const man = (z: number, x = 0, as: 'man' | 'leader' | 'captain' = 'man', band = 'one') => newFighter({ x, z }, Math.PI, band, 'sword', as)
/** One man who has noticed him, close by. */
const duel = (as?: 'man' | 'leader' | 'captain') => { const a = new Arena([man(2, 0, as)]); rouse(a.fight, 'one'); return a }

describe('a blow', () => {
  it.each([['man', 0.75], ['leader', 0.6]] as const)('of a %s can be seen coming for %s seconds', (as, seconds) => {
    const a = duel(as)
    a.until(() => a.count('lift') === 1)
    const from = a.seconds
    a.until(() => a.count('hit') === 1)
    expect(a.seconds - from).toBeCloseTo(seconds, 1)
    expect(a.fight.footing).toBe(FOOTING - 1)
  })

  it('is stopped by a guard, and leaves the man open for 1.1 seconds', () => {
    const a = duel()
    a.until(() => a.count('guard') === 1, { down: true })
    expect(a.fight).toMatchObject({ footing: FOOTING, stance: 'guard', men: [{ mode: 'open', courage: 2 }] })
    const from = a.seconds
    a.until(() => a.fight.men[0]!.mode !== 'open', { down: true })
    expect(a.seconds - from).toBeCloseTo(1.1, 1)
  })

  it('stopped at the last moment takes two courage', () => {
    const a = duel('leader'), [m] = a.fight.men
    a.until(() => m!.mode === 'lift' && m!.long - m!.time < 0.15)
    a.until(() => m!.mode !== 'lift', { down: true })
    expect(a.count('clean')).toBe(1)
    expect(m!.courage).toBe(2)
  })

  it('from behind is not stopped while somebody stands in front of him', () => {
    const a = new Arena([man(-2), man(3)])
    rouse(a.fight, 'one')
    a.wait(0.3, { down: true })
    Object.assign(a.fight.men[0]!, { mode: 'lift', time: 0, long: 0.75 })
    a.until(() => a.count('hit') + a.count('guard') + a.count('clean') === 1, { down: true })
    expect(a.count('hit')).toBe(1)
  })

  it('from behind is stopped when nobody else is there: he turns round', () => {
    const a = new Arena([man(-2)])
    rouse(a.fight, 'one')
    a.until(() => a.count('hit') + a.count('guard') + a.count('clean') === 1, { down: true })
    expect(a.count('guard')).toBe(1)
  })

  it('from behind comes from somebody in front instead, or takes one and a half times as long', () => {
    const both = new Arena([man(-2), man(2)]), alone = new Arena([man(-2)])
    for (const a of [both, alone]) { rouse(a.fight, 'one'); a.until(() => a.count('lift') === 1) }
    expect(both.fight.men.map(m => m.mode)).toEqual(['ready', 'lift'])
    expect(alone.fight.men[0]!.long).toBeCloseTo(0.75 * 1.5)
  })

  it('that hits nothing leaves the man open too', () => {
    const a = duel()
    a.until(() => a.count('lift') === 1)
    a.until(() => a.fight.men[0]!.mode === 'open', { moveZ: -1, run: true })
    expect(a.count('hit')).toBe(0)
  })

  it('costs footing that comes back after four seconds', () => {
    const a = duel()
    a.until(() => a.count('hit') === 1)
    scatter(a.fight, 'one')
    a.wait(3.8)
    expect(a.fight.footing).toBe(FOOTING - 1)
    a.wait(2)
    expect(a.fight.footing).toBe(FOOTING)
  })
})

describe('a strike', () => {
  it('on an open man takes one courage, and the last one makes him run', () => {
    const a = duel(), [m] = a.fight.men
    for (const left of [1, 0]) {
      a.until(() => m!.mode === 'open', { down: true })
      a.press({ act: true })
      a.wait(0.3)
      expect(m!.courage).toBe(left)
    }
    expect(m!.mode).toBe('flee')
    expect(a.count('over')).toBe(1)
    a.wait(8)
    expect(m!.mode).toBe('gone')
    expect(Math.hypot(m!.x, m!.z)).toBeGreaterThan(30)
  })

  it('on a man who is ready is turned aside, and he answers at once', () => {
    const a = duel(), [m] = a.fight.men
    a.press({ act: true })
    a.wait(0.25)
    expect(a.count('aside')).toBe(1)
    expect(m).toMatchObject({ mode: 'lift', long: 0.5, courage: 2 })
  })

  it('ends it at once when nobody has noticed him, but not for the captain', () => {
    const a = new Arena([man(3), man(20, 5), man(3, 30, 'man', 'two')])
    a.press({ act: true })
    a.wait(0.3)
    expect(a.fight.men.map(m => m.mode)).toEqual(['flee', 'ready', 'calm'])
    const captain = new Arena([man(3, 0, 'captain')])
    captain.press({ act: true })
    captain.wait(0.3)
    expect(captain.fight.men[0]).toMatchObject({ courage: 3, mode: 'back' })
  })
})

describe('an arrow', () => {
  const shoot = (a: Arena, aim: number) => { a.press({ act: true, hold: true, aim }); a.wait(DRAW, { hold: true, aim }); a.press({ aim }) }

  it('stops a man, takes one courage, and surprises him only once', () => {
    const a = new Arena([man(20)]), [m] = a.fight.men
    shoot(a, 0.04)
    a.until(() => a.count('thud') === 1)
    expect(m).toMatchObject({ mode: 'stopped', courage: 1, surprised: true })
    a.until(() => m!.mode === 'ready')
    shoot(a, 0)
    a.until(() => a.count('thud') === 2)
    expect(m!.courage).toBe(1)
  })

  it('needs a full draw, a good aim, and no tree in between', () => {
    const early = new Arena([man(20)])
    early.press({ act: true, hold: true })
    early.wait(DRAW * 0.8, { hold: true })
    early.press()
    expect(early.count('shot')).toBe(0)
    const wide = new Arena([man(20)])
    shoot(wide, 0.2)
    wide.wait(1)
    expect(wide.fight.men[0]!.mode).toBe('calm')
    const behindTree = new Arena([man(16, -16)])
    shoot(behindTree, -Math.PI / 4)
    behindTree.wait(1)
    expect(behindTree.fight.men[0]!.mode).toBe('calm')
  })

  it('breaks a pot', () => {
    const a = new Arena([])
    a.fight.pots = [{ x: 0, z: 15, broken: false }, { x: 5, z: 15, broken: false }]
    shoot(a, Math.atan2(5, 15))
    a.until(() => a.count('pot') === 1)
    expect(a.fight.pots.map(p => p.broken)).toEqual([false, true])
  })
})

describe('men', () => {
  it('attack one at a time, and two at a time when there are five of them', () => {
    const most = (n: number) => {
      const a = new Arena(Array.from({ length: n }, (_, i) => man(4, i * 1.5 - 2)))
      rouse(a.fight, 'one')
      let at = 0
      for (let t = 0; t < 40; t += DT) { a.fight.footing = FOOTING; a.press(); at = Math.max(at, a.fight.men.filter(m => m.mode === 'lift').length) }
      return at
    }
    expect([most(1), most(4), most(5)]).toEqual([1, 1, 2])
  })

  it('all run when their leader gives up', () => {
    const a = new Arena([man(2, 0, 'leader'), man(4, 2), man(4, -2), man(4, 30, 'man', 'two')])
    rouse(a.fight, 'one')
    a.fight.men[0]!.courage = 1
    a.until(() => a.fight.men[0]!.mode === 'flee', () => ({ down: true, act: a.fight.men[0]!.mode === 'open' }), 60)
    expect(a.fight.men.map(m => m.mode)).toEqual(['flee', 'flee', 'flee', 'calm'])
  })

  it('do not go on alone when three of them came', () => {
    const a = new Arena([man(3), man(30, 5), man(30, -5)])
    a.press({ act: true }); a.wait(0.3)
    expect(a.fight.men.map(m => m.mode)).toEqual(['flee', 'ready', 'ready'])
    a.fight.men[1]!.x = a.player.x; a.fight.men[1]!.z = a.player.z + 2; a.fight.men[1]!.mode = 'calm'
    a.wait(0.4); a.press({ act: true }); a.wait(0.3)
    expect(a.fight.men.map(m => m.mode)).toEqual(['flee', 'flee', 'flee'])
  })

  it('lose him when he is far away for four seconds', () => {
    const a = duel()
    a.until(() => a.count('lost') === 1, { moveZ: -1, run: true }, 40)
    expect(a.fight.men[0]!.mode).toBe('calm')
    expect(isOn(a.fight)).toBe(false)
  })

  it('keep the captain behind them until only one is left', () => {
    const a = new Arena([man(8, 0, 'captain'), man(4, 2), man(4, -2)]), [captain, one] = a.fight.men
    rouse(a.fight, 'one')
    a.wait(4, { down: true })
    expect(captain!.z).toBeGreaterThan(6)
    one!.mode = 'gone'
    a.wait(4, { down: true })
    expect(captain!.z).toBeLessThan(4.5)
  })

  it('leave the captain standing, without his sword', () => {
    const a = duel('captain')
    a.fight.men[0]!.courage = 1
    a.until(() => a.count('yield') === 1, () => ({ down: true, act: a.fight.men[0]!.mode === 'open' }))
    a.wait(5)
    expect(a.fight.men[0]!.mode).toBe('yield')
    expect(a.count('over')).toBe(1)
  })
})

describe('a friend', () => {
  it('keeps one man busy, who gives up after a while and never attacks Aba', () => {
    const a = new Arena([man(4), man(5, 3)])
    a.fight.friends = [{ x: 8, z: 2, heading: 0, moving: false, name: 'canda', foe: null, time: 0 }]
    rouse(a.fight, 'one')
    a.wait(1)
    expect(a.fight.men.map(m => m.mode).filter(m => m === 'busy')).toHaveLength(1)
    const busy = a.fight.men.find(m => m.mode === 'busy')!
    a.until(() => busy.mode === 'flee', () => { a.fight.footing = FOOTING; expect(busy.mode).toBe('busy'); return {} }, 25)
    expect(a.seconds).toBeGreaterThan(15)
  })
})

describe('the end of a fight', () => {
  const plays = (skill: Skill, n: number, tries = 60) => {
    let won = 0
    for (let seed = 1; seed <= tries; seed++) {
      const a = new Arena(Array.from({ length: n }, (_, i) => man(12, i * 2 - n)), seed), hand = new FightingHand(skill, seed)
      rouse(a.fight, 'one')
      a.until(() => a.count('over') + a.count('down') > 0, () => hand.input(a.fight, a.player, DT), 150)
      won += a.count('over')
    }
    return won / tries
  }

  it('comes quickly for somebody who does nothing', () => {
    for (const n of [1, 2, 4]) {
      const a = new Arena(Array.from({ length: n }, (_, i) => man(5, i * 2)))
      rouse(a.fight, 'one')
      a.until(() => a.count('down') === 1, {}, 40)
      expect(a.fight.footing).toBe(0)
    }
  })

  it('is lost against two men by somebody who only strikes, and won by somebody who guards and answers', () => {
    expect(plays(skills.wild, 2)).toBeLessThan(0.1)
    expect(plays(skills.learned, 2)).toBeGreaterThan(0.9)
    expect(plays(skills.beginner, 2)).toBeGreaterThan(0.6)
  })

  it('is the same at 30 and 144 frames a second', () => {
    for (const dt of [1 / 30, 1 / 144]) {
      const a = new Arena([man(2)], 1, dt)
      rouse(a.fight, 'one')
      a.until(() => a.count('hit') === 1)
      expect(a.seconds).toBeGreaterThan(1.4)
      expect(a.seconds).toBeLessThan(1.8)
    }
  })

  it('is the same again when it was saved in the middle', () => {
    const play = (saved: boolean) => {
      const a = new Arena([man(6), man(7, 2, 'leader')], 5), hand = new FightingHand(skills.learned, 5)
      rouse(a.fight, 'one')
      for (let i = 0; i < 1200; i++) { if (saved && i === 200) Object.assign(a, { fight: JSON.parse(JSON.stringify(a.fight)) }); a.press(saved && i >= 200 ? {} : i >= 200 ? {} : hand.input(a.fight, a.player, DT)) }
      return JSON.stringify([a.fight, a.player])
    }
    expect(play(true)).toBe(play(false))
  })
})
