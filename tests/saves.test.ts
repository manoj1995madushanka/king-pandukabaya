import { describe, expect, it } from 'vitest'
import { chapterInfo, readSave } from '../src/chapters'
import { PondChapter } from '../src/sim/pond/rules'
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

  it('is written as version 2 and names its chapter', () => {
    const save = new PondChapter().toSave()
    expect(save).toMatchObject({ version: 2, chapter: 'pond', state: { scene: 'prologue' } })
  })

  it.each(['{"version":2,"chapter":"pond","state":{}}', '{"version":2,"chapter":"nowhere","state":{}}', '{"version":2,"state":null}', 'null', '[]'])('is ignored when damaged: %s', json => {
    expect(readSave(json)).toBeNull()
  })
})
