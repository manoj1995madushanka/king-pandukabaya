/** The dogs of the men who search, each on a rope. A mark shows who has noticed something. */
import * as THREE from 'three'
import type { Watcher } from '../sim/watch'
import type { Point, World } from '../sim/world'
import { Animal, type Breed } from './animals'
import { makeAlarmMark } from './marks'
import { clock, paint, pigment } from './paint'

const HOUND: Breed = { height: 0.78, length: 0.76, girth: 0.34, leg: 0.036, neck: 0.32, head: 0.3, lean: 0.85, back: 0x8a4a24, belly: 0xb9763f, muzzle: 0x2f1c14, ears: 'pointed', tail: 'curved', collar: pigment.red }

export class Hounds {
  readonly group = new THREE.Group()
  private readonly dogs: { animal: Animal; rope: THREE.Mesh }[]
  private readonly marks: THREE.Sprite[]

  constructor(private readonly heightAt: World['heightAt'], dogs: number, men: number) {
    this.dogs = Array.from({ length: dogs }, () => ({ animal: new Animal(HOUND), rope: new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 5).translate(0, 0.5, 0), paint({ color: 0xc9a066 })) }))
    this.marks = Array.from({ length: men }, makeAlarmMark)
    this.group.add(...this.dogs.flatMap(d => [d.animal.group, d.rope]), ...this.marks)
  }

  /** While his man fights, a dog stays behind him. It never bites. */
  update<Man extends Watcher>(men: readonly Man[], gone: (m: Man) => boolean, aba: Point, dt: number, fights: (m: Man) => boolean = () => false) {
    const { heightAt } = this
    this.marks.forEach((mark, i) => {
      const m = men[i]
      mark.visible = !!m && !gone(m) && (m.growls || !!m.heard)
      if (!m) return
      mark.position.set(m.x, heightAt(m.x, m.z) + 2.25, m.z)
      mark.scale.setScalar(0.62 + 0.08 * Math.sin(clock.value * 14))
    })
    const leading = men.filter(m => m.dog)
    this.dogs.forEach(({ animal, rope }, i) => {
      const m = leading[i], visible = !!m && !gone(m)
      animal.group.visible = rope.visible = visible
      if (!visible) return
      const behind = fights(m), upset = behind || m.growls || !!m.heard, ahead = behind ? -1 : 1.25, side = behind ? 1 : 0.55
      const x = m.x + Math.sin(m.heading) * ahead + Math.cos(m.heading) * side, z = m.z + Math.cos(m.heading) * ahead - Math.sin(m.heading) * side, y = heightAt(x, z)
      animal.place({ x, z, heading: upset ? Math.atan2(aba.x - x, aba.z - z) : m.heading }, Math.max(y, -0.4), dt, upset ? 'growl' : 'stand')
      const hand = new THREE.Vector3(m.x + Math.sin(m.heading) * 0.2 + Math.cos(m.heading) * 0.3, heightAt(m.x, m.z) + 0.85, m.z + Math.cos(m.heading) * 0.2 - Math.sin(m.heading) * 0.3)
      const neck = new THREE.Vector3(0, HOUND.height * 0.98, HOUND.length * 0.6).applyEuler(animal.group.rotation).add(animal.group.position)
      rope.position.copy(hand)
      rope.scale.y = hand.distanceTo(neck)
      rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), neck.sub(hand).normalize())
    })
  }
}
