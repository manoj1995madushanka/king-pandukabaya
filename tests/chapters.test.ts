import { describe, expect, it } from 'vitest'
import { chapterAfter, chapterInfo, chapters, suggested } from '../src/chapters'
import type { ChapterId } from '../src/sim/chapter'
import { HerdsmenChapter, type HerdsmenState } from '../src/sim/herdsmen/rules'
import { BROTHERS } from '../src/sim/leaves/brothers'
import { LeavesChapter, type LeavesState } from '../src/sim/leaves/rules'
import { TeacherChapter, type TeacherState } from '../src/sim/teacher/rules'

const stored = (results: Partial<Record<ChapterId, string>>) => (id: ChapterId) => results[id] ?? null
const POND = '{"saved":["deva"],"clothKept":false}'

describe('the list of chapters', () => {
  it('leads from the pond to the herdsmen, to the teacher and to the golden leaves, and no further yet', () => {
    expect(chapters.map(c => c.id)).toEqual(['pond', 'herdsmen', 'teacher', 'leaves'])
    expect(chapterAfter('pond')?.id).toBe('herdsmen')
    expect(chapterAfter('herdsmen')?.id).toBe('teacher')
    expect(chapterAfter('teacher')?.id).toBe('leaves')
    expect(chapterAfter('leaves')).toBeNull()
  })

  it('suggests the first chapter that has not been finished', () => {
    expect(suggested(stored({})).id).toBe('pond')
    expect(suggested(stored({ pond: POND })).id).toBe('herdsmen')
    expect(suggested(stored({ herdsmen: '{"sena":"home","told":"feet"}' })).id).toBe('pond')
    expect(suggested(stored({ pond: POND, herdsmen: '{}' })).id).toBe('teacher')
    expect(suggested(stored({ pond: POND, herdsmen: '{}', teacher: '{}' })).id).toBe('leaves')
    expect(suggested(stored({ pond: POND, herdsmen: '{}', teacher: '{}', leaves: '{}' })).id).toBe('pond')
  })

  it('starts Chapter 2 with what happened in Chapter 1', () => {
    const chapter = chapterInfo('herdsmen').start(null, stored({ pond: POND }))
    expect(chapter).toBeInstanceOf(HerdsmenChapter)
    expect((chapter.state as HerdsmenState).pond).toEqual({ saved: ['deva'], clothKept: false })
    expect((chapterInfo('herdsmen').start(null, stored({})).state as HerdsmenState).pond).toEqual({ saved: ['sumana', 'vela'], clothKept: true })
  })

  it('starts Chapter 3 with what happened in both of them', () => {
    const start = (results: Parameters<typeof stored>[0]) => chapterInfo('teacher').start(null, stored(results))
    expect(start({})).toBeInstanceOf(TeacherChapter)
    expect((start({ pond: POND, herdsmen: '{"sena":"lost","told":"tracks"}' }).state as TeacherState).past).toEqual({ saved: ['deva'], sena: 'lost', told: 'tracks' })
    for (const herdsmen of [undefined, '{', '{"sena":"asleep","told":"feet"}']) expect((start({ herdsmen }).state as TeacherState).past).toEqual({ saved: ['sumana', 'vela'], sena: 'home', told: 'feet' })
  })

  it('starts Chapter 4 with whom he helped in Chapter 3', () => {
    const start = (teacher?: string) => chapterInfo('leaves').start(null, stored({ teacher }))
    expect(start()).toBeInstanceOf(LeavesChapter)
    expect((start('{"helped":["forest"]}').state as LeavesState).helped).toEqual(['forest'])
    for (const damaged of [undefined, '{', '{"helped":"all"}']) expect((start(damaged).state as LeavesState).helped).toEqual(['tank', 'rice'])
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

describe('the pages of Chapter 3', () => {
  const { pages, start } = chapterInfo('teacher')
  const opening = (sena: string, told: string) => pages.opening(start(null, stored({ herdsmen: JSON.stringify({ sena, told }) })).state)

  it('open with what became of Sena, and with how the princes heard of him', () => {
    const texts = (sena: string, told: string) => opening(sena, told).map(p => p.text.en).join(' ')
    expect(texts('home', 'feet')).toContain('He is alive, somewhere far away')
    expect(texts('lost', 'feet')).toContain('his mother still put out his bowl')
    expect(texts('home', 'feet')).toContain('It took them four years')
    for (const told of ['uneasy', 'tracks', 'everything']) expect(texts('lost', told)).toContain('Every year they came back')
    for (const sena of ['home', 'lost']) for (const told of ['feet', 'everything']) {
      expect(texts(sena, told)).toContain('says his name any more')
      expect(opening(sena, told)).toHaveLength(5)
      for (const { painting } of opening(sena, told)) expect(painting).toMatch(/^<svg/)
    }
  })

  it('end in eight ways: who came, what became of the others, and the name', () => {
    const groups = [[], ['tank'], ['forest'], ['rice'], ['tank', 'forest'], ['tank', 'rice'], ['forest', 'rice'], ['tank', 'forest', 'rice']]
    const ends = groups.map(helped => pages.ending({ helped }, 'en'))
    expect(new Set(ends.map(e => e.lines[0])).size).toBe(8)
    expect(new Set(ends.map(e => e.lines[1])).size).toBe(8)
    expect(new Set(ends.map(e => e.painting)).size).toBe(8)
    for (const { lines, next } of ends) expect([lines.length, lines[2], next]).toEqual([3, ends[0]!.lines[2], undefined])
    expect(ends[5]!.lines[0]).toMatch(/^Uttara and Bharana/)
    expect(ends[5]!.lines[1]).toMatch(/^Gutta found his daughter/)
    expect(ends[0]!.lines[1]).toMatch(/dry fields.*at dawn.*hungry/)
    // The order in which he helped them does not matter.
    expect(pages.ending({ helped: ['rice', 'tank'] }, 'en').lines).toEqual(ends[5]!.lines)
  })
})

describe('the pages of Chapter 4', () => {
  const { pages, start } = chapterInfo('leaves')
  const end = (word: string, brothers: readonly string[], men = 6) => pages.ending({ word, brothers, men }, 'en')
  const opening = (helped: string[]) => pages.opening(start(null, stored({ teacher: JSON.stringify({ helped }) })).state)

  it('open with those who came with him, and with hunger', () => {
    expect(opening([])[0]!.text.en).toContain('Canda was the only one')
    expect(opening(['forest'])[0]!.text.en).toContain('Canda and Gutta walked at his side')
    // The order in which he helped them does not matter.
    expect(opening(['rice', 'tank'])).toEqual(opening(['tank', 'rice']))
    expect(opening([]).map(p => p.text.en).join(' ')).toMatch(/twenty.*three days.*harvest.*Girikandasiva/)
    for (const { painting } of opening(['tank', 'forest', 'rice'])) expect(painting).toMatch(/^<svg/)
  })

  it('end in six ways for his word, and name every brother', () => {
    const groups = [BROTHERS, ['gaja', 'hansa'], []], ends = ['promise', 'try'].flatMap(word => groups.map(brothers => end(word, brothers)))
    expect(new Set(ends.map(e => e.lines[2])).size).toBe(6)
    expect(new Set(ends.map(e => e.painting)).size).toBe(3)
    expect(end('try', ['hansa', 'gaja']).lines[0]).toBe('Gaja and Hansa went home with Girikandasiva. Ravi, Megha, and Mayura did not.')
    expect(end('try', []).lines[0]).toContain('alone, with five flags')
    for (const { lines, next } of ends) { expect([lines.length, next]).toEqual([3, 'endNext']); expect(lines.join()).not.toMatch(/[{}]|\d/) }
  })

  it('count the men who are still there, in words', () => {
    const said = Array.from({ length: 13 }, (_, men) => end('try', [], men).lines[1]!)
    expect(new Set(said).size).toBe(13)
    expect([said[0], said[1], said[12]].map(text => text!.match(/nobody|one|twelve/)![0])).toEqual(['nobody', 'one', 'twelve'])
  })
})
