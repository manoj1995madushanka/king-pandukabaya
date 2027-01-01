/** What people carry. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasTexture, INK, ink, inked, paint, pigment, tint } from './paint'
import { limb } from './plants'

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const painted = () => paint({ vertexColors: true })

export const staff = (long = 1.75) => tint(limb(v(0, 0, 0), v(0, long, 0), 0.026, 0.02, 0.03, 6, 6), 0xb48552, 0x7a5230)

/** A spear with a red cloth, or one in another colour, high enough to be seen over the tall grass. It stands on the ground beside whoever holds it. */
export function makeSpear(colour = 0xd8402a): THREE.Group {
  const blade = new THREE.ConeGeometry(0.045, 0.3, 4).scale(1, 1, 0.4).translate(0, 2.72, 0)
  const flag = new THREE.PlaneGeometry(0.34, 0.24, 4, 2).translate(0.18, 2.42, 0), p = flag.attributes.position!
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.045 * Math.sin(p.getX(i) * 17))
  const spear = inked(mergeGeometries([staff(2.6), tint(blade, 0xe6e0cf, 0x8f8a7c)]), painted(), 0.01)
  spear.add(new THREE.Mesh(tint(flag, colour, colour === 0xd8402a ? 0xa8261a : new THREE.Color(colour).multiplyScalar(0.72).getHex()), paint({ vertexColors: true, side: THREE.DoubleSide })))
  return spear
}
export const makeStaff = () => inked(staff(), painted(), 0.01)

/** Turns a staff or a spear that stands on y = 0 so that it fits the hand of somebody this tall. */
export function inHand(thing: THREE.Object3D, height: number): THREE.Object3D {
  const holder = new THREE.Group()
  thing.rotation.x = Math.PI / 2
  thing.position.z = -height * 0.56
  holder.add(thing)
  holder.position.y = -height * 0.17
  return holder
}

/** A bow, carried across the back. */
export function makeBow(): THREE.Object3D {
  const wood = tint(new THREE.TorusGeometry(0.62, 0.018, 6, 24, 1.9).rotateZ(-0.95).translate(-0.42, 0, 0), 0x7a4a2c), string = tint(limb(v(-0.06, -0.5, 0), v(-0.06, 0.5, 0), 0.005, 0.005, 0, 4, 1), 0xe8dcc0)
  const bow = inked(mergeGeometries([wood, string]), painted(), 0.008)
  bow.rotation.z = 0.6
  return bow
}

/** Datta's flute: bamboo with a red thread. It lies along x, and the mouth is at the middle. */
export function makeFlute(): THREE.Group {
  const parts = [tint(new THREE.CylinderGeometry(0.017, 0.017, 0.52, 8).rotateZ(Math.PI / 2), 0xd9b063, 0xb98b45)]
  for (const x of [-0.2, 0.08, 0.2]) parts.push(tint(new THREE.CylinderGeometry(0.021, 0.021, 0.022, 8).rotateZ(Math.PI / 2).translate(x, 0, 0), pigment.red))
  for (let i = 0; i < 5; i++) parts.push(tint(new THREE.SphereGeometry(0.007, 5, 4).translate(-0.02 + i * 0.045 - 0.12, 0.016, 0), INK))
  return inked(mergeGeometries(parts), painted(), 0.007)
}

// Weapons. They are modelled from the hand along z, for `Person.arm`.

/** A straight blade that is widest before its point. A wooden one is for learning. */
export function makeSword(wooden = false): THREE.Group {
  const long = wooden ? 0.82 : 0.8, blade = new THREE.BoxGeometry(wooden ? 0.03 : 0.016, 0.06, long, 1, 1, 10).translate(0, 0, long / 2 + 0.08), p = blade.attributes.position!
  for (let i = 0; i < p.count; i++) {
    const t = (p.getZ(i) - 0.08) / long, wide = t > 0.82 ? 1.25 * (1 - (t - 0.82) / 0.18) + 0.02 : 0.8 + 0.45 * Math.sin((t / 0.82) * Math.PI * 0.5) ** 2
    p.setY(i, p.getY(i) * wide)
  }
  const parts = [
    tint(blade, wooden ? 0xdcb478 : 0xefeadb, wooden ? 0xa47844 : 0xa7a598),
    tint(new THREE.CylinderGeometry(0.019, 0.019, 0.17, 7).rotateX(Math.PI / 2), wooden ? 0x9a6a3c : 0x6b2418),
    tint(new THREE.BoxGeometry(0.05, 0.15, 0.03).translate(0, 0, 0.09), wooden ? 0xb98a55 : pigment.gold), tint(new THREE.SphereGeometry(0.03, 7, 6).translate(0, 0, -0.09), wooden ? 0xb98a55 : pigment.gold),
  ]
  return inked(mergeGeometries(parts.map(g => { g.deleteAttribute('uv'); return g })), painted(), 0.009)
}

/** A spear or a staff, held at the height of his hip. */
export function inFist(pole: THREE.Object3D, height: number): THREE.Object3D {
  const holder = new THREE.Group()
  pole.rotation.x = Math.PI / 2
  pole.position.z = -height * 0.56
  holder.add(pole)
  return holder
}

const emblems = new Map<string, THREE.CanvasTexture>()
/** A round shield of wood and hide. It looks along z. `emblem` paints something on its face, which is 256 wide. */
export function makeShield(name: string, emblem: (g: CanvasRenderingContext2D) => void): THREE.Group {
  if (!emblems.has(name)) emblems.set(name, canvasTexture(256, 256, emblem))
  const group = new THREE.Group(), round = new THREE.SphereGeometry(0.62, 22, 5, 0, Math.PI * 2, 0, 0.78).rotateX(Math.PI / 2).translate(0, 0, -0.36), p = round.attributes.position!, uv = round.attributes.uv!
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 0.88, 0.5 + p.getY(i) / 0.88)
  group.add(new THREE.Mesh(round, paint({ map: emblems.get(name)!, side: THREE.DoubleSide })), new THREE.Mesh(round, ink(0.014)))
  group.add(new THREE.Mesh(tint(new THREE.TorusGeometry(0.436, 0.022, 6, 26).translate(0, 0, 0.08), 0x8a5a2c, 0x5b3a22), painted()))
  return group
}

/** An arrow along z, with its point at 0. */
export function makeArrow(): THREE.Group {
  const feathers = [0, 1, 2].map(i => tint(new THREE.PlaneGeometry(0.05, 0.16).rotateX(Math.PI / 2).translate(0.026, 0, -0.72).rotateZ(i * 2.1), 0xf3e2b8, 0xc23b22))
  return inked(mergeGeometries([tint(limb(v(0, 0, -0.82), v(0, 0, -0.08), 0.009, 0.009, 0, 5, 1), 0xd2a868), tint(new THREE.ConeGeometry(0.022, 0.1, 5).rotateX(Math.PI / 2).translate(0, 0, -0.05), 0x5f5a52), ...feathers]), paint({ vertexColors: true, side: THREE.DoubleSide }), 0.006)
}

/** A bow in his left hand. The string and the arrow follow his right hand. */
export class DrawnBow {
  readonly group = new THREE.Group()
  private readonly string: THREE.Mesh[]
  private readonly arrow = makeArrow()

  constructor(hand: number) {
    // The arm points forward, so that forward is -y here, and up is z.
    const curve = new THREE.CatmullRomCurve3([-0.66, -0.5, -0.25, 0, 0.25, 0.5, 0.66].map(z => v(0, 0.24 * (z / 0.66) ** 2 - 0.05 * Math.abs(z / 0.66) ** 6, z)))
    this.group.add(inked(tint(new THREE.TubeGeometry(curve, 20, 0.017, 6), 0x8a5230, 0x5b3220), painted(), 0.008))
    this.string = [0, 1].map(() => new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 1, 4).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0xf6ead0 })))
    this.arrow.rotation.x = Math.PI / 2
    this.group.add(...this.string, this.arrow)
    this.group.position.y = -hand
  }

  /** From 0 to 1. */
  update(pull: number) {
    const back = 0.19 + 0.38 * pull
    this.string.forEach((s, i) => {
      const tip = v(0, 0.19, i ? -0.66 : 0.66), to = v(0, back, 0).sub(tip)
      s.position.copy(tip)
      s.scale.y = to.length()
      s.quaternion.setFromUnitVectors(v(0, 1, 0), to.normalize())
    })
    this.arrow.position.y = back - 0.82
  }
}
