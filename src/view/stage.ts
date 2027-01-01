/** Renderer, sky, light and camera, for any chapter. What stands in the world comes from the chapter's scenery. */
import * as THREE from 'three'
import type { ChapterState, GameEvent } from '../sim/chapter'
import { FollowCamera } from './camera'
import { clock } from './paint'
import type { Scenery } from './scenery'
import { MoodColours, moods, Sky } from './sky'

export class Stage {
  readonly view: FollowCamera
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly sky = new Sky()
  private readonly mood = new MoodColours(moods.morning)
  private readonly sun = new THREE.DirectionalLight()
  private readonly ambient = new THREE.HemisphereLight()
  private readonly fog = new THREE.Fog(0xffffff, 30, 130)

  constructor(private readonly canvas: HTMLCanvasElement, private readonly rich: boolean, private scenery: Scenery) {
    this.view = new FollowCamera(scenery.world)
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: rich, powerPreference: 'high-performance' })
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.scene.fog = this.fog
    this.scene.background = this.fog.color
    this.scene.add(this.sky.group, scenery.group, this.sun, this.sun.target, this.ambient)
    this.resize()
  }

  /** Clears the stage for another chapter. */
  change(scenery: Scenery) {
    this.scene.remove(this.scenery.group)
    dispose(this.scenery.group)
    this.scenery = scenery
    this.scene.add(scenery.group)
    this.view.letGo()
  }

  /** Prepares every shader up front, so nothing stutters the first time it is seen. */
  async warmUp(state: ChapterState) {
    const hidden: THREE.Object3D[] = []
    this.scene.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true } })
    await this.renderer.compileAsync(this.scene, this.view.camera)
    for (const o of hidden) o.visible = false
    this.draw(state, 0, true, 0)
  }

  /** Draws fewer pixels. */
  coarser() {
    const ratio = this.renderer.getPixelRatio()
    if (ratio > 0.7) { this.renderer.setPixelRatio(ratio * 0.85); this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight, false) }
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas
    if (!w || !h) return
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.rich ? 1.6 : 1.25))
    this.renderer.setSize(w, h, false)
    this.view.resize(w, h)
  }

  /** Numbers for the performance check. */
  get info() { return this.renderer.info.render }

  react(event: GameEvent, state: ChapterState) {
    if (event.type === 'retry' || (event.type === 'blink' && this.scenery.longBlinks)) this.mood.towards(this.scenery.mood(state), 1)
    this.scenery.react(event, state)
  }

  draw(state: ChapterState, dt: number, title: boolean, titleSeconds: number) {
    clock.value += dt
    this.mood.towards(this.scenery.mood(state), 1 - Math.exp(-dt * 0.55))
    this.view.world = this.scenery.world
    if (title) { this.scenery.orbit(this.view.camera, titleSeconds); this.view.letGo() }
    else this.view.follow(state.player, this.scenery.shot(state), dt)
    this.scenery.update(state, dt, title, this.mood)
    this.setLight(state)
    this.renderer.render(this.scene, this.view.camera)
  }

  /** Where a point in the world falls on screen, from 0 to 1. `z` above 1 means behind the camera. */
  project(x: number, y: number, z: number): THREE.Vector3 {
    const p = new THREE.Vector3(x, y, z).project(this.view.camera)
    return p.set(p.x / 2 + 0.5, 0.5 - p.y / 2, p.z)
  }

  private setLight(state: ChapterState) {
    const { camera } = this.view, m = this.mood
    this.sky.update(m, camera, 0.016)
    this.sky.group.visible = true
    this.sun.color.copy(m.light); this.sun.intensity = m.lightPower
    this.sun.position.copy(this.sky.sunDirection).multiplyScalar(40).add(camera.position)
    this.sun.position.y += 14
    this.sun.target.position.copy(camera.position)
    this.ambient.color.copy(m.shade); this.ambient.groundColor.copy(m.shade).multiplyScalar(0.62); this.ambient.intensity = m.shadePower
    this.fog.color.copy(m.low).lerp(m.hills, 0.35)
    this.fog.near = 34; this.fog.far = 135
    this.scenery.light(state, { mood: m, fog: this.fog, sky: this.sky.group, horizon: this.sky.horizon, sun: this.sun, camera })
  }
}

/** Gives the memory of the graphics card back. What the next chapter also uses is simply sent there again. */
function dispose(group: THREE.Object3D) {
  group.traverse(o => {
    if (o instanceof THREE.InstancedMesh) o.dispose()
    if (o instanceof THREE.SkinnedMesh) o.skeleton.dispose()
    if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return
    o.geometry.dispose()
    for (const material of [o.material].flat() as (THREE.Material & { map?: THREE.Texture | null })[]) { material.map?.dispose(); material.dispose() }
  })
}
