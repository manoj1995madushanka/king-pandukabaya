/** What a fight shows over the picture, for every chapter that has one. */
import type { Hud } from './chapter'
import { aimedAt, DRAW, type Fight, FOOTING, isFighting, isOn, NEAR } from './fight'
import { distance } from './math'
import type { Player } from './player'
import type { World } from './world'

/** `down` is left to the chapter: staying low and guarding share one button. */
export function fightHud(fight: Fight, p: Player, world: World): Pick<Hud, 'act' | 'footing' | 'bow'> {
  const close = fight.men.some(m => (isFighting(m) || m.mode === 'calm' || m.mode === 'led') && distance(m.x, m.z, p.x, p.z) < NEAR)
  return {
    act: (fight.sword || fight.bow) && p.place === 'land' ? (fight.stance !== 'draw' && fight.sword && (close || !fight.bow) ? 'strikeLabel' : 'bowLabel') : null,
    footing: isOn(fight) || fight.footing < FOOTING ? fight.footing / FOOTING : null,
    bow: fight.stance === 'draw' ? aim(fight, p, world) : null,
  }
}

function aim(fight: Fight, p: Player, world: World): Hud['bow'] {
  const { to: { x, z }, man, pot } = aimedAt(fight, p, world)
  return { drawn: Math.min(1, fight.time / DRAW), at: { x, y: world.heightAt(x, z) + (pot === null ? 1.1 : 1.35), z }, meets: man !== null || pot !== null }
}
