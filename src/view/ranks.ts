/** Aba's own men, as `sim/battle.ts` moves them: behind their shields, behind him, or man against man. */
import * as THREE from 'three'
import type { OwnMan } from '../sim/battle'
import type { World } from '../sim/world'
import { Cast } from './cast'
import { friendsPose } from './fighters'
import { inFist, makeSpear, makeSword } from './gear'
import type { Look, Pose } from './people'
import { approach, lerp } from './util'

interface Gear {
  held: Record<'sword' | 'spear' | 'shield', THREE.Object3D>
  /** The same things again, for the ground. */
  laid: Record<'sword' | 'spear' | 'shield', THREE.Object3D>
  /** From 0 to 1: how far they have come to the ground. */
  down: number
}

/** What a man does in this scene. Without `armed` he has put his weapon and his shield down beside him. */
export interface Duty { visible: boolean; armed: boolean; still?: Pose; act?: readonly [Pose, number] }

/** How long he pushes with his shield. */
const PUSH = 0.9

export class Ranks {
  readonly group = new THREE.Group()
  private readonly cast: Cast<string>
  private readonly gear: Record<string, Gear> = {}

  /** `looks` has everybody who can be among them, by his name. */
  constructor(private readonly heightAt: World['heightAt'], looks: Record<string, Look>, shield: () => THREE.Object3D) {
    this.cast = new Cast(looks, heightAt)
    for (const [name, look] of Object.entries(looks)) {
      const things = () => ({ sword: makeSword(), spear: inFist(makeSpear(), look.height), shield: shield() }), { person } = this.cast.get(name), held = things(), laid = things()
      person.arm(held.sword); person.arm(held.spear); person.shield(held.shield)
      laid.shield.rotation.order = 'YXZ'
      this.gear[name] = { held, laid, down: 0 }
      this.group.add(...Object.values(laid))
    }
    this.group.add(this.cast.group)
  }

  /** Everybody who is not in `men` is not there. */
  update(men: readonly OwnMan[], dt: number, duty: (m: OwnMan, i: number) => Duty) {
    const there = new Map(men.map((m, i) => [m.name, duty(m, i)]))
    for (const name of Object.keys(this.gear)) {
      const m = men.find(o => o.name === name), { visible, armed, still, act } = there.get(name) ?? { visible: false, armed: false }
      if (!m) { this.hide(name); continue }
      this.place(m, dt, visible && m.mode !== 'gone', visible, armed && m.mode !== 'flee' && m.mode !== 'gone', still, act)
    }
  }

  private hide(name: string) {
    const { laid, held } = this.gear[name]!, { person, shade } = this.cast.get(name)
    person.group.visible = shade.visible = false
    for (const thing of [...Object.values(laid), ...Object.values(held)]) thing.visible = false
  }

  private place(m: OwnMan, dt: number, visible: boolean, shows: boolean, armed: boolean, still: Pose = 'stand', act?: readonly [Pose, number]) {
    const g = this.gear[m.name]!, { person } = this.cast.get(m.name), before = g.down
    g.down = armed ? 0 : approach(g.down, 1, dt / 0.4)
    for (const kind of ['sword', 'spear', 'shield'] as const) {
      const has = kind === 'shield' || m.weapon === kind, lies = g.laid[kind]
      g.held[kind].visible = has && armed
      lies.visible = has && !armed && shows
      if (!lies.visible) continue
      if (!before) {
        // Whoever runs drops it where he is. Whoever sits down puts it behind him.
        const sits = m.mode !== 'flee', side = kind === 'shield' ? 0.62 : sits ? 0 : -0.6, back = sits ? (kind === 'shield' ? 0.95 : 0.62) : 0, sin = Math.sin(m.heading), cos = Math.cos(m.heading)
        lies.position.set(m.x + cos * side - sin * back, 0, m.z - sin * side - cos * back)
        lies.rotation.set(0, m.heading + (sits && kind !== 'shield' ? 1.5 : 0.2 * side), 0)
      }
      const { x, z } = lies.position
      lies.position.y = this.heightAt(x, z) + 0.05 + 0.95 * (1 - g.down * g.down)
      // The shield lies with its face to the sky.
      if (kind === 'shield') lies.rotation.x = lerp(0, -1.45, g.down); else lies.rotation.z = lerp(0.2, 1.5, g.down)
    }
    const spear = armed && m.weapon === 'spear'
    person.spear = spear
    person.grip = spear && !act && (m.moving || still === 'stand') ? 'staff' : null
    this.cast.place(m.name, m, dt, { visible, still, act, turns: 12 })
  }
}

/** What one of them does in a battle. `open`: somebody without breath stands right before him. */
export function dutyOf(m: OwnMan, order: 'follow' | 'stay', fights: boolean, open: boolean): Duty {
  const duty = (act?: readonly [Pose, number]): Duty => ({ visible: true, armed: true, act })
  if (m.mode === 'flee' || m.moving) return duty()
  if (m.mode === 'shaken') return duty(['panting', 0])
  if (m.foe !== null) return duty(friendsPose(m, true))
  if (order === 'stay') return duty(['brace', 0])
  return duty(open ? ['push', m.time / PUSH] : fights ? ['ready', 0] : undefined)
}
