/** Grass as high as a man: a place to hide. And ripe rice, which reaches to his hips and moves in the same way. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point, World } from '../sim/world'
import { clock, paint, tint } from './paint'
import { setInstance } from './plants'
import type { MoodColours } from './sky'
import { distanceTo, seededRandom } from './util'

const HEIGHT = 1.36, CELL = 8
/** How many people and animals can push the grass aside at the same time. */
const BENDS = 8

function blade(long: number, wide: number, lean: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(wide, long, 1, 4).translate(0, long / 2, 0), p = g.attributes.position!
  for (let i = 0; i < p.count; i++) {
    const t = Math.max(0, p.getY(i) / long)
    p.setXYZ(i, p.getX(i) * (1 - t ** 1.6 * 0.94), p.getY(i) - lean * t * t * 0.35, lean * t * t)
  }
  return g
}

function tuft(random: () => number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  for (let i = 0; i < 7; i++) {
    const long = HEIGHT * (0.72 + 0.28 * random()), turn = i * 0.9 + random() * 0.5, out = 0.05 + random() * 0.17
    parts.push(tint(blade(long, 0.075 + random() * 0.03, 0.12 + random() * 0.35), i % 3 ? 0xe2c263 : 0xb9b551, i % 2 ? 0x4c5a26 : 0x5d6a2c).rotateY(turn).translate(Math.sin(turn) * out, 0, Math.cos(turn) * out))
  }
  // Two of them carry seeds.
  for (const turn of [0.7, 3.4]) {
    parts.push(tint(blade(HEIGHT * 1.02, 0.02, 0.2), 0xc9a653, 0x6d6a30).rotateY(turn))
    const head = new THREE.PlaneGeometry(0.07, 0.3, 2, 2), p = head.attributes.position!
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (Math.abs(p.getY(i)) > 0.1 ? 0.15 : 1))
    parts.push(tint(head, 0xf0dda0, 0xc68f4a).rotateX(0.35).translate(0, HEIGHT * 0.95 + 0.08, 0.24).rotateY(turn))
  }
  const g = mergeGeometries(parts), n = g.attributes.normal!
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0.25)
  g.deleteAttribute('uv')
  return g
}

/** A plant of ripe rice. Its ears are so heavy that they hang. */
function riceTuft(random: () => number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  for (let i = 0; i < 6; i++) {
    const turn = i * 1.05 + random() * 0.4, out = 0.05 + random() * 0.13, long = HEIGHT * (0.78 + 0.2 * random()), lean = 0.2 + random() * 0.25, on = (g: THREE.BufferGeometry) => parts.push(g.rotateY(turn).translate(Math.sin(turn) * out, 0, Math.cos(turn) * out))
    on(tint(blade(long, 0.07, lean), i % 2 ? 0xe0b64c : 0xc9b04e, 0x7d7a34))
    if (i % 3 === 2) continue
    // The ear: thin where it begins, then thick with grains, and bent down.
    const ear = new THREE.PlaneGeometry(0.11, 0.46, 2, 5), p = ear.attributes.position!
    for (let j = 0; j < p.count; j++) { const t = 0.5 - p.getY(j) / 0.46; p.setXYZ(j, p.getX(j) * (0.25 + Math.sin(Math.min(1, t * 1.1) * Math.PI) * 0.85), long * 0.94 + 0.1 * Math.sin(t * 2.6) - 0.36 * t * t, lean * 0.72 + 0.36 * t) }
    on(tint(ear, 0xffd76a, 0xd8952f))
  }
  const g = mergeGeometries(parts), n = g.attributes.normal!
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0.25)
  g.deleteAttribute('uv')
  return g
}

const windAndPeople = /* glsl */ `
  vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0);
  vec2 root = instanceMatrix[3].xz;
  float up = transformed.y / ${HEIGHT.toFixed(2)}, away = distance(root, uEye);
  // Far away there are fewer tufts, so each one is drawn broader.
  mvPosition.xz = mix(root, mvPosition.xz, 1.0 + 0.8 * smoothstep(14.0, 60.0, away));

  float gust = sin(uTime * 0.95 + root.x * 0.17 + root.y * 0.12);
  vec2 lean = vec2(0.13 * gust + 0.045 * sin(uTime * 2.9 + root.x * 1.7 + root.y * 1.3), 0.05 * sin(uTime * 1.7 + root.y * 0.6));
  float low = 0.0;
  for (int i = 0; i < ${BENDS}; i++) {
    vec2 off = root - uBends[i].xy;
    float far = length(off), near = uBends[i].z * smoothstep(0.85, 0.15, far);
    lean += off / max(far, 0.08) * near * 0.75;
    lean += vec2(sin(uTime * 19.0 + root.y * 5.0), cos(uTime * 17.0 + root.x * 5.0)) * 0.05 * uBends[i].w * smoothstep(1.7, 0.5, far);
    low = max(low, near * 0.45);
  }
  // Grass between the eye and Aba makes way.
  vec2 ray = uAba - uEye;
  float along = clamp(dot(root - uEye, ray) / max(dot(ray, ray), 0.01), 0.0, 1.0);
  low = max(low, max(0.78 * smoothstep(1.25, 0.4, distance(root, uEye + ray * along)), smoothstep(1.4, 0.7, away)));
  mvPosition.xz += lean * up * up;
  mvPosition.y -= transformed.y * (low + 0.3 * dot(lean, lean) * up);
  mvPosition = modelViewMatrix * mvPosition;
  gl_Position = projectionMatrix * mvPosition;`

/** Patches of grass. `a` and `b` are half their length and width. */
export interface Meadow {
  world: Pick<World, 'heightAt' | 'inTallGrass'>
  patches: readonly (Point & { a: number; b: number })[]
  /** Where nothing grows, because somebody has walked or rested there. */
  isTrodden(x: number, z: number): boolean
  /** Ripe rice grows here. Without it, it is grass. */
  rice?: boolean
}

interface Cell { mesh: THREE.InstancedMesh; centre: Point; full: number }

export class TallGrass {
  readonly group = new THREE.Group()
  private readonly cells: Cell[] = []
  private readonly uniforms = {
    uTime: clock, uEye: { value: new THREE.Vector2() }, uAba: { value: new THREE.Vector2() },
    /** x, z, how much they push (0 to 1), and how much they rustle. */
    uBends: { value: Array.from({ length: BENDS }, () => new THREE.Vector4(0, 0, 0, 0)) },
  }

  /** `perMetre` is the number of tufts on a square metre. */
  constructor({ world: { heightAt, inTallGrass }, patches, isTrodden, rice = false }: Meadow, perMetre: number) {
    const random = seededRandom(404), shape = rice ? riceTuft(random) : tuft(random), high = rice ? 0.58 : 0.82, material = paint({ vertexColors: true, side: THREE.DoubleSide })
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, this.uniforms)
      shader.vertexShader = `uniform float uTime; uniform vec2 uEye, uAba; uniform vec4 uBends[${BENDS}];\n` + shader.vertexShader.replace('#include <project_vertex>', windAndPeople)
      // Both sides of a blade take the light in the same way.
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
    }
    const spots = new Map<string, { x: number; z: number; colour: THREE.Color }[]>()
    patches.forEach((g, own) => {
      for (let i = Math.round(4 * g.a * g.b * perMetre); i > 0; i--) {
        const x = g.x + (random() * 2 - 1) * g.a, z = g.z + (random() * 2 - 1) * g.b
        // Where two patches meet, the grass belongs to the first.
        if (!inTallGrass(x, z) || isTrodden(x, z) || patches.slice(0, own).some(o => ((x - o.x) / o.a) ** 2 + ((z - o.z) / o.b) ** 2 < 1)) continue
        const key = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`, tone = Math.sin(x * 0.4) * Math.cos(z * 0.5 + 1) + random() - 0.5
        if (!spots.has(key)) spots.set(key, [])
        spots.get(key)!.push({ x, z, colour: new THREE.Color(1, 1, 1).lerp(new THREE.Color(tone > 0 ? 0xffd9a0 : 0xb8d08c), Math.min(1, Math.abs(tone) * 0.7)) })
      }
    })
    for (const [key, here] of spots) {
      const [cx, cz] = key.split(',').map(Number) as [number, number], mesh = new THREE.InstancedMesh(shape, material, here.length)
      here.forEach((s, i) => {
        setInstance(mesh, i, s.x, heightAt(s.x, s.z) - 0.03, s.z, [1, high + random() * (rice ? 0.1 : 0.3), 1], random() * 6.3)
        mesh.setColorAt(i, s.colour)
      })
      this.group.add(mesh)
      this.cells.push({ mesh, centre: { x: (cx + 0.5) * CELL, z: (cz + 0.5) * CELL }, full: here.length })
    }
  }

  /** `movers` push the grass aside. The first one is Aba. */
  update(eye: THREE.Vector3, movers: readonly (Point & { moving: boolean })[]) {
    this.uniforms.uEye.value.set(eye.x, eye.z)
    this.uniforms.uBends.value.forEach((bend, i) => {
      const m = movers[i]
      if (m) bend.set(m.x, m.z, 1, m.moving ? 1 : 0)
      else bend.set(0, 0, 0, 0)
    })
    if (movers[0]) this.uniforms.uAba.value.set(movers[0].x, movers[0].z)
    else this.uniforms.uAba.value.copy(this.uniforms.uEye.value)
    // The tufts of a cell are in random order, so any part of them covers it evenly.
    for (const { mesh, centre, full } of this.cells) {
      const d = distanceTo(eye.x, eye.z, centre)
      mesh.count = Math.ceil(full * (d < 20 ? 1 : d < 38 ? 0.62 : 0.38))
    }
  }
}

/** Blades at the edge of the picture while he hides in the grass. */
export class GrassFrame {
  readonly group = new THREE.Group()
  private readonly blades: { mesh: THREE.Mesh; side: number; along: number; turn: number }[] = []
  private readonly material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, fog: false })
  private shown = 0

  constructor() {
    const random = seededRandom(66)
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1, along = random()
      const mesh = new THREE.Mesh(tint(blade(0.42 + random() * 0.3, 0.035 + random() * 0.03, 0), [0x8d8a3a, 0xb99a45, 0x5b6a2b][i % 3]!, 0x26301a), this.material)
      mesh.renderOrder = 20 + i
      mesh.frustumCulled = false
      this.blades.push({ mesh, side, along, turn: random() - 0.5 })
      this.group.add(mesh)
    }
  }

  /** `cover` is 1 when he is hidden well, and 0 outside the grass. */
  update(camera: THREE.PerspectiveCamera, cover: number, mood: MoodColours, dt: number) {
    this.shown += (cover - this.shown) * (1 - Math.exp(-dt * 5))
    this.group.visible = this.shown > 0.02
    if (!this.group.visible) return
    this.group.position.copy(camera.position)
    this.group.quaternion.copy(camera.quaternion)
    this.material.color.copy(mood.light).multiplyScalar(0.85)
    const deep = 0.6, high = Math.tan((camera.fov * Math.PI) / 360) * deep, wide = high * camera.aspect
    for (const { mesh, side, along, turn } of this.blades) {
      // Most of them stand at the two sides, and few in the middle, where he is.
      const inward = along ** 1.5 * 0.42, sway = 0.05 * Math.sin(clock.value * 1.4 + turn * 9 + along * 4)
      mesh.position.set(side * wide * (1.04 - inward), -high * (1.02 + 0.5 * along) - (1 - this.shown) * 0.6, -deep)
      mesh.rotation.set(0, 0, side * (0.14 - along * 0.3) + turn * 0.35 + sway)
    }
  }
}
