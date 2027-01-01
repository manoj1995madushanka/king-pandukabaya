/** What simulated players press in the chapters that exist, frame by frame. */
import { HerdsmenChapter } from '../../src/sim/herdsmen/rules'
import { LeavesChapter } from '../../src/sim/leaves/rules'
import type { Input } from '../../src/sim/player'
import { PondChapter } from '../../src/sim/pond/rules'
import { TeacherChapter } from '../../src/sim/teacher/rules'
import { Bot as HerdsmenBot } from '../../tests/herdsmen/bot'
import { Bot as LeavesBot } from '../../tests/leaves/bot'
import type { PlayerBot } from '../../tests/player-bot'
import { Bot as PondBot } from '../../tests/pond/bot'
import { Bot as TeacherBot } from '../../tests/teacher/bot'

export interface Recording {
  chapter: string
  inputs: Input[]
  /** The scene in which it stops. */
  end: string
}

function record(bot: PlayerBot<PondChapter> | PlayerBot<HerdsmenChapter> | PlayerBot<TeacherChapter> | PlayerBot<LeavesChapter>, play: () => void): Recording {
  const { chapter } = bot, step = chapter.step.bind(chapter), inputs: Input[] = []
  chapter.step = (input, dt) => { inputs.push(input); step(input, dt) }
  play()
  return { chapter: chapter.id, inputs, end: chapter.state.scene }
}

export const recordings: Record<string, () => Recording> = {
  pond() {
    const bot = new PondBot(new PondChapter())
    return record(bot, () => {
      bot.toWarning(); bot.leaveTree(); bot.warn('nanda'); bot.warn('deva'); bot.hide()
      bot.until(() => bot.state.scene === 'search')
      bot.survive()
      bot.until(() => bot.state.scene === 'silence' || bot.state.caught > 0, {}, 60, true)
      bot.wait(4)
    })
  },
  herdsmen() {
    const bot = new HerdsmenBot(new HerdsmenChapter())
    return record(bot, () => bot.playWell())
  },
  caught() {
    const bot = new HerdsmenBot(new HerdsmenChapter())
    return record(bot, () => {
      bot.toDogs(['dog'], 0)
      bot.until(bot.scene('wayHome'))
      bot.until(() => bot.state.caught > 0, { moveX: -0.7, moveZ: -0.7, run: true })
      bot.wait(6)
    })
  },
  teacher() {
    const bot = new TeacherBot(new TeacherChapter())
    // The same luck as in the game itself.
    bot.state.fight.seed = new TeacherChapter().state.fight.seed
    return record(bot, () => bot.playAll(['tank', 'rice']))
  },
  leaves() {
    const bot = new LeavesBot(new LeavesChapter())
    bot.state.battle.fight.seed = new LeavesChapter().state.battle.fight.seed
    return record(bot, () => bot.playAll())
  },
}
