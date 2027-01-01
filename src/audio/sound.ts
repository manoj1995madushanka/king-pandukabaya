/** All sound is made here, from noise and simple tones. Only the voice is recorded. */
import type { Point } from '../sim/world'
import type { Air } from './chapter-sound'
import { Instruments } from './instruments'
import { bark, dullness, type Ears, sideOf, Source, type SourceName } from './sources'
import { DATTAS_TUNE } from './tunes'
import { Voice } from './voice'

/** `day` and `dusk` have music of their own. `pasture` and `evening` are the same without it. */
export type Place = 'day' | 'dusk' | 'tree' | 'quiet' | 'pasture' | 'evening'

const FLUTE = [0, 2, 3, 7, 9, 12]
const SOURCES: readonly SourceName[] = ['flute', 'song', 'cattle', 'hounds', 'water', 'fire', 'crowd', 'feet', 'shields', 'iron']

export class Sound {
  readonly voice = new Voice()
  private play: Instruments | null = null
  private world!: GainNode
  private muffle!: BiquadFilterNode
  private master!: GainNode
  private readonly sources = new Map<SourceName, Source>()
  private nextBird = 0
  private nextNote = 0
  private nextBeat = 0
  private stepWait = 0
  private under = false
  private ears: Ears = { x: 0, z: 0, yaw: 0 }

  constructor(private mutedNow: boolean) {}

  get muted() { return this.mutedNow }
  set muted(value: boolean) {
    this.mutedNow = value
    if (this.play) this.master.gain.setTargetAtTime(value ? 0 : 0.85, this.play.context.currentTime, 0.05)
  }

  /** Browsers allow sound only after a click or a key press. */
  wake() {
    if (this.play) return void this.play.context.resume()
    const c = new AudioContext()
    this.master = c.createGain()
    this.master.gain.value = this.mutedNow ? 0 : 0.85
    this.master.connect(c.destination)
    this.muffle = c.createBiquadFilter()
    this.muffle.type = 'lowpass'; this.muffle.frequency.value = 18000
    this.world = c.createGain()
    this.world.connect(this.muffle).connect(this.master)
    this.play = new Instruments(c)
    this.voice.connect(this.master)
    // Wind in the leaves, and water against the bank.
    this.play.wind(this.world, 520, 0.5, 0.028, 0.11)
    this.play.wind(this.world, 260, 0.9, 0.035, 0.23)
  }

  sleep() { void this.play?.context.suspend() }

  setUnder(under: boolean) {
    if (!this.play || under === this.under) return
    this.under = under
    this.muffle.frequency.setTargetAtTime(under ? 360 : 18000, this.play.context.currentTime, under ? 0.05 : 0.09)
  }

  /** Call every frame. `walking` is how fast he walks, in metres a second. */
  update(dt: number, walking: number, { place, danger, sources, step }: Air, ears: Ears) {
    this.ears = ears
    const play = this.play
    if (!play || play.context.state !== 'running') return
    const now = play.context.currentTime, evening = place === 'dusk' || place === 'evening'
    if (now > this.nextBird) {
      if (place === 'day' || place === 'pasture') this.bird(now)
      if (evening) this.cricket(now)
      this.nextBird = now + (evening ? 0.5 + Math.random() * 0.6 : 0.9 + Math.random() * 3.2)
    }
    if (now > this.nextNote && (place === 'day' || place === 'dusk')) {
      const root = place === 'dusk' ? 293.7 : 392
      let at = now
      for (let i = 0; i < 3 + Math.floor(Math.random() * 3); i++) {
        const length = 0.45 + Math.random() * 0.75
        play.tone(this.world, root * 2 ** (FLUTE[Math.floor(Math.random() * FLUTE.length)]! / 12), at, length, 0.032, 'sine', 5.5)
        at += length * 0.92
      }
      this.nextNote = at + 5 + Math.random() * 8
    }
    if (danger > 0 && now > this.nextBeat) {
      this.drum(0.25 + 0.5 * danger, 74)
      this.nextBeat = now + 1.15 - 0.72 * danger
    }
    for (const name of SOURCES) {
      if (sources?.[name] && !this.sources.has(name)) this.sources.set(name, new Source(name, play, this.world))
      this.sources.get(name)?.update(sources?.[name], ears)
    }
    this.stepWait -= dt * walking
    if (walking > 0.4 && this.stepWait < 0) { this.step(step ?? { on: 'path', level: 1 }); this.stepWait = 0.95 }
  }

  private step({ on, level }: NonNullable<Air['step']>) {
    if (on === 'grass') { this.burst(0.17, 3100 + Math.random() * 900, 0.075 * level, 0.7); this.burst(0.2, 1500, 0.035 * level, 0.8, 0.06) }
    else if (on === 'water') this.burst(0.2, 620 + Math.random() * 200, 0.1 * level, 0.8)
    else this.burst(0.05, 700 + Math.random() * 350, 0.06 * level, 1.2)
  }

  /** Datta begins his tune again. */
  fromTheTop() { this.sources.get('flute')?.again() }

  splash(strength = 1) { this.burst(0.42 * strength, 900, 0.2 * strength, 0.7); this.burst(0.7 * strength, 330, 0.17 * strength, 0.8, 0.03) }
  footsteps() { this.now((play, at) => { for (let i = 0; i < 5; i++) play.knock(this.master, at + i * 0.46, 0.2 + i * 0.05) }) }
  cloth() { this.burst(0.2, 2400, 0.05, 0.6) }
  found() { this.chime([0, 7, 12]) }
  warned() { this.chime([7, 12]) }
  joy() { this.chime([0, 4, 7, 12, 16], 0.11) }
  spirit() { this.chime([0, 3, 7, 12, 15], 0.13) }
  alarm() { for (let i = 0; i < 7; i++) this.drum(0.75, i % 3 === 2 ? 62 : 96, i * 0.21) }
  look() { this.drum(0.95, 52); this.drum(0.7, 52, 0.28) }
  caught() { for (let i = 0; i < 4; i++) this.drum(1, 60 - i * 5, i * 0.13) }

  /** Strange dogs, far away, all at once. */
  strangeDogs() { this.now((play, at) => { for (let i = 0; i < 7; i++) bark(play, this.world, at + i * 0.31 + Math.random() * 0.1, 0.16 + 0.05 * (i % 3), i % 2 ? 1 : 0.86) }) }
  growl() { this.now((play, at) => play.call(this.world, at, 1.1, 0.24, [70, 84, 64], 420, 27)) }
  /** Kalu is a small dog, and a friendly one. */
  kalu() { this.now((play, at) => { bark(play, this.world, at + 0.3, 0.26, 0.52); bark(play, this.world, at + 0.62, 0.3, 0.5) }) }
  whine() { this.now((play, at) => play.call(this.world, at + 1.6, 0.8, 0.05, [760, 1010, 820, 690], 2200)) }
  /** Something heavy and quick runs off through the grass. */
  hooves() {
    this.burst(0.6, 2600, 0.12, 0.6)
    this.now((play, at) => { for (let i = 0; i < 9; i++) play.knock(this.world, at + 0.05 + i * 0.15 + (i % 2) * 0.05, 0.3 * 0.86 ** i) })
  }
  thorn() { this.chime([13, 12], 0.05) }
  /** A man turns his head. */
  noticed() { this.drum(0.42, 66); this.drum(0.32, 58, 0.2) }
  /** The first notes of Datta's tune, played by somebody who is still learning it. */
  firstNotes() {
    this.now((play, start) => {
      let at = start + 0.9
      for (const [step, beats] of DATTAS_TUNE.notes.slice(0, 4)) { play.held(this.world, DATTAS_TUNE.root * 2 ** (step! / 12), at, beats * 0.62, 0.05, 'sine'); at += beats * 0.68 }
    })
  }

  /** Something that belongs to one chapter, out in the world. */
  make(sound: (play: Instruments, to: AudioNode, at: number) => void) { this.now((play, at) => sound(play, this.world, at)) }

  /** The same from a place of its own: from its side, and softer and duller when it is far away. At `reach` metres it is half as loud. */
  from(point: Point, reach: number, sound: (play: Instruments, to: AudioNode, at: number) => void) {
    this.now((play, at) => {
      const c = play.context, loud = c.createGain(), dull = c.createBiquadFilter(), side = c.createStereoPanner(), level = 1 / (1 + Math.hypot(point.x - this.ears.x, point.z - this.ears.z) / reach)
      loud.gain.value = level
      dull.type = 'lowpass'; dull.frequency.value = dullness(level)
      side.pan.value = sideOf(point, this.ears)
      loud.connect(dull).connect(side).connect(this.world)
      sound(play, loud, at)
    })
  }

  private now(sounds: (play: Instruments, at: number) => void) { if (this.play) sounds(this.play, this.play.context.currentTime) }
  private chime(steps: number[], gap = 0.09) { this.now((play, at) => steps.forEach((s, i) => play.tone(this.master, 523.3 * 2 ** (s / 12), at + i * gap, 0.9, 0.05, 'triangle'))) }
  private drum(level: number, pitch: number, wait = 0) { this.now((play, at) => play.drum(this.master, this.world, at + wait, level, pitch)) }
  private burst(length: number, frequency: number, level: number, q: number, wait = 0) { this.now((play, at) => play.burst(this.world, at + wait, length, frequency, level, q)) }

  private bird(now: number) {
    const base = 1700 + Math.random() * 1700, notes = 2 + Math.floor(Math.random() * 4), c = this.play!.context
    for (let i = 0; i < notes; i++) {
      const at = now + i * (0.11 + Math.random() * 0.07), o = c.createOscillator(), g = c.createGain(), side = c.createStereoPanner()
      o.frequency.setValueAtTime(base, at); o.frequency.exponentialRampToValueAtTime(base * (1.15 + Math.random() * 0.35), at + 0.05); o.frequency.exponentialRampToValueAtTime(base * 0.9, at + 0.1)
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.018, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.11)
      side.pan.value = Math.sin(base)
      o.connect(g).connect(side).connect(this.world)
      o.start(at); o.stop(at + 0.13)
    }
  }

  private cricket(now: number) { for (let i = 0; i < 3; i++) this.play!.tone(this.world, 4300, now + i * 0.055, 0.045, 0.011, 'square') }
}
