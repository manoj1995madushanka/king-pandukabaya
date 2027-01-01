import { type Battle, type BattleBand, FORM, GATHER } from '../src/sim/battle'
import { isFighting } from '../src/sim/fight'
import { angleBetween, distance, roll } from '../src/sim/math'
import type { Input, Player } from '../src/sim/player'
import type { Point } from '../src/sim/world'
import { FightingHand, type Skill, skills } from './fighter'

/** How well a simulated player leads his men. Times are in seconds, shares from 0 to 1. */
export interface Leading {
  hand: Skill
  /** He never gives an order. */
  silent?: boolean
  /** How long he needs to see what a band is doing, and how often he does not see it at all. */
  react: number
  misses: number
  /** How much of his speed he makes use of, and how long he thinks when something is over. */
  speed: number
  thinks: number
  /** Whom he goes for first: whoever is near, or whoever Canda has chosen. */
  first: 'near' | 'canda'
}

export const leaders = {
  /** Only runs after Canda, with his men behind him, and never gives an order. */
  chaser: { hand: skills.learned, silent: true, react: 0.5, misses: 0, speed: 0.9, thinks: 0.6, first: 'canda' },
  silent: { hand: skills.beginner, silent: true, react: 0.5, misses: 0, speed: 0.7, thinks: 1.5, first: 'near' },
  beginner: { hand: skills.beginner, react: 1, misses: 0.35, speed: 0.7, thinks: 2, first: 'near' },
  careful: { hand: skills.learned, react: 0.7, misses: 0.12, speed: 0.85, thinks: 1, first: 'canda' },
  nearPerfect: { hand: skills.good, react: 0.35, misses: 0, speed: 1, thinks: 0.3, first: 'canda' },
} satisfies Record<string, Leading>

const towards = (from: Point, to: Point) => Math.atan2(to.x - from.x, to.z - from.z)

/** Leads men as a person would: sees late, misses things, and turns round before he gives an order. */
export class LeadingHand {
  private readonly luck: { seed: number }
  private readonly hand: FightingHand
  /** What he has made of each band's last move. */
  private readonly seen = new Map<BattleBand, { mode: string; at: number; acts: boolean }>()
  private now = 0
  private idle = 0

  constructor(readonly leading: Leading, seed: number) { this.luck = { seed: seed * 31 + 5 }; this.hand = new FightingHand({ ...leading.hand, aims: undefined }, seed) }

  /** `chosen` is the band that Canda goes for, and `calls` somebody who would give up if Aba spoke to him. */
  input(battle: Battle, aba: Player, dt: number, chosen: BattleBand | null = null, calls: Point | null = null): Partial<Input> {
    this.now += dt
    this.idle -= dt
    const { leading } = this, far = (p: Point) => distance(p.x, p.z, aba.x, aba.z), bands = battle.bands.filter(b => b.mode !== 'gone').sort((a, b) => far(a) - far(b))
    if (calls) return far(calls) < 4.6 ? { act: true } : this.go(aba, calls)
    for (const b of bands) {
      const last = this.seen.get(b)
      if (last?.mode === b.mode) continue
      this.seen.set(b, { mode: b.mode, at: this.now + leading.react * (0.7 + 0.6 * roll(this.luck)), acts: roll(this.luck) >= leading.misses })
      if (b.mode === 'back') this.idle = leading.thinks
    }
    const knows = (b: BattleBand) => { const s = this.seen.get(b)!; return s.acts && this.now >= s.at }, stays = battle.order === 'stay'
    const comes = bands.find(b => b.mode === 'gather' || b.mode === 'run'), open = bands.find(b => b.mode === 'open' && far(b) < 14)

    if (!leading.silent) {
      // They wait for his word.
      if (!stays && bands[0]?.waits) return angleBetween(aba.heading, towards(aba, bands[0])) < 0.35 ? { order: true } : this.go(aba, bands[0])
      if (comes && (knows(comes) || (stays && comes.mode === 'run'))) {
        const from = towards(aba, comes), off = stays ? angleBetween(battle.line.heading, towards(battle.line, comes)) : 9, left = comes.mode === 'gather' ? GATHER - comes.time + 1 : 0
        if (stays && (off < 0.9 || left < FORM + 0.2)) return this.guard(battle, aba, dt)
        if (stays) return { order: true }
        return angleBetween(aba.heading, from) < 0.35 ? { order: true } : { moveX: Math.sin(from) * 0.3, moveZ: Math.cos(from) * 0.3 }
      }
      if (open && knows(open)) return stays ? { order: true } : far(open) > 3 ? this.go(aba, open) : this.guard(battle, aba, dt)
      // He waits behind his line until the next one comes, for as long as somebody is near.
      if (stays && bands.some(b => far(b) < 24 && ['wait', 'back', 'gather', 'run'].includes(b.mode))) return this.guard(battle, aba, dt)
      if (stays && this.idle <= 0) return { order: true }
    }
    if (battle.fight.men.some(m => isFighting(m) && far(m) < 4.5)) return this.guard(battle, aba, dt)
    if (this.idle > 0) return {}
    const target = (leading.first === 'canda' ? chosen : null) ?? bands[0]
    if (!target) return {}
    // Somebody who knows what he does lets them come to him.
    if (!leading.silent && !['alone', 'mixed'].includes(target.mode) && far(target) < 17) return {}
    return this.go(aba, target)
  }

  private guard(battle: Battle, aba: Player, dt: number): Partial<Input> {
    const near = battle.fight.men.some(m => isFighting(m) && distance(m.x, m.z, aba.x, aba.z) < 5)
    return near ? this.hand.input(battle.fight, aba, dt) : {}
  }

  private go(aba: Player, to: Point): Partial<Input> { const a = towards(aba, to), { speed } = this.leading; return { moveX: Math.sin(a) * speed, moveZ: Math.cos(a) * speed, run: true } }
}
