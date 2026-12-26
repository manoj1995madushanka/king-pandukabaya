/** Four-legged animals, built and drawn in the same way as the people. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { bind, tube } from './bones'
import { INK, ink, paint, pigment, tint } from './paint'
import { limb } from './plants'
import { makeShade } from './props'
import { clamp, distance, lerp, seededRandom, turnTowards } from './util'

export type AnimalPose = 'stand' | 'graze' | 'alert' | 'growl' | 'sit' | 'walk' | 'run'

export interface Breed {
  /** Height at the shoulder, and from the front legs to the hind legs. */
  height: number
  length: number
  /** How thick the body and the legs are. */
  girth: number
  leg: number
  neck: number
  head: number
  /** How far the neck leans forward: 0 is straight up. */
  lean: number
  back: number
  belly: number
  muzzle?: number
  horns?: 'cow' | 'antlers'
  /** The hump and the loose skin under the neck of the cattle of the island. */
  hump?: boolean
  ears: 'long' | 'pointed' | 'hanging'
  tail: 'tuft' | 'curved' | 'short'
  spots?: boolean
  collar?: number
}

const LEGS = ['legFL', 'legFR', 'legHL', 'legHR'] as const, SHINS = ['shinFL', 'shinFR', 'shinHL', 'shinHR'] as const
const BONES = ['body', 'neck', 'head', 'tail', ...LEGS, ...SHINS] as const
type BoneName = (typeof BONES)[number]

const bodyPaint = paint({ vertexColors: true }), bodyInk = ink(0.013)

export class Animal {
  readonly group = new THREE.Group()
  readonly bones: Record<BoneName, THREE.Bone>
  private readonly breed: Breed
  private readonly bodyY: number
  private phase = Math.random() * 6
  private speed = 0
  private placed = false
  private bob = 0
  private pitch = 0

  constructor(breed: Breed) {
    this.breed = breed
    const { height: h, length: l, girth: g, leg, neck, head, lean, back, belly } = breed, muzzle = breed.muzzle ?? back
    const bodyY = (this.bodyY = h - g * 0.45), upper = bodyY * 0.52, lower = bodyY * 0.48
    const bone = (name: BoneName, x: number, y: number, z: number, parent?: THREE.Bone) => {
      const b = new THREE.Bone()
      b.name = name
      b.position.set(x, y, z)
      parent?.add(b)
      return b
    }
    const body = bone('body', 0, bodyY, 0)
    const neckBone = bone('neck', 0, g * 0.22, l * 0.5, body), headBone = bone('head', 0, neck, 0, neckBone), tail = bone('tail', 0, g * 0.3, -l * 0.6, body)
    neckBone.rotation.x = lean
    headBone.rotation.x = -lean
    const bones = { body, neck: neckBone, head: headBone, tail } as Record<BoneName, THREE.Bone>
    LEGS.forEach((name, i) => {
      bones[name] = bone(name, (i % 2 ? -1 : 1) * g * 0.27, 0, (i < 2 ? 0.45 : -0.47) * l, body)
      bones[SHINS[i]!] = bone(SHINS[i]!, 0, -upper, 0, bones[name])
    })
    this.bones = bones
    body.updateMatrixWorld(true)

    const parts: THREE.BufferGeometry[] = [], spots: THREE.BufferGeometry[] = []
    const add = (at: BoneName, shape: THREE.BufferGeometry, top: number, bottom = new THREE.Color(top).multiplyScalar(0.78).getHex(), to = parts) => {
      const whole = shape.index ? shape.toNonIndexed() : shape
      whole.applyMatrix4(bones[at].matrixWorld)
      whole.deleteAttribute('uv')
      to.push(bind(tint(whole, top, bottom), BONES.indexOf(at)))
    }
    const ball = (rx: number, ry: number, rz: number, x = 0, y = 0, z = 0) => new THREE.SphereGeometry(1, 14, 10).scale(rx, ry, rz).translate(x, y, z)

    // A barrel, with the chest and the hips a little thicker.
    add('body', ball(g * 0.45, g * 0.5, l * 0.66), back, belly)
    add('body', ball(g * 0.43, g * 0.52, l * 0.3, 0, g * 0.02, l * 0.4), back, belly)
    add('body', ball(g * 0.42, g * 0.48, l * 0.28, 0, g * 0.05, -l * 0.42), back, belly)
    if (breed.hump) {
      add('body', ball(g * 0.2, g * 0.3, l * 0.17, 0, g * 0.52, l * 0.38), back)
      add('neck', ball(g * 0.06, neck * 0.62, g * 0.3, 0, neck * 0.42, g * 0.28), belly)
    }
    if (breed.spots) {
      const random = seededRandom(90)
      for (let i = 0; i < 54; i++) {
        const side = i % 2 ? 1 : -1, along = -0.92 + random() * 1.8, up = random() * 1.15 - 0.1
        const round = Math.sqrt(Math.max(0, 1 - along * along)), a = up * 1.2
        add('body', ball(0.008, 0.02, 0.026).rotateZ(side * a).translate(side * Math.cos(a) * round * g * 0.462, Math.sin(a) * round * g * 0.515, along * l * 0.66), 0xfff3dc, 0xfff3dc, spots)
      }
    }
    const throat = g * 0.24
    add('neck', tube(throat, throat * 0.72, neck).rotateX(Math.PI), back, back)
    add('head', ball(head * 0.3, head * 0.32, head * 0.42, 0, 0, head * 0.12), back)
    add('head', ball(head * 0.2, head * 0.2, head * 0.42, 0, -head * 0.1, head * 0.5), muzzle)
    add('head', ball(head * 0.1, head * 0.07, head * 0.06, 0, -head * 0.02, head * 0.88), INK, INK)
    for (const side of [-1, 1]) {
      add('head', ball(head * 0.045, head * 0.06, head * 0.06, side * head * 0.245, head * 0.08, head * 0.32), INK, INK)
      const ear = ball(head * 0.06, head * 0.26, head * 0.13, 0, head * 0.2, 0)
      if (breed.ears === 'long') ear.rotateZ(-side * 1.75)
      if (breed.ears === 'pointed') ear.rotateZ(-side * 0.35)
      if (breed.ears === 'hanging') ear.rotateZ(-side * 2.5)
      add('head', ear.translate(side * head * 0.22, head * 0.2, -head * 0.06), back)
      if (breed.horns === 'cow') {
        const horn = new THREE.CatmullRomCurve3([[0.12, 0.26, 0], [0.34, 0.42, -0.02], [0.4, 0.72, 0.04], [0.26, 0.98, 0.08]].map(([x, y, z]) => new THREE.Vector3(side * x! * head, y! * head, z! * head)))
        const shape = new THREE.TubeGeometry(horn, 10, head * 0.055, 6), p = shape.attributes.position!
        for (let i = 0; i < p.count; i++) {
          const row = Math.floor(i / 7), c = horn.getPointAt(row / 10), thin = 1 - 0.75 * (row / 10)
          p.setXYZ(i, c.x + (p.getX(i) - c.x) * thin, c.y + (p.getY(i) - c.y) * thin, c.z + (p.getZ(i) - c.z) * thin)
        }
        add('head', shape, 0x4a372c, 0xcbb690)
      }
      if (breed.horns === 'antlers') {
        const v = (x: number, y: number, z: number) => new THREE.Vector3(side * x, y, z).multiplyScalar(head)
        for (const [from, to, r] of [[v(0.12, 0.2, 0), v(0.55, 0.9, -0.35), 0.05], [v(0.55, 0.88, -0.34), v(0.5, 1.75, -0.05), 0.042], [v(0.2, 0.34, -0.05), v(0.28, 0.75, 0.35), 0.035], [v(0.55, 1.2, -0.24), v(0.72, 1.62, -0.5), 0.032]] as const) {
          add('head', limb(from, to, r * head, r * head * 0.55, 0.03 * head, 5, 3), 0xe0c79a, 0x9a7450)
        }
      }
    }
    if (breed.collar !== undefined) add('neck', new THREE.TorusGeometry(throat * 0.95, throat * 0.2, 5, 14).rotateX(Math.PI / 2).translate(0, neck * 0.45, 0), breed.collar)
    if (breed.hump) add('neck', ball(0.05, 0.065, 0.05, 0, neck * 0.55, throat * 1.75), pigment.gold)

    const swing = breed.tail === 'tuft' ? h * 0.55 : breed.tail === 'curved' ? h * 0.52 : h * 0.16
    if (breed.tail === 'curved') {
      const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.2, -0.45], [0, 0.65, -0.6], [0, 0.95, -0.35]].map(([x, y, z]) => new THREE.Vector3(x!, y! * swing, z! * swing)))
      add('tail', new THREE.TubeGeometry(curve, 8, g * 0.07, 6), back)
    } else {
      add('tail', tube(g * 0.05, g * 0.03, swing), breed.tail === 'short' ? 0xfff3dc : back)
      if (breed.tail === 'tuft') add('tail', ball(g * 0.07, h * 0.09, g * 0.07, 0, -swing, 0), INK)
    }
    LEGS.forEach((name, i) => {
      const hind = i > 1
      add(name, tube(leg * (hind ? 2 : 1.6), leg * 1.05, upper), back, belly)
      add(SHINS[i]!, tube(leg * 1.02, leg * 0.72, lower * 0.9), belly)
      add(SHINS[i]!, new THREE.CylinderGeometry(leg * 0.8, leg * 1.08, lower * 0.16, 7).translate(0, -lower * 0.94, breed.ears === 'long' ? 0 : leg * 0.35), breed.ears === 'long' ? 0x3a2a22 : back)
    })

    // Spots get no ink line. They are too small for one.
    const outline = mergeGeometries(parts), geometry = spots.length ? mergeGeometries([...parts, ...spots]) : outline
    const skeleton = new THREE.Skeleton(BONES.map(name => bones[name]))
    const skin = new THREE.SkinnedMesh(geometry, bodyPaint), line = new THREE.SkinnedMesh(outline, bodyInk)
    skin.add(body)
    skin.bind(skeleton)
    line.bind(skeleton, skin.bindMatrix)
    skin.frustumCulled = line.frustumCulled = false
    const shade = makeShade(1)
    shade.scale.set(g * 1.9, 1, l * 2.1)
    shade.position.y = 0.03
    this.group.add(skin, line, shade)
  }

  /** Goes to a place. It walks or runs when it moves, and does `still` when it stands. */
  place(at: { x: number; z: number; heading: number }, y: number, dt: number, still: AnimalPose) {
    const g = this.group, moved = distance(g.position.x, g.position.z, at.x, at.z) / Math.max(dt, 0.001)
    // A sudden jump is not a walk: the scene has changed.
    const jumped = !this.placed || moved > 40
    this.speed = jumped ? 0 : lerp(this.speed, moved, 1 - Math.exp(-dt * 10))
    g.position.set(at.x, y, at.z)
    g.rotation.y = jumped ? at.heading : turnTowards(g.rotation.y, at.heading, dt * 7)
    this.placed = true
    const { height } = this.breed
    this.animate(this.speed > 2.6 + height * 1.4 ? 'run' : this.speed > 0.25 ? 'walk' : still, dt)
  }

  private animate(pose: AnimalPose, dt: number) {
    const b = this.bones, { height: h, lean } = this.breed, going = pose === 'walk' || pose === 'run'
    this.phase += dt * (pose === 'run' ? 7 + this.speed * 0.9 : pose === 'walk' ? (this.speed / h) * 3 : 1.6)
    const s = Math.sin(this.phase), c = Math.cos(this.phase), blend = 1 - Math.exp(-dt * (going ? 12 : 6))
    const to = (name: BoneName, x: number, z = 0, y = 0) => {
      const r = b[name].rotation
      r.x = lerp(r.x, x, blend); r.y = lerp(r.y, y, blend); r.z = lerp(r.z, z, blend)
    }
    /** The neck, seen from its natural lean, and the head against the ground. */
    const look = (neck: number, head: number, side = 0) => { to('neck', lean + neck, 0, side * 0.5); to('head', -(lean + neck) + head, 0, side) }
    const legs = (front: number, frontShin: number, hind: number, hindShin: number) => { for (const [i, name] of LEGS.entries()) { to(name, i < 2 ? front : hind); to(SHINS[i]!, i < 2 ? frontShin : hindShin) } }
    let bob = 0, pitch = 0
    const swish = Math.max(0, Math.sin(this.phase * 0.7)) * Math.sin(this.phase * 2.3)
    switch (pose) {
      case 'walk':
        LEGS.forEach((name, i) => {
          // A leg moves together with the one across.
          const t = i === 0 || i === 3 ? 1 : -1
          to(name, -s * t * 0.42)
          to(SHINS[i]!, Math.max(0, c * t) * (i < 2 ? 0.7 : 0.55))
        })
        look(0.05 + 0.04 * Math.sin(this.phase * 2), 0.1)
        bob = Math.abs(c) * h * 0.015
        break
      case 'run':
        LEGS.forEach((name, i) => {
          const t = i < 2 ? s : -s, late = i % 2 ? 0.25 : 0
          to(name, -t * 0.95 - late * 0.3)
          to(SHINS[i]!, Math.max(0, i < 2 ? c : -c) * 1.3 + 0.1)
        })
        look(0.2 + 0.12 * s, 0.05)
        bob = Math.max(0, c) * h * 0.1
        pitch = 0.09 * s
        break
      case 'graze':
        legs(-0.05, 0, 0.03, 0)
        look(Math.PI * 0.72 - lean, 0.75 + 0.07 * Math.sin(this.phase * 2.6), 0.12 * Math.sin(this.phase * 0.31))
        pitch = 0.04
        break
      case 'alert':
        legs(0, 0, 0, 0)
        look(-lean * 0.55, -0.05, 0.1 * Math.sin(this.phase * 0.5))
        break
      case 'growl':
        // The head goes up, and the whole body shakes.
        legs(-0.22, 0.12, 0.2, 0)
        look(-lean * 0.62 + 0.03 * Math.sin(this.phase * 17), -0.22 + 0.06 * Math.sin(this.phase * 19))
        bob = -h * 0.03 + h * 0.006 * Math.sin(this.phase * 23)
        break
      case 'sit':
        for (const [i, name] of LEGS.entries()) { to(name, i < 2 ? 0.5 : -0.95); to(SHINS[i]!, i < 2 ? 0 : 1.5) }
        look(-0.35, 0.3, 0.3 * Math.sin(this.phase * 0.23))
        pitch = -0.5
        bob = -h * 0.17
        break
      default:
        legs(0, 0, 0, 0)
        look(0.04 * s, 0.05, 0.25 * Math.sin(this.phase * 0.27))
    }
    if (this.breed.tail === 'tuft') to('tail', going ? 0.25 : 0.1, swish * 0.5)
    else if (this.breed.tail === 'curved') to('tail', pose === 'growl' ? -0.2 : 0.25, 0, pose === 'growl' ? 0 : 0.5 * Math.sin(this.phase * (going ? 2 : 4)))
    else to('tail', pose === 'alert' || pose === 'run' ? 2.4 : 0.5, 0)
    this.bob = lerp(this.bob, bob, clamp(blend * 1.5, 0, 1))
    this.pitch = lerp(this.pitch, pitch, blend)
    b.body.position.y = this.bodyY + this.bob
    b.body.rotation.x = this.pitch
  }
}
