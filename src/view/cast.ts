/** The people of a chapter: who is where, how fast they move, and the shade under their feet. */
import * as THREE from 'three'
import type { World } from '../sim/world'
import { type Look, Person, type Pose } from './people'
import { makeShade } from './props'
import { distance, lerp, turnTowards } from './util'

interface Actor { person: Person; shade: THREE.Mesh; x: number; z: number; speed: number }
interface Place { x: number; z: number; heading: number; moving: boolean }
interface Acting {
  visible: boolean
  /** What they do while they stand still. */
  still?: Pose
  /** How they move, when it is not a plain walk or run. */
  moving?: Pose
  /** They turn to this person when he is near. */
  lookAt?: { x: number; z: number }
  /** What they stand on, when that is higher than the ground. */
  floor?: number
  /** Something they do that is more important than standing or walking, and how far it has come. */
  act?: readonly [Pose, number]
  /** How quickly they turn round. */
  turns?: number
}

export class Cast<Name extends string> {
  readonly group = new THREE.Group()
  private readonly actors = {} as Record<Name, Actor>

  constructor(looks: Record<Name, Look>, private readonly heightAt: World['heightAt']) {
    for (const name of Object.keys(looks) as Name[]) {
      const person = new Person(looks[name]), shade = makeShade(looks[name].height * 0.75)
      this.actors[name] = { person, shade, x: 0, z: 0, speed: 0 }
      this.group.add(person.group, shade)
    }
  }

  /** For somebody who needs more care than `place` gives. */
  get(name: Name) { return this.actors[name] }

  place(name: Name, at: Place, dt: number, { visible, still = 'stand', moving, lookAt, floor = -Infinity, act, turns = 6 }: Acting) {
    const a = this.actors[name]
    a.person.group.visible = a.shade.visible = visible
    if (!visible) { a.x = at.x; a.z = at.z; return }
    const moved = distance(a.x, a.z, at.x, at.z) / Math.max(dt, 0.001)
    a.speed = lerp(a.speed, moved > 12 ? 0 : moved, 0.2)
    a.x = at.x; a.z = at.z
    // Nobody wades deeper than this.
    const y = Math.max(this.heightAt(at.x, at.z), -0.55, floor), g = a.person.group
    g.position.set(at.x, y, at.z)
    const near = lookAt && !at.moving && distance(at.x, at.z, lookAt.x, lookAt.z) < 9
    g.rotation.y = turnTowards(g.rotation.y, near ? Math.atan2(lookAt.x - at.x, lookAt.z - at.z) : at.heading, dt * turns)
    a.shade.position.set(at.x, y + 0.03, at.z)
    if (act) a.person.animate(act[0], dt, a.speed, act[1])
    else a.person.animate(at.moving ? moving ?? (a.speed > 2.8 ? 'run' : 'walk') : still, dt, a.speed)
  }
}
