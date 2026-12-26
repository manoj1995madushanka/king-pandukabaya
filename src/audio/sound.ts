/** All sound is made here, from noise and simple tones. Nothing is downloaded. */
export type Place = 'day' | 'dusk' | 'tree' | 'quiet'

const FLUTE = [0, 2, 3, 7, 9, 12]

export class Sound {
  private context: AudioContext | null = null
  private world!: GainNode
  private muffle!: BiquadFilterNode
  private master!: GainNode
  private noise!: AudioBuffer
  private place: Place = 'quiet'
  private nextBird = 0
  private nextNote = 0
  private nextBeat = 0
  private stepWait = 0
  private under = false

  constructor(private mutedNow: boolean) {}

  get muted() { return this.mutedNow }
  set muted(value: boolean) {
    this.mutedNow = value
    if (this.context) this.master.gain.setTargetAtTime(value ? 0 : 0.85, this.context.currentTime, 0.05)
  }

  /** Browsers allow sound only after a click or a key press. */
  wake() {
    if (this.context) return void this.context.resume()
    const c = (this.context = new AudioContext())
    this.master = c.createGain()
    this.master.gain.value = this.mutedNow ? 0 : 0.85
    this.master.connect(c.destination)
    this.muffle = c.createBiquadFilter()
    this.muffle.type = 'lowpass'; this.muffle.frequency.value = 18000
    this.world = c.createGain()
    this.world.connect(this.muffle).connect(this.master)

    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    // Wind in the leaves, and water against the bank.
    for (const [frequency, q, gain, sway] of [[520, 0.5, 0.028, 0.11], [260, 0.9, 0.035, 0.23]] as const) {
      const source = c.createBufferSource(), filter = c.createBiquadFilter(), level = c.createGain(), wave = c.createOscillator(), depth = c.createGain()
      source.buffer = this.noise; source.loop = true
      filter.type = 'bandpass'; filter.frequency.value = frequency; filter.Q.value = q
      level.gain.value = gain; wave.frequency.value = sway; depth.gain.value = gain * 0.55
      wave.connect(depth).connect(level.gain)
      source.connect(filter).connect(level).connect(this.world)
      source.start(); wave.start()
    }
  }

  sleep() { void this.context?.suspend() }

  setPlace(place: Place) { this.place = place }

  setUnder(under: boolean) {
    if (!this.context || under === this.under) return
    this.under = under
    this.muffle.frequency.setTargetAtTime(under ? 360 : 18000, this.context.currentTime, under ? 0.05 : 0.09)
  }

  /** Call every frame. `danger` runs from 0 to 1. */
  update(dt: number, walking: number, danger: number) {
    const c = this.context
    if (!c || c.state !== 'running') return
    const now = c.currentTime
    if (now > this.nextBird) {
      if (this.place === 'day') this.bird(now)
      if (this.place === 'dusk') this.cricket(now)
      this.nextBird = now + (this.place === 'dusk' ? 0.5 + Math.random() * 0.6 : 0.9 + Math.random() * 3.2)
    }
    if (now > this.nextNote && (this.place === 'day' || this.place === 'dusk')) {
      const root = this.place === 'dusk' ? 293.7 : 392
      let at = now
      for (let i = 0; i < 3 + Math.floor(Math.random() * 3); i++) {
        const length = 0.45 + Math.random() * 0.75
        this.tone(root * 2 ** (FLUTE[Math.floor(Math.random() * FLUTE.length)]! / 12), at, length, 0.032, 'sine', 5.5)
        at += length * 0.92
      }
      this.nextNote = at + 5 + Math.random() * 8
    }
    if (danger > 0 && now > this.nextBeat) {
      this.drum(0.25 + 0.5 * danger, 74)
      this.nextBeat = now + 1.15 - 0.72 * danger
    }
    this.stepWait -= dt * walking
    if (walking > 0.4 && this.stepWait < 0) { this.burst(0.05, 700 + Math.random() * 350, 0.06, 1.2); this.stepWait = 0.95 }
  }

  splash(strength = 1) { this.burst(0.42 * strength, 900, 0.2 * strength, 0.7); this.burst(0.7 * strength, 330, 0.17 * strength, 0.8, 0.03) }
  footsteps() { if (this.context) for (let i = 0; i < 5; i++) this.knock(this.context.currentTime + i * 0.46, 0.2 + i * 0.05) }
  cloth() { this.burst(0.2, 2400, 0.05, 0.6) }
  found() { this.chime([0, 7, 12]) }
  warned() { this.chime([7, 12]) }
  spirit() { this.chime([0, 3, 7, 12, 15], 0.13) }
  alarm() { for (let i = 0; i < 7; i++) this.drum(0.75, i % 3 === 2 ? 62 : 96, i * 0.21) }
  look() { this.drum(0.95, 52); this.drum(0.7, 52, 0.28) }
  caught() { for (let i = 0; i < 4; i++) this.drum(1, 60 - i * 5, i * 0.13) }

  private chime(steps: number[], gap = 0.09) {
    const c = this.context
    if (c) steps.forEach((s, i) => this.tone(523.3 * 2 ** (s / 12), c.currentTime + i * gap, 0.9, 0.05, 'triangle', 0, this.master))
  }

  private tone(frequency: number, at: number, length: number, level: number, type: OscillatorType, vibrato = 0, to: AudioNode = this.world) {
    const c = this.context!, o = c.createOscillator(), g = c.createGain()
    o.type = type; o.frequency.value = frequency
    if (vibrato) { const v = c.createOscillator(), d = c.createGain(); v.frequency.value = vibrato; d.gain.value = frequency * 0.007; v.connect(d).connect(o.frequency); v.start(at); v.stop(at + length + 0.1) }
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(level, at + Math.min(0.09, length * 0.3))
    g.gain.exponentialRampToValueAtTime(0.0001, at + length)
    o.connect(g).connect(to)
    o.start(at); o.stop(at + length + 0.05)
  }

  private drum(level: number, pitch: number, wait = 0) {
    const c = this.context
    if (!c) return
    const at = c.currentTime + wait, o = c.createOscillator(), g = c.createGain()
    o.frequency.setValueAtTime(pitch * 2.1, at)
    o.frequency.exponentialRampToValueAtTime(pitch, at + 0.07)
    g.gain.setValueAtTime(level * 0.5, at)
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.42)
    o.connect(g).connect(this.master)
    o.start(at); o.stop(at + 0.45)
    this.burst(0.035, 1500, 0.05 * level, 0.8, wait)
  }

  private knock(at: number, level: number) {
    const c = this.context!, o = c.createOscillator(), g = c.createGain()
    o.type = 'triangle'
    o.frequency.setValueAtTime(190, at); o.frequency.exponentialRampToValueAtTime(82, at + 0.06)
    g.gain.setValueAtTime(level, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.14)
    o.connect(g).connect(this.master)
    o.start(at); o.stop(at + 0.16)
  }

  private burst(length: number, frequency: number, level: number, q: number, wait = 0) {
    const c = this.context
    if (!c) return
    const at = c.currentTime + wait, source = c.createBufferSource(), filter = c.createBiquadFilter(), g = c.createGain()
    source.buffer = this.noise
    filter.type = 'bandpass'; filter.frequency.setValueAtTime(frequency * 1.5, at); filter.frequency.exponentialRampToValueAtTime(frequency * 0.6, at + length); filter.Q.value = q
    g.gain.setValueAtTime(level * 2, at); g.gain.exponentialRampToValueAtTime(0.0001, at + length)
    source.connect(filter).connect(g).connect(this.world)
    source.start(at, Math.random()); source.stop(at + length + 0.02)
  }

  private bird(now: number) {
    const base = 1700 + Math.random() * 1700, notes = 2 + Math.floor(Math.random() * 4), c = this.context!
    for (let i = 0; i < notes; i++) {
      const at = now + i * (0.11 + Math.random() * 0.07), o = c.createOscillator(), g = c.createGain(), side = c.createStereoPanner()
      o.frequency.setValueAtTime(base, at); o.frequency.exponentialRampToValueAtTime(base * (1.15 + Math.random() * 0.35), at + 0.05); o.frequency.exponentialRampToValueAtTime(base * 0.9, at + 0.1)
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.018, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.11)
      side.pan.value = Math.sin(base)
      o.connect(g).connect(side).connect(this.world)
      o.start(at); o.stop(at + 0.13)
    }
  }

  private cricket(now: number) { for (let i = 0; i < 3; i++) this.tone(4300, now + i * 0.055, 0.045, 0.011, 'square') }
}
