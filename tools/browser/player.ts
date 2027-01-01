/**
 * Runs in the page. A simulated player decides, and presses the keys and moves the mouse as a person does.
 * The game's own frames run in between, but as fast as the computer can.
 */
import type { Chapter } from '../../src/sim/chapter'
import type { Input } from '../../src/sim/player'
import type { LeavesChapter, LeavesState } from '../../src/sim/leaves/rules'
import type { TeacherChapter, TeacherState } from '../../src/sim/teacher/rules'
import type { Stage } from '../../src/view/stage'
import { leaders } from '../../tests/leader'
import { Bot as LeavesBot } from '../../tests/leaves/bot'
import { Bot as TeacherBot, players } from '../../tests/teacher/bot'

interface Page {
  game: { chapter: Chapter; stage: Stage }
  tick(seconds: number): void
  player: typeof player
}
const page = window as unknown as Page
/** As in `ui/controls.ts`: how far the view turns for one pixel of the mouse. */
const TURN = 0.0045

const held = new Set<string>()
function key(code: string, down: boolean) {
  if (held.has(code) === down) return
  if (down) held.add(code); else held.delete(code)
  dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true, cancelable: true }))
}
const tap = (code: string) => { key(code, false); key(code, true) }

function lookTowards(yaw: number) {
  const { view } = page.game.stage, off = Math.atan2(Math.sin(view.yaw - yaw), Math.cos(view.yaw - yaw)), x = 5000
  if (Math.abs(off) < 0.003) return
  const send = (type: string, clientX: number) => document.querySelector('#scene')!.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: 'mouse', clientX, clientY: 300, bubbles: true }))
  send('pointerdown', x); send('pointermove', x + off / TURN); send('pointerup', x + off / TURN)
}

/** Who can play which chapter. */
const bots = {
  teacher: (chapter: Chapter, who: string, seed: number, dt: number) => new TeacherBot(chapter as TeacherChapter, players[who as keyof typeof players], seed, dt),
  leaves: (chapter: Chapter, who: string, seed: number, dt: number) => new LeavesBot(chapter as LeavesChapter, leaders[who as keyof typeof leaders], seed, dt),
}
const fightOf = (state: Chapter['state']) => ('battle' in state ? (state as LeavesState).battle.fight : (state as TeacherState).fight)

const player = {
  frames: 0,
  bot: null as TeacherBot | LeavesBot | null,
  /** One frame of the game with this input, given as keys and mouse. */
  step(input: Input, dt: number) {
    const { view } = page.game.stage, far = Math.hypot(input.moveX, input.moveZ), fight = fightOf(page.game.chapter.state), aims = fight.stance === 'draw' || (input.hold && input.act)
    if (aims) lookTowards(input.aim + (view.yaw - view.aim))
    else if (far > 0.1) lookTowards(Math.atan2(input.moveX, input.moveZ))
    // Walking slowly is done by pressing the key only some of the time, as somebody does who hesitates.
    key('KeyW', !aims && far > 0.1 && (far > 0.95 || (player.frames * 0.618) % 1 < far))
    key('ShiftLeft', input.run)
    key('Space', input.down)
    if (input.act) tap('KeyE'); else key('KeyE', input.hold)
    if (input.order) { tap('KeyQ'); key('KeyQ', false) }
    if (input.choose !== undefined) { const code = `Digit${input.choose + 1}`; tap(code); key(code, false) }
    page.tick(dt)
    player.frames++
  },
  /** Somebody who plays like this takes over the chapter that is open. `seed` is his luck. */
  start(who = 'nearPerfect', seed = 1, dt = 1 / 60) {
    const chapter = new Proxy({}, { get: (_, name) => (name === 'step' ? player.step : Reflect.get(page.game.chapter, name, page.game.chapter)) })
    return (player.bot = bots[page.game.chapter.id as keyof typeof bots](chapter as Chapter, who, seed, dt))
  },
  /** Lets go of every key. */
  release() { for (const code of [...held]) key(code, false) },
}
// What is not a real finger or mouse cannot be captured.
Element.prototype.setPointerCapture = () => {}
page.player = player
