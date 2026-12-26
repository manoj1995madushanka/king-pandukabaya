import type { Chapter } from '../sim/chapter'
import type { Place, Sound } from './sound'
import type { Heard, SourceName } from './sources'

type Cue = (sound: Sound) => void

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
  moments: Record<Moment, Cue | null>
  /** Played when a scene begins. */
  scenes: Partial<Record<Scene, Cue>>
  air(chapter: C): Air
}
