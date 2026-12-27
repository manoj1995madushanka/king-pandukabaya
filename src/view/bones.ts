/** Helpers for bodies that are built from simple shapes on a small skeleton. */
import * as THREE from 'three'
import { clamp, lerp } from './util'

/** Fixes every point of a shape to one bone. */
export function bind(g: THREE.BufferGeometry, boneIndex: number): THREE.BufferGeometry {
  const n = g.attributes.position!.count, index = new Uint16Array(n * 4), weight = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) { index[i * 4] = boneIndex; weight[i * 4] = 1 }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4))
  g.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4))
  return g
}

/** A round limb that hangs down from 0, with rounded ends. */
export function tube(r1: number, r2: number, length: number): THREE.BufferGeometry {
  const g = new THREE.CapsuleGeometry(1, 1, 4, 9)
  const p = g.attributes.position!
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), t = clamp(0.5 - y, 0, 1), r = lerp(r1, r2, t), cap = Math.max(0, Math.abs(y) - 0.5) * Math.sign(y)
    p.setXYZ(i, p.getX(i) * r, -t * length + cap * r, p.getZ(i) * r)
  }
  g.computeVertexNormals()
  return g
}
