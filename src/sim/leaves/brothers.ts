/** Pali's five brothers on the red field, and Canda, who goes after them too. */
import { type Battle, isLeftAlone, join, newBand, OWN_COURAGE } from '../battle'
import { enter, type Fighter, newFighter, scatter } from '../fight'
import { distance, roll } from '../math'
import type { Player } from '../player'
import { walk, type Walker } from '../walker'
import { COME_FROM, PLANTED } from './world'

export type Brother = 'gaja' | 'ravi' | 'megha' | 'mayura' | 'hansa'
/** From the eldest to the youngest. */
export const BROTHERS: readonly Brother[] = ['gaja', 'ravi', 'megha', 'mayura', 'hansa']

export interface BrotherState extends Walker {
  name: Brother
  /** `lost`: his flag lies where he stood last. */
  at: 'away' | 'field' | 'saved' | 'lost'
}

/** Whom Canda has chosen, for how long he has been there, and how long he still rests. */
export interface Hunt { who: Brother | null; time: number; rest: number }

/** How many seconds after the start each of them may come, and how many bands fight at once at most. */
export const ARRIVE: readonly number[] = [0, 0, 0, 20, 40]
export const AT_ONCE = 3
export const MEN_EACH = 4
/** Aba could also beat him, but that takes long. */
const BROTHERS_COURAGE = 8
/** Each of them keeps his own ground, and goes no further from it than this. */
const KEEPS = 12
/** How long Canda needs, once he is there, and how long he rests after it. */
export const CANDA_NEEDS = 20, CANDA_RESTS = 4
const CANDA_STARTS = 6, CANDA_WALKS = 4.2, CANDA_REACH = 2.6

export const newHunt = (): Hunt => ({ who: null, time: 0, rest: CANDA_STARTS })

/** The five of them, in the order in which they will come. It is another one in every game. */
export function inAnyOrder(luck: { seed: number }): BrotherState[] {
  const left = [...BROTHERS]
  return COME_FROM.map(({ x, z }) => ({ name: left.splice(Math.floor(roll(luck) * left.length), 1)[0]!, at: 'away', x, z, heading: -Math.PI / 2, moving: false }))
}

export const leaderOf = (battle: Battle, name: Brother): Fighter | null => battle.fight.men.find(m => m.band === name && m.leader) ?? null
const bandOf = (battle: Battle, name: Brother) => battle.bands.find(b => b.name === name)

/** Brings the next brothers, when it is time and there is room for them. Returns who has come. */
export function bring(battle: Battle, brothers: BrotherState[], seconds: number): Brother[] {
  const come: Brother[] = []
  brothers.forEach((b, i) => {
    if (b.at !== 'away' || seconds < ARRIVE[i]! || brothers.filter(o => o.at === 'field').length >= AT_ONCE) return
    b.at = 'field'
    const men = [newFighter(b, b.heading, b.name, 'sword', 'captain'), ...Array.from({ length: MEN_EACH }, (_, n) => newFighter(b, b.heading, b.name, n % 2 ? 'sword' : 'spear'))]
    // He fights by himself, and hides behind nobody.
    Object.assign(men[0]!, { waits: 99, courage: BROTHERS_COURAGE })
    join(battle, newBand(b.name, b, b.heading, KEEPS), men)
    come.push(b.name)
  })
  return come
}

/** Whether this brother would listen to Aba now: his own men have run. */
export const wouldYield = (battle: Battle, name: Brother) => {
  const m = leaderOf(battle, name)
  return !!m && m.mode !== 'yield' && m.mode !== 'gone' && isLeftAlone(battle, name)
}

/** He is out of the battle, and his men go home. */
export function leaves(battle: Battle, b: BrotherState, as: 'saved' | 'lost') {
  const m = leaderOf(battle, b.name)!
  Object.assign(b, { at: as, x: m.x, z: m.z, heading: m.heading, moving: false })
  enter(m, 'gone')
  scatter(battle.fight, b.name)
  for (const o of battle.own) if (o.foe !== null && battle.fight.men[o.foe]!.band === b.name) o.foe = null
}

/** One moment of Canda. He fights only the brother himself. Returns a brother for whom Aba has come too late. */
export function stepCanda(hunt: Hunt, canda: Walker, battle: Battle, brothers: BrotherState[], aba: Player, dt: number): { chose: boolean; reached: boolean; lost: BrotherState | null } {
  const nothing = { chose: false, reached: false, lost: null }, here = brothers.filter(b => b.at === 'field')
  if (hunt.who && !here.some(b => b.name === hunt.who)) Object.assign(hunt, { who: null, time: 0, rest: CANDA_RESTS })
  if (!hunt.who) {
    canda.moving = false
    hunt.rest -= dt
    if (hunt.rest > 0 || !here.length) return nothing
    const far = (b: BrotherState) => distance(b.x, b.z, aba.x, aba.z)
    hunt.who = here.reduce((a, b) => (far(b) > far(a) ? b : a)).name
    hunt.time = 0
    return { ...nothing, chose: true }
  }
  const b = here.find(o => o.name === hunt.who)!, band = bandOf(battle, b.name)!
  if (!hunt.time && distance(canda.x, canda.z, b.x, b.z) > CANDA_REACH) { walk(canda, b, CANDA_WALKS, dt); return nothing }
  const reached = !hunt.time
  if (reached) Object.assign(band, { held: true, post: { x: b.x, z: b.z } })
  canda.moving = false
  canda.heading = Math.atan2(b.x - canda.x, b.z - canda.z)
  hunt.time += dt
  if (hunt.time < CANDA_NEEDS) return { ...nothing, reached }
  leaves(battle, b, 'lost')
  return { ...nothing, lost: b }
}

/** Where his flag is planted, beside the wagon. */
export const plantedAt = (name: Brother) => PLANTED[BROTHERS.indexOf(name)]!

/** A night has passed. Everybody who is still there has all his courage again, and there are at least so many of them. */
export function rested(battle: Battle, atLeast: number, sent: (i: number) => Battle['own'][number]) {
  battle.own = battle.own.filter(m => m.mode === 'with' || m.mode === 'shaken')
  for (const m of battle.own) Object.assign(m, { mode: 'with', courage: OWN_COURAGE, foe: null, quiet: 0 })
  for (let i = 0; battle.own.length < atLeast; i++) battle.own.push(sent(i))
}
