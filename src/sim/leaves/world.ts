/**
 * The place of Chapter 4: wide harvest land at the foot of Ginkanda. From the road in the west, past a banyan tree and wet fields,
 * to a field of red earth and the great river in the east. x runs east, z runs south. The water surface is y = 0.
 */
import { clamp, distance, distanceToLine, lerp, seededRandom, smoothstep } from '../math'
import type { Obstacle, Plant, Point, Rock, TreeKind, World } from '../world'

export const EDGE = { west: -96, east: 101, north: -46, south: 48 }
export const ROAD: readonly Point[] = [{ x: -95, z: 12 }, { x: -76, z: 9 }, { x: -56, z: 6 }, { x: -36, z: 4 }, { x: 2, z: 4 }, { x: 48, z: 2 }, { x: 98, z: 4 }]
/** Where he comes over the hill. */
export const START: Point = { x: -90, z: 11.3 }

// The banyan tree -----------------------------------------------------------------

export const BANYAN = { x: -62, z: -7, radius: 2.4 }
export const WAGON = { x: -54.5, z: 0.5, radius: 1.5 }
/** Where Pali stands when she has stepped down. */
export const PALI: Point = { x: -57, z: 2.6 }
/** Two oxen, without their yoke. Not between the wagon and a group: there they would stand before the camera while the leaves turn. */
export const OXEN: readonly Obstacle[] = [{ x: -49.8, z: 2.7, radius: 0.85 }, { x: -46.6, z: 2.5, radius: 0.85 }]
/** Fallen leaves that are big enough. */
export const LEAVES: readonly Point[] = [{ x: -66.5, z: -2.5 }, { x: -69, z: -9 }, { x: -63, z: -13.5 }, { x: -56.5, z: -11.5 }, { x: -58.5, z: -4.2 }]
/** Canda waits there, and says nothing. */
export const CANDA_WATCHES: Point = { x: -69, z: 5.6 }
/** His men sit here, in four groups. */
export const GROUPS: readonly Point[] = [{ x: -72, z: -2 }, { x: -66, z: 14 }, { x: -52, z: 14 }, { x: -46, z: -6 }]

// The harvest --------------------------------------------------------------------

interface Field extends Point { halfX: number; halfZ: number }
/** Here the rice is ripe, and nobody has cut it yet. */
export const RIPE_FIELDS: readonly Field[] = [
  { x: -86, z: -8, halfX: 8, halfZ: 7 }, { x: -85, z: -28, halfX: 9.5, halfZ: 9 }, { x: -62, z: -33, halfX: 10, halfZ: 8.5 }, { x: -42, z: -27, halfX: 8.5, halfZ: 7.5 },
  { x: -84, z: 28, halfX: 9, halfZ: 8.5 }, { x: -33, z: 36, halfX: 8.5, halfZ: 7.5 }, { x: -8, z: 35, halfX: 10, halfZ: 7 }, { x: -3.5, z: -31, halfX: 5, halfZ: 8 },
]
export const isRipe = (x: number, z: number) => RIPE_FIELDS.some(f => Math.abs(x - f.x) < f.halfX && Math.abs(z - f.z) < f.halfZ)
/** What has been cut stands on the other fields, tied together. */
export const SHEAVES: readonly Obstacle[] = [
  { x: -80, z: 3.4 }, { x: -75.5, z: 18.5 }, { x: -41, z: 13.5 }, { x: -38.5, z: -10 }, { x: -42.5, z: -14.5 }, { x: -50, z: -18 }, { x: -56.5, z: -20.5 }, { x: -72, z: -19 }, { x: -69.5, z: -15.5 }, { x: -44, z: 21.5 }, { x: -39.5, z: 24 }, { x: -73.5, z: 41.5 },
].map(p => ({ ...p, radius: 0.5 }))
/** Somebody sits up here at night, and keeps the wild pigs away. */
export const WATCH_HUT = { x: -75.5, z: -12.5, radius: 1.2 }

// The camp, in the evening ----------------------------------------------------------

export const CAMP_FIRES: readonly Point[] = [{ x: -58, z: 33 }, { x: -68, z: 37 }, { x: -47, z: 37 }]
/** Here Pali sits, and draws five flags in the sand before her. */
export const PALI_DRAWS: Point = { x: -65, z: 24.5 }
export const DRAWINGS: readonly Point[] = [0, 1, 2, 3, 4].map(i => ({ x: -69.4 + i * 2.2, z: 27.6 - 0.9 * Math.abs(i - 2) / 2 }))
/** Three logs lie round each fire. The side towards the other fires stays open. */
export const logsAt = (fire: number): readonly (Point & { turn: number })[] => {
  const { x, z } = CAMP_FIRES[fire]!, open = [0, 2.2, -2.2][fire]!
  return [-1.35, 0, 1.35].map(k => { const turn = open + Math.PI + k; return { x: x + Math.sin(turn) * 2.45, z: z + Math.cos(turn) * 2.45, turn } })
}
/** Where the men sit that evening, before the logs: 18 places, so that every fire has somebody. */
export const seatInCamp = (i: number): Point & { heading: number } => {
  const fire = i % 3, log = logsAt(fire)[Math.floor(i / 3) % 3]!, side = i < 9 ? -0.5 : 0.5, { x, z } = CAMP_FIRES[fire]!, near = 0.82
  return { x: x + (log.x - x) * near + Math.cos(log.turn) * side, z: z + (log.z - z) * near - Math.sin(log.turn) * side, heading: log.turn + Math.PI }
}
export const CANDA_SITS: Point = { x: -54.2, z: 32 }
/** Nobody sits here, but somebody has eaten here. */
export const GOLDEN_LEAF: Point = { x: -55.4, z: 36.2 }
/** Where he lies down. */
export const HIS_PLACE: Point = { x: -60.5, z: 36.5 }

// The wet fields ------------------------------------------------------------------

/** Rice stands in deep mud here. Nobody can run in it. Between the fields there are dry banks, and a wider way from west to east. */
export const WET_FIELDS: readonly Field[] = [
  { x: -26, z: -9, halfX: 9, halfZ: 7 }, { x: -4, z: -9, halfX: 9, halfZ: 7 },
  { x: -26, z: 17, halfX: 9, halfZ: 7 }, { x: -4, z: 17, halfX: 9, halfZ: 7 },
]
export const isMud = (x: number, z: number) => WET_FIELDS.some(f => Math.abs(x - f.x) < f.halfX && Math.abs(z - f.z) < f.halfZ)
/** Where he stands when her father's soldiers come, and where his men carry him when he was knocked down. */
export const STAND: Point = { x: -22, z: 4 }
export const STAND_BACK: Point = { x: -37, z: 4 }
/** The soldiers come along the way from the east, and over the bank from the north. */
export const SOLDIERS = { first: { x: 22, z: 4 }, east: { x: 26, z: 5 }, north: { x: -15, z: -33 } } as const satisfies Record<string, Point>

// The red field -------------------------------------------------------------------

export const RED_FIELD = { x: 48, z: 0, halfX: 45, halfZ: 37.5 }
/** Where the wagon stands now, and where the flags of those who are safe are planted. */
export const WAGON_LATER = { x: 7.5, z: 8, radius: 1.5 }
export const PLANTED: readonly Point[] = [0, 1, 2, 3, 4].map(i => ({ x: 6.5, z: 1.2 - 2.1 * i }))
export const FIELD_STAND: Point = { x: 14, z: 0 }
export const FIELD_BACK: Point = { x: 11, z: 1 }
export const CANDA_FIELD: Point = { x: 13, z: 9 }
/** The brothers come out of the morning mist here, in this order. */
export const COME_FROM: readonly Point[] = [{ x: 64, z: -29 }, { x: 86, z: 2 }, { x: 62, z: 30 }, { x: 34, z: -28 }, { x: 36, z: 29 }]
/** Burning straw, round the edge of the field. */
export const STRAW: readonly Obstacle[] = [
  { x: 12, z: -36 }, { x: 30, z: -40 }, { x: 52, z: -39 }, { x: 74, z: -38 }, { x: 93, z: -27 }, { x: 95, z: -9 }, { x: 94, z: 11 }, { x: 92, z: 27 }, { x: 73, z: 38 }, { x: 50, z: 40 }, { x: 29, z: 38 }, { x: 11, z: 35 },
].map(p => ({ ...p, radius: 1.3 }))
export const FATHER_COMES: Point = { x: 21, z: -43 }, FATHER: Point = { x: 21, z: -8 }

// The river -----------------------------------------------------------------------

export const SHORE_START: Point = { x: 72, z: 2 }
export const BOAT: Point = { x: 99.4, z: 5 }
export const PALI_SHORE: Point = { x: 94.2, z: 3.2 }
/** Here the water begins. */
const SHORE = 101

export function heightAt(x: number, z: number): number {
  const rolling = 0.75 + 0.2 * Math.sin(x * 0.07 + 0.4) * Math.cos(z * 0.09) + 0.09 * Math.sin(x * 0.19 - z * 0.14)
  const hills = 9 * smoothstep(62, 118, z) + 10 * smoothstep(-102, -150, x)
  const red = smoothstep(7, 0, Math.max(Math.abs(x - RED_FIELD.x) - RED_FIELD.halfX, Math.abs(z - RED_FIELD.z) - RED_FIELD.halfZ))
  // The banks are as flat as the fields, only higher.
  const banks = smoothstep(4, 0, Math.max(Math.abs(x + 15) - 22, Math.abs(z - 4) - 22))
  let land = lerp(lerp(rolling, 0.5, red), 0.5, banks)
  for (const f of WET_FIELDS) land = lerp(land, -0.1, smoothstep(0, -0.7, Math.max(Math.abs(x - f.x) - f.halfX, Math.abs(z - f.z) - f.halfZ)))
  // The far shore is a long way off.
  const river = -3.6 * smoothstep(SHORE - 4, SHORE + 9, x) + 6 * smoothstep(168, 190, x)
  return land + ginkanda(x, z) + hills * smoothstep(160, 110, x) + river
}

/** The long mountain in the north, with two heads. */
function ginkanda(x: number, z: number): number {
  const foot = smoothstep(-60, -150, z)
  return foot * (30 * Math.exp(-(((x + 10) / 46) ** 2)) + 22 * Math.exp(-(((x - 62) / 34) ** 2)) + 9)
}

/** Hardly any trees: he cannot hide here any more. */
export const { plants, rocks } = growLand()

function growLand(): { plants: Plant[]; rocks: Rock[] } {
  const random = seededRandom(2020), plants: Plant[] = [], rocks: Rock[] = []
  const places: readonly Point[] = [BANYAN, WAGON, WATCH_HUT, PALI, ...LEAVES, ...GROUPS, ...CAMP_FIRES, ...DRAWINGS, PALI_DRAWS, CANDA_SITS, HIS_PLACE, GOLDEN_LEAF, START]
  const isClear = (x: number, z: number, room: number) =>
    distanceToLine(x, z, ROAD) > 3.5 + room && places.every(p => distance(x, z, p.x, p.z) > 7 + room) && x < SHORE - 8 &&
    !(Math.abs(x + 15) < 24 + room && Math.abs(z - 4) < 24 + room) && distance(x, z, SOLDIERS.north.x, SOLDIERS.north.z) > 12 && !(x > -40 && x < 32 && z > -12 && z < 20) &&
    RIPE_FIELDS.every(f => Math.abs(x - f.x) > f.halfX + 1 + room || Math.abs(z - f.z) > f.halfZ + 1 + room) && SHEAVES.every(s => distance(x, z, s.x, s.z) > 2 + room) &&
    !(Math.abs(x - RED_FIELD.x) < RED_FIELD.halfX + 6 + room && Math.abs(z - RED_FIELD.z) < RED_FIELD.halfZ + 6 + room)
  for (let tries = 0; plants.length < 190 && tries < 9000; tries++) {
    const x = -140 + random() * 238, z = -120 + random() * 210, size = 0.85 + random() * 0.6, inside = x > EDGE.west && z > EDGE.north && z < EDGE.south
    if (!isClear(x, z, size) || plants.some(p => distance(p.x, p.z, x, z) < (inside ? 17 : 8))) continue
    const pick = random(), kind: TreeKind = pick < 0.45 ? 'broad' : pick < 0.6 ? 'tall' : 'palm'
    plants.push({ x, z, kind, size, turn: random() * Math.PI * 2, radius: (kind === 'broad' ? 0.5 : 0.32) * size })
  }
  for (let tries = 0; rocks.length < 34 && tries < 2000; tries++) {
    const x = -94 + random() * 190, z = -58 + random() * 108, size = 0.3 + random() * 0.7
    if (!isClear(x, z, size) || plants.some(p => distance(p.x, p.z, x, z) < 1.4 + size) || rocks.some(r => distance(r.x, r.z, x, z) < 3)) continue
    rocks.push({ x, z, size, turn: random() * Math.PI * 2, radius: size * 0.9 })
  }
  return { plants, rocks }
}

const near = ({ x, z }: Point) => x > EDGE.west - 2 && x < EDGE.east + 2 && z > EDGE.north - 3 && z < EDGE.south + 2
const grown = [...plants.filter(near), ...rocks.filter(near), BANYAN]
const shared = { heightAt, isMud, hollow: null, inTallGrass: () => false }
const keepIn = (west: number) => (p: Point) => { p.x = clamp(p.x, west, EDGE.east); p.z = clamp(p.z, EDGE.north, EDGE.south) }

/** Until the morning of the red field. */
const first: World = { ...shared, obstacles: [...grown, WAGON, ...OXEN, WATCH_HUT, ...SHEAVES, ...STRAW, ...CAMP_FIRES.map(f => ({ ...f, radius: 0.6 }))], keepInside: keepIn(EDGE.west), blocksView: [...grown, WAGON, WATCH_HUT, ...STRAW, ...OXEN.map(ox => ({ ...ox, radius: 1.4 }))] }
/** From that morning on. The wagon stands at the edge of the field now, and straw is burning. */
const later: World = { ...shared, obstacles: [...grown, WAGON_LATER, ...STRAW], keepInside: keepIn(-10), blocksView: [...grown, WAGON_LATER, ...STRAW] }
export const placeOn = (day: 'first' | 'later'): World => (day === 'first' ? first : later)
