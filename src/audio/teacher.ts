/** What Chapter 3 sounds like. */
import { FOOTING } from '../sim/fight'
import { distance } from '../sim/math'
import { GROWN, isUnderWater } from '../sim/player'
import { TUNE_SECONDS, type TeacherChapter, type TeacherMoment, type TeacherScene, type TeacherState } from '../sim/teacher/rules'
import { FIELDS, FIRES, heightAt, inTallGrass, MOUTH } from '../sim/teacher/world'
import type { Point } from '../sim/world'
import type { Air, ChapterSound } from './chapter-sound'
import { fightSounds } from './fight'
import type { Heard } from './sources'

export const teacherSound: ChapterSound<TeacherChapter, TeacherMoment, TeacherScene> = {
  moments: {
    ...fightSounds<TeacherChapter>(({ state }) => (state.scene === 'sword' ? 'wood' : 'iron')),
    name: s => { s.look(); s.spirit() }, noticed: s => s.noticed(), growl: s => s.growl(), track: s => s.found(), child: s => s.warned(), helped: s => s.joy(),
    // Something heavy gives way, and air goes up.
    stone: s => s.make((play, to, at) => { play.knock(to, at, 0.6); play.burst(to, at, 0.6, 240, 0.3, 0.6); for (let i = 0; i < 7; i++) play.ping(to, 300 + ((i * 113) % 420), at + 0.25 + i * 0.09, 0.09, 0.06, 'sine') }),
    water: s => s.make((play, to, at) => { play.burst(to, at, 3.2, 420, 0.22, 0.4); play.burst(to, at + 0.3, 2.6, 1300, 0.09, 0.5) }),
    horn: s => s.make((play, to, at) => { for (const [wait, length, pitch] of [[0.2, 1.6, 146.8], [2, 2.8, 196]] as const) { play.call(to, at + wait, length, 0.22, [pitch * 0.93, pitch, pitch, pitch, pitch * 0.98], 850); play.call(to, at + wait, length, 0.07, [pitch * 1.86, pitch * 2, pitch * 2, pitch * 2, pitch * 1.96], 1400) } }),
    // From its first note, once.
    tune: s => s.fromTheTop(),
  },
  scenes: { mountain: s => s.look() },
  air: ({ state: s, isFighting }): Air => ({ place: placeOf(s), danger: dangerIn(s, isFighting), under: isUnderWater(s.player, GROWN), sources: sourcesIn(s), step: stepIn(s) }),
}

const placeOf = (s: TeacherState) => (s.scene === 'mountain' || s.scene === 'fires' || s.scene === 'epilogue' ? 'evening' : 'pasture')

/** Drums, whenever there is a fight. Canda only teaches: his are slow. */
function dangerIn(s: TeacherState, isFighting: boolean) {
  if (s.scene === 'sword') return isFighting ? 0.12 : 0
  return isFighting ? 0.42 + 0.38 * (1 - s.fight.footing / FOOTING) : s.seen > 0.02 ? 0.12 + 0.4 * s.seen : 0
}

function sourcesIn(s: TeacherState): Air['sources'] {
  const { x, z } = s.player, far = (p: Point) => distance(p.x, p.z, x, z), nearest = <P extends Point>(all: readonly P[]) => all.reduce<P | null>((a, b) => (a && far(a) <= far(b) ? a : b), null)
  const from = (p: Point, reach: number): Heard => ({ x: p.x, z: p.z, level: 1 / (1 + far(p) / reach) })
  const dog = nearest(s.fight.men.filter(m => m.dog && m.mode === 'calm')), night = s.scene === 'mountain' || s.scene === 'fires', fire = nearest(FIRES)!
  return {
    // Everybody on the mountain listens.
    ...(s.tune !== null ? s.tune < TUNE_SECONDS + 0.9 && { flute: { x, z, level: 0.8 } } : s.scene === 'fires' && { crowd: from(fire, 14) }),
    ...(night && { fire: from(fire, 6) }),
    ...(s.scene === 'road' && s.helped.includes('tank') && { water: from({ x: MOUTH.x, z: MOUTH.z + 6 }, 7) }),
    ...(s.scene === 'road' && dog && far(dog) < 45 && { hounds: from(dog, 7) }),
  }
}

function stepIn({ player: { x, z }, helped, low, gait }: TeacherState): Air['step'] {
  const inField = Math.abs(x - FIELDS.x) < FIELDS.halfX && Math.abs(z - FIELDS.z) < FIELDS.halfZ, wet = heightAt(x, z) < -0.05 || (inField && helped.includes('tank'))
  return { on: wet ? 'water' : inTallGrass(x, z) ? 'grass' : 'path', level: low ? 0.35 : gait === 'run' ? 1.3 : 1 }
}
