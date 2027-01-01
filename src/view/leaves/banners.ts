/** Where the flags are: over a band, in the hand of somebody who has given up, beside the wagon, or on the ground. */
import * as THREE from 'three'
import type { BattleBand } from '../../sim/battle'
import { BROTHERS, type Brother, type BrotherState, plantedAt } from '../../sim/leaves/brothers'
import type { LeavesState } from '../../sim/leaves/rules'
import { heightAt } from '../../sim/leaves/world'
import type { Point } from '../../sim/world'
import { makeAlarmMark } from '../marks'
import { clock } from '../paint'
import { approach, distance, lerp, smoothstep } from '../util'
import { makeFallenFlag, makeFlag } from './flags'

interface Flag { stands: THREE.Object3D; /** From 0 to 1: how high it is lifted, and how far it has fallen. */ lifted: number; fallen: number }

/** How high over the ground somebody carries the end of its pole. */
const CARRIED = 0.75, LIFTED = 0.6
/** As long as a band shouts before it runs. */
const SHOUTS = 2.5

export class Banners {
  readonly group = new THREE.Group()
  private readonly brothers = BROTHERS.map(name => ({ name, ...this.make(name), lies: makeFallenFlag(name) }))
  /** The father's soldiers never come with more than three bands. */
  private readonly soldiers: Flag[] = [0, 1, 2].map(() => this.make('siva'))
  private readonly marks = [0, 1, 2].map(() => makeAlarmMark())

  constructor() {
    this.group.add(...this.brothers.map(f => f.lies), ...this.marks)
  }

  private make(name: Brother | 'siva'): Flag {
    const stands = makeFlag(name)
    stands.rotation.order = 'YXZ'
    this.group.add(stands)
    return { stands, lifted: 0, fallen: 0 }
  }

  update(s: LeavesState, dt: number) {
    const { battle: { bands }, scene } = s, there = bands.filter(b => b.mode !== 'gone')
    const own = scene === 'soldiers' ? there.slice(0, this.soldiers.length) : []
    this.soldiers.forEach((flag, i) => { flag.stands.visible = !!own[i]; if (own[i]) this.carry(flag, own[i]!, own[i]!.heading, own[i]!, dt) })

    const field = scene === 'field' || scene === 'father'
    for (const flag of this.brothers) {
      const { name } = flag, b = s.brothers.find(o => o.name === name)
      flag.stands.visible = flag.lies.visible = false
      if (!field || !b || b.at === 'away') { flag.fallen = 0; continue }
      if (b.at === 'lost') this.fall(flag, b, s.flags.includes(name), scene === 'field', dt)
      else this.standing(flag, b, there.find(o => o.name === name), dt)
    }

    // A band that shouts is the one to look at.
    const shouts = there.filter(b => b.mode === 'gather')
    this.marks.forEach((mark, i) => {
      const band = shouts[i]
      mark.visible = !!band && (scene === 'soldiers' || scene === 'field')
      if (!band) return
      const soon = Math.min(1, band.time / SHOUTS)
      mark.position.set(band.x, heightAt(band.x, band.z) + 5.3 + 0.3 * soon, band.z)
      mark.scale.setScalar(1.1 + 0.9 * soon + 0.1 * Math.sin(clock.value * 16) * soon)
    })
  }

  private standing(flag: Flag, b: BrotherState, band: BattleBand | undefined, dt: number) {
    flag.stands.visible = true
    flag.fallen = 0
    const post = plantedAt(b.name)
    if (b.at === 'field' || distance(b.x, b.z, post.x, post.z) > 1.6) { this.carry(flag, b, b.heading, band, dt); return }
    flag.lifted = 0
    flag.stands.position.set(post.x, heightAt(post.x, post.z), post.z)
    flag.stands.rotation.set(0, flag.stands.rotation.y, 0)
  }

  /** Behind somebody's shoulder. It goes up when his band shouts, and leans back when they run. */
  private carry(flag: Flag, { x, z }: Point, heading: number, band: BattleBand | undefined, dt: number) {
    const shouts = band?.mode === 'gather', tired = band?.mode === 'open' || band?.mode === 'alone'
    flag.lifted = approach(flag.lifted, shouts ? 1 : 0, dt * 3)
    const px = x - Math.sin(heading) * 0.42 + Math.cos(heading) * 0.24, pz = z - Math.cos(heading) * 0.42 - Math.sin(heading) * 0.24
    flag.stands.position.set(px, heightAt(px, pz) + CARRIED + LIFTED * flag.lifted - (tired ? 0.35 : 0), pz)
    flag.stands.rotation.x = 0
    flag.stands.rotation.z = lerp(flag.stands.rotation.z, (shouts ? 0.16 * Math.sin(clock.value * 9) : tired ? -0.16 : 0.03 * Math.sin(clock.value * 2 + x)), 1 - Math.exp(-dt * 10))
  }

  /** It falls out of the smoke, and lies there until somebody picks it up. */
  private fall(flag: Flag & { lies: THREE.Object3D }, b: BrotherState, taken: boolean, seen: boolean, dt: number) {
    flag.fallen = seen ? approach(flag.fallen, 1, dt / 0.9) : 1
    const falls = flag.fallen < 1, y = heightAt(b.x, b.z)
    flag.stands.visible = falls
    flag.lies.visible = !falls && !taken
    flag.stands.position.set(b.x, y + CARRIED * (1 - flag.fallen), b.z)
    flag.stands.rotation.z = -1.5 * smoothstep(0, 1, flag.fallen) ** 2
    flag.lies.position.set(b.x, y + 0.02, b.z)
    flag.lies.rotation.y = b.heading
  }

  /** Every flag shows its picture to whoever looks at it. Far away it is larger than it should be, because he has to know whose it is. */
  face(camera: THREE.Vector3) {
    for (const { stands } of [...this.brothers, ...this.soldiers]) {
      const { x, z } = stands.position
      stands.rotation.y = Math.atan2(camera.x - x, camera.z - z)
      stands.scale.setScalar(1 + 1.2 * smoothstep(12, 55, distance(x, z, camera.x, camera.z)))
    }
  }
}
