/** What Chapter 2 sounds like. */
import type { HerdsmenChapter, HerdsmenMoment, HerdsmenScene, HerdsmenState } from '../sim/herdsmen/rules'
import type { Air, ChapterSound } from './chapter-sound'

export const herdsmenSound: ChapterSound<HerdsmenChapter, HerdsmenMoment, HerdsmenScene> = {
  moments: {
    promise: s => s.found(), track: s => s.found(), sign: s => s.found(), fled: null, mine: s => s.found(), thorn: null, bark: s => s.alarm(),
    heard: null, growl: null, sena: s => s.warned(), lost: null, fluteStops: null, flute: s => s.found(), moo: null,
  },
  scenes: {},
  air: ({ state: s }): Air => ({ place: placeOf(s), danger: s.scene === 'flute' || s.scene === 'wayHome' ? 0.12 + 0.6 * s.seen : 0, under: false }),
}

const placeOf = (s: HerdsmenState) => (s.scene === 'flute' || s.scene === 'wayHome' ? 'quiet' : s.scene === 'cattle' || s.scene === 'epilogue' ? 'dusk' : 'day')
