/** What a battle sounds like, for every chapter that has one. With closed eyes one can still hear from which side a band will come, and what he has told his men. */
import { type Battle, type BattleBand, type BattleMoment, ownMen } from '../sim/battle'
import type { Chapter } from '../sim/chapter'
import { distance } from '../sim/math'
import type { Point } from '../sim/world'
import type { Cue } from './chapter-sound'
import { fightSounds } from './fight'
import type { Instruments } from './instruments'
import type { Heard, SourceName } from './sources'

type Make = (play: Instruments, to: AudioNode, at: number) => void

/** Several men at once, each a little higher or lower, and not quite together. `pitches` is how each voice moves. */
const voices = (many: number, length: number, level: number, pitches: readonly number[], dark: number, rough = 0): Make => (play, to, at) => {
  for (let i = 0; i < many; i++) { const own = 0.84 + ((i * 0.618) % 1) * 0.42; play.call(to, at + ((i * 0.37) % 1) * 0.14, length * (0.86 + ((i * 0.29) % 1) * 0.2), level, pitches.map(p => p * own), dark, rough && rough + i * 2) }
}
/** Shields of wood and hide, within so many seconds. */
const shields = (many: number, within: number, level: number): Make => (play, to, at) => {
  for (let i = 0; i < many; i++) { const wait = ((i * 0.618) % 1) * within; play.knock(to, at + wait, level * (0.7 + ((i * 0.37) % 1) * 0.5)); play.burst(to, at + wait, 0.06, 420 + ((i * 137) % 400), level * 0.5, 0.9) }
}
const feetAway: Make = (play, to, at) => { for (let i = 0; i < 14; i++) play.burst(to, at + 0.25 + i * 0.12 + (i % 3) * 0.03, 0.06, 560 + ((i * 97) % 260), 0.085 * 0.88 ** i, 1.1) }

/** One long note of a horn that swells. */
export const horn = (pitch: number, length: number, level: number): Make => (play, to, at) => {
  play.call(to, at, length, level, [pitch * 0.94, pitch, pitch, pitch, pitch * 0.97], 850)
  play.call(to, at, length, level * 0.32, [pitch * 1.88, pitch * 2, pitch * 2, pitch * 2, pitch * 1.94], 1400)
}

/** Heard round Aba himself. */
const near: Record<'stay' | 'follow' | 'holds' | 'breaks' | 'loses', Make> = {
  // His voice falls, and all the shields come down together.
  stay: (play, to, at) => { play.call(to, at, 0.34, 0.26, [208, 196, 147], 1300); shields(6, 0.05, 0.3)(play, to, at + 0.3); play.drum(to, to, at + 0.31, 0.7, 66) },
  // His voice rises, and the spears are lifted.
  follow: (play, to, at) => { play.call(to, at, 0.5, 0.26, [147, 165, 220, 220], 1600); for (let i = 0; i < 5; i++) play.ping(to, 700 + ((i * 173) % 500), at + 0.34 + i * 0.045, 0.1, 0.05, 'triangle'); play.drum(to, to, at + 0.46, 0.45, 98) },
  // A heavy blow on many shields, and it rings true.
  holds: (play, to, at) => { play.drum(to, to, at, 0.85, 54); shields(9, 0.13, 0.34)(play, to, at); play.burst(to, at, 0.3, 240, 0.24, 0.6); play.ping(to, 523.3, at + 0.16, 1.1, 0.06, 'sine'); play.ping(to, 784, at + 0.24, 1.2, 0.06, 'sine') },
  // Everything falls out of step.
  breaks: (play, to, at) => { shields(8, 0.75, 0.26)(play, to, at); voices(4, 0.5, 0.07, [190, 170, 118], 900)(play, to, at + 0.06); play.burst(to, at, 0.5, 330, 0.16, 0.6) },
  loses: (play, to, at) => { play.call(to, at, 0.42, 0.11, [196, 165, 124], 900); play.ping(to, 420, at + 0.2, 0.15, 0.07, 'triangle'); play.ping(to, 500, at + 0.33, 0.12, 0.04, 'triangle'); feetAway(play, to, at) },
}
/** Heard from where the band is. */
const far: Record<'gather' | 'run' | 'chased', { from: BattleBand['mode']; reach: number; make: Make }> = {
  // It gets louder until they run. This is what he has to listen for.
  gather: { from: 'gather', reach: 24, make: (play, to, at) => { voices(7, 1.1, 0.085, [132, 150, 168], 800, 21)(play, to, at); voices(8, 1.3, 0.13, [150, 196, 247, 262], 1300, 23)(play, to, at + 1.1); for (let i = 0; i < 9; i++) play.knock(to, at + 2.3 * (1 - (1 - i / 9) ** 1.5), 0.2 + i * 0.03) } },
  run: { from: 'run', reach: 24, make: voices(8, 0.7, 0.13, [262, 247, 185], 1500, 19) },
  chased: { from: 'gone', reach: 18, make: (play, to, at) => { shields(4, 0.5, 0.16)(play, to, at); feetAway(play, to, at + 0.1) } },
}

/** The moments of a battle, and of the fight in it. */
export function battleSounds<C extends Chapter>(battleOf: (chapter: C) => Battle): Record<BattleMoment, Cue<C> | null> {
  const around = Object.entries(near).map(([moment, make]) => [moment, ((s, _) => s.make(make)) satisfies Cue<C>])
  const there = Object.entries(far).map(([moment, { from, reach, make }]) => [moment, ((s, chapter) => {
    // Whoever has just begun.
    const band = battleOf(chapter).bands.filter(b => b.mode === from).sort((a, b) => a.time - b.time)[0]
    if (band) s.from(band, reach, make)
  }) satisfies Cue<C>])
  return { ...fightSounds<C>(() => 'iron'), ...Object.fromEntries([...around, ...there]) } as Record<BattleMoment, Cue<C> | null>
}

/** So loud is something at `p` where he stands. At `reach` metres it is half as loud. */
export const heardFrom = (p: Point, at: Point, reach: number, loud = 1): Heard => ({ x: p.x, z: p.z, level: loud / (1 + distance(p.x, p.z, at.x, at.z) / reach) })

/** What goes on for as long as it lasts: the feet of those who run, and shields against shields. */
export function battleSources({ bands, own, fight }: Battle, aba: Point): Partial<Record<SourceName, Heard>> {
  const nearest = (found: readonly BattleBand[]) => [...found].sort((a, b) => distance(a.x, a.z, aba.x, aba.z) - distance(b.x, b.z, aba.x, aba.z))[0]
  const runs = bands.find(b => b.mode === 'run'), mixed = nearest(bands.filter(b => b.mode === 'mixed' && fight.men.some((m, i) => m.band === b.name && own.some(o => o.foe === i))))
  const mine = ownMen({ own } as Battle), walking = mine.filter(m => m.moving).length
  return {
    ...(runs ? { feet: heardFrom(runs, aba, 16) } : walking > 1 && { feet: heardFrom(mine.find(m => m.moving)!, aba, 8, 0.07 + 0.02 * walking) }),
    ...(mixed && { shields: heardFrom(mixed, aba, 10, 0.9) }),
  }
}
