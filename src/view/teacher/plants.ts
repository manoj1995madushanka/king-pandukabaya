/** Everything that grows on the way to the mountain, except the tall grass. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BANK, EDGE, FOOT, GATE, GREAT_TREE, heightAt, plants, rocks, STONES, tankDistance, TRACKS } from '../../sim/teacher/world'
import type { Point, Rock } from '../../sim/world'
import { inked, paint, pigment, tint } from '../paint'
import { limb, makeForest, makeGrass, makeReeds, smooth } from '../plants'
import { distanceTo, seededRandom } from '../util'
import { fieldDepth, forest, grassEdge, trackDistance, yardDistance } from './ground'

/** How long a strip of the land is. Strips that nobody sees are not drawn. */
const ZONE = 45

/** `rich` adds ink lines and more grass. Turn it off on phones. */
export function makePlants(rich: boolean): THREE.Group {
  const all = new THREE.Group(), random = seededRandom(79)
  all.add(...makeForest(plants, [...rocks, ...makeMountainRocks(random)], heightAt, rich, random, ZONE), makeReeds(tankSide(random), random), makeGreatTree(random))
  // The grass in four parts, so that only what is near the camera costs anything.
  for (const [from, to] of [[EDGE.west, -40], [-40, 10], [10, 60], [60, EDGE.east]] as const) {
    const grass = makeGrass(rich ? 3600 : 1100, heightAt, random, () => anywhere(random, from, to), grows(random))
    grass.frustumCulled = true
    grass.computeBoundingSphere()
    all.add(grass)
  }
  return all
}

const anywhere = (random: () => number, from: number, to: number): Point => ({ x: from + random() * (to - from), z: random() < 0.6 ? 2 + (random() * 2 - 1) * 20 : EDGE.north + random() * (EDGE.south - EDGE.north) })
const grows = (random: () => number) => (x: number, z: number) =>
  tankDistance(x, z) > 1.12 && trackDistance(x, z) > 1.1 && yardDistance(x, z) > 4.8 && fieldDepth(x, z) < -0.8 && grassEdge(x, z) > 0.99 && distanceTo(x, z, FOOT) > 9 &&
  !(x < GATE.x && z > -14 && z < 21 && random() < 0.8) && !TRACKS.some(t => distanceTo(x, z, t) < 0.9) && Math.sin(x * 0.4) * Math.cos(z * 0.45) + random() * 1.4 - forest(x, z) * 0.5 >= 0.2

/** Great stones up the mountain, higher than he can climb. */
const makeMountainRocks = (random: () => number): Rock[] => Array.from({ length: 70 }, () => {
  const size = 1.4 + random() * 3, x = 134 + random() * 66, z = (random() * 2 - 1) * 80
  return { x, z, size, turn: random() * 6.3, radius: size }
})

function tankSide(random: () => number) {
  const spots: THREE.Vector3[] = []
  while (spots.length < 210) {
    const x = -42 + random() * 48, z = -67 + random() * 26, d = tankDistance(x, z)
    // Not where the men walk, nor where he looks for the stones.
    if (d > 0.94 && d < 1.06 && !(z > BANK.z - 4 && x > -33 && x < -3) && STONES.every(s => distanceTo(x, z, s) > 5)) spots.push(new THREE.Vector3(x, heightAt(x, z) - 0.05, z))
  }
  return spots
}

/** A tree so old that its roots stand round it like walls. */
function makeGreatTree(random: () => number): THREE.Object3D {
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), group = new THREE.Group()
  const wood = [limb(v(0, -0.8, 0), v(0.4, 8.5, 0.2), 1.75, 0.95, 0.3, 12, 8)]
  // One gap between the roots is left open: that is where she sits.
  for (let i = 0; i < 9; i++) {
    const a = -1.02 + 0.55 + i * 0.64, out = 2.5 + random() * 1.1
    wood.push(limb(v(Math.sin(a) * 0.9, 3 + random(), Math.cos(a) * 0.9), v(Math.sin(a) * out, -0.5, Math.cos(a) * out), 0.42, 0.34, -0.55, 7, 7))
  }
  for (const [x, z, y] of [[3.6, 0.6, 10.5], [-3.2, 1.4, 10.8], [0.6, 3.6, 10.2], [-0.8, -3.6, 11]] as const) wood.push(limb(v(0.35, 7.4, 0.2), v(x, y, z), 0.6, 0.26, 0.4, 7, 5))
  group.add(inked(mergeGeometries(wood.map(g => tint(g, 0xa58462, 0x5e4430))), paint({ vertexColors: true }), 0.05))
  const crown = [[0.3, 13.4, 0, 3.7], [4, 11.6, 0.8, 2.9], [-3.7, 12, 1.6, 3], [0.8, 11.4, 4.1, 2.8], [-0.9, 12.2, -4, 3], [2.9, 13, -2.6, 2.5], [-2.7, 13.6, -1.4, 2.4]].map(([x, y, z, r], k) => {
    const g = new THREE.SphereGeometry(r, 22, 14), p = g.attributes.position!
    for (let j = 0; j < p.count; j++) {
      const bump = 1 + 0.08 * Math.sin(p.getX(j) * 3 + k) * Math.sin(p.getY(j) * 3.4) + 0.06 * Math.sin(p.getZ(j) * 4 + k)
      p.setXYZ(j, p.getX(j) * bump, p.getY(j) * bump * 0.72, p.getZ(j) * bump)
    }
    return tint(smooth(g.translate(x!, y!, z!)), 0x7f9a45, pigment.leafDark)
  })
  group.add(inked(mergeGeometries(crown), paint({ vertexColors: true }), 0.06))
  group.position.set(GREAT_TREE.x, heightAt(GREAT_TREE.x, GREAT_TREE.z), GREAT_TREE.z)
  return group
}

