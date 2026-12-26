/** The pond at Dvaramandalaka, and everybody in Chapter 1. */
import * as THREE from 'three'
import type { GameEvent } from '../../sim/chapter'
import { isUnderWater } from '../../sim/player'
import { BOY, type PondScene, type PondState } from '../../sim/pond/rules'
import { CLOTH_STONE, CRACK_HEADING, heightAt, HOUSE, LIGHT_PATH, LOG, OPENING, pondWorld, TREE } from '../../sim/pond/world'
import type { Shot } from '../camera'
import { Cast } from '../cast'
import { clock, pigment } from '../paint'
import type { Look } from '../people'
import { makeCloth, makeLight } from '../props'
import type { Atmosphere, Scenery } from '../scenery'
import { type Mood, type MoodColours, moods } from '../sky'
import { distance, lerp } from '../util'
import { makeGround } from './ground'
import { makePlants } from './plants'
import { clothStoneTop, Fish, friendClothSpot, HollowInside, makeClothStone, makeHollowTree, makeLog, makePods, makeVillage } from './props'
import { Water } from './water'

const ABA = { cloth: 0xf0dcae, trim: 0xb2321f, shawl: 0xc23b22 }
const MAN: Look = { height: 1.74, cloth: 0x35324f, trim: 0xa8321f, hair: 'knot', beard: true, sword: true, skin: 0x7c4829 }
const looks = {
  aba: { height: 1.16, child: true, cloth: ABA.cloth, trim: ABA.trim, hair: 'knot', shawl: ABA.shawl },
  sumana: { height: 1.2, child: true, cloth: 0xd98a2b, trim: 0x7a3a1c, hair: 'short', skin: 0x7a4527 },
  deva: { height: 1.1, child: true, cloth: 0x5d8f6b, trim: 0xf0dcae, hair: 'knot', skin: 0x9a5f3a },
  vela: { height: 1.24, child: true, cloth: 0xb9543a, trim: 0xf0c66a, hair: 'short', skin: 0x6f3d23 },
  nanda: { height: 1.05, child: true, cloth: 0x7e96a8, trim: 0xf0dcae, hair: 'long', skin: 0x8a5230 },
  sena: { height: 1.17, child: true, cloth: 0xe5c04f, trim: 0x8a2c1c, hair: 'short' },
  father: { height: 1.68, cloth: 0xefe0bd, trim: 0x9a5a2c, hair: 'long', greyHair: true, beard: true, skin: 0x7a4527, shawl: 0xc98a45 },
  man0: { height: 1.8, cloth: 0x6d1b16, trim: pigment.gold, hair: 'knot', beard: true, sword: true, shawl: 0x2c2a44, skin: 0x74412a },
  man1: MAN, man2: MAN, man3: MAN,
} satisfies Record<string, Look>
const moodOf: Record<PondScene, Mood> = {
  prologue: moods.morning, morning: moods.morning, diving: moods.morning, lights: moods.morning,
  warning: moods.alarm, search: moods.alarm, silence: moods.dusk, epilogue: moods.dusk,
}

export class PondScenery implements Scenery<PondState> {
  readonly group = new THREE.Group()
  readonly world = pondWorld
  private readonly water = new Water()
  private readonly fish = new Fish()
  private readonly tree: THREE.Group
  private readonly inside = new HollowInside()
  private readonly pods = makePods()
  private readonly lights = [makeLight(pigment.gold), makeLight(pigment.blue)]
  private readonly cloths: THREE.Object3D[]
  private readonly ownCloth = makeCloth(ABA.shawl)
  private readonly cast: Cast<keyof typeof looks>
  private rippleWait = 0
  private wasUnder = false
  private readonly underColour = new THREE.Color(0x1f6f6c)

  constructor(rich: boolean) {
    this.tree = makeHollowTree(true)
    this.cloths = [0xd98a2b, 0x5d8f6b, 0xb9543a, 0x7e96a8].map((colour, i) => {
      const cloth = makeCloth(colour)
      cloth.position.copy(friendClothSpot(i))
      cloth.rotation.y = i * 1.3
      return cloth
    })
    this.ownCloth.position.set(CLOTH_STONE.x, clothStoneTop() + 0.05, CLOTH_STONE.z)
    this.ownCloth.rotation.y = 0.5
    this.group.add(
      makeGround(), makePlants(rich), this.tree, makeLog(), this.inside.group, makeVillage(), makeClothStone(), this.ownCloth,
      ...this.cloths, ...this.pods, ...this.lights, this.fish.mesh, this.water.mesh)
    this.cast = new Cast(looks, heightAt)
    this.group.add(this.cast.group)
  }

  mood(s: PondState) { return moodOf[s.scene] }

  shot({ player: p }: PondState): Shot {
    if (isUnderWater(p, BOY)) return { eye: 0.75, far: 3.1, under: true }
    return p.place === 'water' ? { eye: 0.75, far: 4.3, under: false } : { eye: 1, far: 4.5, under: false }
  }

  orbit(camera: THREE.Camera, seconds: number) {
    const a = 0.5 + seconds * 0.022
    camera.position.set(Math.cos(a) * 21, 4.6, Math.sin(a) * 17)
    camera.position.y = Math.max(4.6, heightAt(camera.position.x, camera.position.z) + 2.5)
    camera.lookAt(TREE.x * 0.7, 2.2, TREE.z * 0.7)
  }

  react(event: GameEvent, { player: p }: PondState) {
    if (event.type === 'moment' && event.name === 'leave') this.water.ripple(p.x, p.z, 1.3)
  }

  update(s: PondState, dt: number, title: boolean, mood: MoodColours) {
    this.placePeople(s, dt, title)
    this.placeThings(s, dt, mood)
  }

  light(s: PondState, { mood: m, fog, sky, camera }: Atmosphere) {
    const w = this.water.uniforms, inTree = s.player.place === 'hollow'
    if (camera.position.y < 0) {
      fog.color.copy(this.underColour).lerp(m.deep, inTree ? 0.7 : 0.25)
      fog.near = 0.5; fog.far = inTree ? 7 : 17
      sky.visible = false
    }
    w.uShallow.value.copy(m.shallow); w.uDeep.value.copy(m.deep); w.uSky.value.copy(m.low).lerp(m.top, 0.25)
    w.uClear.value = inTree ? 0.42 : 0
    w.uFogColor.value.copy(fog.color); w.uFogNear.value = fog.near; w.uFogFar.value = fog.far
  }

  private placePeople(s: PondState, dt: number, title: boolean) {
    const p = s.player, under = isUnderWater(p, BOY), speed = Math.hypot(p.vx, p.vz)
    const aba = this.cast.get('aba')
    aba.person.group.visible = p.place !== 'hollow' && !title
    aba.person.wearsShawl = s.cloth === 'worn'
    aba.person.group.position.set(p.x, p.y, p.z)
    aba.person.group.rotation.y = p.heading
    const ground = heightAt(p.x, p.z)
    const sinking = p.place === 'water' && !under && p.y < -0.95
    aba.person.animate(p.place === 'water' ? (under || sinking ? 'dive' : speed > 0.35 ? 'swim' : 'float') : speed > 3.1 ? 'run' : speed > 0.25 ? 'walk' : 'stand', dt, speed, under && speed < 0.5 ? 0.6 : 0)
    aba.shade.visible = aba.person.group.visible && p.place === 'land'
    aba.shade.position.set(p.x, ground + 0.03, p.z)

    if (p.place !== 'hollow' && !title) {
      this.rippleWait -= dt
      const wading = ground < -0.03 && speed > 0.4
      if (!under && wading && this.rippleWait < 0) { this.water.ripple(p.x, p.z, 0.75); this.rippleWait = 0.42 }
      if (under !== this.wasUnder) this.water.ripple(p.x, p.z, 1.5)
      this.wasUnder = under
    }

    s.friends.forEach((f, i) => {
      const playing = f.mood === 'playing' && (s.scene === 'diving' || s.scene === 'lights' || s.scene === 'morning' || s.scene === 'prologue')
      // Once the search begins, the pond is empty. The game shows nothing more.
      const visible = f.mood === 'playing' ? s.scene !== 'search' && s.scene !== 'silence' && s.scene !== 'epilogue' : f.mood !== 'gone'
      this.cast.place(f.name, f, dt, { visible, still: playing ? (i % 2 ? 'play' : 'wave') : 'stand', lookAt: p })
      this.cloths[i]!.visible = f.mood === 'playing' && (s.scene !== 'silence' && s.scene !== 'epilogue')
    })
    this.cast.place('sena', s.sena, dt, { visible: true, still: s.scene === 'warning' && s.time < 7 ? 'wave' : 'stand', lookAt: p })
    this.cast.place('father', { x: HOUSE.door.x - 1.5, z: HOUSE.door.z + 0.6, heading: -2, moving: false }, dt, { visible: true, lookAt: p })
    const menHere = (s.scene === 'warning' && s.countdown < 17.5) || s.scene === 'search' || s.scene === 'silence'
    s.men.forEach((man, i) => {
      // The first one may be on the log, above the water.
      const onLog = i === 0 && TREE.x - 1.5 - man.x > -6.6 && distance(man.x, man.z, LOG.to.x, LOG.to.z) < 6.6
      this.cast.place(`man${i as 0 | 1 | 2 | 3}`, man, dt, { visible: menHere && distance(man.x, man.z, 57, -28) > 3, still: 'search', floor: onLog ? 0.86 : i === 0 ? 0 : -Infinity })
    })
  }

  private placeThings(s: PondState, dt: number, mood: MoodColours) {
    const t = clock.value, inTree = s.player.place === 'hollow'
    this.pods.forEach((pod, i) => {
      pod.visible = s.scene === 'diving' && s.cloth === 'ground' && !s.pods[i]
      pod.rotation.z = 0.12 * Math.sin(t * 1.4 + i * 2)
    })
    this.ownCloth.visible = s.cloth === 'ground'
    this.tree.visible = !inTree
    this.inside.group.visible = inTree
    if (inTree) {
      const phase = s.scene === 'search' ? s.search.phase : 'away'
      this.inside.update(dt, phase === 'look' ? 1 : phase === 'approach' ? 0.55 : 0, phase === 'look', mood.low)
    }
    const shown = s.scene === 'lights' || s.scene === 'warning' || s.scene === 'search'
    this.lights.forEach((light, i) => {
      light.visible = shown
      if (!shown) return
      const a = t * 1.1 + i * Math.PI, side = i ? 1 : -1
      const goal = new THREE.Vector3()
      if (inTree) {
        const dim = s.scene === 'search' && s.search.phase !== 'away' && s.search.phase !== 'counting' ? 0.45 : 1
        goal.set(TREE.x + Math.sin(CRACK_HEADING + side * 1.15) * 0.8, s.player.y + 1.05 + 0.08 * Math.sin(a * 1.3) - (dim < 1 ? 0.5 : 0), TREE.z + Math.cos(CRACK_HEADING + side * 1.15) * 0.8)
        light.scale.setScalar(lerp(light.scale.x, 0.36 * dim, 0.08))
      } else {
        const at = s.scene === 'lights' ? LIGHT_PATH[s.lightStep]! : OPENING
        goal.set(at.x + Math.cos(a) * 0.45, -1.5 + 0.22 * Math.sin(t * 1.7 + i * 2), at.z + Math.sin(a) * 0.45)
        light.scale.setScalar(lerp(light.scale.x, 1, 0.08))
      }
      if (light.position.distanceTo(goal) > 14) light.position.copy(goal)
      light.position.lerp(goal, 1 - Math.exp(-dt * 2.6))
    })
    this.fish.update()
  }
}
