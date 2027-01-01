import { describe, expect, it, vi } from 'vitest'
import { type BandMode, type Battle, type BattleMoment, BREATHLESS, carryBack, FORM, GATHER, isBattle, isLeftAlone, join, menOf, newBand, newBattle, newMan, OWN_COURAGE, OWN_RUN, ownMen, QUIET, stepBattle, TIRES, wouldHold } from '../src/sim/battle'
import { FOOTING, newFighter } from '../src/sim/fight'
import { angleBetween, distance } from '../src/sim/math'
import { type Body, type Input, noInput, type Player } from '../src/sim/player'
import type { World } from '../src/sim/world'

vi.setConfig({ testTimeout: 30_000 })

const DT = 1 / 60
const body: Body = { radius: 0.3, low: 1.8, walk: 3, run: 6, wade: 2, swim: 2.4, swimFast: 3.1, dive: 2.8, breathSeconds: 20, refillSeconds: 3, swimDepth: 1.1, floatY: -1.2, headUnderY: -1.55 }
const field: World = { heightAt: () => 0.5, obstacles: [], keepInside: () => {}, hollow: null, inTallGrass: () => false, blocksView: [] }
/** Mud to the left and to the right of a bank that runs from north to south. */
const fields: World = { ...field, isMud: x => Math.abs(x) > 3 && Math.abs(x) < 14 }

/** Aba at 0, 0, looking along +z, with his men behind him. */
class Field {
  readonly battle: Battle
  readonly aba: Player = { x: 0, y: 0.5, z: 0, vx: 0, vz: 0, heading: 0, place: 'land', breath: 1, gasping: false }
  readonly moments: BattleMoment[] = []
  seconds = 0
  constructor(men: number, readonly world = field, seed = 1, readonly dt = DT) {
    this.battle = newBattle(Array.from({ length: men }, (_, i) => newMan(`man${i}`, { x: (i % 3) * 1.2 - 1.2, z: -2 - Math.floor(i / 3) * 1.3 })), seed)
    this.battle.fight.sword = true
  }
  /** A leader and some men, who look at Aba. */
  band(name: string, x: number, z: number, { men = 3, as = 'leader' as 'leader' | 'captain', waits = false } = {}) {
    const heading = Math.atan2(-x, -z), band = { ...newBand(name, { x, z }, heading), waits }
    join(this.battle, band, [newFighter({ x, z }, heading, name, 'sword', as), ...Array.from({ length: men }, (_, i) => newFighter({ x, z }, heading, name, i % 2 ? 'spear' : 'sword'))])
    return band
  }
  press(input: Partial<Input> = {}) { this.moments.push(...stepBattle(this.battle, this.aba, { ...noInput(), ...input }, body, this.world, this.dt)); this.seconds += this.dt }
  wait(seconds: number, input: Partial<Input> = {}) { for (let t = 0; t < seconds - 1e-9; t += this.dt) this.press(input) }
  until(done: () => boolean, input: Partial<Input> | (() => Partial<Input>) = {}, limit = 40) {
    for (let t = 0; t < limit; t += this.dt) { if (done()) return; this.press(typeof input === 'function' ? input() : input) }
    throw new Error(`Nothing happened for ${limit}s: ${this.battle.bands.map(b => `${b.name} ${b.mode}`).join(', ')}, last moments ${this.moments.slice(-8).join(' ')}`)
  }
  /** Says "Stay here", and looks at this band. */
  stay(at: { x: number; z: number }) { this.aba.heading = Math.atan2(at.x - this.aba.x, at.z - this.aba.z); this.press({ order: true }) }
  count(moment: BattleMoment) { return this.moments.filter(m => m === moment).length }
  get courage() { return this.battle.own.reduce((sum, m) => sum + m.courage, 0) }
}

const mode = (f: Field, mode: BandMode, band = 0) => () => f.battle.bands[band]!.mode === mode

describe('a band', () => {
  it('gathers and shouts before it runs, so that everybody can see it coming', () => {
    const f = new Field(6)
    f.band('one', 0, 18)
    f.until(mode(f, 'gather'))
    expect(f.count('gather')).toBe(1)
    const from = f.seconds
    f.until(mode(f, 'run'))
    expect(f.seconds - from).toBeCloseTo(GATHER, 1)
  })

  it('comes closer first when it is far away, and steps back when it is too close', () => {
    const far = new Field(6), one = far.band('one', 0, 45)
    far.until(mode(far, 'gather'))
    expect(distance(one.x, one.z, 0, 0)).toBeLessThan(26)
    const close = new Field(6)
    close.stay({ x: 0, z: 1 })
    const two = close.band('two', 0, 7)
    close.until(mode(close, 'run'))
    expect(two.z).toBeGreaterThan(8)
  })

  it('never runs at the same time as another one', () => {
    const f = new Field(8)
    f.band('one', -8, 16); f.band('two', 8, 16); f.band('three', 0, 20)
    f.stay({ x: 0, z: 1 })
    let most = 0
    for (let t = 0; t < 60; t += DT) { f.press(); most = Math.max(most, f.battle.bands.filter(b => b.mode === 'run' || b.mode === 'gather').length) }
    expect(most).toBe(1)
    expect(f.count('run')).toBeGreaterThan(2)
  })

  it('does not attack while it is told to wait', () => {
    const f = new Field(6)
    f.band('one', 0, 18, { waits: true })
    f.wait(20)
    expect(f.moments).toEqual([])
  })
})

describe('men who stay', () => {
  it('hold the run, and nobody loses courage. Then the band is out of breath', () => {
    const f = new Field(6)
    f.band('one', 0, 18)
    f.stay({ x: 0, z: 1 })
    f.until(mode(f, 'open'))
    expect(f.count('holds')).toBe(1)
    expect(f.courage).toBe(6 * OWN_COURAGE)
    const from = f.seconds
    f.until(() => !mode(f, 'open')())
    expect(f.seconds - from).toBeCloseTo(BREATHLESS, 1)
    expect(menOf(f.battle, 'one')).toHaveLength(4)
  })

  it('need a moment to form the line', () => {
    const f = new Field(6)
    f.stay({ x: 0, z: 1 })
    f.wait(FORM - 0.1)
    expect(wouldHold(f.battle, 0, field)).toBe(false)
    f.wait(0.3)
    expect(wouldHold(f.battle, 0, field)).toBe(true)
  })

  it.each([[6, 1], [7, 2], [12, 2]])('%i men stand in %i rows, and look where he looked', (men, rows) => {
    const f = new Field(men)
    f.stay({ x: 1, z: 0 })
    f.wait(4)
    for (const m of f.battle.own) expect(angleBetween(m.heading, Math.PI / 2)).toBeLessThan(0.1)
    expect(new Set(f.battle.own.map(m => Math.round(m.x))).size).toBe(rows)
    expect(f.battle.own.every(m => m.x > -0.2 && m.x < 2)).toBe(true)
  })

  it('do not hold from the side', () => {
    const f = new Field(6)
    f.stay({ x: 0, z: 1 })
    f.wait(3)
    expect(wouldHold(f.battle, Math.PI / 2, field)).toBe(false)
    f.band('one', 14, 0)
    // Another band in front of them, so that they do not turn.
    f.band('two', 0, 9, { waits: true })
    f.until(mode(f, 'mixed'))
    expect(f.count('breaks')).toBe(1)
    expect(f.courage).toBeLessThan(6 * OWN_COURAGE)
  })

  it('turn slowly to whoever is nearest, but not while somebody runs at them', () => {
    const f = new Field(6), one = f.band('one', 18, 0, { waits: true })
    f.stay({ x: 0, z: 1 })
    f.wait(1)
    expect(f.battle.line.heading).toBeCloseTo(0.5, 1)
    f.wait(4)
    expect(f.battle.line.heading).toBeCloseTo(Math.PI / 2, 1)
    one.waits = false
    f.until(mode(f, 'run'))
    Object.assign(f.battle.line, { heading: 1 })
    f.wait(0.5)
    expect(f.battle.line.heading).toBe(1)
  })

  it('have no side on a bank between two wet fields', () => {
    for (const [world, holds] of [[field, false], [fields, true]] as const) {
      const f = new Field(4, world)
      f.stay({ x: 0, z: 1 })
      f.wait(3)
      expect(wouldHold(f.battle, Math.PI / 2, world)).toBe(holds)
    }
  })

  it('do not run after a band that is out of breath', () => {
    const f = new Field(6)
    f.band('one', 0, 18)
    f.stay({ x: 0, z: 1 })
    f.until(mode(f, 'open'))
    f.wait(5)
    expect(menOf(f.battle, 'one')).toHaveLength(4)
    expect(wouldHold(f.battle, 0, field)).toBe(true)
  })
})

describe('a band with ground of its own', () => {
  it('does not go far from there, and walks back when nobody is near', () => {
    const f = new Field(6), band = f.band('one', 0, 60)
    band.keeps = 10
    f.wait(20)
    expect(distance(band.x, band.z, 0, 60)).toBeLessThan(1)
    f.stay({ x: 0, z: 1 })
    Object.assign(band, { z: 40 })
    f.wait(12)
    expect(band.z).toBeGreaterThan(58)
  })
})

describe('men who follow', () => {
  it('come behind him as fast as he runs, but not faster than they can', () => {
    const f = new Field(12)
    f.wait(8, { moveZ: 1, run: true })
    const men = f.battle.own.map(m => distance(m.x, m.z, f.aba.x, f.aba.z))
    expect(f.aba.z).toBeGreaterThan(44)
    expect(Math.max(...men)).toBeLessThan((body.run - OWN_RUN) * 8 + 9)
    f.wait(3)
    expect(Math.max(...f.battle.own.map(m => distance(m.x, m.z, f.aba.x, f.aba.z)))).toBeLessThan(7.5)
  })

  /** Holds one run, and leads his men into the band. Returns the courage that is left in it. */
  const holdAndLead = (f: Field) => {
    if (f.battle.order === 'follow') f.stay(f.battle.bands[0]!)
    f.until(mode(f, 'open'))
    f.press({ order: true })
    f.until(() => !mode(f, 'open')(), {}, 5)
    return menOf(f.battle, 'one').filter(m => !m.leader).map(m => m.courage)
  }

  it('throw a band back that is out of breath, and at the second time it runs', () => {
    const f = new Field(6)
    f.band('one', 0, 18)
    expect(holdAndLead(f)).toEqual([1, 1, 1])
    expect(holdAndLead(f)).toEqual([])
    expect(f.count('chased')).toBe(1)
    expect(f.courage).toBe(6 * OWN_COURAGE)
    expect(isBattle(f.battle)).toBe(false)
  })

  it.each([[6, 4], [7, 3], [8, 2], [10, 0]])('are stronger when there are more of them: %i men leave %i of four', (men, left) => {
    const f = new Field(men)
    f.band('one', 0, 18, { men: 4 })
    expect(holdAndLead(f)).toHaveLength(left)
  })

  it('lose courage when he leads them into a band that is ready', () => {
    const f = new Field(6)
    f.band('one', 0, 18, { waits: true })
    f.until(mode(f, 'mixed'), { moveZ: 1, run: true })
    f.wait(2)
    expect(f.count('breaks')).toBe(1)
    expect(f.courage).toBeLessThanOrEqual(6 * OWN_COURAGE - 3)
  })

  it('do not hold a run', () => {
    const f = new Field(6)
    f.band('one', 0, 18)
    f.until(mode(f, 'mixed'))
    expect(f.count('holds')).toBe(0)
    // No run takes courage from everybody.
    expect(f.courage).toBe(6 * OWN_COURAGE - 5)
  })

  it('leave their men when he runs away from them', () => {
    const f = new Field(6)
    f.band('one', 0, 18)
    f.until(mode(f, 'mixed'))
    f.wait(1)
    f.wait(6, { moveZ: -1, run: true })
    expect(f.battle.own.every(m => m.foe === null)).toBe(true)
  })
})

describe('"stay here"', () => {
  it('also ends a wild fight: the band steps back, and the line stands again', () => {
    const f = new Field(6)
    f.band('one', 0, 18)
    f.until(mode(f, 'mixed'))
    f.press({ order: true })
    expect(f.battle.bands[0]!.mode).toBe('back')
    f.until(mode(f, 'open'))
    expect(f.count('holds')).toBe(1)
  })
})

describe('mud', () => {
  it('lets nobody run', () => {
    const f = new Field(6, { ...field, isMud: () => true })
    f.wait(4, { moveZ: 1, run: true })
    expect(f.aba.z).toBeLessThan(body.walk * 4 + 0.1)
    expect(Math.max(...f.battle.own.map(m => m.z))).toBeLessThan(2.3 * 4)
  })
})

describe('courage', () => {
  it('comes back after ten quiet seconds, one at a time', () => {
    const f = new Field(1), [m] = f.battle.own
    f.battle.own.push({ ...newMan('uttara', { x: 1, z: -2 }), stays: true, mode: 'shaken', courage: 0 })
    m!.courage = 1
    f.wait(QUIET - 0.2)
    expect(f.battle.own.map(o => o.courage)).toEqual([1, 0])
    f.wait(0.4)
    expect(f.battle.own.map(o => o.courage)).toEqual([2, 1])
    f.wait(QUIET)
    expect(f.battle.own.map(o => o.courage)).toEqual([2, 2])
  })

  it('without any, a man runs away for good. But Uttara and his friends never do', () => {
    const f = new Field(3)
    Object.assign(f.battle.own[0]!, { stays: true, courage: 1 })
    Object.assign(f.battle.own[1]!, { courage: 1 })
    Object.assign(f.battle.own[2]!, { courage: 1 })
    f.band('one', 0, 18)
    f.until(mode(f, 'mixed'))
    expect(f.battle.own.map(m => m.mode)).toEqual(['shaken', 'flee', 'flee'])
    expect(f.count('loses')).toBe(2)
    f.wait(9)
    expect(ownMen(f.battle).map(m => m.name)).toEqual(['man0'])
  })

  it.each([[1, 3, 0], [6, 1, 1]])('when two men keep each other busy, the one with fewer friends loses it (%i against %i)', (own, theirs, winner) => {
    const f = new Field(own)
    f.battle.fight.sword = false
    f.band('one', 0, 18, { men: theirs })
    f.until(mode(f, 'mixed'))
    for (const m of f.battle.own) m.courage = 9
    for (const m of f.battle.fight.men) m.courage = 9
    f.until(() => f.battle.own.some(m => m.foe !== null && m.time > TIRES - 0.1))
    f.wait(0.3)
    const lost = [f.battle.own.some(m => m.courage < 9), f.battle.fight.men.some(m => m.courage < 9)]
    expect(lost).toEqual([!winner, !!winner])
  })
})

describe('a leader', () => {
  it('runs when his men have run', () => {
    const f = new Field(12)
    f.band('one', 0, 18)
    f.stay({ x: 0, z: 1 })
    f.until(mode(f, 'open'))
    f.press({ order: true })
    f.until(mode(f, 'gone'))
    expect(f.battle.fight.men.every(m => m.mode === 'flee')).toBe(true)
  })

  it('who does not run stands there alone, and nobody takes him off Aba\'s hands', () => {
    const f = new Field(12)
    f.band('gaja', 0, 18, { as: 'captain' })
    f.stay({ x: 0, z: 1 })
    f.until(mode(f, 'open'))
    f.press({ order: true })
    f.until(mode(f, 'alone'))
    expect(isLeftAlone(f.battle, 'gaja')).toBe(true)
    f.wait(15)
    const [leader] = f.battle.fight.men
    expect(leader!.courage).toBe(4)
    // He fights only whoever comes to him.
    f.until(() => f.count('lift') > 0, () => ({ moveX: Math.sign(leader!.x - f.aba.x), moveZ: Math.sign(leader!.z - f.aba.z) }))
    expect(f.battle.own.every(m => m.foe === null)).toBe(true)
  })

  it('is not alone while his men are only kept busy', () => {
    const f = new Field(6)
    f.band('gaja', 0, 18, { as: 'captain' })
    f.until(mode(f, 'mixed'))
    f.wait(1)
    expect(menOf(f.battle, 'gaja').filter(m => m.mode === 'busy').length).toBeGreaterThan(1)
    expect(isLeftAlone(f.battle, 'gaja')).toBe(false)
  })
})

describe('a leader whom somebody else keeps busy', () => {
  it('stays where he is, and his men fight on without him', () => {
    const f = new Field(6), band = f.band('gaja', 0, 18, { as: 'captain' }), [gaja] = f.battle.fight.men
    band.held = true
    f.stay({ x: 0, z: 1 })
    f.until(mode(f, 'open'))
    expect(distance(gaja!.x, gaja!.z, 0, 18)).toBeLessThan(0.1)
    expect(menOf(f.battle, 'gaja').filter(m => !m.leader).every(m => m.z < 6)).toBe(true)
  })

  it('does not fight Aba, and his weapon is not taken from behind', () => {
    const f = new Field(0), band = f.band('gaja', 0, 3, { as: 'captain', men: 0 })
    band.held = true
    f.until(() => f.count('aside') > 2, { act: true })
    expect(f.battle.fight.men[0]).toMatchObject({ mode: 'led', courage: 4 })
  })
})

describe('Aba himself', () => {
  it('is attacked by whoever is not kept busy, and fights as he has learnt it', () => {
    const f = new Field(0)
    f.band('one', 0, 14)
    f.until(() => f.count('hit') > 0)
    expect(f.battle.fight.footing).toBeLessThan(FOOTING)
    f.until(() => f.count('guard') + f.count('clean') > 0, { down: true })
  })

  it('is carried to the edge by his men, and two of them lose courage', () => {
    const f = new Field(6)
    f.band('one', 0, 12)
    f.until(mode(f, 'mixed'))
    for (const m of f.battle.own) m.courage = OWN_COURAGE
    carryBack(f.battle, f.aba, { x: 0, z: -30 }, 0, field)
    expect(f.courage).toBe(6 * OWN_COURAGE - 2)
    expect(f.battle.order).toBe('stay')
    expect(f.battle.own.every(m => m.foe === null && distance(m.x, m.z, 0, -30) < 5)).toBe(true)
  })
})

describe('the rhythm', () => {
  /** Plays against two bands. `holds`: he knows when to stay. */
  const play = (holds: boolean, seed: number) => {
    const f = new Field(8, field, seed)
    f.band('one', -6, 20); f.band('two', 9, 24)
    for (let t = 0; t < 150 && isBattle(f.battle); t += DT) {
      const { bands, order } = f.battle, comes = bands.find(b => b.mode === 'gather' || b.mode === 'run'), open = bands.find(b => b.mode === 'open' || b.mode === 'mixed')
      const near = bands.filter(b => b.mode !== 'gone').sort((a, b) => distance(a.x, a.z, f.aba.x, f.aba.z) - distance(b.x, b.z, f.aba.x, f.aba.z))[0]!
      const go = (to: { x: number; z: number }) => { const d = distance(to.x, to.z, f.aba.x, f.aba.z) || 1; return { moveX: (to.x - f.aba.x) / d, moveZ: (to.z - f.aba.z) / d } }
      if (!holds) f.press(go(near))
      else if (comes && order === 'follow') { f.aba.heading = Math.atan2(comes.x - f.aba.x, comes.z - f.aba.z); f.press({ order: true }) }
      else if (open && order === 'stay') f.press({ order: true })
      else f.press(open && order === 'follow' ? go(open) : {})
    }
    return { won: !isBattle(f.battle), men: ownMen(f.battle).length, courage: f.courage, seconds: f.seconds }
  }

  it('wins when he first holds and then leads, and loses his men when he only leads', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const good = play(true, seed), bad = play(false, seed)
      expect(good.won).toBe(true)
      expect(good.men).toBeGreaterThanOrEqual(5)
      expect(bad.men).toBeLessThan(4)
    }
  })
})
