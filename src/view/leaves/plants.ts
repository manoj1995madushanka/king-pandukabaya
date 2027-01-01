/** Everything that grows round Ginkanda: the banyan tree, rice in every state, and a few trees on the walls between the fields. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BANYAN, EDGE, heightAt, isMud, LEAVES, plants, rocks, SHEAVES, STRAW, WET_FIELDS } from '../../sim/leaves/world'
import type { Point } from '../../sim/world'
import { inked, paint, pigment, tint, windy } from '../paint'
import { instanced, limb, makeForest, makeGrass, makeReeds, setInstance, smooth } from '../plants'
import { distanceTo, seededRandom } from '../util'
import { isCut, redDepth, roadDistance, somewhereIn, trodden, wallDistance } from './ground'

/** How long a strip of the land is. Strips that nobody sees are not drawn. */
const ZONE = 45
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

/** `rich` adds ink lines and more straw. Turn it off on phones. */
export function makePlants(rich: boolean): THREE.Group {
  const all = new THREE.Group(), random = seededRandom(83)
  all.add(...makeForest(plants, rocks, heightAt, rich, random, ZONE), makeReeds(riverSide(random), random), makeBanyan(random), makeFallenLeaves(random, rich ? 420 : 180), makeSheaves(), makeWetRice(random, rich ? 3200 : 1100))
  for (const [from, to] of [[EDGE.west, -40], [-40, 4], [4, 50], [50, 94]] as const) all.add(strip(makeStubble(random, from, to, rich ? 4200 : 1300)))
  // Green grass only where no plough goes.
  for (const [from, to] of [[EDGE.west, 0], [0, EDGE.east]] as const) all.add(strip(makeGrass(rich ? 2600 : 800, heightAt, random, () => ({ x: from + random() * (to - from), z: -62 + random() * 128 }), (x, z) =>
    !isMud(x, z) && redDepth(x, z) < -0.5 && roadDistance(x, z) > 1.6 && trodden(x, z) > 4 && heightAt(x, z) > 0.2 && (wallDistance(x, z) < 0.9 || distanceTo(x, z, BANYAN) < 9 || Math.abs(x + 15) < 24 && Math.abs(z - 4) < 24 || z < -56 || z > 60 || redDepth(x, z) > -3.4))))
  return all
}

function strip(mesh: THREE.InstancedMesh) { mesh.frustumCulled = true; mesh.computeBoundingSphere(); return mesh }

/** Short straws in rows, which are left when rice has been cut. */
function makeStubble(random: () => number, from: number, to: number, count: number): THREE.InstancedMesh {
  const straws = Array.from({ length: 6 }, (_, i) => {
    const g = new THREE.PlaneGeometry(0.022, 0.2 + (i % 3) * 0.05, 1, 1).translate(0, 0.1, 0).rotateX((i % 2 ? 1 : -1) * 0.22).rotateY(i * 1.05).translate(Math.sin(i * 2.4) * 0.07, 0, Math.cos(i * 2.4) * 0.07), n = g.attributes.normal!
    for (let j = 0; j < n.count; j++) n.setXYZ(j, 0, 1, 0.2)
    return tint(g, 0xf3d88c, 0xa8823f)
  })
  const mesh = new THREE.InstancedMesh(mergeGeometries(straws), paint({ vertexColors: true, side: THREE.DoubleSide }), count)
  let i = 0
  for (let tries = 0; i < count && tries < count * 6; tries++) {
    const x = from + random() * (to - from), z = Math.round((-44 + random() * 90) / 0.85) * 0.85 + (random() - 0.5) * 0.14
    if (isCut(x, z)) setInstance(mesh, i++, x, heightAt(x, z) - 0.02, z, 0.8 + random() * 0.7, random() * 6.3)
  }
  mesh.count = i
  return mesh
}

/** Rice that stands in the mud, still a little green. It reaches to their knees. */
function makeWetRice(random: () => number, count: number): THREE.InstancedMesh {
  const blades = Array.from({ length: 6 }, (_, i) => {
    const long = 0.5 + (i % 3) * 0.05, g = new THREE.PlaneGeometry(0.05, long, 1, 3).translate(0, long / 2, 0), p = g.attributes.position!, n = g.attributes.normal!
    for (let j = 0; j < p.count; j++) { const t = p.getY(j) / long; p.setXYZ(j, p.getX(j) * (1 - 0.8 * t), p.getY(j) - 0.12 * t ** 3, t * t * 0.24); n.setXYZ(j, 0, 1, 0.2) }
    return tint(g.rotateY(i * 1.05), i % 2 ? 0xd9c25a : 0xa9b64a, 0x5f7a34)
  })
  const spots: Point[] = []
  while (spots.length < count) { const at = somewhereIn(WET_FIELDS, random), x = Math.round(at.x / 0.5) * 0.5 + random() * 0.14, z = Math.round(at.z / 0.5) * 0.5 + random() * 0.14; if (isMud(x - 0.5, z - 0.5) && isMud(x + 0.5, z + 0.5)) spots.push({ x, z }) }
  const [mesh] = instanced(mergeGeometries(blades), windy(paint({ vertexColors: true, side: THREE.DoubleSide }), 0.1), null, spots, (mesh, p, i) => setInstance(mesh, i, p.x, heightAt(p.x, p.z), p.z, 0.8 + (i % 5) * 0.1, i * 2.4))
  return strip(mesh!)
}

/** Bundles that lean against each other, with their ears upwards. */
function makeSheaves(): THREE.Object3D {
  const bundles: THREE.BufferGeometry[] = []
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257, lean = (y: number, out: number) => v(Math.sin(a) * out, y, Math.cos(a) * out)
    bundles.push(tint(limb(lean(-0.05, 0.42), lean(0.72, 0.12), 0.2, 0.1, 0, 8, 3), 0xe8c364, 0xa9803a))
    bundles.push(tint(limb(lean(0.7, 0.13), lean(1.16, 0.2 + (i % 2) * 0.1), 0.1, 0.25, 0, 8, 3), 0xffd978, 0xd49a3c))
    bundles.push(tint(new THREE.TorusGeometry(0.12, 0.028, 5, 12).rotateX(Math.PI / 2).translate(lean(0.7, 0.13).x, 0.7, lean(0.7, 0.13).z), 0x8a5a2c))
  }
  const all = new THREE.Group()
  all.add(...instanced(smooth(mergeGeometries(bundles)), paint({ vertexColors: true, side: THREE.DoubleSide }), null, SHEAVES, (mesh, p, i) => setInstance(mesh, i, p.x, heightAt(p.x, p.z), p.z, 0.95 + (i % 3) * 0.1, i * 1.9)))
  return all
}

/** The tree under which an army can eat. New trunks grow down from its branches. */
function makeBanyan(random: () => number): THREE.Object3D {
  const group = new THREE.Group(), wood = [limb(v(0, -0.8, 0), v(0.3, 5.4, 0.2), 1.9, 1.3, 0.2, 14, 7)]
  for (let i = 0; i < 10; i++) { const a = i * 0.628 + random() * 0.3, out = 1.5 + random() * 0.55; wood.push(limb(v(Math.sin(a) * out, -0.5, Math.cos(a) * out), v(Math.sin(a + 0.25) * 0.95, 4.6 + random(), Math.cos(a + 0.25) * 0.95), 0.42, 0.3, random() * 0.5 - 0.25, 7, 7)) }
  const arms: [number, number, number][] = [[6.4, 7.6, 1.4], [3, 8.4, 5.6], [-3.6, 7.9, 5], [-6.6, 7.7, 0.4], [-3.8, 8.2, -5.2], [2.6, 7.8, -5.8]]
  for (const [x, y, z] of arms) {
    wood.push(limb(v(0.3, 4.9, 0.2), v(x * 0.62, y - 0.9, z * 0.62), 0.75, 0.42, 0.5, 8, 5), limb(v(x * 0.6, y - 1, z * 0.6), v(x, y, z), 0.42, 0.2, 0.2, 7, 4))
    // Young trunks, close to the old one, and thin roots that hang in the air.
    const a = Math.atan2(x, z), r = 2.05
    wood.push(limb(v(Math.sin(a) * r, -0.4, Math.cos(a) * r), v(x * 0.45, y - 1.5, z * 0.45), 0.2, 0.14, 0.1, 6, 5))
    for (let i = 0; i < 5; i++) { const k = 0.5 + random() * 0.5, rx = x * k + random() * 0.8 - 0.4, rz = z * k + random() * 0.8 - 0.4; wood.push(limb(v(rx, y - 0.6, rz), v(rx + 0.1, y - 3.4 - random() * 1.5, rz), 0.045, 0.02, 0.1, 5, 4)) }
  }
  group.add(inked(mergeGeometries(wood.map(g => tint(g, 0xa98e6c, 0x655038))), paint({ vertexColors: true }), 0.045))
  const clouds: [number, number, number, number][] = [[0.2, 10.4, 0, 3.9], ...arms.flatMap(([x, y, z]): [number, number, number, number][] => [[x * 1.05, y + 0.9, z * 1.05, 2.9], [x * 0.55, y + 1.9, z * 0.55, 2.7]]), [5.6, 8.3, -2.6, 2.4], [5.2, 8.6, 4.2, 2.4], [-6, 8.5, 3.2, 2.4], [-6.2, 8.4, -2.9, 2.4]]
  group.add(inked(mergeGeometries(clouds.map(([x, y, z, r], k) => {
    const g = new THREE.SphereGeometry(r, 20, 12), p = g.attributes.position!
    for (let j = 0; j < p.count; j++) {
      const bump = 1 + 0.09 * Math.sin(p.getX(j) * 2.6 + k) * Math.sin(p.getY(j) * 3.4) + 0.06 * Math.sin(p.getZ(j) * 4 + k)
      p.setXYZ(j, p.getX(j) * bump, p.getY(j) * bump * 0.6, p.getZ(j) * bump)
    }
    return tint(smooth(g.translate(x, y, z)), 0x84a247, pigment.leafDark)
  })), paint({ vertexColors: true }), 0.06))
  group.position.set(BANYAN.x, heightAt(BANYAN.x, BANYAN.z), BANYAN.z)
  return group
}

/** The leaf of a banyan tree: broad, with a pale line in the middle. About one metre long. It lies flat. */
export function leafShape(): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(0.62, 1, 6, 10), p = g.attributes.position!, colours: number[] = []
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) + 0.5, u = p.getX(i) / 0.31, half = Math.sin(Math.min(1, t * 1.02) ** 0.8 * Math.PI) ** 0.75
    p.setXYZ(i, u * 0.31 * half, 0.05 * u * u + 0.03 * Math.sin(t * 6), 0.5 - t)
    const k = Math.abs(u) < 0.1 ? 1 : 0.74 + 0.08 * Math.cos(t * 42 + Math.abs(u) * 5)
    colours.push(k, k, k)
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3))
  g.deleteAttribute('uv')
  g.computeVertexNormals()
  return g
}

function makeFallenLeaves(random: () => number, count: number): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(leafShape(), paint({ vertexColors: true, side: THREE.DoubleSide }), count), colour = new THREE.Color()
  for (let i = 0; i < count; i++) {
    const a = random() * 6.3, far = 2.6 + random() ** 0.7 * 8.5, x = BANYAN.x + Math.sin(a) * far, z = BANYAN.z + Math.cos(a) * far
    setInstance(mesh, i, x, heightAt(x, z) + 0.03, z, LEAVES.some(l => distanceTo(x, z, l) < 0.7) ? 0.001 : 0.16 + random() * 0.14, random() * 6.3, random() * 0.3 - 0.15)
    mesh.setColorAt(i, colour.set([0xb9883c, 0x8d6a30, 0xa8a048, 0xc9a24c][i % 4]!))
  }
  return strip(mesh)
}

/** Heaps of straw, before and while they burn. */
export function makeStrawHeaps(): THREE.Object3D {
  const heap = tint(smooth(new THREE.LatheGeometry([[1.3, -0.1], [1.34, 0.35], [1.02, 0.95], [0.5, 1.4], [0.02, 1.6]].map(([a, b]) => new THREE.Vector2(a, b)), 16)), 0xe2b85c, 0x6b4a28), p = heap.attributes.position!
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + 0.07 * Math.sin(a * 5) + 0.05 * Math.sin(a * 11 + p.getY(i) * 7); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k) }
  const all = new THREE.Group()
  all.add(...instanced(heap, paint({ vertexColors: true }), null, STRAW, (mesh, s, i) => setInstance(mesh, i, s.x, heightAt(s.x, s.z), s.z, 0.95 + (i % 3) * 0.07, i * 1.3)))
  return all
}

function riverSide(random: () => number) {
  const spots: THREE.Vector3[] = []
  while (spots.length < 170) {
    const x = 99 + random() * 3.4, z = -58 + random() * 116, h = heightAt(x, z)
    // Not where the boats lie.
    if (h < 0.3 && h > -0.6 && (z < -12 || z > 19)) spots.push(new THREE.Vector3(x, h - 0.05, z))
  }
  return spots
}
