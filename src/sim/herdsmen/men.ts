/** The men who search, and their dogs: where they walk, what they hear, see and smell. */
import { clamp, distance, turnTowards } from '../math'
import type { Walker } from '../walker'
import { type Point, pushOut } from '../world'
import { EDGE, GAP_WALK, herdsmenWorld, inTallGrass, MEN_LINES, VILLAGE_FENCE_X } from './world'

export type Gait = 'still' | 'low' | 'walk' | 'run'

/** How far away he can be heard, in metres. */
const HEARD: Record<Gait, number> = { still: 0, low: 2, walk: 6, run: 14 }
/** How far away he can be seen. */
const SEEN = { open: { low: 10, tall: 22 }, grass: { low: 2, tall: 9 } }
const HALF_CONE = (50 * Math.PI) / 180
const TWO_ARE_LOUDER = 2
const TURN = 3, CHECK_SPEED = 1.8, CHECK_SECONDS = 5, PAUSE_SECONDS = 0.8
const EAST = Math.PI / 2, WEST = -Math.PI / 2

/** The one who hides, with anybody who follows him. */
export interface Hunted { gait: Gait; low: boolean; at: readonly Point[] }

export const noiseOf = ({ gait, at }: Hunted) => (gait === 'still' ? 0 : HEARD[gait] + (at.length > 1 ? TWO_ARE_LOUDER : 0))

/** Whether eyes at `from`, looking along `gaze`, can see somebody at `p`. */
export function canSee(from: Point, gaze: number, p: Point, low: boolean): boolean {
  const reach = SEEN[inTallGrass(p.x, p.z) ? 'grass' : 'open'][low ? 'low' : 'tall']
  if (distance(from.x, from.z, p.x, p.z) >= reach) return false
  const off = Math.atan2(p.x - from.x, p.z - from.z) - gaze
  return Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < HALF_CONE
}

type Duty =
  /** Walks east or west beside the others, and goes away at the village fence. */
  | { kind: 'line'; z: number; way: 1 | -1; speed: number }
  | { kind: 'leave' }
  /** Stands and looks round. */
  | { kind: 'guard'; x: number; z: number }
  /** Walks up and down. */
  | { kind: 'gap'; way: 1 | -1 }

export interface Man extends Walker {
  duty: Duty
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

const man = (x: number, z: number, heading: number, dog: boolean, duty: Duty): Man =>
  ({ x, z, heading, gaze: heading, moving: false, dog, growls: false, duty, heard: null, left: 0 })
/** Three men side by side. The two on the outside have dogs. */
const line = (x: number, way: 1 | -1, speed: number) => MEN_LINES.map((z, i) => man(x, z, way > 0 ? EAST : WEST, i !== 1, { kind: 'line', z, way, speed }))

/** Scene 7: from the village towards the camp, looking away from the house. */
export const menGoingOut = () => line(-14, 1, 0.55)
/** Scene 8: back from the camp, one at the ford, and one between the two patches of grass. */
export const menComingBack = () => [
  ...line(26, -1, 1.4), man(-24, 4, EAST, true, { kind: 'guard', x: -24, z: 4 }), man(GAP_WALK.x, GAP_WALK.from, 0, false, { kind: 'gap', way: 1 }),
]

export interface Noticed { seen: boolean; smelled: boolean; heardBy: Man[]; growling: Man[] }

/** One moment of the search. `smellReach` is how far away the dogs smell him. `heardBy` and `growling` list only those who have just begun. */
export function stepMen(men: Man[], hunted: Hunted, smellReach: number, time: number, dt: number): Noticed {
  const noticed: Noticed = { seen: false, smelled: false, heardBy: [], growling: [] }
  const noise = noiseOf(hunted), aba = hunted.at[0]!
  for (const m of men) {
    if (isGone(m)) continue
    // A dog hears twice as well as a man.
    if (distance(m.x, m.z, aba.x, aba.z) < noise * (m.dog ? 1 : 0.5)) {
      if (!m.heard) { m.left = CHECK_SECONDS; noticed.heardBy.push(m) }
      m.heard = { x: aba.x, z: aba.z }
    }
    const from = { x: m.x, z: m.z }
    if (m.heard) check(m, m.heard, dt)
    else patrol(m, time, dt)
    pushOut(m, 0.3, herdsmenWorld.obstacles)
    if (m.duty.kind !== 'leave') herdsmenWorld.keepInside(m)
    m.moving = distance(from.x, from.z, m.x, m.z) > 0.2 * dt

    if (hunted.at.some(p => canSee(m, m.gaze, p, hunted.low))) noticed.seen = true
    const smells = m.dog && hunted.at.some(p => distance(m.x, m.z, p.x, p.z) < smellReach)
    if (smells) noticed.smelled = true
    if (smells && !m.growls) noticed.growling.push(m)
    m.growls = smells
  }
  return noticed
}

export const isGone = (m: Man) => m.duty.kind === 'leave' && m.z <= EDGE.north - 6

function check(m: Man, place: Point, dt: number) {
  m.left -= dt
  m.gaze = m.heading = turnTowards(m.gaze, Math.atan2(place.x - m.x, place.z - m.z), TURN * dt)
  if (m.left < CHECK_SECONDS - PAUSE_SECONDS && distance(m.x, m.z, place.x, place.z) > 1.5) {
    m.x += Math.sin(m.gaze) * CHECK_SPEED * dt
    m.z += Math.cos(m.gaze) * CHECK_SPEED * dt
  }
  if (m.left <= 0) m.heard = null
}

function patrol(m: Man, time: number, dt: number) {
  const { duty } = m
  let body = m.heading, swing = 0
  switch (duty.kind) {
    case 'line':
      body = duty.way > 0 ? EAST : WEST
      swing = 1.1 * Math.sin(0.6 * time + duty.z)
      m.x += duty.way * duty.speed * dt
      m.z += clamp(duty.z - m.z, -dt, dt)
      if (duty.way < 0 && m.x <= VILLAGE_FENCE_X) m.duty = { kind: 'leave' }
      break
    case 'leave':
      body = Math.PI
      swing = 0.7 * Math.sin(0.6 * time)
      m.z -= 1.5 * dt
      break
    case 'guard':
      body = EAST
      swing = 2.2 * Math.sin(0.5 * time)
      m.x += clamp(duty.x - m.x, -dt, dt)
      m.z += clamp(duty.z - m.z, -dt, dt)
      break
    case 'gap':
      if (m.z >= GAP_WALK.to - 0.05) duty.way = -1
      if (m.z <= GAP_WALK.from) duty.way = 1
      body = duty.way > 0 ? 0 : Math.PI
      m.z += duty.way * 1.2 * dt
      m.x += clamp(GAP_WALK.x - m.x, -dt, dt)
      break
  }
  m.gaze = turnTowards(m.gaze, body - swing, TURN * dt)
  m.heading = duty.kind === 'guard' ? m.gaze : turnTowards(m.heading, body, TURN * dt)
}
