import type * as THREE from 'three'
import type { ChapterState, GameEvent } from '../sim/chapter'
import type { World } from '../sim/world'
import type { Shot } from './camera'
import type { Mood, MoodColours } from './sky'

/** The light and the air, which a chapter may change, for example under water. */
export interface Atmosphere {
  readonly mood: MoodColours
  readonly fog: THREE.Fog
  readonly sky: THREE.Object3D
  /** The far hills. A chapter may turn them, so that the great rock does not stand behind something else. */
  readonly horizon: THREE.Object3D
  /** The light of the sun, or of whatever shines instead of it. */
  readonly sun: THREE.DirectionalLight
  readonly camera: THREE.PerspectiveCamera
}

/** What a chapter puts on the stage. It reads the state and decides nothing. */
export interface Scenery<State extends ChapterState = ChapterState> {
  readonly group: THREE.Object3D
  /** It may become another one in the middle of a chapter. */
  readonly world: World
  /** In this chapter a blink stands for hours or months. The light changes behind it, all at once. */
  readonly longBlinks?: boolean
  /** The time of day. */
  mood(state: State): Mood
  /** How the camera follows the player right now. */
  shot(state: State): Shot
  /** A slow look round the place, for the title screen. */
  orbit(camera: THREE.Camera, seconds: number): void
  /** Puts everything where it belongs. On the title screen the player is not shown. */
  update(state: State, dt: number, title: boolean, mood: MoodColours): void
  /** Called last, when the camera stands and the open air is set. */
  light(state: State, air: Atmosphere): void
  react(event: GameEvent, state: State): void
}
