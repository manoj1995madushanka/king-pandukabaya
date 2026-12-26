/** Draws the chapter. Reads the state, decides nothing. */
import * as THREE from 'three'
import { type Chapter, type ChapterState, CRACK_HEADING, type GameEvent, type Scene } from '../sim/chapter'
import { isUnderWater } from '../sim/player'
import { CLOTH_STONE, heightAt, HOUSE, LIGHT_PATH, LOG, OPENING, TREE } from '../sim/world'
import { FollowCamera } from './camera'
import { makeGround } from './ground'
import { clock, pigment } from './paint'
import { type Look, Person, type Pose } from './people'
import { makePlants } from './plants'
import { clothStoneTop, Fish, friendClothSpot, HollowInside, makeCloth, makeClothStone, makeHollowTree, makeLight, makeLog, makePods, makeShade, makeVillage } from './props'
import { type Mood, MoodColours, moods, Sky } from './sky'
import { clamp, distance, lerp, turnTowards } from './util'
import { Water } from './water'

const ABA = { cloth: 0xf0dcae, trim: 0xb2321f, shawl: 0xc23b22 }
const looks: Record<string, Look> = {
  aba: { height: 1.16, child: true, cloth: ABA.cloth, trim: ABA.trim, hair: 'knot', shawl: ABA.shawl },
  sumana: { height: 1.2, child: true, cloth: 0xd98a2b, trim: 0x7a3a1c, hair: 'short', skin: 0x7a4527 },
  deva: { height: 1.1, child: true, cloth: 0x5d8f6b, trim: 0xf0dcae, hair: 'knot', skin: 0x9a5f3a },
  vela: { height: 1.24, child: true, cloth: 0xb9543a, trim: 0xf0c66a, hair: 'short', skin: 0x6f3d23 },
  nanda: { height: 1.05, child: true, cloth: 0x7e96a8, trim: 0xf0dcae, hair: 'long', skin: 0x8a5230 },
  sena: { height: 1.17, child: true, cloth: 0xe5c04f, trim: 0x8a2c1c, hair: 'short' },
  father: { height: 1.68, cloth: 0xefe0bd, trim: 0x9a5a2c, hair: 'long', greyHair: true, beard: true, skin: 0x7a4527, shawl: 0xc98a45 },
  captain: { height: 1.8, cloth: 0x6d1b16, trim: pigment.gold, hair: 'knot', beard: true, sword: true, shawl: 0x2c2a44, skin: 0x74412a },
  man: { height: 1.74, cloth: 0x35324f, trim: 0xa8321f, hair: 'knot', beard: true, sword: true, skin: 0x7c4829 },
}
const moodOf: Record<Scene, Mood> = {
  prologue: moods.morning, morning: moods.morning, diving: moods.morning, lights: moods.morning,
  warning: moods.alarm, search: moods.alarm, silence: moods.dusk, epilogue: moods.dusk,
}

interface Actor { person: Person; shade: THREE.Mesh; x: number; z: number; speed: number }

export class Stage {
  readonly view = new FollowCamera()
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly sky = new Sky()
  private readonly mood = new MoodColours(moods.morning)
  private readonly water = new Water()
  private readonly fish = new Fish()
  private readonly sun = new THREE.DirectionalLight()
  private readonly ambient = new THREE.HemisphereLight()
  private readonly fog = new THREE.Fog(0xffffff, 30, 130)
  private readonly tree: THREE.Group
  private readonly inside = new HollowInside(CRACK_HEADING)
  private readonly pods = makePods()
  private readonly lights = [makeLight(pigment.gold), makeLight(pigment.blue)]
  private readonly cloths: THREE.Object3D[]
  private readonly ownCloth = makeCloth(ABA.shawl)
  private readonly actors: Record<string, Actor> = {}
  private rippleWait = 0
  private wasUnder = false
  private readonly underColour = new THREE.Color(0x1f6f6c)

  constructor(private readonly canvas: HTMLCanvasElement, private readonly rich: boolean) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: rich, powerPreference: 'high-performance' })
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.scene.fog = this.fog
    this.tree = makeHollowTree(true)
    this.cloths = [0xd98a2b, 0x5d8f6b, 0xb9543a, 0x7e96a8].map((colour, i) => {
      const cloth = makeCloth(colour)
      cloth.position.copy(friendClothSpot(i))
      cloth.rotation.y = i * 1.3
      return cloth
    })
    this.ownCloth.position.set(CLOTH_STONE.x, clothStoneTop() + 0.05, CLOTH_STONE.z)
    this.ownCloth.rotation.y = 0.5
    this.scene.add(
      this.sky.group, makeGround(), makePlants(rich), this.tree, makeLog(), this.inside.group, makeVillage(), makeClothStone(), this.ownCloth,
      ...this.cloths, ...this.pods, ...this.lights, this.fish.mesh, this.water.mesh, this.sun, this.sun.target, this.ambient)
    for (const [name, look] of Object.entries({ aba: looks.aba, sumana: looks.sumana, deva: looks.deva, vela: looks.vela, nanda: looks.nanda, sena: looks.sena, father: looks.father, man0: looks.captain, man1: looks.man, man2: looks.man, man3: looks.man })) {
      const person = new Person(look!), shade = makeShade(look!.height * 0.75)
      this.actors[name] = { person, shade, x: 0, z: 0, speed: 0 }
      this.scene.add(person.group, shade)
    }
    this.resize()
  }

  /** Prepares every shader up front, so nothing stutters the first time it is seen. */
  async warmUp(chapter: Chapter) {
    const hidden: THREE.Object3D[] = []
    this.scene.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true } })
    await this.renderer.compileAsync(this.scene, this.view.camera)
    for (const o of hidden) o.visible = false
    this.draw(chapter, 0, true, 0)
  }

  /** Draws fewer pixels. */
  coarser() {
    const ratio = this.renderer.getPixelRatio()
    if (ratio > 0.7) { this.renderer.setPixelRatio(ratio * 0.85); this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight, false) }
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas
    if (!w || !h) return
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.rich ? 1.6 : 1.25))
    this.renderer.setSize(w, h, false)
    this.view.resize(w, h)
  }

  /** Numbers for the performance check. */
  get info() { return this.renderer.info.render }

  react(event: GameEvent, state: ChapterState) {
    if (event.type === 'leave') this.water.ripple(state.player.x, state.player.z, 1.3)
    if (event.type === 'retry') this.mood.towards(moodOf[state.scene], 1)
  }

  draw(chapter: Chapter, dt: number, title: boolean, titleSeconds: number) {
    const s = chapter.state
    clock.value += dt
    this.mood.towards(moodOf[s.scene], 1 - Math.exp(-dt * 0.55))
    if (title) this.view.orbit(titleSeconds)
    else this.view.follow(s.player, dt)
    this.placePeople(s, dt, title)
    this.placeThings(s, dt)
    this.setLight(s)
    this.renderer.render(this.scene, this.view.camera)
  }

  /** Where a point in the world falls on screen, from 0 to 1. `z` above 1 means behind the camera. */
  project(x: number, y: number, z: number): THREE.Vector3 {
    const p = new THREE.Vector3(x, y, z).project(this.view.camera)
    return p.set(p.x / 2 + 0.5, 0.5 - p.y / 2, p.z)
  }

  private placePeople(s: ChapterState, dt: number, title: boolean) {
    const p = s.player, under = isUnderWater(p), speed = Math.hypot(p.vx, p.vz)
    const aba = this.actors.aba!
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
      this.placeActor(f.name, f, visible, dt, playing ? (i % 2 ? 'play' : 'wave') : 'stand', p)
      this.cloths[i]!.visible = f.mood === 'playing' && (s.scene !== 'silence' && s.scene !== 'epilogue')
    })
    this.placeActor('sena', s.sena, true, dt, s.scene === 'warning' && s.time < 7 ? 'wave' : 'stand', p)
    this.placeActor('father', { x: HOUSE.door.x - 1.5, z: HOUSE.door.z + 0.6, heading: -2, moving: false }, true, dt, 'stand', p)
    const menHere = (s.scene === 'warning' && s.countdown < 17.5) || s.scene === 'search' || s.scene === 'silence'
    s.men.forEach((man, i) => this.placeActor(`man${i}`, man, menHere && distance(man.x, man.z, 57, -28) > 3, dt, 'search', null))
  }

  private placeActor(name: string, at: { x: number; z: number; heading: number; moving: boolean }, visible: boolean, dt: number, still: Pose, lookAt: { x: number; z: number } | null) {
    const a = this.actors[name]!
    a.person.group.visible = a.shade.visible = visible
    if (!visible) { a.x = at.x; a.z = at.z; return }
    const moved = distance(a.x, a.z, at.x, at.z) / Math.max(dt, 0.001)
    a.speed = lerp(a.speed, moved > 12 ? 0 : moved, 0.2)
    a.x = at.x; a.z = at.z
    let y = Math.max(heightAt(at.x, at.z), -0.55)
    if (name === 'man0') y = Math.max(y, 0.86 * clamp((TREE.x - 1.5 - at.x) > -6.6 && distance(at.x, at.z, LOG.to.x, LOG.to.z) < 6.6 ? 1 : 0, 0, 1))
    const g = a.person.group
    g.position.set(at.x, y, at.z)
    const near = lookAt && !at.moving && distance(at.x, at.z, lookAt.x, lookAt.z) < 9
    g.rotation.y = turnTowards(g.rotation.y, near ? Math.atan2(lookAt.x - at.x, lookAt.z - at.z) : at.heading, dt * 6)
    a.shade.position.set(at.x, y + 0.03, at.z)
    a.person.animate(at.moving ? (a.speed > 2.8 ? 'run' : 'walk') : still, dt, a.speed)
  }

  private placeThings(s: ChapterState, dt: number) {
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
      this.inside.update(dt, phase === 'look' ? 1 : phase === 'approach' ? 0.55 : 0, phase === 'look', this.mood.low)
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

  private setLight(s: ChapterState) {
    const camera = this.view.camera, m = this.mood, under = camera.position.y < 0
    this.sky.update(m, camera, 0.016)
    this.sun.color.copy(m.light); this.sun.intensity = m.lightPower
    this.sun.position.copy(this.sky.sunDirection).multiplyScalar(40).add(camera.position)
    this.sun.position.y += 14
    this.sun.target.position.copy(camera.position)
    this.ambient.color.copy(m.shade); this.ambient.groundColor.copy(m.shade).multiplyScalar(0.62); this.ambient.intensity = m.shadePower
    const w = this.water.uniforms
    w.uShallow.value.copy(m.shallow); w.uDeep.value.copy(m.deep); w.uSky.value.copy(m.low).lerp(m.top, 0.25)
    if (under) {
      const inTree = s.player.place === 'hollow'
      this.fog.color.copy(this.underColour).lerp(m.deep, inTree ? 0.7 : 0.25)
      this.fog.near = 0.5; this.fog.far = inTree ? 7 : 17
    } else {
      this.fog.color.copy(m.low).lerp(m.hills, 0.35)
      this.fog.near = 34; this.fog.far = 135
    }
    this.scene.background = this.fog.color
    this.sky.group.visible = !under
    w.uClear.value = s.player.place === 'hollow' ? 0.42 : 0
    w.uFogColor.value.copy(this.fog.color); w.uFogNear.value = this.fog.near; w.uFogFar.value = this.fog.far
  }
}
