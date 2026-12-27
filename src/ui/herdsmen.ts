/** The pages before and after Chapter 2. */
import type { HerdsmenResult, HerdsmenState } from '../sim/herdsmen/rules'
import { ui, yearsBetween } from '../text/ui'
import type { ChapterPages } from './chapter-pages'
import { cattleHome, openingPaintings } from './herdsmen-paintings'

export const herdsmenPages: ChapterPages<HerdsmenState, HerdsmenResult> = {
  controls: ['hintMove', 'hintLow'],
  opening({ pond: { clothKept } }) {
    const paintings = openingPaintings(clothKept)
    return yearsBetween(clothKept).map((text, i) => ({ painting: paintings[i]!, text }))
  },
  ending({ sena, told }, language) {
    const kept = told === 'feet', fate = sena === 'home' ? (kept ? 'endHomeHidden' : 'endHomeTold') : kept ? 'endLostHidden' : 'endLostTold'
    return { painting: cattleHome(sena === 'home'), lines: (['endHerdsmen', fate, kept ? 'endPromiseKept' : 'endPromiseBroken'] as const).map(id => ui[id][language]), next: 'endNext' }
  },
}
