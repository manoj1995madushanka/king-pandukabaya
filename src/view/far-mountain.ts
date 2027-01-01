import * as THREE from 'three'
import type { Point, World } from '../sim/world'
import type { MoodColours } from './sky'
import { clamp } from './util'

/** The piece of land that is covered, in metres, and how fine its grid is. */
export interface FarPlan { centre: Point; wideX: number; wideZ: number; cellsX: number; cellsZ: number; heightAt: World['heightAt']; /** How high it looks there. */ looks(x: number, z: number, ground: number): number }

/**
 * A mountain that nobody can go to, painted over its own lower slopes. Near him it is clear, and further away it hides what the pale air
 * would wash out. So it can be seen from everywhere.
 */
export class FarMountain {
  readonly mesh: THREE.Mesh
  private readonly uniforms = { uFoot: { value: new THREE.Color() }, uTop: { value: new THREE.Color() }, uNear: { value: 34 }, uFar: { value: 135 }, uHigh: { value: 1 } }

  /** `high` is where its colours end. */
  constructor({ centre, wideX, wideZ, cellsX, cellsZ, heightAt, looks }: FarPlan, high: number) {
    this.uniforms.uHigh.value = high
    const g = new THREE.PlaneGeometry(wideX, wideZ, cellsX, cellsZ).rotateX(-Math.PI / 2).translate(centre.x, 0, centre.z), p = g.attributes.position!, cover = new Float32Array(p.count)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), ground = heightAt(x, z), y = looks(x, z, ground)
      p.setY(i, y)
      cover[i] = clamp((y - ground) / 5, 0, 1)
    }
    g.setAttribute('cover', new THREE.BufferAttribute(cover, 1))
    g.computeVertexNormals()
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `attribute float cover; varying float vCover, vShade, vUp, vFar;
        void main() {
          vCover = cover; vShade = dot(normal, normalize(vec3(-0.55, 0.6, 0.55))); vUp = position.y;
          vec4 at = modelViewMatrix * vec4(position, 1.0); vFar = -at.z; gl_Position = projectionMatrix * at;
        }`,
      fragmentShader: /* glsl */ `uniform vec3 uFoot, uTop; uniform float uNear, uFar, uHigh; varying float vCover, vShade, vUp, vFar;
        void main() {
          float h = clamp(vUp / uHigh, 0.0, 1.0), wash = floor(h * 6.0 + 0.8 * vShade) / 6.0;
          vec3 c = mix(uFoot, uTop, mix(h, wash, 0.6)) * (0.86 + 0.22 * smoothstep(0.3, 0.75, vShade));
          gl_FragColor = vec4(c, vCover * smoothstep(mix(uNear, uFar, 0.2), mix(uNear, uFar, 0.8), vFar));
          #include <colorspace_fragment>
        }`,
    }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = -1
  }

  light(mood: MoodColours, fog: THREE.Fog) {
    this.uniforms.uTop.value.copy(mood.hills).multiplyScalar(0.84)
    this.uniforms.uFoot.value.copy(fog.color).lerp(mood.hills, 0.55)
    this.uniforms.uNear.value = fog.near; this.uniforms.uFar.value = fog.far
  }
}
