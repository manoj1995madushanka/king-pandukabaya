/** Sounds with a place of their own in the world: louder when near, and heard from their side. */
import type { Point } from '../sim/world'
import type { Instruments } from './instruments'
import { DATTAS_TUNE, SENAS_SONG, type Tune } from './tunes'

export type SourceName = 'flute' | 'song' | 'cattle' | 'hounds' | 'water' | 'fire' | 'crowd' | 'feet' | 'shields' | 'iron'
/** Where it is, and how loud it is where the player stands, from 0 to 1. */
export interface Heard extends Point { level: number }
/** Where the player stands, and which way the camera looks. */
export interface Ears extends Point { yaw: number }

type Player = (play: Instruments, to: AudioNode, at: number, turn: number) => number

/** Plays a tune note by note. Every player returns how many seconds later it wants to go on. */
const tune = ({ root, beat, notes }: Tune, sing: (play: Instruments, to: AudioNode, frequency: number, at: number, length: number) => void): Player => (play, to, at, turn) => {
  const [step, beats] = notes[turn % notes.length]!
  if (step !== null) sing(play, to, root * 2 ** (step / 12), at, beats * beat * 0.96)
  return beats * beat
}

const between = (from: number, to: number) => from + Math.random() * (to - from)

const players: Record<SourceName, Player> = {
  flute: tune(DATTAS_TUNE, (play, to, frequency, at, length) => {
    play.held(to, frequency, at, length, 0.13, 'sine')
    play.held(to, frequency * 2, at, length, 0.022, 'triangle')
    play.burst(to, at, 0.09, frequency * 2.6, 0.02, 1.5)
  }),
  song: tune(SENAS_SONG, (play, to, frequency, at, length) => {
    play.held(to, frequency, at, length, 0.075, 'triangle')
    play.held(to, frequency * 3, at, length, 0.014, 'sine')
  }),
  // Wooden bells, and now and then a cow that has something to say.
  cattle(play, to, at) {
    const pitch = [486, 612, 745][Math.floor(Math.random() * 3)]!, level = between(0.03, 0.075)
    for (let i = 0; i < (Math.random() < 0.55 ? 2 : 1); i++) {
      play.tone(to, pitch, at + i * 0.17, 0.3, level, 'triangle')
      play.tone(to, pitch * 2.41, at + i * 0.17, 0.12, level * 0.5, 'sine')
    }
    if (Math.random() < 0.07) play.call(to, at + 0.4, between(1.1, 1.6), 0.13, [105, 152, 140, 92], 460)
    return between(0.3, 1.5)
  },
  hounds(play, to, at) {
    const times = 1 + Math.floor(Math.random() * 3)
    for (let i = 0; i < times; i++) bark(play, to, at + i * between(0.34, 0.42), 0.5, 1)
    return times * 0.4 + between(3.5, 8)
  },
  // It runs over stones.
  water(play, to, at) {
    play.burst(to, at, between(0.7, 1.1), between(520, 1050), 0.11, 0.6)
    return between(0.16, 0.34)
  },
  fire(play, to, at) {
    play.burst(to, at, between(0.015, 0.05), between(1500, 4200), between(0.03, 0.14), 1.4)
    if (Math.random() < 0.3) play.burst(to, at, 0.7, 210, 0.12, 0.6)
    return between(0.03, 0.3)
  },
  // Many people round many fires. No word can be made out.
  crowd(play, to, at) {
    const pitch = between(96, 165)
    for (let i = 0, wait = 0; i < 1 + Math.floor(Math.random() * 4); i++) { const long = between(0.12, 0.3); play.call(to, at + wait, long, 0.035, [pitch, pitch * between(1.02, 1.2), pitch * 0.92], 460); wait += long + 0.04 }
    return between(0.15, 0.8)
  },
  // Many people who run on dry earth.
  feet(play, to, at) {
    for (let i = 0; i < 5; i++) play.burst(to, at + between(0, 0.16), 0.07, between(320, 820), between(0.12, 0.24), 1)
    if (Math.random() < 0.7) play.knock(to, at + between(0, 0.1), between(0.16, 0.3))
    return 0.15
  },
  // Man against man. Mostly wood and hide, and now and then a blade.
  shields(play, to, at) {
    play.knock(to, at, between(0.12, 0.3)); play.burst(to, at, 0.07, between(380, 760), between(0.06, 0.14), 0.9)
    if (Math.random() < 0.25) play.ring(to, at, 0.4, 0.05, between(900, 1300))
    return between(0.12, 0.5)
  },
  // Two good swords, far from everybody else.
  iron(play, to, at) {
    for (let i = 0; i < (Math.random() < 0.4 ? 2 : 1); i++) { play.ring(to, at + i * 0.21, 0.85, between(0.13, 0.2), [880, 987.8, 1174.7][Math.floor(Math.random() * 3)]!); play.knock(to, at + i * 0.21, 0.2) }
    return between(0.45, 1.15)
  },
}

/** Which side it is on, from -1 on the left to 1 on the right. Something close by is heard from both. */
export const sideOf = ({ x, z }: Point, ears: Ears) => { const dx = x - ears.x, dz = z - ears.z; return (0.75 * (Math.sin(ears.yaw) * dz - Math.cos(ears.yaw) * dx)) / Math.max(Math.hypot(dx, dz), 3) }
/** Air swallows the high notes first: what is still heard when it is so loud. */
export const dullness = (level: number) => 900 + 9000 * level

/** `size` is 1 for a big dog. Smaller dogs have higher voices. */
export function bark(play: Instruments, to: AudioNode, at: number, level: number, size: number) {
  play.call(to, at, 0.17, level * 0.5, [250 / size, 330 / size, 135 / size], 1100 / size)
  play.burst(to, at, 0.1, 900 / size, level * 0.16, 0.9)
}

export class Source {
  private near: GainNode | null = null
  private readonly dull: BiquadFilterNode
  private readonly side: StereoPannerNode
  private turn = 0
  private next = 0

  constructor(private readonly name: SourceName, private readonly play: Instruments, to: AudioNode) {
    const c = play.context
    this.dull = c.createBiquadFilter()
    this.dull.type = 'lowpass'
    this.side = c.createStereoPanner()
    this.dull.connect(this.side).connect(to)
  }

  /** Begins again from the first note. */
  again() {
    this.stop()
    this.turn = this.next = 0
    this.near = this.play.context.createGain()
    this.near.gain.value = 0
    this.near.connect(this.dull)
  }

  /** Ends at once, even in the middle of a note. */
  stop() {
    const now = this.play.context.currentTime
    this.near?.gain.cancelScheduledValues(now)
    this.near?.gain.setTargetAtTime(0, now, 0.018)
    this.near = null
  }

  /** Call every frame, also when there is nothing to hear. */
  update(heard: Heard | undefined, ears: Ears) {
    const { context } = this.play, now = context.currentTime
    if (!heard) { if (this.near) this.stop(); return }
    if (!this.near) this.again()
    this.near!.gain.setTargetAtTime(heard.level, now, 0.08)
    this.dull.frequency.setTargetAtTime(dullness(heard.level), now, 0.08)
    this.side.pan.setTargetAtTime(sideOf(heard, ears), now, 0.08)
    if (now < this.next - 0.06) return
    const at = Math.max(now, this.next)
    this.next = at + players[this.name](this.play, this.near!, at, this.turn++)
  }
}
