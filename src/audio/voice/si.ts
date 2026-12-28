/** The Sinhala recordings, found by the text they say. A text that has changed has no recording until tools/voice makes one. */
import type { Recording } from '../voice'
import list from './si.json'

const files = import.meta.glob<string>('./si/*.mp3', { eager: true, query: '?url', import: 'default' })

export const recordings: ReadonlyMap<string, Recording> = new Map(
  Object.entries(list).map(([name, { text, seconds }]) => [text, { url: files[`./si/${name}.mp3`]!, seconds }]))
