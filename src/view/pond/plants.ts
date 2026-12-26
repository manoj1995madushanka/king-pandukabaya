/** Everything that grows round the pond and in it. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { distanceToLine } from '../../sim/math'
import { CLOTH_STONE, FRIEND_SPOTS, heightAt, HOUSE, LOG, OPENING, PATH, plants, pondDistance, ringPoint, ROAD, rocks, TREE, VILLAGE } from '../../sim/pond/world'
import { ink, paint, pigment, tint, windy } from '../paint'
import { instanced, makeForest, makeGrass, setInstance } from '../plants'
import { distanceTo, seededRandom } from '../util'

/** `rich` adds ink lines and more grass. Turn it off on phones. */
export function makePlants(rich: boolean): THREE.Group {
  const all = new THREE.Group(), random = seededRandom(77)
  all.add(...makeForest(plants, rocks, heightAt, rich, random), makeBankGrass(rich ? 7500 : 2600, random), makeReeds(random), ...makeLotus(random))
  return all
}

function makeBankGrass(count: number, random: () => number) {
  const bare = (x: number, z: number) => pondDistance(x, z) < 1.1 || distanceToLine(x, z, PATH) < 1.3 || distanceToLine(x, z, ROAD) < 1.6 ||
    distanceTo(x, z, HOUSE) < 6.2 || VILLAGE.some(p => distanceTo(x, z, p) < 4.5) || distanceTo(x, z, CLOTH_STONE) < 1.5
  return makeGrass(count, heightAt, random, () => {
    const angle = random() * Math.PI * 2, r = 13 + Math.pow(random(), 0.8) * 43
    return { x: Math.cos(angle) * r, z: Math.sin(angle) * r }
  }, (x, z) => !bare(x, z) && Math.sin(x * 0.45) * Math.cos(z * 0.5) + random() * 1.3 >= 0.25)
}

function makeReeds(random: () => number) {
  const stems: THREE.BufferGeometry[] = []
  for (let i = 0; i < 6; i++) {
    const x = Math.sin(i * 2.4) * 0.2, z = Math.cos(i * 2.4) * 0.2, h = 0.8 + (i % 3) * 0.24
    const stem = new THREE.PlaneGeometry(0.032, h, 1, 3).translate(x, h / 2, z)
    stems.push(tint(stem.rotateY(i), 0x9aa84c, 0x40602f))
    if (i % 2 === 0) stems.push(tint(new THREE.CapsuleGeometry(0.024, 0.11, 2, 6).translate(x, h + 0.02, z).rotateY(i), 0x7a4424))
  }
  for (const g of stems) if (!g.index) throw new Error('reed parts must be indexed')
  const spots: THREE.Vector3[] = []
  while (spots.length < 105) {
    const p = ringPoint(random() * Math.PI * 2, 0.93 + random() * 0.11)
    const open = distanceTo(p.x, p.z, CLOTH_STONE) < 4.2 || FRIEND_SPOTS.some(f => distanceTo(p.x, p.z, f) < 3.4) || distanceTo(p.x, p.z, LOG.from) < 2.4
    if (!open) spots.push(new THREE.Vector3(p.x, heightAt(p.x, p.z) - 0.05, p.z))
  }
  const mesh = new THREE.InstancedMesh(mergeGeometries(stems), windy(paint({ vertexColors: true, side: THREE.DoubleSide }), 0.03), spots.length)
  spots.forEach((p, i) => setInstance(mesh, i, p.x, p.y, p.z, 0.8 + random() * 0.5, random() * 6.3))
  mesh.frustumCulled = false
  return mesh
}

function makeLotus(random: () => number): THREE.Object3D[] {
  const pad = new THREE.CircleGeometry(0.42, 18, 0.25, Math.PI * 2 - 0.5).rotateX(-Math.PI / 2)
  tint(pad, 0x5f9150)
  const petals: THREE.BufferGeometry[] = []
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 8; i++) {
    const g = new THREE.SphereGeometry(0.12, 6, 5).scale(0.62, 1.55, 0.3).translate(0, 0.17, 0)
    g.rotateX(ring ? 0.42 : 0.95).rotateY((i / 8) * Math.PI * 2 + ring * 0.4)
    petals.push(tint(g, 0xf3aab4, 0xfbe4d2))
  }
  petals.push(tint(new THREE.SphereGeometry(0.075, 8, 6).translate(0, 0.12, 0), pigment.gold))
  const flower = mergeGeometries(petals)

  const pads: { x: number; z: number; s: number }[] = []
  while (pads.length < 120) {
    const cluster = ringPoint(random() * Math.PI * 2, 0.72 + random() * 0.16)
    for (let i = 0; i < 6; i++) {
      const x = cluster.x + random() * 3 - 1.5, z = cluster.z + random() * 3 - 1.5, s = 0.65 + random() * 0.7
      if (heightAt(x, z) > -0.35 || distanceTo(x, z, TREE) < 2.7 || distanceTo(x, z, OPENING) < 2.4 || distanceTo(x, z, CLOTH_STONE) < 4.5) continue
      if (pads.some(q => distanceTo(x, z, q) < 0.42 * (q.s + s))) continue
      pads.push({ x, z, s })
    }
  }
  const flowers = pads.filter((_, i) => i % 6 === 0)
  const padMeshes = instanced(pad, paint({ vertexColors: true, side: THREE.DoubleSide }), null, pads, (m, p, i) => setInstance(m, i, p.x, 0.025, p.z, p.s, i * 1.7))
  const rims = instanced(new THREE.RingGeometry(0.4, 0.445, 18, 1, 0.25, Math.PI * 2 - 0.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x24452a, side: THREE.DoubleSide }), null, pads, (m, p, i) => setInstance(m, i, p.x, 0.028, p.z, p.s, i * 1.7))
  const blooms = instanced(flower, paint({ vertexColors: true }), ink(0.012), flowers, (m, p, i) => setInstance(m, i, p.x + 0.35, 0.12, p.z + 0.2, 0.9 + (i % 3) * 0.2, i))
  for (const m of [...padMeshes, ...rims, ...blooms]) m.renderOrder = 3
  return [...padMeshes, ...rims, ...blooms]
}
