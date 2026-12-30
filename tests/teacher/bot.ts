import { isFighting } from '../../src/sim/fight'
import { distance, distanceToLine } from '../../src/sim/math'
import type { Input } from '../../src/sim/player'
import { type TeacherChapter, trackToRead } from '../../src/sim/teacher/rules'
import { BANK, FIRES, FOOT, GATE, inTallGrass, MOUTH, PANDULA, SLOPE, SPEAKERS, STONES, type Village } from '../../src/sim/teacher/world'
import type { Point } from '../../src/sim/world'
import { FightingHand, type Skill, skills } from '../fighter'
import { DT, PlayerBot } from '../player-bot'

/** How a simulated player plays: how he fights, how much of his running speed he makes use of, and how many seconds he thinks before each step of a task. */
export interface Habits { skill: Skill; speed: number; thinks: number }

export const players = {
  beginner: { skill: skills.beginner, speed: 0.6, thinks: 3 },
  careful: { skill: skills.learned, speed: 0.75, thinks: 1.6 },
  nearPerfect: { skill: skills.good, speed: 1, thinks: 0.3 },
} satisfies Record<string, Habits>

/** Round the men, through the tall grass to the end of the tank. */
const QUIET_WAY_TO_THE_TANK = [{ x: -50, z: -14 }, { x: -48, z: -40 }, { x: -46, z: -50 }]

/** From the girl to her father, from one patch of tall grass to the next. */
const HIDDEN_WAY_BACK = [{ x: 85.5, z: -51.5 }, { x: 76, z: -42.5 }, { x: 65, z: -34 }]

/** Plays Chapter 3. */
export class Bot extends PlayerBot<TeacherChapter> {
  private readonly hand: FightingHand
  private stuckAt: Point = { x: 0, z: 0 }
  private stuckFor = 0
  private aside = 0
  private wasBeaten = 0
  /** How often he was knocked down. */
  downs = 0

  constructor(chapter: TeacherChapter, readonly habits: Habits = players.nearPerfect, seed = 1, dt = DT) {
    super(chapter, dt)
    this.hand = new FightingHand(habits.skill, seed)
    // Other luck for everybody, so that two players do not play the same game.
    chapter.state.fight.seed = seed * 7919
  }

  scene(name: string) { return () => this.state.scene === name }

  override press(input: Partial<Input> = {}) {
    super.press(input)
    if (this.state.caught && !this.wasBeaten) this.downs++
    this.wasBeaten = this.state.caught
  }

  /** Fights when there is somebody to fight, and otherwise does `input`. */
  private ready(input: Partial<Input>): Partial<Input> {
    const { fight, player } = this.state
    return player.place === 'land' && fight.men.some(isFighting) ? this.hand.input(fight, player, this.dt) : input
  }

  /** Walks there as this player does, and round whatever is in the way. */
  private way(to: Point, extra: Partial<Input> = {}): Partial<Input> {
    const { player: p } = this.state, input = this.towards(to, extra), { speed } = this.habits
    this.stuckFor += this.dt
    if (distance(p.x, p.z, this.stuckAt.x, this.stuckAt.z) > 0.5) { this.stuckAt = { x: p.x, z: p.z }; this.stuckFor = 0 }
    if (this.stuckFor > 0.7) { this.aside = 0.9; this.stuckFor = 0 }
    this.aside -= this.dt
    const [x, z] = this.aside > 0 ? [input.moveZ!, -input.moveX!] : [input.moveX!, input.moveZ!]
    return { ...input, moveX: x * speed, moveZ: z * speed }
  }

  /** Goes there. Whoever attacks him on the way is fought first. Stops when the scene is over. */
  go(to: Point, near = 1.5, extra: Partial<Input> = {}, done: () => boolean = () => false) {
    const { scene } = this.state
    this.until(() => this.state.scene !== scene || done() || (!this.state.caught && distance(this.state.player.x, this.state.player.z, to.x, to.z) < near), () => this.ready(this.way(to, extra)), 260)
  }

  private think() {
    const { scene } = this.state
    let left = this.habits.thinks
    this.until(() => left <= 0 || this.state.scene !== scene, () => { left -= this.dt; return this.ready({}) }, 200)
  }

  private nearestCalm({ x, z }: Point) { return Math.min(99, ...this.state.fight.men.filter(m => m.mode === 'calm').map(m => distance(m.x, m.z, x, z))) }

  /** Creeps through the forest: waits in the tall grass until the men have walked away from there, and keeps clear of whoever comes close. */
  private creep(there: Point, near: number) {
    const p = this.state.player, low = () => ({ run: false, down: this.nearestCalm(p) < 15 })
    const isClear = () => this.state.fight.men.every(m => m.mode !== 'calm' || distanceToLine(m.x, m.z, [p, there]) > 11)
    this.until(isClear, () => {
      if (this.nearestCalm(p) > 8) return low()
      const spots = Array.from({ length: 12 }, (_, i) => ({ x: p.x + 2.5 * Math.sin(i * Math.PI / 6), z: p.z + 2.5 * Math.cos(i * Math.PI / 6) }))
      const good = (s: Point) => Math.min(12, this.nearestCalm(s)) + (inTallGrass(s.x, s.z) ? 6 : 0)
      return this.towards(spots.reduce((a, b) => (good(b) > good(a) ? b : a)), low())
    }, 90, true)
    this.until(() => distance(p.x, p.z, there.x, there.z) < near || this.state.scene !== 'road', () => this.ready(this.towards(there, low())), 60)
  }

  // Scenes ------------------------------------------------------------------

  sayName() {
    if (this.state.scene === 'prologue') this.chapter.begin()
    this.go(PANDULA, 2.6)
    this.act()
    this.until(this.scene('sword'))
  }

  learnSword() { this.until(this.scene('bow'), () => this.ready({}), 240) }

  shootPots() {
    this.until(this.scene('road'), () => {
      const { fight, player: p } = this.state, pot = fight.pots.find(o => !o.broken)
      if (!pot) return {}
      const aim = Math.atan2(pot.x - p.x, pot.z - p.z)
      return fight.stance === 'draw' ? { hold: fight.time < 1.1, aim } : fight.arrows.some(a => a.time < a.long) ? {} : { act: true, hold: true, aim }
    }, 120)
  }

  toRoad() { this.sayName(); this.learnSword(); this.shootPots() }

  /** Does what a village needs. `quietly`: without being seen, if that is possible there. */
  help(village: Village, quietly = false) {
    if (this.state.scene !== 'road') return
    const done = () => this.state.helped.includes(village)
    if (this.state.player.x < GATE.x) this.go(GATE, 1.5)
    if (village === 'tank') {
      if (quietly) { for (const p of QUIET_WAY_TO_THE_TANK) this.go(p, 2, { run: false, down: p.z < -30 }) } else {
        this.go(SPEAKERS.tank, 5)
        this.think()
        this.go({ x: MOUTH.x, z: BANK.z + 2 }, 2)
      }
      this.think()
      for (const stone of STONES) {
        this.go(stone, 1.2, { down: true }, done)
        if (!quietly) this.think()
        this.until(() => done() || this.state.scene !== 'road' || this.state.stones[STONES.indexOf(stone)]!, () => (this.chapter.action?.kind === 'stone' ? { act: true, down: true } : { ...this.towards(stone, { down: this.state.player.breath > 0.3 }) }), 60)
      }
      if (this.state.scene === 'road') this.go({ x: MOUTH.x, z: BANK.z + 2 }, 2)
      return
    }
    if (village === 'forest') {
      this.go(SPEAKERS.forest, 5)
      this.think()
      const go = (to: Point, near: number) => (quietly ? this.creep(to, near) : this.go(to, near, {}, done))
      for (let track = trackToRead(this.state); track; track = trackToRead(this.state)) {
        go(track, 1)
        this.act()
        this.think()
      }
      while (this.state.scene === 'road' && !done()) {
        const { chuti } = this.state
        if (chuti.with === 'aba') {
          if (quietly) for (const p of HIDDEN_WAY_BACK) go(p, 1.5)
          go(SPEAKERS.forest, 2)
        } else { go(chuti, 1.8); this.act() }
      }
      return
    }
    this.go(SPEAKERS.rice, 5)
    this.think()
    this.until(() => done() || this.state.scene !== 'road', () => {
      const m = this.state.fight.men.find(o => o.band === 'rice' && o.mode !== 'gone' && o.mode !== 'flee')
      return this.ready(m ? this.way(m) : {})
    }, 260)
  }

  toMountain() {
    if (this.state.scene !== 'road') return
    this.go(FOOT, 3)
    if (this.state.scene === 'road') this.act()
  }

  /** Until the captain has given up. Returns whether he won at the first try. */
  lastFight() {
    const { retries } = this.state
    this.until(() => this.chapter.action?.kind === 'name', () => this.ready({}), 1200)
    return this.state.retries === retries
  }

  toFires() { this.act(); this.until(this.scene('fires')) }

  playFlute() {
    for (const p of SLOPE.slice(1, -1)) this.go(p, 2, { run: false })
    this.go(FIRES.at(-1)!, 3, { run: false })
    this.act()
    this.until(this.scene('epilogue'))
  }

  playAll(villages: readonly Village[], quietly = false) {
    this.toRoad()
    for (const v of villages) this.help(v, quietly)
    this.toMountain()
    this.lastFight()
    this.toFires()
    this.playFlute()
  }
}
