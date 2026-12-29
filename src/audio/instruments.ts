/** The simple things that every sound here is made of. Each one plays once, at a time, into a node. */
export class Instruments {
  private readonly noise: AudioBuffer

  constructor(readonly context: AudioContext) {
    this.noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }

  /** Noise that goes on for ever, and comes and goes like wind. */
  wind(to: AudioNode, frequency: number, q: number, gain: number, sway: number) {
    const c = this.context, source = c.createBufferSource(), filter = c.createBiquadFilter(), level = c.createGain(), wave = c.createOscillator(), depth = c.createGain()
    source.buffer = this.noise; source.loop = true
    filter.type = 'bandpass'; filter.frequency.value = frequency; filter.Q.value = q
    level.gain.value = gain; wave.frequency.value = sway; depth.gain.value = gain * 0.55
    wave.connect(depth).connect(level.gain)
    source.connect(filter).connect(level).connect(to)
    source.start(); wave.start()
  }

  tone(to: AudioNode, frequency: number, at: number, length: number, level: number, type: OscillatorType, vibrato = 0) {
    const c = this.context, o = c.createOscillator(), g = c.createGain()
    o.type = type; o.frequency.value = frequency
    if (vibrato) { const v = c.createOscillator(), d = c.createGain(); v.frequency.value = vibrato; d.gain.value = frequency * 0.007; v.connect(d).connect(o.frequency); v.start(at); v.stop(at + length + 0.1) }
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(level, at + Math.min(0.09, length * 0.3))
    g.gain.exponentialRampToValueAtTime(0.0001, at + length)
    o.connect(g).connect(to)
    o.start(at); o.stop(at + length + 0.05)
  }

  /** Something is struck: at its loudest at once, and then it fades. */
  ping(to: AudioNode, frequency: number, at: number, length: number, level: number, type: OscillatorType) {
    const c = this.context, o = c.createOscillator(), g = c.createGain()
    o.type = type; o.frequency.value = frequency
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(level, at + 0.003)
    g.gain.exponentialRampToValueAtTime(0.0001, at + length)
    o.connect(g).connect(to)
    o.start(at); o.stop(at + length + 0.02)
  }

  /** Iron: tones that do not belong together. The low ones ring longest. */
  ring(to: AudioNode, at: number, length: number, level: number, pitch: number) {
    for (const [i, part] of [1, 2.32, 3.87, 5.71].entries()) this.ping(to, pitch * part, at, length / (1 + i * 0.7), level / (1 + i), 'sine')
    this.burst(to, at, 0.03, 4200, level * 0.7, 0.7)
  }

  /** A note that is held, and does not fade until its end. */
  held(to: AudioNode, frequency: number, at: number, length: number, level: number, type: OscillatorType) {
    const c = this.context, o = c.createOscillator(), g = c.createGain(), v = c.createOscillator(), d = c.createGain()
    o.type = type; o.frequency.value = frequency
    // The voice begins to tremble only when it has found its note.
    v.frequency.value = 5.2; d.gain.setValueAtTime(0, at); d.gain.linearRampToValueAtTime(frequency * 0.008, at + Math.min(0.5, length))
    v.connect(d).connect(o.frequency); v.start(at); v.stop(at + length)
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(level, at + 0.05)
    g.gain.setValueAtTime(level, at + Math.max(0.05, length - 0.07))
    g.gain.linearRampToValueAtTime(0, at + length)
    o.connect(g).connect(to)
    o.start(at); o.stop(at + length + 0.02)
  }

  drum(to: AudioNode, skin: AudioNode, at: number, level: number, pitch: number) {
    const c = this.context, o = c.createOscillator(), g = c.createGain()
    o.frequency.setValueAtTime(pitch * 2.1, at)
    o.frequency.exponentialRampToValueAtTime(pitch, at + 0.07)
    g.gain.setValueAtTime(level * 0.5, at)
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.42)
    o.connect(g).connect(to)
    o.start(at); o.stop(at + 0.45)
    this.burst(skin, at, 0.035, 1500, 0.05 * level, 0.8)
  }

  knock(to: AudioNode, at: number, level: number) {
    const c = this.context, o = c.createOscillator(), g = c.createGain()
    o.type = 'triangle'
    o.frequency.setValueAtTime(190, at); o.frequency.exponentialRampToValueAtTime(82, at + 0.06)
    g.gain.setValueAtTime(level, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.14)
    o.connect(g).connect(to)
    o.start(at); o.stop(at + 0.16)
  }

  /** A short breath of noise: a step, a splash, a rustle. */
  burst(to: AudioNode, at: number, length: number, frequency: number, level: number, q: number) {
    const c = this.context, source = c.createBufferSource(), filter = c.createBiquadFilter(), g = c.createGain()
    source.buffer = this.noise
    filter.type = 'bandpass'; filter.frequency.setValueAtTime(frequency * 1.5, at); filter.frequency.exponentialRampToValueAtTime(frequency * 0.6, at + length); filter.Q.value = q
    g.gain.setValueAtTime(level * 2, at); g.gain.exponentialRampToValueAtTime(0.0001, at + length)
    source.connect(filter).connect(g).connect(to)
    source.start(at, Math.random()); source.stop(at + length + 0.02)
  }

  /** The voice of an animal: it starts at one pitch, rises or falls to others, and keeps only what is below `dark`. */
  call(to: AudioNode, at: number, length: number, level: number, pitches: readonly number[], dark: number, rough = 0) {
    const c = this.context, o = c.createOscillator(), filter = c.createBiquadFilter(), g = c.createGain()
    o.type = 'sawtooth'
    filter.type = 'lowpass'; filter.frequency.value = dark; filter.Q.value = 2.5
    o.frequency.setValueAtTime(pitches[0]!, at)
    pitches.slice(1).forEach((pitch, i) => o.frequency.exponentialRampToValueAtTime(pitch, at + (length * (i + 1)) / (pitches.length - 1)))
    if (rough) { const r = c.createOscillator(), d = c.createGain(); r.type = 'sawtooth'; r.frequency.value = rough; d.gain.value = level * 0.6; r.connect(d).connect(g.gain); r.start(at); r.stop(at + length) }
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(level, at + length * 0.18)
    g.gain.setValueAtTime(level, at + length * 0.55)
    g.gain.linearRampToValueAtTime(0, at + length)
    o.connect(filter).connect(g).connect(to)
    o.start(at); o.stop(at + length + 0.02)
  }
}
