/**
 * The place of Chapter 3: from Pandula's yard in the west to the foot of Mount Kasa in the east, with three villages on the way.
 * x runs east, z runs south. The water surface is y = 0.
 */
import { clamp, distance, distanceToLine, lerp, seededRandom, smoothstep } from '../math'
import type { Plant, Point, Rock, TreeKind, World } from '../world'

export const EDGE = { west: -94, east: 131, north: -66, south: 53 }

// Pandula's yard ----------------------------------------------------------------

export const PANDULAS_HOUSE = { x: -87, z: 10, radius: 3.6, turn: Math.PI / 2 }
/** Where the old man sits. */
export const PANDULA: Point = { x: -81.4, z: 10 }
export const GATE: Point = { x: -64, z: 6 }
/** Where Canda teaches the sword. */
export const PRACTICE: Point = { x: -72, z: 14 }
/** Clay pots on posts. The last one hangs from a branch, and swings from side to side. */
export const POTS: readonly Point[] = [{ x: -83, z: -7 }, { x: -78.5, z: -10 }, { x: -73.5, z: -9 }, { x: -68.5, z: -12 }]
export const SWING = { x: -75.5, z: -6, wide: 1.7 }
export const swingAt = (time: number): Point => ({ x: SWING.x + SWING.wide * Math.sin(time * 1.5), z: SWING.z })
/** Where he stands to shoot. */
export const BUTTS: Point = { x: -75, z: 11 }
export const FENCE: readonly (readonly Point[])[] = [[{ x: -64, z: -14 }, { x: -64, z: 3 }], [{ x: -64, z: 9 }, { x: -64, z: 21 }], [{ x: -64, z: 21 }, { x: -94, z: 21 }], [{ x: -64, z: -14 }, { x: -94, z: -14 }]]

// The road and the mountain -------------------------------------------------------

export const ROAD: readonly Point[] = [GATE, { x: -30, z: 2 }, { x: 0, z: 0 }, { x: 40, z: 4 }, { x: 92, z: 0 }]
/** The last fight is here, on open ground. */
export const FOOT: Point = { x: 92, z: 0 }
export const FOOT_ROOM = 14
/** The way up, at night. */
export const SLOPE: readonly Point[] = [{ x: 98, z: 0 }, { x: 108, z: -3 }, { x: 117, z: 2 }, { x: 125, z: -1 }]
/** Camp fires with people round them. The last one is his. */
export const FIRES: readonly Point[] = [{ x: 108, z: 3 }, { x: 115.5, z: -4.5 }, { x: 126.5, z: -2.5 }]

// The villages --------------------------------------------------------------------

export type Village = 'tank' | 'forest' | 'rice'
export const VILLAGES: readonly Village[] = ['tank', 'forest', 'rice']
/** Whoever speaks for the village waits here. */
export const SPEAKERS: Record<Village, Point> = { tank: { x: -18, z: -20 }, forest: { x: 47, z: -25 }, rice: { x: 15, z: 27 } }
export const HOUSES: readonly (Point & { village: Village; turn: number })[] = [
  { village: 'tank', x: -28, z: -15, turn: 0.5 }, { village: 'tank', x: -8, z: -14, turn: -0.4 }, { village: 'tank', x: -36, z: -20, turn: 1.2 },
  { village: 'forest', x: 38, z: -18, turn: 0.7 }, { village: 'forest', x: 55, z: -15, turn: -0.3 }, { village: 'forest', x: 34, z: -30, turn: 1.4 },
  { village: 'rice', x: 8, z: 36, turn: 2.6 }, { village: 'rice', x: 42, z: 38, turn: 3.7 }, { village: 'rice', x: 20, z: 44, turn: 3.1 },
]
const HOUSE_RADIUS = 3

/** The tank: rain water behind a long bank of earth, which feeds the fields below it. */
export const TANK = { x: -18, z: -54, a: 22, b: 10.5, depth: 2.9 }
export const BANK = { z: -40.6, from: -38, to: 2, height: 1.35 }
export const FIELDS = { x: -18, z: -31.5, halfX: 15, halfZ: 5.5 }
/** Stones in the mouth, where the water should leave the tank. */
export const STONES: readonly Point[] = [{ x: -21.6, z: -47 }, { x: -19.2, z: -46.3 }, { x: -16.8, z: -46.3 }, { x: -14.4, z: -47 }]
export const MOUTH: Point = { x: -18, z: -43.8 }

/** The footprints of a small girl, no more than 9 m apart. */
export const TRACKS: readonly Point[] = [{ x: 54, z: -30 }, { x: 60.5, z: -34.5 }, { x: 67, z: -38.5 }, { x: 73, z: -44 }, { x: 80, z: -46.5 }, { x: 86, z: -51 }]
/** A great tree with roots as high as a man. She sits between them. */
export const GREAT_TREE = { x: 94, z: -54, radius: 1.9 }
export const CHUTI: Point = { x: 91.4, z: -52.4 }

export const CART = { x: 27, z: 30, radius: 1.3 }
export const RICE_STORE = { x: 32, z: 40, radius: 1.8 }

/** Which village's ground this is, if any. */
export function villageAt({ x, z }: Point): Village | null {
  if (z < -9 && x > -52 && x < 14) return 'tank'
  if (z < -9 && x > 26) return 'forest'
  if (z > 15 && x > -6 && x < 60) return 'rice'
  return null
}
/** Where he finds himself after he was knocked down there. */
export const WAKES: Record<Village | 'road', Point> = { tank: { x: -18, z: -11 }, forest: { x: 44, z: -10 }, rice: { x: -3, z: 17 }, road: { x: 0, z: 6 } }

/** Patches of grass as high as a man. `a` and `b` are half their length and width. */
export const TALL_GRASS: readonly (Point & { a: number; b: number })[] = [
  { x: -40, z: -7, a: 12, b: 5 }, { x: -8, z: 10, a: 15, b: 6 }, { x: 22, z: -8, a: 14, b: 5 }, { x: 60, z: 13, a: 16, b: 6 }, { x: 74, z: -10, a: 12, b: 5 },
  { x: -47, z: -47, a: 5, b: 9 }, { x: 10, z: -47, a: 5, b: 9 },
  { x: 64, z: -31, a: 8, b: 5 }, { x: 72, z: -40.5, a: 11, b: 5 }, { x: 83, z: -53.5, a: 9, b: 4.5 }, { x: 96, z: -44, a: 7, b: 6 },
  { x: 8, z: 24, a: 7, b: 4 }, { x: 44, z: 27, a: 9, b: 5 },
]
export const inTallGrass = (x: number, z: number) => TALL_GRASS.some(g => ((x - g.x) / g.a) ** 2 + ((z - g.z) / g.b) ** 2 < 1)

/** 0 in the middle of the tank, 1 at the waterline, more than 1 on land. */
export function tankDistance(x: number, z: number): number {
  const angle = Math.atan2(z - TANK.z, x - TANK.x), wobble = 1 + 0.04 * Math.sin(3 * angle + 0.6)
  return Math.hypot((x - TANK.x) / TANK.a, (z - TANK.z) / TANK.b) / wobble
}

export function heightAt(x: number, z: number): number {
  const d = tankDistance(x, z)
  if (d < 1) return -TANK.depth * smoothstep(1, 0.72, d)
  const rolling = 0.72 + 0.2 * Math.sin(x * 0.09 + 0.7) * Math.cos(z * 0.12) + 0.12 * Math.sin(x * 0.21 - z * 0.17)
  const hills = 11 * smoothstep(-70, -104, z) + 9 * smoothstep(57, 92, z) + 8 * smoothstep(-100, -138, x)
  const mountain = 9 * smoothstep(101, 128, x) + 52 * smoothstep(122, 205, x) * lerp(0.12, 1, smoothstep(105, 18, Math.abs(z - 4)))
  const bank = BANK.height * Math.exp(-(((z - BANK.z) / 1.9) ** 2)) * smoothstep(BANK.from - 5, BANK.from, x) * smoothstep(BANK.to + 5, BANK.to, x)
  // The fields lie flat, a little lower than the land round them.
  const flat = smoothstep(3, 0, Math.max(Math.abs(x - FIELDS.x) - FIELDS.halfX, Math.abs(z - FIELDS.z) - FIELDS.halfZ))
  return (lerp(rolling, 0.42, flat) + bank) * smoothstep(1, 1.12, d) + hills + mountain
}

/** Where men walk without looking for a way round. Trees and rocks keep clear of these lines. */
export const WALKS = {
  road: [{ x: -36, z: 2.6 }, { x: 0, z: 0 }, { x: 40, z: 4 }, { x: 74, z: 1.4 }],
  bankWest: [{ x: -34, z: BANK.z }, { x: -21, z: BANK.z }], bankEast: [{ x: -15, z: BANK.z }, { x: -2, z: BANK.z }],
  forestNear: [{ x: 57, z: -50 }, { x: 84, z: -33 }], forestFar: [{ x: 70, z: -61 }, { x: 96, z: -38 }],
  rice: [{ x: 31.4, z: 37 }, { x: 28, z: 32 }],
} as const satisfies Record<string, readonly Point[]>
/** The leader of the men in the rice village, and one more of them. */
export const RICE_POSTS = { leader: { x: 23.5, z: 27.6 }, guard: { x: 33, z: 27.5 } }

export const { plants, rocks } = growForest()

function growForest(): { plants: Plant[]; rocks: Rock[] } {
  const random = seededRandom(1616), plants: Plant[] = [], rocks: Rock[] = []
  const walks: (readonly Point[])[] = [ROAD, SLOPE, ...Object.values(WALKS), ...FENCE]
  const things: readonly Point[] = [
    ...Object.values(SPEAKERS), ...TRACKS, CHUTI, GREAT_TREE, CART, RICE_STORE, ...Object.values(RICE_POSTS), ...FIRES, ...Object.values(WAKES), MOUTH,
  ]
  const inside = (x: number, z: number) => x > EDGE.west && x < EDGE.east && z > EDGE.north && z < EDGE.south
  const inYard = (x: number, z: number) => x < GATE.x + 3 && z > -17 && z < 24 && x > -95
  /** The forest where the girl is. */
  const inForest = (x: number, z: number) => x > 56 && z < -28
  const isClear = (x: number, z: number, room: number) =>
    tankDistance(x, z) > 1.25 && !inYard(x, z) && !(Math.abs(z - BANK.z) < 3.5 + room && x > BANK.from - 5 && x < BANK.to + 5) &&
    !(Math.abs(x - FIELDS.x) < FIELDS.halfX + 2 && Math.abs(z - FIELDS.z) < FIELDS.halfZ + 2) &&
    (!inside(x, z) || (walks.every(w => distanceToLine(x, z, w) > 1.6 + room) && things.every(t => distance(x, z, t.x, t.z) > 2.2 + room) && !inTallGrass(x, z))) &&
    HOUSES.every(h => distance(x, z, h.x, h.z) > 5 + room) && distance(x, z, FOOT.x, FOOT.z) > FOOT_ROOM + room &&
    distance(x, z, PANDULAS_HOUSE.x, PANDULAS_HOUSE.z) > 7

  for (let tries = 0; plants.length < 470 && tries < 24000; tries++) {
    const x = -126 + random() * 290, z = -104 + random() * 198, size = 0.8 + random() * 0.65
    if (!isClear(x, z, size)) continue
    // Open land in the middle, thick forest round it, and something in between where the girl is.
    const gap = !inside(x, z) ? 5 : inForest(x, z) ? 6.2 : x > 100 ? 9 : 14
    if (plants.some(p => distance(p.x, p.z, x, z) < gap)) continue
    const pick = random(), kind: TreeKind = pick < 0.55 ? 'broad' : pick < 0.8 ? 'tall' : 'palm'
    plants.push({ x, z, kind, size, turn: random() * Math.PI * 2, radius: (kind === 'broad' ? 0.5 : 0.32) * size })
  }
  // Most rocks lie on the mountain.
  for (let tries = 0; rocks.length < 80 && tries < 4000; tries++) {
    const high = random() < 0.6, x = high ? 100 + random() * 48 : -90 + random() * 190, z = -62 + random() * 112, size = (high ? 0.6 : 0.35) + random() * 0.95
    if (!isClear(x, z, size) || plants.some(p => distance(p.x, p.z, x, z) < 1.4 + size) || rocks.some(r => distance(r.x, r.z, x, z) < 0.7 * (r.size + size))) continue
    rocks.push({ x, z, size, turn: random() * Math.PI * 2, radius: size * 0.9 })
  }
  return { plants, rocks }
}

const near = ({ x, z }: Point) => x > EDGE.west - 2 && x < EDGE.east + 2 && z > EDGE.north - 3 && z < EDGE.south + 2
const houses = [{ x: PANDULAS_HOUSE.x, z: PANDULAS_HOUSE.z, radius: PANDULAS_HOUSE.radius }, ...HOUSES.map(h => ({ x: h.x, z: h.z, radius: HOUSE_RADIUS }))]
const big = [...houses, GREAT_TREE, RICE_STORE]

export const teacherWorld: World = {
  heightAt,
  obstacles: [
    ...plants.filter(near), ...rocks.filter(near), ...big, CART, ...POTS.map(p => ({ ...p, radius: 0.2 })), ...FIRES.map(f => ({ ...f, radius: 0.6 })),
    ...FENCE.flatMap(([a, b]) => {
      const posts = Math.ceil(distance(a!.x, a!.z, b!.x, b!.z) / 0.7)
      return Array.from({ length: posts + 1 }, (_, i) => ({ x: lerp(a!.x, b!.x, i / posts), z: lerp(a!.z, b!.z, i / posts), radius: 0.2 }))
    }),
  ],
  keepInside(p) {
    p.x = clamp(p.x, EDGE.west, EDGE.east)
    // Up the mountain there is only one way.
    const room = lerp(1, 0, smoothstep(100, 108, p.x))
    p.z = clamp(p.z, lerp(-11, EDGE.north, room), lerp(11, EDGE.south, room))
  },
  hollow: null,
  inTallGrass,
  blocksView: [...plants.filter(near), ...rocks.filter(near), ...big],
}
