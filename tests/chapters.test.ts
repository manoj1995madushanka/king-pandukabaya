import { describe, expect, it } from 'vitest'
import { chapterAfter, chapterInfo, chapters, suggested } from '../src/chapters'
import type { ChapterId } from '../src/sim/chapter'
import { HerdsmenChapter, type HerdsmenState } from '../src/sim/herdsmen/rules'

const stored = (results: Partial<Record<ChapterId, string>>) => (id: ChapterId) => results[id] ?? null
const POND = '{"saved":["deva"],"clothKept":false}'

describe('the list of chapters', () => {
  it('leads from the pond to the herdsmen, and no further yet', () => {
    expect(chapters.map(c => c.id)).toEqual(['pond', 'herdsmen'])
    expect(chapterAfter('pond')?.id).toBe('herdsmen')
    expect(chapterAfter('herdsmen')).toBeNull()
  })

  it('suggests the first chapter that has not been finished', () => {
    expect(suggested(stored({})).id).toBe('pond')
    expect(suggested(stored({ pond: POND })).id).toBe('herdsmen')
    expect(suggested(stored({ herdsmen: '{"sena":"home","told":"feet"}' })).id).toBe('pond')
    expect(suggested(stored({ pond: POND, herdsmen: '{}' })).id).toBe('pond')
  })

  it('starts Chapter 2 with what happened in Chapter 1', () => {
    const chapter = chapterInfo('herdsmen').start(null, stored({ pond: POND }))
    expect(chapter).toBeInstanceOf(HerdsmenChapter)
    expect((chapter.state as HerdsmenState).pond).toEqual({ saved: ['deva'], clothKept: false })
    expect((chapterInfo('herdsmen').start(null, stored({})).state as HerdsmenState).pond).toEqual({ saved: ['sumana', 'vela'], clothKept: true })
  })
})

describe('the pages of Chapter 2', () => {
  const { pages, start } = chapterInfo('herdsmen')
  const opening = (pond?: string) => pages.opening(start(null, stored({ pond })).state).map(p => p.text.en)

  it('open with the cloth if it was left behind, and with a traveller if it was not', () => {
    const left = opening('{"saved":[],"clothKept":false}'), taken = opening('{"saved":[],"clothKept":true}')
    expect(left.join(' ')).toContain('red cloth')
    expect(left.join(' ')).not.toContain('traveller')
    expect(taken.join(' ')).toContain('traveller')
    expect(taken.join(' ')).not.toContain('red cloth')
    expect(left.filter((text, i) => text !== taken[i])).toHaveLength(1)
  })

  it('end in four different ways, and the truth costs the same whatever he said', () => {
    const end = (sena: string, told: string) => pages.ending({ sena, told }, 'en').lines.join(' ')
    const ends = [end('lost', 'feet'), end('lost', 'everything'), end('home', 'feet'), end('home', 'everything')]
    expect(new Set(ends).size).toBe(4)
    expect(ends[0]).toContain('You told him that your feet were sore. It was true.')
    expect(ends[1]).toContain('He knew, and he went to warn them all the same.')
    expect(ends[2]).toContain('You knew')
    expect(ends[3]).toContain('two people carry the secret')
    for (const sena of ['lost', 'home']) expect(end(sena, 'uneasy')).toBe(end(sena, 'everything'))
    for (const lines of ends) expect(lines).toContain('Datta, Sona and Mitta')
  })
})
