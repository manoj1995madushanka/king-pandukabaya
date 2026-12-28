/** The pasture between the village and the herdsmen's camp, and everybody in Chapter 2. */
import * as THREE from 'three'
import type { GameEvent } from '../../sim/chapter'
import { isGone } from '../../sim/herdsmen/men'
import { friendWhoWaits, type HerdsmenScene, type HerdsmenState, trackToRead } from '../../sim/herdsmen/rules'
import { CAMP, DATTA, DEER_TRAILS, FRIEND_SPOT, heightAt, herdsmenWorld, inTallGrass, RING, SONA, SPLIT_ROCK, TALL_GRASS } from '../../sim/herdsmen/world'
import { type Point, pushOut } from '../../sim/world'
import type { Shot } from '../camera'
import { Cast } from '../cast'
import { inHand, makeBow, makeFlute, makeSpear, makeStaff } from '../gear'
import { Hounds } from '../hounds'
import { atTwelve, captain, children, father, man } from '../looks'
import { NoiseRing, Tracks } from '../marks'
import type { Look, Pose } from '../people'
import { Smoke } from '../props'
import type { Atmosphere, Scenery } from '../scenery'
import { type Mood, type MoodColours, moods } from '../sky'
import { GrassFrame, type Meadow, TallGrass } from '../tall-grass'
import { distance, distanceTo } from '../util'
import { Cattle, DeerOnStage } from './animals'
import { makePastureGround } from './ground'
import { makePlants } from './plants'
import { deerPrints, makeFireplace, makeFirePot, makeFluteOnGround, makeGarland, makeShelter, makeSigns, makeSplitRock, makeStaffsOnGround, makeVillage, makeWater } from './props'

const looks = {
  aba: atTwelve(children.aba), sena: atTwelve(children.sena), father,
  sumana: atTwelve(children.sumana), deva: atTwelve(children.deva), vela: atTwelve(children.vela), nanda: atTwelve(children.nanda),
  datta: { height: 1.6, cloth: 0xe9dcc0, trim: 0x7d5a34, hair: 'long', greyHair: true, beard: true, skin: 0x6f3f24, shawl: 0x9a5b34 },
  sona: { height: 1.76, cloth: 0x5f6f3a, trim: 0xd9a24a, hair: 'short', skin: 0x7d4a2a },
  mitta: { height: 1.7, cloth: 0xe08a34, trim: 0xb2321f, hair: 'knot', skin: 0x935c39 },
  // The captain walks in the middle of the line, without a dog.
  man0: man, man1: captain, man2: man, man3: man, man4: man,
} satisfies Record<string, Look>

/** Datta sits by the path, so that the boy meets the music first. */
const DATTA_SITS = { ...DATTA, heading: -1.9, moving: false }, MITTA = { x: 60.6, z: 6.6, heading: -1.4, moving: false }
const FRIENDS: readonly Point[] = [{ x: -48.6, z: 2.6 }, { x: -47.4, z: 1.4 }, { x: -49.8, z: 0.8 }, { x: -46.6, z: 0.2 }]

/** Trodden down where the deer walked and rested, and between the halves of the rock. */
const meadow: Meadow = {
  world: herdsmenWorld, patches: TALL_GRASS,
  isTrodden: (x, z) =>
    DEER_TRAILS.some(t => distanceTo(x, z, t.rest) < 1.5 || t.tracks.some(p => distanceTo(x, z, p) < 0.95)) ||
    SPLIT_ROCK.halves.some(h => distanceTo(x, z, h) < h.radius + 0.1) || (Math.abs(x - SPLIT_ROCK.x) < 1.6 && Math.abs(z - SPLIT_ROCK.z) < 0.8),
}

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
  private readonly tracks = new Tracks(heightAt, DEER_TRAILS.map(t => ({ tracks: t.tracks, end: t.rest })), deerPrints(), 1.35)
  private readonly fire = makeFireplace()
  private readonly smoke = new Smoke(5)
  private readonly ring = new NoiseRing(heightAt)
  private readonly staffs = makeStaffsOnGround()
  private readonly fluteOnGround = makeFluteOnGround()
  private readonly cast = new Cast(looks, heightAt)
  /** The men round the camp. */
  private readonly watchmen: Cast<string>
  private readonly watchPosts: (Point & { heading: number; moving: boolean })[]
  private readonly pot = makeFirePot()
  private readonly potSmoke = new Smoke(2.6, 8)
  private readonly ownFlute = makeFlute()
  private readonly cattle = new Cattle()
  private readonly hounds = new Hounds(heightAt, 3, 5)
  private readonly deer = new DeerOnStage()
  private rippleWait = 0
  private hidden = 0
  private dt = 0
  private movers: (Point & { moving: boolean })[] = []

  constructor(rich: boolean) {
    this.grass = new TallGrass(meadow, rich ? 4.2 : 2)
    this.smoke.group.position.copy(this.fire.group.position)
    this.watchPosts = Array.from({ length: rich ? 11 : 7 }, (_, i) => {
      const a = (i / (rich ? 11 : 7)) * Math.PI * 2 + 0.3, spot = { x: CAMP.x + Math.cos(a) * (RING + 0.6), z: CAMP.z + Math.sin(a) * (RING + 0.6) }
      pushOut(spot, 0.5, herdsmenWorld.obstacles)
      return { ...spot, heading: Math.atan2(CAMP.x - spot.x, CAMP.z - spot.z), moving: false }
    })
    this.watchmen = new Cast(Object.fromEntries(this.watchPosts.map((_, i) => [i, man])), heightAt)
    this.dress()
    this.group.add(
      makePastureGround(), makePlants(rich), this.grass.group, this.frame.group, makeSplitRock(), makeVillage(), makeShelter(), makeSigns(),
      this.tracks.group, this.fire.group, this.smoke.group, this.staffs, this.fluteOnGround, this.water.mesh,
      this.cast.group, this.watchmen.group, this.cattle.group, this.hounds.group, this.deer.animal.group, this.potSmoke.group, this.ring.mesh)
  }

  /** Gives everybody what they carry. */
  private dress() {
    const person = (name: keyof typeof looks) => this.cast.get(name).person
    for (const name of ['man0', 'man1', 'man2', 'man3', 'man4'] as const) { person(name).hold(inHand(makeSpear(), looks[name].height)); person(name).grip = 'staff' }
    this.watchPosts.forEach((_, i) => { const p = this.watchmen.get(String(i)).person; p.hold(inHand(makeSpear(), man.height)); p.grip = 'staff' })
    person('mitta').hold(inHand(makeStaff(), looks.mitta.height)); person('mitta').grip = 'staff'
    const garland = makeGarland(0.17), bow = makeBow()
    garland.position.set(0, 0.17, 0.13); garland.rotation.x = -0.2
    person('mitta').hold(garland, 'chest')
    bow.position.set(0, 0.1, -0.2)
    person('sona').hold(bow, 'chest')
    const flute = makeFlute()
    flute.position.set(-0.17, 0.06, 0.15); flute.rotation.set(0, -0.12, 0.1)
    person('datta').hold(flute, 'head')
    this.pot.position.set(0, -0.02, 0.27)
    person('sena').hold(this.pot, 'chest')
    this.ownFlute.position.set(0, -0.26, 0.03); this.ownFlute.rotation.y = Math.PI / 2
    person('aba').hold(this.ownFlute)
  }

  mood(s: HerdsmenState) { return moodOf[s.scene] }

  shot(s: HerdsmenState): Shot {
    // Low in the grass, the eye stays just above the blades, so that he can watch the men.
    return s.low ? { eye: 1.05, far: 3.7, under: false } : { eye: 1.25, far: 4.7, under: false }
  }

  orbit(camera: THREE.Camera, seconds: number) {
    const a = 2.2 + seconds * 0.018, x = 38 + Math.cos(a) * 20, z = 4 + Math.sin(a) * 15
    camera.position.set(x, heightAt(x, z) + 4.4, z)
    camera.lookAt(CAMP.x - 6, 1.6, CAMP.z)
  }

  react(event: GameEvent, _state: HerdsmenState) {
    if (event.type === 'scene' || event.type === 'retry') this.cattle.letGo()
  }

  update(s: HerdsmenState, dt: number, title: boolean, mood: MoodColours) {
    this.dt = dt
    this.placePeople(s, dt, title)
    this.placeAnimals(s, dt, title)
    this.placeThings(s, mood)

    const p = s.player, moving = Math.hypot(p.vx, p.vz) > 0.3
    const ears = [...s.men.filter(m => !isGone(m)), ...(s.scene === 'deer' && s.deer.mode !== 'run' ? [s.deer] : [])]
    this.ring.update(p, s.noise, !title && ears.some(e => distance(e.x, e.z, p.x, p.z) < 24), s.men.some(m => m.heard) || (s.scene === 'deer' && s.deer.alarm > 0.02), dt)
    this.rippleWait -= dt
    if (!title && moving && heightAt(p.x, p.z) < -0.03 && this.rippleWait < 0) { this.water.ripple(p.x, p.z, 0.75); this.rippleWait = 0.42 }
    this.hidden = !title && s.low && inTallGrass(p.x, p.z) ? 1 : 0
    this.movers = title ? [] : [{ x: p.x, z: p.z, moving }, ...(this.senaIsOut(s) ? [s.sena] : []), ...s.men.filter(m => !isGone(m)), ...(s.deer.mode === 'away' ? [] : [s.deer])]
  }

  light(_s: HerdsmenState, { mood, fog, camera }: Atmosphere) {
    this.water.light(mood, fog)
    this.grass.update(camera.position, this.movers)
    this.frame.update(camera, this.hidden, mood, this.dt)
  }

  private senaIsOut(s: HerdsmenState) { return (s.scene === 'flute' || s.scene === 'wayHome') && s.sena.with !== 'lost' }

  /** Whether the three herdsmen are at the camp. After the flute has stopped, the game shows nothing of them. */
  private herdsmenAreHere(s: HerdsmenState) { return s.scene !== 'wayHome' && s.scene !== 'cattle' && s.scene !== 'epilogue' }

  private placePeople(s: HerdsmenState, dt: number, title: boolean) {
    const p = s.player, speed = Math.hypot(p.vx, p.vz), { cast } = this
    const low: Pose | undefined = s.low ? 'low' : undefined
    cast.get('aba').person.wearsShawl = s.pond.clothKept
    cast.place('aba', { ...p, moving: speed > 0.3 }, dt, { visible: !title, still: s.low ? 'crouch' : 'stand', moving: low ?? (s.thorn && s.gait !== 'run' ? 'limp' : undefined) })

    const { sena } = s, carries = sena.with === 'ahead' || (s.scene === 'choice' && !!s.told)
    cast.get('sena').person.grip = carries ? 'pot' : null
    this.pot.visible = carries
    cast.place('sena', sena, dt, {
      visible: sena.with !== 'lost' && s.scene !== 'cattle' && s.scene !== 'epilogue', lookAt: p,
      still: sena.with === 'aba' && s.low ? 'crouch' : s.told && s.told !== 'feet' && sena.with === 'ahead' ? 'crouch' : 'stand',
      moving: sena.with === 'aba' ? low : s.scene === 'flute' && s.told === 'tracks' ? 'low' : undefined,
    })

    // He goes to the rice field after the promise.
    cast.place('father', s.father, dt, { visible: s.scene === 'prologue' || s.scene === 'herd' || s.scene === 'cattle' || s.scene === 'epilogue', lookAt: p })
    const waits = friendWhoWaits(s)
    ;(['sumana', 'deva', 'vela', 'nanda'] as const).forEach((name, i) => {
      const saved = s.pond.saved.includes(name), here = s.scene === 'fire' && name === waits
      cast.place(name, { ...(here ? FRIEND_SPOT : FRIENDS[i]!), heading: 1.2, moving: false }, dt, { visible: saved && (here || s.scene === 'herd' || s.scene === 'prologue'), still: here || i % 2 ? 'stand' : 'wave', lookAt: p })
    })

    const here = this.herdsmenAreHere(s)
    cast.place('datta', DATTA_SITS, dt, { visible: here, still: s.flute ? 'flute' : 'sit' })
    const shows = s.scene === 'tracks' && s.read === 0
    cast.place('sona', { ...SONA, heading: shows ? 0.9 : -1.6, moving: false }, dt, { visible: here, still: shows ? 'point' : 'stand', lookAt: shows ? undefined : p })
    cast.place('mitta', MITTA, dt, { visible: here, lookAt: p })

    ;[0, 1, 2, 3, 4].forEach(i => {
      const m = s.men[i], name = `man${i as 0 | 1 | 2 | 3 | 4}` as const
      if (!m) { cast.place(name, { x: 0, z: 0, heading: 0, moving: false }, dt, { visible: false }); return }
      cast.get(name).person.gaze = Math.max(-1.35, Math.min(1.35, Math.atan2(Math.sin(m.gaze - m.heading), Math.cos(m.gaze - m.heading))))
      cast.place(name, m, dt, { visible: !isGone(m) })
    })
    this.watchPosts.forEach((spot, i) => this.watchmen.place(String(i), spot, dt, { visible: s.scene === 'flute' }))
  }

  private placeAnimals(s: HerdsmenState, dt: number, title: boolean) {
    const home = s.scene === 'cattle' && s.ownFlute, over = s.scene === 'cattle' || s.scene === 'epilogue'
    const rest = over ? { x: 55, z: 7.2, heading: 1 } : this.herdsmenAreHere(s) ? { x: 57.8, z: 7.3, heading: -1.7 } : null
    // Between the way out and the way home, they eat at the camp.
    const onPath = !title && (s.scene === 'prologue' || s.scene === 'herd' || home)
    this.cattle.update(onPath ? s.herd : Infinity, home, s.player, rest, dt)
    this.hounds.update(s.men, isGone, s.player, dt)
    this.deer.update(s.deer, dt)
  }

  private placeThings(s: HerdsmenState, mood: MoodColours) {
    const over = s.scene === 'cattle' || s.scene === 'epilogue'
    this.tracks.update(s.scene === 'tracks' || s.scene === 'deer' ? Math.min(s.deer.rest, 2) : null, trackToRead(s))
    // Sena carried the fire to the camp only if nobody reached him.
    const lit = over && s.sena.with === 'lost'
    this.fire.burnt.visible = this.smoke.group.visible = lit
    this.fire.fresh.visible = !lit
    if (lit) this.smoke.update(mood)
    this.staffs.visible = over
    this.fluteOnGround.visible = over && !s.ownFlute
    this.ownFlute.visible = s.ownFlute
    this.potSmoke.group.visible = this.pot.visible && this.cast.get('sena').person.group.visible
    if (this.potSmoke.group.visible) { this.potSmoke.group.position.set(s.sena.x, heightAt(s.sena.x, s.sena.z) + 1, s.sena.z); this.potSmoke.update(mood) }
  }
}
