/**
 * The place of Chapter 2: the pasture between the village and the herdsmen's camp.
 * x runs east, from the house to the camp. z runs south, from the stony ridge to the river. The water surface is y = 0.
 */
import { clamp, distance, distanceToLine, lerp, seededRandom, smoothstep } from '../math'
import type { Plant, Point, Rock, TreeKind, World } from '../world'

export const EDGE = { west: -64, east: 76, north: -26, south: 30 }

export const HOUSE = { x: -60, z: 9.6, radius: 3.6, door: { x: -56, z: 8 } }
export const VILLAGE: readonly (Point & { turn: number })[] = [{ x: -53, z: -9, turn: 0.9 }, { x: -58, z: 23, turn: 2.2 }]
export const CAMP: Point = { x: 58, z: 6 }
/** The men stand in a circle this far from the camp. */
export const RING = 18
export const PATH: readonly Point[] = [HOUSE.door, { x: -30, z: 2 }, { x: 0, z: -4 }, { x: 30, z: 2 }, CAMP]
/** Where old Datta sits and plays. */
export const DATTA: Point = { x: 56.4, z: 8.6 }
export const FORD: Point = { x: -24, z: 1 }
/** Where the men stop searching and go away. */
export const VILLAGE_FENCE_X = -34
export const FENCE: readonly (readonly Point[])[] = [[{ x: -36, z: -7 }, { x: -36, z: 0.4 }], [{ x: -36.5, z: 6.2 }, { x: -37, z: 9 }]]

/** Two halves of one great rock, with a way through between them from west to east. */
export const SPLIT_ROCK = { x: 8, z: 20, halves: [{ x: 8, z: 17.9, radius: 1.45 }, { x: 8.2, z: 22.1, radius: 1.5 }] }

/** Patches of grass as high as a man. `a` and `b` are half their length and width. */
export const TALL_GRASS: readonly (Point & { a: number; b: number })[] = [
  { x: -30, z: 18, a: 18, b: 9 }, { x: 2, z: 20, a: 16, b: 10 }, { x: 30, z: 22, a: 16, b: 10 }, { x: -24, z: -14, a: 16, b: 8 }, { x: 10, z: -16, a: 18, b: 9 },
]
export const inTallGrass = (x: number, z: number) => TALL_GRASS.some(g => ((x - g.x) / g.a) ** 2 + ((z - g.z) / g.b) ** 2 < 1)

/** Where Sona waits for the player, and for the deer. */
export const SONA: Point = { x: 53, z: 10.5 }
/** Where the deer rests, and the tracks that lead there from the place before. No track is more than 9 m from the last one. */
export const DEER_TRAILS: readonly { tracks: readonly Point[]; rest: Point }[] = [
  { tracks: [{ x: 50.5, z: 12 }, { x: 44, z: 16 }, { x: 37.5, z: 20.5 }, { x: 31, z: 17.5 }, { x: 25, z: 21 }, { x: 19, z: 22.5 }], rest: { x: 12.5, z: 14.5 } },
  { tracks: [{ x: 10, z: 6.5 }, { x: 6, z: -1.5 }, { x: 2, z: -9.5 }], rest: { x: -2, z: -17 } },
  { tracks: [{ x: 5, z: -15.5 }, { x: 11, z: -18 }, { x: 16, z: -14.5 }], rest: { x: 24, z: -20 } },
]

/** What tells an attentive player that strangers are here. */
export const SIGNS = { prints: { x: -21, z: 0.6 }, dog: { x: -26.6, z: 6.4 }, ashes: { x: -40, z: 10.2 } } as const
/** A friend from the pond waits here, at the edge of the village. */
export const FRIEND_SPOT: Point = { x: -46, z: 3.2 }

/** Where the herdsmen sleep, and where they cook. */
export const SHELTER = { x: 64, z: 1.5, radius: 1.9 }
export const FIREPLACE = { x: 60, z: 10, radius: 0.6 }
/** They hide the ashes from the path. One round clump, so that nobody gets stuck between them. */
export const BUSHES = { x: -40.4, z: 7.2, radius: 1.4 }

/** The flute lies here after everything is over. */
export const FLUTE: Point = { x: 56, z: 8 }

const STREAM_BED = 0.36
/** The middle of the stream at a given z. It crosses the path at the ford. */
export const streamX = (z: number) => FORD.x + 1.9 * Math.sin((z - FORD.z) * 0.13)

export function heightAt(x: number, z: number): number {
  const rolling = 0.72 + 0.2 * Math.sin(x * 0.09 + 0.7) * Math.cos(z * 0.12) + 0.12 * Math.sin(x * 0.21 - z * 0.17)
  const ridge = 11 * smoothstep(-27, -58, z) + 0.8 * smoothstep(-25, -31, z) * (1 + Math.sin(x * 0.4) * 0.5)
  // Hills close the view in the east and the west, except where the river runs.
  const ends = 8 * smoothstep(82, 130, Math.abs(x - 6)) * (1 - smoothstep(16, 32, z) * smoothstep(84, 62, z))
  let land = rolling + ridge + ends
  // The stream comes out of the ridge and runs into the river. It is shallowest where the path crosses it.
  const shallow = 0.2 * Math.exp(-(((z - FORD.z) / 3.4) ** 2))
  land = lerp(-STREAM_BED + shallow, land, smoothstep(0.8, 3.4 + 5 * smoothstep(-26, -50, z), Math.abs(x - streamX(z))))
  const river = smoothstep(30.4, 37, z) * smoothstep(62, 50, z)
  return lerp(land, -2.6, river)
}

/** Metres along the path from the house, for the place on it that is nearest. */
export function pathProgress(p: Point): number {
  let best = Infinity, at = 0, before = 0
  for (let i = 1; i < PATH.length; i++) {
    const a = PATH[i - 1]!, b = PATH[i]!, length = distance(a.x, a.z, b.x, b.z)
    const t = clamp(((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / length ** 2, 0, 1)
    const d = distance(p.x, p.z, lerp(a.x, b.x, t), lerp(a.z, b.z, t))
    if (d < best) { best = d; at = before + t * length }
    before += length
  }
  return at
}

export function alongPath(metres: number): Point & { heading: number } {
  let left = clamp(metres, 0, PATH_LENGTH)
  for (let i = 1; ; i++) {
    const a = PATH[i - 1]!, b = PATH[i]!, length = distance(a.x, a.z, b.x, b.z)
    if (left <= length || i === PATH.length - 1) {
      const t = Math.min(1, left / length)
      return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), heading: Math.atan2(b.x - a.x, b.z - a.z) }
    }
    left -= length
  }
}
export const PATH_LENGTH = PATH.slice(1).reduce((sum, p, i) => sum + distance(p.x, p.z, PATH[i]!.x, PATH[i]!.z), 0)

/** Lines that people walk along without looking for a way round. Trees and rocks keep clear of them. */
export const MEN_LINES = [-14, -2, 10] as const
export const GAP_WALK = { x: -13, from: 10, to: 30 }
export const SENA_WALKS = {
  feet: { from: { x: 4, z: -3 }, to: { x: 40.4, z: 3.5 } },
  uneasy: { from: { x: 4, z: 13 }, to: { x: 40.8, z: 9 } },
  tracks: { from: { x: 4, z: 15 }, to: { x: 41, z: 11 } },
  everything: { from: { x: SPLIT_ROCK.x, z: SPLIT_ROCK.z }, to: { x: 41, z: 11 } },
} as const

export const { plants, rocks } = growForest()

function growForest(): { plants: Plant[]; rocks: Rock[] } {
  const random = seededRandom(1212), plants: Plant[] = [], rocks: Rock[] = []
  const walks: (readonly Point[])[] = [
    PATH, ...MEN_LINES.map(z => [{ x: -38, z }, { x: 60, z }]), [{ x: GAP_WALK.x, z: GAP_WALK.from }, { x: GAP_WALK.x, z: GAP_WALK.to }],
    ...Object.values(SENA_WALKS).map(w => [w.from, w.to]), ...FENCE,
  ]
  const things = [BUSHES, ...Object.values(SIGNS), FRIEND_SPOT, SONA, ...DEER_TRAILS.flatMap(t => [...t.tracks, t.rest]), ...SPLIT_ROCK.halves]
  const inside = (x: number, z: number) => x > EDGE.west && x < EDGE.east && z > EDGE.north && z < EDGE.south
  const isClear = (x: number, z: number, room: number) =>
    heightAt(x, z) > 0.35 && Math.abs(x - streamX(z)) > 3 + room && !(z > 28 && z < 62) &&
    (!inside(x, z) || (walks.every(w => distanceToLine(x, z, w) > 1.5 + room) && things.every(t => distance(x, z, t.x, t.z) > 2 + room) && !inTallGrass(x, z))) &&
    distance(x, z, HOUSE.x, HOUSE.z) > 8 + room && VILLAGE.every(v => distance(x, z, v.x, v.z) > 5.5 + room) && distance(x, z, CAMP.x, CAMP.z) > 10

  for (let tries = 0; plants.length < 330 && tries < 14000; tries++) {
    const x = -96 + random() * 200, z = -72 + random() * 158, size = 0.8 + random() * 0.65
    if (!isClear(x, z, size)) continue
    // Open pasture in the middle, thick forest round it.
    const gap = inside(x, z) ? 11 : 4.3
    if (plants.some(p => distance(p.x, p.z, x, z) < gap)) continue
    const pick = random()
    const kind: TreeKind = pick < 0.55 ? 'broad' : pick < 0.8 ? 'tall' : 'palm'
    plants.push({ x, z, kind, size, turn: random() * Math.PI * 2, radius: (kind === 'broad' ? 0.5 : 0.32) * size })
  }
  // Most rocks lie along the ridge.
  for (let tries = 0; rocks.length < 74 && tries < 3000; tries++) {
    const onRidge = random() < 0.75
    const x = -66 + random() * 144, z = onRidge ? -31 + random() * 7.5 : -24 + random() * 52, size = (onRidge ? 0.6 : 0.35) + random() * 0.95
    if (!isClear(x, z, size) || plants.some(p => distance(p.x, p.z, x, z) < 1.4 + size) || rocks.some(r => distance(r.x, r.z, x, z) < 0.7 * (r.size + size))) continue
    rocks.push({ x, z, size, turn: random() * Math.PI * 2, radius: size * 0.9 })
  }
  return { plants, rocks }
}

const near = ({ x, z }: Point) => x > EDGE.west - 2 && x < EDGE.east + 2 && z > EDGE.north - 3 && z < EDGE.south + 2

export const herdsmenWorld: World = {
  heightAt,
  obstacles: [
    ...plants.filter(near), ...rocks.filter(near), ...SPLIT_ROCK.halves, BUSHES, SHELTER, FIREPLACE,
    { x: HOUSE.x, z: HOUSE.z, radius: HOUSE.radius }, ...VILLAGE.map(v => ({ x: v.x, z: v.z, radius: 3 })),
    ...FENCE.flatMap(([a, b]) => {
      const posts = Math.ceil(distance(a!.x, a!.z, b!.x, b!.z) / 0.7)
      return Array.from({ length: posts + 1 }, (_, i) => ({ x: lerp(a!.x, b!.x, i / posts), z: lerp(a!.z, b!.z, i / posts), radius: 0.2 }))
    }),
  ],
  keepInside(p) { p.x = clamp(p.x, EDGE.west, EDGE.east); p.z = clamp(p.z, EDGE.north, EDGE.south) },
  hollow: null,
  inTallGrass,
  blocksView: [...plants.filter(near), ...rocks.filter(near), ...SPLIT_ROCK.halves, HOUSE, SHELTER, ...VILLAGE.map(v => ({ x: v.x, z: v.z, radius: 3 }))],
}
