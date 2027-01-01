/** What Chapter 4 sounds like. */
import { GROWN, isUnderWater } from '../sim/player'
import type { LeavesChapter, LeavesMoment, LeavesScene, LeavesState } from '../sim/leaves/rules'
import type { Air, ChapterSound } from './chapter-sound'
import { fightSounds } from './fight'

export const leavesSound: ChapterSound<LeavesChapter, LeavesMoment, LeavesScene> = {
  moments: {
    ...fightSounds<LeavesChapter>(() => 'iron'),
    stay: null, follow: null, gather: null, run: null, holds: null, breaks: null, chased: null, loses: null,
    name: s => s.spirit(), leaf: s => s.found(), give: null, feed: null, gold: s => s.spirit(), word: null, drawing: s => s.found(), sleep: null,
    comes: null, chosen: null, iron: null, saved: s => s.joy(), lost: null, flag: null, flags: null, boat: null,
  },
  scenes: {},
  air: ({ state: s, isFighting }): Air => ({ place: placeOf(s), danger: isFighting ? 0.5 : 0, under: isUnderWater(s.player, GROWN) }),
}

const placeOf = (s: LeavesState) => (s.scene === 'flags' || s.scene === 'river' || s.scene === 'epilogue' ? 'evening' : 'pasture')
