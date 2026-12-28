/** What people carry. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { INK, inked, paint, pigment, tint } from './paint'
import { limb } from './plants'

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const painted = () => paint({ vertexColors: true })

export const staff = (long = 1.75) => tint(limb(v(0, 0, 0), v(0, long, 0), 0.026, 0.02, 0.03, 6, 6), 0xb48552, 0x7a5230)

/** A spear with a red cloth, high enough to be seen over the tall grass. It stands on the ground beside whoever holds it. */
export function makeSpear(): THREE.Group {
  const blade = new THREE.ConeGeometry(0.045, 0.3, 4).scale(1, 1, 0.4).translate(0, 2.72, 0)
  const flag = new THREE.PlaneGeometry(0.34, 0.24, 4, 2).translate(0.18, 2.42, 0), p = flag.attributes.position!
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.045 * Math.sin(p.getX(i) * 17))
  const spear = inked(mergeGeometries([staff(2.6), tint(blade, 0xe6e0cf, 0x8f8a7c)]), painted(), 0.01)
  spear.add(new THREE.Mesh(tint(flag, 0xd8402a, 0xa8261a), paint({ vertexColors: true, side: THREE.DoubleSide })))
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
