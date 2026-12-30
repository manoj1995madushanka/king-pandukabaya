/** Chapter 3 from different places in it. */
import type { Save } from '../../src/sim/chapter'
import { readPast, TeacherChapter, type TeacherState } from '../../src/sim/teacher/rules'
import { FOOT, type Village } from '../../src/sim/teacher/world'
import { Bot, type Habits } from './bot'

export type Told = 'feet' | 'everything'
export const past = (told: Told, saved = ['sumana', 'vela']) => readPast(JSON.stringify({ saved, clothKept: true }), JSON.stringify({ sena: 'home', told }))
export const start = (told: Told = 'feet', habits?: Habits, seed?: number, dt?: number) => new Bot(new TeacherChapter(null, past(told)), habits, seed, dt)

/** The saved game at the gate, where the afternoon begins. */
export const atTheGate = Object.fromEntries((['feet', 'everything'] as const).map(told => { const bot = start(told); bot.toRoad(); return [told, bot.chapter.toSave()] })) as Record<Told, Save>
export const onTheRoad = (told: Told = 'feet', habits?: Habits, seed?: number, dt?: number, change: Partial<TeacherState> = {}) => {
  const save = structuredClone(atTheGate[told])
  Object.assign(save.state, change)
  return new Bot(new TeacherChapter(save), habits, seed, dt)
}
export const atTheMountain = (helped: Village[], told: Told = 'feet', habits?: Habits, seed?: number, dt?: number) => {
  const bot = onTheRoad(told, habits, seed, dt, { helped })
  Object.assign(bot.state.player, { x: FOOT.x - 2, z: FOOT.z })
  bot.toMountain()
  return bot
}
