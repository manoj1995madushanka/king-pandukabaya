/**
 * The place: the pond at Dvaramandalaka, the hollow tree, the house and the forest.
 * Units are metres. The water surface is y = 0. Both the rules and the drawing code read from here,
 * so what you see is always what you can touch.
 */
import { clamp, distance, seededRandom, smoothstep } from './math'

export interface Point { x: number; z: number }

export const WATER_Y = 0
export const WORLD_RADIUS = 58

const POND = { a: 19, b: 14.5, depth: 4.2 }

/** The kumbuk tree. It stands in the water, and its opening is below the surface, facing the middle of the pond. */
export const TREE = { x: -8.5, z: -5.5, outer: 1.75, inner: 1.15, openingAngle: Math.atan2(5.5, 8.5) }

export const OPENING: Point = {
  x: TREE.x + Math.cos(TREE.openingAngle) * (TREE.outer + 0.5),
  z: TREE.z + Math.sin(TREE.openingAngle) * (TREE.outer + 0.5),
}

/** Where he comes up after leaving the tree: far enough out to see where he is going. */
export const EXIT: Point = {
  x: TREE.x + Math.cos(TREE.openingAngle) * (TREE.outer + 3.4),
  z: TREE.z + Math.sin(TREE.openingAngle) * (TREE.outer + 3.4),
}

/** A fallen trunk from the bank to the tree. The men walk along it to look in through the crack. */
export const LOG = { from: { x: -16.2, z: -10.5 }, to: { x: -10.4, z: -6.75 } }

export const HOUSE = { x: 41, z: 27, radius: 3.6, door: { x: 37, z: 24.4 } }
/** Neighbours' houses behind his own. */
export const VILLAGE: readonly (Point & { turn: number })[] = [{ x: 53, z: 17, turn: 1.2 }, { x: 47, z: 39, turn: -0.5 }]
export const START: Point = { x: 34.5, z: 22.5 }

/** The flat stone where the boy puts down his cloth. */
export const CLOTH_STONE: Point = { x: 16, z: 11.6 }

/** Lotus pods on the bottom, each deeper than the last. */
export const PODS: readonly Point[] = [{ x: 11, z: 6.5 }, { x: 6, z: -5.5 }, { x: 0.5, z: 1.5 }]

/** Where the two lights wait, one after another, on the way to the opening. */
export const LIGHT_PATH: readonly Point[] = [{ x: -2.4, z: 0.2 }, { x: -4.8, z: -2.2 }, OPENING]

/** From the house to the pond. */
export const PATH: readonly Point[] = [HOUSE.door, START, { x: 28, z: 20.5 }, { x: 22, z: 16 }, { x: 17.4, z: 12.6 }]

/** The road the armed men come along. */
export const ROAD: readonly Point[] = [{ x: 57, z: -28 }, { x: 44, z: -21 }, { x: 33, z: -15 }, { x: 24, z: -8.5 }]

export const FRIEND_SPOTS = [
  { name: 'sumana', x: 20.6, z: 4.2, exit: { x: 26, z: 45 } },
  { name: 'deva', x: 10.5, z: -15.2, exit: { x: 8, z: -50 } },
  { name: 'vela', x: 2.5, z: 17, exit: { x: -5, z: 50 } },
  { name: 'nanda', x: -20.5, z: 4.5, exit: { x: -50, z: 12 } },
] as const
export type FriendName = (typeof FRIEND_SPOTS)[number]['name']

/** 0 in the middle of the pond, 1 at the waterline, more than 1 on land. */
export function pondDistance(x: number, z: number): number {
  const angle = Math.atan2(z, x)
  const wobble = 1 + 0.055 * Math.sin(3 * angle + 1) + 0.035 * Math.sin(5 * angle + 0.4)
  return Math.hypot(x / POND.a, z / POND.b) / wobble
}

/** A point on a ring round the pond. `ring` is a pondDistance value. */
export function ringPoint(angle: number, ring: number): Point {
  const ux = Math.cos(angle), uz = Math.sin(angle)
  const r = ring / pondDistance(ux, uz)
  return { x: ux * r, z: uz * r }
}

export function distanceToLine(x: number, z: number, line: readonly Point[]): number {
  let best = Infinity
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!, b = line[i]!
    const dx = b.x - a.x, dz = b.z - a.z
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1)
    best = Math.min(best, distance(x, z, a.x + dx * t, a.z + dz * t))
  }
  return best
}

export function heightAt(x: number, z: number): number {
  const d = pondDistance(x, z)
  if (d < 1) return -POND.depth * smoothstep(1, 0.25, d)
  const bank = 0.75 * smoothstep(1, 1.45, d)
  const rolling = 0.55 * Math.sin(x * 0.11 + 0.7) * Math.cos(z * 0.13) + 0.3 * Math.sin(x * 0.23 - z * 0.19)
  const hills = 13 * smoothstep(56, 100, Math.hypot(x, z))
  return bank + rolling * smoothstep(1.3, 2.4, d) + hills
}

export type TreeKind = 'broad' | 'tall' | 'palm'
export interface Plant extends Point { kind: TreeKind; size: number; turn: number; radius: number }
export interface Rock extends Point { size: number; turn: number; radius: number }

/** The forest and rocks: always the same ones, kept clear of the paths and the pond. */
export const { plants, rocks } = growForest()

function growForest(): { plants: Plant[]; rocks: Rock[] } {
  const random = seededRandom(437)
  const plants: Plant[] = [], rocks: Rock[] = []
  const isClear = (x: number, z: number, room: number) =>
    pondDistance(x, z) > 1.5 &&
    distanceToLine(x, z, PATH) > 2.6 + room &&
    distanceToLine(x, z, ROAD) > 2.6 + room &&
    distance(x, z, HOUSE.x, HOUSE.z) > 9 + room &&
    VILLAGE.every(v => distance(x, z, v.x, v.z) > 6 + room) &&
    FRIEND_SPOTS.every(f => distance(x, z, f.x, f.z) > 3.2) &&
    distance(x, z, LOG.from.x, LOG.from.z) > 3.5

  for (let tries = 0; plants.length < 330 && tries < 9000; tries++) {
    const angle = random() * Math.PI * 2, r = 20 + Math.pow(random(), 0.7) * 74
    const x = Math.cos(angle) * r, z = Math.sin(angle) * r
    const size = 0.8 + random() * 0.65
    if (!isClear(x, z, size)) continue
    // Sparse near the pond, thick at the edge of the world.
    const gap = r < 40 ? 5.4 : r < WORLD_RADIUS ? 3.9 : 3.2
    if (plants.some(p => distance(p.x, p.z, x, z) < gap)) continue
    const pick = random()
    const kind: TreeKind = pick < 0.5 ? 'broad' : pick < 0.78 ? 'tall' : 'palm'
    plants.push({ x, z, kind, size, turn: random() * Math.PI * 2, radius: (kind === 'broad' ? 0.5 : 0.32) * size })
  }
  for (let tries = 0; rocks.length < 34 && tries < 900; tries++) {
    const angle = random() * Math.PI * 2, r = 19 + random() * 34
    const x = Math.cos(angle) * r, z = Math.sin(angle) * r, size = 0.35 + random() * 0.95
    if (!isClear(x, z, size) || plants.some(p => distance(p.x, p.z, x, z) < 1.6 + size)) continue
    rocks.push({ x, z, size, turn: random() * Math.PI * 2, radius: size * 0.9 })
  }
  return { plants, rocks }
}

/** Every round thing you cannot walk through. */
export const obstacles: readonly (Point & { radius: number })[] = [
  ...plants.filter(p => Math.hypot(p.x, p.z) < WORLD_RADIUS + 2),
  ...rocks,
  { x: HOUSE.x, z: HOUSE.z, radius: HOUSE.radius },
  ...VILLAGE.map(v => ({ ...v, radius: 3 })),
  { x: TREE.x, z: TREE.z, radius: TREE.outer },
]
