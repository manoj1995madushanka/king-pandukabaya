/** People who search, and their dogs: what they hear, see and smell. Where they walk is up to each chapter. */
import { angleBetween, distance, turnTowards } from './math'
import type { Walker } from './walker'
import { type Point, pushOut, type World } from './world'

export type Gait = 'still' | 'low' | 'walk' | 'run'

/** How far away he can be heard, in metres. */
const HEARD: Record<Gait, number> = { still: 0, low: 2, walk: 6, run: 14 }
/** How far away he can be seen. */
const SEEN = { open: { low: 10, tall: 22 }, grass: { low: 2, tall: 9 } }
const HALF_CONE = (50 * Math.PI) / 180
const TWO_ARE_LOUDER = 2
const TURN = 3, CHECK_SPEED = 1.8, CHECK_SECONDS = 5, PAUSE_SECONDS = 0.8

/** The one who hides, with anybody who follows him. Nobody at all while he is out of the world, for example under water. */
export interface Hunted { gait: Gait; low: boolean; at: readonly Point[] }

export const noiseOf = ({ gait, at }: Hunted) => (gait === 'still' ? 0 : HEARD[gait] + (at.length > 1 ? TWO_ARE_LOUDER : 0))

/** Whether eyes at `from`, looking along `gaze`, can see somebody at `p`. */
export function canSee(world: World, from: Point, gaze: number, p: Point, low: boolean): boolean {
  const reach = SEEN[world.inTallGrass(p.x, p.z) ? 'grass' : 'open'][low ? 'low' : 'tall']
  if (distance(from.x, from.z, p.x, p.z) >= reach) return false
  return angleBetween(Math.atan2(p.x - from.x, p.z - from.z), gaze) < HALF_CONE
}

export interface Watcher extends Walker {
  /** Where he looks. His body may point another way. */
  gaze: number
  /** He leads a dog on a rope. */
  dog: boolean
  /** The dog has noticed something: it growls and lifts its head. */
  growls: boolean
  /** He has heard something there, and looks for `left` more seconds. */
  heard: Point | null
  left: number
}

export const watcher = (x: number, z: number, heading: number, dog: boolean): Watcher =>
  ({ x, z, heading, gaze: heading, moving: false, dog, growls: false, heard: null, left: 0 })

/** What a chapter tells its men to do. */
export interface Orders<Man extends Watcher> {
  /** Moves him and his gaze for as long as he has heard nothing. */
  patrol(man: Man, dt: number): void
  /** He may walk out of the place. */
  mayLeave?(man: Man): boolean
}

/** `heardBy` and `growling` list only those who have just begun. */
export interface Noticed<Man extends Watcher> { seen: boolean; smelled: boolean; heardBy: Man[]; growling: Man[] }

/** One moment of the search. `smellReach` is how far away the dogs smell him. */
export function stepWatch<Man extends Watcher>(men: readonly Man[], orders: Orders<Man>, hunted: Hunted, smellReach: number, world: World, dt: number): Noticed<Man> {
  const noticed: Noticed<Man> = { seen: false, smelled: false, heardBy: [], growling: [] }
  const noise = noiseOf(hunted), him = hunted.at[0]
  for (const m of men) {
    // A dog hears twice as well as a man.
    if (him && distance(m.x, m.z, him.x, him.z) < noise * (m.dog ? 1 : 0.5)) {
      if (!m.heard) { m.left = CHECK_SECONDS; noticed.heardBy.push(m) }
      m.heard = { x: him.x, z: him.z }
    }
    const from = { x: m.x, z: m.z }
    if (m.heard) check(m, m.heard, dt)
    else orders.patrol(m, dt)
    pushOut(m, 0.3, world.obstacles)
    if (!orders.mayLeave?.(m)) world.keepInside(m)
    m.moving = distance(from.x, from.z, m.x, m.z) > 0.2 * dt

    if (hunted.at.some(p => canSee(world, m, m.gaze, p, hunted.low))) noticed.seen = true
    const smells = m.dog && hunted.at.some(p => distance(m.x, m.z, p.x, p.z) < smellReach)
    if (smells) noticed.smelled = true
    if (smells && !m.growls) noticed.growling.push(m)
    m.growls = smells
  }
  return noticed
}

/** Turns to a noise, waits, and walks there. */
function check(m: Watcher, place: Point, dt: number) {
  m.left -= dt
  m.gaze = m.heading = turnTowards(m.gaze, Math.atan2(place.x - m.x, place.z - m.z), TURN * dt)
  if (m.left < CHECK_SECONDS - PAUSE_SECONDS && distance(m.x, m.z, place.x, place.z) > 1.5) {
    m.x += Math.sin(m.gaze) * CHECK_SPEED * dt
    m.z += Math.cos(m.gaze) * CHECK_SPEED * dt
  }
  if (m.left <= 0) m.heard = null
}
