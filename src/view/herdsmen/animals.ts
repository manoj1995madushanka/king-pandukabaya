/** The cattle, the dogs and the deer of Chapter 2. */
import * as THREE from 'three'
import type { Deer } from '../../sim/herdsmen/rules'
import { alongPath, heightAt, herdsmenWorld, PATH_LENGTH } from '../../sim/herdsmen/world'
import { type Point, pushOut } from '../../sim/world'
import { Animal, type Breed } from '../animals'
import { clamp, distance, turnTowards } from '../util'

const cow = (back: number, belly: number, size = 1): Breed => ({
  height: 1.2 * size, length: 1.15 * size, girth: 0.72 * size, leg: 0.062 * size, neck: 0.5 * size, head: 0.42 * size, lean: 1.15,
  back, belly, muzzle: belly, horns: size > 0.8 ? 'cow' : undefined, hump: true, ears: 'long', tail: 'tuft',
})
const CATTLE = [cow(0xe6d7b8, 0xf6ecd6), cow(0x9a5a34, 0xc98e5c), cow(0x6a4632, 0xa67b57), cow(0xb8aa9a, 0xe3d9c8), cow(0xa9673c, 0xd9a473, 0.94), cow(0xd9b98a, 0xf0dcb8, 0.66), cow(0x7d5138, 0xb98a63, 0.6)]
/** Kalu means black. He is small, and he has a white chest. */
const KALU: Breed = { height: 0.5, length: 0.5, girth: 0.24, leg: 0.028, neck: 0.2, head: 0.21, lean: 0.75, back: 0x2b211e, belly: 0xd9cbb8, ears: 'hanging', tail: 'curved' }
const DEER: Breed = { height: 0.98, length: 0.86, girth: 0.42, leg: 0.03, neck: 0.46, head: 0.28, lean: 0.62, back: 0xb0632f, belly: 0xf0dcb8, muzzle: 0x6a3d22, horns: 'antlers', ears: 'long', tail: 'short', spots: true }

/** Where they eat, round the camp. */
const PASTURE: readonly Point[] = [{ x: 51, z: -3 }, { x: 57, z: -5 }, { x: 62, z: -7 }, { x: 47, z: -7 }, { x: 54, z: -9 }, { x: 50, z: 0 }, { x: 59, z: -1.5 }]

interface Beast { animal: Animal; x: number; z: number; heading: number }

/** They keep near the place on the path that the rules give, and wander off to eat at the camp. */
export class Cattle {
  readonly group = new THREE.Group()
  private readonly herd: Beast[] = CATTLE.map(breed => ({ animal: new Animal(breed), x: 0, z: 0, heading: 0 }))
  private readonly kalu: Beast = { animal: new Animal(KALU), x: 0, z: 0, heading: 0 }
  private started = false

  constructor() { this.group.add(...this.herd.map(b => b.animal.group), this.kalu.animal.group) }

  /** `metres` is how far along the path they are, `home` whether they walk home, and `rest` where Kalu sits at the camp, or null when he is not to be seen. */
  update(metres: number, home: boolean, aba: Point, rest: (Point & { heading: number }) | null, dt: number) {
    const atCamp = metres > PATH_LENGTH - 7, way = home ? -1 : 1
    this.herd.forEach((b, i) => {
      const on = alongPath(metres - i * 1.5 + 3), side = ((i * 37) % 5) * 0.75 - 1.5
      const to = atCamp ? PASTURE[i]! : { x: on.x + Math.cos(on.heading) * side, z: on.z - Math.sin(on.heading) * side }
      this.go(b, to, home ? 3 : 3.6, dt, aba, 1.15)
      b.animal.place(b, heightAt(b.x, b.z), dt, i % 3 === 2 && !atCamp ? 'stand' : 'graze')
    })
    const { group } = this.kalu.animal
    group.visible = !(atCamp && !rest)
    if (atCamp && rest) this.go(this.kalu, rest, 3.4, dt, aba, 0.7, rest.heading)
    else {
      const on = alongPath(metres + way * 4.5)
      this.go(this.kalu, { x: on.x + 1.3 * Math.sin(metres * 0.4), z: on.z + 1.2 * Math.cos(metres * 0.31) }, 4.4, dt, aba, 0.7)
    }
    this.kalu.animal.place(this.kalu, heightAt(this.kalu.x, this.kalu.z), dt, 'sit')
    this.started = true
  }

  /** The scene has changed: next time, they simply stand where they should be. */
  letGo() { this.started = false }

  private go(b: Beast, to: Point, speed: number, dt: number, aba: Point, room: number, heading?: number) {
    const d = distance(b.x, b.z, to.x, to.z)
    if (!this.started || d > 30) { b.x = to.x; b.z = to.z; b.heading = heading ?? alongPath(PATH_LENGTH / 2).heading + b.x * 1.7; return }
    if (d > 0.5) {
      const turn = Math.atan2(to.x - b.x, to.z - b.z), step = Math.min(d, clamp(d * 0.9, 0.6, speed) * dt)
      b.heading = turnTowards(b.heading, turn, dt * 2.6)
      b.x += Math.sin(b.heading) * step
      b.z += Math.cos(b.heading) * step
    } else if (heading !== undefined) b.heading = turnTowards(b.heading, heading, dt * 3)
    // They make way for the boy, for each other and for the trees.
    const others = this.herd.filter(o => o !== b && distance(o.x, o.z, b.x, b.z) < 2).map(o => ({ x: o.x, z: o.z, radius: 0.62 }))
    pushOut(b, 0.5, [...herdsmenWorld.obstacles, ...others, { x: aba.x, z: aba.z, radius: room - 0.5 }])
  }
}

export class DeerOnStage {
  readonly animal = new Animal(DEER)
  update(deer: Deer, dt: number) {
    this.animal.group.visible = deer.mode !== 'away'
    this.animal.place(deer, heightAt(deer.x, deer.z), dt, deer.mode === 'look' || deer.alarm > 0.25 ? 'alert' : 'graze')
  }
}

