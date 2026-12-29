import { describe, expect, it, vi } from 'vitest'
import { type Village, VILLAGES } from '../../src/sim/teacher/world'
import { players } from './bot'
import { atTheMountain, onTheRoad } from './starts'

// Whole games are played here. A busy computer needs more than the usual five seconds.
vi.setConfig({ testTimeout: 30_000 })

/** How hard Chapter 3 is, measured with simulated players. The tables in docs/SPEC.md come from the same players. */
describe('the afternoon', () => {
  it('gives a careful player time for two villages, and seldom for three when he is also slow', () => {
    const helped = (['careful', 'beginner'] as const).map(who => [1, 2, 3, 4, 5, 6].map(seed => {
      const bot = onTheRoad('feet', players[who], seed, 1 / 30)
      for (const v of [VILLAGES[seed % 3]!, VILLAGES[(seed + 1 + (seed > 3 ? 1 : 0)) % 3]!, VILLAGES[(seed + 2 - (seed > 3 ? 1 : 0)) % 3]!]) bot.help(v)
      return bot.state.helped.length
    }))
    expect(Math.min(...helped[0]!)).toBeGreaterThanOrEqual(2)
    expect(helped[1]!.filter(n => n >= 2).length).toBeGreaterThanOrEqual(3)
    expect(helped[1]!.filter(n => n === 3).length).toBeLessThanOrEqual(1)
  })
})

describe('the last fight', () => {
  it('is won more often with every village', () => {
    const won = ([[], ['rice'], ['rice', 'tank'], ['rice', 'tank', 'forest']] as Village[][]).map(helped =>
      (['careful', 'beginner'] as const).reduce((sum, who) => sum + Array.from({ length: 30 }, (_, i) => Number(atTheMountain(helped, 'feet', players[who], i + 1, 1 / 30).lastFight())).reduce((a, b) => a + b), 0))
    expect(won).toEqual([...won].sort((a, b) => a - b))
    expect(won[3]! - won[0]!).toBeGreaterThan(12)
  }, 30_000)
})
