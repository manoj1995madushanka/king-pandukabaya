/** The flags of Pali's five brothers, and the one of their father's soldiers. Each has a picture that fits the name, so nobody has to know the colours. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Brother } from '../../sim/leaves/brothers'
import { decal } from '../marks'
import { canvasTexture, clock, css, INK, ink, inked, paint, tint } from '../paint'
import { limb } from '../plants'

type Draw = CanvasRenderingContext2D
/** What a picture is painted with: whole shapes with one line round them, and single strokes. */
interface Brush { shape(fill: number, ...parts: Path2D[]): void; stroke(colour: number, width: number, path: Path2D): void }

const path = (draw: (p: Path2D) => void) => { const p = new Path2D(); draw(p); return p }
const oval = (x: number, y: number, rx: number, ry: number, turn = 0) => path(p => p.ellipse(x, y, rx, ry, turn, 0, 7))
const box = (x: number, y: number, w: number, h: number, r = 6) => path(p => p.roundRect(x, y, w, h, r))
const line = (...points: readonly (readonly [number, number])[]) => path(p => { p.moveTo(...points[0]!); for (let i = 1; i < points.length - 1; i += 2) p.quadraticCurveTo(...points[i]!, ...points[i + 1]!) })

/** All of them fit between -105 and 105 to the sides, and between -75 and 75 upwards. */
export type FlagName = Brother | 'siva'
const pictures: Record<FlagName, { cloth: number; edge: number; draw(b: Brush): void }> = {
  gaja: {
    cloth: 0xb3281c, edge: 0xffc94d, draw(b) {
      const white = 0xfff6e2
      b.shape(white, oval(12, -6, 62, 40), oval(-54, -18, 32, 32), box(-38, 10, 24, 56), box(-10, 14, 22, 52), box(28, 14, 22, 52), box(50, 6, 24, 60),
        path(p => { p.moveTo(-82, -24); p.quadraticCurveTo(-104, 10, -90, 44); p.quadraticCurveTo(-84, 58, -98, 62); p.lineTo(-92, 70); p.quadraticCurveTo(-70, 64, -74, 40); p.quadraticCurveTo(-82, 16, -56, 2); p.closePath() }))
      b.shape(0xffe1c4, path(p => { p.moveTo(-50, -38); p.quadraticCurveTo(-12, -48, -16, -12); p.quadraticCurveTo(-20, 18, -42, 10); p.quadraticCurveTo(-54, -8, -50, -38) }))
      b.shape(0xffc94d, path(p => { p.moveTo(-74, 2); p.quadraticCurveTo(-80, 26, -104, 22); p.quadraticCurveTo(-88, 14, -84, -2); p.closePath() }))
      b.shape(0xffc94d, box(-8, -50, 46, 42, 4))
      b.stroke(INK, 6, line([74, -18], [90, 0], [82, 26]))
      b.shape(INK, oval(-64, -24, 4, 4))
    },
  },
  ravi: {
    cloth: 0x23305e, edge: 0xffc94d, draw(b) {
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6, at = (r: number, turn: number): [number, number] => [Math.cos(a + turn) * r, Math.sin(a + turn) * r]
        b.shape(i % 2 ? 0xff9a2e : 0xffc94d, path(p => { p.moveTo(...at(42, -0.2)); p.quadraticCurveTo(...at(64, -0.12), ...at(i % 2 ? 66 : 76, 0.1)); p.quadraticCurveTo(...at(56, 0.16), ...at(42, 0.2)); p.closePath() }))
      }
      b.shape(0xffd45e, oval(0, 0, 38, 38))
      b.stroke(0xa8321f, 6, line([-16, 9], [0, 24], [16, 9]))
      b.shape(0xa8321f, oval(-13, -7, 5, 4), oval(13, -7, 5, 4))
    },
  },
  megha: {
    cloth: 0xf1e3bf, edge: 0x5a6470, draw(b) {
      const grey = 0x8a97a3
      b.shape(grey, oval(-52, 4, 32, 27), oval(-18, -20, 36, 34), oval(28, -24, 38, 34), oval(62, 4, 30, 26), box(-80, 2, 170, 30, 15))
      b.stroke(0xf1e3bf, 7, line([-34, -8], [-30, -38], [-4, -28], [8, -14], [-10, -10]))
      b.stroke(0xf1e3bf, 7, line([16, -12], [22, -44], [48, -30], [56, -12], [38, -10]))
      for (const [x, y] of [[-58, 44], [-22, 50], [14, 44], [50, 50]] as const) b.stroke(0x3f6f9a, 8, line([x, y], [x - 4, y + 8], [x - 8, y + 18]))
    },
  },
  mayura: {
    cloth: 0x1f6a46, edge: 0xffc94d, draw(b) {
      b.stroke(0xf3e2b8, 7, line([-100, 62], [-40, 44], [4, 8]))
      for (let i = 0; i < 7; i++) { const x = -88 + i * 13, y = 58 - i * 6.5; b.stroke(0xbfd36a, 4, line([x, y], [x - 2, y - 16], [x - 14, y - 24 - i * 2])); b.stroke(0xbfd36a, 4, line([x, y], [x + 12, y + 8], [x + 10, y + 20 + i])) }
      b.shape(0xd9a53c, oval(34, -14, 62, 46, -0.5))
      b.shape(0x3f9a5a, oval(36, -15, 46, 34, -0.5))
      b.shape(0x35c0cc, oval(38, -16, 31, 23, -0.5))
      b.shape(0x1b2a72, oval(42, -18, 17, 13, -0.5))
    },
  },
  // Ginkanda, the mountain with two heads.
  siva: {
    cloth: 0x4a2f4e, edge: 0xf0dcae, draw(b) {
      b.shape(0xe9b64a, path(p => { p.moveTo(-96, 56); p.quadraticCurveTo(-62, 30, -50, -22); p.quadraticCurveTo(-34, -62, -14, -24); p.quadraticCurveTo(-4, 2, 12, -4); p.quadraticCurveTo(34, -38, 52, -2); p.quadraticCurveTo(66, 36, 96, 56); p.closePath() }))
      b.stroke(0x7a4a1c, 6, line([-66, 42], [-44, 24], [-34, -14]))
      b.stroke(0x7a4a1c, 6, line([22, 42], [36, 30], [36, 6]))
    },
  },
  hansa: {
    cloth: 0xd58f2c, edge: 0x7a2a1a, draw(b) {
      const white = 0xfffaf0
      b.shape(white, path(p => { p.moveTo(-34, 30); p.quadraticCurveTo(-70, -6, -42, -36); p.quadraticCurveTo(-30, -52, -46, -56); p.lineTo(-52, -72); p.quadraticCurveTo(-14, -76, -18, -42); p.quadraticCurveTo(-26, -14, 6, -12); p.quadraticCurveTo(54, -12, 96, -34); p.quadraticCurveTo(86, 34, 20, 42); p.quadraticCurveTo(-18, 46, -34, 30) }))
      b.shape(0xe2542a, path(p => { p.moveTo(-50, -72); p.lineTo(-84, -58); p.lineTo(-50, -52); p.closePath() }))
      b.shape(0xf3dcb0, path(p => { p.moveTo(-6, 8); p.quadraticCurveTo(28, -8, 74, -12); p.quadraticCurveTo(50, 24, 14, 24); p.closePath() }))
      b.shape(INK, oval(-38, -62, 4, 4))
      b.stroke(0xe2542a, 7, line([6, 42], [6, 54], [0, 66], [-6, 68], [-14, 68]))
      b.stroke(0xe2542a, 7, line([30, 40], [32, 52], [28, 64], [22, 66], [14, 66]))
    },
  },
}

/** The colour of a flag, for a cloth that belongs to it. */
export const clothColour = (name: FlagName) => pictures[name].cloth

const onCloth = (g: Draw): Brush => ({
  shape(fill, ...parts) { g.strokeStyle = css(INK); g.lineWidth = 9; for (const p of parts) g.stroke(p); g.fillStyle = css(fill); for (const p of parts) g.fill(p) },
  stroke(colour, width, p) { g.strokeStyle = css(colour); g.lineWidth = width; g.stroke(p) },
})
/** Drawn with a stick: a dark line, with a little wall of sand beside it. */
const inSand = (g: Draw): Brush => ({
  shape(_, ...parts) {
    for (const [colour, width, off] of [[0xf3d9a0, 9, 2], [0x6f4526, 7, 0]] as const) { g.save(); g.translate(off, off); g.strokeStyle = css(colour); g.lineWidth = width; for (const p of parts) g.stroke(p); g.restore() }
    g.fillStyle = css(0xd2a765); for (const p of parts) g.fill(p)
  },
  stroke(_, width, p) { g.strokeStyle = css(0x6f4526); g.lineWidth = Math.min(6, width); g.stroke(p) },
})

const painted = new Map<FlagName, THREE.CanvasTexture>()
/** The cloth with its border and its picture. */
function clothOf(name: FlagName) {
  if (!painted.has(name)) painted.set(name, canvasTexture(384, 272, g => {
    const { cloth, edge, draw } = pictures[name]
    g.fillStyle = css(cloth); g.fillRect(0, 0, 384, 272)
    g.strokeStyle = css(edge); g.lineWidth = 12; g.strokeRect(17, 17, 350, 238)
    g.strokeStyle = css(INK); g.lineWidth = 8; g.strokeRect(4, 4, 376, 264)
    g.translate(192, 136); g.scale(1.42, 1.42); g.lineJoin = g.lineCap = 'round'
    draw(onCloth(g))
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
  const { cloth, edge } = pictures[name], v = (y: number) => new THREE.Vector3(0, y, 0), parts = [tint(limb(v(0), v(2.1), 0.026, 0.02, 0, 7, 3), 0xb98a55, 0x6a4426), tint(limb(v(1.1), v(1.98), 0.07, 0.06, 0.02, 9, 6), cloth, new THREE.Color(cloth).multiplyScalar(0.7).getHex())]
  for (const y of [1.28, 1.78]) parts.push(tint(new THREE.TorusGeometry(0.074, 0.014, 5, 12).rotateX(Math.PI / 2).translate(0, y, 0), edge))
  return inked(mergeGeometries(parts.map(g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g })), paint({ vertexColors: true }), 0.01)
}

/** Pali's drawing of it, for something that lies on the ground. */
export const sandDrawing = (name: Brother) => decal(g => {
  g.translate(128, 128); g.lineJoin = g.lineCap = 'round'
  // Smooth sand with a soft edge.
  for (let i = 0; i < 9; i++) { g.fillStyle = css(0xd4aa68, 0.34); g.beginPath(); g.roundRect(-126 + i * 2, -100 + i * 2, 252 - i * 4, 200 - i * 4, 26); g.fill() }
  const brush = inSand(g)
  brush.stroke(0, 6, line([-104, -76], [0, -82], [104, -76], [108, 0], [104, 76], [0, 80], [-104, 76], [-106, 0], [-104, -76]))
  g.scale(0.88, 0.88)
  pictures[name].draw(brush)
})
