/** The ground of a world: one painted cloth, thousands of brush strokes laid over the hills. */
import * as THREE from 'three'
import type { Plant, Point, Rock, World } from '../sim/world'
import { canvasTexture, css, paint } from './paint'
import { seededRandom } from './util'

/** A rectangle of the world, around `centre`. */
export interface Area { centre: Point; halfX: number; halfZ: number }

export interface GroundPlan {
  heightAt: World['heightAt']
  /** How much ground there is, and how fine its grid is. The grid is finest in the middle. */
  land: Area & { cellsX: number; cellsZ: number }
  /** The part that is painted. Beyond it the painting is mirrored. */
  painted: Area
  pixelsX: number
  strokes: number
  seed: number
  /** Where the next stroke goes. */
  place(i: number, random: () => number): Point
  /** Mixes the colour of the ground at a place into `mix`. */
  colour(x: number, z: number, mix: THREE.Color, other: THREE.Color): void
  /** The direction of a stroke, or null for a loose one. */
  along(x: number, z: number): number | null
  under: number
  shadows: { plants: readonly Plant[]; rocks: readonly Rock[] }
}

const squeeze = (t: number) => Math.sign(t) * (0.45 * Math.abs(t) + 0.55 * Math.abs(t) ** 2.2)

export function makeGround(plan: GroundPlan): THREE.Mesh {
  const { land, painted, heightAt } = plan
  const geometry = new THREE.PlaneGeometry(land.halfX * 2, land.halfZ * 2, land.cellsX, land.cellsZ).rotateX(-Math.PI / 2)
  const position = geometry.attributes.position!, uv = geometry.attributes.uv!
  for (let i = 0; i < position.count; i++) {
    const x = land.centre.x + squeeze(position.getX(i) / land.halfX) * land.halfX, z = land.centre.z + squeeze(position.getZ(i) / land.halfZ) * land.halfZ
    position.setXYZ(i, x, heightAt(x, z), z)
    uv.setXY(i, (x - painted.centre.x + painted.halfX) / (2 * painted.halfX), 1 - (z - painted.centre.z + painted.halfZ) / (2 * painted.halfZ))
  }
  geometry.computeVertexNormals()
  const map = canvasTexture(plan.pixelsX, Math.round((plan.pixelsX * painted.halfZ) / painted.halfX), g => paintGround(g, plan))
  map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping
  return new THREE.Mesh(geometry, withDetail(paint({ map }), painted))
}

/** Adds small dabs and pebbles, repeated every few metres, so the ground stays crisp close up. */
function withDetail(material: THREE.MeshToonMaterial, { halfX, halfZ }: Area) {
  const detail = canvasTexture(512, 512, g => {
    const random = seededRandom(14)
    g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 900; i++) {
      const x = random() * 512, y = random() * 512, r = 2 + random() * 9, bright = random() < 0.5
      g.fillStyle = bright ? 'rgba(165,165,165,0.45)' : 'rgba(92,92,92,0.4)'
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { g.beginPath(); g.ellipse(x + dx, y + dy, r, r * 0.35, 0.4 + random() * 0.05, 0, 7); g.fill() }
    }
  })
  detail.wrapS = detail.wrapT = THREE.RepeatWrapping
  detail.colorSpace = THREE.NoColorSpace
  material.addEventListener('dispose', () => detail.dispose())
  material.onBeforeCompile = shader => {
    shader.uniforms.uDetail = { value: detail }
    shader.fragmentShader = 'uniform sampler2D uDetail;\n' + shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n diffuseColor.rgb *= 0.55 + 0.9 * texture2D(uDetail, vMapUv * vec2(${(halfX / 1.941176).toFixed(1)}, ${(halfZ / 1.941176).toFixed(1)})).r;`)
  }
  return material
}

function paintGround(g: CanvasRenderingContext2D, plan: GroundPlan) {
  const { painted } = plan, random = seededRandom(plan.seed), scale = plan.pixelsX / (2 * painted.halfX)
  const pixelX = (x: number) => (x - painted.centre.x + painted.halfX) * scale, pixelZ = (z: number) => (z - painted.centre.z + painted.halfZ) * scale
  const mix = new THREE.Color(), other = new THREE.Color()
  g.fillStyle = css(plan.under)
  g.fillRect(0, 0, g.canvas.width, g.canvas.height)
  g.lineCap = 'round'
  for (let i = 0; i < plan.strokes; i++) {
    const { x, z } = plan.place(i, random)
    plan.colour(x, z, mix, other)
    mix.offsetHSL((random() - 0.5) * 0.02, 0, (random() - 0.5) * 0.085)
    g.strokeStyle = `#${mix.getHexString()}`
    g.globalAlpha = 0.62
    g.lineWidth = 3 + random() * 9
    const px = pixelX(x), pz = pixelZ(z), long = 8 + random() * 22, turn = plan.along(x, z) ?? random() * 0.9 - 0.45
    g.beginPath()
    g.moveTo(px - Math.cos(turn) * long, pz - Math.sin(turn) * long)
    g.quadraticCurveTo(px + random() * 8 - 4, pz + random() * 8 - 4, px + Math.cos(turn) * long, pz + Math.sin(turn) * long)
    g.stroke()
  }
  // Shade under the trees and rocks, painted on.
  for (const p of [...plan.shadows.plants.map(p => ({ ...p, reach: p.kind === 'broad' ? 2.7 : 1.7 })), ...plan.shadows.rocks.map(r => ({ ...r, reach: 1.5 }))]) {
    if (Math.abs(p.x - painted.centre.x) > painted.halfX || Math.abs(p.z - painted.centre.z) > painted.halfZ) continue
    g.globalAlpha = 0.26
    g.fillStyle = css(0x23331c)
    for (let i = 0; i < 5; i++) {
      const r = p.reach * p.size * (0.6 + random() * 0.45) * scale
      g.beginPath()
      g.ellipse(pixelX(p.x + 0.7 + random() - 0.5), pixelZ(p.z + 0.4 + random() - 0.5), r, r * 0.8, random() * 3, 0, 7)
      g.fill()
    }
  }
  g.globalAlpha = 1
}
