import { describe, expect, it } from 'vitest'
import type { GameEvent } from '../../src/sim/chapter'
import { HerdsmenChapter, type HerdsmenState } from '../../src/sim/herdsmen/rules'
import { CAMP, DEER_TRAILS, heightAt, herdsmenWorld, HOUSE } from '../../src/sim/herdsmen/world'
import { distance } from '../../src/sim/math'
import { type PondResult, readPondResult } from '../../src/sim/pond/rules'
import { DT } from '../player-bot'
import { Bot, careful, CAREFUL_ROUTE, nearPerfect, RUNNERS_ROUTE, WAY_HOME } from './bot'

const ALL = ['prints', 'dog', 'ashes', 'friend'] as const
const start = (pond?: PondResult) => new Bot(new HerdsmenChapter(null, pond))
const afterTelling = (signs: readonly (typeof ALL)[number][], choose: 0 | 1, pond?: PondResult) => { const bot = start(pond); bot.toDogs(signs, choose); return bot }
/** In the split rock, after Sena was lost. */
const alone = () => { const bot = afterTelling([], 0); bot.until(bot.scene('wayHome'), {}, 60); return bot }
const types = (events: GameEvent[]) => events.map(e => (e.type === 'moment' ? e.name : e.type === 'line' ? e.id : e.type === 'scene' ? `scene ${e.scene}` : e.type))
/** Everybody who stands in deep water or inside something, as text. */
const misplaced = ({ men }: HerdsmenState) => men.flatMap(m => [
  ...(heightAt(m.x, m.z) < -0.5 ? [`in water at ${m.x.toFixed(1)}, ${m.z.toFixed(1)}`] : []),
  ...herdsmenWorld.obstacles.filter(o => distance(o.x, o.z, m.x, m.z) < o.radius + 0.2).map(o => `inside the thing at ${o.x.toFixed(1)}, ${o.z.toFixed(1)}`),
])

describe('Chapter 2', () => {
  it('can be played to the end: every sign found, the truth told, Sena brought home', () => {
    const bot = start({ saved: ['nanda'], clothKept: true })
    const gaits = new Set<string>()
    bot.playWell(() => { if (['flute', 'wayHome'].includes(bot.state.scene)) gaits.add(bot.state.gait) })
    expect(bot.state.scene).toBe('epilogue')
    expect(bot.state.signs).toEqual({ prints: true, dog: true, ashes: true, friend: true })
    expect(bot.chapter.result).toEqual({ sena: 'home', told: 'everything' })
    expect(bot.state.retries).toBe(0)
    expect(gaits).not.toContain('run')

    const happened = types(bot.chapter.takeEvents())
    expect(happened.filter(e => e.startsWith('scene '))).toEqual(['herd', 'tracks', 'deer', 'fire', 'choice', 'flute', 'wayHome', 'cattle', 'epilogue'].map(s => `scene ${s}`))
    expect(happened).toContain('nanda.strangers')
    expect(happened).toContain('father.leave')
  })

  it.each([
    { signs: ALL, choose: 0, told: 'feet', seconds: 32 },
    { signs: ['prints'], choose: 1, told: 'uneasy', seconds: 50 },
    { signs: ['prints', 'dog'], choose: 1, told: 'tracks', seconds: 65 },
    { signs: ['prints', 'dog', 'ashes'], choose: 1, told: 'everything', seconds: 90 },
  ] as const)('gives $seconds seconds to reach Sena after "$told"', ({ signs, choose, told, seconds }) => {
    const bot = start()
    expect(bot.toDogs(signs, choose)).toBe(told)
    const from = bot.seconds
    bot.until(bot.scene('wayHome'), {}, 120)
    expect(bot.seconds - from).toBeCloseTo(seconds, 1)
    expect(bot.state.sena.with).toBe('lost')
  })

  it('lets a near-perfect run save Sena even after the lie', () => {
    const bot = afterTelling(ALL, 0)
    bot.reachSena(RUNNERS_ROUTE, nearPerfect)
    expect(bot.state).toMatchObject({ scene: 'wayHome', told: 'feet', sena: { with: 'aba' }, retries: 0 })
  })

  it('makes the careful player pay for the lie, and goes on to its end without Sena', () => {
    const truth = afterTelling(ALL, 1), lie = afterTelling(ALL, 0)
    for (const bot of [truth, lie]) bot.reachSena(CAREFUL_ROUTE, careful)
    expect(truth.state.sena.with).toBe('aba')
    expect(lie.state.sena.with).toBe('lost')
    expect(lie.state).toMatchObject({ scene: 'wayHome', caught: 0, retries: 0 })
    lie.goHome(WAY_HOME, careful)
    lie.atDusk()
    expect(lie.chapter.result).toEqual({ sena: 'lost', told: 'feet' })
    expect(types(lie.chapter.takeEvents())).toContain('father.knows')
  })

  it('catches him in the open on the way home, starts that scene again, and leaves Sena\'s fate as it was', () => {
    for (const saved of [true, false]) {
      const bot = afterTelling(ALL, 1)
      if (saved) bot.reachSena(CAREFUL_ROUTE, careful)
      else bot.until(bot.scene('wayHome'), {}, 100)
      const fate = saved ? 'aba' : 'lost'
      bot.goTo({ x: 0, z: 6 }, 1.5, { run: false })
      bot.until(() => bot.state.caught > 0, {}, 60)
      bot.wait(3)
      expect(bot.state).toMatchObject({ scene: 'wayHome', caught: 0, seen: 0, retries: 1, told: 'everything', flute: true, sena: { with: fate } })
      bot.goHome(WAY_HOME, careful)
      expect(bot.state).toMatchObject({ scene: 'cattle', sena: { with: fate } })
    }
  })

  it('catches whoever runs all the way home', () => {
    for (const z of [16, 20, 24, 28]) {
      const bot = alone()
      bot.goHome([{ x: 4.5, z: 20 }, { x: -12, z }, { x: -24, z }, { x: -40, z: z - 4 }], () => 'run')
      expect({ z, caught: bot.state.caught > 0 }).toEqual({ z, caught: true })
    }
  })

  it('catches whoever walks into the ring, and warns him first', () => {
    const bot = afterTelling(ALL, 1)
    Object.assign(bot.state.player, { x: 30, z: -20 })
    bot.state.men.length = 0
    bot.chapter.takeEvents()
    bot.until(() => bot.state.caught > 0, () => ({ moveX: 0.7, moveZ: 0.7 }), 30)
    expect(distance(bot.state.player.x, bot.state.player.z, CAMP.x, CAMP.z)).toBeCloseTo(18, 0)
    expect(types(bot.chapter.takeEvents())).toContain('light.ring')
  })

  it.each([
    { clothKept: true, reach: 5 },
    { clothKept: false, reach: 8 },
  ])('lets a dog smell him from $reach m when clothKept is $clothKept', ({ clothKept, reach }) => {
    const seenAt = (metres: number) => {
      const bot = afterTelling([], 0, { saved: [], clothKept }), dog = bot.state.men[0]!
      expect(dog.dog).toBe(true)
      for (let t = 0; t < 2; t += DT) {
        // Right behind the man, where his eyes never go, and without a sound.
        Object.assign(bot.state.player, { x: dog.x - metres, z: dog.z, vx: 0, vz: 0 })
        bot.press({ down: true })
      }
      return { seen: bot.state.seen, growled: types(bot.chapter.takeEvents()).includes('growl') }
    }
    expect(seenAt(reach + 0.4)).toEqual({ seen: 0, growled: false })
    expect(seenAt(reach - 0.4).growled).toBe(true)
    // Two seconds of the four it takes to be caught by smell alone.
    expect(seenAt(reach - 0.4).seen).toBeCloseTo(0.5, 1)
  })

  it('needs all three signs on the path for the full truth when no friend was saved', () => {
    const none: PondResult = { saved: [], clothKept: true }
    expect(start(none).toDogs(ALL, 1)).toBe('everything')
    expect(start(none).toDogs(['prints', 'dog', 'friend'], 1)).toBe('tracks')
    expect(start({ saved: ['deva'], clothKept: true }).toDogs(['prints', 'dog', 'friend'], 1)).toBe('everything')
  })

  it('ends the deer scene even when every approach fails', () => {
    const bot = start()
    bot.toCamp(); bot.readTracks()
    let fled = 0
    for (let turn = 0; turn < DEER_TRAILS.length; turn++) {
      expect(bot.state.scene).toBe('deer')
      const { rest } = bot.state.deer
      expect(rest).toBe(turn)
      if (turn) { bot.readTracks(); expect(bot.state.read).toBe(3) }
      // Tramples round near the deer, but never close enough to drive it.
      bot.until(() => bot.state.scene === 'fire' || bot.state.deer.rest !== rest, () => {
        const p = bot.state.player, d = bot.state.deer, away = distance(p.x, p.z, d.x, d.z)
        if (away > 11) return { moveX: (d.x - p.x) / away, moveZ: (d.z - p.z) / away, run: true }
        return { moveX: (d.z - p.z) / away, moveZ: (p.x - d.x) / away, run: true }
      }, 60)
      fled += types(bot.chapter.takeEvents()).filter(e => e === 'fled').length
    }
    expect(fled).toBe(2)
    bot.until(bot.scene('fire'), {}, 20)
    expect(bot.state.caught).toBe(0)
  })

  it('lets only a low and quiet player come close to the deer', () => {
    const closest = (input: { run: boolean; down: boolean }) => {
      const bot = start()
      bot.toCamp(); bot.readTracks()
      const { rest } = bot.state.deer
      bot.until(() => bot.state.deer.mode === 'run', () => { const p = bot.state.player, d = bot.state.deer, m = distance(p.x, p.z, d.x, d.z); return { moveX: (d.x - p.x) / m, moveZ: (d.z - p.z) / m, ...input } }, 60)
      return bot.state.deer.rest === rest + 1 ? 'fled' : 'driven to Sona'
    }
    expect(closest({ run: false, down: true })).toBe('driven to Sona')
    expect(closest({ run: false, down: false })).toBe('fled')
    expect(closest({ run: true, down: false })).toBe('fled')
  })

  it.each([null, '', 'nonsense', '{}', '[]', 'null', '{"saved":["nobody"],"clothKept":true}', '{"saved":["deva"]}', '{"saved":"deva","clothKept":true}'])('starts without a usable result of Chapter 1: %s', json => {
    expect(readPondResult(json)).toEqual({ saved: ['sumana', 'vela'], clothKept: true })
    expect(start(readPondResult(json)).chapter.friend).toBe('sumana')
  })

  it('uses the stored result of Chapter 1, and keeps it in its own save', () => {
    const pond = readPondResult('{"saved":["deva","nanda"],"clothKept":false}')
    expect(pond).toEqual({ saved: ['deva', 'nanda'], clothKept: false })
    const bot = start(pond)
    expect(bot.chapter.friend).toBe('nanda')
    bot.toCamp()
    const again = new HerdsmenChapter(JSON.parse(JSON.stringify(bot.chapter.toSave())), { saved: [], clothKept: true })
    expect(again.state).toMatchObject({ scene: 'tracks', pond: { saved: ['deva', 'nanda'], clothKept: false } })
  })

  it('never makes the men walk through deep water or through things', () => {
    const bot = start(), wrong = new Set<string>()
    bot.playWell(() => misplaced(bot.state).forEach(text => wrong.add(text)))
    // Now with a player who makes noise in awkward places: by the river, in the stream, behind the rocks.
    for (const [x, z] of [[-20, 29], [-24, 12], [8, 23.8], [-13, 29.5], [-40, 12], [-28, -25], [20, -25]] as const) {
      const loud = alone()
      Object.assign(loud.state.player, { x, z })
      loud.wait(12, { moveX: 0, moveZ: 0 })
      for (let t = 0; t < 14; t += DT) {
        loud.state.seen = 0
        loud.press({ moveX: Math.sin(t * 5), moveZ: Math.cos(t * 5), run: true })
        misplaced(loud.state).forEach(text => wrong.add(text))
      }
    }
    expect([...wrong]).toEqual([])
  })

  it('plays the same at 30 and 144 frames per second', () => {
    const [slow, fast] = [1 / 30, 1 / 144].map(dt => {
      const bot = new Bot(new HerdsmenChapter(), dt)
      bot.playWell()
      return { result: bot.chapter.result, retries: bot.state.retries, seconds: bot.seconds }
    })
    expect(slow!.result).toEqual({ sena: 'home', told: 'everything' })
    expect(fast!.result).toEqual(slow!.result)
    expect(fast!.retries + slow!.retries).toBe(0)
    expect(Math.abs(fast!.seconds - slow!.seconds) / slow!.seconds).toBeLessThan(0.02)
  })

  it('starts at the house, and only after the promise', () => {
    const bot = start()
    bot.chapter.begin()
    expect(distance(bot.state.player.x, bot.state.player.z, HOUSE.door.x, HOUSE.door.z)).toBeLessThan(3)
    expect(bot.chapter.hud).toMatchObject({ goal: 'goalPromise', prompt: { text: 'actPromise' } })
    bot.act()
    expect(bot.chapter.hud).toMatchObject({ goal: 'goalCamp', prompt: null })
  })

  it('asks for an answer, and does nothing until one is picked', () => {
    const bot = start()
    bot.toCamp(); bot.readTracks(); bot.hunt(); bot.fetchFire(['prints', 'dog'])
    expect(bot.chapter.hud.choice).toEqual(['aba.feet', 'aba.tracks'])
    const { x, z } = bot.state.player
    bot.wait(120, { moveX: 1 })
    expect(bot.state).toMatchObject({ scene: 'choice', told: null, player: { x, z } })
    bot.press({ choose: 1 })
    expect(bot.chapter.hud.choice).toBeNull()
  })
})
