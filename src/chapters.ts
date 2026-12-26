/** The list of chapters, with everything the game needs to open one. */
import type { ChapterSound } from './audio/chapter-sound'
import { pondSound } from './audio/pond'
import type { Chapter, ChapterId, Save } from './sim/chapter'
import { isPondState, PondChapter } from './sim/pond/rules'
import type { TextId } from './text/ui'
import type { ChapterPages } from './ui/chapter-pages'
import { pondPages } from './ui/pond'
import type { Scenery } from './view/scenery'

export interface ChapterInfo {
  id: ChapterId
  title: TextId
  /** From the beginning, or from a saved checkpoint of this chapter. */
  start(save?: Save | null): Chapter
  /** Whether a stored state is complete enough to go on from. */
  accepts(state: unknown): boolean
  /** Where the browser keeps how it ended. Later chapters read it. */
  resultKey: string
  pages: ChapterPages
  sound: ChapterSound
  /** Loaded only when the chapter is opened. `rich` is for machines that can draw more. */
  scenery(rich: boolean): Promise<Scenery>
}

export const chapters: readonly ChapterInfo[] = [
  {
    id: 'pond', title: 'chapter', start: save => new PondChapter(save), accepts: isPondState, resultKey: 'pandukabhaya.chapter1',
    pages: pondPages, sound: pondSound, scenery: async rich => new (await import('./view/pond/scenery')).PondScenery(rich),
  },
]

export const chapterInfo = (id: ChapterId): ChapterInfo => chapters.find(c => c.id === id)!

/** Reads a saved game. Null when there is none, or when it is damaged. */
export function readSave(json: string | null): Save | null {
  if (!json) return null
  try {
    const stored = JSON.parse(json) as { version: number; chapter?: ChapterId; state: unknown }
    // Version 1 comes from the time when there was only one chapter.
    const save = stored.version === 1 ? { version: 2, chapter: 'pond', state: stored.state } : stored
    const known = save.version === 2 && chapters.find(c => c.id === save.chapter)
    return known && known.accepts(save.state) ? save as Save : null
  } catch {
    return null
  }
}
