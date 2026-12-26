import type { Language } from '../text/lines'
import type { Text, TextId } from '../text/ui'

/** One painted page before the chapter begins. */
export interface Panel { painting: string; text: Text }

/** The last page of a chapter. */
export interface Ending { painting: string; lines: string[]; next: TextId }

/** What a chapter shows before and after it is played. */
export interface ChapterPages<Result extends object = object> {
  opening: readonly Panel[]
  ending(result: Result, language: Language): Ending
}
