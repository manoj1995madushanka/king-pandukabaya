import { describe, expect, it, vi } from 'vitest'
import { ownMen } from '../../src/sim/battle'
import { inAnyOrder } from '../../src/sim/leaves/brothers'
import type { Village } from '../../src/sim/teacher/world'
import { leaders } from '../leader'
import { at } from './starts'

// Whole games are played here. A busy computer needs more than the usual five seconds.
vi.setConfig({ testTimeout: 30_000 })

const GAMES = 12
const VILLAGES: readonly Village[][] = [[], ['tank'], ['tank', 'rice'], ['tank', 'forest', 'rice']]
/** How many brothers live and how many men stay, on average. The table in docs/SPEC.md comes from the same players, with 24 games each. */
function play(who: keyof typeof leaders, helped: Village[]) {
  const games = Array.from({ length: GAMES }, (_, i) => {
    const bot = at('field', leaders[who], { helped, seed: i + 1, dt: 1 / 30 })
    bot.state.brothers = inAnyOrder(bot.state.battle.fight)
    bot.meetBrothers()
    return { saved: bot.state.brothers.filter(b => b.at === 'saved').length, men: ownMen(bot.state.battle).length }
  })
  const mean = (k: 'saved' | 'men') => games.reduce((sum, g) => sum + g[k], 0) / GAMES
  return { saved: mean('saved'), men: mean('men'), all: games.filter(g => g.saved === 5).length }
}

/** How hard Chapter 4 is, measured with simulated players. */
describe('the battle against the brothers', () => {
  it('lets a beginner save two to four of them and keep half of his men, and a careful player about four', () => {
    const beginner = play('beginner', ['tank', 'rice']), careful = play('careful', ['tank', 'rice'])
    expect(beginner.saved).toBeGreaterThan(2)
    expect(beginner.saved).toBeLessThan(4)
    expect(beginner.men).toBeGreaterThan(5)
    expect(careful.saved).toBeGreaterThan(3.6)
    expect(careful.all).toBeLessThan(GAMES)
  })

  it('goes badly for somebody who gives no orders, also when he runs after Canda', () => {
    const careful = play('careful', ['tank', 'rice']), chaser = play('chaser', ['tank', 'rice']), silent = play('silent', ['tank', 'rice'])
    expect(chaser.saved).toBeLessThan(careful.saved - 0.8)
    expect(silent.saved).toBeLessThan(careful.saved - 1.2)
    expect(Math.max(chaser.men, silent.men)).toBeLessThan(careful.men * 0.65)
  })

  it('goes better with the men from every village', () => {
    const saved = VILLAGES.map(helped => play('beginner', helped).saved + play('careful', helped).saved)
    expect(saved[3]! - saved[0]!).toBeGreaterThan(1)
    // A little luck is allowed between two of them.
    saved.reduce((a, b) => { expect(b).toBeGreaterThan(a - 0.35); return b })
  })
})
