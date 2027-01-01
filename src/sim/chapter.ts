/**
 * What every chapter shares. The menus, the drawing and the saving see a chapter only through `Chapter`:
 *
 *   chapter.begin()              // the opening panels are over
 *   chapter.step(input, dt)      // once per frame
 *   chapter.state, chapter.hud   // what to draw, and what to show over it
 *   chapter.takeEvents()         // what just happened: lines to say, sounds to play
 */
import type { LineId, Speaker } from '../text/lines'
import type { TextId } from '../text/ui'
import { approach } from './math'
import type { Input, Player } from './player'
import type { Point } from './world'

export type ChapterId = 'pond' | 'herdsmen' | 'teacher' | 'leaves'

/** A chapter opens with painted panels and closes with an epilogue. Nothing moves in either. */
export type SharedScene = 'prologue' | 'epilogue'

export interface ChapterState {
  scene: string
  /** Seconds since this scene began. */
  time: number
  player: Player
  /** 0 is hidden, 1 is caught. */
  seen: number
  /** Seconds since being caught, or 0. */
  caught: number
  retries: number
}

export type GameEvent =
  | { type: 'line'; id: LineId }
  | { type: 'scene'; scene: string }
  /** Something that belongs to one chapter. `audio/` lists the sound for each. */
  | { type: 'moment'; name: string }
  /** `blink` hides a jump of the camera. `quiet`: whoever speaks stops. */
  | { type: 'checkpoint' | 'caught' | 'retry' | 'blink' | 'quiet' }

export interface Marker extends Point {
  y: number
  kind: 'cloth' | 'pod' | 'light' | 'friend' | 'tree' | 'home' | 'camp' | 'track' | 'deer' | 'sena' | 'flute' | 'pot' | 'tank' | 'forest' | 'rice' | 'stone' | 'child' | 'mountain'
    | 'wagon' | 'leaf' | 'bowl' | 'flag' | 'canda' | 'boat'
}

/** Everything shown over the picture, in ids and numbers. The screen finds the words. */
export interface Hud {
  goal: TextId | null
  /** How far he has come, such as "Friends 2 / 4". */
  count: { label?: TextId; done: number; of: number } | null
  hint: TextId | null
  /** What pressing Act does right now, and to whom. */
  prompt: { text: TextId; who?: Speaker } | null
  /** Answers to pick from. Nothing else happens until one is picked. */
  choice: readonly [LineId, LineId] | null
  /** The names of the Act and Down buttons on touch screens, when they are of use. Act needs one only when there is no prompt. */
  act: TextId | null
  down: TextId | null
  /** From 0 to 1. Null when it does not matter. */
  breath: number | null
  /** Time that is running out: `left` goes from 1 to 0. */
  clock: { text: TextId; left: number; low: boolean } | null
  /** The flute that he hears, from 0 to 1. Zero: it has just stopped. Null: there is none. */
  flute: { level: number } | null
  /** How firmly he still stands in a fight, from 0 to 1. Null when he is not in one. */
  footing: number | null
  /** How far the bow is drawn, from 0 to 1, and what the arrow would fly to. Null when he is not aiming. */
  bow: { drawn: number; at: { x: number; y: number; z: number }; meets: boolean } | null
  /** What the order button tells his men, and how many of them there are. Null when he leads nobody. */
  order: { text: TextId; men: number } | null
  /** Who has noticed him, and how nearly he is caught, from 0 to 1. Null while nobody has. */
  noticed: { text: TextId; level: number } | null
  /** How red the edges of the picture are, from 0 to 1. */
  danger: number
  /** What is written over the dark picture when he has been caught. */
  caught: TextId
  /** Where to go. */
  markers: Marker[]
}

/** Nothing over the picture. A chapter adds what it needs. */
export const emptyHud: Readonly<Hud> = {
  goal: null, count: null, hint: null, prompt: null, choice: null, act: null, down: null, breath: null, clock: null, flute: null, footing: null, bow: null, order: null,
  noticed: null, danger: 0, caught: 'caught', markers: [],
}

export interface Save { version: 2; chapter: ChapterId; state: ChapterState }

export interface Chapter {
  readonly id: ChapterId
  readonly state: ChapterState
  readonly hud: Hud
  /** What later chapters may use, as plain data. Null until the chapter has ended. */
  readonly result: object | null
  begin(): void
  step(input: Input, dt: number): void
  takeEvents(): GameEvent[]
  /** The last checkpoint, as plain data that can be stored. */
  toSave(): Save
}

const CAUGHT_SECONDS = 2.6, HIDE_SECONDS = 2.5

/** Time, checkpoints, being seen, being caught and events. A chapter adds its own scenes to this. */
export abstract class BaseChapter<State extends ChapterState, Moment extends string> implements Chapter {
  abstract readonly id: ChapterId
  abstract readonly hud: Hud
  abstract readonly result: object | null
  state: State
  private checkpoint: State
  private events: GameEvent[] = []

  constructor(state: State) {
    this.state = structuredClone(state)
    this.checkpoint = structuredClone(state)
  }

  abstract begin(): void
  /** One moment of play. It runs only while the player is in control. */
  protected abstract play(input: Input, dt: number): void
  /** What is said when a scene starts again after being caught. */
  protected abstract sayAgain(): void

  toSave(): Save { return { version: 2, chapter: this.id, state: structuredClone(this.checkpoint) } }

  takeEvents(): GameEvent[] { return this.events.splice(0) }

  step(input: Input, dt: number): void {
    const s = this.state
    if (s.scene === 'prologue' || s.scene === 'epilogue') return
    if (s.caught) {
      s.caught += dt
      if (s.caught > CAUGHT_SECONDS) this.recover()
      return
    }
    s.time += dt
    this.play(input, dt)
  }

  protected emit(...events: GameEvent[]) { this.events.push(...events) }
  protected say(...ids: LineId[]) { for (const id of ids) this.emit({ type: 'line', id }) }
  protected happen(name: Moment) { this.emit({ type: 'moment', name }) }

  protected startScene(scene: State['scene']) {
    this.state.scene = scene
    this.state.time = 0
    this.emit({ type: 'scene', scene })
  }

  /** From here he starts again after being caught or closing the page. */
  protected mark() {
    this.checkpoint = structuredClone(this.state)
    this.emit({ type: 'checkpoint' })
  }

  /** Fills or empties the "seen" meter. When it is full, he is caught. */
  protected watch(visible: boolean, secondsToCatch: number, dt: number) {
    const s = this.state
    s.seen = approach(s.seen, visible ? 1 : 0, dt / (visible ? secondsToCatch : HIDE_SECONDS))
    if (s.seen >= 1) this.goDark(dt)
  }

  /** The picture goes dark. */
  protected goDark(dt: number) {
    this.state.caught = dt
    this.emit({ type: 'caught' })
  }

  /** What follows after the picture has gone dark. */
  protected recover() { this.retry() }

  private retry() {
    const retries = this.state.retries + 1
    this.state = structuredClone(this.checkpoint)
    this.state.retries = this.checkpoint.retries = retries
    this.emit({ type: 'retry' }, { type: 'scene', scene: this.state.scene })
    this.sayAgain()
  }
}

/** Checks a stored state before trusting it: it must have everything that a fresh one has, and be past the opening. */
export const isPlayable = (state: unknown, fresh: ChapterState): boolean =>
  typeof state === 'object' && state !== null && Object.keys(fresh).every(key => key in state) && (state as ChapterState).scene !== 'prologue'
