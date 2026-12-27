import type { ChapterState } from '../sim/chapter'
import type { Language } from '../text/lines'
import type { Text, TextId } from '../text/ui'

/** One painted page before the chapter begins. */
export interface Panel { painting: string; text: Text }

/** The last page of a chapter. `next` is said when no chapter follows yet. */
export interface Ending { painting: string; lines: string[]; next?: TextId }

/** What a chapter shows before and after it is played. */
export interface ChapterPages<State extends ChapterState = ChapterState, Result extends object = object> {
  /** The keys to explain while the game is paused. */
  controls: readonly TextId[]
  opening(state: State): readonly Panel[]
  ending(result: Result, language: Language): Ending
}
