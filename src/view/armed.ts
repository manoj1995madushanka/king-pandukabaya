/** Aba with a sword at his side and a bow on his back. He takes out what he needs. */
import { DRAW, type Fight } from '../sim/fight'
import { DrawnBow, makeBow, makeSword } from './gear'
import type { Person, Pose } from './people'

export class Armed {
  private readonly inHand = makeSword()
  private readonly wooden = makeSword(true)
  private readonly atSide = makeSword()
  private readonly onBack = makeBow()
  private readonly bow: DrawnBow
  /** The bow goes back a moment after the shot. */
  private lowers = 0

  constructor(person: Person, height: number) {
    person.arm(this.inHand); person.arm(this.wooden)
    this.atSide.position.set(height * 0.085, height * 0.03, -height * 0.02)
    this.atSide.rotation.set(1.95, 0.12, 0)
    person.hold(this.atSide, 'hips')
    this.onBack.position.set(0, height * 0.06, -height * 0.095)
    person.hold(this.onBack, 'chest')
    this.bow = new DrawnBow(height * 0.175)
    person.hold(this.bow.group, 'foreL')
  }

  /** `out`: he holds his sword, and does not only wear it. `learns`: with a sword of wood. */
  update(fight: Fight, out: boolean, learns: boolean, dt: number) {
    const draws = fight.stance === 'draw'
    this.lowers = draws ? 0.3 : Math.max(0, this.lowers - dt)
    const aims = this.lowers > 0 && fight.stance !== 'strike' && fight.stance !== 'guard', holds = fight.sword && !aims && (out || fight.stance === 'strike' || fight.stance === 'guard')
    this.inHand.visible = holds && !learns
    this.wooden.visible = holds && learns
    this.atSide.visible = fight.sword && !learns && !holds
    this.bow.group.visible = aims
    this.onBack.visible = fight.bow && !aims
    this.bow.update(draws ? pullOf(fight) : 0)
  }

  /** What the fight makes him do. Null: he is free to walk. */
  static pose(fight: Fight, isOn: boolean, speed: number): readonly [Pose, number] | null {
    switch (fight.stance) {
      case 'draw': return ['draw', pullOf(fight)]
      case 'guard': return ['guard', 0]
      // Aba's strike lands after 0.22 s, and he stands again after 0.55 s.
      case 'strike': return ['strike', fight.time / 0.55]
      case 'knocked': return ['knocked', 0]
      default: return isOn && speed < 2.6 ? ['ready', 0] : null
    }
  }
}

const pullOf = (fight: Fight) => Math.min(1, Math.max(0, fight.time - 0.12) / (DRAW - 0.12))
