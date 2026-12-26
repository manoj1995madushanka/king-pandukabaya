import { approach, clamp, distance, lerp, turnTowards } from './math'
import { heightAt, obstacles, TREE, WATER_Y, WORLD_RADIUS } from './world'

export const BREATH_SECONDS = 14
const REFILL_SECONDS = 3
const WALK = 2.5, RUN = 4.8, SWIM = 2.1, SWIM_FAST = 2.8, DIVE = 2.4
const BODY_RADIUS = 0.3

/** How deep the water must be before the boy swims instead of wading. */
export const SWIM_DEPTH = 0.8
/** Height of his feet when he floats with his head out of the water. */
export const FLOAT_Y = WATER_Y - 0.85
/** His head is under water when his feet are below this. */
export const HEAD_UNDER_Y = WATER_Y - 1.15
const HOLLOW_BOTTOM_Y = -1.9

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
  dive: boolean
  /** True only on the frame when Act was pressed. */
  act: boolean
}

export const noInput = (): Input => ({ moveX: 0, moveZ: 0, run: false, dive: false, act: false })

export const isUnderWater = (p: Player) => p.place !== 'land' && p.y < HEAD_UNDER_Y

export function stepPlayer(p: Player, input: Input, dt: number): void {
  const diving = input.dive && !p.gasping
  if (p.place === 'hollow') {
    p.x = TREE.x; p.z = TREE.z; p.vx = p.vz = 0
    p.y = approach(p.y, diving ? HOLLOW_BOTTOM_Y : FLOAT_Y, 2 * dt)
  } else {
    move(p, input, diving, dt)
  }
  breathe(p, dt)
}

function move(p: Player, input: Input, diving: boolean, dt: number) {
  const length = Math.hypot(input.moveX, input.moveZ)
  const scale = length > 1 ? 1 / length : 1
  const depth = WATER_Y - heightAt(p.x, p.z)
  const swimming = depth > SWIM_DEPTH
  let speed: number
  if (swimming) speed = isUnderWater(p) ? DIVE : input.run ? SWIM_FAST : SWIM
  else speed = lerp(input.run ? RUN : WALK, 1.6, clamp(depth / SWIM_DEPTH, 0, 1))

  const grip = Math.min(1, dt * (swimming ? 4 : 11))
  p.vx = lerp(p.vx, input.moveX * scale * speed, grip)
  p.vz = lerp(p.vz, input.moveZ * scale * speed, grip)
  p.x += p.vx * dt
  p.z += p.vz * dt
  if (length > 0.05) p.heading = turnTowards(p.heading, Math.atan2(input.moveX, input.moveZ), dt * (swimming ? 5 : 11))

  for (const o of obstacles) {
    const gap = o.radius + BODY_RADIUS, d = distance(p.x, p.z, o.x, o.z)
    if (d < gap && d > 0.0001) {
      p.x = o.x + ((p.x - o.x) / d) * gap
      p.z = o.z + ((p.z - o.z) / d) * gap
    }
  }
  const fromCentre = Math.hypot(p.x, p.z)
  if (fromCentre > WORLD_RADIUS) { p.x *= WORLD_RADIUS / fromCentre; p.z *= WORLD_RADIUS / fromCentre }

  const ground = heightAt(p.x, p.z)
  if (WATER_Y - ground > SWIM_DEPTH) {
    p.place = 'water'
    p.y = Math.max(ground + 0.08, approach(p.y, diving ? -99 : FLOAT_Y, (diving ? 1.9 : 1.7) * dt))
  } else {
    p.place = 'land'
    p.y = approach(p.y, ground, 6 * dt)
  }
}

function breathe(p: Player, dt: number) {
  if (isUnderWater(p)) {
    p.breath = Math.max(0, p.breath - dt / BREATH_SECONDS)
    if (p.breath === 0) p.gasping = true
  } else {
    p.breath = Math.min(1, p.breath + dt / REFILL_SECONDS)
    if (p.breath > 0.4) p.gasping = false
  }
}
