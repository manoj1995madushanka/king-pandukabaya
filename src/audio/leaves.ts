/** What Chapter 4 sounds like. */
import { FOOTING } from '../sim/fight'
import { type Brother, CANDA_NEEDS, CANDA_RESTS } from '../sim/leaves/brothers'
import { GOLD_SECONDS, type LeavesChapter, type LeavesMoment, type LeavesScene, type LeavesState, TURNS } from '../sim/leaves/rules'
import { BOAT, CAMP_FIRES, GROUPS, heightAt, isMud, isRipe, OXEN, SOLDIERS, STRAW } from '../sim/leaves/world'
import { distance } from '../sim/math'
import { GROWN, isUnderWater } from '../sim/player'
import type { Point } from '../sim/world'
import { battleSounds, battleSources, heardFrom, horn } from './battle'
import type { Air, ChapterSound, Cue } from './chapter-sound'

/** The eldest has the deepest horn. */
const HORNS: Record<Brother, number> = { gaja: 98, ravi: 123.5, megha: 110, mayura: 146.8, hansa: 164.8 }
/** One chord for each group whose leaves turn. Each is brighter than the one before. */
const CHORDS: readonly (readonly number[])[] = [[0, 7], [4, 12], [7, 16], [12, 19, 24]]
/** Cloth that falls, and a pole with it. */
const clothFalls: Cue = s => s.make((play, to, at) => { play.burst(to, at, 0.5, 900, 0.07, 0.6); play.ping(to, 300, at + 0.34, 0.14, 0.06, 'triangle') })
/** One low note for somebody who is not there any more. */
const low = (pitch: number): Cue => s => s.make((play, to, at) => { play.burst(to, at, 0.3, 1900, 0.05, 0.6); play.held(to, pitch, at + 0.15, 1.9, 0.07, 'sine'); play.held(to, pitch * 1.5, at + 0.35, 1.6, 0.03, 'sine') })

export const leavesSound: ChapterSound<LeavesChapter, LeavesMoment, LeavesScene> = {
  moments: {
    ...battleSounds<LeavesChapter>(({ state }) => state.battle),
    name: s => { s.look(); s.spirit() },
    leaf: s => s.make((play, to, at) => { play.burst(to, at, 0.16, 3200, 0.08, 0.8); play.ping(to, 784, at + 0.05, 0.5, 0.05, 'triangle') }),
    give: s => s.make((play, to, at) => { for (let i = 0; i < 4; i++) play.burst(to, at + i * 0.09, 0.14, 2600 + i * 300, 0.06, 0.8) }),
    // Rice in a bowl, and a wooden spoon.
    feed: s => s.make((play, to, at) => { play.ping(to, 540, at, 0.14, 0.12, 'triangle'); play.ping(to, 690, at + 0.16, 0.12, 0.09, 'triangle'); play.burst(to, at + 0.05, 0.25, 1500, 0.06, 0.7); play.ping(to, 659.3, at + 0.3, 0.8, 0.05, 'sine') }),
    // Light, if light could be heard. Nobody speaks over it.
    gold(s, { state }) {
      const turn = Math.max(1, TURNS.filter(at => state.gold! >= at).length) - 1
      s.make((play, to, at) => {
        CHORDS[turn]!.forEach((step, i) => { const f = 392 * 2 ** (step / 12); play.tone(to, f, at + i * 0.14, 3.6, 0.075, 'sine', 4.5); play.tone(to, f * 2, at + 0.1 + i * 0.14, 2.8, 0.022, 'sine', 5.5) })
        for (let i = 0; i < 12; i++) play.ping(to, 2093 * 2 ** ([0, 4, 7, 12][(i * 7) % 4]! / 12), at + 0.1 + ((i * 0.618) % 1) * 2, 0.7, 0.012, 'sine')
      })
    },
    word: s => s.make((play, to, at) => { play.drum(to, to, at, 0.9, 52); play.held(to, 196, at + 0.1, 2.2, 0.05, 'sine') }),
    // A stick in the sand.
    drawing: s => s.make((play, to, at) => { for (const [wait, long, pitch] of [[0, 0.22, 1700], [0.26, 0.34, 1300], [0.66, 0.2, 2000]] as const) play.burst(to, at + wait, long, pitch, 0.06, 1.1) }),
    sleep: null,
    comes(s, { state }) { for (const b of state.battle.bands) if (b.time < 0.1 && b.mode === 'wait') s.from(b, 40, horn(HORNS[b.name as Brother], 2.2, 0.3)) },
    // He has made up his mind, over there.
    chosen: s => s.noticed(),
    iron(s, { state }) { s.from(state.canda, 30, (play, to, at) => { play.ring(to, at, 1.1, 0.22, 1046.5); play.ring(to, at + 0.16, 1, 0.16, 880); play.knock(to, at, 0.4) }) },
    saved: s => { s.joy(); s.make((play, to, at) => { for (const [wait, level] of [[0.5, 0.11], [0.64, 0.06], [0.73, 0.03]] as const) play.ring(to, at + wait, 0.6, level, 1180) }) },
    // The iron has stopped in the middle. After a while the flag falls. Then there is nothing.
    lost(s, { state }) { const b = state.brothers.find(o => o.at === 'lost' && distance(o.x, o.z, state.canda.x, state.canda.z) < 4); if (b) s.from(b, 30, (play, to, at) => { play.burst(to, at + 1, 0.6, 800, 0.16, 0.6); play.knock(to, at + 1.3, 0.16) }) },
    flag: low(174.6),
    // One sword for five sons who live, or the flags of those who do not.
    flags: (s, c) => (c.state.flags.length ? low(146.8)(s, c) : s.joy()),
    boat: s => { s.splash(0.5); s.make((play, to, at) => { play.knock(to, at + 0.1, 0.4); play.knock(to, at + 0.55, 0.22) }) },
  },
  scenes: {
    leaves: clothFalls,
    soldiers: s => s.from(SOLDIERS.first, 40, (play, to, at) => { horn(146.8, 1.4, 0.3)(play, to, at + 0.2); horn(196, 2.2, 0.3)(play, to, at + 1.7) }),
    field: s => s.look(),
  },
  air: ({ state: s, leads, isFighting }): Air => ({ place: placeOf(s), danger: dangerIn(s, leads, isFighting), under: isUnderWater(s.player, GROWN), sources: sourcesIn(s, leads), step: stepIn(s) }),
}

const turnsToGold = (s: LeavesState) => s.scene === 'leaves' && s.gold !== null && s.gold < GOLD_SECONDS

/** Not even a bird sings while the leaves turn, or on the red field. */
function placeOf(s: LeavesState): Air['place'] {
  if (s.scene === 'flags' || s.scene === 'river' || s.scene === 'epilogue') return 'evening'
  return turnsToGold(s) || s.scene === 'field' || s.scene === 'father' ? 'quiet' : 'pasture'
}

/** Canda has just come out of the smoke alone. */
const isSilent = ({ scene, hunt, brothers, canda }: LeavesState) =>
  scene === 'field' && (hunt.who ? hunt.time >= CANDA_NEEDS : hunt.rest > CANDA_RESTS - 2.8) && brothers.some(b => b.at === 'lost' && distance(b.x, b.z, canda.x, canda.z) < 4)

function dangerIn(s: LeavesState, leads: boolean, isFighting: boolean) {
  const { battle } = s
  if (!leads || !isFighting || isSilent(s)) return 0
  return 0.28 + (battle.bands.some(b => b.mode === 'gather' || b.mode === 'run') ? 0.24 : 0) + 0.34 * (1 - battle.fight.footing / FOOTING)
}

function sourcesIn(s: LeavesState, leads: boolean): Air['sources'] {
  const { player: p, scene, hunt } = s, nearest = (all: readonly Point[]) => all.reduce((a, b) => (distance(a.x, a.z, p.x, p.z) <= distance(b.x, b.z, p.x, p.z) ? a : b))
  if (isSilent(s)) return {}
  switch (scene) {
    case 'wagon': return { cattle: heardFrom(OXEN[0]!, p, 7) }
    case 'leaves': return turnsToGold(s) ? {} : { cattle: heardFrom(OXEN[0]!, p, 5, 0.7), ...(s.fed.some(Boolean) && { crowd: heardFrom(nearest(GROUPS.filter((_, i) => s.fed[i])), p, 7, 0.9) }) }
    case 'soldiers': return leads ? battleSources(s.battle, p) : {}
    case 'flags': return { fire: heardFrom(nearest(CAMP_FIRES), p, 6), crowd: heardFrom(nearest(CAMP_FIRES), p, 12, 0.7) }
    case 'field': {
      const chosen = hunt.who && hunt.time > 0 ? s.brothers.find(b => b.name === hunt.who && b.at === 'field') : null
      return { fire: heardFrom(nearest(STRAW), p, 11), ...(leads && battleSources(s.battle, p)), ...(chosen && { iron: heardFrom(chosen, p, 26) }) }
    }
    case 'father': return { fire: heardFrom(nearest(STRAW), p, 7, 0.6) }
    case 'river': return { water: heardFrom({ x: BOAT.x + 2, z: p.z }, p, 9) }
    default: return {}
  }
}

const stepIn = ({ player: { x, z, vx, vz } }: LeavesState): Air['step'] => ({ on: heightAt(x, z) < -0.05 || isMud(x, z) ? 'water' : isRipe(x, z) ? 'grass' : 'path', level: Math.hypot(vx, vz) > 3.5 ? 1.3 : 1 })
