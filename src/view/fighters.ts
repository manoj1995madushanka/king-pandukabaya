/**
 * Everybody who fights against Aba, as `sim/fight.ts` moves them: their weapons, what they are about to do, and the arrows.
 * Nobody is shown being hurt. Whoever has had enough drops his weapon and runs.
 */
import * as THREE from 'three'
import type { Arrow, Fight, Fighter, FightMoment, Friend, Mode, Weapon } from '../sim/fight'
import type { Point, World } from '../sim/world'
import { inFist, makeArrow, makeSpear, makeSword } from './gear'
import { makeAlarmMark, makeOpenMark } from './marks'
import { canvasTexture, clock, css, INK } from './paint'
import { type Look, Person, type Pose } from './people'
import { makeShade } from './props'
import { angleOf, approach, clamp, distance, lerp, turnTowards } from './util'

/** One body. Another man can use it in the next scene. */
interface Body {
  person: Person
  look: string
  shade: THREE.Mesh
  sword: THREE.Object3D
  spear: THREE.Object3D
  stick: THREE.Object3D
  /** The same weapons again, for the ground. */
  fallen: Record<Weapon, THREE.Object3D>
  danger: THREE.Sprite
  open: THREE.Sprite
  x: number; z: number; speed: number
  /** What he does, and what he did before that. */
  mode: Mode; before: Mode
  armed: boolean
  /** Seconds since he dropped his weapon. */
  dropped: number
}

type Acts = (m: Fighter, i: number) => readonly [Pose, number] | null

/** Seconds in which two men who keep each other busy strike once each. */
const SPAR = 1.7
/** How far above the ground an arrow leaves the bow, and how far before his feet it lands. */
const ARROW_UP = 1.4, BEFORE = 0.75
/** Whoever cannot defend himself for longer than this has run too far. */
const OUT_OF_BREATH = 3

export class Fighters {
  readonly group = new THREE.Group()
  private readonly bodies: Body[]
  private readonly arrows: { mesh: THREE.Object3D; from: Point | null }[]
  private readonly sparks = new Sparks()
  /** Who has which body. */
  private worn: (Body | null)[] = []
  private men: readonly Fighter[] = []

  /** `looks` lists every body there is, and the colour of the cloth on his spear. No more men than that can be seen in one scene. */
  constructor(private readonly heightAt: World['heightAt'], looks: readonly (readonly [name: string, look: Look, colour?: number])[]) {
    this.bodies = looks.map(one => this.makeBody(...one))
    this.arrows = Array.from({ length: 12 }, () => ({ mesh: makeArrow(), from: null }))
    this.group.add(...this.arrows.map(a => a.mesh), this.sparks.group)
  }

  private makeBody(name: string, look: Look, colour?: number): Body {
    const person = new Person(look), shade = makeShade(look.height * 0.75), weapons = () => ({ sword: makeSword(), spear: inFist(makeSpear(colour), look.height), stick: makeSword(true) })
    const held = weapons(), fallen = weapons(), danger = makeAlarmMark(), open = makeOpenMark()
    for (const weapon of Object.values(held)) person.arm(weapon)
    this.group.add(person.group, shade, danger, open, ...Object.values(fallen))
    const body: Body = { person, look: name, shade, ...held, fallen, danger, open, x: 0, z: 0, speed: 0, mode: 'calm', before: 'calm', armed: true, dropped: 0 }
    this.hide(body)
    return body
  }

  private hide(b: Body) {
    for (const thing of [b.person.group, b.shade, b.danger, b.open, ...Object.values(b.fallen)]) thing.visible = false
  }

  /** Gives everybody a body. `looksLike` names one of the looks. */
  private dress(men: readonly Fighter[], looksLike: (m: Fighter) => string) {
    this.men = men
    this.bodies.forEach(b => this.hide(b))
    const free = [...this.bodies]
    this.worn = men.map(m => {
      const at = free.findIndex(b => b.look === looksLike(m)), body = at < 0 ? null : free.splice(at, 1)[0]!
      if (body) Object.assign(body, { x: m.x, z: m.z, speed: 0, mode: m.mode, before: m.mode, armed: isArmed(m), dropped: 0 })
      return body
    })
  }

  /** `acts` says what somebody does who goes with his band, when that is not a plain walk. */
  update(fight: Fight, looksLike: (m: Fighter) => string, dt: number, acts?: Acts) {
    // Men who woke up again are new in the rules, and the same people here.
    if (fight.men.length !== this.men.length || fight.men.some((m, i) => m.band !== this.men[i]!.band || m.weapon !== this.men[i]!.weapon)) this.dress(fight.men, looksLike)
    this.men = fight.men
    fight.men.forEach((m, i) => { const body = this.worn[i]; if (body) this.place(body, m, i, dt, acts) })
    this.arrows.forEach((a, i) => this.fly(a, fight.arrows[i], fight))
    this.sparks.update(dt)
  }

  /** Shows what has just happened between him and Aba. */
  react(moment: FightMoment, { x, z, heading }: Point & { heading: number }) {
    const at = (ahead: number, up: number) => new THREE.Vector3(x + Math.sin(heading) * ahead, this.heightAt(x, z) + up, z + Math.cos(heading) * ahead)
    if (moment === 'guard' || moment === 'aside') this.sparks.show(at(0.75, 1.3), 0.7, 0xfff0c8)
    if (moment === 'clean') this.sparks.show(at(0.75, 1.35), 1.3, 0xffc94d)
    if (moment === 'struck' || moment === 'yield') this.sparks.show(at(1.3, 1.1), 0.75, 0xfff0c8)
  }

  private place(b: Body, m: Fighter, i: number, dt: number, acts?: Acts) {
    const { person } = b, visible = m.mode !== 'gone', y = Math.max(this.heightAt(m.x, m.z), -0.55), moved = distance(b.x, b.z, m.x, m.z)
    if (b.mode !== m.mode) { b.before = b.mode; b.mode = m.mode }
    if (b.armed && !isArmed(m)) { b.armed = false; b.dropped = 0; const fallen = b.fallen[m.weapon]; fallen.position.set(m.x + Math.cos(m.heading) * 0.35, 0, m.z - Math.sin(m.heading) * 0.35); fallen.rotation.set(0, m.heading + 0.9, 0); fallen.visible = m.mode !== 'gone' }
    else if (!b.armed && isArmed(m)) { b.armed = true; b.fallen[m.weapon].visible = false }
    person.group.visible = b.shade.visible = visible
    for (const weapon of ['sword', 'spear', 'stick'] as const) b[weapon].visible = b.armed && m.weapon === weapon
    b.speed = lerp(b.speed, moved > 1.5 ? 0 : moved / Math.max(dt, 0.001), 1 - Math.exp(-dt * 12))
    b.x = m.x; b.z = m.z
    this.drop(b, m, dt)
    b.danger.visible = visible && m.mode === 'lift'
    b.open.visible = visible && (m.mode === 'open' || m.mode === 'stopped')
    if (!visible) return
    person.group.position.set(m.x, y, m.z)
    person.group.rotation.y = turnTowards(person.group.rotation.y, m.heading, dt * 12)
    b.shade.position.set(m.x, y + 0.03, m.z)
    const [pose, amount] = b.armed ? (m.mode === 'led' && b.speed < 2.6 && acts?.(m, i)) || poseOf(b, m, i) : m.mode === 'yield' ? ['yield', 0] as const : [b.speed > 2.8 ? 'run' : b.speed > 0.3 ? 'walk' : 'stand', 0] as const
    person.spear = b.armed && m.weapon === 'spear'
    person.grip = person.spear && (pose === 'stand' || pose === 'walk' || pose === 'run') ? 'staff' : null
    const gaze = (m as Fighter & { gaze?: number }).gaze
    person.gaze = m.mode === 'calm' && gaze !== undefined ? clamp(angleOf(gaze - m.heading), -1.35, 1.35) : 0
    person.animate(pose, dt, b.speed, amount)
    // The mark grows until the blow falls.
    const soon = clamp(m.time / (m.long || 1), 0, 1), head = y + 2.28
    b.danger.position.set(m.x, head + 0.12 * soon, m.z)
    b.danger.scale.setScalar(0.45 + 0.6 * soon)
    b.open.position.set(m.x, head, m.z)
    b.open.scale.setScalar(0.62 + 0.05 * Math.sin(clock.value * 12))
    b.open.material.rotation = clock.value * 2.4
  }

  private drop(b: Body, m: Fighter, dt: number) {
    if (b.armed) return
    b.dropped += dt
    const fallen = b.fallen[m.weapon], t = Math.min(1, b.dropped / 0.4), x = fallen.position.x, z = fallen.position.z
    fallen.position.y = Math.max(this.heightAt(x, z), -0.3) + 0.05 + 1.05 * (1 - t * t)
    fallen.rotation.z = lerp(0.2, 1.5, t)
  }

  private fly(a: { mesh: THREE.Object3D; from: Point | null }, arrow: Arrow | undefined, fight: Fight) {
    // A pot takes its arrow with it.
    a.mesh.visible = !!arrow && !(arrow.pot !== null && arrow.time >= arrow.long)
    if (!arrow) return
    const { x, z, to } = arrow, far = distance(x, z, to.x, to.z) || 1, dx = (to.x - x) / far, dz = (to.z - z) / far, t = clamp(arrow.time / arrow.long, 0, 1)
    // It lands before his feet. That is all it has to do.
    const reach = far - (arrow.man === null ? 0 : BEFORE), at = (t: number) => {
      const px = x + dx * reach * t, pz = z + dz * reach * t, end = arrow.pot === null ? this.heightAt(px, pz) - 0.06 : this.heightAt(px, pz) + (fight.pots[arrow.pot] ? 1.35 : 0)
      return new THREE.Vector3(px, lerp(this.heightAt(x, z) + ARROW_UP, arrow.pot === null ? Math.max(this.heightAt(to.x, to.z), -0.2) : end, t) + Math.sin(t * Math.PI) * far * 0.045, pz)
    }
    const here = at(t), ahead = here.clone().sub(at(Math.max(0, t - 0.05)))
    a.mesh.position.copy(here)
    if (t === 0) ahead.set(dx, 0, dz)
    if (t === 1 && arrow.pot === null) { ahead.normalize(); ahead.y = Math.min(ahead.y, -0.55) }
    a.mesh.lookAt(here.add(ahead))
    // It shakes for a moment after it has landed.
    if (t === 1) a.mesh.rotation.x += 0.1 * Math.exp(-(arrow.time - arrow.long) * 7) * Math.sin(arrow.time * 60)
  }
}

const isArmed = (m: Fighter) => m.weapon === 'stick' || (m.mode !== 'flee' && m.mode !== 'yield' && m.mode !== 'gone' && m.courage > 0)

/** What he does with his body, and how far that has come. */
function poseOf(b: Body, m: Fighter, i: number): readonly [Pose, number] {
  const walks = b.speed > 0.3
  switch (m.mode) {
    case 'lift': return ['lift', m.time / (m.long || 1)]
    case 'open': return b.before === 'lift' && m.time < 0.16 ? ['strike', 0.3] : [m.long > OUT_OF_BREATH ? 'panting' : 'open', 0]
    case 'stopped': return ['startled', 0]
    // He steps back after his own blow, or because of Aba's.
    case 'back': return b.before === 'lift' ? ['strike', 0.3 + m.time] : m.time < 0.45 ? ['knocked', 0] : ['ready', 0]
    case 'busy': return b.speed > 2.6 ? ['run', 0] : spar(i, 0)
    case 'led': return [walks ? (b.speed > 2.8 ? 'run' : 'walk') : 'ready', 0]
    case 'ready': return b.speed > 2.6 ? ['run', 0] : ['ready', 0]
    case 'flee': return ['run', 0]
    case 'yield': return ['stand', 0]
    default: return [walks ? (b.speed > 2.8 ? 'run' : 'walk') : 'stand', 0]
  }
}

/** Two who keep each other busy strike in turns. `side` is 0 for the man and 1 for the friend. */
export function spar(pair: number, side: 0 | 1): readonly [Pose, number] {
  const t = ((clock.value / SPAR + pair * 0.37 + side * 0.5) % 1) * SPAR
  return t < 0.45 ? ['lift', t / 0.45] : t < 0.8 ? ['strike', (t - 0.45) / 0.45] : t < 0.95 ? ['ready', 0] : t < 1.5 ? ['guard', 0] : ['ready', 0]
}
/** The same for a friend of Aba. */
export const friendsPose = ({ foe, time }: Friend, isOn: boolean): readonly [Pose, number] => (foe === null ? [isOn ? 'ready' : 'stand', 0] : time > 0 ? spar(foe, 1) : ['ready', 0])

/** A short bright star where two weapons meet. */
class Sparks {
  readonly group = new THREE.Group()
  private readonly stars: { sprite: THREE.Sprite; left: number; size: number }[]
  private next = 0

  constructor() {
    const map = canvasTexture(128, 128, g => {
      g.translate(64, 64)
      g.beginPath()
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + 0.2, r = i % 2 ? 15 : i % 4 ? 42 : 58; g.lineTo(Math.cos(a) * r, Math.sin(a) * r) }
      g.closePath(); g.lineJoin = 'round'; g.strokeStyle = css(INK); g.lineWidth = 7; g.stroke(); g.fillStyle = '#ffffff'; g.fill()
    })
    this.stars = Array.from({ length: 4 }, () => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false }))
      sprite.renderOrder = 6
      sprite.visible = false
      return { sprite, left: 0, size: 1 }
    })
    this.group.add(...this.stars.map(s => s.sprite))
  }

  show(at: THREE.Vector3, size: number, colour: number) {
    const star = this.stars[this.next++ % this.stars.length]!
    star.sprite.position.copy(at); star.sprite.material.color.set(colour); star.sprite.material.rotation = this.next * 1.1
    star.left = 1; star.size = size
  }

  update(dt: number) {
    for (const s of this.stars) {
      s.left = approach(s.left, 0, dt / 0.24)
      s.sprite.visible = s.left > 0
      s.sprite.scale.setScalar(s.size * (0.55 + 0.45 * Math.sin((1 - s.left) * Math.PI * 0.6)))
      s.sprite.material.opacity = Math.min(1, s.left * 2)
    }
  }
}
