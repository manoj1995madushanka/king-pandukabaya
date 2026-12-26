/** The pages before and after Chapter 1. */
import type { PondResult } from '../sim/pond/rules'
import { FRIEND_SPOTS, type FriendName } from '../sim/pond/world'
import { speakers } from '../text/lines'
import { prologue, ui } from '../text/ui'
import type { ChapterPages } from './chapter-pages'
import { homecoming, paintings } from './paintings'

export const pondPages: ChapterPages<PondResult> = {
  opening: prologue.map((text, i) => ({ painting: paintings[i]!, text })),
  ending({ saved, clothKept }, language) {
    const lost = FRIEND_SPOTS.map(f => f.name).filter(name => !saved.includes(name))
    const list = new Intl.ListFormat(language, { type: 'conjunction' }), names = (who: FriendName[]) => list.format(who.map(name => speakers[name][language]))
    const fate = !lost.length ? ui.endAll[language] : !saved.length ? ui.endNone[language]
      : ui.endSome[language].replace('{home}', names(saved)).replace('{lost}', names(lost))
    return { painting: homecoming(saved, clothKept), lines: [fate, ui[clothKept ? 'endClothKept' : 'endClothLeft'][language]], next: 'endNext' }
  },
}
