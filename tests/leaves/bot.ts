import { distance } from '../../src/sim/math'
import type { Input } from '../../src/sim/player'
import { leaderOf, wouldYield } from '../../src/sim/leaves/brothers'
import type { LeavesChapter, Word } from '../../src/sim/leaves/rules'
import { BOAT, CANDA_SITS, DRAWINGS, GOLDEN_LEAF, GROUPS, HIS_PLACE, LEAVES, PALI } from '../../src/sim/leaves/world'
import type { Point } from '../../src/sim/world'
import { leaders, type Leading, LeadingHand } from '../leader'
import { DT, PlayerBot } from '../player-bot'

/** Plays Chapter 4. */
export class Bot extends PlayerBot<LeavesChapter> {
  private readonly hand: LeadingHand
  private stuckAt: Point = { x: 0, z: 0 }
  private stuckFor = 0
  private aside = 0
  private wasDown = 0
  /** How often he was knocked down. */
  downs = 0

  constructor(chapter: LeavesChapter, readonly leading: Leading = leaders.nearPerfect, seed = 1, dt = DT) {
    super(chapter, dt)
    this.hand = new LeadingHand(leading, seed)
    chapter.state.battle.fight.seed = seed * 7919
  }

  scene(name: string) { return () => this.state.scene === name }

  /** Waits until Act does this, and presses it. */
  when(kind: string) { this.until(() => this.chapter.action?.kind === kind); this.act() }

  override press(input: Partial<Input> = {}) {
    super.press(input)
    if (this.state.caught && !this.wasDown) this.downs++
    this.wasDown = this.state.caught
  }

  /** Walks there, and round whatever is in the way. */
  go(to: Point, near = 1.5, extra: Partial<Input> = {}) {
    const { scene } = this.state
    this.until(() => this.state.scene !== scene || distance(this.state.player.x, this.state.player.z, to.x, to.z) < near, () => this.way(to, extra), 90)
  }

  private way(to: Point, extra: Partial<Input> = {}): Partial<Input> {
    const { player: p } = this.state, input = this.towards(to, extra)
    this.stuckFor += this.dt
    if (distance(p.x, p.z, this.stuckAt.x, this.stuckAt.z) > 0.5) { this.stuckAt = { x: p.x, z: p.z }; this.stuckFor = 0 }
    if (this.stuckFor > 0.7) { this.aside = 0.9; this.stuckFor = 0 }
    this.aside -= this.dt
    return this.aside > 0 ? { ...input, moveX: input.moveZ!, moveZ: -input.moveX! } : input
  }

  // Scenes ------------------------------------------------------------------

  sayName() {
    if (this.state.scene === 'prologue') this.chapter.begin()
    this.go(PALI, 3)
    this.when('name')
    this.until(this.scene('leaves'))
  }

  feed() {
    for (const leaf of LEAVES) { this.go(leaf, 1.4); this.act() }
    this.go(PALI, 3)
    this.act()
    for (const group of GROUPS) { this.go(group, 3.2); this.act() }
  }

  answer(word: Word) {
    this.until(() => this.chapter.hud.choice !== null)
    this.press({ choose: word === 'promise' ? 0 : 1 })
    this.until(this.scene('soldiers'))
  }

  toSoldiers(word: Word = 'promise') { this.sayName(); this.feed(); this.answer(word) }

  /** What this player does in a battle now. */
  lead(): Partial<Input> {
    const { battle, player, brothers, hunt, scene } = this.state, near = (p: Point) => distance(p.x, p.z, player.x, player.z)
    if (scene !== 'field') return this.hand.input(battle, player, this.dt)
    const ready = brothers.filter(b => b.at === 'field' && wouldYield(battle, b.name) && near(b) < 16).sort((a, b) => near(a) - near(b))[0]
    return this.hand.input(battle, player, this.dt, battle.bands.find(b => b.name === hunt.who && b.mode !== 'gone') ?? null, ready ? leaderOf(battle, ready.name) : null)
  }

  /** Against the father's soldiers. */
  fight() { this.until(this.scene('flags'), () => this.lead(), 400) }

  evening() {
    this.wait(2)
    for (const [i, at] of DRAWINGS.entries()) { this.go(at, 1); this.until(() => this.state.looked.length > i) }
    this.go(CANDA_SITS, 2.4)
    this.when('canda')
    this.go(GOLDEN_LEAF, 1.4)
    this.when('gold')
    this.go(HIS_PLACE, 1.6)
    this.when('sleep')
  }

  /** Against the brothers. */
  meetBrothers() { this.until(this.scene('father'), () => this.lead(), 900) }

  toFather() {
    const { state } = this
    for (const b of state.brothers) if (b.at === 'lost') { this.go(b, 0.8); this.act() }
    this.until(() => distance(state.father.x, state.father.z, state.player.x, state.player.z) < 3, () => this.way(state.father), 60)
    this.act()
    this.until(this.scene('river'))
  }

  toBoat() {
    this.go(BOAT, 3.5)
    this.when('boat')
  }

  playAll(word: Word = 'promise') {
    this.toSoldiers(word)
    this.fight()
    this.evening()
    this.meetBrothers()
    this.toFather()
    this.toBoat()
  }
}
