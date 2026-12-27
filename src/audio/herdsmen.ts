/** What Chapter 2 sounds like. */
import { distance } from '../sim/math'
import { fluteHeard, type HerdsmenChapter, type HerdsmenMoment, type HerdsmenScene, type HerdsmenState } from '../sim/herdsmen/rules'
import { alongPath, CAMP, DATTA, heightAt, inTallGrass, PATH_LENGTH } from '../sim/herdsmen/world'
import type { Point } from '../sim/world'
import type { Air, ChapterSound } from './chapter-sound'
import type { Heard } from './sources'

export const herdsmenSound: ChapterSound<HerdsmenChapter, HerdsmenMoment, HerdsmenScene> = {
  moments: {
    promise: s => { s.found(); s.kalu() }, track: s => s.found(), sign: s => s.found(), fled: s => s.hooves(), mine: s => { s.hooves(); s.found() }, thorn: s => s.thorn(),
    bark: s => s.strangeDogs(), heard: s => s.noticed(), growl: s => s.growl(), sena: s => s.warned(),
    // Nothing is played when Sena is lost, or when the flute stops. The silence says it.
    lost: null, fluteStops: null,
    flute: s => { s.firstNotes(); s.whine() },
  },
  // So the tune is always cut at the same note.
  scenes: { wayHome: s => s.fromTheTop() },
  air: ({ state: s }): Air => ({ place: placeOf(s), danger: dangerIn(s), under: false, sources: sourcesIn(s), step: stepIn(s) }),
}

/** After the flute has stopped, there is nothing to hear for a while. */
const isSilent = (s: HerdsmenState) => s.scene === 'wayHome' && !s.flute && s.time < 9
const isHunted = (s: HerdsmenState) => s.scene === 'flute' || s.scene === 'wayHome'

const placeOf = (s: HerdsmenState) => (isHunted(s) ? 'quiet' : s.scene === 'cattle' || s.scene === 'epilogue' ? 'evening' : 'pasture')
const dangerIn = (s: HerdsmenState) => (!isHunted(s) || (isSilent(s) && s.seen < 0.02) ? 0 : 0.12 + 0.6 * s.seen)

function sourcesIn(s: HerdsmenState): Air['sources'] {
  const { x, z } = s.player, from = (p: Point, reach: number): Heard => ({ x: p.x, z: p.z, level: 1 / (1 + distance(p.x, p.z, x, z) / reach) })
  const dogs = s.men.filter(m => m.dog).sort((a, b) => distance(a.x, a.z, x, z) - distance(b.x, b.z, x, z)), flute = fluteHeard(s)
  return {
    ...(flute && { flute: { x: DATTA.x, z: DATTA.z, level: flute } }),
    ...(s.scene === 'flute' && s.told === 'feet' && { song: from(s.sena, 11) }),
    ...(!isHunted(s) && { cattle: from(s.herd < PATH_LENGTH - 7 ? alongPath(s.herd) : CAMP, 8) }),
    ...(isHunted(s) && !isSilent(s) && dogs[0] && { hounds: from(dogs[0], 12) }),
  }
}

function stepIn({ player: { x, z }, low, gait }: HerdsmenState): Air['step'] {
  return { on: heightAt(x, z) < -0.05 ? 'water' : inTallGrass(x, z) ? 'grass' : 'path', level: low ? 0.35 : gait === 'run' ? 1.3 : 1 }
}
