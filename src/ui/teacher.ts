/** The pages before and after Chapter 3. */
import { isTold, type TeacherResult, type TeacherState } from '../sim/teacher/rules'
import { type Village, VILLAGES } from '../sim/teacher/world'
import { speakers } from '../text/lines'
import { fourYears, listed, ui } from '../text/ui'
import type { ChapterPages } from './chapter-pages'
import { firesAtNight, openingPaintings } from './teacher-paintings'

/** Who comes from a village, and what became of it if nobody helped. */
const VILLAGE = {
  tank: { who: 'uttara', left: 'endLeftTank' }, forest: { who: 'gutta', left: 'endLeftForest' }, rice: { who: 'bharana', left: 'endLeftRice' },
} as const satisfies Record<Village, object>

export const teacherPages: ChapterPages<TeacherState, TeacherResult> = {
  controls: ['hintMove', 'hintFight', 'hintBow', 'hintLow'],
  opening(state) {
    const { sena } = state.past, told = isTold(state), paintings = openingPaintings(sena, told)
    return fourYears(sena, told).map((text, i) => ({ painting: paintings[i]!, text }))
  },
  ending({ helped }, language) {
    const names = VILLAGES.filter(v => helped.includes(v)).map(v => speakers[VILLAGE[v].who][language]), left = VILLAGES.filter(v => !helped.includes(v))
    return {
      painting: firesAtNight(helped),
      lines: [
        names.length ? ui.endHelped[language].replace('{names}', listed(names, language)) : ui.endNobodyHelped[language],
        left.length ? left.map(v => ui[VILLAGE[v].left][language]).join(' ') : ui.endLeftNobody[language],
        ui.endNamed[language],
      ],
      next: 'endNext',
    }
  },
}
