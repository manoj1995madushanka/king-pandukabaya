import { approach, clamp, lerp, turnTowards } from './math'
import { pushOut, WATER_Y, type World } from './world'

/** The size and strength of somebody of a certain age. Speeds are in metres per second. */
export interface Body {
  radius: number
  walk: number; run: number; wade: number
  /** How fast he moves on land while he stays low. Without it he does not know how. */
  low?: number
  swim: number; swimFast: number; dive: number
  /** How long one breath lasts, and how long it takes to catch it again. */
  breathSeconds: number; refillSeconds: number
  /** How deep the water must be before he swims instead of wading. */
  swimDepth: number
  /** Height of his feet when he floats with his head out of the water. */
  floatY: number
  /** His head is under water when his feet are below this. */
  headUnderY: number
}

/** Aba from sixteen on. */
export const GROWN: Body = {
  radius: 0.3, low: 1.8, walk: 3, run: 6, wade: 2.1, swim: 2.5, swimFast: 3.3, dive: 3,
  breathSeconds: 22, refillSeconds: 3, swimDepth: 1.15, floatY: -1.22, headUnderY: -1.62,
}

export interface Player {
  x: number; y: number; z: number
  vx: number; vz: number
  /** Direction he faces. 0 is +z, and it grows towards +x. */
  heading: number
  place: 'land' | 'water' | 'hollow'
  /** 1 is a full breath, 0 is none left. */
  breath: number
  /** Out of breath: he cannot dive again until he has recovered a little. */
  gasping: boolean
}

export interface Input {
  /** Direction to move in the world, length 0 to 1. */
  moveX: number; moveZ: number
  run: boolean
  /** In the water: dive. On land: stay low. */
  down: boolean
  /** True only on the frame when Act was pressed. */
  act: boolean
  /** True for as long as Act is held. */
  hold: boolean
  /** True only on the frame when he gives his men the other order. */
  order: boolean
  /** Where the camera looks, as a heading. */
  aim: number
  /** The answer picked on this frame, when there is a choice. */
  choose?: 0 | 1
}

export const noInput = (): Input => ({ moveX: 0, moveZ: 0, run: false, down: false, act: false, hold: false, order: false, aim: 0 })

export const isUnderWater = (p: Player, body: Body) => p.place !== 'land' && p.y < body.headUnderY

export function stepPlayer(p: Player, input: Input, dt: number, body: Body, world: World): void {
  const diving = input.down && !p.gasping
  if (p.place === 'hollow' && world.hollow) {
    p.x = world.hollow.x; p.z = world.hollow.z; p.vx = p.vz = 0
    p.y = approach(p.y, diving ? world.hollow.bottomY : body.floatY, 2 * dt)
  } else {
    move(p, input, diving, dt, body, world)
  }
  breathe(p, dt, body)
}

function move(p: Player, input: Input, diving: boolean, dt: number, body: Body, world: World) {
  const length = Math.hypot(input.moveX, input.moveZ)
  const scale = length > 1 ? 1 / length : 1
  const depth = WATER_Y - world.heightAt(p.x, p.z)
  const swimming = depth > body.swimDepth
  let speed: number
  if (swimming) speed = isUnderWater(p, body) ? body.dive : input.run ? body.swimFast : body.swim
  else speed = lerp(input.down && body.low ? body.low : input.run && !world.isMud?.(p.x, p.z) ? body.run : body.walk, body.wade, clamp(depth / body.swimDepth, 0, 1))

  const grip = Math.min(1, dt * (swimming ? 4 : 11))
  p.vx = lerp(p.vx, input.moveX * scale * speed, grip)
  p.vz = lerp(p.vz, input.moveZ * scale * speed, grip)
  p.x += p.vx * dt
  p.z += p.vz * dt
  if (length > 0.05) p.heading = turnTowards(p.heading, Math.atan2(input.moveX, input.moveZ), dt * (swimming ? 5 : 11))

  pushOut(p, body.radius, world.obstacles)
  world.keepInside(p)

  const ground = world.heightAt(p.x, p.z)
  if (WATER_Y - ground > body.swimDepth) {
    p.place = 'water'
    p.y = Math.max(ground + 0.08, approach(p.y, diving ? -99 : body.floatY, (diving ? 1.9 : 1.7) * dt))
  } else {
    p.place = 'land'
    p.y = approach(p.y, ground, 6 * dt)
  }
}

function breathe(p: Player, dt: number, body: Body) {
  if (isUnderWater(p, body)) {
    p.breath = Math.max(0, p.breath - dt / body.breathSeconds)
    if (p.breath === 0) p.gasping = true
  } else {
    p.breath = Math.min(1, p.breath + dt / body.refillSeconds)
    if (p.breath > 0.4) p.gasping = false
  }
}
