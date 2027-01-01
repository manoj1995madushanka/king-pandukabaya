import type { Save } from '../../src/sim/chapter'
import { LeavesChapter, type LeavesScene, type LeavesState, newState, type Word } from '../../src/sim/leaves/rules'
import type { Village } from '../../src/sim/teacher/world'
import { leaders, type Leading } from '../leader'
import { Bot } from './bot'

const saves = new Map<string, Save>()

/** A simulated player at the beginning of a scene. Somebody very good has played everything before it. */
export function at(scene: LeavesScene, leading: Leading = leaders.nearPerfect, { helped = ['tank', 'rice'] as Village[], word = 'promise' as Word, seed = 1, dt = undefined as number | undefined } = {}): Bot {
  const key = [scene, word, ...helped].join()
  if (!saves.has(key)) {
    const bot = new Bot(new LeavesChapter(null, { helped }))
    for (const play of [() => bot.sayName(), () => bot.feed(), () => bot.answer(word), () => bot.fight(), () => bot.evening(), () => bot.meetBrothers(), () => bot.toFather()]) if (bot.state.scene !== scene) play()
    if (bot.state.scene !== scene) throw new Error(`No way to ${scene}`)
    saves.set(key, bot.chapter.toSave())
  }
  const save = structuredClone(saves.get(key)!), { battle } = save.state as LeavesState
  // All of his men are still there, whatever has happened before.
  if (scene === 'field') battle.own = newState(helped).battle.own.map((m, i) => ({ ...m, x: battle.own[0]!.x - i, z: battle.own[0]!.z }))
  return new Bot(new LeavesChapter(save), leading, seed, dt)
}
