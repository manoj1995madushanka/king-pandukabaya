/** People, built from simple shapes on a small skeleton. One body and one ink line each, so a crowd stays cheap to draw. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { bind, tube } from './bones'
import { canvasTexture, INK, ink, paint, pigment, tint } from './paint'
import { type Blade, stand, type Stance } from './stances'
import { clamp, lerp } from './util'

export type Pose = Stance | 'stand' | 'walk' | 'run' | 'swim' | 'dive' | 'float' | 'wave' | 'play' | 'search' | 'limp' | 'low' | 'crouch' | 'sit' | 'flute' | 'point'
  /** Sits, and eats from a leaf before him. With an `amount` of 0 he has stopped, and looks at the leaf. */
  | 'eat'
  /** Bends down, and cuts rice with a sickle. */
  | 'reap'
/** What his hands are busy with while he walks or stands. */
export type Grip = 'staff' | 'pot' | null

export interface Look {
  height: number
  child?: boolean
  /** A child who is nearly grown. */
  youth?: boolean
  skin?: number
  cloth: number
  trim: number
  hair: 'knot' | 'short' | 'long'
  greyHair?: boolean
  beard?: boolean
  sword?: boolean
  stern?: boolean
  /** The cloth covers the shoulders too, and the skirt is long. */
  robe?: boolean
  /** Colour of the extra cloth over the shoulder. */
  shawl?: number
}

const BONES = ['hips', 'chest', 'head', 'armL', 'foreL', 'armR', 'foreR', 'thighL', 'shinL', 'thighR', 'shinR'] as const
export type BoneName = (typeof BONES)[number]

const bodyPaint = paint({ vertexColors: true })
const bodyInk = ink(0.011)
const UP = new THREE.Vector3(0, 1, 0)
let face: THREE.MeshBasicMaterial | undefined, stern: THREE.MeshBasicMaterial | undefined

export class Person {
  readonly group = new THREE.Group()
  private readonly tilt = new THREE.Group()
  private readonly bones: Record<BoneName, THREE.Bone>
  private readonly rest: Record<'chest' | 'head', number>
  private readonly shawl?: THREE.Object3D
  private readonly h: number
  private phase = Math.random() * 6
  private pitch = 0
  private sunk = 0
  /** Holds a weapon. It keeps its direction while the arm swings. */
  private readonly wrist = new THREE.Group()
  private readonly blade: Blade = { up: 0, across: 0 }
  /** Holds a shield. It keeps its direction too. */
  private readonly buckler = new THREE.Group()
  private looks = 1.35
  /** He holds a spear and not a sword. */
  spear = false
  grip: Grip = null
  /** Turns the head away from where the body points, in radians. */
  gaze = 0

  constructor(look: Look) {
    const h = (this.h = look.height), child = !!look.child
    // A small child has a big head and short legs.
    const size = (small: number, grown: number) => h * (!child ? grown : look.youth ? (small + grown) / 2 : small)
    const headR = size(0.125, 0.078), leg = size(0.4, 0.47), torso = size(0.3, 0.31), shoulder = size(0.115, 0.125), arm = size(0.165, 0.175), thick = size(0.034, 0.033)
    const skin = look.skin ?? pigment.skin

    const bone = (name: BoneName, x: number, y: number, z = 0, parent?: THREE.Bone) => {
      const b = new THREE.Bone()
      b.name = name
      b.position.set(x, y, z)
      parent?.add(b)
      return b
    }
    const hips = bone('hips', 0, leg)
    const chest = bone('chest', 0, torso * 0.45, 0, hips)
    const head = bone('head', 0, torso * 0.6, 0, chest)
    const armL = bone('armL', shoulder, torso * 0.42, 0, chest), foreL = bone('foreL', 0, -arm, 0, armL)
    const armR = bone('armR', -shoulder, torso * 0.42, 0, chest), foreR = bone('foreR', 0, -arm, 0, armR)
    const thighL = bone('thighL', h * 0.05, 0, 0, hips), shinL = bone('shinL', 0, -leg * 0.5, 0, thighL)
    const thighR = bone('thighR', -h * 0.05, 0, 0, hips), shinR = bone('shinR', 0, -leg * 0.5, 0, thighR)
    this.bones = { hips, chest, head, armL, foreL, armR, foreR, thighL, shinL, thighR, shinR }
    this.rest = { chest: chest.position.y, head: head.position.y }
    hips.updateMatrixWorld(true)

    const parts: THREE.BufferGeometry[] = []
    /** Adds a shape at a bone. It is modelled relative to that bone. */
    const add = (at: BoneName, g: THREE.BufferGeometry, colour: number, shade = 0.8) => {
      g.applyMatrix4(this.bones[at].matrixWorld)
      const dark = new THREE.Color(colour).multiplyScalar(shade).getHex()
      parts.push(bind(tint(g, colour, dark), BONES.indexOf(at)))
    }
    for (const side of ['L', 'R'] as const) {
      add(`arm${side}`, tube(thick * 1.25, thick, arm), skin)
      add(`fore${side}`, tube(thick, thick * 0.78, arm * 0.92), skin)
      add(`fore${side}`, new THREE.SphereGeometry(thick * 1.12, 7, 6).scale(0.8, 1.25, 1).translate(0, -arm * 1.02, 0), skin)
      // Under a long cloth the leg has the colour of the cloth. Where it presses through in a wide stance, that is a fold and not a hole.
      add(`thigh${side}`, child ? tube(thick * 1.75, thick * 1.3, leg * 0.5) : tube(thick * 1.75, thick * 1.46, leg * 0.51), child ? skin : look.cloth)
      add(`shin${side}`, tube(thick * 1.3, thick * 0.82, leg * 0.45), skin)
      add(`shin${side}`, new THREE.SphereGeometry(thick * 1.15, 7, 6).scale(0.85, 0.62, 1.9).translate(0, -leg * 0.47, thick * 0.9), skin)
      // Bangles, as in the old paintings.
      add(`fore${side}`, new THREE.TorusGeometry(thick * 0.95, thick * 0.22, 5, 10).rotateX(Math.PI / 2).translate(0, -arm * 0.8, 0), pigment.gold)
    }

    // Upper body: children wear a wrap to the shoulder, men a bare chest and a cloth at the waist.
    const upper = new THREE.SphereGeometry(1, 12, 9).scale(shoulder * 0.98, torso * 0.42, h * 0.075).translate(0, torso * 0.12, 0)
    add('chest', upper, child || look.robe ? look.cloth : skin)
    add('hips', new THREE.SphereGeometry(1, 12, 8).scale(shoulder * 0.86, torso * 0.36, h * 0.075).translate(0, torso * 0.18, 0), child || look.robe ? look.cloth : skin)
    add('chest', new THREE.CylinderGeometry(thick * 1.05, thick * 1.2, h * 0.07, 8).translate(0, torso * 0.5, 0), skin)

    // The skirt moves partly with the legs.
    const skirt = (top: number, bottom: number, r1: number, r2: number, colour: number) => {
      const g = new THREE.CylinderGeometry(r1, r2, top - bottom, 16, 3).translate(0, (top + bottom) / 2, 0).scale(1, 1, 0.82)
      g.applyMatrix4(hips.matrixWorld)
      tint(g, colour, new THREE.Color(colour).multiplyScalar(0.72).getHex())
      const p = g.attributes.position!, index: number[] = [], weight: number[] = []
      for (let i = 0; i < p.count; i++) {
        const down = clamp((leg - p.getY(i)) / (leg * 0.5), 0, 1) * 0.72, left = clamp(p.getX(i) / (h * 0.1) + 0.5, 0, 1)
        index.push(BONES.indexOf('hips'), BONES.indexOf('thighL'), BONES.indexOf('thighR'), 0)
        weight.push(1 - down, down * left, down * (1 - left), 0)
      }
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(index, 4))
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weight, 4))
      parts.push(g)
    }
    const hem = -leg * (child ? 0.42 : look.robe ? 0.8 : 0.55)
    skirt(torso * 0.3, hem, shoulder * 0.86, shoulder * 1.22, look.cloth)
    skirt(hem + h * 0.035, hem - h * 0.012, shoulder * 1.2, shoulder * 1.26, look.trim)
    add('hips', new THREE.CylinderGeometry(shoulder * 0.9, shoulder * 0.93, h * 0.035, 14).scale(1, 1, 0.84).translate(0, torso * 0.26, 0), look.trim)
    if (child || look.robe) add('chest', new THREE.TorusGeometry(shoulder * 0.8, thick * 0.5, 6, 14).scale(1, 1.15, 0.66).rotateZ(0.7).translate(0, torso * 0.12, 0), look.trim)
    else add('chest', new THREE.TorusGeometry(shoulder * 0.52, thick * 0.3, 5, 14).rotateX(1.15).translate(0, torso * 0.36, h * 0.028), pigment.gold)

    // Head.
    const up = headR * 1.12
    add('head', new THREE.SphereGeometry(headR, 14, 11).scale(0.92, 1.1, 0.96).translate(0, up, 0), skin, 0.9)
    for (const x of [-1, 1]) add('head', new THREE.SphereGeometry(headR * 0.23, 6, 5).scale(0.5, 1.25, 0.8).translate(x * headR * 0.93, up * 0.94, 0), skin)
    add('head', new THREE.ConeGeometry(headR * 0.13, headR * 0.34, 5).rotateX(-0.35).translate(0, up * 0.94, headR * 0.96), skin)
    const hair = look.greyHair ? 0xb9ada0 : pigment.hair
    add('head', new THREE.SphereGeometry(headR * 1.07, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(0.95, 1.1, 1).rotateX(-0.42).translate(0, up * 1.04, -headR * 0.05), hair)
    if (look.hair === 'knot') add('head', new THREE.SphereGeometry(headR * 0.42, 9, 7).scale(1, 0.9, 1).translate(headR * 0.15, up + headR * 1.18, -headR * 0.28), hair)
    if (look.hair === 'long') add('head', new THREE.SphereGeometry(headR * 0.85, 9, 7).scale(1, 1.35, 0.55).translate(0, up * 0.55, -headR * 0.72), hair)
    if (look.beard) add('head', new THREE.SphereGeometry(headR * 0.62, 9, 7).scale(1, 0.95, 0.62).translate(0, up * 0.3, headR * 0.52), hair)
    if (look.sword) {
      add('foreR', new THREE.BoxGeometry(thick * 0.5, thick * 0.4, h * 0.42).translate(0, -arm * 1.05, h * 0.25), 0xd8d4c4, 0.85)
      add('foreR', new THREE.BoxGeometry(thick * 2.6, thick * 0.7, thick * 0.7).translate(0, -arm * 1.05, h * 0.035), pigment.gold)
    }

    const geometry = mergeGeometries(parts.map(p => { p.deleteAttribute('uv'); return p }))
    const skeleton = new THREE.Skeleton(BONES.map(name => this.bones[name]))
    const body = new THREE.SkinnedMesh(geometry, bodyPaint), line = new THREE.SkinnedMesh(geometry, bodyInk)
    body.add(hips)
    body.bind(skeleton)
    line.bind(skeleton, body.bindMatrix)
    body.frustumCulled = line.frustumCulled = false

    face ??= new THREE.MeshBasicMaterial({ map: faceTexture(false), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })
    stern ??= new THREE.MeshBasicMaterial({ map: faceTexture(true), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })
    const mask = new THREE.Mesh(new THREE.SphereGeometry(headR * 1.02, 14, 10, Math.PI / 2 - 0.95, 1.9, 0.95, 1.35), look.stern ? stern : face)
    mask.scale.set(0.92, 1.1, 0.96)
    mask.position.y = up
    head.add(mask)

    if (look.shawl !== undefined) {
      const g = new THREE.TorusGeometry(shoulder * 0.95, thick * 0.95, 6, 18).scale(1, 1.25, 0.62).rotateZ(-0.75).translate(0, torso * 0.1, 0)
      const shawl = new THREE.Mesh(tint(g, look.shawl), bodyPaint)
      shawl.add(new THREE.Mesh(g, ink(0.01)))
      chest.add(shawl)
      this.shawl = shawl
    }

    // Swimming turns the body round its middle, not round the feet.
    const middle = h * 0.72
    body.position.y = line.position.y = -middle
    this.tilt.position.y = middle
    this.tilt.add(body, line)
    this.group.add(this.tilt)
    this.wrist.position.y = -arm * 1.02
    foreR.add(this.wrist)
    this.buckler.position.y = -arm * 0.62
    foreL.add(this.buckler)
  }

  /** Puts something in his hand, or on any other bone. */
  hold(thing: THREE.Object3D, on: BoneName = 'foreR') { this.bones[on].add(thing) }

  /** Puts a weapon in his right hand. It is modelled from 0 along z. */
  arm(weapon: THREE.Object3D) { this.wrist.add(weapon) }

  /** Puts a shield on his left arm. It is modelled round 0, and looks along z. */
  shield(thing: THREE.Object3D) { this.buckler.add(thing) }

  set wearsShawl(on: boolean) { if (this.shawl) this.shawl.visible = on }

  /** Moves the body. `speed` is in metres per second. `amount` is how far a blow or a bow has come, and how steeply he dives. */
  animate(pose: Pose, dt: number, speed = 0, amount = 0) {
    const b = this.bones, walking = pose === 'walk' || pose === 'run' || pose === 'limp' || pose === 'low'
    const rate = walking ? (speed / this.h) * (pose === 'run' ? 2.9 : 3.5) : pose === 'swim' ? 3.4 + speed : pose === 'dive' ? 5.5 : pose === 'play' ? 5 : pose === 'panting' ? 7 : 1.7
    this.phase += dt * rate
    const s = Math.sin(this.phase), c = Math.cos(this.phase), blend = 1 - Math.exp(-dt * 12)
    let quick = blend, up = this.spear ? Math.PI / 2 : pose === 'run' ? 0.75 : -0.62, across = 0, shield = 1.35
    const to = (name: BoneName, x: number, z = 0, y = 0, blend = quick) => {
      const r = b[name].rotation
      if (name === 'head') y += this.gaze * 0.65
      if (name === 'chest') y += this.gaze * 0.35
      r.x = lerp(r.x, x, blend); r.y = lerp(r.y, y, blend); r.z = lerp(r.z, z, blend)
    }
    let pitch = 0, bob = 0, lean = 0
    switch (pose) {
      case 'walk': case 'run': {
        const stride = pose === 'run' ? 0.95 : 0.55, bend = pose === 'run' ? 1.35 : 0.75
        to('thighL', -s * stride - 0.08); to('thighR', s * stride - 0.08)
        to('shinL', Math.max(0, c) * bend + 0.1); to('shinR', Math.max(0, -c) * bend + 0.1)
        to('armL', s * stride * 0.85, 0.14); to('armR', -s * stride * 0.85, -0.14)
        to('foreL', pose === 'run' ? -1.25 : -0.35); to('foreR', pose === 'run' ? -1.25 : -0.35)
        to('chest', pose === 'run' ? 0.2 : 0.05, 0, s * 0.12); to('head', pose === 'run' ? -0.14 : 0)
        bob = Math.abs(c) * this.h * (pose === 'run' ? 0.035 : 0.014)
        break
      }
      case 'limp': {
        // The left foot is sore. He hardly puts it down, and drops onto the right one.
        const sore = Math.max(0, s)
        to('thighL', -0.3 * s - 0.2); to('thighR', 0.5 * s - 0.05)
        to('shinL', 0.5 + 0.35 * Math.max(0, c)); to('shinR', Math.max(0, -c) * 0.7 + 0.08)
        to('armL', 0.15 - 0.2 * s, 0.35); to('armR', -0.35 * s, -0.3)
        to('foreL', -0.5); to('foreR', -0.4)
        to('chest', 0.16, -0.12 * sore, 0.06 * s); to('head', -0.06, 0.08 * sore)
        bob = -sore * this.h * 0.035
        break
      }
      case 'low': case 'crouch': {
        const step = pose === 'low' ? s * 0.42 : 0, lift = pose === 'low' ? 0.35 : 0
        lean = 0.62
        to('thighL', -1.72 - step); to('thighR', -1.72 + step)
        to('shinL', 1.86 + Math.max(0, c) * lift); to('shinR', 1.86 + Math.max(0, -c) * lift)
        to('armL', -0.95 + step * 0.9, 0.18); to('armR', -0.95 - step * 0.9, -0.18)
        to('foreL', -0.55); to('foreR', -0.55)
        to('chest', 0.3, 0, step * 0.12); to('head', -0.72)
        bob = -this.h * 0.165 + Math.abs(step) * 0.03
        break
      }
      case 'sit': case 'flute': case 'eat': {
        to('thighL', -1.42, 0.85); to('thighR', -1.42, -0.85); to('shinL', 2.1, -0.5); to('shinR', 2.1, 0.5)
        if (pose === 'flute') {
          // The flute points to his right. His left hand is near the mouth.
          const finger = 0.05 * Math.sin(this.phase * 3.1)
          to('armL', -0.95, -0.42, 0.1); to('foreL', -1.75 + finger, -0.55)
          to('armR', -1.05, -0.5, 0.2); to('foreR', -1.5 - finger, -0.1)
          to('chest', 0.05 + 0.03 * s, 0.03 * c); to('head', 0.1 + 0.05 * s, 0.05 * c, -0.12)
        } else if (pose === 'eat') {
          const up = amount * clamp(Math.sin(this.phase * 0.9) * 1.6, 0, 1)
          to('armL', -0.5, 0.2); to('foreL', -0.7, -0.3); to('armR', -0.62 - 0.5 * up, -0.12 - 0.1 * up); to('foreR', -0.5 - 1.55 * up, 0.25 + 0.15 * up)
          to('chest', 0.26 - 0.08 * up); to('head', 0.42 - 0.25 * up)
        } else {
          to('armL', -0.55, 0.2); to('armR', -0.55, -0.2); to('foreL', -0.75, -0.3); to('foreR', -0.75, 0.3)
          to('chest', 0.1 + 0.015 * s); to('head', 0.05, 0, 0.2 * Math.sin(this.phase * 0.3))
        }
        bob = -this.h * 0.43
        break
      }
      case 'reap': {
        const cut = Math.sin(this.phase * 1.7)
        lean = 0.55
        to('thighL', -0.95, 0.12); to('thighR', -0.5, -0.1); to('shinL', 0.55); to('shinR', 0.35)
        to('armL', -1.0, 0.2); to('foreL', -0.35); to('armR', -0.95, -0.25 + 0.4 * cut); to('foreR', -0.45, 0.2 * cut)
        to('chest', 0.5, 0, 0.2 * cut); to('head', -0.35)
        bob = -this.h * 0.05
        break
      }
      case 'point':
        to('armL', 0.03 * s - 0.05, 0.12); to('foreL', -0.15); to('armR', -1.45 + 0.04 * s, -0.1); to('foreR', -0.08)
        to('thighL', 0, 0.04); to('thighR', 0, -0.04); to('shinL', 0.03); to('shinR', 0.03)
        to('chest', 0.03, 0, 0.12); to('head', 0.05)
        break
      case 'swim':
        pitch = 1.12
        to('armL', -1.9 + s * 0.75, 0.5 + 0.45 * c); to('armR', -1.9 + s * 0.75, -0.5 - 0.45 * c)
        to('foreL', -0.55 + 0.45 * c); to('foreR', -0.55 + 0.45 * c)
        to('thighL', 0.1 + 0.4 * c, 0.12); to('thighR', 0.1 - 0.4 * c, -0.12); to('shinL', 0.45 - 0.35 * c); to('shinR', 0.45 + 0.35 * c)
        to('chest', -0.1); to('head', -0.85)
        break
      case 'dive':
        pitch = 1.5 - amount * 0.75
        to('armL', -2.75 + 0.35 * s, 0.2 + 0.25 * c); to('armR', -2.75 + 0.35 * s, -0.2 - 0.25 * c)
        to('foreL', -0.12); to('foreR', -0.12)
        to('thighL', 0.38 * s, 0.05); to('thighR', -0.38 * s, -0.05); to('shinL', 0.3 - 0.28 * s); to('shinR', 0.3 + 0.28 * s)
        to('chest', 0.04 * s); to('head', -0.4)
        break
      case 'float':
        pitch = 0.18
        to('armL', -0.35 + 0.2 * s, 1.05 + 0.25 * c); to('armR', -0.35 - 0.2 * s, -1.05 - 0.25 * c)
        to('foreL', -0.4); to('foreR', -0.4)
        to('thighL', -0.4 + 0.35 * s, 0.15); to('thighR', -0.4 - 0.35 * s, -0.15); to('shinL', 0.8); to('shinR', 0.8)
        to('chest', 0); to('head', -0.12)
        break
      case 'wave': case 'play': {
        const jump = pose === 'play' ? Math.max(0, Math.sin(this.phase)) : 0
        bob = jump * this.h * 0.13
        to('armL', -2.6, 0.35 + 0.35 * s); to('armR', pose === 'play' ? -2.4 : -0.05, pose === 'play' ? -0.35 + 0.3 * s : -0.12)
        to('foreL', -0.4 - 0.3 * c); to('foreR', -0.3)
        to('thighL', -jump * 0.5); to('thighR', -jump * 0.2); to('shinL', jump * 0.9); to('shinR', jump * 0.6)
        to('chest', 0, 0.05 * s); to('head', -0.1)
        break
      }
      case 'stand': case 'search': {
        const looking = pose === 'search' ? 1 : 0.25
        to('armL', 0.03 * s - 0.05, 0.12); to('armR', looking > 0.5 ? -0.5 : 0.03 * s - 0.05, -0.12)
        to('foreL', -0.15); to('foreR', looking > 0.5 ? -0.5 : -0.15)
        to('thighL', 0, 0.04); to('thighR', 0, -0.04); to('shinL', 0.03); to('shinR', 0.03)
        to('chest', 0.015 * s); to('head', looking * 0.16, 0, looking * 0.8 * Math.sin(this.phase * 0.42))
        break
      }
      default: {
        const held = stand(pose, amount, this.spear), steps = clamp(speed / 1.6, 0, 1), step = s * 0.36 * steps, breath = (pose === 'panting' ? 0.09 : 0.025) * Math.sin(this.phase)
        quick = 1 - Math.exp(-dt * held.quick)
        // His feet stand apart, the left one in front.
        const bent = held.sinks * 9
        to('thighL', -0.34 - bent * 0.55 - step, 0.1); to('thighR', 0.22 - bent * 0.45 + step, -0.1)
        to('shinL', 0.2 + bent + Math.max(0, c) * 0.5 * steps); to('shinR', 0.24 + bent * 0.9 + Math.max(0, -c) * 0.5 * steps)
        for (const [name, [x, z, y]] of Object.entries(held.bones) as [BoneName, [number, number, number]][]) to(name, x + (name === 'chest' ? breath : 0), z, y)
        up = held.blade.up; across = held.blade.across; lean = held.lean; shield = held.shield
        bob = -held.sinks * this.h - 0.012 * this.h
      }
    }
    if (this.grip) {
      // Undo what the walk does to the arms.
      const settle = (name: BoneName, x: number, z = 0) => b[name].rotation.set(x, 0, z)
      settle('armR', this.grip === 'staff' ? -0.32 : -0.62, this.grip === 'staff' ? -0.16 : 0.1); settle('foreR', this.grip === 'staff' ? -1.25 : -0.95, this.grip === 'staff' ? 0 : 0.35)
      if (this.grip === 'pot') { settle('armL', -0.62, -0.1); settle('foreL', -0.95, -0.35) }
    }
    b.hips.rotation.x = lerp(b.hips.rotation.x, lean, quick)
    this.blade.up = lerp(this.blade.up, up, quick); this.blade.across = lerp(this.blade.across, across, quick)
    this.wrist.rotation.set(-this.blade.up - b.hips.rotation.x - b.chest.rotation.x - b.armR.rotation.x - b.foreR.rotation.x, this.blade.across - b.chest.rotation.y * 0.8, 0)
    if (this.buckler.children.length) {
      // Undo what the arm does to it.
      this.looks = lerp(this.looks, shield, quick)
      const turn = this.buckler.quaternion.copy(b.hips.quaternion).multiply(b.chest.quaternion).multiply(b.armL.quaternion).multiply(b.foreL.quaternion).invert()
      turn.multiply(new THREE.Quaternion().setFromAxisAngle(UP, this.looks))
    }
    b.chest.position.y = this.rest.chest
    b.head.position.y = this.rest.head
    this.pitch = lerp(this.pitch, pitch, 1 - Math.exp(-dt * 6))
    this.tilt.rotation.x = this.pitch
    // Getting up and down takes a moment. The small steps of a walk do not.
    this.sunk = lerp(this.sunk, Math.min(0, bob), blend)
    this.tilt.position.y = this.h * 0.72 + Math.max(0, bob) + this.sunk
  }
}

/** Long almond eyes and fine brows, after the temple painters. */
function faceTexture(angry: boolean) {
  return canvasTexture(256, 192, g => {
    const line = `#${INK.toString(16)}`
    g.lineCap = 'round'
    for (const side of [-1, 1]) {
      g.save()
      g.translate(128 + side * 50, 78)
      g.scale(side, 1)
      g.beginPath(); g.moveTo(-34, 5); g.quadraticCurveTo(-4, angry ? -17 : -25, 38, -3); g.quadraticCurveTo(0, 23, -34, 5)
      g.fillStyle = '#fff6de'; g.fill()
      g.save(); g.clip()
      g.beginPath(); g.arc(0, -1, 13.5, 0, 7); g.fillStyle = line; g.fill()
      g.beginPath(); g.arc(-4, -6, 3.6, 0, 7); g.fillStyle = '#fff6de'; g.fill()
      g.restore()
      g.strokeStyle = line; g.lineWidth = 6; g.stroke()
      g.beginPath(); g.lineWidth = angry ? 9 : 6.5
      if (angry) { g.moveTo(-36, -18); g.quadraticCurveTo(0, -40, 38, -34) } else { g.moveTo(-32, -29); g.quadraticCurveTo(4, -48, 40, -26) }
      g.stroke()
      g.restore()
    }
    g.strokeStyle = '#7c2418'; g.lineWidth = 8
    g.beginPath()
    if (angry) { g.moveTo(104, 158); g.quadraticCurveTo(128, 149, 152, 158) } else { g.moveTo(103, 150); g.quadraticCurveTo(128, 166, 153, 150) }
    g.stroke()
  })
}
