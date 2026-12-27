/** The pages before and after Chapter 1. */
import type { PondResult, PondState } from '../sim/pond/rules'
import { FRIEND_SPOTS, type FriendName } from '../sim/pond/world'
import { speakers } from '../text/lines'
import { listed, prologue, ui } from '../text/ui'
import type { ChapterPages } from './chapter-pages'
import { homecoming, paintings } from './paintings'

export const pondPages: ChapterPages<PondState, PondResult> = {
  controls: ['hintMove', 'hintDive'],
  opening: () => prologue.map((text, i) => ({ painting: paintings[i]!, text })),
  ending({ saved, clothKept }, language) {
    const lost = FRIEND_SPOTS.map(f => f.name).filter(name => !saved.includes(name))
    const names = (who: FriendName[]) => listed(who.map(name => speakers[name][language]), language)
    const fate = !lost.length ? ui.endAll[language] : !saved.length ? ui.endNone[language]
      : ui.endSome[language].replace('{home}', names(saved)).replace('{lost}', names(lost))
    return { painting: homecoming(saved, clothKept), lines: [fate, ui[clothKept ? 'endClothKept' : 'endClothLeft'][language]] }
  },
}
