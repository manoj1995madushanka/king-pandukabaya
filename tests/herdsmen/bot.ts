import { distance } from '../../src/sim/math'
import type { Input } from '../../src/sim/player'
import type { HerdsmenChapter, Told } from '../../src/sim/herdsmen/rules'
import { DEER_TRAILS, FLUTE, FORD, FRIEND_SPOT, HOUSE, PATH, SIGNS, SONA } from '../../src/sim/herdsmen/world'
import type { Point } from '../../src/sim/world'
import { PlayerBot } from '../player-bot'

type Gait = 'still' | 'low' | 'walk' | 'run'
export type Style = (nearestMan: number) => Gait
const inputOf: Record<Gait, Partial<Input>> = { still: { down: true, run: false, moveX: 0, moveZ: 0 }, low: { down: true, run: false }, walk: { run: false }, run: { run: true } }

/** Runs when the men are far, and is low only when they are close. */
export const nearPerfect: Style = near => (near > 15 ? 'run' : near > 6.5 ? 'walk' : 'low')
/** Never runs, and goes low in good time. */
export const careful: Style = near => (near > 18 ? 'walk' : 'low')

/** Through the tall grass by the river, and across the path of the men. */
export const CAREFUL_ROUTE = [{ x: -30, z: 16 }, { x: 0, z: 16 }]
export const RUNNERS_ROUTE = [{ x: -18, z: 24 }, { x: 14, z: 24 }]
export const WAY_HOME = [{ x: 4.5, z: 20 }, { x: -12, z: 18 }, { x: -24, z: 24 }, { x: -40, z: 20 }]

/** Plays Chapter 2. */
export class Bot extends PlayerBot<HerdsmenChapter> {
  get nearestMan() { const p = this.state.player; return Math.min(Infinity, ...this.state.men.map(m => distance(m.x, m.z, p.x, p.z))) }
  scene(name: string) { return () => this.state.scene === name }

  // The scenes, played well -------------------------------------------------

  toCamp() {
    this.chapter.begin()
    this.act()
    for (const p of PATH.slice(1, -1)) this.goTo(p, 2)
    this.goTo(SONA, 9)
    this.until(this.scene('tracks'), () => this.towards(SONA, { down: true, run: false }), 20)
  }

  readTracks() {
    const { rest } = this.state.deer, before = this.state.scene
    for (const track of DEER_TRAILS[rest]!.tracks) {
      this.goTo(track, 1, { run: false, down: track === DEER_TRAILS[rest]!.tracks.at(-1) })
      this.act()
      if (this.state.scene !== before && before !== 'tracks') return
    }
  }

  /** Creeps up to the deer. */
  hunt() {
    this.until(this.scene('fire'), () => (this.state.deer.mode === 'run' ? {} : this.towards(this.state.deer, { run: false, down: true })), 60)
  }

  /** Limps home and looks at the signs he is asked to look at. */
  fetchFire(signs: readonly ('prints' | 'dog' | 'ashes' | 'friend')[] = []) {
    this.goTo({ x: 4, z: 6 }, 2)
    this.goTo({ x: -16, z: 0 }, 2)
    for (const sign of ['prints', 'dog', 'ashes', 'friend'] as const) {
      if (!signs.includes(sign)) continue
      if (sign === 'friend') this.goTo({ x: -43, z: 5 }, 1.5)
      this.goTo(sign === 'friend' ? FRIEND_SPOT : SIGNS[sign], 1)
      this.act()
    }
    if (!signs.includes('ashes')) this.goTo({ x: -32, z: 2.4 }, 1.5)
    this.until(this.scene('choice'), () => this.towards(HOUSE.door))
  }

  /** Answers Sena, and waits until the dogs bark. */
  tell(choose: 0 | 1): Told {
    this.wait(1)
    this.press({ choose })
    this.until(this.scene('flute'))
    return this.state.told!
  }

  toDogs(signs: readonly ('prints' | 'dog' | 'ashes' | 'friend')[], choose: 0 | 1): Told {
    this.toCamp(); this.readTracks(); this.hunt(); this.fetchFire(signs)
    return this.tell(choose)
  }

  /** Follows a route, and moves as `style` says. Stops when the scene is over or he is caught. */
  sneak(route: readonly Point[], goal: () => Point, style: Style, limit = 240) {
    const scene = this.state.scene, over = () => this.state.scene !== scene || this.state.caught > 0
    const step = (to: Point) => {
      if (this.chapter.action?.kind === 'sena') return { act: true }
      return this.towards(to, inputOf[style(this.nearestMan)])
    }
    for (const p of route) this.until(() => over() || distance(this.state.player.x, this.state.player.z, p.x, p.z) < 1.6, () => step(p), limit)
    this.until(over, () => step(goal()), limit)
  }

  reachSena(route: readonly Point[], style: Style) { this.sneak(route, () => this.state.sena, style) }

  goHome(route: readonly Point[], style: Style) { this.sneak(route, () => HOUSE.door, style) }

  /** Tells the full truth, brings Sena home and never runs. */
  playWell(watch: () => void = () => {}) {
    const step = this.chapter.step.bind(this.chapter)
    this.chapter.step = (input, dt) => { step(input, dt); watch() }
    this.toDogs(['prints', 'dog', 'ashes', 'friend'], 1)
    this.reachSena(CAREFUL_ROUTE, careful)
    this.goHome(WAY_HOME, careful)
    this.atDusk()
  }

  atDusk() {
    this.goTo(FLUTE, 1.2, { run: false })
    this.act()
    this.until(this.scene('epilogue'), () => this.towards(this.state.player.x > 32 ? PATH[3]! : this.state.player.x > 2 ? PATH[2]! : FORD))
  }
}
