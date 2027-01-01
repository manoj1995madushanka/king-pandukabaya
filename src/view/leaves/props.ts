/** Things that stand only in the land of Girikandasiva. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  BOAT, CAMP_FIRES, CANDA_SITS, DRAWINGS, GOLDEN_LEAF, GROUPS, heightAt, HIS_PLACE, LEAVES, logsAt, OXEN, PALI_DRAWS, STRAW, WAGON, WAGON_LATER, WATCH_HUT, WET_FIELDS,
} from '../../sim/leaves/world'
import { BROTHERS } from '../../sim/leaves/brothers'
import { GOLD_SECONDS, type LeavesState, TURNS, turnsAt } from '../../sim/leaves/rules'
import type { Point } from '../../sim/world'
import { Animal, type Breed } from '../animals'
import { Drift } from '../drift'
import { FarMountain } from '../far-mountain'
import { CampFires, FarFires, Flame } from '../fire'
import { onGround } from '../marks'
import { canvasTexture, clock, css, inked, paint, pigment, tint } from '../paint'
import { limb, setInstance, smooth } from '../plants'
import { makeGlow } from '../props'
import type { MoodColours } from '../sky'
import { clamp, lerp, seededRandom, smoothstep } from '../util'
import { Water } from '../water'
import { sandDrawing } from './flags'
import { leafShape } from './plants'

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const painted = (side: THREE.Side = THREE.FrontSide) => paint({ vertexColors: true, side })
const wood = (from: THREE.Vector3, to: THREE.Vector3, r: number, bend = 0) => tint(limb(from, to, r, r * 0.85, bend, 7, 4), 0xa77b4d, 0x5b3a22)
const box = (w: number, h: number, d: number, x: number, y: number, z: number, top: number, bottom = top) => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), top, bottom)
const on = <T extends THREE.Object3D>(thing: T, { x, z }: Point, turn = 0, up = 0): T => { thing.position.set(x, heightAt(x, z) + up, z); thing.rotation.y = turn; return thing }
const turned = (points: readonly (readonly [number, number])[], sides = 16) => new THREE.LatheGeometry(points.map(([a, b]) => new THREE.Vector2(a, b)), sides)
/** Shapes of different makes become one. */
const together = (shapes: readonly THREE.BufferGeometry[]) => mergeGeometries(shapes.map(g => { const one = g.index ? g.toNonIndexed() : g; one.deleteAttribute('uv'); return one }))

// The wagon ------------------------------------------------------------------------

/** Cloth over the wagon, with lotus flowers and a border of gold. */
const wagonCloth = () => canvasTexture(512, 256, g => {
  g.fillStyle = css(0xb3281c); g.fillRect(0, 0, 512, 256)
  const random = seededRandom(4)
  for (let i = 0; i < 260; i++) { g.fillStyle = css(random() < 0.5 ? 0xd04a30 : 0x861a14, 0.25); g.fillRect(random() * 512, random() * 256, 30 + random() * 60, 2 + random() * 3) }
  for (const y of [14, 242]) { g.fillStyle = css(pigment.gold); g.fillRect(0, y - 9, 512, 18); g.fillStyle = css(0x6d1b16); for (let x = 8; x < 512; x += 24) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill() } }
  for (let i = 0; i < 12; i++) {
    g.save(); g.translate(44 + (i % 6) * 85, 82 + Math.floor(i / 6) * 92); g.fillStyle = css(0xf7c65a)
    for (let k = 0; k < 8; k++) { g.rotate(Math.PI / 4); g.beginPath(); g.ellipse(0, 19, 7, 15, 0, 0, 7); g.fill() }
    g.fillStyle = css(0xfff2dc); g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill(); g.restore()
  }
})

/** Pali's wagon: two high wheels, a round roof with red cloth, and the food for forty reapers. */
export class Wagon {
  readonly group = new THREE.Group()
  private readonly food: THREE.Object3D

  constructor() {
    const parts = [box(1.7, 0.14, 2.9, 0, 0.98, 0, 0xc08a4e, 0x7d5633)]
    for (const x of [-0.84, 0.84]) parts.push(box(0.09, 0.4, 2.9, x, 1.22, 0, 0xd9a55e, 0x8a6238), box(0.05, 0.1, 2.9, x * 1.06, 1.36, 0, pigment.gold, 0xb98a2f))
    parts.push(wood(v(-0.3, 0.92, 1.3), v(-0.1, 0.55, 4), 0.07), wood(v(0.3, 0.92, 1.3), v(0.1, 0.55, 4), 0.07), wood(v(-1, 0.72, 3.85), v(1, 0.72, 3.85), 0.07, 0.1), wood(v(0, -0.02, 3.7), v(0, 0.62, 3.75), 0.05))
    for (const x of [-1.05, 1.05]) {
      parts.push(tint(new THREE.TorusGeometry(0.82, 0.075, 7, 26).rotateY(Math.PI / 2).translate(x, 0.84, -0.1), 0x9a6238, 0x5b3a22), tint(new THREE.CylinderGeometry(0.15, 0.15, 0.24, 10).rotateZ(Math.PI / 2).translate(x, 0.84, -0.1), pigment.gold, 0xa8742a))
      for (let i = 0; i < 6; i++) parts.push(tint(new THREE.CylinderGeometry(0.034, 0.034, 1.6, 5).rotateX(i * Math.PI / 6).translate(x, 0.84, -0.1), 0xc08a4e))
    }
    for (const z of [-1.2, 0, 1.2]) parts.push(tint(new THREE.TorusGeometry(0.88, 0.035, 5, 16, Math.PI).translate(0, 1.5, z), 0xa77b4d))
    this.group.add(inked(together(parts), painted(), 0.022))
    const roof = new THREE.CylinderGeometry(0.93, 0.93, 3, 22, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).rotateZ(0).translate(0, 1.5, 0), cloth = wagonCloth()
    cloth.rotation = Math.PI / 2; cloth.center.set(0.5, 0.5)
    this.group.add(inked(roof, paint({ map: cloth, side: THREE.DoubleSide }), 0.02))
    const gold = [[0.3, 0], [0.5, 0.12], [0.56, 0.3]] as const, pots = [[-0.42, 1.06, -1.2], [0.4, 1.06, -1.15], [-0.45, 1.06, -0.55]] as const
    const shapes = pots.map(([x, y, z]) => tint(turned([[0.14, 0], [0.32, 0.12], [0.34, 0.34], [0.2, 0.5], [0.26, 0.6]]).translate(x, y, z), 0xd2703f, 0x86381b))
    shapes.push(tint(turned(gold).translate(0.28, 1.05, -0.35), pigment.gold, 0xb98a2f), tint(new THREE.SphereGeometry(0.5, 14, 8, 0, 6.3, 0, 1.35).scale(1, 0.62, 1).translate(0.28, 1.28, -0.35), 0xfffaf0, 0xe9dcc0))
    this.food = inked(together(shapes), painted(THREE.DoubleSide), 0.016)
    this.group.add(this.food)
  }

  /** In the morning of the red field it stands there, and the food is gone. */
  update(later: boolean) { on(this.group, later ? WAGON_LATER : WAGON, later ? 2.2 : 0.55); this.food.visible = !later }
}

const OX: Breed = { height: 1.34, length: 1.28, girth: 0.82, leg: 0.07, neck: 0.55, head: 0.46, lean: 1.15, back: 0xf2e9d6, belly: 0xfffaf0, muzzle: 0xc9b8a0, horns: 'cow', hump: true, ears: 'long', tail: 'tuft' }
export class Oxen {
  readonly group = new THREE.Group()
  private readonly two = OXEN.map(() => new Animal(OX))
  constructor() { this.group.add(...this.two.map(a => a.group)) }
  update(shown: boolean, dt: number) {
    this.group.visible = shown
    if (shown) this.two.forEach((ox, i) => ox.place({ ...OXEN[i]!, heading: i ? 1.9 : 1.2 }, heightAt(OXEN[i]!.x, OXEN[i]!.z), dt, i ? 'stand' : 'graze'))
  }
}

/** A hut on four legs, from which somebody watches the ripe field at night. */
export function makeWatchHut(): THREE.Object3D {
  const parts: THREE.BufferGeometry[] = [box(1.9, 0.1, 1.9, 0, 2.3, 0, 0xc99a62, 0x8a6238)]
  for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) parts.push(wood(v(x * 1.15, -0.3, z * 1.15), v(x, 3.5, z), 0.07, 0.04))
  for (const s of [-1, 1]) parts.push(wood(v(-0.95, 2.75, s * 0.85), v(0.95, 2.75, s * 0.85), 0.035), wood(v(-0.86 * s, 0.4, -0.9), v(0.8 * s, 2.2, -0.86), 0.04))
  for (let i = 0; i < 6; i++) parts.push(wood(v(-0.25, 0.3 + i * 0.36, 1.25 - i * 0.055), v(0.25, 0.3 + i * 0.36, 1.25 - i * 0.055), 0.025))
  for (const x of [-0.27, 0.27]) parts.push(wood(v(x, -0.2, 1.35), v(x, 2.4, 0.95), 0.035))
  const roof = tint(smooth(new THREE.ConeGeometry(1.75, 1.15, 20, 3, true).translate(0, 4.05, 0)), 0xe0b45c, 0x8f6a34)
  const all = new THREE.Group()
  all.add(inked(together(parts), painted(), 0.02), inked(roof, painted(THREE.DoubleSide), 0.03))
  return on(all, WATCH_HUT, 0.4)
}

// The gold -------------------------------------------------------------------------

/** So many sit round each bowl of food. */
export const SEATS = 6
export const seatAt = (group: number, seat: number, ring: number): Point & { heading: number } => {
  const { x, z } = GROUPS[group]!, a = (seat / SEATS) * Math.PI * 2 + 0.5
  return { x: x + Math.sin(a) * ring, z: z + Math.cos(a) * ring, heading: a + Math.PI }
}
/** How far the leaves of a group have turned to gold, from 0 to 1. */
export const goldOf = (s: Pick<LeavesState, 'gold' | 'last'>, group: number) => (s.gold === null ? 0 : smoothstep(turnsAt(s, group), turnsAt(s, group) + 1.8, s.gold))
/** The group whose leaves turn right now. Null before the first one, and after the last one, when it goes on up the slopes. */
export const turningNow = (s: Pick<LeavesState, 'gold' | 'last'>): number | null => {
  const begun = GROUPS.map((_, g) => g).filter(g => s.gold !== null && s.gold >= turnsAt(s, g) - 0.6)
  return s.gold === null || s.gold > TURNS.at(-1)! + 2 || !begun.length ? null : begun.reduce((a, b) => (turnsAt(s, a) > turnsAt(s, b) ? a : b))
}
/** How many of those on the slopes eat from gold, from 0 to 1. They come last. */
export const goldFar = ({ gold }: Pick<LeavesState, 'gold'>) => (gold === null ? 0 : clamp((gold - TURNS.at(-1)! - 1) / (GOLD_SECONDS - TURNS.at(-1)! - 1), 0, 1))

/** Leaves to pick up, and the same leaves before the men who eat. They turn to gold, one after the other. */
export class Leaves {
  readonly group = new THREE.Group()
  private readonly fallen: THREE.Object3D[]
  private readonly plates: THREE.InstancedMesh
  private readonly rice: THREE.InstancedMesh
  private readonly glows: THREE.Sprite[]
  private readonly light: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[]
  private readonly bowls: THREE.Object3D[]
  private readonly colour = new THREE.Color()

  constructor() {
    const leaf = leafShape(), green = () => paint({ vertexColors: true, color: 0x86a94a, side: THREE.DoubleSide })
    this.fallen = LEAVES.map((at, i) => on(inked(leaf.clone().scale(0.8, 1, 0.8), green(), 0.012), at, i * 1.4, 0.05))
    this.plates = new THREE.InstancedMesh(leaf, paint({ vertexColors: true, side: THREE.DoubleSide }), GROUPS.length * SEATS)
    this.rice = new THREE.InstancedMesh(tint(new THREE.SphereGeometry(0.13, 9, 5, 0, 6.3, 0, 1.4).scale(1, 0.55, 1), 0xfffaf0, 0xe9dcc0), painted(), GROUPS.length * SEATS)
    this.plates.frustumCulled = this.rice.frustumCulled = false
    this.glows = GROUPS.map(at => { const glow = makeGlow(0xffd45e, 1, 2.5); glow.position.set(at.x, heightAt(at.x, at.z) + 0.5, at.z); return glow })
    const warm = canvasTexture(128, 128, g => { const fade = g.createRadialGradient(64, 64, 4, 64, 64, 64); fade.addColorStop(0, 'rgba(255,220,120,1)'); fade.addColorStop(0.5, 'rgba(255,196,80,0.45)'); fade.addColorStop(1, 'rgba(255,170,50,0)'); g.fillStyle = fade; g.fillRect(0, 0, 128, 128) })
    this.light = GROUPS.map(at => {
      const mesh = onGround(heightAt, at, 9, 0, new THREE.MeshBasicMaterial({ map: warm, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60 })) as Leaves['light'][number]
      mesh.position.y = 0.04
      return mesh
    })
    // The bowl from which everybody gets his share. There is always as much in it.
    const bowl = together([tint(turned([[0.18, 0], [0.34, 0.1], [0.4, 0.26]]), pigment.gold, 0xa8742a), tint(new THREE.SphereGeometry(0.37, 12, 7, 0, 6.3, 0, 1.3).scale(1, 0.55, 1).translate(0, 0.22, 0), 0xfffaf0, 0xe9dcc0)])
    this.bowls = GROUPS.map(at => on(inked(bowl, painted(THREE.DoubleSide), 0.014), at, 0, 0.03))
    this.group.add(...this.fallen, this.plates, this.rice, ...this.glows, ...this.light, ...this.bowls)
  }

  update(shown: boolean, s: LeavesState) {
    this.group.visible = shown
    if (!shown) return
    const { picked, fed } = s
    this.fallen.forEach((leaf, i) => { leaf.visible = !picked[i]; leaf.position.y = heightAt(LEAVES[i]!.x, LEAVES[i]!.z) + 0.07 + 0.03 * Math.sin(clock.value * 2 + i) })
    GROUPS.forEach((_, g) => {
      const turns = goldOf(s, g), shines = turns * (0.9 + 0.1 * Math.sin(clock.value * 2.3 + g * 2))
      this.bowls[g]!.visible = fed[g]!
      this.glows[g]!.visible = this.light[g]!.visible = turns > 0
      this.glows[g]!.scale.setScalar(0.5 + 4 * shines)
      this.glows[g]!.material.opacity = 0.3 * shines
      this.light[g]!.material.opacity = 0.3 * shines
      for (let seat = 0; seat < SEATS; seat++) {
        const at = seatAt(g, seat, 1.02), i = g * SEATS + seat, y = heightAt(at.x, at.z)
        // Within a group, one comes after the other too.
        const mine = clamp(turns * 2.2 - seat * 0.2, 0, 1)
        setInstance(this.plates, i, at.x, y + 0.05, at.z, fed[g] ? 0.62 : 0.0001, at.heading + Math.PI)
        setInstance(this.rice, i, at.x, y + 0.07, at.z, fed[g] ? 1 : 0.0001, 0)
        this.plates.setColorAt(i, this.colour.setRGB(lerp(0.26, 1.9, mine), lerp(0.41, 1.25, mine), lerp(0.08, 0.18, mine)))
      }
    })
    this.plates.instanceMatrix.needsUpdate = this.rice.instanceMatrix.needsUpdate = true
    this.plates.instanceColor!.needsUpdate = true
  }
}

/** One leaf, as Pali holds it at the river, or as it lies by the fire. `gold` from 0 to 1. */
export function makeLeaf(gold: number, size: number): THREE.Group {
  const group = new THREE.Group(), dry = new THREE.Color(0xa87c42), leaf = inked(leafShape().scale(size, size, size), paint({ vertexColors: true, color: dry.lerp(new THREE.Color(1.9, 1.3, 0.22), gold), side: THREE.DoubleSide }), 0.007)
  group.add(leaf)
  if (gold > 0) { const glow = makeGlow(0xffd45e, size * 3 * gold, size * 3); glow.material.opacity = 0.5 * gold; glow.position.y = 0.05; group.add(glow) }
  return group
}

// The camp -------------------------------------------------------------------------

/** Three fires near, and many far away. Spears lean against each other, mats lie ready, and five flags are drawn in the sand. */
export class Camp {
  readonly group = new THREE.Group()
  private readonly fires = new CampFires(heightAt, CAMP_FIRES, logsAt)
  private readonly far: FarFires
  private readonly leaf = on(makeLeaf(1, 0.6), GOLDEN_LEAF, 0.7, 0.06)

  constructor() {
    const random = seededRandom(700), spots: Point[] = []
    while (spots.length < 150) { const x = -108 + random() * 76, z = 46 + random() ** 0.8 * 58; if (Math.abs(x + 58) > 7 || z > 56) spots.push({ x, z }) }
    this.far = new FarFires(heightAt, spots)
    const spears: THREE.BufferGeometry[] = []
    for (const at of [{ x: -63, z: 41 }, { x: -52.5, z: 40.6 }, { x: -73, z: 33 }, { x: -41.5, z: 33.5 }]) for (let i = 0; i < 5; i++) {
      const a = i * 1.257, y = heightAt(at.x, at.z), from = v(at.x + Math.sin(a) * 0.62, y - 0.05, at.z + Math.cos(a) * 0.62), to = v(at.x - Math.sin(a) * 0.16, y + 2.1, at.z - Math.cos(a) * 0.16)
      spears.push(tint(limb(from, to, 0.024, 0.02, 0, 6, 2), 0xb98a55, 0x6a4426), tint(new THREE.ConeGeometry(0.055, 0.3, 4).translate(0, 0.12, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), to.clone().sub(from).normalize())).translate(to.x, to.y, to.z), 0xe2e0d4, 0x8f8f88))
    }
    const mat = (at: Point, turn: number, colour: number) => on(inked(tint(new THREE.BoxGeometry(0.95, 0.05, 2, 1, 1, 6), colour, new THREE.Color(colour).multiplyScalar(0.7).getHex()), painted(), 0.012), at, turn, 0.04)
    this.group.add(this.fires.group, this.far.mesh, inked(together(spears), painted(), 0.012), mat(HIS_PLACE, 0.5, 0xd9b877), mat({ x: -70.5, z: 42 }, 1.1, 0xc9a05f), mat({ x: -49.5, z: 43 }, -0.6, 0xc9a05f), on(inked(tint(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 18), 0xd9b877, 0xa9824a), painted(), 0.012), CANDA_SITS, 0, 0.03), this.leaf)
    BROTHERS.forEach((name, i) => this.group.add(onGround(heightAt, DRAWINGS[i]!, 2.05, Math.atan2(DRAWINGS[i]!.x - PALI_DRAWS.x, DRAWINGS[i]!.z - PALI_DRAWS.z) * 0.35, sandDrawing(name))))
  }

  update(shown: boolean, hasLeaf: boolean, mood: MoodColours) {
    this.group.visible = shown
    if (!shown) return
    this.fires.update(true, mood)
    this.far.update(1)
    this.leaf.visible = !hasLeaf
  }
}

// The red field ----------------------------------------------------------------------

/** Straw burns round the field, and its smoke goes over the ground. */
export class BurningStraw {
  readonly group = new THREE.Group()
  private readonly flames: Flame[]
  private readonly smoke = new Drift(heightAt, { from: STRAW, each: 7, wind: { x: -9, z: 3 }, rise: 9, size: [1.6, 8], seconds: 9, thick: 0.62, spread: 0.7 })
  private readonly low = new Drift(heightAt, { from: STRAW, each: 3, wind: { x: -26, z: 5 }, rise: 1.2, size: [3, 9], seconds: 26, thick: 0.24, spread: 2 })
  private readonly grey = new THREE.Color()

  constructor() {
    this.flames = STRAW.flatMap((at, i) => [new Flame(heightAt, at, 1.25, 1.15, 9), new Flame(heightAt, { x: at.x + (i % 2 ? 0.8 : -0.8), z: at.z + 0.7 }, 0.5, 0.75, 4)])
    this.group.add(...this.flames.map(f => f.group), this.smoke.mesh, this.low.mesh)
  }

  update(shown: boolean, mood: MoodColours) {
    this.group.visible = shown
    if (!shown) return
    this.flames.forEach((f, i) => f.update(i))
    this.grey.copy(mood.low).lerp(mood.light, 0.35).multiplyScalar(0.92)
    this.smoke.update(1, this.grey)
    this.low.update(1, this.grey)
  }
}

/** Smoke that the wind brings over Canda and the one whom he has reached. Nobody sees what happens in it. */
export class Veil {
  private readonly drift = new Drift(() => 0.5, { from: [{ x: 0, z: 0 }], each: 46, wind: { x: -2.6, z: 0.8 }, rise: 2.4, size: [2, 4.6], seconds: 6, thick: 1, spread: 1.7 })
  readonly mesh = this.drift.mesh
  private shown = 0
  private readonly grey = new THREE.Color()
  private readonly at = { x: 0, z: 0 }

  /** `where` is null when he has reached nobody. `time` is how long he has been there. */
  update(where: Point | null, time: number, mood: MoodColours, dt: number) {
    if (where) Object.assign(this.at, { x: where.x + 1, z: where.z - 0.3 })
    this.shown += ((where ? 0.5 + 0.5 * smoothstep(0, 7, time) : 0) - this.shown) * (1 - Math.exp(-dt * (where ? 1.2 : 0.7)))
    this.grey.copy(mood.low).lerp(mood.light, 0.55).multiplyScalar(0.8)
    this.drift.update(this.shown, this.grey, this.at)
  }
}

// Water ------------------------------------------------------------------------------

/** The great river. Its other side is far away. */
export const makeRiver = () => new Water(new THREE.PlaneGeometry(90, 250, 80, 130).rotateX(-Math.PI / 2).translate(141, 0, 0), (x, z) => -heightAt(x, z), (x, z) => -heightAt(x, z) * 2.9)
/** A hand of water over the mud. */
export const makeWetFields = () => new Water(new THREE.PlaneGeometry(46, 46, 92, 92).rotateX(-Math.PI / 2).translate(-15, 0, 4), () => 0.5, (x, z) => Math.max(...WET_FIELDS.map(f => Math.min(f.halfX - Math.abs(x - f.x), f.halfZ - Math.abs(z - f.z)))) - 0.1)

/** A boat cut out of one tree, with a smaller log beside it that keeps it from turning over. It points along z. */
function boatShape(): THREE.BufferGeometry {
  const hull = new THREE.PlaneGeometry(1, 1, 10, 26), p = hull.attributes.position!
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) * 2, a = p.getX(i) * Math.PI, wide = 0.52 * (1 - Math.abs(t) ** 3.2) + 0.04, rise = 0.5 * Math.abs(t) ** 4
    p.setXYZ(i, Math.sin(a) * wide, 0.5 - Math.cos(a) * 0.52 * (1 - 0.3 * Math.abs(t) ** 2) + rise, t * 2.9)
  }
  hull.computeVertexNormals()
  const parts = [tint(hull, 0xb9814c, 0x5b3a22), box(0.8, 0.06, 0.24, 0, 0.5, -1.1, 0xd2a868), box(0.9, 0.06, 0.24, 0, 0.5, 0.5, 0xd2a868)]
  for (const z of [-1, 1]) parts.push(wood(v(0, 0.56, z), v(1.9, 0.3, z), 0.045, 0.12))
  parts.push(tint(limb(v(1.9, 0.16, -1.9), v(1.9, 0.16, 1.9), 0.13, 0.1, 0.06, 8, 6), 0xa77b4d, 0x5b3a22))
  return together(parts)
}

/** Boats along the bank. He steps into the first one. */
export class Boats {
  readonly group = new THREE.Group()
  private readonly boats: THREE.Object3D[]
  private readonly mist = new Drift(heightAt, { from: Array.from({ length: 15 }, (_, i) => ({ x: 104 + (i % 3) * 13, z: -56 + i * 8 })), each: 5, wind: { x: -13, z: 4 }, rise: 1, size: [7, 15], seconds: 34, thick: 0.5, spread: 5 })
  private readonly white = new THREE.Color()
  private trip = 0

  constructor() {
    const shape = boatShape()
    this.boats = [BOAT, { x: 100.6, z: -3.5 }, { x: 101, z: 13 }, { x: 102.2, z: -12 }, { x: 112, z: 20 }, { x: 117, z: -6 }, { x: 124, z: 8 }].map(({ x, z }, i) => {
      const boat = inked(shape, painted(THREE.DoubleSide), 0.022), afloat = i > 3
      boat.position.set(x, afloat ? -0.2 : Math.max(-0.18, heightAt(x, z) - 0.06), z)
      boat.rotation.set(0, 1.35 + (i % 3) * 0.16 + (afloat ? i : 0), 0)
      return boat
    })
    this.group.add(...this.boats, this.mist.mesh)
  }

  /** The first one. They get into it at the end. */
  get his() { return this.boats[0]! }

  /** `misty` from 0 to 1. `sails` is the time that has passed while the first boat is on its way into the mist. */
  update(misty: number, mood: MoodColours, sails: number) {
    const boat = this.his, turn = boat.rotation.y
    this.trip = sails ? this.trip + sails : 0
    const far = this.trip < 4 ? 0.1 * this.trip ** 2 : 1.6 + 0.8 * (this.trip - 4)
    boat.position.set(BOAT.x + Math.sin(turn) * far, lerp(Math.max(-0.18, heightAt(BOAT.x, BOAT.z) - 0.06), -0.2 + 0.03 * Math.sin(clock.value * 1.1), smoothstep(0, 2, far)), BOAT.z + Math.cos(turn) * far)
    this.boats.forEach((boat, i) => { if (i > 2) { boat.position.y = -0.2 + 0.03 * Math.sin(clock.value * 1.1 + i); boat.rotation.z = 0.03 * Math.sin(clock.value * 0.9 + i * 2) } })
    this.mist.update(misty, this.white.copy(mood.low).lerp(mood.light, 0.5))
  }
}

// Far away ---------------------------------------------------------------------------

/** Ginkanda, the long mountain in the north, with two heads. */
export const makeGinkanda = () => new FarMountain({
  centre: { x: 0, z: -190 }, wideX: 420, wideZ: 220, cellsX: 130, cellsZ: 62, heightAt,
  looks(x, z, ground) {
    const t = smoothstep(-92, -158, z), rough = 2.4 * Math.sin(x * 0.11 + z * 0.06) + 1.5 * Math.sin(x * 0.23 - z * 0.1)
    const high = 62 * Math.exp(-(((x + 34) / 52) ** 2)) + 47 * Math.exp(-(((x - 62) / 40) ** 2)) + 19 * Math.exp(-((x / 150) ** 4)) + 7 * Math.sin(x * 0.045 + 2)
    return Math.max(ground - 5, t * (high + rough) - 7 * (1 - t))
  },
}, 66)
