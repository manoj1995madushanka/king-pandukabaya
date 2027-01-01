import { describe, expect, it, vi } from 'vitest'
import { chapterInfo, readSave, resultKey } from '../src/chapters'
import { HerdsmenChapter, type HerdsmenState } from '../src/sim/herdsmen/rules'
import { LeavesChapter, type LeavesState } from '../src/sim/leaves/rules'
import { PondChapter } from '../src/sim/pond/rules'
import { TeacherChapter, type TeacherState } from '../src/sim/teacher/rules'
import { Bot as HerdsmenBot } from './herdsmen/bot'
import { leaders } from './leader'
import { Bot as LeavesBot } from './leaves/bot'
import { Bot } from './pond/bot'
import VERSION_1 from './pond/save-version-1.json?raw'
import { Bot as TeacherBot } from './teacher/bot'
import { start } from './teacher/starts'

// Whole games are played here. A busy computer needs more than the usual five seconds.
vi.setConfig({ testTimeout: 30_000 })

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

  it('of Chapter 3 goes on from every checkpoint, after the page was closed', () => {
    const saves: string[] = [], bot = start('everything'), { chapter } = bot, step = chapter.step.bind(chapter)
    const keep = () => { if (chapter.takeEvents().some(e => e.type === 'checkpoint')) saves.push(JSON.stringify(chapter.toSave())) }
    chapter.step = (input, dt) => { step(input, dt); keep() }
    chapter.begin()
    keep()
    bot.playAll(['rice', 'tank', 'forest'])
    const scenes = saves.map(json => { const s = readSave(json)!.state as TeacherState; return s.scene + s.helped.length })
    expect(scenes).toEqual(['name0', 'sword0', 'bow0', 'road0', 'road1', 'road2', 'road3', 'mountain3', 'fires3'])

    // Each one can be played to its end, whatever has happened in the first two chapters since then.
    for (const json of saves) {
      const again = new TeacherBot(chapterInfo('teacher').start(readSave(json), () => null) as TeacherChapter), { scene, helped } = again.state
      expect(again.state.past).toEqual(bot.state.past)
      if (scene === 'name') again.sayName()
      if (again.state.scene === 'sword') again.learnSword()
      if (again.state.scene === 'bow') again.shootPots()
      again.toMountain()
      if (again.state.scene === 'mountain') { again.lastFight(); again.toFires() }
      again.playFlute()
      expect(again.chapter.result, scene).toEqual({ helped })
    }
  })

  it('of Chapter 4 goes on from every checkpoint, after the page was closed', () => {
    const saves: string[] = [], bot = new LeavesBot(new LeavesChapter(null, { helped: ['forest', 'rice'] }), leaders.careful), { chapter } = bot, step = chapter.step.bind(chapter)
    const keep = () => { if (chapter.takeEvents().some(e => e.type === 'checkpoint')) saves.push(JSON.stringify(chapter.toSave())) }
    chapter.step = (input, dt) => { step(input, dt); keep() }
    chapter.begin()
    keep()
    bot.playAll('try')
    const scenes = saves.map(json => (readSave(json)!.state as LeavesState).scene)
    expect(scenes).toEqual(['wagon', 'leaves', 'soldiers', 'flags', 'field', 'father', 'river'])

    // Each one can be played to its end, whatever has happened in Chapter 3 since then. What is over stays as it was.
    for (const json of saves) {
      const again = new LeavesBot(chapterInfo('leaves').start(readSave(json), () => '{"helped":[]}') as LeavesChapter, leaders.careful), from = scenes.indexOf(again.state.scene)
      expect(again.state.helped).toEqual(['forest', 'rice'])
      const plays = [() => again.sayName(), () => again.feed(), () => again.answer('try'), () => again.fight(), () => again.evening(), () => again.meetBrothers(), () => again.toFather(), () => again.toBoat()]
      for (const play of plays.slice([0, 1, 3, 4, 5, 6, 7][from]!)) play()
      const { result } = again.chapter
      expect(result, scenes[from]).toMatchObject({ word: 'try' })
      if (from >= scenes.indexOf('father')) expect(result).toEqual(chapter.result)
    }
  })

  it('leaves the result of each chapter where the next one looks for it', () => {
    expect((['pond', 'herdsmen', 'teacher', 'leaves'] as const).map(resultKey)).toEqual([1, 2, 3, 4].map(n => `pandukabhaya.chapter${n}`))
  })

  it('is written as version 2 and names its chapter', () => {
    const save = new PondChapter().toSave()
    expect(save).toMatchObject({ version: 2, chapter: 'pond', state: { scene: 'prologue' } })
  })

  it.each(['{"version":2,"chapter":"pond","state":{}}', '{"version":2,"chapter":"herdsmen","state":{"scene":"flute"}}', '{"version":2,"chapter":"teacher","state":{"scene":"road"}}', '{"version":2,"chapter":"leaves","state":{"scene":"field"}}', '{"version":2,"chapter":"nowhere","state":{}}', '{"version":2,"state":null}', 'null', '[]'])('is ignored when damaged: %s', json => {
    expect(readSave(json)).toBeNull()
  })
})
