/** What a fight sounds like. With closed eyes one can still hear when a man lifts his weapon, and whether the blow was stopped. */
import type { Chapter } from '../sim/chapter'
import type { FightMoment } from '../sim/fight'
import type { Cue } from './chapter-sound'
import type { Instruments } from './instruments'

/** What they fight with. The lesson is taught with sticks. */
export type Arms = 'wood' | 'iron'
type Make = (play: Instruments, to: AudioNode, at: number, arms: Arms) => void

/** Two weapons meet. */
const meet = (level: number, pitch: number): Make => (play, to, at, arms) => {
  if (arms === 'iron') { play.ring(to, at, 0.75, level, pitch * 2.2); play.knock(to, at, level * 1.2) }
  else { play.ping(to, pitch, at, 0.15, level * 2.3, 'triangle'); play.ping(to, pitch * 2.7, at, 0.06, level * 1.2, 'triangle'); play.burst(to, at, 0.035, 2100, level * 0.8, 0.8) }
}
/** It falls to the ground. */
const drop: Make = (play, to, at, arms) => { for (const [wait, level, pitch] of [[0.22, 0.09, 420], [0.36, 0.055, 500], [0.45, 0.03, 460]] as const) meet(level, pitch)(play, to, at + wait, arms) }

const sounds: Record<FightMoment, Make | null> = {
  // He breathes in, and it goes up.
  lift: (play, to, at) => { play.call(to, at, 0.28, 0.19, [122, 150, 232], 1500); play.burst(to, at + 0.05, 0.26, 1250, 0.16, 1.2) },
  swing: (play, to, at) => play.burst(to, at, 0.18, 1700, 0.24, 0.9),
  aside: meet(0.07, 640),
  struck: (play, to, at) => { play.knock(to, at, 0.5); play.burst(to, at, 0.09, 520, 0.16, 0.8); play.call(to, at + 0.03, 0.2, 0.1, [172, 118], 700) },
  guard: meet(0.15, 430),
  // The same, and something in it rings true.
  clean: (play, to, at, arms) => { meet(0.18, 520)(play, to, at, arms); play.ping(to, 1046.5, at + 0.02, 0.9, 0.05, 'sine'); play.ping(to, 1568, at + 0.09, 0.9, 0.05, 'sine') },
  hit: (play, to, at) => { play.drum(to, to, at, 0.9, 58); play.knock(to, at, 0.55); play.burst(to, at, 0.14, 380, 0.2, 0.7) },
  down: (play, to, at) => { play.knock(to, at + 0.1, 0.6); play.knock(to, at + 0.26, 0.4); play.burst(to, at + 0.1, 0.4, 300, 0.16, 0.7) },
  flee: (play, to, at, arms) => { drop(play, to, at, arms); for (let i = 0; i < 9; i++) play.burst(to, at + 0.4 + i * 0.19, 0.06, 640, 0.09 * 0.8 ** i, 1.1) },
  yield: drop,
  // The wood of the bow creaks, and the string sings.
  draw: (play, to, at) => play.call(to, at + 0.06, 0.8, 0.045, [92, 118, 160], 760, 31),
  shot: (play, to, at) => { play.ping(to, 172, at, 0.3, 0.16, 'triangle'); play.ping(to, 347, at, 0.16, 0.06, 'triangle'); play.burst(to, at + 0.01, 0.3, 2700, 0.07, 1) },
  thud: (play, to, at) => { play.knock(to, at, 0.32); play.burst(to, at, 0.05, 1100, 0.09, 1); play.call(to, at + 0.02, 0.28, 0.035, [148, 132], 900, 38) },
  pot: (play, to, at) => {
    play.knock(to, at, 0.3)
    for (let i = 0; i < 9; i++) { const wait = i * 0.035 + (i % 3) * 0.012; play.ping(to, 760 + ((i * 397) % 1500), at + wait, 0.11, 0.06 * 0.85 ** i, 'triangle'); play.burst(to, at + wait, 0.04, 3000, 0.06 * 0.85 ** i, 0.8) }
  },
  // What they say is enough.
  lost: null,
  over: (play, to, at) => { play.drum(to, to, at + 0.5, 0.5, 74); play.drum(to, to, at + 0.95, 0.35, 74) },
}

/** The moments of a fight, for the sound of a chapter. */
export const fightSounds = <C extends Chapter>(arms: (chapter: C) => Arms) =>
  Object.fromEntries(Object.entries(sounds).map(([moment, make]) => [moment, make && ((s, chapter) => s.make((play, to, at) => make(play, to, at, arms(chapter))))])) as Record<FightMoment, Cue<C> | null>
