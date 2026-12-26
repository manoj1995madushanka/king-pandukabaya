import type { Chapter } from '../sim/chapter'
import type { Place, Sound } from './sound'

type Cue = (sound: Sound) => void

/** What the world sounds like at one moment. */
export interface Air {
  place: Place
  /** How fast the drum beats, from 0 to 1. */
  danger: number
  under: boolean
}

/** The sounds of one chapter. Every moment is listed, so that none is silent by mistake. */
export interface ChapterSound<C extends Chapter = Chapter, Moment extends string = string, Scene extends string = string> {
  moments: Record<Moment, Cue | null>
  /** Played when a scene begins. */
  scenes: Partial<Record<Scene, Cue>>
  air(chapter: C): Air
}
