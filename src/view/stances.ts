/** How somebody stands, strikes and gives up in a fight. Only angles: `Person` puts them on its bones. */
import type { BoneName } from './people'
import { clamp, lerp, smoothstep } from './util'

export type Stance =
  | 'ready' | 'guard'
  /** The weapon goes up, before a blow. `amount` runs from 0 to 1, and at 1 the blow falls. */
  | 'lift'
  /** The blow itself, from 0 to 1. It lands at 0.4. */
  | 'strike'
  /** His weapon has gone past, and he cannot defend himself. */
  | 'open'
  /** An arrow has just landed before his feet. */
  | 'startled'
  /** Draws a bow. `amount` is how far. */
  | 'draw'
  | 'knocked'
  /** Has given up. His hands are empty, and he shows them. */
  | 'yield'
  /** In a line, behind his shield. */
  | 'brace'
  /** Throws somebody back with his shield. `amount` runs from 0 to 1. */
  | 'push'
  /** Out of breath, after a run that has led to nothing. */
  | 'panting'
  /** Lifts his weapon and shouts, before he runs. */
  | 'shout'

/** Where the weapon points: how far up from level, and how far across the body to his left, in radians. */
export interface Blade { up: number; across: number }
export interface Held {
  /** For each bone: the turn round x, then z, then y. Negative x lifts an arm or a leg forward. */
  bones: Partial<Record<BoneName, readonly [number, number?, number?]>>
  blade: Blade
  lean: number
  /** How much lower he stands, as a part of his height. */
  sinks: number
  /** How fast he gets there. */
  quick: number
  /** Where his shield looks: 0 is forward, and more than that is to his left, in radians. */
  shield: number
}

const mix = (a: Held, b: Held, t: number): Held => {
  const bones: Held['bones'] = {}
  for (const name of new Set([...Object.keys(a.bones), ...Object.keys(b.bones)]) as Set<BoneName>) {
    const [x = 0, z = 0, y = 0] = a.bones[name] ?? [], [x2 = 0, z2 = 0, y2 = 0] = b.bones[name] ?? []
    bones[name] = [lerp(x, x2, t), lerp(z, z2, t), lerp(y, y2, t)]
  }
  return { bones, blade: { up: lerp(a.blade.up, b.blade.up, t), across: lerp(a.blade.across, b.blade.across, t) }, lean: lerp(a.lean, b.lean, t), sinks: lerp(a.sinks, b.sinks, t), quick: b.quick, shield: lerp(a.shield, b.shield, t) }
}

const hold = (bones: Held['bones'], up: number, across = 0, lean = 0.06, sinks = 0.045, quick = 14, shield = 0.55): Held => ({ bones, blade: { up, across }, lean, sinks, quick, shield })

const swordReady = hold({ armR: [-0.62, -0.28], foreR: [-0.95], armL: [-0.25, 0.5], foreL: [-0.95], chest: [0.06, 0, 0.3], head: [0.02, 0, -0.26] }, 0.85, 0.15)
const swordUp = hold({ armR: [-2.75, -0.3], foreR: [-1.0], armL: [-0.95, 0.35], foreL: [-0.6], chest: [-0.2, 0, -0.35], head: [0.12, 0, 0.3] }, 2.35, 0, -0.04, 0.02)
const swordDown = hold({ armR: [-0.75, 0.42], foreR: [-0.25], armL: [0.35, 0.5], foreL: [-0.5], chest: [0.36, 0, 0.5], head: [-0.2, 0, -0.4] }, -0.55, 0.75, 0.16, 0.075, 34)
const spearReady = hold({ armR: [0.12, -0.3], foreR: [-1.15], armL: [-0.75, 0.05], foreL: [-0.75, -0.2], chest: [0.06, 0, -0.5], head: [0.02, 0, 0.45] }, 0.14)
const spearBack = hold({ armR: [0.85, -0.35], foreR: [-1.5], armL: [-1.1, 0.2], foreL: [-0.3], chest: [0.02, 0, -0.95], head: [0.05, 0, 0.8] }, 0.3, 0.2, 0, 0.06)
const spearOut = hold({ armR: [-1.35, -0.05], foreR: [-0.15], armL: [-0.55, 0.3], foreL: [-0.9], chest: [0.3, 0, 0.5], head: [-0.2, 0, -0.4] }, -0.03, -0.1, 0.2, 0.08, 34)

const guard = hold({ armR: [-1.42, 0.12], foreR: [-0.85, -0.1], armL: [-1.25, -0.15], foreL: [-1.05, -0.25], chest: [0.04, 0, 0.12], head: [0.08] }, 0.42, 1.2, 0.1, 0.08, 26)
const open = hold({ armR: [-0.35, -1.05], foreR: [-0.25], armL: [-0.55, 1.15], foreL: [-0.45], chest: [0.42, 0.1, -0.35], head: [0.25, -0.12] }, -0.75, -0.5, 0.24, 0.1, 11)
const startled = hold({ armR: [-0.9, -0.95], foreR: [-0.9], armL: [-1.25, 0.8], foreL: [-1.0], chest: [-0.3], head: [0.42] }, 1.5, -0.3, -0.16, 0.03, 20)
const knocked = hold({ armR: [-0.7, -0.95], foreR: [-0.5], armL: [-0.8, 1.0], foreL: [-0.5], chest: [-0.32, 0.08], head: [0.28] }, 0.7, -0.7, -0.2, 0.1, 22)
const yields = hold({ armR: [-0.42, -0.42], foreR: [-0.75, -0.35], armL: [-0.42, 0.42], foreL: [-0.75, 0.35], chest: [0.2], head: [0.36] }, 0, 0, 0.04, 0, 5)
const behind = { armL: [-1.02, -0.12], foreL: [-0.72, -0.75], head: [0.02, 0, -0.1] } as const
const spearBrace = hold({ ...behind, armR: [0.1, -0.34], foreR: [-1.5], chest: [0.12, 0, -0.2] }, 0.1, 0, 0.1, 0.07, 12, 0.05)
const swordBrace = hold({ ...behind, armR: [-0.5, -0.4], foreR: [-1.25], chest: [0.12, 0, -0.1] }, 0.95, 0.1, 0.1, 0.07, 12, 0.05)
const pushing = hold({ armR: [0.5, -0.4], foreR: [-1.3], armL: [-1.5, -0.1], foreL: [-0.3, -0.5], chest: [0.3, 0, -0.45], head: [-0.25, 0, 0.3] }, 0.2, 0, 0.26, 0.09, 26, 0)
const panting = hold({ armR: [-0.5, -0.16], foreR: [-0.42], armL: [-0.62, 0.12], foreL: [-0.34], chest: [0.62, 0, 0.08], head: [-0.3, 0.06] }, -0.75, 0.1, 0.3, 0.1, 6)
const shouting = hold({ armR: [-2.85, -0.3], foreR: [-0.25], armL: [-0.45, 0.55], foreL: [-0.9], chest: [-0.16, 0, -0.1], head: [-0.22] }, 1.5, 0, -0.06, 0.02, 10)
/** Before and after the arrow is pulled back. His right shoulder is turned away from where he aims. */
const drawn = [
  hold({ armL: [-1.5, 0.55], foreL: [-0.05], armR: [-1.35, 0.35], foreR: [-0.35, 0.5], chest: [0, 0, -0.6], head: [0, 0, 0.55] }, 0, 0, 0, 0.02, 18),
  hold({ armL: [-1.52, 0.98], foreL: [0], armR: [-1.5, -1.75], foreR: [0, 2.55], chest: [-0.03, 0, -1.0], head: [0, 0, 0.95] }, 0, 0, -0.02, 0.03, 18),
] as const

/** `spear`: he thrusts instead of cutting. */
export function stand(stance: Stance, amount: number, spear: boolean): Held {
  const ready = spear ? spearReady : swordReady, up = spear ? spearBack : swordUp, down = spear ? spearOut : swordDown
  switch (stance) {
    case 'ready': return ready
    case 'guard': return guard
    // Up at once, then he waits: this is the moment to guard.
    case 'lift': return mix(ready, up, smoothstep(0, 0.45, amount))
    case 'strike': return amount < 0.18 ? { ...up, quick: 40 } : amount < 0.62 ? down : { ...ready, quick: 12 }
    case 'open': return open
    case 'startled': return startled
    case 'draw': return mix(drawn[0], drawn[1], clamp(amount * 1.15, 0, 1))
    case 'knocked': return knocked
    case 'yield': return yields
    case 'brace': return spear ? spearBrace : swordBrace
    case 'push': return mix(spear ? spearBrace : swordBrace, pushing, Math.sin(Math.PI * clamp(amount, 0, 1)) ** 0.6)
    case 'panting': return panting
    // He shakes it in the air.
    case 'shout': return { ...shouting, blade: { up: 1.5, across: 0.16 * Math.sin(amount * 30) }, quick: 18 }
  }
}
