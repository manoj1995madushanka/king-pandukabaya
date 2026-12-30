import type { Chapter } from '../sim/chapter'
import type { Place, Sound } from './sound'
import type { Heard, SourceName } from './sources'

/** Written as a method, so that the list of chapters may hold cues that know only their own chapter. */
export type Cue<C extends Chapter = Chapter> = { play(sound: Sound, chapter: C): void }['play']

/** What the world sounds like at one moment. */
export interface Air {
  place: Place
  /** How fast the drum beats, from 0 to 1. */
  danger: number
  under: boolean
  /** What can be heard from a place of its own. What is left out is silent. */
  sources?: Partial<Record<SourceName, Heard>>
  /** What he walks on, and how loud his steps are, from 0 to 1. Left out: a path, at full loudness. */
  step?: { on: 'path' | 'grass' | 'water'; level: number }
}

/** The sounds of one chapter. Every moment is listed, so that none is silent by mistake. */
export interface ChapterSound<C extends Chapter = Chapter, Moment extends string = string, Scene extends string = string> {
  moments: Record<Moment, Cue<C> | null>
  /** Played when a scene begins. */
  scenes: Partial<Record<Scene, Cue<C>>>
  air(chapter: C): Air
}
