import { describe, expect, it } from 'vitest'
import { readSave } from '../../src/chapters'
import type { GameEvent } from '../../src/sim/chapter'
import { noInput } from '../../src/sim/player'
import { PondChapter } from '../../src/sim/pond/rules'
import { heightAt } from '../../src/sim/pond/world'
import { Bot, DT } from './bot'

const start = () => new Bot(new PondChapter())
const atWarning = () => { const bot = start(); bot.toWarning(); return bot }
const lineIds = (events: GameEvent[]) => events.flatMap(e => (e.type === 'line' ? [e.id] : []))

describe('Chapter 1', () => {
  it('can be played to the end with all four friends saved', () => {
    const bot = atWarning()
    bot.leaveTree()
    bot.warn('deva'); bot.warn('sumana')
    bot.runRound({ x: 16, z: 11.6 }); bot.act()
    bot.warn('vela'); bot.warn('nanda')
    bot.hide()
    expect(bot.state.scene).toBe('search')
    expect(bot.state.cloth).toBe('worn')
    expect(bot.state.countdown).toBeGreaterThan(5)
    bot.survive()
    expect(bot.state.scene).toBe('silence')
    bot.wait(2)
    bot.home()
    expect(bot.state.scene).toBe('epilogue')
    expect(bot.chapter.saved).toBe(4)
    expect(bot.state.retries).toBe(0)
    expect(lineIds(bot.chapter.takeEvents())).toContain('captain.lie')
  })

  it('never makes the men walk through deep water', () => {
    const bot = atWarning()
    const step = bot.chapter.step.bind(bot.chapter)
    let deepest = 0
    bot.chapter.step = (input, dt) => {
      step(input, dt)
      // The first man is left out: he walks on the log.
      for (const man of bot.state.men.slice(1)) deepest = Math.min(deepest, heightAt(man.x, man.z))
    }
    bot.until(() => bot.state.scene === 'search', {}, 70)
    bot.survive()
    bot.wait(2); bot.home()
    expect(bot.state.scene).toBe('epilogue')
    expect(deepest).toBeGreaterThan(-0.3)
  })

  it('gives him 40 seconds from the shout until the men arrive', () => {
    const bot = atWarning(), from = bot.seconds
    bot.until(() => lineIds(bot.chapter.takeEvents()).includes('captain.there'), {}, 70)
    expect(bot.seconds - from).toBeCloseTo(40, 1)
  })

  it('catches a boy who stands in the open when the men come', () => {
    const bot = atWarning()
    bot.leaveTree()
    bot.until(() => bot.state.caught > 0, {}, 70)
    expect(bot.state.countdown).toBeLessThan(0)
  })

  it('catches a boy who keeps his head up during the search, then starts the search again', () => {
    const bot = atWarning()
    bot.until(() => bot.state.scene === 'search', {}, 70)
    bot.until(() => bot.state.caught > 0, {}, 30)
    bot.wait(4)
    expect(bot.state).toMatchObject({ scene: 'search', caught: 0, retries: 1, seen: 0 })
    bot.survive()
    expect(bot.state.scene).toBe('silence')
  })

  it('makes the search harder when the cloth is left behind, but still possible', () => {
    const left = atWarning(), taken = atWarning()
    left.until(() => left.state.scene === 'search', {}, 70)
    expect(left.state.cloth).toBe('ground')
    taken.leaveTree(); taken.runRound({ x: 16, z: 11.6 }); taken.act(); taken.hide()
    expect(left.chapter.looksPlanned.length).toBeGreaterThan(taken.chapter.looksPlanned.length)
    const before = { left: left.seconds, taken: taken.seconds }
    left.survive(); taken.survive()
    expect(left.state.scene).toBe('silence')
    expect(taken.state.scene).toBe('silence')
    expect(left.seconds - before.left).toBeGreaterThan((taken.seconds - before.taken) * 1.4)
  })

  it('does not let him hold his breath through the whole search', () => {
    const bot = atWarning()
    bot.until(() => bot.state.scene === 'search', {}, 70)
    bot.until(() => bot.state.caught > 0, { down: true }, 80)
  })

  it('forces him up when his breath runs out', () => {
    const bot = start()
    bot.chapter.begin()
    bot.goTo({ x: 0, z: 0 }, 1)
    bot.until(() => bot.state.player.gasping, { down: true }, 20)
    bot.until(() => bot.state.player.breath > 0.05, { down: true }, 5)
    expect(bot.state.player.y).toBeGreaterThan(-1.2)
  })

  it('continues from a saved checkpoint', () => {
    const bot = atWarning()
    const save = readSave(JSON.stringify(bot.chapter.toSave()))
    const again = new Bot(new PondChapter(save))
    expect(again.state.scene).toBe('warning')
    again.until(() => again.state.scene === 'search', {}, 70)
  })

  it.each([null, '', 'nonsense', '{}', '{"version":9,"state":{}}', '{"version":1,"state":null}'])('ignores a damaged save: %s', json => {
    expect(readSave(json)).toBeNull()
  })

  it('plays the same at 30 and 144 frames per second', () => {
    for (const dt of [1 / 30, 1 / 144]) {
      const chapter = new PondChapter()
      chapter.begin()
      const from = { ...chapter.state.player }
      for (let t = 0; t < 2; t += dt) chapter.step({ ...noInput(), moveX: -0.6, moveZ: -0.2, run: true }, dt)
      expect(Math.hypot(chapter.state.player.x - from.x, chapter.state.player.z - from.z)).toBeCloseTo(5.9, 0)
    }
    expect(DT).toBeLessThan(0.02)
  })
})
