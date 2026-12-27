import { describe, expect, it } from 'vitest'
import { chapterInfo, readSave, resultKey } from '../src/chapters'
import { HerdsmenChapter, type HerdsmenState } from '../src/sim/herdsmen/rules'
import { PondChapter } from '../src/sim/pond/rules'
import { Bot as HerdsmenBot } from './herdsmen/bot'
import { Bot } from './pond/bot'
import VERSION_1 from './pond/save-version-1.json?raw'

describe('a saved game', () => {
  it('from version 1 goes on in the same scene of Chapter 1', () => {
    // Written by the game as it was before Chapter 2: Deva is warned, the cloth is still on the stone, the search begins.
    const save = readSave(VERSION_1)!
    expect(save).toMatchObject({ version: 2, chapter: 'pond' })
    const chapter = chapterInfo(save.chapter).start(save, () => null)
    expect(chapter).toBeInstanceOf(PondChapter)
    expect(chapter.state.scene).toBe('search')

    const bot = new Bot(chapter as PondChapter)
    expect(bot.state).toMatchObject({ cloth: 'ground', player: { place: 'hollow' } })
    expect(bot.state.friends.filter(f => f.mood !== 'playing').map(f => f.name)).toEqual(['deva'])
    bot.survive()
    expect(bot.state.scene).toBe('silence')
  })

  it('of Chapter 2 goes on from every checkpoint, after the page was closed', () => {
    // As main.ts does it: whatever is stored last is what the next visit finds.
    let stored = ''
    const scenes: string[] = [], visit = new HerdsmenBot(new HerdsmenChapter(null, { saved: ['deva'], clothKept: true }))
    visit.playWell(() => {
      if (!visit.chapter.takeEvents().some(e => e.type === 'checkpoint')) return
      stored = JSON.stringify(visit.chapter.toSave())
      const again = chapterInfo('herdsmen').start(readSave(stored), () => '{"saved":["nanda"],"clothKept":false}')
      const { scene, told, signs, thorn, pond, men } = visit.state
      expect(again.state).toMatchObject({ scene, told, signs, thorn, pond, sena: { with: visit.state.sena.with } })
      expect((again.state as HerdsmenState).men).toHaveLength(men.length)
      scenes.push(again.state.scene)
    })
    expect(scenes).toEqual(['herd', 'tracks', 'fire', 'choice', 'flute', 'wayHome', 'cattle'])

    // The last one can be played to its end, with the same Chapter 1 behind it.
    const last = new HerdsmenBot(chapterInfo('herdsmen').start(readSave(stored), () => null) as HerdsmenChapter)
    last.atDusk()
    expect(last.state.pond).toEqual({ saved: ['deva'], clothKept: true })
    expect(last.chapter.result).toEqual({ sena: 'home', told: 'everything' })
  })

  it('leaves the result of each chapter where the next one looks for it', () => {
    expect([resultKey('pond'), resultKey('herdsmen')]).toEqual(['pandukabhaya.chapter1', 'pandukabhaya.chapter2'])
  })

  it('is written as version 2 and names its chapter', () => {
    const save = new PondChapter().toSave()
    expect(save).toMatchObject({ version: 2, chapter: 'pond', state: { scene: 'prologue' } })
  })

  it.each(['{"version":2,"chapter":"pond","state":{}}', '{"version":2,"chapter":"herdsmen","state":{"scene":"flute"}}', '{"version":2,"chapter":"nowhere","state":{}}', '{"version":2,"state":null}', 'null', '[]'])('is ignored when damaged: %s', json => {
    expect(readSave(json)).toBeNull()
  })
})
