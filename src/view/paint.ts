/** Colours and materials of the painted world. Earth pigments, as on a temple wall, with ink outlines. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const INK = 0x2a120d
export const pigment = {
  ochre: 0xd49a4a, clay: 0xb5643a, red: 0xa8321f, cream: 0xf3e2b8, sand: 0xe0bd7c, leaf: 0x4f7d3a, leafDark: 0x2f5a35,
  leafLight: 0x86a344, moss: 0x7c8a3c, water: 0x2f8f83, waterDeep: 0x0f4a4c, bark: 0x7a4a2c, thatch: 0xc69045, gold: 0xffc94d,
  blue: 0x6fc7ff, lotus: 0xe7879a, stone: 0xa08f78, skin: 0x8a5230, hair: 0x1d1210,
}

const ramp = new THREE.DataTexture(new Uint8Array([120, 120, 190, 255]), 4, 1, THREE.RedFormat)
ramp.needsUpdate = true

/** Shared clock for everything that moves in the wind. */
export const clock = { value: 0 }

export function paint(options: THREE.MeshToonMaterialParameters = {}): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({ gradientMap: ramp, ...options })
}

type Shader = Parameters<THREE.Material['onBeforeCompile']>[0]
const insert = (shader: Shader, after: string, code: string) => {
  shader.vertexShader = shader.vertexShader.replace(after, `${after}\n${code}`)
}

/** Bends the top of a plant. Use on instanced meshes. */
const windCode = (strength: number) => `
  #ifdef USE_INSTANCING
    float sway = sin(uTime * 1.3 + instanceMatrix[3].x * 0.35 + instanceMatrix[3].z * 0.27) + 0.4 * sin(uTime * 3.1 + instanceMatrix[3].z);
    transformed.x += sway * ${strength.toFixed(4)} * position.y * position.y;
  #endif`

export function windy<T extends THREE.Material>(material: T, strength: number): T {
  material.onBeforeCompile = shader => {
    shader.uniforms.uTime = clock
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader
    insert(shader, '#include <begin_vertex>', windCode(strength))
  }
  material.customProgramCacheKey = () => `wind${strength}`
  return material
}

/** Leaves out the ink of a tree while the camera is inside its leaves. From in there, the ink would cover everything. */
const crownCode = `
  #ifdef USE_INSTANCING
    vec3 above = (cameraPosition - instanceMatrix[3].xyz) / length(instanceMatrix[0].xyz);
    if (above.y > 2.6 && length(above.xz) < 3.1) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  #endif`

/** The ink line: the same shape drawn inside out and slightly larger, in dark brown. `tree` is for shapes with a crown of leaves. */
export function ink(width: number, wind = 0, tree = false): THREE.MeshBasicMaterial {
  const material = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })
  material.onBeforeCompile = shader => {
    shader.uniforms.uTime = clock
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader
    insert(shader, '#include <begin_vertex>', `transformed += normalize(normal) * ${width.toFixed(4)};${wind ? windCode(wind) : ''}`)
    if (tree) insert(shader, '#include <project_vertex>', crownCode)
  }
  material.customProgramCacheKey = () => `ink${width}/${wind}/${tree}`
  return material
}

/** Gives every vertex one colour, optionally shading from `bottom` to `top`. */
export function tint(geometry: THREE.BufferGeometry, top: number, bottom = top): THREE.BufferGeometry {
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox!, position = geometry.attributes.position!
  const a = new THREE.Color(bottom), b = new THREE.Color(top), c = new THREE.Color()
  const colours = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    c.lerpColors(a, b, (position.getY(i) - min.y) / (max.y - min.y || 1)).toArray(colours, i * 3)
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3))
  return geometry
}

/** A mesh with its ink line. */
export function inked(geometry: THREE.BufferGeometry, material: THREE.Material, width = 0.03): THREE.Group {
  const group = new THREE.Group()
  group.add(new THREE.Mesh(geometry, material), new THREE.Mesh(geometry, ink(width)))
  return group
}

export function canvasTexture(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = width; canvas.height = height
  // Draw on the processor: thousands of strokes queued on the graphics card hold up the first frame for seconds.
  draw(canvas.getContext('2d', { willReadFrequently: true })!)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export const css = (hex: number, alpha = 1) => `rgba(${hex >> 16},${(hex >> 8) & 255},${hex & 255},${alpha})`

/** Many things that never move, drawn as few: whatever is painted in the same way becomes one mesh. */
export function merged(...things: THREE.Object3D[]): THREE.Group {
  const all = new THREE.Group(), alike = new Map<string, { material: THREE.Material; shapes: THREE.BufferGeometry[] }>()
  for (const thing of things) {
    thing.updateMatrixWorld(true)
    thing.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return
      const material = o.material as THREE.MeshToonMaterial, shape = (o.geometry as THREE.BufferGeometry).clone().applyMatrix4(o.matrixWorld)
      const key = [material.type, material.customProgramCacheKey(), material.color.getHex(), material.map?.uuid, material.side, Object.keys(shape.attributes).sort(), !!shape.index].join()
      if (!alike.has(key)) alike.set(key, { material, shapes: [] })
      alike.get(key)!.shapes.push(shape)
    })
  }
  for (const { material, shapes } of alike.values()) all.add(new THREE.Mesh(mergeGeometries(shapes), material))
  return all
}
