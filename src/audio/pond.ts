/** What Chapter 1 sounds like. */
import type { PondChapter, PondMoment, PondScene, PondState } from '../sim/pond/rules'
import { BOY } from '../sim/pond/rules'
import { isUnderWater } from '../sim/player'
import type { Air, ChapterSound } from './chapter-sound'

export const pondSound: ChapterSound<PondChapter, PondMoment, PondScene> = {
  moments: {
    pod: s => s.found(), light: s => s.spirit(), cloth: s => s.cloth(), warned: s => s.warned(),
    enter: s => s.splash(0.5), leave: s => s.splash(0.5), approach: s => s.footsteps(), look: s => s.look(), lookEnd: null,
  },
  scenes: { lights: s => s.spirit(), warning: s => s.alarm() },
  air: ({ state: s }): Air => ({ place: placeOf(s), danger: dangerIn(s), under: isUnderWater(s.player, BOY) }),
}

const placeOf = (s: PondState) =>
  s.player.place === 'hollow' || s.scene === 'search' ? 'tree' : s.scene === 'warning' ? 'quiet' : s.scene === 'silence' || s.scene === 'epilogue' ? 'dusk' : 'day'

function dangerIn(s: PondState): number {
  if (s.scene === 'warning') return 0.15 + 0.5 * Math.max(0, 1 - s.countdown / 30)
  if (s.scene === 'search' && s.search.phase !== 'done') return s.search.phase === 'look' ? 0.8 : 0.3
  return 0
}
