/** Everybody in Chapter 3. */
import * as THREE from 'three'
import { type FightMoment, isFighting, isOn } from '../../sim/fight'
import { isUnderWater } from '../../sim/player'
import { friendAtFire, GROWN, type TeacherMoment, type TeacherState } from '../../sim/teacher/rules'
import { FIRES, GATE, heightAt, HOUSES, PANDULA, SPEAKERS, type Village } from '../../sim/teacher/world'
import type { Point } from '../../sim/world'
import { Armed } from '../armed'
import { Cast } from '../cast'
import { Fighters, friendsPose } from '../fighters'
import { inFist, makeBow, makeFlute, makeStaff, makeSword } from '../gear'
import { Hounds } from '../hounds'
import { atSixteen, captain, children, men } from '../looks'
import type { Look } from '../people'
import { distance } from '../util'
import { seats } from './props'

const looks = {
  aba: atSixteen(children.aba),
  sumana: atSixteen(children.sumana), deva: atSixteen(children.deva), vela: atSixteen(children.vela), nanda: atSixteen(children.nanda),
  pandula: { height: 1.66, cloth: 0xf4ecd6, trim: 0xb98a2f, hair: 'long', greyHair: true, beard: true, skin: 0x8a5a38, shawl: 0xe6c36a },
  canda: { height: 1.76, cloth: 0x4c7f86, trim: 0xf0dcae, hair: 'knot', skin: 0x87522f, shawl: 0xf0dcae },
  uttara: { height: 1.72, cloth: 0x2f8f83, trim: 0xf0dcae, hair: 'short', beard: true, skin: 0x6f3f24 },
  gutta: { height: 1.75, cloth: 0x4f6b34, trim: 0xd9a24a, hair: 'long', beard: true, skin: 0x7a4527 },
  bharana: { height: 1.7, cloth: 0xd9942e, trim: 0xf3e2b8, hair: 'short', skin: 0x653722 },
  chuti: { height: 1.0, child: true, cloth: 0xe28a5a, trim: 0xf3e2b8, hair: 'long', skin: 0x7a4527 },
} satisfies Record<string, Look>
type Name = keyof typeof looks

/** People who live in the villages. Two for each, beside their houses. */
const villagers = {
  tank0: { height: 1.56, robe: true, cloth: 0xc9674a, trim: 0xf3e2b8, hair: 'knot', skin: 0x7d4a2a }, tank1: { height: 1.6, cloth: 0xe9dcc0, trim: 0x2f8f83, hair: 'short', greyHair: true, skin: 0x5f3520 },
  forest0: { height: 1.55, robe: true, cloth: 0x7a5a8a, trim: 0xe0bd7c, hair: 'long', skin: 0x87522f }, forest1: { height: 1.2, child: true, cloth: 0xd9a24a, trim: 0x4f7d3a, hair: 'short', skin: 0x7a4527 },
  rice0: { height: 1.58, robe: true, cloth: 0xe8b84a, trim: 0xa8321f, hair: 'knot', skin: 0x6f3d23 }, rice1: { height: 1.12, child: true, cloth: 0x7e96a8, trim: 0xf3e2b8, hair: 'knot', skin: 0x8a5230 },
} satisfies Record<string, Look>

/** Those who came for the money, or for his name. */
const company: readonly Look[] = [
  { height: 1.74, cloth: 0xb9543a, trim: 0xf0c66a, hair: 'knot', beard: true, skin: 0x7c4829 }, { height: 1.68, cloth: 0xe9dcc0, trim: 0x7a3a1c, hair: 'short', skin: 0x6b3b22 }, { height: 1.78, cloth: 0x5f7f5a, trim: 0xe0bd7c, hair: 'long', skin: 0x8c5633 },
  { height: 1.7, cloth: 0xc98a45, trim: 0x5b2a1a, hair: 'short', beard: true, skin: 0x653722 }, { height: 1.73, cloth: 0x7a86a0, trim: 0xf3e2b8, hair: 'knot', skin: 0x94603c }, { height: 1.66, cloth: 0xa8442f, trim: 0xf0dcae, hair: 'long', skin: 0x7a4527 },
]
/** Which seat each of them has: the fire, the log, and the side of the log. The first log of the first fire belongs to the friend from the pond. */
const COMPANY_SITS: readonly (readonly [fire: number, log: number, side: number])[] = [[0, 1, -1], [0, 1, 1], [0, 2, 0], [1, 0, 1], [1, 1, 0], [1, 2, -1]]

/** The leader in the rice village wears a cloth like the captain's, in another colour. */
const leader: Look = { ...captain, height: 1.77, cloth: 0x6b4a1c, trim: 0xd8402a, shawl: 0x7d2a1a }
const BODIES: readonly (readonly [string, Look])[] = [['canda', looks.canda], ['captain', captain], ['leader', leader], ...Array.from({ length: 9 }, (_, i) => ['man', men[i % men.length]!] as const)]

const seat = (fire: number, log: number, side: number) => {
  const s = seats(fire)[log]!
  return { x: s.x + Math.cos(s.turn) * side * 0.42, z: s.z - Math.sin(s.turn) * side * 0.42, heading: s.turn + Math.PI, moving: false }
}
const still = ({ x, z }: Point, heading: number) => ({ x, z, heading, moving: false })

export class People {
  readonly group = new THREE.Group()
  /** Everybody who can push the grass aside. */
  movers: (Point & { moving: boolean })[] = []
  private readonly cast = new Cast<Name>(looks, heightAt)
  private readonly villagers = new Cast<keyof typeof villagers>(villagers, heightAt)
  private readonly company = new Cast<string>(Object.fromEntries(company.map((look, i) => [i, look])), heightAt)
  private readonly fighters = new Fighters(heightAt, BODIES)
  private readonly hounds = new Hounds(heightAt, 2, 10)
  private readonly armed: Armed
  private readonly iron = makeSword()
  private readonly flute = makeFlute()
  /** Of Uttara, Gutta and Bharana. */
  private readonly staffs: THREE.Object3D[]

  constructor() {
    const { cast } = this, person = (name: Name) => cast.get(name).person
    this.armed = new Armed(person('aba'), looks.aba.height)
    this.flute.position.set(-0.17, 0.07, 0.16); this.flute.rotation.set(0, -0.12, 0.1)
    person('aba').hold(this.flute, 'head')
    person('canda').arm(this.iron)
    this.staffs = (['uttara', 'gutta', 'bharana'] as const).map(name => { const staff = inFist(makeStaff(), looks[name].height); person(name).arm(staff); person(name).spear = true; return staff })
    const bow = makeBow()
    bow.position.set(0, 0.1, -0.2)
    person('gutta').hold(bow, 'chest')
    this.group.add(cast.group, this.villagers.group, this.company.group, this.fighters.group, this.hounds.group)
  }

  react(moment: TeacherMoment, s: TeacherState) { this.fighters.react(moment as FightMoment, s.player) }

  update(s: TeacherState, dt: number, title: boolean) {
    this.placeAba(s, dt, title)
    this.fighters.update(s.fight, m => (m.band === 'canda' ? 'canda' : m.yields ? 'captain' : m.leader ? 'leader' : 'man'), dt)
    this.hounds.update(s.fight.men, m => m.mode === 'gone', s.player, dt, isFighting)
    this.placeFriends(s, dt, title)
    this.placeVillagers(s, dt)
    this.placeCompany(s, dt, title)
    const near = ({ x, z }: Point) => distance(x, z, s.player.x, s.player.z) < 30
    this.movers = [...(title ? [] : [{ x: s.player.x, z: s.player.z, moving: Math.hypot(s.player.vx, s.player.vz) > 0.3 }]), ...(s.chuti.with === 'aba' ? [s.chuti] : []), ...s.fight.men.filter(m => m.mode !== 'gone' && near(m))]
  }

  private placeAba(s: TeacherState, dt: number, title: boolean) {
    const p = s.player, { fight } = s, speed = Math.hypot(p.vx, p.vz), on = isOn(fight), a = this.cast.get('aba'), plays = s.tune !== null
    this.flute.visible = plays
    this.armed.update(fight, on || s.scene === 'sword' || s.scene === 'mountain', s.scene === 'sword', dt)
    const fights = p.place === 'land' ? Armed.pose(fight, on, speed) : null
    if (p.place === 'water') {
      const under = isUnderWater(p, GROWN), sinks = !under && p.y < GROWN.floatY - 0.1
      a.person.group.visible = !title
      a.shade.visible = false
      a.person.group.position.set(p.x, p.y, p.z)
      a.person.group.rotation.y = p.heading
      a.person.animate(under || sinks ? 'dive' : speed > 0.35 ? 'swim' : 'float', dt, speed, under && speed < 0.5 ? 0.6 : 0)
      return
    }
    const at = { x: p.x, z: p.z, heading: plays ? Math.atan2(FIRES[2]!.x - p.x, FIRES[2]!.z - p.z) : p.heading, moving: fights ? false : speed > 0.3 }
    this.cast.place('aba', at, dt, { visible: !title, still: plays ? 'flute' : s.low ? 'crouch' : 'stand', moving: s.low ? 'low' : undefined, act: fights ?? undefined, turns: fights ? 18 : undefined })
  }

  private placeFriends(s: TeacherState, dt: number, title: boolean) {
    const { cast } = this, p = s.player, { scene, fight } = s, yard = ['prologue', 'name', 'sword', 'bow'].includes(scene), fires = scene === 'fires' || scene === 'epilogue', on = isOn(fight)

    // He sits on his mat. When Aba leaves, he comes to the gate.
    const bids = scene === 'road' && p.x < GATE.x + 45
    cast.place('pandula', bids ? still({ x: GATE.x - 3.4, z: GATE.z - 2.6 }, 0.6) : still(PANDULA, 1.6), dt, { visible: yard || bids, still: bids ? 'stand' : 'sit', lookAt: bids ? p : undefined })

    // Canda: beside his father, on his way to the mountain, in the last fight, and at a fire. In the ring he is one of the fighters.
    const helper = (name: string) => (scene === 'mountain' ? fight.friends.find(f => f.name === name) : undefined), canda = helper('canda')
    this.iron.visible = scene === 'mountain'
    if (canda) cast.place('canda', canda, dt, { visible: true, act: friendsPose(canda, on), lookAt: on ? undefined : p })
    else cast.place('canda', s.canda, dt, { visible: !title && scene !== 'sword' && scene !== 'mountain', lookAt: p })

    // Those who speak for the villages come to the mountain if he helped them.
    const speaks = { uttara: 'tank', gutta: 'forest', bharana: 'rice' } as const satisfies Partial<Record<Name, Village>>
    ;(['uttara', 'gutta', 'bharana'] as const).forEach((name, i) => {
      const village = speaks[name], helped = s.helped.includes(village), fights = helper(name)
      if (fights) { this.staffs[i]!.visible = true; this.cast.get(name).person.grip = on ? null : 'staff'; cast.place(name, fights, dt, { visible: true, act: friendsPose(fights, on), lookAt: on ? undefined : p }); return }
      this.cast.get(name).person.grip = fires || helped ? null : 'staff'
      this.staffs[i]!.visible = !fires
      // At night they sit round his fire and listen.
      cast.place(name, fires ? seat(2, i, 0) : still(SPEAKERS[village], 0), dt, { visible: fires ? helped : scene !== 'mountain', still: fires ? 'sit' : helped ? 'wave' : 'stand', lookAt: fires ? undefined : p })
    })

    const { chuti } = s, hides = chuti.with === 'aba' && on
    cast.place('chuti', chuti.with === 'home' ? still({ x: SPEAKERS.forest.x + 1, z: SPEAKERS.forest.z + 0.4 }, 0) : chuti, dt, {
      visible: !fires && scene !== 'mountain', still: chuti.with === 'home' ? 'play' : chuti.with === 'aba' && !hides ? (s.low ? 'crouch' : 'stand') : 'crouch', moving: s.low ? 'low' : undefined, lookAt: chuti.with === 'lost' ? undefined : p,
    })

    const friend = friendAtFire(s)
    for (const name of ['sumana', 'deva', 'vela', 'nanda'] as const) cast.place(name, seat(0, 0, 0), dt, { visible: fires && name === friend, still: 'sit' })
  }

  private placeVillagers(s: TeacherState, dt: number) {
    const day = s.scene !== 'mountain' && s.scene !== 'fires' && s.scene !== 'epilogue'
    for (const village of ['tank', 'forest', 'rice'] as const) {
      const homes = HOUSES.filter(h => h.village === village), helped = s.helped.includes(village)
      ;([0, 1] as const).forEach(i => {
        const h = homes[i]!, out = 3.1, side = i ? 0.8 : -0.7
        this.villagers.place(`${village}${i}`, still({ x: h.x + Math.sin(h.turn) * out + Math.cos(h.turn) * side, z: h.z + Math.cos(h.turn) * out - Math.sin(h.turn) * side }, h.turn), dt, { visible: day, still: helped ? (i ? 'play' : 'wave') : i ? 'sit' : 'stand', lookAt: s.player })
      })
    }
  }

  private placeCompany(s: TeacherState, dt: number, title: boolean) {
    const fires = !title && (s.scene === 'fires' || s.scene === 'epilogue')
    COMPANY_SITS.forEach(([fire, log, side], i) => this.company.place(String(i), seat(fire, log, side), dt, { visible: fires, still: 'sit' }))
  }
}
