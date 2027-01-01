import { describe, expect, it } from 'vitest'
import list from '../src/audio/voice/si.json'
import { recordings } from '../src/audio/voice/si'
import { HerdsmenChapter } from '../src/sim/herdsmen/rules'
import { type LineId, lines } from '../src/text/lines'
import { Subtitles } from '../src/ui/subtitles'
import { texts } from '../tools/voice/texts'
import { DATTAS_TUNE } from '../src/audio/tunes'
import type { Chapter } from '../src/sim/chapter'
import { TUNE_SECONDS } from '../src/sim/teacher/rules'
import { Bot, careful, CAREFUL_ROUTE, nearPerfect, RUNNERS_ROUTE, type Style } from './herdsmen/bot'
import { GOLD_SECONDS, LeavesChapter } from '../src/sim/leaves/rules'
import { LASTS, type Told } from '../src/sim/leaves/talk'
import { leaders } from './leader'
import { Bot as LeavesBot } from './leaves/bot'
import { players } from './teacher/bot'
import { atTheMountain } from './teacher/starts'

const files = Object.keys(import.meta.glob('../src/audio/voice/si/*.mp3')).map(path => path.split('/').at(-1)!.replace(/\.mp3$/, ''))
const read = [...texts('si')]

describe('the Sinhala voice', () => {
  // If this fails, a text was changed or added: run "npm run voice".
  it.each(read)('has recorded %s as it is written now', (name, text) => {
    expect(list[name as keyof typeof list]?.text).toBe(text)
    expect(files).toContain(name)
    expect(recordings.get(text)?.url).toBeTruthy()
  })

  it('has no recordings that nobody hears', () => {
    expect(Object.keys(list).sort()).toEqual([...texts('si').keys()].sort())
    expect(files.sort()).toEqual(Object.keys(list).sort())
  })

  it('speaks at a speed that people can follow', () => {
    for (const [name, { text, seconds }] of Object.entries(list)) {
      const letters = text.replace(/[^\u0D80-\u0DFF]/g, '').length
      expect(letters / seconds, name).toBeGreaterThan(4)
      expect(letters / seconds, name).toBeLessThan(19)
    }
  })
})

/** Hears everything that is said from now on, with the real lengths of the recordings, and when each thing happens. As main.ts does it. */
function listenTo(chapter: Chapter) {
  const heard = { now: 0, spoken: [] as { id: LineId; from: number; to: number }[], said: [] as LineId[], at: {} as Record<string, number> }, step = chapter.step.bind(chapter)
  const subtitles = new Subtitles(id => {
    const { seconds } = recordings.get(lines[id].si)!
    heard.spoken.push({ id, from: heard.now, to: heard.now + seconds })
    return seconds
  })
  chapter.step = (input, dt) => {
    step(input, dt)
    heard.now += dt
    for (const event of chapter.takeEvents()) {
      if (event.type === 'scene' || event.type === 'quiet') { subtitles.hush(); heard.spoken.forEach(s => { s.to = Math.min(s.to, heard.now) }) }
      if (event.type === 'line') { heard.said.push(event.id); subtitles.say(event.id) }
      if (event.type === 'moment') heard.at[event.name] = heard.now
      if (event.type === 'scene') heard.at[event.scene] = heard.now
    }
    subtitles.update(dt)
  }
  return heard
}

describe('the moment when the flute stops', () => {
  /** Plays until ten seconds after it, and returns the seconds between the flute and the nearest voice before and after. */
  function quietAround(choose: 0 | 1, reach: (bot: Bot) => void) {
    const bot = new Bot(new HerdsmenChapter())
    bot.toDogs(['prints', 'dog', 'ashes', 'friend'], choose)
    const heard = listenTo(bot.chapter), { spoken } = heard
    reach(bot)
    bot.wait(10, { down: true })
    const stopped = heard.at.fluteStops!
    expect(stopped).toBeGreaterThan(0)
    expect(spoken.some(s => s.from < stopped && s.to > stopped)).toBe(false)
    return { before: stopped - Math.max(...spoken.filter(s => s.to <= stopped).map(s => s.to)), after: Math.min(...spoken.filter(s => s.from >= stopped).map(s => s.from)) - stopped }
  }
  const bring = (route: typeof CAREFUL_ROUTE, style: Style) => (bot: Bot) => bot.reachSena(route, style)

  it.each([
    ['he brings Sena, who knew', 1, bring(CAREFUL_ROUTE, careful)],
    ['he brings Sena, who did not know', 0, bring(RUNNERS_ROUTE, nearPerfect)],
    ['Sena is lost', 0, (bot: Bot) => bot.until(bot.scene('wayHome'), {}, 60)],
  ] as const)('nobody talks over it when %s', (_, choose, reach) => {
    const { before, after } = quietAround(choose, reach)
    expect(before).toBeGreaterThan(0.1)
    expect(after).toBeGreaterThan(1)
  })
})

describe('the tune that Aba plays to its end', () => {
  it('is as long as the rules think', () => {
    const { beat, notes } = DATTAS_TUNE, sounding = notes.slice(0, -1)
    expect(notes.at(-1)![0]).toBeNull()
    expect(sounding.reduce((sum, [, beats]) => sum + beats * beat, 0)).toBeCloseTo(TUNE_SECONDS, 1)
  })

  it.each(['nearPerfect', 'beginner'] as const)('nobody talks from its first note until two seconds after its last (%s)', who => {
    const bot = atTheMountain(['tank', 'forest', 'rice'], 'feet', players[who])
    bot.lastFight()
    const heard = listenTo(bot.chapter)
    bot.toFires()
    bot.playFlute()
    const { tune, epilogue } = heard.at, quiet = tune! + TUNE_SECONDS + 2
    // On the way up they did talk, and Aba was still speaking when he put the flute to his lips.
    expect(heard.spoken.length).toBeGreaterThan(3)
    expect(heard.spoken.some(s => s.to > tune! + 0.001)).toBe(false)
    // The epilogue is read aloud as soon as it is there.
    expect(epilogue).toBeGreaterThanOrEqual(quiet)
  })
})

describe('the talks of Chapter 4', () => {
  it.each(Object.keys(LASTS) as Told[])('lets "%s" finish, in both languages', id => {
    const { si, en } = lines[id], needs = Math.max(1.5 + en.length * 0.052, recordings.get(si)!.seconds + 0.3)
    expect(LASTS[id]).toBeGreaterThanOrEqual(needs)
    // Nobody waits long after it.
    expect(LASTS[id]).toBeLessThan(needs + 0.5)
  })

  it.each([['promise', 'nearPerfect'], ['try', 'silent']] as const)('all of them are heard to their end, and nobody speaks while the leaves turn to gold: %s, %s', (word, who) => {
    const bot = new LeavesBot(new LeavesChapter(null, { helped: ['tank', 'rice'] }), leaders[who]), heard = listenTo(bot.chapter)
    bot.sayName()
    bot.feed()
    const gold = heard.now
    bot.until(() => bot.state.gold! > GOLD_SECONDS)
    expect(heard.spoken.some(s => s.to > gold + 0.05)).toBe(false)
    for (const play of [() => bot.answer(word), () => bot.fight(), () => bot.evening(), () => bot.meetBrothers(), () => bot.toFather(), () => bot.toBoat()]) play()
    const told = (id: LineId) => id in LASTS
    expect(heard.spoken.filter(s => told(s.id)).map(s => s.id)).toEqual(heard.said.filter(told))
    expect(heard.spoken.filter(s => told(s.id) && s.to < s.from + recordings.get(lines[s.id].si)!.seconds - 0.05).map(s => s.id)).toEqual([])
    expect(heard.said.filter(told).length).toBeGreaterThan(25)
  })
})
