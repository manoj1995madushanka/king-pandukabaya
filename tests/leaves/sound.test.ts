import { describe, expect, it, vi } from 'vitest'
import { leavesSound } from '../../src/audio/leaves'
import type { Sound } from '../../src/audio/sound'
import { CANDA_NEEDS } from '../../src/sim/leaves/brothers'
import { GOLD_SECONDS, type LeavesMoment } from '../../src/sim/leaves/rules'
import { STRAW, WET_FIELDS } from '../../src/sim/leaves/world'
import { leaders } from '../leader'
import type { Bot } from './bot'
import { at } from './starts'

// Whole games are played here. A busy computer needs more than the usual five seconds.
vi.setConfig({ testTimeout: 30_000 })

const air = (bot: Bot) => leavesSound.air(bot.chapter), heard = (bot: Bot) => Object.keys(air(bot).sources ?? {}).sort()
/** Plays one moment, and writes down what the sound was asked for, and from where. */
function cue(bot: Bot, moment: LeavesMoment) {
  const calls: { how: string; from?: { x: number; z: number } }[] = []
  const sound = new Proxy({}, { get: (_, how: string) => (from: unknown) => { calls.push({ how, ...(how === 'from' && { from: from as { x: number; z: number } }) }) } }) as Sound
  leavesSound.moments[moment]?.(sound, bot.chapter)
  return calls
}
/** Goes on until this happens, and stops in the same moment. */
function until(bot: Bot, moment: LeavesMoment, input = () => ({}) as object) {
  const events: string[] = [], step = bot.chapter.step.bind(bot.chapter)
  bot.chapter.step = (i, dt) => { step(i, dt); for (const e of bot.chapter.takeEvents()) if (e.type === 'moment') events.push(e.name) }
  bot.until(() => events.includes(moment), input, 200)
  bot.chapter.step = step
}

describe('the sound of Chapter 4', () => {
  it('has one for everything that happens, except for lying down', () => {
    expect(Object.entries(leavesSound.moments).filter(([, play]) => !play).map(([name]) => name)).toEqual(['sleep'])
  })

  it('lets him hear from where a band will run, and then its feet', () => {
    const bot = at('soldiers')
    until(bot, 'gather', () => bot.lead())
    const [band] = bot.state.battle.bands
    expect(cue(bot, 'gather')).toEqual([{ how: 'from', from: expect.objectContaining({ x: band!.x, z: band!.z }) }])
    const before = air(bot).sources?.feet?.level ?? 0
    until(bot, 'run', () => bot.lead())
    bot.wait(0.3)
    expect(air(bot).sources!.feet!.level).toBeGreaterThan(Math.max(0.35, before))
    expect(air(bot).sources!.feet).toMatchObject({ x: band!.x, z: band!.z })
  })

  it('answers each of the two orders in its own way', () => {
    const bot = at('soldiers'), notes: string[] = []
    const play = new Proxy({}, { get: (_, what: string) => (...args: unknown[]) => { if (what === 'call') { const pitches = args[4] as number[]; notes.push(pitches.at(-1)! > pitches[0]! ? 'rises' : 'falls') } } })
    const sound = { make: (make: (play: unknown, to: unknown, at: number) => void) => make(play, null, 0) } as unknown as Sound
    for (const order of ['stay', 'follow'] as const) leavesSound.moments[order]!(sound, bot.chapter)
    expect(notes).toEqual(['falls', 'rises'])
  })

  it('is still while the leaves turn: no bird, no crowd and no drum', () => {
    const bot = at('leaves')
    bot.feed()
    expect(bot.state.gold).not.toBeNull()
    bot.until(() => {
      expect(air(bot)).toMatchObject({ place: 'quiet', danger: 0 })
      expect(heard(bot)).toEqual([])
      return bot.state.gold! > GOLD_SECONDS - 0.1
    }, {}, 20)
    bot.wait(0.3)
    expect(air(bot).place).toBe('pasture')
    expect(heard(bot)).toEqual(['cattle', 'crowd'])
  })

  it('rings with iron while Canda fights a brother, and then there is nothing at all', () => {
    // He stands far away, and does nothing.
    const bot = at('field', leaders.silent)
    bot.until(() => bot.state.hunt.time > 0, {}, 60)
    expect(heard(bot)).toContain('iron')
    const level = air(bot).sources!.iron!.level
    expect(level).toBeGreaterThan(0.2)
    bot.until(() => {
      const lost = bot.state.brothers.some(b => b.at === 'lost')
      if (!lost) expect(heard(bot)).toContain('iron')
      return lost
    }, {}, CANDA_NEEDS + 1)
    expect(heard(bot)).toEqual([])
    // For as long as one holds his breath.
    const stopped = bot.seconds
    bot.until(() => { expect([air(bot).danger, heard(bot)]).toEqual([0, []]); return bot.seconds > stopped + 2.5 }, {}, 4)
    bot.wait(1)
    expect(heard(bot)).toContain('fire')
    expect(heard(bot)).not.toContain('iron')
  })

  it('crackles near the burning straw, and splashes in a wet field', () => {
    const bot = at('field'), [straw] = STRAW, loud = (x: number, z: number) => { Object.assign(bot.state.player, { x, z }); return air(bot).sources!.fire!.level }
    expect(loud(straw!.x + 1.5, straw!.z)).toBeGreaterThan(loud(48, 0) * 2)
    const field = at('soldiers')
    Object.assign(field.state.player, { x: WET_FIELDS[0]!.x, z: WET_FIELDS[0]!.z })
    expect(air(field).step!.on).toBe('water')
  })

  it('has drums only when there is a battle, and quicker ones when somebody is about to run', () => {
    const bot = at('soldiers')
    bot.wait(0.5)
    expect(air(bot).danger).toBe(0)
    bot.press({ order: true })
    bot.wait(0.2)
    const calm = air(bot).danger
    expect(calm).toBeGreaterThan(0)
    until(bot, 'gather')
    expect(air(bot).danger).toBeGreaterThan(calm + 0.15)
  })
})
