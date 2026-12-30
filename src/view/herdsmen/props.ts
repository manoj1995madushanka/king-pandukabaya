/** Things that stand only on the pasture. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { FENCE, FIREPLACE, FLUTE, heightAt, HOUSE, SHELTER, SIGNS, SPLIT_ROCK, streamX, VILLAGE } from '../../sim/herdsmen/world'
import { makeFlute, staff } from '../gear'
import { decal, onGround, pad } from '../marks'
import { css, inked, paint, tint } from '../paint'
import { limb, smooth } from '../plants'
import { makeFence, makeGlow, makeHouse } from '../props'
import { clamp, lerp, seededRandom } from '../util'
import { Water } from '../water'

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const painted = () => paint({ vertexColors: true })

/** The stream from the ridge, and the river that it runs into. */
export function makeWater(): Water {
  const stream = new THREE.PlaneGeometry(1, 1, 14, 150), river = new THREE.PlaneGeometry(1, 1, 150, 30)
  const lay = (g: THREE.PlaneGeometry, x: (u: number, z: number) => number, from: number, to: number) => {
    const p = g.attributes.position!
    for (let i = 0; i < p.count; i++) { const z = lerp(from, to, p.getY(i) + 0.5); p.setXYZ(i, x(p.getX(i), z), 0, z) }
  }
  lay(stream, (u, z) => streamX(z) + u * 13, -58, 31)
  lay(river, u => 6 + u * 250, 31, 66)
  // The bank is where the ground crosses the water: depth divided by how steep the ground is.
  const shore = (x: number, z: number) => {
    const depth = -heightAt(x, z), steep = Math.hypot(heightAt(x + 0.1, z) - heightAt(x - 0.1, z), heightAt(x, z + 0.1) - heightAt(x, z - 0.1)) / 0.2
    return clamp(depth / Math.max(steep, 0.12), -3, 3)
  }
  return new Water(mergeGeometries([stream, river]), (x, z) => -heightAt(x, z), shore)
}

/** One great rock, split from top to bottom by the roots of a tree that is long gone. */
export function makeSplitRock(): THREE.Object3D {
  const halves = SPLIT_ROCK.halves.map((h, side) => {
    const out = side ? 1 : -1, high = side ? 3.1 : 3.7, g = new THREE.SphereGeometry(1, 34, 24), p = g.attributes.position!
    // The inner face is flat, and stands 0.7 m from the middle of the way through.
    const face = SPLIT_ROCK.z + out * 0.66 - h.z
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), rough = 1 + 0.07 * Math.sin(x * 5 + side * 2) * Math.cos(y * 4) + 0.05 * Math.sin(z * 9 + y * 6)
      let pz = z * (h.radius + 0.12) * rough
      if (pz * out < face * out) pz = face - out * 0.05 * Math.sin(y * 5 + x * 3)
      p.setXYZ(i, x * (h.radius + 0.1) * rough * (1 - 0.12 * y), Math.sign(y) * Math.abs(y) ** 0.8 * high * rough, pz)
    }
    return tint(smooth(g).translate(h.x, heightAt(h.x, h.z) - 0.4, h.z), 0xcbb794, 0x5c4f41)
  })
  return inked(mergeGeometries(halves), painted(), 0.045)
}

export function makeVillage(): THREE.Group {
  const group = new THREE.Group()
  group.add(makeHouse(HOUSE.x, heightAt(HOUSE.x, HOUSE.z), HOUSE.z, Math.atan2(HOUSE.door.x - HOUSE.x, HOUSE.door.z - HOUSE.z), true))
  for (const place of VILLAGE) group.add(makeHouse(place.x, heightAt(place.x, place.z), place.z, place.turn, false))
  group.add(makeFence(FENCE, heightAt))
  return group
}

/** A roof of palm leaves on four sticks, open towards the fire. */
export function makeShelter(): THREE.Group {
  const group = new THREE.Group(), random = seededRandom(17)
  const sticks = [[-1.5, 1.95, 1.1], [1.5, 1.95, 1.1], [-1.5, 0.75, -1.3], [1.5, 0.75, -1.3]].map(([x, y, z]) => limb(v(x!, -0.2, z!), v(x!, y!, z!), 0.075, 0.06, 0.05))
  const beams = [limb(v(-1.8, 1.95, 1.1), v(1.8, 1.95, 1.1), 0.06, 0.05), limb(v(-1.8, 0.75, -1.3), v(1.8, 0.75, -1.3), 0.06, 0.05)]
  const mat = new THREE.BoxGeometry(2.5, 0.07, 1.5).translate(0, 0.04, -0.2)
  group.add(inked(mergeGeometries([...[...sticks, ...beams].map(g => tint(g, 0x9a6c42, 0x5e3b22)), tint(mat, 0xd9b877)]), painted(), 0.02))
  // Leaves in four rows, each lying over the one below.
  const leaves: THREE.BufferGeometry[] = []
  for (let row = 0; row < 4; row++) for (let i = 0; i < 13; i++) {
    const g = new THREE.PlaneGeometry(0.42, 1.15, 2, 3), p = g.attributes.position!
    for (let j = 0; j < p.count; j++) p.setXYZ(j, p.getX(j) * (0.55 + 0.45 * Math.cos(p.getY(j) * 1.2)), p.getY(j), -Math.abs(p.getX(j)) * 0.35)
    const t = (row + 0.25) / 4
    leaves.push(tint(g, 0xd6ab5c, 0x8c6a35).rotateX(-1.12 + random() * 0.08).rotateY(random() * 0.16 - 0.08).translate(-1.85 + i * 0.308, lerp(0.72, 2.12, t) + 0.05 * row, lerp(-1.5, 1.25, t)))
  }
  const roof = mergeGeometries(leaves)
  roof.computeVertexNormals()
  group.add(inked(roof, paint({ vertexColors: true, side: THREE.DoubleSide }), 0.016))
  group.position.set(SHELTER.x, heightAt(SHELTER.x, SHELTER.z), SHELTER.z)
  group.rotation.y = Math.atan2(FIREPLACE.x - SHELTER.x, FIREPLACE.z - SHELTER.z)
  return group
}

/** Stones and wood. Nobody has lit it yet: that is why the boy is sent home for fire. */
export function makeFireplace(): { group: THREE.Group; burnt: THREE.Object3D; fresh: THREE.Object3D } {
  const group = new THREE.Group(), stones: THREE.BufferGeometry[] = []
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785, g = new THREE.SphereGeometry(0.17 + (i % 3) * 0.03, 8, 6).scale(1, 0.75, 1.2)
    stones.push(tint(smooth(g.rotateY(-a).translate(Math.cos(a) * 0.62, 0.08, Math.sin(a) * 0.62)), 0xb09c7e, 0x5f5344))
  }
  const wood = (top: number, bottom: number) => inked(mergeGeometries(Array.from({ length: 7 }, (_, i) => {
    const a = i * 0.9
    return tint(limb(v(Math.cos(a) * 0.5, 0.05, Math.sin(a) * 0.5), v(Math.cos(a + 2.6) * 0.1, 0.48, Math.sin(a + 2.6) * 0.1), 0.05, 0.035, 0.03), top, bottom)
  })), painted(), 0.014)
  const fresh = wood(0xa97b4c, 0x7a5230), burnt = wood(0x3b2d28, 0x1d1513)
  burnt.scale.y = 0.4
  group.add(inked(mergeGeometries(stones), painted(), 0.016), fresh, burnt)
  // Logs to sit on.
  const seats = [[-1.9, 0.6, 1.1], [1.2, 2.1, 0.2]].map(([x, z, turn]) => tint(limb(v(-0.8, 0.17, 0), v(0.8, 0.19, 0), 0.2, 0.17, 0.05, 9, 5).rotateY(turn!).translate(x!, 0, z!), 0xa3764a, 0x5e3d25))
  group.add(inked(mergeGeometries(seats), painted(), 0.025))
  group.position.set(FIREPLACE.x, heightAt(FIREPLACE.x, FIREPLACE.z), FIREPLACE.z)
  return { group, burnt, fresh }
}

/** Flowers for somebody who is about to marry. */
export function makeGarland(wide: number): THREE.Object3D {
  const flowers = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2
    return tint(new THREE.SphereGeometry(wide * 0.15, 6, 5).translate(Math.cos(a) * wide, Math.sin(a) * wide * 1.25 - wide * 0.5, Math.max(0, -Math.sin(a)) * wide * 0.12), [0xf6a63a, 0xfff2dc, 0xe5543a][i % 3]!)
  })
  return inked(mergeGeometries(flowers), painted(), 0.006)
}

/** A clay pot with glowing coals, and the smoke that shows where Sena is. */
export function makeFirePot(): THREE.Group {
  const pot = new THREE.LatheGeometry([[0, 0], [0.09, 0.01], [0.14, 0.08], [0.12, 0.17], [0.09, 0.19], [0.11, 0.23]].map(([a, b]) => new THREE.Vector2(a, b)), 14)
  const group = inked(tint(pot, 0xc4643a, 0x7d3319), paint({ vertexColors: true, side: THREE.DoubleSide }), 0.008)
  const coals = new THREE.Mesh(new THREE.CircleGeometry(0.095, 12).rotateX(-Math.PI / 2).translate(0, 0.185, 0), new THREE.MeshBasicMaterial({ color: 0xff8a3a }))
  const glow = makeGlow(0xff9a4a, 0.7)
  glow.position.y = 0.24
  group.add(coals, glow)
  return group
}

/** What is left at dusk. */
export function makeStaffsOnGround(): THREE.Object3D {
  const spots = [[57.2, 9.6, 0.4], [61.6, 8.3, 2.0], [58.9, 6.9, 1.2]] as const
  return inked(mergeGeometries(spots.map(([x, z, turn]) => staff().translate(0, -0.87, 0).rotateX(Math.PI / 2).rotateY(turn).translate(x, heightAt(x, z) + 0.05, z))), painted(), 0.012)
}

export function makeFluteOnGround(): THREE.Object3D {
  const flute = makeFlute()
  flute.position.set(FLUTE.x, heightAt(FLUTE.x, FLUTE.z) + 0.04, FLUTE.z)
  flute.rotation.y = 0.6
  flute.scale.setScalar(1.25)
  return flute
}

/** Footprints of many men, all going the same way. */
const menPrints = () => decal(g => {
  const random = seededRandom(71)
  for (let i = 0; i < 17; i++) {
    const x = 22 + random() * 212, y = 26 + random() * 204, turn = random() * 0.36 - 0.18
    g.save(); g.translate(x, y); g.rotate(turn)
    g.fillStyle = css(0x3e2414, 0.62)
    pad(g, 0, -5, 7, 11); pad(g, 0, 11, 5.4, 8)
    for (let toe = 0; toe < 5; toe++) pad(g, -6 + toe * 3, -19 + Math.abs(toe - 1) * 1.4, 1.9, 2.4)
    g.restore()
  }
})

/** Mud with the track of a dog that is much bigger than Kalu. */
const dogPrints = () => decal(g => {
  const mud = g.createRadialGradient(128, 128, 30, 128, 128, 126)
  mud.addColorStop(0, css(0x5d3f26, 0.9)); mud.addColorStop(0.7, css(0x6b4a2c, 0.75)); mud.addColorStop(1, css(0x6b4a2c, 0))
  g.fillStyle = mud; g.fillRect(0, 0, 256, 256)
  for (const [x, y] of [[92, 206], [140, 158], [104, 106], [152, 56]] as const) {
    g.fillStyle = css(0x20110a, 0.9)
    pad(g, x, y, 15, 12)
    for (let toe = 0; toe < 4; toe++) {
      const a = -2.35 + toe * 0.52
      pad(g, x + Math.cos(a) * 23, y + Math.sin(a) * 23, 5.6, 8, a + Math.PI / 2)
      pad(g, x + Math.cos(a) * 34, y + Math.sin(a) * 34, 1.6, 3.4, a + Math.PI / 2)
    }
  }
})

/** Two halves of a hoof, again and again. */
export const deerPrints = () => decal(g => {
  const earth = g.createRadialGradient(128, 128, 20, 128, 128, 124)
  earth.addColorStop(0, css(0xb07b45, 0.95)); earth.addColorStop(0.75, css(0xb58449, 0.7)); earth.addColorStop(1, css(0xb58449, 0))
  g.fillStyle = earth; g.fillRect(0, 0, 256, 256)
  g.fillStyle = css(0x2e170c, 0.95)
  for (const [x, y] of [[104, 212], [150, 170], [106, 126], [152, 84], [110, 42]] as const) for (const side of [-1, 1]) {
    g.beginPath(); g.moveTo(x + side * 3, y + 15); g.quadraticCurveTo(x + side * 17, y + 8, x + side * 5, y - 18); g.quadraticCurveTo(x + side * 1, y - 2, x + side * 3, y + 15); g.fill()
  }
})

/** The signs that strangers are here. Nothing points them out. */
export function makeSigns(): THREE.Group {
  const group = new THREE.Group(), { prints, dog, ashes } = SIGNS
  group.add(onGround(heightAt, prints, 3.6, -Math.PI / 2 + 0.1, menPrints()), onGround(heightAt, dog, 1.9, 0.5, dogPrints()))
  group.add(onGround(heightAt, ashes, 2, 0, decal(g => {
    const random = seededRandom(19), ash = g.createRadialGradient(128, 128, 10, 128, 128, 120)
    ash.addColorStop(0, css(0xd8cfc4, 0.98)); ash.addColorStop(0.5, css(0x8b8078, 0.92)); ash.addColorStop(0.8, css(0x3a2c26, 0.75)); ash.addColorStop(1, css(0x3a2c26, 0))
    g.fillStyle = ash; g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 60; i++) { g.fillStyle = css(i % 2 ? 0x241914 : 0xe9e2d8, 0.6); const a = random() * 7, r = random() * 74; pad(g, 128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 2 + random() * 6, 1 + random() * 3, a) }
  })))
  const sticks = [0.3, 1.6, 2.9, 4.4].map(a => tint(limb(v(Math.cos(a) * 0.12, 0.05, Math.sin(a) * 0.12), v(Math.cos(a) * 0.62, 0.07, Math.sin(a) * 0.62), 0.045, 0.035), 0x2b1f1a, 0x15100e))
  const wood = inked(mergeGeometries(sticks), painted(), 0.012)
  wood.position.set(ashes.x, heightAt(ashes.x, ashes.z), ashes.z)
  group.add(wood)
  return group
}
