/** Everything that grows on the pasture, except the tall grass. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BUSHES, CAMP, DEER_TRAILS, FIREPLACE, heightAt, HOUSE, PATH, plants, rocks, SIGNS, streamX, VILLAGE } from '../../sim/herdsmen/world'
import { distanceToLine } from '../../sim/math'
import type { Rock } from '../../sim/world'
import { inked, paint, tint } from '../paint'
import { instanced, makeForest, makeGrass, makeReeds, setInstance, smooth } from '../plants'
import { distanceTo, seededRandom } from '../util'
import { grassEdge } from './ground'

/** `rich` adds ink lines and more grass. Turn it off on phones. */
export function makePlants(rich: boolean): THREE.Group {
  const all = new THREE.Group(), random = seededRandom(78)
  all.add(...makeForest(plants, [...rocks, ...makeCliff(random)], heightAt, rich, random), makePasture(rich ? 9000 : 3000, random), makeReeds(riverBank(random), random), ...makeFlowers(random), makeBushes())
  return all
}

/** Great stones along the ridge, behind the ones he can reach. */
function makeCliff(random: () => number): Rock[] {
  return Array.from({ length: 46 }, (_, i) => {
    const size = 1.6 + random() * 2.4
    return { x: -76 + i * 3.6 + random() * 3, z: -31 - size - random() * 11, size, turn: random() * 6.3, radius: size }
  }).filter(r => Math.abs(r.x - streamX(r.z)) > 6 + r.size)
}

const isBare = (x: number, z: number) =>
  heightAt(x, z) < 0.12 || distanceToLine(x, z, PATH) < 1.2 || distanceTo(x, z, HOUSE) < 6 || distanceTo(x, z, CAMP) < 6 || distanceTo(x, z, FIREPLACE) < 2.5 ||
  VILLAGE.some(v => distanceTo(x, z, v) < 4.4) || Object.values(SIGNS).some(s => distanceTo(x, z, s) < 1.1) || DEER_TRAILS.some(t => t.tracks.some(p => distanceTo(x, z, p) < 0.9))

const anywhere = (random: () => number) => ({ x: -68 + random() * 150, z: -30 + random() * 62 })

const makePasture = (count: number, random: () => number) =>
  makeGrass(count, heightAt, random, () => anywhere(random), (x, z) => !isBare(x, z) && grassEdge(x, z) > 0.99 && Math.sin(x * 0.4) * Math.cos(z * 0.45) + random() * 1.4 >= 0.2)

function riverBank(random: () => number) {
  const spots: THREE.Vector3[] = []
  while (spots.length < 260) {
    // Two thirds along the river, the rest beside the stream.
    const river = random() < 0.66, z = river ? 31.4 + random() * 2.2 : -24 + random() * 54, x = river ? -70 + random() * 150 : streamX(z) + (random() < 0.5 ? -1 : 1) * (1.7 + random() * 0.7)
    const h = heightAt(x, z)
    if (h < 0.3 && h > -0.7 && distanceToLine(x, z, PATH) > 3 && distanceTo(x, z, SIGNS.dog) > 1.6 && distanceTo(x, z, SIGNS.prints) > 1.6) spots.push(new THREE.Vector3(x, h - 0.05, z))
  }
  return spots
}

function makeFlowers(random: () => number) {
  const petals = Array.from({ length: 5 }, (_, i) => tint(new THREE.CircleGeometry(0.055, 6).scale(0.7, 1, 1).translate(0, 0.055, 0).rotateX(-1.1).rotateY(i * 1.257).translate(0, 0.34, 0), 0xffffff))
  const middle = tint(new THREE.SphereGeometry(0.026, 6, 4).translate(0, 0.35, 0), 0xffc94d), stalk = tint(new THREE.CylinderGeometry(0.008, 0.01, 0.34, 4).translate(0, 0.17, 0), 0x5c7a34)
  const spots: { x: number; z: number; colour: number }[] = []
  while (spots.length < 420) {
    const { x, z } = anywhere(random), colour = [0xfff2dc, 0xf6c04e, 0xe58a72][Math.floor(random() * 3)]!
    // They stand in groups.
    for (let i = 0; i < 5; i++) {
      const fx = x + random() * 2.4 - 1.2, fz = z + random() * 2.4 - 1.2
      if (!isBare(fx, fz) && grassEdge(fx, fz) > 1.02) spots.push({ x: fx, z: fz, colour })
    }
  }
  return instanced(mergeGeometries([...petals, middle, stalk]), paint({ vertexColors: true, side: THREE.DoubleSide }), null, spots, (mesh, f, i) => {
    setInstance(mesh, i, f.x, heightAt(f.x, f.z), f.z, 0.8 + (i % 4) * 0.16, i * 2.4)
    mesh.setColorAt(i, new THREE.Color(f.colour))
  })
}

function makeBushes(): THREE.Object3D {
  const ground = heightAt(BUSHES.x, BUSHES.z)
  const clouds = [[0, 0.75, 0.1, 0.95], [1.05, 0.5, 0.15, 0.72], [-1, 0.52, 0.1, 0.78], [0.45, 0.45, -0.75, 0.7], [-0.5, 0.42, 0.75, 0.66]].map(([x, up, z, r], k) => {
    const g = new THREE.SphereGeometry(r, 24, 16), p = g.attributes.position!
    for (let j = 0; j < p.count; j++) {
      const bump = 1 + 0.12 * Math.sin(p.getX(j) * 7 + k) * Math.sin(p.getY(j) * 6) + 0.08 * Math.sin(p.getZ(j) * 8 + k)
      p.setXYZ(j, p.getX(j) * bump, p.getY(j) * bump * 0.95, p.getZ(j) * bump)
    }
    return tint(smooth(g.translate(BUSHES.x + x!, ground + up!, BUSHES.z + z!)), 0x9fae4c, 0x3a5f35)
  })
  return inked(mergeGeometries(clouds), paint({ vertexColors: true }), 0.035)
}
