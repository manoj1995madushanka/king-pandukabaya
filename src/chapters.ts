/** The list of chapters, with everything the game needs to open one. */
import type { ChapterSound } from './audio/chapter-sound'
import { herdsmenSound } from './audio/herdsmen'
import { leavesSound } from './audio/leaves'
import { pondSound } from './audio/pond'
import { teacherSound } from './audio/teacher'
import type { Chapter, ChapterId, Save } from './sim/chapter'
import { HerdsmenChapter, isHerdsmenState } from './sim/herdsmen/rules'
import { isLeavesState, LeavesChapter } from './sim/leaves/rules'
import { isPondState, PondChapter, readPondResult } from './sim/pond/rules'
import { isTeacherState, readPast, readTeacherResult, TeacherChapter } from './sim/teacher/rules'
import { chapterLines, type Line } from './text/lines'
import type { TextId } from './text/ui'
import type { ChapterPages } from './ui/chapter-pages'
import { herdsmenPages } from './ui/herdsmen'
import { leavesPages } from './ui/leaves'
import { pondPages } from './ui/pond'
import { teacherPages } from './ui/teacher'
import type { Scenery } from './view/scenery'

/** How a chapter ended, as it is stored. Null when it has not been finished here. */
export type StoredResults = (id: ChapterId) => string | null

export interface ChapterInfo {
  id: ChapterId
  title: TextId
  /** From the beginning, or from a saved checkpoint of this chapter. */
  start(save: Save | null, results: StoredResults): Chapter
  /** Whether a stored state is complete enough to go on from. */
  accepts(state: unknown): boolean
  pages: ChapterPages
  sound: ChapterSound
  /** What its people say. */
  lines: readonly Line[]
  /** Loaded only when the chapter is opened. `rich` is for machines that can draw more. */
  scenery(rich: boolean): Promise<Scenery>
}

export const chapters: readonly ChapterInfo[] = [
  {
    id: 'pond', title: 'chapter', start: save => new PondChapter(save), accepts: isPondState,
    pages: pondPages, sound: pondSound, lines: chapterLines.pond, scenery: async rich => new (await import('./view/pond/scenery')).PondScenery(rich),
  },
  {
    id: 'herdsmen', title: 'chapter2', start: (save, results) => new HerdsmenChapter(save, readPondResult(results('pond'))), accepts: isHerdsmenState,
    pages: herdsmenPages, sound: herdsmenSound, lines: chapterLines.herdsmen, scenery: async rich => new (await import('./view/herdsmen/scenery')).HerdsmenScenery(rich),
  },
  {
    id: 'teacher', title: 'chapter3', start: (save, results) => new TeacherChapter(save, readPast(results('pond'), results('herdsmen'))), accepts: isTeacherState,
    pages: teacherPages, sound: teacherSound, lines: chapterLines.teacher, scenery: async rich => new (await import('./view/teacher/scenery')).TeacherScenery(rich),
  },
  {
    id: 'leaves', title: 'chapter4', start: (save, results) => new LeavesChapter(save, readTeacherResult(results('teacher'))), accepts: isLeavesState,
    pages: leavesPages, sound: leavesSound, lines: chapterLines.leaves, scenery: async rich => new (await import('./view/leaves/scenery')).LeavesScenery(rich),
  },
]

export const chapterAfter = (id: ChapterId): ChapterInfo | null => chapters[chapters.findIndex(c => c.id === id) + 1] ?? null

/** Where the browser keeps how a chapter ended: pandukabhaya.chapter1, and so on. */
export const resultKey = (id: ChapterId) => `pandukabhaya.chapter${chapters.findIndex(c => c.id === id) + 1}`

/** The first chapter that has not been finished here. */
export const suggested = (results: StoredResults): ChapterInfo => chapters.find(c => results(c.id) === null) ?? chapters[0]!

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
