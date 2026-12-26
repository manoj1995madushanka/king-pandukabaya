import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { distanceTo, seededRandom } from './util'
import { CLOTH_STONE, distanceToLine, FRIEND_SPOTS, heightAt, HOUSE, LOG, OPENING, PATH, type Plant, plants, pondDistance, ringPoint, ROAD, rocks, TREE, type TreeKind, VILLAGE } from '../sim/world'
import { canvasTexture, ink, paint, pigment, tint, windy } from './paint'

/** A limb that tapers and bends. */
export function limb(from: THREE.Vector3, to: THREE.Vector3, r1: number, r2: number, bend = 0, sides = 7, rows = 4): THREE.BufferGeometry {
  const length = from.distanceTo(to)
  const g = new THREE.CylinderGeometry(r2, r1, length, sides, rows).translate(0, length / 2, 0)
  const p = g.attributes.position!
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + bend * Math.sin((p.getY(i) / length) * Math.PI))
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize()))
  g.translate(from.x, from.y, from.z)
  g.computeVertexNormals()
  return g
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

/** One cloud of leaves. */
function leafCloud(x: number, y: number, z: number, r: number, flat: number, random: () => number, top: number, bottom: number) {
  const g = new THREE.SphereGeometry(r, 11, 7)
  const p = g.attributes.position!, a = random() * 9
  for (let i = 0; i < p.count; i++) {
    const nx = p.getX(i) / r, ny = p.getY(i) / r, nz = p.getZ(i) / r
    const k = 1 + 0.13 * Math.sin(nx * 5 + a) * Math.sin(ny * 4 + a) + 0.1 * Math.sin(nz * 6 + a)
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * flat, p.getZ(i) * k)
  }
  const uv = g.attributes.uv!
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4 * r, uv.getY(i) * 2 * r)
  g.computeVertexNormals()
  g.translate(x, y, z)
  return tint(g, top, bottom)
}

const plainUv = (g: THREE.BufferGeometry) => {
  // The corner of the leaf pattern is plain white, so bark keeps its own colour.
  const uv = g.attributes.uv!
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.004, 0.004)
  return g
}
const bark = (g: THREE.BufferGeometry, top = pigment.bark, bottom = 0x553018) => plainUv(tint(g, top, bottom))

function broadTree(random: () => number) {
  const parts = [bark(limb(v(0, -0.6, 0), v(0.15, 3.4, 0), 0.42, 0.24, 0.25))]
  const crowns: [number, number, number, number][] = [[0.1, 5.4, 0, 1.75], [1.5, 4.6, 0.5, 1.35], [-1.35, 4.7, -0.4, 1.4], [0.2, 4.5, 1.5, 1.25], [-0.2, 4.6, -1.5, 1.25], [0.7, 6.3, -0.3, 1.1]]
  for (const [x, y, z, r] of crowns) {
    if (y < 5) parts.push(bark(limb(v(0.1, 2.7, 0), v(x * 0.8, y - 0.4, z * 0.8), 0.16, 0.08)))
    parts.push(leafCloud(x, y, z, r, 0.72, random, pigment.leafLight, pigment.leafDark))
  }
  return mergeGeometries(parts)
}
function tallTree(random: () => number) {
  const parts = [bark(limb(v(0, -0.6, 0), v(0.1, 5.6, 0), 0.26, 0.13, -0.18), 0x8d6a48, 0x5d3c22)]
  for (const [y, r] of [[3.6, 1.05], [4.9, 1.2], [6.2, 0.95], [7.2, 0.6]] as const) {
    parts.push(leafCloud(random() * 0.4 - 0.2, y, random() * 0.4 - 0.2, r, 0.78, random, 0x6f9a4a, 0x2a5540))
  }
  return mergeGeometries(parts)
}
function palmTree(random: () => number) {
  const crown = v(0.7, 6.4, 0)
  const parts = [bark(limb(v(0, -0.6, 0), crown, 0.24, 0.13, -0.45, 7, 8), 0x9a7650, 0x6a4a2c)]
  for (let i = 0; i < 13; i++) {
    const turn = (i / 13) * Math.PI * 2 + random() * 0.3, long = 2.3 + random() * 0.5, lift = i % 2 ? 0.55 : 0.05
    const g = new THREE.PlaneGeometry(0.62, long, 2, 6).translate(0, long / 2, 0)
    const p = g.attributes.position!
    for (let j = 0; j < p.count; j++) {
      const t = p.getY(j) / long, side = p.getX(j) * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.94 + 0.12)
      p.setXYZ(j, side, lift * Math.sin(t * 2.6) * 1.5 - t * t * (1.7 - lift) - Math.abs(side) * 0.5, t * long * 0.93)
    }
    g.rotateY(turn)
    g.computeVertexNormals()
    parts.push(plainUv(tint(g.translate(crown.x, crown.y, crown.z), 0x93ad4a, 0x3f6f3a)))
  }
  return mergeGeometries(parts)
}

function leafPattern() {
  const texture = canvasTexture(256, 256, g => {
    const random = seededRandom(3)
    g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256)
    g.fillStyle = 'rgba(24,52,30,0.34)'; g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 95; i++) {
      const x = random() * 256, y = random() * 256, turn = random() * 6.3
      // Draw across the edges too, so the pattern repeats without a seam.
      for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
        g.save(); g.translate(x + dx, y + dy); g.rotate(turn)
        g.beginPath(); g.moveTo(-17, 0); g.quadraticCurveTo(0, -11, 17, 0); g.quadraticCurveTo(0, 11, -17, 0)
        g.fillStyle = i % 3 ? '#fff' : '#dfe8c0'; g.fill()
        g.strokeStyle = 'rgba(30,45,20,0.55)'; g.lineWidth = 1.6; g.stroke()
        g.beginPath(); g.moveTo(-15, 0); g.lineTo(14, 0); g.lineWidth = 0.9; g.stroke()
        g.restore()
      }
    }
    g.fillStyle = '#fff'; g.fillRect(0, 252, 5, 4); g.fillRect(0, 0, 3, 3)
  })
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  return texture
}

const place = new THREE.Object3D()
const setInstance = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, scale: number | [number, number, number], turn: number, tilt = 0) => {
  place.position.set(x, y, z)
  place.rotation.set(tilt, turn, 0)
  if (typeof scale === 'number') place.scale.setScalar(scale); else place.scale.set(...scale)
  place.updateMatrix()
  mesh.setMatrixAt(i, place.matrix)
}

/** `rich` adds ink lines and more grass. Turn it off on phones. */
export function makePlants(rich: boolean): THREE.Group {
  const all = new THREE.Group(), random = seededRandom(77)
  const leaves = leafPattern()
  const shapes: Record<TreeKind, THREE.BufferGeometry> = { broad: broadTree(random), tall: tallTree(random), palm: palmTree(random) }
  for (const kind of ['broad', 'tall', 'palm'] as const) {
    const here = plants.filter(p => p.kind === kind)
    const material = windy(paint({ vertexColors: true, map: leaves, side: kind === 'palm' ? THREE.DoubleSide : THREE.FrontSide }), 0.0016)
    all.add(...instanced(shapes[kind], material, rich && kind !== 'palm' ? ink(0.045, 0.0016) : null, here, (mesh, p: Plant, i) =>
      setInstance(mesh, i, p.x, heightAt(p.x, p.z), p.z, [p.size, p.size * (0.9 + (i % 5) * 0.06), p.size], p.turn)))
  }

  const boulder = new THREE.IcosahedronGeometry(1, 2)
  const bp = boulder.attributes.position!
  for (let i = 0; i < bp.count; i++) {
    const n = 1 + 0.16 * Math.sin(bp.getX(i) * 3.1 + 1) + 0.13 * Math.sin(bp.getZ(i) * 4 + bp.getY(i) * 2)
    bp.setXYZ(i, bp.getX(i) * n, bp.getY(i) * n * 0.7, bp.getZ(i) * n)
  }
  boulder.deleteAttribute('uv')
  const smoothBoulder = smooth(boulder)
  all.add(...instanced(tint(smoothBoulder, 0xbba98b, 0x6f6250), paint({ vertexColors: true }), ink(0.04), rocks, (mesh, r, i) =>
    setInstance(mesh, i, r.x, heightAt(r.x, r.z) + r.size * 0.15, r.z, r.size, r.turn)))

  all.add(makeGrass(rich ? 7500 : 2600, random), makeReeds(random), ...makeLotus(random))
  return all
}

export function smooth(g: THREE.BufferGeometry): THREE.BufferGeometry {
  // Average the normals of vertices that share a place, so ink lines have no gaps.
  const p = g.attributes.position!, sums = new Map<string, THREE.Vector3>()
  g.computeVertexNormals()
  const n = g.attributes.normal!, key = (i: number) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`
  const t = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    const k = key(i)
    if (!sums.has(k)) sums.set(k, new THREE.Vector3())
    sums.get(k)!.add(t.fromBufferAttribute(n, i))
  }
  for (let i = 0; i < p.count; i++) { t.copy(sums.get(key(i))!).normalize(); n.setXYZ(i, t.x, t.y, t.z) }
  return g
}

function instanced<T>(g: THREE.BufferGeometry, material: THREE.Material, outline: THREE.Material | null, items: readonly T[], put: (mesh: THREE.InstancedMesh, item: T, i: number) => void) {
  const mesh = new THREE.InstancedMesh(g, material, items.length)
  items.forEach((item, i) => put(mesh, item, i))
  const meshes = [mesh]
  if (outline) {
    const line = new THREE.InstancedMesh(g, outline, items.length)
    line.instanceMatrix = mesh.instanceMatrix
    meshes.push(line)
  }
  for (const m of meshes) m.frustumCulled = false
  return meshes
}

function makeGrass(count: number, random: () => number) {
  const blades: THREE.BufferGeometry[] = []
  for (let i = 0; i < 5; i++) {
    const g = new THREE.PlaneGeometry(0.075, 0.52, 1, 2).translate(0, 0.26, 0)
    const p = g.attributes.position!
    for (let j = 0; j < p.count; j++) { const t = p.getY(j) / 0.52; p.setXYZ(j, p.getX(j) * (1 - t * 0.92), p.getY(j) * (0.75 + 0.1 * i), t * t * 0.17) }
    const n = g.attributes.normal!
    for (let j = 0; j < n.count; j++) n.setXYZ(j, 0, 1, 0.2)
    blades.push(tint(g.rotateY(i * 1.27).translate(Math.sin(i * 2.4) * 0.09, 0, Math.cos(i * 2.4) * 0.09), 0xb7bd5c, 0x5c7a34))
  }
  const mesh = new THREE.InstancedMesh(mergeGeometries(blades), windy(paint({ vertexColors: true, side: THREE.DoubleSide }), 0.13), count)
  let i = 0
  for (let tries = 0; i < count && tries < count * 9; tries++) {
    const angle = random() * Math.PI * 2, r = 13 + Math.pow(random(), 0.8) * 43, x = Math.cos(angle) * r, z = Math.sin(angle) * r
    const bare = pondDistance(x, z) < 1.1 || distanceToLine(x, z, PATH) < 1.3 || distanceToLine(x, z, ROAD) < 1.6 ||
      distanceTo(x, z, HOUSE) < 6.2 || VILLAGE.some(p => distanceTo(x, z, p) < 4.5) || distanceTo(x, z, CLOTH_STONE) < 1.5
    if (bare || Math.sin(x * 0.45) * Math.cos(z * 0.5) + random() * 1.3 < 0.25) continue
    setInstance(mesh, i++, x, heightAt(x, z) - 0.02, z, 0.6 + random() * 0.75, random() * 6.3)
  }
  mesh.count = i
  mesh.frustumCulled = false
  return mesh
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

