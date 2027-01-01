/**
 * Fights, for any chapter. Nobody is hurt in one: men lose their courage and run, and Aba loses his footing.
 *
 *   rouse(fight, 'rice')                                      // these men have noticed him
 *   stepFight(fight, aba, input, body, world, dt)             // once per frame, in place of stepPlayer
 *
 * It moves Aba, and every man who has noticed him. Those who have not are 'calm', and their chapter moves them.
 * The chapter decides who is there, who notices him, and what follows. A fight is plain data and can be saved.
 */
import { angleBetween, clamp, distance, roll, turnTowards } from './math'
import { type Body, type Input, isUnderWater, noInput, type Player, stepPlayer } from './player'
import { walk, type Walker } from './walker'
import { type Point, pushOut, type World } from './world'

export type Weapon = 'sword' | 'spear' | 'stick'

export type Mode =
  /** Has not noticed him. */
  | 'calm'
  | 'ready'
  /** Has lifted his weapon. The blow comes when `time` reaches `long`. */
  | 'lift'
  /** Cannot defend himself for `long` seconds. */
  | 'open'
  /** An arrow has landed before his feet. */
  | 'stopped'
  /** Steps back after a blow, his own or Aba's. */
  | 'back'
  /** A friend of Aba keeps him busy. */
  | 'busy'
  /** Goes with his band. `battle.ts` moves him, and he does not fight Aba by himself. */
  | 'led'
  /** Has given up, and runs. */
  | 'flee'
  | 'gone'
  /** Has given up, and stands there without his sword. */
  | 'yield'

export interface Fighter extends Walker {
  /** Who belongs together. They notice him together, and run together when their leader does. */
  band: string
  weapon: Weapon
  leader: boolean
  /** The one who does not run. */
  yields: boolean
  /** He lets the others go first until only so many of them are left. */
  waits: number
  courage: number
  mode: Mode
  /** Seconds in this mode, and how long it lasts. */
  time: number
  long: number
  /** An arrow surprises a man only once. */
  surprised: boolean
  /** Where he was when he noticed him. */
  home: Point
  /** Seconds since he could last reach him. */
  away: number
}

export interface Friend extends Walker {
  name: string
  /** Which man he keeps busy. */
  foe: number | null
  /** Seconds he has done so. */
  time: number
}

/** Something to shoot at. */
export interface Pot extends Point { broken: boolean }

export interface Arrow extends Point {
  to: Point
  /** Seconds since it was shot, and how long it flies. */
  time: number
  long: number
  man: number | null
  pot: number | null
}

export interface Fight<Man extends Fighter = Fighter> {
  men: Man[]
  friends: Friend[]
  pots: Pot[]
  arrows: Arrow[]
  /** What he carries. */
  sword: boolean
  bow: boolean
  /** From `FOOTING` down to 0. */
  footing: number
  stance: 'free' | 'guard' | 'strike' | 'draw' | 'knocked'
  /** Seconds in this stance. */
  time: number
  /** Whom he strikes at. */
  target: number | null
  /** Act was pressed again before the last strike was over. */
  again: boolean
  sinceHit: number
  /** Seconds until the next man may lift his weapon. */
  next: number
  /** More than 1: they lift their weapons more slowly. */
  pace: number
  /** How far they follow him from where they were. */
  leash: number
  seed: number
}

export type FightMoment =
  | 'lift' | 'swing' | 'aside' | 'struck' | 'guard' | 'clean' | 'hit' | 'down' | 'flee' | 'yield'
  | 'draw' | 'shot' | 'thud' | 'pot'
  /** Nobody who is left has noticed him any more: they lost him, or they have all given up. */
  | 'lost' | 'over'

export const FOOTING = 4, COURAGE = 2, LEADERS_COURAGE = 4
/** Seconds to draw the bow. */
export const DRAW = 0.9
/** Closer than this, Act strikes. Further away, it draws the bow. */
export const NEAR = 3.5

const FOOTING_WAIT = 4, FOOTING_EACH = 1.5
const LANDS = 0.22, RESTS = 0.33, REACH = 1.9, KNOCKED = 0.4
const GUARD_ARC = 1.22, GUARD_TURNS = 2.1, CLEAN = 0.18
const LIFT = 0.75, LEADERS_LIFT = 0.6, ANSWER = 0.5, BEHIND = 1.5
const OPEN_AFTER_GUARD = 1.1, OPEN_AFTER_BLOW = 0.9, STOPPED = 1.2, BACK = 0.7
const MENS_REACH: Record<Weapon, number> = { sword: 2, stick: 2, spear: 2.7 }
const RING = 3.6
const ARROW_FAR = 35, ARROW_SPEED = 40, ARROW_HELP = (3 * Math.PI) / 180, ARROW_LIES = 8
const GIVES_UP_AFTER = 4, TOO_FAR = 25
const FRIEND_NEEDS = 15
/** With so many men on their feet, two of them attack at once. */
const TWO_ATTACK = 5

export const newFighter = (at: Point, heading: number, band: string, weapon: Weapon, as: 'man' | 'leader' | 'captain' = 'man'): Fighter => ({
  x: at.x, z: at.z, heading, moving: false, band, weapon, leader: as !== 'man', yields: as === 'captain', waits: as === 'captain' ? 1 : 99,
  courage: as === 'man' ? COURAGE : LEADERS_COURAGE, mode: 'calm', time: 0, long: 0, surprised: false, home: { x: at.x, z: at.z }, away: 0,
})

export const newFight = <Man extends Fighter = Fighter>(seed: number): Fight<Man> => ({
  men: [], friends: [], pots: [], arrows: [], sword: false, bow: false, footing: FOOTING, stance: 'free', time: 0, target: null, again: false,
  sinceHit: 99, next: 0, pace: 1, leash: 30, seed,
})

const ON_HIS_FEET: readonly Mode[] = ['ready', 'lift', 'open', 'stopped', 'back']
/** He has noticed Aba, and nobody else keeps him busy. */
export const isFighting = (m: Fighter) => ON_HIS_FEET.includes(m.mode)
/** Whether there is anybody left to guard against. */
export const isOn = (fight: Fight) => fight.men.some(isUp)
/** He has noticed Aba, and has not had enough yet. */
export const isUp = (m: Fighter) => isFighting(m) || m.mode === 'busy' || m.mode === 'led'

/** The calm men of a band notice him, all together. Returns whether there were any. */
export function rouse(fight: Fight, band: string): boolean {
  const men = fight.men.filter(m => m.band === band && m.mode === 'calm')
  for (const m of men) { enter(m, 'ready'); m.home = { x: m.x, z: m.z }; m.away = 0 }
  if (men.length) fight.next = Math.max(fight.next, 0.8)
  return men.length > 0
}

/** Everybody in a band gives up at once. */
export function scatter(fight: Fight, band: string) {
  for (const m of fight.men) if (m.band === band && (isUp(m) || m.mode === 'calm')) enter(m, 'flee')
}

/** He stands firmly again, and holds nothing back. */
export function steady(fight: Fight) {
  Object.assign(fight, { footing: FOOTING, stance: 'free', time: 0, target: null, again: false, sinceHit: 99, next: 1, arrows: [] })
}

/** Everything that one moment needs. */
interface Turn { fight: Fight; aba: Player; world: World; dt: number; happen(moment: FightMoment): void }

export function stepFight(fight: Fight, aba: Player, input: Input, body: Body, world: World, dt: number): FightMoment[] {
  const moments: FightMoment[] = [], t: Turn = { fight, aba, world, dt, happen: m => moments.push(m) }, before = isOn(fight)
  stepAba(t, input, body)
  stepArrows(t)
  stepFriends(t)
  stepMen(t, isUnderWater(aba, body))
  if (before && !isOn(fight)) moments.push('over')
  return moments
}

// Aba -------------------------------------------------------------------------

function stepAba(t: Turn, input: Input, body: Body) {
  const { fight: f, aba, world, dt } = t
  f.time += dt
  f.sinceHit += dt
  if (f.sinceHit > FOOTING_WAIT) f.footing = Math.min(FOOTING, f.footing + dt / FOOTING_EACH)
  if (aba.place !== 'land') {
    // Nobody fights in the water.
    stand(f, 'free')
    stepPlayer(aba, input, dt, body, world)
    return
  }
  decide(t, input)
  const { heading } = aba
  switch (f.stance) {
    case 'free': stepPlayer(aba, input, dt, body, world); break
    case 'knocked': stepPlayer(aba, noInput(), dt, body, world); aba.heading = heading; break
    case 'strike': {
      const m = f.target === null ? null : f.men[f.target]!
      stepPlayer(aba, noInput(), dt, body, world)
      aba.heading = m ? turnTowards(heading, towards(aba, m), 16 * dt) : heading
      // He steps into it.
      const gap = m ? distance(aba.x, aba.z, m.x, m.z) - 1.4 : 0
      if (gap > 0 && f.time < LANDS) push(t, aba, aba.heading, Math.min(gap, 9 * dt))
      if (f.time >= LANDS && f.time - dt < LANDS) land(t, m)
      break
    }
    case 'guard': case 'draw': {
      const slow = f.stance === 'guard' ? 1.5 : 1.4
      stepPlayer(aba, input, dt, { ...body, walk: slow, run: slow, low: slow }, world)
      const moved = aba.heading, facing = f.stance === 'draw' ? input.aim : guardTowards(f, aba, heading)
      aba.heading = facing === null ? moved : turnTowards(heading, facing, 9 * dt)
      break
    }
  }
}

/** Turns what is pressed into a stance. */
function decide(t: Turn, input: Input) {
  const { fight: f, aba } = t
  if (f.stance === 'strike') {
    if (input.act) f.again = true
    if (f.time < LANDS + RESTS) return
    stand(f, 'free')
  }
  if (f.stance === 'knocked') { if (f.time < KNOCKED) return; stand(f, 'free') }
  if (f.stance === 'draw') {
    if (input.hold) return
    if (f.time >= DRAW) shoot(t)
    stand(f, 'free')
    return
  }
  if (input.act || f.again) {
    f.again = false
    const near = f.sword ? nearest(f, aba, NEAR) : null
    if (near !== null || (f.sword && !f.bow)) { stand(f, 'strike'); f.target = near; t.happen('swing'); return }
    if (f.bow && input.act) { stand(f, 'draw'); t.happen('draw'); return }
  }
  const guards = input.down && f.sword && isOn(f)
  if (guards !== (f.stance === 'guard')) stand(f, guards ? 'guard' : 'free')
}

function stand(f: Fight, stance: Fight['stance']) {
  if (f.stance === stance && stance !== 'strike') return
  f.stance = stance
  f.time = 0
  if (stance !== 'strike') f.target = null
}

/** Whom a strike would meet: somebody close, better in front of him, and best of all somebody who is open. */
function nearest(f: Fight, aba: Player, reach: number): number | null {
  let best: number | null = null, least = Infinity
  f.men.forEach((m, i) => {
    if (m.mode === 'flee' || m.mode === 'gone' || m.mode === 'yield') return
    const d = distance(aba.x, aba.z, m.x, m.z)
    if (d >= reach) return
    const effort = d + angleBetween(aba.heading, towards(aba, m)) * 0.8 - (isOpen(m) ? 2 : 0) + (m.mode === 'busy' ? 3 : 0)
    if (effort < least) { least = effort; best = i }
  })
  return best
}

/** He turns by himself to whoever lifts his weapon. For a man behind him he does so only when nobody is in front. Null: nobody is close. */
function guardTowards(f: Fight, aba: Player, heading: number): number | null {
  const all = f.men.filter(m => isFighting(m) && distance(aba.x, aba.z, m.x, m.z) < 6)
  const front = all.filter(m => angleBetween(heading, towards(aba, m)) < GUARD_TURNS), close = front.length ? front : all
  const lifting = close.filter(m => m.mode === 'lift').sort((a, b) => a.long - a.time - (b.long - b.time))[0]
  const m = lifting ?? close.sort((a, b) => distance(aba.x, aba.z, a.x, a.z) - distance(aba.x, aba.z, b.x, b.z))[0]
  return m ? towards(aba, m) : null
}

const isOpen = (m: Fighter) => m.mode === 'open' || m.mode === 'stopped' || m.mode === 'calm'

/** His strike arrives. */
function land(t: Turn, m: Fighter | null) {
  const { fight: f, aba } = t
  if (!m || distance(aba.x, aba.z, m.x, m.z) > REACH + 0.35) return
  if (m.mode === 'calm') {
    // Nobody stands and fights when he is surprised like this. Only the captain does.
    scare(f, m, m.yields ? 1 : m.courage, t.happen)
    rouse(f, m.band)
    if (isFighting(m)) enter(m, 'back', BACK)
  } else if (isOpen(m) || m.mode === 'busy') {
    scare(f, m, 1, t.happen)
    if (isFighting(m)) enter(m, 'back', BACK)
  } else if (isFighting(m) || m.mode === 'led') {
    t.happen('aside')
    if (m.mode === 'ready' && !f.men.some(o => o.mode === 'lift')) enter(m, 'lift', ANSWER * f.pace)
  }
}

/** Where an arrow would go if Aba let go now: to a man, to a pot, or just away. */
export function aimedAt(f: Fight, aba: Player, world: World): Pick<Arrow, 'to' | 'man' | 'pot'> {
  const aim = aba.heading
  let man: number | null = null, pot: number | null = null, to: Point | null = null, least = Infinity
  const consider = (p: Point, take: () => void) => {
    const d = distance(aba.x, aba.z, p.x, p.z), off = angleBetween(aim, towards(aba, p))
    if (d > ARROW_FAR || off > ARROW_HELP + Math.atan2(0.35, d) || off >= least || isHidden(aba, p, world)) return
    least = off
    man = pot = null
    to = { x: p.x, z: p.z }
    take()
  }
  f.pots.forEach((p, i) => { if (!p.broken) consider(p, () => { pot = i }) })
  f.men.forEach((m, i) => { if (isTarget(m)) consider(m, () => { man = i }) })
  return { to: to ?? { x: aba.x + Math.sin(aim) * 24, z: aba.z + Math.cos(aim) * 24 }, man, pot }
}

const isTarget = (m: Fighter) => m.mode === 'calm' || m.mode === 'led' || isFighting(m)

function shoot(t: Turn) {
  const { fight: f, aba, world } = t, aimed = aimedAt(f, aba, world), { to } = aimed
  f.arrows.push({ x: aba.x, z: aba.z, ...aimed, time: 0, long: distance(aba.x, aba.z, to.x, to.z) / ARROW_SPEED })
  if (f.arrows.length > 12) f.arrows.shift()
  t.happen('shot')
}

/** Whether a tree, a rock or a house stands between them. */
const isHidden = (from: Point, p: Point, world: World) => world.obstacles.some(o => {
  const dx = p.x - from.x, dz = p.z - from.z, length = Math.hypot(dx, dz) || 1, along = ((o.x - from.x) * dx + (o.z - from.z) * dz) / length
  return along > 0.6 && along < length - 0.4 && distance(o.x, o.z, from.x + (dx / length) * along, from.z + (dz / length) * along) < o.radius
})

function stepArrows(t: Turn) {
  const { fight: f, dt } = t
  for (const a of f.arrows) {
    const flew = a.time < a.long
    a.time += dt
    if (!flew || a.time < a.long) continue
    const pot = a.pot === null ? null : f.pots[a.pot]!, m = a.man === null ? null : f.men[a.man]!
    if (pot) { pot.broken = true; t.happen('pot') } else t.happen('thud')
    if (!m || !isTarget(m)) continue
    rouse(f, m.band)
    if (m.surprised) continue
    m.surprised = true
    scare(f, m, 1, t.happen)
    if (isUp(m)) enter(m, 'stopped', STOPPED)
  }
  f.arrows = f.arrows.filter(a => a.time < a.long + ARROW_LIES)
}

// Men -------------------------------------------------------------------------

export function enter(m: Fighter, mode: Mode, long = 0) { m.mode = mode; m.time = 0; m.long = long }

/** Takes courage from a man. Without any, he gives up, and others may follow him. */
export function scare(fight: Fight, m: Fighter, courage: number, happen: (moment: 'struck' | 'flee' | 'yield') => void) {
  m.courage = Math.max(0, m.courage - courage)
  if (m.courage) { happen('struck'); return }
  enter(m, m.yields ? 'yield' : 'flee')
  happen(m.yields ? 'yield' : 'flee')
  const band = fight.men.filter(o => o.band === m.band), left = band.filter(o => isUp(o) || o.mode === 'calm')
  if (m.leader || (band.length >= 3 && left.length === 1 && !left[0]!.leader)) for (const o of left) enter(o, 'flee')
}

function stepMen(t: Turn, underWater: boolean) {
  const { fight: f, aba, world, dt } = t
  const far = (m: Fighter) => distance(m.x, m.z, aba.x, aba.z)
  const fighting = f.men.filter(isFighting).sort((a, b) => far(a) - far(b)), first = fighting.find(m => !holdsBack(m, fighting))
  f.next -= dt / f.pace
  liftNext(t, fighting)
  let lost = false
  f.men.forEach((m, i) => {
    m.time += dt
    if (m.mode === 'calm' || m.mode === 'gone' || m.mode === 'busy' || m.mode === 'led') return
    const from = { x: m.x, z: m.z }
    if (m.mode === 'flee') { flee(t, m); return }
    const d = far(m), at = towards(m, aba)
    m.heading = turnTowards(m.heading, at, (m.mode === 'lift' ? 7 : 5) * dt)
    if (m.mode === 'yield') { m.moving = false; return }

    m.away = underWater || d > TOO_FAR || distance(m.x, m.z, m.home.x, m.home.z) > f.leash ? m.away + dt : 0
    if (m.away > GIVES_UP_AFTER) { enter(m, 'calm'); lost = true; return }

    const reach = MENS_REACH[m.weapon]
    if ((m.mode === 'open' || m.mode === 'stopped' || m.mode === 'back') && m.time >= m.long) enter(m, 'ready')
    if (m.mode === 'back') push(t, m, at + Math.PI, 2.2 * dt)
    if (m.mode === 'lift') {
      if (d > reach * 0.75) push(t, m, at, 3.2 * dt)
      if (m.time >= m.long) blow(t, m)
    } else if (m.mode === 'ready' && aba.place === 'land') {
      const want = holdsBack(m, fighting) ? 8 : m === first ? reach * 0.85 : RING
      if (d > want + 0.2) push(t, m, at, (d > 7 ? 4.8 : 3.2) * dt)
      else if (d < want - 0.5) push(t, m, at + Math.PI, 1.6 * dt)
      // The others walk round him.
      if (m !== first && d < want + 1.5) push(t, m, at + (i % 2 ? Math.PI / 2 : -Math.PI / 2), 1.1 * dt)
    }
    for (const o of fighting) if (o !== m) spread(m, o, 1.1)
    spread(m, aba, 0.9)
    world.keepInside(m)
    m.moving = distance(from.x, from.z, m.x, m.z) > 0.4 * dt
  })
  if (lost) t.happen('lost')
}

/** The captain stays behind his men, unless Aba comes to him. */
const holdsBack = (m: Fighter, fighting: readonly Fighter[]) => fighting.length - 1 > m.waits

/** Decides who attacks next. */
function liftNext(t: Turn, fighting: readonly Fighter[]) {
  const { fight: f, aba } = t, lifting = fighting.filter(m => m.mode === 'lift').length
  if (f.next > 0 || f.stance === 'knocked' || f.sinceHit < 0.8 || aba.place !== 'land' || lifting >= (fighting.length >= TWO_ATTACK ? 2 : 1)) return
  const could = fighting.filter(m => m.mode === 'ready' && distance(m.x, m.z, aba.x, aba.z) < MENS_REACH[m.weapon] + 2)
  // It is a fair fight: whoever stands behind him leaves it to the others, or needs longer.
  const inFront = could.filter(m => angleBetween(aba.heading, towards(aba, m)) < GUARD_TURNS), choice = inFront.length ? inFront : could
  if (!choice.length) return
  const m = roll(f) < 0.55 ? choice[0]! : choice[Math.floor(roll(f) * choice.length)]!
  enter(m, 'lift', (m.leader ? LEADERS_LIFT : LIFT) * (inFront.length ? 1 : BEHIND) * f.pace)
  f.next = 0.35 + 0.5 * roll(f)
  t.happen('lift')
}

/** His blow arrives. */
function blow(t: Turn, m: Fighter) {
  const { fight: f, aba } = t
  f.next = Math.max(f.next, 0.5 + 0.7 * roll(f))
  if (distance(m.x, m.z, aba.x, aba.z) > MENS_REACH[m.weapon] + 0.2 || aba.place !== 'land') { enter(m, 'open', OPEN_AFTER_BLOW); return }
  if (f.stance === 'guard' && angleBetween(aba.heading, towards(aba, m)) < GUARD_ARC) {
    enter(m, 'open', OPEN_AFTER_GUARD)
    if (f.time <= CLEAN) { t.happen('clean'); scare(f, m, 2, t.happen) } else t.happen('guard')
    return
  }
  enter(m, 'back', BACK)
  f.footing = Math.max(0, f.footing - 1)
  f.sinceHit = 0
  stand(f, 'knocked')
  f.time = 0
  const speed = 3.2, away = towards(m, aba)
  aba.vx = Math.sin(away) * speed
  aba.vz = Math.cos(away) * speed
  t.happen(f.footing > 0.01 ? 'hit' : 'down')
}

/** Runs from Aba, round water, until he is out of sight. */
function flee(t: Turn, m: Fighter) {
  const { aba, world, dt } = t
  if (m.time <= dt) m.heading = towards(aba, m)
  runAway(m, world, dt)
  if (m.time > RUNS_FOR) { m.mode = 'gone'; m.moving = false }
}

/** After this long, whoever runs away is out of sight. */
export const RUNS_FOR = 7

/** Runs on in the same direction, and round water. */
export function runAway(w: Walker, world: World, dt: number) {
  const ahead = world.heightAt(w.x + Math.sin(w.heading) * 2.5, w.z + Math.cos(w.heading) * 2.5)
  if (ahead < -0.3) w.heading += 4 * dt
  w.x += Math.sin(w.heading) * 5.6 * dt
  w.z += Math.cos(w.heading) * 5.6 * dt
  pushOut(w, 0.3, world.obstacles)
  w.moving = true
}

// Friends ---------------------------------------------------------------------

/** Each friend keeps one man busy, until that man has had enough. */
function stepFriends(t: Turn) {
  const { fight: f, world, dt } = t
  for (const friend of f.friends) {
    let m = friend.foe === null ? null : f.men[friend.foe]!
    if (m && m.mode !== 'busy') { friend.foe = null; m = null }
    if (!m) {
      const free = f.men.map((o, i) => ({ o, i })).filter(({ o }) => o.mode === 'ready' && !o.leader)
        .sort((a, b) => distance(a.o.x, a.o.z, friend.x, friend.z) - distance(b.o.x, b.o.z, friend.x, friend.z))[0]
      friend.moving = false
      friend.time = 0
      if (!free) continue
      friend.foe = free.i
      m = free.o
      enter(m, 'busy')
    }
    // The man comes to him, and they circle each other.
    const d = distance(m.x, m.z, friend.x, friend.z)
    friend.heading = turnTowards(friend.heading, towards(friend, m), 6 * dt)
    if (d > 1.8) { walk(m, friend, 4.2, dt); pushOut(m, 0.3, world.obstacles); continue }
    m.moving = false
    m.heading = turnTowards(m.heading, towards(m, friend), 6 * dt)
    friend.time += dt
    if (friend.time > FRIEND_NEEDS) scare(f, m, m.courage, t.happen)
  }
}

// Small things ----------------------------------------------------------------

export const towards = (from: Point, to: Point) => Math.atan2(to.x - from.x, to.z - from.z)

/** Moves somebody, but not into deep water and not through things. */
function push({ world }: Turn, p: Point, heading: number, metres: number) {
  const x = p.x + Math.sin(heading) * metres, z = p.z + Math.cos(heading) * metres
  if (world.heightAt(x, z) < -0.3) return
  p.x = x
  p.z = z
  pushOut(p, 0.3, world.obstacles)
}

/** Keeps two people from standing in the same place. Only the first one moves. */
export function spread(p: Point, other: Point, room: number) {
  const d = distance(p.x, p.z, other.x, other.z), away = clamp(room - d, 0, 0.08)
  if (!away) return
  const heading = d > 0.001 ? towards(other, p) : 0
  p.x += Math.sin(heading) * away
  p.z += Math.cos(heading) * away
}
