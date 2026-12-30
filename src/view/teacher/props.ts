/** Things that stand only on the way to Mount Kasa. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Pot } from '../../sim/fight'
import {
  BANK, BUTTS, CART, FENCE, FIELDS, FIRES, FOOT, GATE, heightAt, HOUSES, MOUTH, PANDULAS_HOUSE, POTS, PRACTICE, RICE_STORE, SPEAKERS, STONES, SWING, TANK, tankDistance, type Village, VILLAGES,
} from '../../sim/teacher/world'
import type { Point } from '../../sim/world'
import { decal, onGround, pad } from '../marks'
import { canvasTexture, clock, css, inked, merged, paint, tint } from '../paint'
import { instanced, limb, setInstance, smooth } from '../plants'
import { type HouseColours, makeFence, makeGlow, makeHouse, Smoke } from '../props'
import type { MoodColours } from '../sky'
import { approach, clamp, distanceTo, lerp, seededRandom, smoothstep } from '../util'
import { Water } from '../water'
import { fieldDepth } from './ground'

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const painted = () => paint({ vertexColors: true })
const wood = (from: THREE.Vector3, to: THREE.Vector3, r: number, bend = 0) => tint(limb(from, to, r, r * 0.85, bend, 7, 4), 0xa77b4d, 0x5b3a22)
const box = (w: number, h: number, d: number, x: number, y: number, z: number, top: number, bottom = top) => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), top, bottom)
const on = (thing: THREE.Object3D, { x, z }: Point, turn = 0, up = 0) => { thing.position.set(x, heightAt(x, z) + up, z); thing.rotation.y = turn; return thing }
const pot = (points: readonly (readonly [number, number])[]) => new THREE.LatheGeometry(points.map(([a, b]) => new THREE.Vector2(a, b)), 14)

// Pandula's yard ----------------------------------------------------------------

/** What stands in the yard: his house, a ring of stones to fight in, wooden swords, and the frame for the pot that swings. */
export function makeYard(): THREE.Group {
  const group = new THREE.Group(), { x, z, turn } = PANDULAS_HOUSE
  group.add(makeHouse(x, heightAt(x, z), z, turn, true, { wall: 0xe2c79a, band: 0xa8321f, roof: 0xb98a48 }), makeFence(FENCE, heightAt))
  const parts: THREE.BufferGeometry[] = []
  for (const dz of [-2.6, 2.6]) {
    const gx = GATE.x, gz = GATE.z + dz, y = heightAt(gx, gz)
    parts.push(wood(v(gx, y - 0.3, gz), v(gx, y + 3.1, gz), 0.13))
  }
  parts.push(wood(v(GATE.x, heightAt(GATE.x, GATE.z) + 3, GATE.z - 3.1), v(GATE.x, heightAt(GATE.x, GATE.z) + 3, GATE.z + 3.1), 0.1, 0.1))
  // The frame for the pot on a rope.
  const y = heightAt(SWING.x, SWING.z)
  for (const dx of [-2.7, 2.7]) parts.push(wood(v(SWING.x + dx, y - 0.3, SWING.z), v(SWING.x + dx * 0.96, y + 3.5, SWING.z), 0.09, 0.05))
  parts.push(wood(v(SWING.x - 3, y + 3.4, SWING.z), v(SWING.x + 3, y + 3.4, SWING.z), 0.08, 0.06))
  // Wooden swords and staffs lean against a rail.
  const rail = { x: PRACTICE.x + 5.6, z: PRACTICE.z + 1 }, ry = heightAt(rail.x, rail.z)
  parts.push(wood(v(rail.x, ry + 0.9, rail.z - 1.3), v(rail.x, ry + 0.9, rail.z + 1.3), 0.05))
  for (const dz of [-1.2, 1.2]) parts.push(wood(v(rail.x, ry - 0.2, rail.z + dz), v(rail.x, ry + 1, rail.z + dz), 0.06))
  for (let i = 0; i < 6; i++) { const dz = -0.95 + i * 0.38; parts.push(tint(limb(v(rail.x - 0.42, ry, rail.z + dz), v(rail.x - 0.02, ry + (i % 2 ? 1.75 : 1.2), rail.z + dz), 0.026, 0.02, 0, 6, 3), 0xd2a868, 0x8a6238)) }
  group.add(inked(mergeGeometries(parts), painted(), 0.022))
  // The ring is open where he stands with the bow.
  const stones = Array.from({ length: 26 }, (_, i) => (i / 26) * Math.PI * 2).map((a, i) => ({ a, i, px: PRACTICE.x + Math.sin(a) * 4.4, pz: PRACTICE.z + Math.cos(a) * 4.4 })).filter(({ px, pz }) => distanceTo(px, pz, BUTTS) > 1.9).map(({ a, i, px, pz }) =>
    tint(smooth(new THREE.SphereGeometry(0.2 + (i % 3) * 0.04, 7, 5).scale(1.2, 0.6, 1).rotateY(-a).translate(px, heightAt(px, pz) + 0.04, pz)), 0xcbb794, 0x6f6250))
  group.add(inked(mergeGeometries(stones), painted(), 0.018))
  // A mat where the old man sits.
  group.add(on(inked(tint(new THREE.CylinderGeometry(1.05, 1.05, 0.05, 20), 0xd9b877, 0xa9824a), painted(), 0.014), { x: -81.4, z: 10 }, 0, 0.03))
  const mark = onGround(heightAt, BUTTS, 1.8, 0, decal(g => {
    g.strokeStyle = css(0xf3e2b8, 0.9); g.lineWidth = 10; g.setLineDash([26, 9]); g.beginPath(); g.arc(128, 128, 96, 0, 7); g.stroke()
  }))
  group.add(mark)
  return group
}

/** Clay pots to shoot at, and what is left of them. */
export class Pots {
  readonly group = new THREE.Group()
  private readonly pots: THREE.Object3D[]
  private readonly shards: THREE.Object3D[]
  private readonly rope: THREE.Mesh

  constructor() {
    const shape = pot([[0, 0], [0.14, 0.01], [0.27, 0.16], [0.25, 0.34], [0.12, 0.44], [0.18, 0.52]])
    const make = () => inked(tint(shape.clone(), 0xd2703f, 0x86381b), paint({ vertexColors: true, side: THREE.DoubleSide }), 0.018)
    const pieces = Array.from({ length: 7 }, (_, i) => tint(new THREE.SphereGeometry(0.2, 5, 3, i, 0.9, 1, 0.8).translate(0, -0.12, 0).rotateX(i % 2 ? 0.4 : 2.7).translate(Math.sin(i * 2.4) * (0.25 + i * 0.05), 0.06, Math.cos(i * 2.4) * (0.25 + i * 0.05)), 0xc4643a, 0x7d3319))
    this.pots = [...POTS, SWING].map(make)
    this.shards = [...POTS, SWING].map(at => on(inked(mergeGeometries(pieces.map(g => g.clone())), paint({ vertexColors: true, side: THREE.DoubleSide }), 0.012), at))
    const posts = POTS.map(({ x, z }) => wood(v(x, heightAt(x, z) - 0.3, z), v(x, heightAt(x, z) + 1.15, z), 0.09))
    this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 5).translate(0, -0.5, 0), paint({ color: 0xc9a066 }))
    this.group.add(inked(mergeGeometries(posts), painted(), 0.02), ...this.pots, ...this.shards, this.rope)
  }

  /** Before the lesson the pots stand there too. */
  update(pots: readonly Pot[], over: boolean) {
    this.pots.forEach((mesh, i) => {
      const swings = i === POTS.length, p = pots[i], broken = over || !!p?.broken
      mesh.visible = !broken && (!swings || !!p)
      this.shards[i]!.visible = broken
      if (!swings) { const at = POTS[i]!; mesh.position.set(at.x, heightAt(at.x, at.z) + 1.12, at.z); return }
      this.rope.visible = true
      const top = heightAt(SWING.x, SWING.z) + 3.4, x = p && !broken ? p.x : SWING.x, long = p && !broken ? 1.62 : 2.4, a = Math.asin(clamp((x - SWING.x) / 2.4, -1, 1))
      this.rope.position.set(SWING.x, top, SWING.z)
      this.rope.rotation.z = a
      this.rope.scale.y = long
      mesh.position.set(SWING.x + Math.sin(a) * 2.15, top - Math.cos(a) * 2.15, SWING.z)
      mesh.rotation.z = a
    })
  }
}

// The villages --------------------------------------------------------------------

const COLOURS: Record<Village, HouseColours> = {
  tank: { wall: 0xe9dcc0, band: 0x2f8f83, roof: 0xb79a5c },
  forest: { wall: 0x8a5a38, band: 0xe0bd7c, roof: 0x7c7a42 },
  rice: { wall: 0xd49a4a, band: 0xfff2dc, roof: 0xe0b45c },
}
const FLAGS: Record<Village, number> = { tank: 0x2f8f83, forest: 0x4f7d3a, rice: 0xf0b63c }
/** Where the fires are that can be seen from the gate. */
const HEARTHS: Record<Village, Point> = { tank: { x: -22, z: -13.5 }, forest: { x: 45, z: -31 }, rice: { x: 12, z: 38 } }

/** Houses, a high flag in its own colour for each village, and three thin columns of smoke. */
export class Villages {
  readonly group = new THREE.Group()
  private readonly smoke: Record<Village, Smoke>
  private readonly lamps: Record<Village, THREE.Object3D>

  constructor() {
    const poles: THREE.BufferGeometry[] = [], hearths: THREE.BufferGeometry[] = []
    this.smoke = {} as Record<Village, Smoke>
    this.lamps = {} as Record<Village, THREE.Object3D>
    for (const village of VILLAGES) {
      this.group.add(merged(...HOUSES.filter(h => h.village === village).map(h => makeHouse(h.x, heightAt(h.x, h.z), h.z, h.turn, false, COLOURS[village]))))
      const at = SPEAKERS[village], x = at.x + 3.4, z = at.z + 1.2, y = heightAt(x, z), hearth = HEARTHS[village]
      poles.push(wood(v(x, y - 0.4, z), v(x + 0.1, y + 7.2, z), 0.09, 0.12))
      const flag = new THREE.PlaneGeometry(0.75, 3.4, 4, 14).translate(0.44, 5.2, 0), p = flag.attributes.position!
      for (let i = 0; i < p.count; i++) p.setZ(i, 0.09 * Math.sin(p.getY(i) * 3 + p.getX(i) * 5))
      const cloth = inked(tint(flag, FLAGS[village], new THREE.Color(FLAGS[village]).multiplyScalar(0.72).getHex()), paint({ vertexColors: true, side: THREE.DoubleSide }), 0.012)
      cloth.position.set(x, y, z)
      this.group.add(cloth)
      for (let i = 0; i < 6; i++) hearths.push(tint(smooth(new THREE.SphereGeometry(0.17, 7, 5).translate(hearth.x + Math.sin(i * 1.05) * 0.45, heightAt(hearth.x, hearth.z) + 0.06, hearth.z + Math.cos(i * 1.05) * 0.45)), 0xa08f78, 0x4f463b))
      const smoke = this.smoke[village] = new Smoke(15, 11)
      on(smoke.group, hearth)
      // At night, light shows in the doors of those who were helped.
      const lamps = this.lamps[village] = new THREE.Group()
      for (const h of HOUSES.filter(h => h.village === village)) {
        const glow = makeGlow(0xffb35c, 3.2)
        glow.position.set(h.x + Math.sin(h.turn) * 1.9, heightAt(h.x, h.z) + 1.2, h.z + Math.cos(h.turn) * 1.9)
        lamps.add(glow)
      }
      this.group.add(smoke.group, lamps)
    }
    this.group.add(inked(mergeGeometries(poles), painted(), 0.02), inked(mergeGeometries(hearths), painted(), 0.016))
  }

  update(mood: MoodColours, lit: (village: Village) => boolean) {
    for (const village of VILLAGES) { this.smoke[village].update(mood); this.lamps[village].visible = lit(village) }
  }
}

/** The cart that they load, the store that they empty, and straw. */
export class RiceVillage {
  readonly group = new THREE.Group()
  private readonly onCart: THREE.Object3D
  private readonly inStore: THREE.Object3D

  constructor() {
    const cart = [box(1.3, 0.12, 2.3, 0, 0.78, 0, 0xb98a55, 0x7d5633), ...[-0.62, 0.62].map(x => box(0.08, 0.42, 2.3, x, 1.02, 0, 0xc99a62, 0x8a6238)), wood(v(0, 0.75, 1.1), v(0, 0.35, 3), 0.06)]
    for (const x of [-0.82, 0.82]) {
      cart.push(tint(new THREE.TorusGeometry(0.62, 0.07, 6, 22).rotateY(Math.PI / 2).translate(x, 0.66, -0.1), 0x8a5a34, 0x5b3a22))
      for (let i = 0; i < 4; i++) cart.push(tint(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 5).rotateX(i * Math.PI / 4).translate(x, 0.66, -0.1), 0xa77b4d))
    }
    this.group.add(on(inked(mergeGeometries(cart), painted(), 0.022), CART, -0.7))
    const sacks = (spots: readonly (readonly [number, number, number])[]) => inked(mergeGeometries(spots.map(([x, y, z], i) => tint(smooth(new THREE.SphereGeometry(0.36, 10, 8).scale(1, 0.72, 1.25).rotateY(i * 1.3).translate(x, y, z)), 0xe6cf9c, 0xa98a55))), painted(), 0.016)
    this.onCart = on(sacks([[-0.3, 1.05, 0.6], [0.32, 1.05, 0.5], [-0.28, 1.05, -0.35], [0.3, 1.06, -0.5], [0, 1.45, 0.1]]), CART, -0.7)
    // The store is a great jar of clay on stones, with a hat of straw.
    const jar = tint(smooth(pot([[0.9, 0.35], [1.35, 0.7], [1.5, 1.5], [1.3, 2.3], [0.95, 2.6]])), 0xd9a463, 0x9a6236), hat = tint(smooth(new THREE.ConeGeometry(1.75, 1.5, 22, 3).translate(0, 3.2, 0)), 0xe6bd66, 0x9a7538)
    const feet = Array.from({ length: 7 }, (_, i) => tint(new THREE.CylinderGeometry(0.16, 0.2, 0.6, 7).translate(Math.sin(i * 0.9) * 0.95, 0.15, Math.cos(i * 0.9) * 0.95), 0xa08f78, 0x5f5344))
    const door = box(0.7, 0.8, 0.1, 0, 1.3, 1.45, 0x6a4426)
    const store = inked(mergeGeometries([jar, hat, ...feet, door].map(g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g })), paint({ vertexColors: true, side: THREE.DoubleSide }), 0.028)
    this.group.add(on(store, RICE_STORE, 3.6))
    this.inStore = on(sacks([[-1.9, 0.25, 1], [-2.3, 0.25, 0.2], [-1.95, 0.7, 0.6], [-1.6, 0.25, 1.8]]), RICE_STORE, 3.6)
    const straw = [[4, 33, 1.5], [48, 33, 1.7], [27, 46, 1.4]].map(([x, z, size]) => tint(smooth(pot([[size!, 0], [size! * 1.02, 0.6], [size! * 0.72, 1.6], [0.08, 2.5]])).translate(x!, heightAt(x!, z!) - 0.05, z!), 0xecc46e, 0xa88242))
    this.group.add(inked(mergeGeometries(straw), painted(), 0.03), this.onCart, this.inStore)
  }

  update(helped: boolean) { this.onCart.visible = !helped; this.inStore.visible = helped }
}

// The tank --------------------------------------------------------------------------

export const makeTankWater = () => {
  const surface = new THREE.PlaneGeometry(TANK.a * 2 + 4, TANK.b * 2 + 4, 90, 50).rotateX(-Math.PI / 2).translate(TANK.x, 0, TANK.z)
  return new Water(surface, (x, z) => -heightAt(x, z), (x, z) => (1 - tankDistance(x, z)) * 11)
}

const outlet = { x: MOUTH.x, z: BANK.z + 2.6 }
/** Seconds until the water has covered all fields. */
const FILLS = 14

/** The stones in the mouth of the tank, and the fields that wait for the water. */
export class Fields {
  readonly group = new THREE.Group()
  readonly water: Water
  private readonly stones: THREE.Object3D[]
  private readonly cracks: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
  private readonly rice: THREE.MeshToonMaterial
  private readonly fall: THREE.Mesh
  private wet = 0

  constructor(rich: boolean) {
    const random = seededRandom(52)
    // The mouth, on the side of the fields: a hole between cut stones, and a bed for the water.
    const frame = [box(0.5, 1.15, 0.7, -0.85, 0.45, 0, 0xc4b496, 0x7d6f5b), box(0.5, 1.15, 0.7, 0.85, 0.45, 0, 0xc4b496, 0x7d6f5b), box(2.5, 0.4, 0.85, 0, 1.2, 0, 0xd2c3a4, 0x8a7b65)]
    for (const x of [-0.95, 0.95]) frame.push(box(0.34, 0.3, 3, x, 0.05, 1.7, 0xc4b496, 0x7d6f5b))
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.95).translate(0, 0.5, 0.1), new THREE.MeshBasicMaterial({ color: 0x1d120d }))
    const mouth = new THREE.Group()
    mouth.add(inked(mergeGeometries(frame), painted(), 0.02), hole)
    this.group.add(on(mouth, outlet))
    const falling = new THREE.PlaneGeometry(1.2, 3.2, 6, 16), f = falling.attributes.position!
    for (let i = 0; i < f.count; i++) { const t = 0.5 - f.getY(i) / 3.2; f.setXYZ(i, f.getX(i) * (1 + t * 0.35), 0.62 - 0.55 * smoothstep(0, 0.35, t), t * 3.4) }
    this.fall = new THREE.Mesh(falling, new THREE.ShaderMaterial({
      uniforms: { uTime: clock }, transparent: true, side: THREE.DoubleSide, depthWrite: false,
      vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `uniform float uTime; varying vec2 vAt;
        void main() {
          float line = sin(vAt.x * 34.0 + 2.0 * sin(vAt.y * 9.0 + uTime * 5.0)) * sin(vAt.y * 26.0 + uTime * 13.0);
          vec3 c = mix(vec3(0.36, 0.67, 0.6), vec3(1.0, 0.98, 0.9), smoothstep(0.1, 0.55, line));
          gl_FragColor = vec4(c, 0.86 * smoothstep(0.0, 0.08, vAt.x) * smoothstep(1.0, 0.92, vAt.x));
          #include <colorspace_fragment>
        }`,
    }))
    this.fall.renderOrder = 3
    mouth.add(this.fall)

    const rock = new THREE.IcosahedronGeometry(0.62, 2), rp = rock.attributes.position!
    for (let i = 0; i < rp.count; i++) { const n = 1 + 0.18 * Math.sin(rp.getX(i) * 5 + 1) + 0.12 * Math.sin(rp.getZ(i) * 7); rp.setXYZ(i, rp.getX(i) * n, rp.getY(i) * n * 0.8, rp.getZ(i) * n) }
    rock.deleteAttribute('uv')
    this.stones = STONES.map(() => inked(tint(smooth(rock.clone()), 0xd8c9a6, 0x7d8a72), painted(), 0.03))

    // Dry earth, broken into pieces by the sun.
    const plane = new THREE.PlaneGeometry(FIELDS.halfX * 2, FIELDS.halfZ * 2, 60, 24).rotateX(-Math.PI / 2).translate(FIELDS.x, 0, FIELDS.z), lie = plane.attributes.position!
    for (let i = 0; i < lie.count; i++) lie.setY(i, heightAt(lie.getX(i), lie.getZ(i)) + 0.03)
    const map = cracked()
    map.repeat.set(FIELDS.halfX * 2 / 3.4, FIELDS.halfZ * 2 / 3.4)
    this.cracks = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }))
    this.cracks.renderOrder = 1

    const walls: THREE.BufferGeometry[] = []
    const wall = (from: Point, to: Point) => walls.push(tint(limb(v(from.x, 0.46, from.z), v(to.x, 0.46, to.z), 0.3, 0.3, 0, 7, 10).scale(1, 1, 1), 0xb08650, 0x74522d))
    const { x, z, halfX, halfZ } = FIELDS
    for (const dz of [-halfZ, 0, halfZ]) wall({ x: x - halfX, z: z + dz }, { x: x + halfX, z: z + dz })
    for (const k of [-1, -1 / 3, 1 / 3, 1]) wall({ x: x + k * halfX, z: z - halfZ }, { x: x + k * halfX, z: z + halfZ })
    this.group.add(inked(mergeGeometries(walls), painted(), 0.02), this.cracks, ...this.stones)

    const surface = new THREE.PlaneGeometry(halfX * 2, halfZ * 2, 90, 34).rotateX(-Math.PI / 2).translate(0, 0, 0)
    this.water = new Water(surface, () => 0.6, (dx, dz) => fieldDepth(dx + x, dz + z) + 0.12)
    this.water.mesh.position.set(x, 0, z)
    this.group.add(this.water.mesh)

    // Young rice, yellow for now.
    const blades = Array.from({ length: 5 }, (_, i) => {
      const g = new THREE.PlaneGeometry(0.035, 0.42, 1, 2).translate(0, 0.21, 0), p = g.attributes.position!
      for (let j = 0; j < p.count; j++) { const t = p.getY(j) / 0.42; p.setXYZ(j, p.getX(j) * (1 - 0.85 * t), p.getY(j), t * t * 0.14) }
      return tint(g.rotateY(i * 1.26), 0xffffff, 0xb0b0b0)
    })
    const spots: Point[] = []
    for (let i = 0; i < (rich ? 2600 : 900); i++) { const at = { x: x + (random() * 2 - 1) * halfX, z: z + (random() * 2 - 1) * halfZ }; if (fieldDepth(at.x, at.z) > 0.25) spots.push(at) }
    this.rice = paint({ vertexColors: true, side: THREE.DoubleSide })
    const [plants] = instanced(mergeGeometries(blades), this.rice, null, spots, (mesh, p, i) => setInstance(mesh, i, p.x, heightAt(p.x, p.z), p.z, 0.75 + (i % 5) * 0.12, i * 2.4))
    plants!.frustumCulled = true
    plants!.computeBoundingSphere()
    this.group.add(plants!)
  }

  /** The water comes only once the last stone is out. When the picture jumps, it is there already. */
  update(stones: readonly boolean[], flows: boolean, dt: number, jump: boolean) {
    this.wet = flows ? (jump ? 1 : approach(this.wet, 1, dt / FILLS)) : 0
    this.stones.forEach((stone, i) => {
      // A stone that is out lies a little further in, where it does no harm.
      const { x, z } = STONES[i]!, out = stones[i], to = out ? { x: x + (i < 2 ? -2.2 : 2.2) * (1 + (i % 2) * 0.5), z: z - 1.9 } : { x, z }
      const at = v(to.x, heightAt(to.x, to.z) + 0.34, to.z)
      if (jump) stone.position.copy(at); else stone.position.lerp(at, 1 - Math.exp(-dt * 2.4))
      stone.rotation.y = i * 1.7
      stone.rotation.z = approach(stone.rotation.z, out ? 1.3 : 0, jump ? 9 : dt * 1.5)
    })
    this.fall.visible = this.wet > 0
    this.water.mesh.visible = this.wet > 0
    // It comes from the side of the tank, and lies flat in the end.
    this.water.mesh.position.y = lerp(0.33, 0.54, this.wet)
    this.water.mesh.rotation.x = 0.03 * (1 - this.wet)
    this.cracks.material.opacity = 0.85 * (1 - this.wet)
    this.rice.color.set(0xd2ab58).lerp(new THREE.Color(0x9cc24e), this.wet)
  }
}

/** A pattern of cracks that repeats without a seam. */
function cracked() {
  const map = canvasTexture(512, 512, g => {
    const random = seededRandom(5), N = 6, points: { x: number; y: number }[] = []
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) points.push({ x: (i + 0.2 + random() * 0.6) * 512 / N, y: (j + 0.2 + random() * 0.6) * 512 / N })
    const image = g.createImageData(512, 512)
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
      let a = 1e9, b = 1e9
      for (const p of points) {
        const dx = Math.abs(x - p.x), dy = Math.abs(y - p.y), d = Math.hypot(Math.min(dx, 512 - dx), Math.min(dy, 512 - dy)) + 3 * Math.sin(x * 0.09 + y * 0.07)
        if (d < a) { b = a; a = d } else if (d < b) b = d
      }
      const edge = b - a, at = (y * 512 + x) * 4, dark = edge < 7
      image.data.set(dark ? [74, 48, 26, 235] : [214, 178, 122, Math.min(120, edge * 3)], at)
    }
    g.putImageData(image, 0, 0)
  })
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  return map
}

/** The feet of a small girl, one after the other. */
export const smallPrints = () => decal(g => {
  const earth = g.createRadialGradient(128, 128, 20, 128, 128, 124)
  earth.addColorStop(0, css(0xc08a50, 0.95)); earth.addColorStop(0.75, css(0xb58449, 0.65)); earth.addColorStop(1, css(0xb58449, 0))
  g.fillStyle = earth; g.fillRect(0, 0, 256, 256)
  g.fillStyle = css(0x2e170c, 0.92)
  for (const [x, y, side] of [[108, 212, -1], [148, 168, 1], [106, 122, -1], [150, 80, 1], [112, 36, -1]] as const) {
    pad(g, x, y - 5, 9, 12); pad(g, x - side * 1.5, y + 12, 7, 8)
    for (let toe = 0; toe < 5; toe++) pad(g, x + side * (-7 + toe * 3.7), y - 20 + toe * 1.4, 2.9 - toe * 0.25, 3.2)
  }
})

// The mountain ------------------------------------------------------------------------

/** How high Mount Kasa looks from far away. Nobody can go there. */
const peakAt = (x: number, z: number) => {
  const a = Math.atan2(z - 6, x - 262), rough = 1 + 0.1 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 11 + x * 0.05), t = 1 - Math.hypot((x - 262) / 128, (z - 6) / 128) / rough
  return Math.max(0, t) ** 1.25 * 128 + 2.5 * Math.sin(x * 0.11 + z * 0.07) * clamp(t * 3, 0, 1) - 6
}

/**
 * Mount Kasa, painted over its own lower slopes. Near him it is clear, and further away it hides what the pale air would wash out:
 * so the mountain can be seen from everywhere, and always shows where to go.
 */
export class FarMountain {
  readonly mesh: THREE.Mesh
  private readonly uniforms = { uFoot: { value: new THREE.Color() }, uTop: { value: new THREE.Color() }, uNear: { value: 34 }, uFar: { value: 135 } }

  constructor() {
    const g = new THREE.PlaneGeometry(236, 300, 84, 110).rotateX(-Math.PI / 2).translate(214, 0, 0), p = g.attributes.position!, cover = new Float32Array(p.count)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), ground = heightAt(x, z)
      // As high as the trees that stand there.
      const near = lerp(-6, ground + 14 * smoothstep(104, 126, x), smoothstep(128, 96, Math.abs(z)) * smoothstep(232, 205, x)), far = peakAt(x, z)
      // The higher one of the two, without a crease where they meet.
      const y = Math.max(near, far) + Math.max(0, 1 - Math.abs(near - far) / 12) ** 2 * 3 * smoothstep(120, 160, x)
      p.setY(i, y)
      cover[i] = clamp((y - ground) / 5, 0, 1)
    }
    g.setAttribute('cover', new THREE.BufferAttribute(cover, 1))
    g.computeVertexNormals()
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `attribute float cover; varying float vCover, vShade, vUp, vFar;
        void main() {
          vCover = cover; vShade = dot(normal, normalize(vec3(-0.55, 0.6, 0.55))); vUp = position.y;
          vec4 at = modelViewMatrix * vec4(position, 1.0); vFar = -at.z; gl_Position = projectionMatrix * at;
        }`,
      fragmentShader: /* glsl */ `uniform vec3 uFoot, uTop; uniform float uNear, uFar; varying float vCover, vShade, vUp, vFar;
        void main() {
          float h = clamp(vUp / 82.0, 0.0, 1.0), wash = floor(h * 6.0 + 0.8 * vShade) / 6.0;
          vec3 c = mix(uFoot, uTop, mix(h, wash, 0.6)) * (0.86 + 0.22 * smoothstep(0.3, 0.75, vShade));
          gl_FragColor = vec4(c, vCover * smoothstep(mix(uNear, uFar, 0.2), mix(uNear, uFar, 0.8), vFar));
          #include <colorspace_fragment>
        }`,
    }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = -1
  }

  light(mood: MoodColours, fog: THREE.Fog) {
    this.uniforms.uTop.value.copy(mood.hills).multiplyScalar(0.84)
    this.uniforms.uFoot.value.copy(fog.color).lerp(mood.hills, 0.55)
    this.uniforms.uNear.value = fog.near; this.uniforms.uFar.value = fog.far
  }
}

const flameVertex = /* glsl */ `
  attribute vec4 flame; varying vec2 vAt; varying float vShown, vLook; uniform float uTime, uLit;
  void main() {
    vAt = position.xy;
    // The number of fires that burn grows with uLit.
    vShown = step(flame.w, uLit); vLook = flame.w;
    float flicker = 0.88 + 0.12 * sin(uTime * (7.0 + flame.w * 5.0) + flame.w * 40.0);
    vec4 at = viewMatrix * vec4(flame.xyz, 1.0);
    at.xy += position.xy * vec2(0.8, 1.0) * flicker * max(1.0, -at.z * 0.014);
    gl_Position = projectionMatrix * at;
  }`
const flameFragment = /* glsl */ `
  varying vec2 vAt; varying float vShown, vLook;
  void main() {
    float d = length(vAt);
    float core = smoothstep(0.34, 0.12, length(vAt * vec2(1.5, 0.9) + vec2(0.0, 0.05)));
    float glow = pow(max(0.0, 1.0 - d), 3.0) * 0.6;
    vec3 c = mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.86, 0.5), core);
    gl_FragColor = vec4(c * (glow + core), 1.0) * vShown;
    #include <colorspace_fragment>
  }`

/** Hundreds of camp fires, far away, in one drawing. */
export class FarFires {
  readonly mesh: THREE.Mesh
  private readonly uniforms = { uTime: clock, uLit: { value: 0 } }

  constructor() {
    const random = seededRandom(1200), quad = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(), fires: number[] = []
    g.index = quad.index
    g.setAttribute('position', quad.attributes.position!)
    while (fires.length < 260 * 4) {
      const x = 104 + random() ** 0.8 * 98, z = (random() * 2 - 1) * (26 + (x - 104) * 0.75)
      // Not on the way up, where the near ones are.
      if (Math.abs(z) < 15 && x < 138) continue
      fires.push(x, heightAt(x, z) + 0.5, z, 0.02 + (fires.length / 4 / 260) * 0.98)
    }
    g.setAttribute('flame', new THREE.InstancedBufferAttribute(new Float32Array(fires), 4))
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: flameVertex, fragmentShader: flameFragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 4
  }

  /** `lit` is how many of them burn, from 0 to 1. */
  update(lit: number) { this.uniforms.uLit.value = lit; this.mesh.visible = lit > 0 }
}

/** Tongues of fire in three flat colours, as they are painted on temple walls. They always turn to the camera. */
const flames = (seed: number) => new THREE.ShaderMaterial({
  uniforms: { uTime: clock, uSeed: { value: seed } }, side: THREE.DoubleSide,
  vertexShader: /* glsl */ `varying vec2 vAt;
    void main() {
      vAt = position.xy;
      vec4 at = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      // It stands upright, and is not turned by the ground.
      vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), side = normalize(cross(up, vec3(0.0, 0.0, 1.0)));
      at.xyz += (side * position.x + up * position.y) * length(modelMatrix[0].xyz);
      gl_Position = projectionMatrix * at;
    }`,
  fragmentShader: /* glsl */ `uniform float uTime, uSeed; varying vec2 vAt;
    /** How far inside the flame a place is. The flame is smaller for higher values of small. */
    float inside(vec2 p, float small) {
      float t = uTime * 5.0 + uSeed * 9.0, h = p.y / (1.55 - small * 0.95);
      p.x += (0.1 * sin(p.y * 5.0 - t) + 0.05 * sin(p.y * 11.0 - t * 1.7)) * h;
      float tongue = 0.75 + 0.25 * sin(p.x * 13.0 + t * 0.9 + sin(t * 0.6) * 2.0);
      float wide = (0.44 - small * 0.3) * sqrt(max(0.0, h * 5.0 + 0.35)) * pow(max(0.0, 1.0 - h * mix(1.0, 1.3, 1.0 - tongue)), 0.8) * 1.05;
      return min(wide, 0.5) - abs(p.x);
    }
    void main() {
      if (inside(vAt, 0.0) < 0.0) discard;
      vec3 c = vec3(0.9, 0.2, 0.06);
      if (inside(vAt, 0.22) > 0.0) c = vec3(1.0, 0.42, 0.08);
      if (inside(vAt, 0.62) > 0.0) c = vec3(1.0, 0.84, 0.36);
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
})

/** A flame with its light on the ground round it. */
class Flame {
  readonly group = new THREE.Group()
  private readonly flame: THREE.Mesh
  private readonly glow: THREE.Sprite
  private readonly light: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>

  /** `up` is how high it burns over the ground, and `reach` how far its light falls. */
  constructor({ x, z }: Point, up: number, private readonly size: number, reach: number) {
    this.flame = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.7, 1, 1).translate(0, 0.78, 0), flames(x * 0.37 + z))
    this.glow = makeGlow(0xff8a3a, 1, 3)
    const y = heightAt(x, z)
    this.flame.position.set(x, y + up, z)
    this.flame.scale.setScalar(size)
    this.glow.position.set(x, y + up + 0.45 * size, z)
    this.light = onGround(heightAt, { x, z }, reach * 2, 0, warmth()) as typeof this.light
    this.light.position.y = 0.05
    this.group.add(this.flame, this.glow, this.light)
  }

  update(i: number) {
    const flicker = 0.1 * Math.sin(clock.value * 9 + i * 2.3) + 0.07 * Math.sin(clock.value * 17 + i)
    this.glow.scale.setScalar(this.size * (4.6 + flicker))
    this.light.material.opacity = 0.5 + 0.6 * flicker
  }
}
const warmth = () => new THREE.MeshBasicMaterial({
  map: canvasTexture(128, 128, g => {
    const fade = g.createRadialGradient(64, 64, 4, 64, 64, 64)
    fade.addColorStop(0, 'rgba(255,170,90,1)'); fade.addColorStop(0.5, 'rgba(255,130,60,0.4)'); fade.addColorStop(1, 'rgba(255,110,40,0)')
    g.fillStyle = fade; g.fillRect(0, 0, 128, 128)
  }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -90,
})

/** Torches round the place of the last fight. The hunters bring them, and Aba's friends too. */
export class Torches {
  readonly group = new THREE.Group()
  private readonly flames: Flame[]

  constructor() {
    const spots = Array.from({ length: 9 }, (_, i) => { const a = 0.35 + (i / 9) * Math.PI * 2; return { x: FOOT.x - 4 + Math.sin(a) * 15.5, z: FOOT.z + Math.cos(a) * 10.4 } })
    this.flames = spots.map(at => new Flame(at, 2.05, 0.42, 6.5))
    const poles = spots.map(({ x, z }) => wood(v(x, heightAt(x, z) - 0.3, z), v(x, heightAt(x, z) + 2.1, z), 0.06))
    this.group.add(inked(mergeGeometries(poles), painted(), 0.018), ...this.flames.map(f => f.group))
  }

  update(shown: boolean) { this.group.visible = shown; if (shown) this.flames.forEach((f, i) => f.update(i)) }
}

/** The fires on the way up, with logs to sit on. */
export class CampFires {
  readonly group = new THREE.Group()
  private readonly flames = FIRES.map(at => new Flame(at, 0.22, 0.95, 8))
  private readonly smoke = FIRES.map(at => { const smoke = new Smoke(6, 7); on(smoke.group, at, 0, 0.9); return smoke })

  constructor() {
    const logs = FIRES.flatMap(({ x, z }, f) => [
      ...Array.from({ length: 6 }, (_, i) => tint(limb(v(x + Math.sin(i) * 0.6, heightAt(x, z) + 0.05, z + Math.cos(i) * 0.6), v(x + Math.sin(i + 2.6) * 0.12, heightAt(x, z) + 0.5, z + Math.cos(i + 2.6) * 0.12), 0.07, 0.05, 0.03, 6, 3), 0x5b3a26, 0x20130d)),
      ...seats(f).map(({ x: sx, z: sz, turn }) => tint(limb(v(-0.75, 0, 0), v(0.75, 0.02, 0), 0.19, 0.17, 0.04, 8, 4).rotateY(turn).translate(sx, heightAt(sx, sz) + 0.13, sz), 0xa3764a, 0x5e3d25)),
    ])
    this.group.add(inked(mergeGeometries(logs), painted(), 0.018), ...this.flames.map(f => f.group), ...this.smoke.map(s => s.group))
  }

  update(shown: boolean, mood: MoodColours) {
    this.group.visible = shown
    if (!shown) return
    this.flames.forEach((f, i) => f.update(i + 20))
    this.smoke.forEach(s => s.update(mood))
  }
}

/** Where people sit round a camp fire: always two to a log. The side towards the way up stays open. */
export const seats = (fire: number): (Point & { turn: number })[] => {
  const { x, z } = FIRES[fire]!, open = fire === 0 ? Math.PI : fire === 1 ? 0 : -Math.PI / 2
  return [-1.35, 0, 1.35].map(k => { const a = open + Math.PI + k; return { x: x + Math.sin(a) * 2, z: z + Math.cos(a) * 2, turn: a } })
}
