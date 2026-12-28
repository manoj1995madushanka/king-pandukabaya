/** The men on the way to the mountain: who they are, where they walk, and how they notice Aba. */
import { type Fighter, newFighter, type Weapon } from '../fight'
import { distance, turnTowards } from '../math'
import { walk } from '../walker'
import { type Hunted, type Noticed, stepWatch, type Watcher, watcher } from '../watch'
import type { Point } from '../world'
import { FOOT, PRACTICE, RICE_POSTS, teacherWorld, type Village, WALKS } from './world'

/** Which men belong together. */
export type Band = Village | 'road' | 'hunters' | 'canda'

export interface Foe extends Fighter, Watcher {
  band: Band
  /** Walks from one of these places to the next, and looks round at each. With only one, he stands there. */
  route: readonly Point[]
  next: number
  /** Seconds he still looks round. */
  rests: number
  /** Where he faces when he stands. */
  faces: number
  /** Carries rice on every second way. */
  carries: boolean
}

const WALK = 1.25, LOOKS_ROUND = 2.4, TURN = 3
/** How far away a dog smells him. */
const SMELL = 5

function foe(band: Band, weapon: Weapon, route: readonly Point[], { as = 'man', dog = false, faces = 0, carries = false, start = 0 }: { as?: 'man' | 'leader' | 'captain'; dog?: boolean; faces?: number; carries?: boolean; start?: number } = {}): Foe {
  const at = route[start]!
  return { ...watcher(at.x, at.z, faces, dog), ...newFighter(at, faces, band, weapon, as), band, route, next: (start + 1) % route.length, rests: start, faces, carries }
}

const beside = (route: readonly Point[], dz: number) => route.map(p => ({ x: p.x, z: p.z + dz }))

/** Everybody who is out there during the afternoon. */
export const menOnTheRoad = (): Foe[] => [
  foe('road', 'sword', [...beside(WALKS.road, -0.8), ...beside(WALKS.road.slice(1, -1), -0.8).reverse()], { start: 2 }),
  foe('road', 'spear', [...beside(WALKS.road, 0.8), ...beside(WALKS.road.slice(1, -1), 0.8).reverse()], { start: 2, dog: true }),
  foe('tank', 'sword', WALKS.bankWest), foe('tank', 'spear', WALKS.bankEast, { start: 1 }),
  foe('forest', 'spear', WALKS.forestNear, { dog: true }), foe('forest', 'sword', WALKS.forestFar, { start: 1 }),
  foe('rice', 'sword', [RICE_POSTS.leader], { as: 'leader', faces: Math.PI }), foe('rice', 'spear', [RICE_POSTS.guard], { faces: 2.4 }),
  foe('rice', 'sword', WALKS.rice, { carries: true }), foe('rice', 'sword', beside(WALKS.rice, 1), { carries: true, start: 1 }),
]

/** The captain, and the men who came with him along the road. They have seen him already. */
export const hunters = (men: number): Foe[] => {
  const spot = (i: number): Point => ({ x: FOOT.x - 21 - 1.6 * Math.floor(i / 3), z: FOOT.z + ((i % 3) - 1) * 2.4 })
  return [foe('hunters', 'sword', [spot(1)], { as: 'captain', faces: Math.PI / 2 }), ...Array.from({ length: men }, (_, i) => foe('hunters', i % 2 ? 'spear' : 'sword', [spot(i < 1 ? 0 : i + 1)], { faces: Math.PI / 2 }))]
}

/** Canda, with a wooden sword. He never runs. */
export const candaTeaches = (): Foe => ({ ...foe('canda', 'stick', [PRACTICE], { faces: Math.PI }), yields: true })

/** One moment of the men in one band who have not noticed him yet. */
export const stepCalm = (men: readonly Foe[], hunted: Hunted, time: number, dt: number): Noticed<Foe> =>
  stepWatch(men, { patrol: m => patrol(m, time, dt) }, hunted, SMELL, teacherWorld, dt)

function patrol(m: Foe, time: number, dt: number) {
  const to = m.route[m.next]!, swing = Math.sin(0.7 * time + m.route[0]!.x)
  if (m.rests <= 0 && !walk(m, to, WALK, dt)) {
    m.gaze = turnTowards(m.gaze, m.heading + 0.7 * swing, TURN * dt)
    return
  }
  if (m.rests <= 0) { m.rests = LOOKS_ROUND; m.next = (m.next + 1) % m.route.length }
  m.rests -= dt
  m.moving = false
  if (m.route.length === 1) {
    // He comes back to his place after a fight.
    if (distance(m.x, m.z, to.x, to.z) > 0.4) { m.rests = 0; return }
    m.rests = 1
    m.heading = turnTowards(m.heading, m.faces, TURN * dt)
  }
  m.gaze = turnTowards(m.gaze, m.heading + 1.3 * swing, TURN * dt)
}
