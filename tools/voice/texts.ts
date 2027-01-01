/** Everything the voice reads aloud, with the name of its recording. */
import type { Told } from '../../src/sim/herdsmen/rules'
import { FRIEND_SPOTS } from '../../src/sim/pond/world'
import { type Language, type LineId, lines } from '../../src/text/lines'
import { BROTHERS } from '../../src/sim/leaves/brothers'
import { LeavesChapter, type LeavesState, MEN, MEN_EACH_VILLAGE } from '../../src/sim/leaves/rules'
import { VILLAGES } from '../../src/sim/teacher/world'
import { fourYears, prologue, yearsBetween } from '../../src/text/ui'
import { herdsmenPages } from '../../src/ui/herdsmen'
import { leavesPages } from '../../src/ui/leaves'
import { pondPages } from '../../src/ui/pond'
import { teacherPages } from '../../src/ui/teacher'

/** Aba's answers stand on the buttons. The player reads them, so nobody says them. */
const ON_BUTTONS: readonly LineId[] = ['aba.feet', 'aba.uneasy', 'aba.tracks', 'aba.everything', 'aba.vow', 'aba.try']

const both = [true, false]
/** Everybody or nobody, and every group between. */
const groupsOf = <T>(all: readonly T[]) => all.reduce((groups, one) => groups.flatMap(group => [group, [...group, one]]), [[]] as T[][])

export function texts(language: Language): Map<string, string> {
  /** By text, so that two people who say the same words share a recording. */
  const names = new Map<string, string>()
  const add = (name: string, text: string) => { if (!names.has(text)) names.set(text, name) }
  for (const [id, line] of Object.entries(lines)) if (!ON_BUTTONS.includes(id as LineId)) add(id, line[language])
  prologue.forEach((text, i) => add(`opening1.${i + 1}`, text[language]))
  for (const kept of both) yearsBetween(kept).forEach((text, i) => add(`opening2.${i + 1}${kept ? '' : '.cloth'}`, text[language]))
  for (const saved of groupsOf(FRIEND_SPOTS.map(f => f.name))) for (const clothKept of both) {
    const [friends, cloth] = pondPages.ending({ saved, clothKept }, language).lines
    add(`ending1.${saved.join('-') || 'nobody'}`, friends!)
    add(`ending1.cloth-${clothKept ? 'kept' : 'left'}`, cloth!)
  }
  for (const sena of ['home', 'lost'] as const) for (const told of ['feet', 'everything'] satisfies Told[]) {
    herdsmenPages.ending({ sena, told }, language).lines.forEach((text, i) => add(`ending2.${i + 1}.${sena}-${told === 'feet' ? 'hidden' : 'told'}`, text))
  }
  for (const sena of ['home', 'lost'] as const) for (const told of both) {
    fourYears(sena, told).forEach((text, i) => add(`opening3.${i + 1}${i === 1 ? `.${sena}` : i === 2 ? `.${told ? 'told' : 'hidden'}` : ''}`, text[language]))
  }
  for (const helped of groupsOf(VILLAGES)) {
    teacherPages.ending({ helped }, language).lines.forEach((text, i) => add(`ending3.${i + 1}${i === 2 ? '' : `.${helped.join('-') || 'nobody'}`}`, text))
  }
  for (const helped of groupsOf(VILLAGES)) {
    leavesPages.opening(new LeavesChapter(null, { helped }).state as LeavesState).forEach(({ text }, i) => add(`opening4.${i + 1}${i ? '' : `.${helped.join('-') || 'nobody'}`}`, text[language]))
  }
  for (const brothers of groupsOf(BROTHERS)) for (const word of ['promise', 'try'] as const) {
    const live = brothers.length === BROTHERS.length ? 'all' : brothers.length ? 'some' : 'none', [sons, , words] = leavesPages.ending({ word, brothers, men: 0 }, language).lines
    add(`ending4.1.${brothers.join('-') || 'nobody'}`, sons!)
    add(`ending4.3.${word}-${live}`, words!)
  }
  for (let men = 0; men <= MEN + MEN_EACH_VILLAGE * VILLAGES.length; men++) add(`ending4.2.${men}`, leavesPages.ending({ word: 'try', brothers: [], men }, language).lines[1]!)
  return new Map([...names].map(([text, name]) => [name, text]))
}
