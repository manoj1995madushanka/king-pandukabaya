import * as THREE from 'three'
import { distanceToLine } from '../../sim/math'
import { heightAt, HOUSE, PATH, plants, pondDistance, ROAD, rocks, VILLAGE } from '../../sim/pond/world'
import { canvasTexture, css, paint, pigment } from '../paint'
import { clamp, distanceTo, seededRandom, smoothstep } from '../util'

const HALF = 66, PIXELS = 2048
const toPixel = (v: number) => ((v + HALF) / (2 * HALF)) * PIXELS

/** The ground is one painted cloth: thousands of brush strokes laid over the hills. */
export function makeGround(): THREE.Mesh {
  const size = 212, cells = 190
  const geometry = new THREE.PlaneGeometry(size, size, cells, cells).rotateX(-Math.PI / 2)
  const position = geometry.attributes.position!, uv = geometry.attributes.uv!
  for (let i = 0; i < position.count; i++) {
    // Squeeze the grid towards the middle, so the pond gets the finest detail.
    const x = squeeze(position.getX(i) / (size / 2)) * (size / 2), z = squeeze(position.getZ(i) / (size / 2)) * (size / 2)
    position.setXYZ(i, x, heightAt(x, z), z)
    uv.setXY(i, (x + HALF) / (2 * HALF), 1 - (z + HALF) / (2 * HALF))
  }
  geometry.computeVertexNormals()
  const map = canvasTexture(PIXELS, PIXELS, paintGround)
  map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping
  return new THREE.Mesh(geometry, withDetail(paint({ map })))
}

/** Adds small dabs and pebbles, repeated every few metres, so the ground stays crisp close up. */
function withDetail(material: THREE.MeshToonMaterial) {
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
  material.onBeforeCompile = shader => {
    shader.uniforms.uDetail = { value: detail }
    shader.fragmentShader = 'uniform sampler2D uDetail;\n' + shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= 0.55 + 0.9 * texture2D(uDetail, vMapUv * 34.0).r;')
  }
  return material
}

const squeeze = (t: number) => Math.sign(t) * (0.45 * Math.abs(t) + 0.55 * Math.abs(t) ** 2.2)

function paintGround(g: CanvasRenderingContext2D) {
  const random = seededRandom(9)
  const mix = new THREE.Color(), other = new THREE.Color()
  g.fillStyle = css(pigment.moss)
  g.fillRect(0, 0, PIXELS, PIXELS)
  g.lineCap = 'round'

  const yard = (x: number, z: number) => Math.min(distanceTo(x, z, HOUSE), ...VILLAGE.map(v => distanceTo(x, z, v) + 2))
  for (let i = 0; i < 26000; i++) {
    const near = i % 3 === 0
    const x = (random() * 2 - 1) * (near ? 26 : HALF), z = (random() * 2 - 1) * (near ? 22 : HALF)
    const d = pondDistance(x, z), track = Math.min(distanceToLine(x, z, PATH), distanceToLine(x, z, ROAD) - 0.4)
    const patch = Math.sin(x * 0.21 + 2) * Math.cos(z * 0.17) + Math.sin(x * 0.07 - z * 0.09)
    if (d < 1) mix.set(pigment.sand).lerp(other.set(0x3d6b52), smoothstep(1, 0.45, d))
    else {
      mix.set(patch > 0.2 ? 0x93994a : pigment.moss).lerp(other.set(pigment.leaf), clamp(-patch * 0.4, 0, 0.6))
      mix.lerp(other.set(0x55692f), smoothstep(30, 56, Math.hypot(x, z)))
      mix.lerp(other.set(pigment.sand), smoothstep(1.28, 1.02, d))
      mix.lerp(other.set(pigment.ochre), Math.max(smoothstep(2.4, 1.1, track), smoothstep(7.5, 4.5, yard(x, z))))
    }
    mix.offsetHSL((random() - 0.5) * 0.02, 0, (random() - 0.5) * 0.085)
    g.strokeStyle = `#${mix.getHexString()}`
    g.globalAlpha = 0.62
    g.lineWidth = 3 + random() * 9
    const px = toPixel(x), pz = toPixel(z), long = 8 + random() * 22, turn = d < 1.25 ? Math.atan2(z, x) + Math.PI / 2 : random() * 0.9 - 0.45
    g.beginPath()
    g.moveTo(px - Math.cos(turn) * long, pz - Math.sin(turn) * long)
    g.quadraticCurveTo(px + random() * 8 - 4, pz + random() * 8 - 4, px + Math.cos(turn) * long, pz + Math.sin(turn) * long)
    g.stroke()
  }
  // Shade under the trees and rocks, painted on.
  for (const p of [...plants.map(p => ({ ...p, reach: p.kind === 'broad' ? 2.7 : 1.7 })), ...rocks.map(r => ({ ...r, reach: 1.5 }))]) {
    if (Math.abs(p.x) > HALF || Math.abs(p.z) > HALF) continue
    g.globalAlpha = 0.26
    g.fillStyle = css(0x23331c)
    for (let i = 0; i < 5; i++) {
      const r = toPixel(p.reach * p.size * (0.6 + random() * 0.45)) - toPixel(0)
      g.beginPath()
      g.ellipse(toPixel(p.x + 0.7 + random() - 0.5), toPixel(p.z + 0.4 + random() - 0.5), r, r * 0.8, random() * 3, 0, 7)
      g.fill()
    }
  }
  g.globalAlpha = 1
}
