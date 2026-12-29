/** What Chapter 3 sounds like. */
import { isUnderWater } from '../sim/player'
import { GROWN, type TeacherChapter, type TeacherMoment, type TeacherScene, type TeacherState } from '../sim/teacher/rules'
import type { Air, ChapterSound } from './chapter-sound'

export const teacherSound: ChapterSound<TeacherChapter, TeacherMoment, TeacherScene> = {
  moments: {
    lift: null, swing: null, aside: null, struck: null, guard: null, clean: null, hit: null, down: null, flee: null, yield: s => s.warned(),
    draw: null, shot: null, thud: null, pot: s => s.found(), lost: null, over: null,
    name: s => s.spirit(), noticed: s => s.noticed(), growl: s => s.growl(), stone: s => s.found(), water: s => s.splash(), track: s => s.found(), child: s => s.warned(),
    helped: s => s.spirit(), horn: null, fire: null, tune: null,
  },
  scenes: {},
  air: ({ state: s, isFighting }): Air => ({ place: placeOf(s), danger: isFighting ? 0.5 : 0, under: isUnderWater(s.player, GROWN) }),
}

const placeOf = (s: TeacherState) => (s.scene === 'mountain' || s.scene === 'fires' || s.scene === 'epilogue' ? 'evening' : 'pasture')
