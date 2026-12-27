import type { Chapter } from '../src/sim/chapter'
import { distance } from '../src/sim/math'
import { type Input, noInput } from '../src/sim/player'
import type { Point } from '../src/sim/world'

export const DT = 1 / 60

/** Plays a chapter through the same input a person has: move, run, stay down, act. */
export class PlayerBot<C extends Chapter> {
  seconds = 0
  constructor(readonly chapter: C, readonly dt = DT) {}

  get state(): C['state'] { return this.chapter.state }

  press(input: Partial<Input> = {}) {
    this.chapter.step({ ...noInput(), ...input }, this.dt)
    this.seconds += this.dt
  }

  wait(seconds: number, input: Partial<Input> = {}) { this.until(() => false, input, seconds, true) }

  until(done: () => boolean, input: Partial<Input> | (() => Partial<Input>) = {}, limit = 60, timeoutIsFine = false) {
    for (let t = 0; t < limit; t += this.dt) {
      if (done()) return
      this.press(typeof input === 'function' ? input() : input)
    }
    if (!timeoutIsFine) throw new Error(`Bot gave up after ${limit}s in scene "${this.state.scene}" at ${JSON.stringify(this.state.player)}`)
  }

  goTo(target: Point, near = 1, extra: Partial<Input> = {}, limit = 60) {
    this.until(() => distance(this.state.player.x, this.state.player.z, target.x, target.z) < near, () => this.towards(target, extra), limit)
  }

  act() { this.press({ act: true }) }

  protected towards(t: Point, extra: Partial<Input> = {}): Partial<Input> {
    const p = this.state.player, d = distance(p.x, p.z, t.x, t.z) || 1
    return { moveX: (t.x - p.x) / d, moveZ: (t.z - p.z) / d, run: true, ...extra }
  }
}
