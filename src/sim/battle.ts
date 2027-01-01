/**
 * Battles between small groups, for any chapter. Aba leads his men with two orders, and they fight by themselves.
 *
 *   join(battle, newBand('north', at, heading), men)         // somebody has come
 *   stepBattle(battle, aba, input, body, world, dt)          // once per frame, in place of `stepFight`, which it calls
 *   carryBack(battle, aba, to, heading, world)               // after he was knocked down
 *
 * The rhythm is that of the sword lesson. A band gathers and shouts, and then it runs at his men. Men who stay hold the
 * run, and then the band is out of breath: now they must follow him into it. Nobody is hurt. Men lose courage and run.
 * The chapter decides who comes, when and from where, and who gives up to whom. A battle is plain data and can be saved.
 */
import { enter, type Fight, type Fighter, type FightMoment, isFighting, isUp, newFight, runAway, RUNS_FOR, scare, spread, stepFight, towards } from './fight'
import { angleBetween, distance, roll, turnTowards } from './math'
import type { Body, Input, Player } from './player'
import type { Walker } from './walker'
import { type Point, pushOut, type World } from './world'

/** One of Aba's men. */
export interface OwnMan extends Walker {
  name: string
  weapon: Fighter['weapon']
  /** He loses his courage too, but he never runs away for good. */
  stays: boolean
  courage: number
  /** `shaken`: he has no courage left, and waits behind Aba until it comes back. */
  mode: 'with' | 'shaken' | 'flee' | 'gone'
  /** Seconds he has run away, pushed somebody, or kept his man busy. */
  time: number
  /** Which man of the other side he is fighting. */
  foe: number | null
  /** Seconds since anything has happened to him. */
  quiet: number
}

export type BandMode =
  /** Keeps its distance, and chooses its moment. */
  | 'wait'
  /** Shouts, and lifts its flag. Then it runs. */
  | 'gather' | 'run'
  /** Its run has broken on a line. */
  | 'open'
  /** Man against man. */
  | 'mixed'
  /** Steps back from a line that stands. */
  | 'back'
  /** Only its leader is left, and he does not run. */
  | 'alone'
  | 'gone'

/** Men who belong together. They are the men in the fight whose `band` is this name. Its place is where its leader stands. */
export interface BattleBand extends Point {
  name: string
  heading: number
  mode: BandMode
  /** Seconds in this mode. */
  time: number
  /** Seconds until it may gather again. */
  rest: number
  /** The ground that it keeps, and how far it goes from there to meet somebody. */
  post: Point
  keeps: number
  /** How many of Aba's men will still run into their spears in this fight. */
  spears: number
  /** The chapter says that it does not attack yet. */
  waits: boolean
  /** Somebody else fights its leader. He stays where he is, and his men go on without him. */
  held: boolean
}

export interface Battle<Man extends Fighter = Fighter> {
  /** What happens round Aba himself. All men of the other side are in it. */
  fight: Fight<Man>
  order: 'follow' | 'stay'
  /** Where his men stand in line, and how many seconds ago he said so. */
  line: Point & { heading: number; time: number }
  own: OwnMan[]
  bands: BattleBand[]
}

export type BattleMoment =
  | Exclude<FightMoment, 'lost' | 'over'>
  | 'stay' | 'follow' | 'gather' | 'run'
  /** A run has broken on the line, or it has gone through his men. */
  | 'holds' | 'breaks'
  /** A whole band has had enough, or one of his own men. */
  | 'chased' | 'loses'

export const OWN_COURAGE = 2
/** How long a band shouts before it runs, and how long it is out of breath when its run has broken. */
export const GATHER = 2.5, BREATHLESS = 6
/** How long his men need to form a line. */
export const FORM = 1.5
/** After this long, one of two men who keep each other busy has had enough. */
export const TIRES = 12
/** After this long without any trouble, courage comes back. */
export const QUIET = 10
/** How fast his men run behind him. */
export const OWN_RUN = 5.5

const RUN = 6.6, RUN_SECONDS = 6, MUD = 2.2, COMES = 3, STEPS_BACK = 4, BACK_SECONDS = 2.6
/** From so far away a band runs at them. Closer than `CLOSE`, it takes some steps back first. */
const FAR = 22, CLOSE = 9
/** A run that comes from further round than this meets the line from the side. */
const SIDE = 1.05
/** How many men lose courage to each of them when a run goes through. */
const RUN_MEETS = 2
const MEETS = 1.7, TOUCH = 2.5, TAKES_ON = 6, LEADS = 8, GETS_AWAY = 11, FRIEND_CLOSE = 5
/** How long his men push with their shields, and how many of them are needed against one band. */
const PUSH = 0.9, ENOUGH = 6
const ABREAST = 1.15, IN_PLACE = 0.95, AHEAD = 1.3

export const newMan = (name: string, at: Point, weapon: OwnMan['weapon'] = 'spear', stays = false): OwnMan =>
  ({ name, x: at.x, z: at.z, heading: 0, moving: false, weapon, stays, courage: OWN_COURAGE, mode: 'with', time: 0, foe: null, quiet: 0 })

/** Without `keeps`, the band follows them wherever they go. */
export const newBand = (name: string, at: Point, heading: number, keeps = 9999): BattleBand =>
  ({ name, x: at.x, z: at.z, heading, mode: 'wait', time: 0, rest: 0.5, post: { x: at.x, z: at.z }, keeps, spears: 0, waits: false, held: false })

export const newBattle = <Man extends Fighter = Fighter>(own: OwnMan[], seed: number): Battle<Man> =>
  ({ fight: { ...newFight<Man>(seed), leash: 9999 }, order: 'follow', line: { x: 0, z: 0, heading: 0, time: 0 }, own, bands: [] })

/** A band comes on to the field, and its men stand in their places. */
export function join<Man extends Fighter>(battle: Battle<Man>, band: BattleBand, men: Man[]) {
  if (!isBattle(battle)) {
    // Nobody needs those any more who have run out of sight.
    battle.bands = []
    for (const m of battle.own) m.foe = null
    Object.assign(battle.fight, { men: battle.fight.men.filter(m => m.mode === 'flee'), target: null, arrows: [] })
  }
  battle.bands.push(band)
  battle.fight.men.push(...men)
  for (const [i, m] of men.entries()) Object.assign(m, placeIn(band, i), { heading: band.heading, mode: 'led' })
}

/** His men who are still there, with or without courage. */
export const ownMen = (battle: Battle) => battle.own.filter(isThere)
/** The men of a band who have not had enough yet. */
export const menOf = <Man extends Fighter>(battle: Battle<Man>, band: string): Man[] => battle.fight.men.filter(m => m.band === band && isUp(m))
/** Whether all of a leader's own men have run. */
export const isLeftAlone = (battle: Battle, band: string) => menOf(battle, band).every(m => m.leader)
/** Whether anybody is still on the field. */
export const isBattle = (battle: Battle) => battle.bands.some(isOnField)
/** Whether a run from this direction would break on his line now. */
export function wouldHold(battle: Battle, from: number, world: World): boolean {
  const { line, order } = battle
  if (order !== 'stay' || line.time < FORM) return false
  const men = battle.own.filter(isBrave), places = placesInLine(battle, men.length)
  const there = men.filter((m, i) => distance(m.x, m.z, places[i]!.x, places[i]!.z) < IN_PLACE)
  return there.length >= 2 && there.length >= men.length * 0.6 && (angleBetween(line.heading, from) <= SIDE || isOnBank(line, world))
}

const isThere = (m: OwnMan) => m.mode === 'with' || m.mode === 'shaken'
const isBrave = (m: OwnMan) => m.mode === 'with'
const isOnField = (b: BattleBand) => b.mode !== 'gone'
/** Between two wet fields nobody can come from the side. */
const isOnBank = ({ x, z, heading }: Battle['line'], world: World) =>
  !!world.isMud && [1, -1].every(side => [4, 5.5].some(far => world.isMud!(x + Math.cos(heading) * far * side, z - Math.sin(heading) * far * side)))

interface Turn { battle: Battle; aba: Player; world: World; dt: number; happen(moment: BattleMoment): void }

export function stepBattle(battle: Battle, aba: Player, input: Input, body: Body, world: World, dt: number): BattleMoment[] {
  const moments: BattleMoment[] = [], t: Turn = { battle, aba, world, dt, happen: m => moments.push(m) }
  if (input.order) order(t, battle.order === 'stay' ? 'follow' : 'stay')
  for (const moment of stepFight(battle.fight, aba, input, body, world, dt)) if (moment !== 'lost' && moment !== 'over') moments.push(moment)
  stepLine(t)
  battle.own.forEach((m, i) => stepOwn(t, m, i))
  for (const band of battle.bands) stepBand(t, band)
  return moments
}

/** His men carry him to another place. They stand round him there, and two of them have lost courage. */
export function carryBack(battle: Battle, aba: Player, to: Point, heading: number, world: World): BattleMoment[] {
  const moments: BattleMoment[] = [], t: Turn = { battle, aba, world, dt: 0, happen: m => moments.push(m) }
  const brave = battle.own.filter(isBrave)
  for (let n = 0; n < 2 && brave.length; n++) lose(t, brave.splice(Math.floor(roll(battle.fight) * brave.length), 1)[0]!)
  Object.assign(battle, { order: 'stay', line: { x: to.x, z: to.z, heading, time: 0 } })
  for (const m of battle.own) m.foe = null
  const men = ownMen(battle), places = placesInLine(battle, men.length)
  men.forEach((m, i) => Object.assign(m, places[i], { heading }))
  for (const band of battle.bands) if (isOnField(band) && band.mode !== 'alone') setBand(battle, band, 'wait')
  return moments
}

// His men ---------------------------------------------------------------------

function order(t: Turn, order: Battle['order']) {
  const { battle, aba } = t
  battle.order = order
  battle.line = { x: aba.x, z: aba.z, heading: aba.heading, time: 0 }
  t.happen(order)
  for (const m of battle.own) { if (m.foe === null || order === 'stay') m.time = 0 }
  if (order === 'follow') return
  for (const m of battle.own) m.foe = null
  // Whoever is among them sees a line growing, and steps back from it.
  for (const band of battle.bands) if (band.mode === 'mixed') setBand(battle, band, 'back')
}

/** Side by side before Aba, in two rows when there are many. */
function placesInLine({ line }: Battle, men: number): Point[] {
  const front = men > 6 ? Math.ceil(men / 2) : men, [sin, cos] = [Math.sin(line.heading), Math.cos(line.heading)]
  return Array.from({ length: men }, (_, i) => {
    const row = i < front ? 0 : 1, along = row ? i - front - (men - front - 1) / 2 : i - (front - 1) / 2, ahead = AHEAD - row * 1.25
    return { x: line.x + sin * ahead + cos * along * ABREAST, z: line.z + cos * ahead - sin * along * ABREAST }
  })
}

/** Behind Aba, in rows of three. */
function placeBehind({ x, z }: Point, heading: number, i: number): Point {
  const row = Math.floor(i / 3), along = ((i % 3) - 1) * 1.3, behind = 2 + row * 1.35, [sin, cos] = [Math.sin(heading), Math.cos(heading)]
  return { x: x - sin * behind + cos * along, z: z - cos * behind - sin * along }
}

/** While nobody runs at them, the line turns slowly to the nearest band that could run. */
function stepLine({ battle, aba, dt }: Turn) {
  const { line, own } = battle
  line.time += dt
  if (battle.order === 'follow') {
    // He pulls them behind him like a cart, so they do not run round him when he turns.
    const men = own.filter(isThere), middle = middleOf(men)
    if (middle && distance(middle.x, middle.z, aba.x, aba.z) > 1) line.heading = towards(middle, aba)
    return
  }
  if (battle.bands.some(b => b.mode === 'run')) return
  const near = nearestTo(line, battle.bands.filter(b => !['gone', 'alone', 'open', 'back'].includes(b.mode)))
  if (near) line.heading = turnTowards(line.heading, towards(line, near), 0.5 * dt)
}

function stepOwn(t: Turn, m: OwnMan, index: number) {
  const { battle, aba, world, dt } = t, { fight, line } = battle
  m.quiet += dt
  m.time += dt
  if (m.mode === 'gone') return
  if (m.mode === 'flee') {
    runAway(m, world, dt)
    if (m.time > RUNS_FOR) { m.mode = 'gone'; m.moving = false }
    return
  }
  if (m.quiet > QUIET && m.courage < OWN_COURAGE) { m.courage++; m.quiet = 0; m.mode = 'with' }

  const foe = m.foe === null ? null : fight.men[m.foe]!
  if (foe?.mode !== 'busy' || bandOf(battle, foe).mode !== 'mixed') m.foe = null
  // He does not stay behind alone.
  else if (battle.order === 'follow' && distance(m.x, m.z, aba.x, aba.z) > GETS_AWAY) { m.foe = null; enter(foe, 'led') }
  if (m.foe !== null && foe) { keepBusy(t, m, foe); return }

  if (battle.order === 'follow' && m.mode === 'with' && takeOn(t, m)) return
  const stays = battle.order === 'stay', brave = battle.own.filter(isBrave), i = brave.indexOf(m)
  const to = stays && i >= 0 ? placesInLine(battle, brave.length)[i]! : placeBehind(stays ? line : aba, line.heading, stays ? index : battle.own.filter(isThere).indexOf(m))
  const d = distance(m.x, m.z, to.x, to.z), speed = Math.min(OWN_RUN, 1.4 + 2.4 * d)
  goTo(t, m, to, speed, d < 1.2 ? (stays ? line.heading : aba.heading) : null)
  for (const o of battle.own) if (o !== m && isThere(o)) spread(m, o, 0.8)
}

/** Runs at somebody when Aba leads him there. Returns whether there was anybody. */
function takeOn(t: Turn, m: OwnMan): boolean {
  const { battle, aba } = t, { fight } = battle
  if (distance(m.x, m.z, aba.x, aba.z) > LEADS) return false
  const taken = (i: number) => battle.own.some(o => o !== m && o.foe === i)
  let best: Fighter | null = null, least = TAKES_ON
  fight.men.forEach((o, i) => {
    if (o.leader || !isUp(o) || distance(o.x, o.z, aba.x, aba.z) > LEADS) return
    const { mode } = bandOf(battle, o), weak = mode === 'open'
    if (weak ? o.mode !== 'open' : mode !== 'mixed' || o.mode === 'busy' || taken(i)) return
    const d = distance(m.x, m.z, o.x, o.z) + (weak && battle.own.some(other => other !== m && isBrave(other) && distance(other.x, other.z, o.x, o.z) < 1.5) ? 1.5 : 0)
    if (d < least) { least = d; best = o }
  })
  if (!best) return false
  for (const f of battle.own) if (f !== m && isThere(f)) spread(m, f, 0.8)
  const o = best as Fighter, { mode } = bandOf(battle, o)
  if (mode === 'mixed') { pair(t, bandOf(battle, o), m, o); return true }
  goTo(t, m, o, OWN_RUN, null)
  if (distance(m.x, m.z, o.x, o.z) > MEETS) { m.time = 0; return true }
  if (m.time < PUSH) return true
  // Nobody can stand against him without breath. Six men throw a band back. For every three men more than that, two of them run at once.
  const band = bandOf(battle, o), many = battle.own.filter(f => isBrave(f) && distance(f.x, f.z, band.x, band.z) < LEADS).length
  const ran = fight.men.filter(f => f.band === band.name && f.mode === 'flee' && f.time <= band.time).length
  m.quiet = m.time = 0
  scare(fight, o, ((many - ENOUGH) * 2) / 3 > ran ? o.courage : 1, t.happen)
  if (isUp(o)) enter(o, 'back', BREATHLESS)
  return true
}

/** From now on these two keep each other busy. */
function pair(t: Turn, band: BattleBand, m: OwnMan, foe: Fighter) {
  m.foe = t.battle.fight.men.indexOf(foe)
  m.time = 0
  enter(foe, 'busy')
  // Whoever comes late to a band that was ready for him finds a spear too.
  if (band.spears > 0) { band.spears--; lose(t, m) }
}

/** The two go round each other, until one of them has had enough: the one with fewer friends beside him. */
function keepBusy(t: Turn, m: OwnMan, foe: Fighter) {
  const { battle, dt } = t
  m.quiet = 0
  if (distance(m.x, m.z, foe.x, foe.z) > 1.7) {
    m.time = Math.min(m.time, 0.5)
    goTo(t, m, foe, 4, null)
    goTo(t, foe, m, 3, null)
    return
  }
  m.moving = foe.moving = false
  m.heading = turnTowards(m.heading, towards(m, foe), 6 * dt)
  foe.heading = turnTowards(foe.heading, towards(foe, m), 6 * dt)
  if (m.time < TIRES) return
  m.time = 0
  const close = (p: Point) => distance(p.x, p.z, m.x, m.z) < FRIEND_CLOSE
  const his = battle.own.filter(o => isBrave(o) && close(o)).length, theirs = battle.fight.men.filter(o => isUp(o) && close(o)).length
  if (his > theirs || (his === theirs && roll(battle.fight) < 0.5)) scare(battle.fight, foe, 1, t.happen)
  else lose(t, m)
}

function lose(t: Turn, m: OwnMan) {
  const { battle, aba } = t
  m.courage--
  m.quiet = 0
  if (m.courage > 0) return
  const foe = m.foe === null ? null : battle.fight.men[m.foe]!
  if (foe?.mode === 'busy') enter(foe, 'led')
  m.foe = null
  m.courage = 0
  if (m.stays) { m.mode = 'shaken'; return }
  m.mode = 'flee'
  m.time = 0
  m.heading = towards(nearestTo(m, battle.bands.filter(isOnField)) ?? aba, m)
  t.happen('loses')
}

// The other side --------------------------------------------------------------

/** The leader stands in the middle, and his men on both sides of him. He is always the first. */
function placeIn({ x, z, heading }: BattleBand, i: number): Point {
  const along = i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.4 : 0, ahead = i ? 0.5 : 0
  return { x: x + Math.sin(heading) * ahead + Math.cos(heading) * along, z: z + Math.cos(heading) * ahead - Math.sin(heading) * along }
}

function setBand(battle: Battle, band: BattleBand, mode: BandMode, rest = 0) {
  const men = menOf(battle, band.name)
  for (const m of men) {
    for (const o of battle.own) if (o.foe !== null && battle.fight.men[o.foe] === m) o.foe = null
    if (mode === 'open' && !(m.leader && band.held)) enter(m, 'open', BREATHLESS)
    else enter(m, 'led')
  }
  band.mode = mode
  band.time = 0
  band.rest = Math.max(band.rest, rest)
}

function stepBand(t: Turn, band: BattleBand) {
  const { battle, aba, world, dt } = t, { fight } = battle
  if (band.mode === 'gone') return
  band.time += dt
  band.rest -= dt
  const all = fight.men.filter(m => m.band === band.name), men = menOf(battle, band.name), leader = men.find(m => m.leader)
  if (leader && !leader.yields && men.length === 1 && all.length > 1) { enter(leader, 'flee'); men.length = 0 }
  // The last of a leader's men does not stay when he has lost courage too.
  const last = men.length === 2 && all.length > 3 ? men.find(m => !m.leader && m.courage === 1) : null
  if (leader && last) { enter(last, 'flee'); men.splice(men.indexOf(last), 1) }
  if (!men.length) { band.mode = 'gone'; t.happen('chased'); return }
  for (const m of men) m.away = 0

  if (band.mode !== 'alone' && leader && men.length === 1) setBand(battle, band, 'alone')
  /** Those who fight on. */
  const others = band.held ? men.filter(m => !m.leader) : men
  if (band.held && leader && band.mode !== 'alone') { if (leader.mode !== 'led') enter(leader, 'led'); leader.moving = false }
  const target = whomTheySee(t, band), d = target ? distance(band.x, band.z, target.x, target.z) : Infinity
  const face = target ? towards(band, target) : band.heading

  switch (band.mode) {
    case 'alone': {
      // He waits for whoever comes to him.
      const near = !band.held && distance(leader!.x, leader!.z, aba.x, aba.z) < TAKES_ON
      if (near && leader!.mode === 'led') enter(leader!, 'ready')
      if (!near && leader!.mode !== 'led') enter(leader!, 'led')
      if (!near) { leader!.moving = false; leader!.heading = turnTowards(leader!.heading, face, 3 * dt) }
      Object.assign(band, { x: leader!.x, z: leader!.z, heading: leader!.heading })
      return
    }
    case 'mixed': stepMixed(t, band, others); return
    case 'open':
      for (const m of others) {
        if (m.mode === 'ready' || m.mode === 'led') enter(m, 'open', BREATHLESS - band.time)
        // The line has thrown them back.
        if (band.time < 0.5) goTo(t, m, { x: m.x - Math.sin(band.heading), z: m.z - Math.cos(band.heading) }, 3.4, band.heading)
        else m.moving = false
      }
      Object.assign(band, middleOf(others))
      if (band.time > BREATHLESS || !men.some(m => !m.leader && m.mode === 'open')) setBand(battle, band, 'back')
      return
    case 'back':
      move(t, band, band.heading + Math.PI, STEPS_BACK)
      band.heading = turnTowards(band.heading, face, 2 * dt)
      if (band.time > BACK_SECONDS) setBand(battle, band, 'wait', 1 + roll(fight))
      break
    case 'wait': {
      band.heading = turnTowards(band.heading, face, 2 * dt)
      if (band.waits || !target) break
      const away = distance(band.x, band.z, band.post.x, band.post.z)
      if (d > FAR + band.keeps) { if (away > 1) { band.heading = turnTowards(band.heading, towards(band, band.post), 3 * dt); move(t, band, towards(band, band.post), COMES) } }
      else if (d > FAR) { if (away < band.keeps) move(t, band, face, COMES) }
      else if (d < CLOSE) move(t, band, face + Math.PI, COMES)
      if (band.rest <= 0 && d <= FAR + 1 && !battle.bands.some(b => b.mode === 'gather' || b.mode === 'run')) { setBand(battle, band, 'gather'); t.happen('gather') }
      break
    }
    case 'gather':
      band.heading = turnTowards(band.heading, face, 2 * dt)
      if (band.time > GATHER) { setBand(battle, band, 'run'); t.happen('run') }
      break
    case 'run':
      band.heading = turnTowards(band.heading, face, 1.4 * dt)
      move(t, band, band.heading, RUN)
      if (band.time > RUN_SECONDS) setBand(battle, band, 'wait', 2)
      break
  }

  others.forEach(m => {
    if (m.mode === 'ready' || m.mode === 'calm' || m.mode === 'open') enter(m, 'led')
    if (m.mode !== 'led') return
    const runs = band.mode === 'run', to = placeIn(band, all.indexOf(m))
    goTo(t, m, to, runs ? RUN * 1.15 : Math.min(STEPS_BACK * 1.3, 1 + 3 * distance(m.x, m.z, to.x, to.z)), runs ? null : band.heading)
  })
  if (band.mode !== 'back') meet(t, band, others)
  world.keepInside(band)
}

/** Two sides have come together. What follows depends on who was ready for it. */
function meet(t: Turn, band: BattleBand, men: readonly Fighter[]) {
  const { battle, aba, world } = t, runs = band.mode === 'run', brave = battle.own.filter(isBrave)
  const touches = (p: Point) => men.some(m => distance(m.x, m.z, p.x, p.z) < (runs ? MEETS : TOUCH))
  const hit = brave.some(m => (runs || battle.order === 'follow') && touches(m))
  if (!hit && !(touches(aba) && aba.place === 'land')) return
  if (runs && hit && (wouldHold(battle, band.heading + Math.PI, world) || (battle.order === 'stay' && world.isMud?.(band.x, band.z)))) {
    setBand(battle, band, 'open')
    t.happen('holds')
    return
  }
  // Nobody has held them, or his men have walked into their spears. Each of them takes the courage of one man.
  const free = brave.filter(o => men.some(m => distance(m.x, m.z, o.x, o.z) < TAKES_ON))
  setBand(battle, band, 'mixed')
  band.spears = Math.min(men.length * (runs ? RUN_MEETS : 1), Math.ceil(brave.length * 0.67))
  for (let i = 0; free.length && band.spears; i++) {
    const near = nearestTo(men[i % men.length]!, free)!
    free.splice(free.indexOf(near), 1)
    band.spears--
    lose(t, near)
  }
  t.happen('breaks')
}

/** Man against man. Whoever finds no man of Aba's goes for Aba himself. */
function stepMixed(t: Turn, band: BattleBand, men: readonly Fighter[]) {
  const { battle, aba } = t, { fight } = battle
  Object.assign(band, middleOf(men))
  for (const m of men) {
    const held = battle.own.some(o => o.foe !== null && fight.men[o.foe] === m)
    if (held || (isFighting(m) && m.mode !== 'ready')) continue
    if (m.mode === 'busy') enter(m, 'led')
    const near = aba.place === 'land' && distance(m.x, m.z, aba.x, aba.z) < TAKES_ON + 1
    // Men who stay in line do not run after anybody.
    const reach = battle.order === 'stay' ? TOUCH : TAKES_ON
    const man = m.leader ? null : nearestTo(m, battle.own.filter(o => isBrave(o) && o.foe === null && distance(o.x, o.z, m.x, m.z) < reach))
    if (man) { pair(t, band, man, m); continue }
    if (near !== (m.mode === 'ready')) enter(m, near ? 'ready' : 'led')
    if (m.mode === 'led') m.moving = false
  }
  const closest = Math.min(...men.map(m => distance(m.x, m.z, aba.x, aba.z)))
  if (closest > GETS_AWAY && !men.some(m => m.mode === 'busy')) { band.heading = towards(band, aba); setBand(battle, band, 'wait', 1) }
}

/** Whom a band goes for: the middle of his men, or Aba himself when he is closer. */
function whomTheySee({ battle, aba }: Turn, band: Point): Point | null {
  const middle = middleOf(battle.own.filter(isBrave))
  return middle && distance(middle.x, middle.z, band.x, band.z) < distance(aba.x, aba.z, band.x, band.z) + 6 ? middle : aba
}

// Small things ----------------------------------------------------------------

const bandOf = ({ bands }: Battle, m: Fighter) => bands.find(b => b.name === m.band)!

const middleOf = (all: readonly Point[]): Point | null =>
  all.length ? { x: all.reduce((sum, p) => sum + p.x, 0) / all.length, z: all.reduce((sum, p) => sum + p.z, 0) / all.length } : null

const nearestTo = <P extends Point>(to: Point, all: readonly P[]): P | null =>
  all.reduce<P | null>((best, p) => (best && distance(best.x, best.z, to.x, to.z) <= distance(p.x, p.z, to.x, to.z) ? best : p), null)

const paceOf = ({ world }: Turn, p: Point, speed: number) => (world.isMud?.(p.x, p.z) ? Math.min(MUD, speed) : speed)

/** Moves the place of a band, but not into the river. */
function move(t: Turn, p: Point, heading: number, speed: number) {
  const metres = paceOf(t, p, speed) * t.dt, x = p.x + Math.sin(heading) * metres, z = p.z + Math.cos(heading) * metres
  if (t.world.heightAt(x, z) > -0.3) { p.x = x; p.z = z }
}

/** One step towards a place. He looks where he goes, or to where he is told. */
function goTo(t: Turn, w: Walker, to: Point, speed: number, face: number | null) {
  const { world, dt } = t, d = distance(w.x, w.z, to.x, to.z), metres = Math.min(d, paceOf(t, w, speed) * dt)
  w.moving = metres > 0.4 * dt && d > 0.12
  if (w.moving) {
    const x = w.x + ((to.x - w.x) / d) * metres, z = w.z + ((to.z - w.z) / d) * metres
    if (world.heightAt(x, z) > -0.3) { w.x = x; w.z = z }
    pushOut(w, 0.3, world.obstacles)
  }
  w.heading = turnTowards(w.heading, face ?? (w.moving ? towards(w, to) : w.heading), 8 * dt)
}
