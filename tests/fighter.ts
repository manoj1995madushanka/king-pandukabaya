import { DRAW, type Fight, type Fighter, isFighting } from '../src/sim/fight'
import { distance, roll } from '../src/sim/math'
import type { Input, Player } from '../src/sim/player'

/** How well a simulated player fights. Times are in seconds, shares from 0 to 1. */
export interface Skill {
  /** How long he needs to see that a weapon is lifted, and how much that changes. */
  react: number; spread: number
  /** How often he does not see it at all, and how often he strikes back when somebody is open. */
  misses: number; answers: number
  /** He strikes all the time and never guards. */
  wild?: boolean
  /** How often he hits what he aims at. Without it, he does not use the bow. */
  aims?: number
}

export const skills = {
  wild: { react: 0.3, spread: 0, misses: 1, answers: 1, wild: true },
  beginner: { react: 0.45, spread: 0.15, misses: 0.3, answers: 0.6 },
  learned: { react: 0.38, spread: 0.12, misses: 0.15, answers: 0.85 },
  good: { react: 0.3, spread: 0.1, misses: 0.05, answers: 0.95, aims: 0.8 },
} satisfies Record<string, Skill>

const towards = (from: { x: number; z: number }, to: { x: number; z: number }) => Math.atan2(to.x - from.x, to.z - from.z)

/** Fights as a person would: through the same few buttons, and with slow eyes. */
export class FightingHand {
  private readonly luck: { seed: number }
  /** What he has made of each man's last lift, or of his last weak moment. */
  private readonly seen = new Map<Fighter, { mode: string; at: number; acts: boolean }>()
  private now = 0
  private holding = 0
  private aim = 0

  constructor(readonly skill: Skill, seed: number) { this.luck = { seed } }

  input(fight: Fight, aba: Player, dt: number): Partial<Input> {
    this.now += dt
    const { skill } = this, near = (m: Fighter) => distance(m.x, m.z, aba.x, aba.z), men = fight.men.filter(isFighting).sort((a, b) => near(a) - near(b))
    if (!men.length) return {}
    if (skill.wild) return near(men[0]!) < 3 ? { act: true } : this.walk(aba, men[0]!)

    // Arrows first, for as long as nobody is close.
    if (this.holding) {
      this.holding += dt
      if (near(men[0]!) < 3 || this.holding > DRAW + 0.25) { this.holding = 0; return { hold: false, aim: this.aim } }
      return { hold: true, aim: this.aim }
    }
    const target = men.find(m => !m.surprised)
    if (skill.aims && fight.bow && target && near(men[0]!) > 6 && near(target) < 30) {
      this.holding = dt
      this.aim = towards(aba, target) + (roll(this.luck) < skill.aims ? 0 : 0.3)
      return { act: true, hold: true, aim: this.aim }
    }

    for (const m of men) {
      const mode = m.mode === 'lift' ? 'lift' : m.mode === 'open' || m.mode === 'stopped' ? 'open' : 'other', last = this.seen.get(m)
      if (last?.mode === mode && !(mode === 'lift' && m.time < dt * 1.5)) continue
      const slow = skill.react + (roll(this.luck) * 2 - 1) * skill.spread
      this.seen.set(m, { mode, at: this.now + (mode === 'open' ? slow * 0.7 : slow), acts: roll(this.luck) < (mode === 'lift' ? 1 - skill.misses : skill.answers) })
    }
    const knows = (m: Fighter) => { const s = this.seen.get(m)!; return s.acts && this.now >= s.at }
    if (men.some(m => m.mode === 'lift' && knows(m))) return { down: true }
    const open = men.find(m => this.seen.get(m)!.mode === 'open' && knows(m) && near(m) < 3.4)
    if (open) return { act: true }
    return near(men[0]!) > 9 ? this.walk(aba, men[0]!) : {}
  }

  private walk(aba: Player, to: { x: number; z: number }): Partial<Input> { const a = towards(aba, to); return { moveX: Math.sin(a), moveZ: Math.cos(a) } }
}
