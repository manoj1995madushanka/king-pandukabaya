/** The men who come for the herdsmen: where they stand, and where they walk. */
import { clamp, turnTowards } from '../math'
import { type Hunted, stepWatch, type Watcher, watcher } from '../watch'
import { EDGE, GAP_WALK, herdsmenWorld, MEN_LINES, VILLAGE_FENCE_X } from './world'

const TURN = 3
const EAST = Math.PI / 2, WEST = -Math.PI / 2

type Duty =
  /** Walks east or west beside the others, and goes away at the village fence. */
  | { kind: 'line'; z: number; way: 1 | -1; speed: number }
  | { kind: 'leave' }
  /** Stands and looks round. */
  | { kind: 'guard'; x: number; z: number }
  /** Walks up and down. */
  | { kind: 'gap'; way: 1 | -1 }

export interface Man extends Watcher { duty: Duty }

const man = (x: number, z: number, heading: number, dog: boolean, duty: Duty): Man => ({ ...watcher(x, z, heading, dog), duty })
/** Three men side by side. The two on the outside have dogs. */
const line = (x: number, way: 1 | -1, speed: number) => MEN_LINES.map((z, i) => man(x, z, way > 0 ? EAST : WEST, i !== 1, { kind: 'line', z, way, speed }))

/** Scene 7: from the village towards the camp, looking away from the house. */
export const menGoingOut = () => line(-14, 1, 0.55)
/** Scene 8: back from the camp, one at the ford, and one between the two patches of grass. */
export const menComingBack = () => [
  ...line(26, -1, 1.4), man(-24, 4, EAST, true, { kind: 'guard', x: -24, z: 4 }), man(GAP_WALK.x, GAP_WALK.from, 0, false, { kind: 'gap', way: 1 }),
]

export const isGone = (m: Man) => m.duty.kind === 'leave' && m.z <= EDGE.north - 6

/** One moment of the search, `time` seconds after the scene began. */
export const stepMen = (men: readonly Man[], hunted: Hunted, smellReach: number, time: number, dt: number) =>
  stepWatch(men.filter(m => !isGone(m)), { patrol: m => patrol(m, time, dt), mayLeave: m => m.duty.kind === 'leave' }, hunted, smellReach, herdsmenWorld, dt)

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
