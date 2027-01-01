/** From Pandula's yard to Mount Kasa: everything in Chapter 3. */
import * as THREE from 'three'
import { DRAW, isOn } from '../../sim/fight'
import { GROWN, isUnderWater } from '../../sim/player'
import { dayOf, type TeacherMoment, type TeacherScene, type TeacherState, trackToRead } from '../../sim/teacher/rules'
import { CHUTI, FIRES, heightAt, inTallGrass, TALL_GRASS, teacherWorld, TRACKS } from '../../sim/teacher/world'
import type { GameEvent } from '../../sim/chapter'
import type { Point } from '../../sim/world'
import type { Shot } from '../camera'
import { NoiseRing, Tracks } from '../marks'
import { clock } from '../paint'
import type { Atmosphere, Scenery } from '../scenery'
import { between, type Mood, type MoodColours, moods } from '../sky'
import { GrassFrame, TallGrass } from '../tall-grass'
import { distance, distanceTo, lerp, smoothstep } from '../util'
import { makeRoadGround } from './ground'
import { People } from './people'
import { makePlants } from './plants'
import { Fields, makeCampFires, makeFarFires, makeMountKasa, makeTankWater, makeYard, Pots, RiceVillage, smallPrints, Torches, Villages } from './props'

const moodOf: Record<TeacherScene, Mood> = {
  prologue: moods.morning, name: moods.morning, sword: moods.noon, bow: moods.late, road: moods.late, mountain: moods.torches, fires: moods.night, epilogue: moods.night,
}

type Lens = Shot & { side: number }
/** While he plays: past him, to the fires of all who have come. */
const UP_THE_MOUNTAIN = { yaw: 2.35, pitch: -0.05 }

export class TeacherScenery implements Scenery<TeacherState> {
  readonly group = new THREE.Group()
  readonly world = teacherWorld
  readonly longBlinks = true
  private readonly water = makeTankWater()
  private readonly fields: Fields
  private readonly pots = new Pots()
  private readonly villages = new Villages()
  private readonly rice = new RiceVillage()
  private readonly tracks = new Tracks(heightAt, [{ tracks: TRACKS, end: CHUTI }], smallPrints(), 1.05)
  private readonly mountain = makeMountKasa()
  private readonly farFires = makeFarFires()
  private readonly torches = new Torches()
  private readonly campFires = makeCampFires()
  private readonly grass: TallGrass
  private readonly frame = new GrassFrame()
  private readonly ring = new NoiseRing(heightAt)
  /** The camera comes closer and goes back without a jump. */
  private readonly lens: Lens = { eye: 1.4, far: 4.9, side: 0, under: false }
  private readonly fireColour = new THREE.Color(0xffa04e)
  private readonly underColour = new THREE.Color(0x2a6f68)
  private readonly people = new People()
  private hidden = 0
  private dt = 0
  private rippleWait = 0
  private wasUnder = false
  private jump = true

  constructor(rich: boolean) {
    this.fields = new Fields(rich)
    this.grass = new TallGrass({ world: teacherWorld, patches: TALL_GRASS, isTrodden: (x, z) => TRACKS.some(t => distanceTo(x, z, t) < 0.8) || distanceTo(x, z, CHUTI) < 1.2 }, rich ? 3.6 : 1.7)
    this.group.add(
      makeRoadGround(rich), makePlants(rich), makeYard(), this.mountain.mesh, this.grass.group, this.frame.group, this.pots.group, this.villages.group, this.rice.group,
      this.tracks.group, this.fields.group, this.water.mesh, this.farFires.mesh, this.torches.group, this.campFires.group, this.people.group, this.ring.mesh)
  }

  mood(s: TeacherState) {
    if (s.scene !== 'road') return moodOf[s.scene]
    const gone = 1 - s.day / dayOf(s)
    return gone < 0.45 ? between(moods.noon, moods.late, 0.35 + gone / 0.45 * 0.65) : between(moods.late, moods.sunset, (gone - 0.45) / 0.55)
  }

  shot(): Shot { return this.lens }

  private lensFor(s: TeacherState): Lens {
    const { player: p, fight } = s, shot = (eye: number, far: number, side = 0, under = false) => ({ eye, far, side, under })
    if (isUnderWater(p, GROWN)) return shot(0.95, 3.6, 0, true)
    if (p.place === 'water') return shot(0.9, 4.8)
    // Past his shoulder, so that he does not stand in front of what he aims at.
    if (fight.stance === 'draw') return shot(1.6, lerp(3.2, 2.5, Math.min(1, fight.time / DRAW)), 0.62)
    if (s.tune !== null) return { ...shot(0.95, 5.2), look: UP_THE_MOUNTAIN }
    if (isOn(fight)) return shot(1.75, 5.5, 0.8)
    return s.low ? shot(1.25, 4) : shot(1.5, 5)
  }

  orbit(camera: THREE.Camera, seconds: number) {
    const a = seconds * 0.03, x = -6 + Math.sin(a) * 17, z = 9 + Math.cos(a) * 7
    camera.position.set(x, heightAt(x, z) + 6.5, z)
    camera.lookAt(x + 60, 7, z - 9 + Math.sin(a * 0.7) * 6)
  }

  react(event: GameEvent, s: TeacherState) {
    if (event.type === 'scene' || event.type === 'retry' || event.type === 'blink') this.jump = true
    if (event.type !== 'moment') return
    this.people.react(event.name as TeacherMoment, s)
    if (event.name === 'stone') this.water.ripple(s.player.x, s.player.z, 1.4)
  }

  update(s: TeacherState, dt: number, title: boolean, mood: MoodColours) {
    this.dt = dt
    const p = s.player, moving = Math.hypot(p.vx, p.vz) > 0.3, under = isUnderWater(p, GROWN), late = s.scene === 'fires' || s.scene === 'epilogue'
    const goal = this.lensFor(s), blend = this.jump ? 1 : 1 - Math.exp(-dt * 5)
    for (const key of ['eye', 'far', 'side'] as const) this.lens[key] = lerp(this.lens[key], goal[key], blend)
    this.lens.under = goal.under
    this.lens.look = goal.look

    this.fields.update(s.stones, s.helped.includes('tank'), dt, this.jump)
    this.pots.update(s.scene === 'bow' ? s.fight.pots : [], ['road', 'mountain', 'fires', 'epilogue'].includes(s.scene))
    this.villages.update(mood, village => (late || s.scene === 'mountain') && s.helped.includes(village))
    this.rice.update(s.helped.includes('rice'))
    const next = trackToRead(s)
    this.tracks.update(0, next && distanceTo(p.x, p.z, next) < 14 ? next : null)
    this.farFires.update(title ? 0 : late ? 1 : s.scene === 'mountain' ? 0.35 : s.scene === 'road' ? Math.max(0, 0.2 - s.day / dayOf(s)) : 0)
    this.torches.update(s.scene === 'mountain')
    this.campFires.update(late, mood)

    const men = s.fight.men.filter(m => m.mode !== 'gone' && distance(m.x, m.z, p.x, p.z) < 26)
    this.ring.update(p, s.noise, !title && s.scene === 'road' && men.some(m => m.mode === 'calm'), men.some(m => m.heard && m.mode === 'calm'), dt)
    this.people.update(s, dt, title)
    this.hidden = !title && s.low && inTallGrass(p.x, p.z) ? 1 : 0

    this.rippleWait -= dt
    if (!title && !under && moving && heightAt(p.x, p.z) < -0.03 && this.rippleWait < 0) { this.water.ripple(p.x, p.z, 0.8); this.rippleWait = 0.42 }
    if (!title && under !== this.wasUnder) this.water.ripple(p.x, p.z, 1.6)
    this.wasUnder = under
    this.jump = false
  }

  light(s: TeacherState, { mood, fog, sky, sun, camera }: Atmosphere) {
    if (camera.position.y < 0) {
      fog.color.copy(this.underColour).lerp(mood.deep, 0.3)
      fog.near = 0.5; fog.far = 15
      sky.visible = false
    } else if (mood.stars > 0.5) { fog.near = 45; fog.far = 210 }
    if (mood.stars > 0.5) this.warm(s.player, sun)
    this.mountain.mesh.visible = camera.position.y > 0
    this.mountain.light(mood, fog)
    this.water.light(mood, fog)
    this.fields.water.light(mood, fog)
    this.grass.update(camera.position, this.people.movers)
    this.frame.update(camera, this.hidden, mood, this.dt)
  }

  /** Beside a camp fire, the light on people comes from there and not from the moon. */
  private warm(p: Point, sun: THREE.DirectionalLight) {
    const fire = FIRES.reduce((a, b) => (distanceTo(p.x, p.z, a) < distanceTo(p.x, p.z, b) ? a : b)), near = 0.8 * smoothstep(11, 4, distanceTo(p.x, p.z, fire))
    if (near <= 0) return
    const from = new THREE.Vector3(fire.x - p.x, 0, fire.z - p.z)
    from.setLength(Math.max(0.001, 26 * Math.min(1, from.length()))).setY(17)
    sun.color.lerp(this.fireColour, near)
    sun.intensity = lerp(sun.intensity, 1.9 + 0.12 * Math.sin(clock.value * 11), near)
    sun.position.sub(sun.target.position).lerp(from, near).add(sun.target.position)
  }
}
