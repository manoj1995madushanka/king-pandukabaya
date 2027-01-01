/** The flags as things in the world: in the wind, on the ground, rolled up, and drawn in the sand. Their pictures are in `emblems.ts`. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Brother } from '../../sim/leaves/brothers'
import { decal } from '../marks'
import { canvasTexture, clock, css, INK, ink, inked, paint, tint } from '../paint'
import { limb } from '../plants'
import { type Emblem, emblems, type FlagName } from './emblems'

/** The colour of a flag, for a cloth that belongs to it. */
export const clothColour = (name: FlagName) => emblems[name].cloth

type Draw = CanvasRenderingContext2D
function sew(g: Draw, { marks }: Emblem) {
  for (const mark of marks) {
    if ('path' in mark) { g.strokeStyle = css(mark.line); g.lineWidth = mark.width; g.stroke(new Path2D(mark.path)); continue }
    const parts = mark.parts.map(d => new Path2D(d))
    g.strokeStyle = css(INK); g.lineWidth = 9; for (const p of parts) g.stroke(p)
    g.fillStyle = css(mark.fill); for (const p of parts) g.fill(p)
  }
}
/** With a stick: a dark line, with a little wall of sand beside it. */
function scratch(g: Draw, { marks }: Pick<Emblem, 'marks'>) {
  for (const mark of marks) {
    if ('path' in mark) { g.strokeStyle = css(0x6f4526); g.lineWidth = Math.min(6, mark.width); g.stroke(new Path2D(mark.path)); continue }
    const parts = mark.parts.map(d => new Path2D(d))
    for (const [colour, width, off] of [[0xf3d9a0, 9, 2], [0x6f4526, 7, 0]] as const) { g.save(); g.translate(off, off); g.strokeStyle = css(colour); g.lineWidth = width; for (const p of parts) g.stroke(p); g.restore() }
    g.fillStyle = css(0xd2a765); for (const p of parts) g.fill(p)
  }
}

const painted = new Map<FlagName, THREE.CanvasTexture>()
/** The cloth with its border and its picture. */
function clothOf(name: FlagName) {
  if (!painted.has(name)) painted.set(name, canvasTexture(384, 272, g => {
    const emblem = emblems[name], { cloth, edge } = emblem
    g.fillStyle = css(cloth); g.fillRect(0, 0, 384, 272)
    g.strokeStyle = css(edge); g.lineWidth = 12; g.strokeRect(17, 17, 350, 238)
    g.strokeStyle = css(INK); g.lineWidth = 8; g.strokeRect(4, 4, 376, 264)
    g.translate(192, 136); g.scale(1.42, 1.42); g.lineJoin = g.lineCap = 'round'
    sew(g, emblem)
  }))
  return painted.get(name)!
}

const WIDE = 1.5, TALL = 1.06, POLE = 3.5

/** A flag on its pole, which waves in the wind. It stands on the ground at 0, and its cloth points along x. */
export function makeFlag(name: FlagName): THREE.Group {
  const group = new THREE.Group(), cloth = new THREE.PlaneGeometry(WIDE, TALL, 12, 5).translate(WIDE / 2 + 0.03, POLE - TALL / 2 - 0.08, 0), material = paint({ map: clothOf(name), side: THREE.DoubleSide })
  material.onBeforeCompile = shader => {
    shader.uniforms.uTime = clock
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float out_ = uv.x, wave = uTime * 4.6 + modelMatrix[3].x * 0.7 + modelMatrix[3].z * 0.4;
      transformed.z += out_ * (0.13 * sin(out_ * 6.0 - wave) + 0.05 * sin(out_ * 11.0 - wave * 1.7 + uv.y * 2.0));
      transformed.y -= out_ * out_ * 0.1;`)
  }
  material.customProgramCacheKey = () => 'flag'
  const wood = tint(limb(new THREE.Vector3(0, -0.15, 0), new THREE.Vector3(0, POLE, 0), 0.034, 0.024, 0, 7, 3), 0xb98a55, 0x6a4426), tip = tint(new THREE.ConeGeometry(0.05, 0.2, 7).translate(0, POLE + 0.08, 0), 0xffc94d)
  for (const g of [wood, tip]) group.add(new THREE.Mesh(g, paint({ vertexColors: true })), new THREE.Mesh(g, ink(0.012)))
  const mesh = new THREE.Mesh(cloth, material)
  mesh.frustumCulled = false
  group.add(mesh)
  return group
}

/** The same flag on the ground, as it fell. */
export function makeFallenFlag(name: Brother): THREE.Group {
  const group = new THREE.Group(), cloth = new THREE.PlaneGeometry(WIDE, TALL, 10, 7).rotateX(-Math.PI / 2).translate(WIDE / 2, 0.07, 0), p = cloth.attributes.position!
  for (let i = 0; i < p.count; i++) p.setY(i, 0.07 + 0.045 * Math.sin(p.getX(i) * 7 + p.getZ(i) * 3) * Math.sin(p.getZ(i) * 5 + 1))
  cloth.computeVertexNormals()
  const wood = tint(limb(new THREE.Vector3(0, 0.05, -0.6), new THREE.Vector3(-0.1, 0.06, 2.4), 0.03, 0.03, 0, 7, 3), 0xb98a55, 0x6a4426)
  group.add(new THREE.Mesh(wood, paint({ vertexColors: true })), new THREE.Mesh(wood, ink(0.012)), new THREE.Mesh(cloth, paint({ map: clothOf(name), side: THREE.DoubleSide })))
  return group
}

/** Rolled up, as somebody carries it home. It stands on the ground. */
export function makeRolledFlag(name: FlagName): THREE.Group {
  const { cloth, edge } = emblems[name], v = (y: number) => new THREE.Vector3(0, y, 0), parts = [tint(limb(v(0), v(2.1), 0.026, 0.02, 0, 7, 3), 0xb98a55, 0x6a4426), tint(limb(v(1.1), v(1.98), 0.07, 0.06, 0.02, 9, 6), cloth, new THREE.Color(cloth).multiplyScalar(0.7).getHex())]
  for (const y of [1.28, 1.78]) parts.push(tint(new THREE.TorusGeometry(0.074, 0.014, 5, 12).rotateX(Math.PI / 2).translate(0, y, 0), edge))
  return inked(mergeGeometries(parts.map(g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g })), paint({ vertexColors: true }), 0.01)
}

/** Pali's drawing of it, for something that lies on the ground. */
export const sandDrawing = (name: Brother) => decal(g => {
  g.translate(128, 128); g.lineJoin = g.lineCap = 'round'
  // Smooth sand with a soft edge.
  for (let i = 0; i < 9; i++) { g.fillStyle = css(0xd4aa68, 0.34); g.beginPath(); g.roundRect(-126 + i * 2, -100 + i * 2, 252 - i * 4, 200 - i * 4, 26); g.fill() }
  scratch(g, { marks: [{ line: 0, width: 6, path: 'M-104 -76 Q0 -82 104 -76 Q108 0 104 76 Q0 80 -104 76 Q-106 0 -104 -76' }] })
  g.scale(0.88, 0.88)
  scratch(g, emblems[name])
})
