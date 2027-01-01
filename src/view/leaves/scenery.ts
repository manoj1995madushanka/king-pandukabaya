/** The land of Girikandasiva: everything in Chapter 4. */
import * as THREE from 'three'
import type { GameEvent } from '../../sim/chapter'
import { DRAW } from '../../sim/fight'
import { BROTHERS, type Brother, plantedAt } from '../../sim/leaves/brothers'
import { GOLD_SECONDS, type LeavesScene, type LeavesState } from '../../sim/leaves/rules'
import { CAMP_FIRES, GROUPS, heightAt, isMud, isRipe, placeOn } from '../../sim/leaves/world'
import type { Point } from '../../sim/world'
import type { Shot } from '../camera'
import { clock } from '../paint'
import type { Atmosphere, Scenery } from '../scenery'
import { between, type Mood, type MoodColours, moods } from '../sky'
import { TallGrass } from '../tall-grass'
import { distanceTo, lerp, smoothstep } from '../util'
import { makeFallenFlag, makeFlag } from './flags'
import { makeHarvestGround, ripePatches } from './ground'
import { makePlants, makeStrawHeaps } from './plants'
import { Boats, BurningStraw, Camp, goldOf, Leaves, makeGinkanda, makeRiver, makeWatchHut, makeWetFields, Oxen, Veil, Wagon } from './props'

const evening = between(moods.torches, moods.night, 0.5), goldenHour = between(moods.late, moods.sunset, 0.6)
const moodOf: Record<LeavesScene, Mood> = {
  prologue: moods.harvest, wagon: moods.harvest, leaves: moods.late, soldiers: moods.harvest, flags: evening, field: moods.redMorning, father: between(moods.redMorning, moods.morning, 0.45), river: moods.mist, epilogue: moods.mist,
}

type Lens = Shot & { side: number }

export class LeavesScenery implements Scenery<LeavesState> {
  readonly group = new THREE.Group()
  readonly longBlinks = true
  /** The wagon stands somewhere else in the second half. */
  world = placeOn('first')
  private readonly mountain = makeGinkanda()
  private readonly river = makeRiver()
  private readonly wet = makeWetFields()
  private readonly rice: TallGrass
  private readonly wagon = new Wagon()
  private readonly oxen = new Oxen()
  private readonly leaves = new Leaves()
  private readonly camp = new Camp()
  private readonly straw = new BurningStraw()
  private readonly veil = new Veil()
  private readonly boats = new Boats()
  private readonly planted = BROTHERS.map(name => makeFlag(name))
  private readonly fallen = BROTHERS.map(name => makeFallenFlag(name))
  private readonly lens: Lens = { eye: 1.5, far: 5, side: 0, under: false }
  private readonly fireColour = new THREE.Color(0xffa04e)
  private readonly goldColour = new THREE.Color(0xffd05a)
  private rippleWait = 0
  private jump = true

  constructor(rich: boolean) {
    this.rice = new TallGrass({ world: { heightAt, inTallGrass: isRipe }, patches: ripePatches, isTrodden: () => false, rice: true }, rich ? 3.1 : 1.5)
    this.group.add(
      makeHarvestGround(rich), makePlants(rich), makeStrawHeaps(), makeWatchHut(), this.mountain.mesh, this.river.mesh, this.wet.mesh, this.rice.group, this.wagon.group, this.oxen.group,
      this.leaves.group, this.camp.group, this.straw.group, this.veil.mesh, this.boats.group, ...this.planted, ...this.fallen)
  }

  mood(s: LeavesState) {
    if (s.scene === 'leaves' && s.gold !== null) return goldenHour
    return moodOf[s.scene]
  }

  shot(): Shot { return this.lens }

  private lensFor(s: LeavesState): Lens {
    const { battle: { fight, own }, scene } = s, shot = (eye: number, far: number, side = 0) => ({ eye, far, side, under: false })
    // Past his shoulder, so that he does not stand in front of what he aims at.
    if (fight.stance === 'draw') return shot(1.7, lerp(3.4, 2.7, Math.min(1, fight.time / DRAW)), 0.66)
    // Over the heads of his men: he has to see who comes from where.
    if (scene === 'field' || (scene === 'soldiers' && s.part !== 'won')) return shot(2.35, 6.6 + 0.12 * own.length, 0.9)
    return scene === 'leaves' ? shot(1.6, 5.4) : shot(1.55, 5)
  }

  orbit(camera: THREE.Camera, seconds: number) {
    const a = seconds * 0.03, x = -74 + Math.sin(a) * 11, z = 17 + Math.cos(a) * 5
    camera.position.set(x, heightAt(x, z) + 4.6, z)
    camera.lookAt(x + 30, 5.4, z - 36 + Math.sin(a * 0.7) * 6)
  }

  react(event: GameEvent, _: LeavesState) {
    if (event.type === 'scene' || event.type === 'retry' || event.type === 'blink') this.jump = true
  }

  update(s: LeavesState, dt: number, title: boolean, mood: MoodColours) {
    const p = s.player, moving = Math.hypot(p.vx, p.vz) > 0.3, { scene } = s, field = scene === 'field' || scene === 'father', shore = scene === 'river' || scene === 'epilogue', later = field || shore
    this.world = placeOn(later ? 'later' : 'first')
    const goal = this.lensFor(s), blend = this.jump ? 1 : 1 - Math.exp(-dt * 4)
    for (const key of ['eye', 'far', 'side'] as const) this.lens[key] = lerp(this.lens[key], goal[key], blend)

    this.wagon.update(later)
    this.oxen.update(!later, dt)
    this.leaves.update(!title && scene === 'leaves', s.picked, s.fed, s.gold)
    this.camp.update(scene === 'flags', s.leaf, mood)
    this.straw.update(field, mood)
    this.veil.update(scene === 'field' && s.hunt.time > 0 ? this.brother(s, s.hunt.who) : null, s.hunt.time, mood, dt)
    this.boats.update(shore ? 1 : 0.35, mood)
    this.placeFlags(s, field)

    this.rippleWait -= dt
    if (!title && moving && isMud(p.x, p.z) && this.rippleWait < 0) { this.wet.ripple(p.x, p.z, 0.7); this.rippleWait = 0.45 }
    this.movers = title ? [] : [{ x: p.x, z: p.z, moving }]
    this.jump = false
  }
  private movers: (Point & { moving: boolean })[] = []

  private brother(s: LeavesState, name: Brother | null): Point | null { return s.brothers.find(b => b.name === name) ?? null }

  /** Beside the wagon stand the flags of those who are safe. The others lie where they fell, until he picks them up. */
  private placeFlags(s: LeavesState, field: boolean) {
    BROTHERS.forEach((name, i) => {
      const b = s.brothers.find(o => o.name === name), stands = this.planted[i]!, lies = this.fallen[i]!, at = plantedAt(name)
      stands.visible = field && b?.at === 'saved'
      lies.visible = field && b?.at === 'lost' && !s.flags.includes(name)
      stands.position.set(at.x, heightAt(at.x, at.z), at.z)
      stands.rotation.y = 0.5 + i * 0.12
      if (b && lies.visible) { lies.position.set(b.x, heightAt(b.x, b.z) + 0.02, b.z); lies.rotation.y = b.heading }
    })
  }

  light(s: LeavesState, { mood, fog, sun, horizon, camera }: Atmosphere) {
    const { scene } = s
    // The great rock goes to the south-west. In the north stands Ginkanda.
    horizon.rotation.y = -3.6
    if (scene === 'flags') { fog.near = 40; fog.far = 190 }
    if (scene === 'field') { fog.near = 42; fog.far = 150 }
    if (scene === 'river' || scene === 'epilogue') { fog.near = 9; fog.far = 92; fog.color.lerp(mood.low, 0.6) }
    if (scene === 'flags') { const fire = nearest(s.player, CAMP_FIRES); this.warm(s.player, fire, sun, this.fireColour, 0.85 * smoothstep(11, 4, distanceTo(s.player.x, s.player.z, fire)), 1.9 + 0.12 * Math.sin(clock.value * 11)) }
    if (scene === 'leaves' && s.gold !== null && !s.word) {
      // What shines from below is not the sun.
      const near = nearest(s.player, GROUPS), turned = goldOf(s.gold, GROUPS.indexOf(near))
      this.warm(s.player, near, sun, this.goldColour, 0.9 * turned * smoothstep(14, 5, distanceTo(s.player.x, s.player.z, near)) * smoothstep(GOLD_SECONDS + 9, GOLD_SECONDS + 3, s.gold), 2.7)
    }
    this.mountain.light(mood, fog)
    this.river.light(mood, fog)
    this.wet.light(mood, fog)
    this.rice.update(camera.position, this.movers)
  }

  /** Close to a fire, the light on people comes from there. */
  private warm(p: Point, from: Point, sun: THREE.DirectionalLight, colour: THREE.Color, amount: number, power: number) {
    if (amount <= 0) return
    const at = new THREE.Vector3(from.x - p.x, 0, from.z - p.z)
    at.setLength(Math.max(0.001, 26 * Math.min(1, at.length()))).setY(13)
    sun.color.lerp(colour, amount)
    sun.intensity = lerp(sun.intensity, power, amount)
    sun.position.sub(sun.target.position).lerp(at, amount).add(sun.target.position)
  }
}

const nearest = <P extends Point>(to: Point, all: readonly P[]): P => all.reduce((a, b) => (distanceTo(to.x, to.z, a) < distanceTo(to.x, to.z, b) ? a : b))
