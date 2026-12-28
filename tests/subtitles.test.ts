import { describe, expect, it } from 'vitest'
import type { LineId } from '../src/text/lines'
import { Subtitles } from '../src/ui/subtitles'

/** Subtitles with a voice that needs this many seconds for a line, and none for the lines left out. */
function subtitles(voice: Partial<Record<LineId, number>> = {}) {
  const read: LineId[] = [], shown = new Subtitles(id => { read.push(id); return voice[id] ?? 0 })
  /** How long the line on screen stays there. */
  const stays = () => { const id = shown.now; let t = 0; while (shown.now === id && t < 30) { shown.update(0.01); t += 0.01 } return t }
  return { shown, read, stays, wait: (seconds: number) => { for (let t = 0; t < seconds; t += 0.01) shown.update(0.01) } }
}

describe('subtitles', () => {
  it('stay as long as it takes to read them, one after the other', () => {
    const { shown, stays } = subtitles()
    shown.say('aba.quiet'); shown.say('father.goodbye')
    shown.update(0.01)
    expect(shown.now).toBe('aba.quiet')
    const short = stays()
    expect(shown.now).toBe('father.goodbye')
    const long = stays()
    expect(short).toBeCloseTo(2.28, 1)
    expect(long).toBeCloseTo(4.41, 1)
    expect(shown.now).toBeNull()
  })

  it('wait for the voice to finish', () => {
    const { shown, stays, read } = subtitles({ 'aba.quiet': 6 })
    shown.say('aba.quiet'); shown.say('father.goodbye')
    shown.update(0.01)
    expect(stays()).toBeGreaterThan(6.2)
    expect(read).toEqual(['aba.quiet', 'father.goodbye'])
  })

  it('make room when something new happens', () => {
    const silent = subtitles(), spoken = subtitles({ 'father.goodbye': 6 })
    for (const { shown, wait } of [silent, spoken]) { shown.say('father.goodbye'); wait(1); shown.say('captain.there') }
    expect(silent.stays()).toBeCloseTo(0.9, 1)
    // A sentence that is almost over may end. A long one is broken off.
    expect(spoken.stays()).toBeCloseTo(2.2, 1)
    expect(spoken.shown.now).toBe('captain.there')
  })

  it('are gone at once when the scene changes', () => {
    const { shown, wait, read } = subtitles()
    shown.say('father.goodbye'); shown.say('aba.quiet'); wait(0.5)
    shown.hush()
    expect(shown.now).toBeNull()
    wait(5)
    expect(read).toEqual(['father.goodbye'])
  })
})
