/** The pasture between the village and the herdsmen's camp, and everybody in Chapter 2. */
import * as THREE from 'three'
import type { GameEvent } from '../../sim/chapter'
import { type HerdsmenScene, type HerdsmenState, trackToRead } from '../../sim/herdsmen/rules'
import { CAMP, heightAt, herdsmenWorld, inTallGrass } from '../../sim/herdsmen/world'
import type { Shot } from '../camera'
import type { Atmosphere, Scenery } from '../scenery'
import { type Mood, type MoodColours, moods } from '../sky'
import { GrassFrame, TallGrass } from './grass'
import { makePastureGround } from './ground'
import { makePlants } from './plants'
import { DeerTracks, makeFireplace, makeFluteOnGround, makeShelter, makeSigns, makeSplitRock, makeStaffsOnGround, makeVillage, makeWater, Smoke } from './props'

const moodOf: Record<HerdsmenScene, Mood> = {
  prologue: moods.morning, herd: moods.morning, tracks: moods.morning, deer: moods.morning, fire: moods.noon, choice: moods.noon,
  flute: moods.alarm, wayHome: moods.alarm, cattle: moods.dusk, epilogue: moods.dusk,
}

export class HerdsmenScenery implements Scenery<HerdsmenState> {
  readonly group = new THREE.Group()
  readonly world = herdsmenWorld
  private readonly water = makeWater()
  private readonly grass: TallGrass
  private readonly frame = new GrassFrame()
  private readonly tracks = new DeerTracks()
  private readonly fire = makeFireplace()
  private readonly smoke = new Smoke(5)
  private readonly staffs = makeStaffsOnGround()
  private readonly flute = makeFluteOnGround()
  private rippleWait = 0
  private hidden = 0
  private dt = 0
  private movers: { x: number; z: number; moving: boolean }[] = []

  constructor(rich: boolean) {
    this.grass = new TallGrass(rich ? 4.2 : 2)
    this.smoke.group.position.copy(this.fire.group.position)
    this.group.add(
      makePastureGround(), makePlants(rich), this.grass.group, this.frame.group, makeSplitRock(), makeVillage(), makeShelter(), makeSigns(),
      this.tracks.group, this.fire.group, this.smoke.group, this.staffs, this.flute, this.water.mesh)
  }

  mood(s: HerdsmenState) { return moodOf[s.scene] }

  shot(s: HerdsmenState): Shot {
    // Low in the grass, the eye stays just above the blades, so that he can watch the men.
    return s.low ? { eye: 1.05, far: 3.7, under: false } : { eye: 1.25, far: 4.7, under: false }
  }

  orbit(camera: THREE.Camera, seconds: number) {
    const a = 2.2 + seconds * 0.018, x = 34 + Math.cos(a) * 24, z = 4 + Math.sin(a) * 17
    camera.position.set(x, heightAt(x, z) + 5.2, z)
    camera.lookAt(CAMP.x - 6, 1.6, CAMP.z)
  }

  react(_event: GameEvent, _state: HerdsmenState) { /* nothing yet */ }

  update(s: HerdsmenState, dt: number, title: boolean, mood: MoodColours) {
    const p = s.player, over = s.scene === 'cattle' || s.scene === 'epilogue'
    this.tracks.update(s.scene === 'tracks' || s.scene === 'deer' ? Math.min(s.deer.rest, 2) : null, trackToRead(s))
    // Sena carried the fire to the camp only if nobody reached him.
    const lit = over && s.sena.with === 'lost'
    this.fire.burnt.visible = this.smoke.group.visible = lit
    this.fire.fresh.visible = !lit
    this.smoke.update(mood)
    this.staffs.visible = over
    this.flute.visible = over && !s.ownFlute

    this.rippleWait -= dt
    if (!title && heightAt(p.x, p.z) < -0.03 && Math.hypot(p.vx, p.vz) > 0.4 && this.rippleWait < 0) { this.water.ripple(p.x, p.z, 0.75); this.rippleWait = 0.42 }
    this.hidden = !title && s.low && inTallGrass(p.x, p.z) ? 1 : 0
    this.dt = dt
    this.movers = title ? [] : [{ x: p.x, z: p.z, moving: Math.hypot(p.vx, p.vz) > 0.3 }]
  }

  light(_s: HerdsmenState, { mood, fog, camera }: Atmosphere) {
    this.water.light(mood, fog)
    this.grass.update(camera.position, this.movers)
    this.frame.update(camera, this.hidden, mood, this.dt)
  }
}
