import { describe, expect, it } from 'vitest'
import list from '../src/audio/voice/si.json'
import { recordings } from '../src/audio/voice/si'
import { HerdsmenChapter } from '../src/sim/herdsmen/rules'
import { lines } from '../src/text/lines'
import { Subtitles } from '../src/ui/subtitles'
import { texts } from '../tools/voice/texts'
import { Bot, careful, CAREFUL_ROUTE, nearPerfect, RUNNERS_ROUTE, type Style } from './herdsmen/bot'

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

describe('the moment when the flute stops', () => {
  /** Plays until ten seconds after it, and returns the seconds between the flute and the nearest voice before and after. */
  function quietAround(choose: 0 | 1, reach: (bot: Bot) => void) {
    const bot = new Bot(new HerdsmenChapter()), { chapter } = bot, spoken: { from: number; to: number }[] = []
    let now = 0, stopped = 0
    const subtitles = new Subtitles(id => {
      const { seconds } = recordings.get(lines[id].si)!
      spoken.push({ from: now, to: now + seconds })
      return seconds
    })
    bot.toDogs(['prints', 'dog', 'ashes', 'friend'], choose)
    const step = chapter.step.bind(chapter)
    chapter.step = (input, dt) => {
      step(input, dt)
      now += dt
      for (const event of chapter.takeEvents()) {
        if (event.type === 'scene') { subtitles.hush(); spoken.forEach(s => { s.to = Math.min(s.to, now) }) }
        if (event.type === 'line') subtitles.say(event.id)
        if (event.type === 'moment' && event.name === 'fluteStops') stopped = now
      }
      subtitles.update(dt)
    }
    reach(bot)
    bot.wait(10, { down: true })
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
