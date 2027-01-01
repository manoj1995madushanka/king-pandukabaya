/** Everybody in Chapter 4. */
import * as THREE from 'three'
import { newMan, type OwnMan, ownMen } from '../../sim/battle'
import { type Fighter, type FightMoment, isOn } from '../../sim/fight'
import { type Brother, BROTHERS } from '../../sim/leaves/brothers'
import { type LeavesMoment, type LeavesState } from '../../sim/leaves/rules'
import { BANYAN, GROUPS, heightAt, LEAVES, placeOn, seatInCamp, WAGON } from '../../sim/leaves/world'
import { walk } from '../../sim/walker'
import { type Point, pushOut } from '../../sim/world'
import { Armed } from '../armed'
import { Cast } from '../cast'
import { Fighters, spar } from '../fighters'
import { inFist, makeShield, makeSword } from '../gear'
import { atTwenty, canda, captain, children, men } from '../looks'
import { css, INK, inked, paint, pigment, tint } from '../paint'
import type { Look, Pose } from '../people'
import { type Duty, dutyOf, Ranks } from '../ranks'
import { distance } from '../util'
import { clothColour, makeRolledFlag } from './flags'
import { leafShape } from './plants'
import { goldOf, makeLeaf, SEATS, seatAt } from './props'

const gold = pigment.gold
/** The faces of the brothers, before and after they have given up. */
const brothers: Record<Brother, Look> = {
  gaja: { height: 1.87, cloth: clothColour('gaja'), trim: gold, hair: 'knot', beard: true, skin: 0x7c4829, shawl: 0xfff2dc }, ravi: { height: 1.78, cloth: clothColour('ravi'), trim: gold, hair: 'short', beard: true, skin: 0x94603c, shawl: 0xffa53c },
  megha: { height: 1.8, cloth: 0x77848f, trim: 0xf1e3bf, hair: 'long', skin: 0x6b3b22, shawl: 0x4f5a66 }, mayura: { height: 1.76, cloth: clothColour('mayura'), trim: gold, hair: 'knot', skin: 0x8c5633, shawl: 0x35c0cc },
  hansa: { height: 1.71, cloth: clothColour('hansa'), trim: 0x7a2a1a, hair: 'short', skin: 0x87522f, shawl: 0xfffaf0 },
}
const looks = {
  aba: atTwenty(children.aba), canda: { ...canda, beard: true },
  pali: { height: 1.61, robe: true, cloth: 0xb23a5e, trim: gold, hair: 'long', skin: 0x8f5733, shawl: 0xf7d98a },
  siva: { height: 1.72, robe: true, cloth: clothColour('siva'), trim: 0xf0dcae, hair: 'long', greyHair: true, beard: true, skin: 0x7c4829, shawl: 0xe9b64a },
  ...brothers,
} satisfies Record<string, Look>
type Name = keyof typeof looks

/** His men wear cloth that nobody has dyed, with a red border like his own. So nobody takes them for somebody else. */
const undyed: readonly Omit<Look, 'height'>[] = [
  { cloth: 0xf0e2bf, trim: 0xb2321f, hair: 'knot', beard: true, skin: 0x7c4829 }, { cloth: 0xe6d3a4, trim: 0xb2321f, hair: 'short', skin: 0x6b3b22 }, { cloth: 0xf5ecd4, trim: 0xc8502a, hair: 'long', skin: 0x8c5633 },
  { cloth: 0xdcc592, trim: 0xa8321f, hair: 'short', beard: true, skin: 0x653722 }, { cloth: 0xf0e2bf, trim: 0xc8502a, hair: 'knot', skin: 0x94603c }, { cloth: 0xe9d9b0, trim: 0xa8321f, hair: 'long', beard: true, skin: 0x7a4527 },
]
const common = (i: number): Look => ({ ...undyed[i % undyed.length]!, height: 1.66 + ((i * 7) % 5) * 0.03 })
const many = (from: number, names: readonly string[]) => Object.fromEntries(names.map((name, i) => [name, common(from + i)]))
const numbered = (name: string, count: number) => Array.from({ length: count }, (_, i) => `${name}${i + 1}`)
const own: Record<string, Look> = {
  ...many(0, numbered('man', 6)), ...many(2, ['tank1', 'forest1', 'rice1']), ...many(3, numbered('sent', 6)),
  uttara: { height: 1.63, robe: true, cloth: 0x2f8f83, trim: 0xf0dcae, hair: 'knot', skin: 0x6f3f24 }, gutta: { ...common(2), height: 1.75, beard: true, skin: 0x7a4527, shawl: 0x5f7f3a }, bharana: { ...common(1), height: 1.7, skin: 0x653722, shawl: 0xd9942e },
}
/** So many of his army sit with them at the tree, and at the three fires. */
const AT_TREE = GROUPS.length * SEATS, AT_FIRES = 18
const others = numbered('other', AT_TREE)

/** The men of a brother wear his colour. */
const bodies: readonly (readonly [string, Look, number?])[] = [
  ...BROTHERS.flatMap(name => [[name, { ...brothers[name], stern: true }] as const, ...[0, 1, 2, 3].map(i => [`${name}s`, { ...men[i]!, cloth: brothers[name].cloth, trim: brothers[name].trim }, clothColour(name)] as const)]),
  ...Array.from({ length: 4 }, () => ['chief', { ...captain, cloth: clothColour('siva'), shawl: 0xe9b64a }] as const), ...Array.from({ length: 12 }, (_, i) => ['soldier', { ...men[i % men.length]!, cloth: 0x5b4060, trim: 0xe9b64a }, 0x6b4474] as const),
]
const bodyOf = ({ band, leader }: Fighter) => (BROTHERS.includes(band as Brother) ? (leader ? band : `${band}s`) : leader ? 'chief' : 'soldier')

/** They cut the rice beside the road, or wait for their food. */
const reapers: readonly (Point & { look: Look; cuts: boolean })[] = [
  { x: -76.6, z: -4.6, cuts: true }, { x: -77, z: -9.6, cuts: true }, { x: -74.2, z: 24, cuts: true }, { x: -52.4, z: 4.4, cuts: false }, { x: -50.6, z: 6.6, cuts: false }, { x: -59.6, z: 3.4, cuts: false }, { x: -74.6, z: 29.4, cuts: true },
].map((at, i) => ({ ...at, look: { height: [1.66, 1.56, 1.7, 1.55, 1.68, 1.18, 1.6][i]!, robe: i === 1 || i === 3, child: i === 5, cloth: [0x7e96a8, 0xd9774a, 0xc9a25f, 0x6f8f5a, 0xb9855a, 0xe5c04f, 0x8a6a9a][i]!, trim: 0xf3e2b8, hair: i % 3 ? 'short' : 'knot', skin: [0x6b3b22, 0x7a4527, 0x653722][i % 3]! } }))
/** They run along the wide way to the east, until nobody sees them. */
const RUN_TO: Point = { x: -12, z: 4 }

/** A leaf of gold on a ground of red. */
const emblem = (g: CanvasRenderingContext2D) => {
  g.fillStyle = css(0xf3e2b8); g.fillRect(0, 0, 256, 256)
  g.fillStyle = css(0xb2321f); g.beginPath(); g.arc(128, 128, 88, 0, 7); g.fill()
  g.translate(128, 128); g.lineJoin = 'round'
  const leaf = new Path2D('M0 -74 C40 -52 56 -8 40 26 C30 46 12 56 0 74 C-12 56 -30 46 -40 26 C-56 -8 -40 -52 0 -74 Z')
  g.strokeStyle = css(INK); g.lineWidth = 9; g.stroke(leaf); g.fillStyle = css(0xffcf4f); g.fill(leaf)
  g.lineWidth = 4; g.strokeStyle = css(0x9a5f1c)
  for (const path of ['M0 -66 L0 66', 'M0 -30 L26 -44', 'M0 -30 L-26 -44', 'M0 0 L36 -14', 'M0 0 L-36 -14', 'M0 28 L28 18', 'M0 28 L-28 18']) g.stroke(new Path2D(path))
}

const still = ({ x, z }: Point, heading: number) => ({ x, z, heading, moving: false })
const between = (from: Point, to: Point) => Math.atan2(to.x - from.x, to.z - from.z)

export class People {
  readonly group = new THREE.Group()
  /** Everybody who can push the rice aside. */
  movers: (Point & { moving: boolean })[] = []
  private readonly cast = new Cast<Name>(looks, heightAt)
  private readonly ranks = new Ranks(heightAt, { ...own, ...many(1, others) }, () => makeShield('leaf', emblem))
  private readonly fighters = new Fighters(heightAt, bodies)
  private readonly reapers = new Cast<string>(Object.fromEntries(reapers.map(({ look }, i) => [i, look])), heightAt)
  private readonly reaping = reapers.map(r => still(r, r.cuts ? -2 + r.x * 0.3 : between(r, WAGON)))
  private readonly rest: OwnMan[] = others.map((name, i) => newMan(name, { x: -94 - Math.floor(i / 4) * 1.6, z: 9.5 + (i % 4) * 1.5 }, i % 3 ? 'spear' : 'sword'))
  private readonly armed: Armed
  private readonly iron = makeSword()
  private readonly picked: THREE.Object3D[]
  private readonly pot: THREE.Object3D
  /** The flags that Aba picks up, and then their father has them. */
  private readonly rolled: { aba: THREE.Object3D; siva: THREE.Object3D }[]
  private readonly gajas: { aba: THREE.Object3D; siva: THREE.Object3D }
  /** What Pali holds at the river: gold, half gold, or dry. */
  private readonly leaves = [makeLeaf(0, 0.42), makeLeaf(0.5, 0.42), makeLeaf(1, 0.42)]
  /** Under Aba when he leads, so that nobody loses him among his men. */
  private readonly ring = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.66, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd45e, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -60 }))
  /** He shows his men where, for a moment. */
  private shows = 0
  private scene = ''

  constructor() {
    const person = (name: Name) => this.cast.get(name).person, h = looks.aba.height
    this.armed = new Armed(person('aba'), h)
    person('canda').arm(this.iron)
    const green = paint({ vertexColors: true, color: 0x86a94a, side: THREE.DoubleSide })
    this.picked = LEAVES.map((_, i) => { const leaf = inked(leafShape().scale(0.62, 0.8, 0.62), green, 0.008); leaf.position.set(0.02 * (i % 2), -0.03 + i * 0.03, 0.4); leaf.rotation.y = Math.PI / 2 + i * 0.5; return leaf })
    this.pot = inked(tint(new THREE.LatheGeometry([[0.1, 0], [0.2, 0.06], [0.235, 0.18], [0.16, 0.27], [0.19, 0.31]].map(([a, b]) => new THREE.Vector2(a, b)), 18).translate(0, -0.14, 0.38), gold, 0xa8742a), paint({ vertexColors: true, side: THREE.DoubleSide }), 0.012)
    for (const thing of [...this.picked, this.pot]) person('aba').hold(thing, 'chest')
    const pole = (height: number, i: number, make: () => THREE.Object3D) => { const holder = inFist(make(), height); holder.rotation.set(0.05 * (i - 2), 0.07 * (i % 3) - 0.07, 0); return holder }
    this.rolled = BROTHERS.map((name, i) => { const aba = pole(h, i, () => makeRolledFlag(name)), siva = pole(looks.siva.height, i, () => makeRolledFlag(name)); person('aba').arm(aba); person('siva').arm(siva); return { aba, siva } })
    this.gajas = { aba: makeSword(), siva: makeSword() }
    person('aba').arm(this.gajas.aba); person('siva').arm(this.gajas.siva)
    for (const leaf of this.leaves) { leaf.position.set(0.02, 0.07, 0.38); leaf.rotation.set(0.55, 0.5, 0); person('pali').hold(leaf, 'chest') }
    this.ring.renderOrder = 2
    this.group.add(this.ring, this.cast.group, this.ranks.group, this.fighters.group, this.reapers.group)
  }

  react(moment: LeavesMoment, s: LeavesState) {
    this.fighters.react(moment as FightMoment, s.player)
    if (moment === 'stay' || moment === 'follow') this.shows = 0.55
  }

  /** `boat` is the one that they get into. It counts only at the end. */
  update(s: LeavesState, dt: number, title: boolean, boat: THREE.Object3D) {
    if (s.scene !== this.scene) { this.scene = s.scene; this.begin(s) }
    this.shows = Math.max(0, this.shows - dt)
    this.placeAba(s, dt, title, boat)
    this.placePali(s, dt, title, boat)
    this.placeOthers(s, dt, title)
    this.placeMen(s, dt, title)
    this.placeReapers(s, dt, title)
    this.fighters.update(s.battle.fight, bodyOf, dt, (m, i) => {
      const band = s.battle.bands.find(b => b.name === m.band)
      if (m.leader && band?.held && s.hunt.time > 0) return spar(0, 0)
      return band?.mode === 'gather' ? ['shout', m.time + i] : null
    })
    const near = ({ x, z }: Point) => distance(x, z, s.player.x, s.player.z) < 30
    this.movers = title ? [] : [{ x: s.player.x, z: s.player.z, moving: Math.hypot(s.player.vx, s.player.vz) > 0.3 }, ...this.rest.filter(m => s.scene === 'leaves' && m.moving), ...this.reaping.filter(r => s.scene === 'wagon' && near(r))]
  }

  /** The others of his army come down the road when there is something to eat. In the evening they sit there from the beginning. */
  private begin({ scene }: LeavesState) {
    if (scene === 'flags') this.rest.forEach((m, i) => Object.assign(m, seatInCamp(i), { moving: false }))
    else if (scene === 'leaves') this.rest.forEach((m, i) => Object.assign(m, { x: -94 - Math.floor(i / 4) * 1.6, z: 9.5 + (i % 4) * 1.5, moving: true }))
    else if (scene === 'wagon' || scene === 'prologue') this.reaping.forEach((r, i) => Object.assign(r, { x: reapers[i]!.x, z: reapers[i]!.z, moving: false }))
  }

  private placeAba(s: LeavesState, dt: number, title: boolean, boat: THREE.Object3D) {
    const p = s.player, { battle: { fight }, scene } = s, speed = Math.hypot(p.vx, p.vz), on = isOn(fight), { person, shade } = this.cast.get('aba'), battle = scene === 'field' || (scene === 'soldiers' && s.part !== 'won')
    const lost = s.brothers.filter(b => b.at === 'lost').length, father = scene === 'father', leads = scene === 'leaves'
    this.armed.update(fight, battle, false, dt)
    this.picked.forEach((leaf, i) => { leaf.visible = leads && !s.given && s.picked.filter(Boolean).length > i })
    this.pot.visible = leads && s.given && s.gold === null
    this.rolled.forEach(({ aba }, i) => { aba.visible = father && !s.done && s.flags.includes(BROTHERS[i]!) })
    this.gajas.aba.visible = father && !s.done && !lost
    this.ring.visible = battle && !title
    this.ring.position.set(p.x, heightAt(p.x, p.z) + 0.05, p.z)
    const poles = father && !s.done && s.flags.length > 0
    person.spear = poles
    person.grip = poles ? 'staff' : leads && ((s.picked.some(Boolean) && !s.given) || this.pot.visible) ? 'pot' : null
    if (scene === 'epilogue') { this.aboard('aba', boat, -0.75, false, dt); return }
    const fights = Armed.pose(fight, on, speed), points: readonly [Pose, number] | null = this.shows > 0 && fight.stance === 'free' && speed < 2.6 ? ['point', 0] : null
    this.cast.place('aba', { x: p.x, z: p.z, heading: p.heading, moving: fights || points ? false : speed > 0.3 }, dt, { visible: !title, act: points ?? fights ?? undefined, turns: fights ? 18 : undefined })
    shade.visible = !title
  }

  /** In the boat. `far`: at the other end of it, and she looks away. */
  private aboard(name: 'aba' | 'pali', boat: THREE.Object3D, along: number, away: boolean, dt: number) {
    const at = boat.localToWorld(new THREE.Vector3(0, 0.16, along)), { shade } = this.cast.get(name)
    this.cast.place(name, still(at, boat.rotation.y + (away || along < 0 ? 0 : Math.PI)), dt, { visible: true, still: 'sit', floor: at.y, turns: 99 })
    shade.visible = false
  }

  private placePali(s: LeavesState, dt: number, title: boolean, boat: THREE.Object3D) {
    const { scene, player: p, brothers } = s, saved = brothers.filter(b => b.at === 'saved').length, river = scene === 'river' || scene === 'epilogue', { person } = this.cast.get('pali')
    const leaf = !river ? -1 : saved === BROTHERS.length ? 2 : saved ? 1 : scene === 'river' ? 0 : -1
    this.leaves.forEach((l, i) => { l.visible = i === leaf })
    person.grip = leaf >= 0 ? 'pot' : null
    if (scene === 'epilogue') { this.aboard('pali', boat, saved ? 0.85 : 1.7, !saved, dt); return }
    // She waits beside the river, and turns round when he comes.
    this.cast.place('pali', s.pali, dt, { visible: scene !== 'soldiers', still: scene === 'flags' ? 'sit' : 'stand', lookAt: scene === 'flags' || title || (river && !s.met) ? undefined : scene === 'leaves' && s.gold !== null && s.gold < 13 ? GROUPS[0] : p, turns: 3 })
  }

  private placeOthers(s: LeavesState, dt: number, title: boolean) {
    const { scene, player: p, hunt } = s, { cast } = this, fight = scene === 'field' || scene === 'soldiers', there = scene === 'field' && hunt.time > 0
    this.iron.visible = fight
    const act = there ? spar(0, 1) : fight && !s.canda.moving && scene === 'field' ? (['ready', 0] as const) : undefined
    cast.place('canda', s.canda, dt, { visible: !title && scene !== 'epilogue', still: scene === 'flags' ? 'sit' : 'stand', act, lookAt: fight ? undefined : p })

    const father = scene === 'father', { siva } = { siva: cast.get('siva').person }
    this.rolled.forEach(({ siva }, i) => { siva.visible = s.done && s.flags.includes(BROTHERS[i]!) })
    this.gajas.siva.visible = s.done && !s.flags.length
    siva.spear = s.flags.length > 0
    siva.grip = s.done && s.flags.length ? 'staff' : null
    cast.place('siva', s.father, dt, { visible: father, lookAt: s.done ? undefined : p })

    for (const name of BROTHERS) {
      const b = s.brothers.find(o => o.name === name)
      cast.place(name, b ?? still(WAGON, 0), dt, { visible: !title && (scene === 'field' || father) && b?.at === 'saved', lookAt: father && !s.done ? s.father : undefined })
    }
  }

  private placeMen(s: LeavesState, dt: number, title: boolean) {
    const { scene, battle, player: p } = s, mine = ownMen(battle), fights = scene === 'field' || (scene === 'soldiers' && s.part !== 'won'), sits = scene === 'leaves' || scene === 'flags'
    const tired = battle.fight.men.filter(m => m.mode === 'open')
    const close = (m: Point) => tired.some(o => distance(o.x, o.z, m.x, m.z) < 2.3)
    const eats = (group: number, seat: number): readonly [Pose, number] => ['eat', s.fed[group] && goldOf(s.gold, group) * 2.2 <= seat * 0.2 ? 1 : 0]
    const sitting = (m: OwnMan, act: readonly [Pose, number]): Duty => ({ visible: true, armed: m.moving, act: m.moving ? undefined : act })
    // Those of his own men who sit in a group have every second seat in it.
    const duty = (m: OwnMan, i: number): Duty => {
      if (fights) return dutyOf(m, battle.order, true, battle.order === 'follow' && close(m))
      if (scene === 'leaves') return sitting(m, eats(i % GROUPS.length, Math.floor(i / GROUPS.length) * 2))
      if (scene === 'flags') return sitting(m, ['sit', 0])
      return { visible: true, armed: true }
    }
    const rest = title || !sits ? [] : scene === 'flags' ? this.rest.slice(mine.length, AT_FIRES) : this.seated(mine.length, p, dt)
    const inBattle = fights || s.part === 'won' ? battle.own : mine
    this.ranks.update(title || scene === 'epilogue' ? [] : [...inBattle, ...rest], dt, (m, i) => {
      if (!m.name.startsWith('other')) return duty(m, i)
      const seat = others.indexOf(m.name)
      return sitting(m, scene === 'flags' ? ['sit', 0] : eats(Math.floor(seat / SEATS), seat % SEATS))
    })
  }

  /** The rest of each group. They walk to the seats that are still free. */
  private seated(mine: number, _: Point, dt: number): OwnMan[] {
    const taken = new Set(Array.from({ length: mine }, (_, i) => (i % GROUPS.length) * SEATS + Math.floor(i / GROUPS.length) * 2))
    return this.rest.filter((m, i) => {
      if (taken.has(i)) return false
      const to = seatAt(Math.floor(i / SEATS), i % SEATS, 1.7)
      if (walk(m, to, distance(m.x, m.z, to.x, to.z) > 6 ? 4.4 : 2.2, dt)) m.heading = to.heading
      else pushOut(m, 0.3, placeOn('first').obstacles)
      return true
    })
  }

  private placeReapers(s: LeavesState, dt: number, title: boolean) {
    const run = s.said.includes('reaper.run') || s.named, day = s.scene === 'prologue' || s.scene === 'wagon'
    this.reaping.forEach((r, i) => {
      const { cuts } = reapers[i]!
      if (day && run && !title) { walk(r, r.x < BANYAN.x + 4 && r.z > 12 ? { x: r.x + 12, z: 10 } : RUN_TO, 5 + (i % 3) * 0.4, dt); pushOut(r, 0.3, placeOn('first').obstacles) }
      this.reapers.place(String(i), r, dt, { visible: day && distance(r.x, r.z, RUN_TO.x, RUN_TO.z) > 2, still: cuts ? 'reap' : 'stand', lookAt: cuts ? undefined : WAGON })
    })
  }
}

/** For the crowd on the slopes: how many of them eat from gold. */
export const goldFar = (s: LeavesState) => Math.min(1, Math.max(0, ((s.gold ?? 0) - 2) / 9))
