import { describe, expect, it } from 'vitest'
import { herdsmenSound } from '../../src/audio/herdsmen'
import { DATTAS_TUNE } from '../../src/audio/tunes'
import { HerdsmenChapter } from '../../src/sim/herdsmen/rules'
import { CAMP, HOUSE } from '../../src/sim/herdsmen/world'
import { Bot } from './bot'

const start = () => new Bot(new HerdsmenChapter())
const heard = (bot: Bot) => herdsmenSound.air(bot.chapter).sources ?? {}
const at = (bot: Bot, { x, z }: { x: number; z: number }) => Object.assign(bot.state.player, { x, z })
/** After the lie, when the dogs bark. */
const afterLie = () => { const bot = start(); bot.toDogs([], 0); return bot }
const inTheRock = () => { const bot = afterLie(); bot.until(bot.scene('wayHome'), {}, 60); return bot }

describe("Datta's flute", () => {
  it('can be heard from the house, and is louder the nearer he is', () => {
    const bot = afterLie(), levels = [HOUSE.door, { x: 0, z: 0 }, { x: 40, z: 6 }].map(p => { at(bot, p); return heard(bot).flute!.level })
    expect(levels[0]).toBeGreaterThan(0.1)
    expect(levels[1]).toBeGreaterThan(levels[0]! * 1.5)
    expect(levels[2]).toBeGreaterThan(levels[1]! * 1.5)
    expect(levels[2]).toBeLessThanOrEqual(1)
    expect(heard(bot).flute).toMatchObject({ x: expect.closeTo(CAMP.x, -1), z: expect.closeTo(CAMP.z, -1) })
  })

  it('stops for good soon after he is in the split rock', () => {
    const bot = inTheRock()
    bot.wait(2.9)
    expect(heard(bot).flute).toBeDefined()
    bot.wait(0.2)
    expect(heard(bot).flute).toBeUndefined()
  })

  it('stops in the middle of a note, before the tune has come to rest', () => {
    // The tune begins again with the scene, and he plays for three seconds.
    let seconds = 0
    const cut = DATTAS_TUNE.notes.findIndex(([, beats]) => (seconds += beats * DATTAS_TUNE.beat) > 3), [step, beats] = DATTAS_TUNE.notes[cut]!
    expect(step).not.toBeNull()
    expect(seconds - 3).toBeGreaterThan(0.15)
    expect(3 - (seconds - beats * DATTAS_TUNE.beat)).toBeGreaterThan(0.15)
    expect(cut).toBeLessThan(DATTAS_TUNE.notes.length / 2)
  })

  it('is shown on screen too: how loud it is, and that it has stopped', () => {
    const bot = inTheRock()
    expect(bot.chapter.hud.flute!.level).toBeCloseTo(heard(bot).flute!.level)
    bot.wait(3.1)
    expect(bot.chapter.hud.flute).toEqual({ level: 0 })
    bot.wait(8, { down: true })
    expect(bot.chapter.hud.flute).toBeNull()
  })

  it('has its sign on screen from the moment he first notices it', () => {
    const bot = start()
    bot.chapter.begin()
    bot.act()
    expect(bot.chapter.hud.flute).toBeNull()
    bot.goTo({ x: 0, z: -4 }, 2)
    bot.goTo({ x: 30, z: 2 }, 2)
    expect(bot.chapter.hud.flute!.level).toBeGreaterThan(0.3)
  })
})

describe('what else can be heard', () => {
  it('is Sena, singing, only when he suspects nothing', () => {
    const lied = afterLie(), told = start()
    told.toDogs(['prints', 'dog', 'ashes'], 1)
    expect(heard(lied).song).toMatchObject({ x: lied.state.sena.x, z: lied.state.sena.z })
    expect(heard(told).song).toBeUndefined()
    lied.until(lied.scene('wayHome'), {}, 60)
    expect(heard(lied).song).toBeUndefined()
  })

  it('is the men\'s dogs, but not in the silence after the flute', () => {
    const bot = afterLie()
    expect(heard(bot).hounds).toBeDefined()
    bot.until(bot.scene('wayHome'), {}, 60)
    bot.wait(4)
    expect(heard(bot).hounds).toBeUndefined()
    expect(herdsmenSound.air(bot.chapter).danger).toBe(0)
  })

  it('is the cattle, which he walks with in the morning', () => {
    const bot = start()
    bot.chapter.begin()
    bot.act()
    bot.goTo({ x: -30, z: 2 }, 2)
    expect(heard(bot).cattle!.level).toBeGreaterThan(0.4)
  })

  it('is his own step: grass, water, and hardly anything when he is low', () => {
    const bot = afterLie(), step = () => herdsmenSound.air(bot.chapter).step
    const path = (at(bot, { x: -45, z: 5 }), step())
    expect(path).toEqual({ on: 'path', level: 1 })
    at(bot, { x: -30, z: 18 })
    expect(step()!.on).toBe('grass')
    bot.press({ down: true })
    expect(step()!.level).toBeLessThan(0.5)
    at(bot, { x: -24, z: 1 })
    expect(step()!.on).toBe('water')
  })
})
