/** The pages before and after Chapter 4. */
import { BROTHERS } from '../sim/leaves/brothers'
import type { LeavesResult, LeavesState } from '../sim/leaves/rules'
import { HELPERS } from '../sim/teacher/rules'
import { VILLAGES } from '../sim/teacher/world'
import { speakers } from '../text/lines'
import { hungryYears, listed, menStill, type TextId, ui } from '../text/ui'
import type { ChapterPages } from './chapter-pages'
import { openingPaintings, theRiver } from './leaves-paintings'

/** What becomes of his word. It depends on how many of her brothers live. */
const WORDS = {
  promise: { all: 'endPromiseAll', some: 'endPromiseSome', none: 'endPromiseNone' }, try: { all: 'endTryAll', some: 'endTrySome', none: 'endTryNone' },
} as const satisfies Record<LeavesResult['word'], Record<string, TextId>>

export const leavesPages: ChapterPages<LeavesState, LeavesResult> = {
  controls: ['hintMove', 'hintOrder', 'hintFight', 'hintBow'],
  opening(state) {
    // In which order he helped them does not matter.
    const helped = VILLAGES.filter(v => state.helped.includes(v)), paintings = openingPaintings(helped)
    return hungryYears(helped.map(v => speakers[HELPERS[v]])).map((text, i) => ({ painting: paintings[i]!, text }))
  },
  ending({ word, brothers, men }, language) {
    const home = BROTHERS.filter(name => brothers.includes(name)), lost = BROTHERS.filter(name => !brothers.includes(name)), live = !lost.length ? 'all' : home.length ? 'some' : 'none'
    const names = (who: typeof home) => listed(who.map(name => speakers[name][language]), language)
    return {
      painting: theRiver(home, men),
      lines: [
        ui[({ all: 'endSonsAll', some: 'endSonsSome', none: 'endSonsNone' } as const)[live]][language].replace('{home}', names(home)).replace('{lost}', names(lost)),
        menStill(men)[language],
        ui[WORDS[word][live]][language],
      ],
      next: 'endNext',
    }
  },
}
