/** A voice that reads the game's texts aloud, from recordings. A text without a recording stays silent. */
export interface Recording { url: string; seconds: number }

/** Seconds of silence between two texts that are read one after the other. */
const PAUSE = 0.7
/** Clearly above the music and the wind, and not louder than the drums. */
const LOUDNESS = 0.75

export class Voice {
  private recordings: ReadonlyMap<string, Recording> = new Map()
  private readonly files = new Map<string, Promise<ArrayBuffer>>()
  private out: AudioNode | null = null
  /** What sounds now, and a number that changes with every new reading. */
  private playing: { level: GainNode; sources: AudioBufferSourceNode[] } | null = null
  private reading = 0
  private preparing = 0

  /** Where the voice is heard. Until then it is silent. */
  connect(out: AudioNode) { this.out = out }

  /** Finds out what has been recorded: so far only the Sinhala texts. */
  async load() { this.recordings = (await import('./voice/si')).recordings }

  /** Fetches the recordings of these texts one after the other, so that they are here in time. */
  async prepare(texts: readonly string[]) {
    const mine = ++this.preparing
    for (const text of texts) {
      const recording = this.recordings.get(text)
      if (recording) await this.fetch(recording).catch(() => {})
      if (mine !== this.preparing) return
    }
  }

  /** Reads these texts in a row, in place of what is being read now. Returns for how many seconds, or 0 if there is nothing to hear. */
  read(...texts: string[]): number {
    this.stop()
    const found = texts.flatMap(text => this.recordings.get(text) ?? [])
    if (!this.out || !found.length) return 0
    void this.play(found, this.out, this.reading).catch(() => { /* the text is on screen all the same */ })
    return found.reduce((seconds, recording) => seconds + recording.seconds + PAUSE, -PAUSE)
  }

  stop() {
    this.reading++
    if (!this.playing) return
    const { level, sources } = this.playing, now = level.context.currentTime
    level.gain.setTargetAtTime(0, now, 0.03)
    for (const source of sources) source.stop(now + 0.2)
    this.playing = null
  }

  private async play(recordings: Recording[], out: AudioNode, reading: number) {
    const { context } = out
    // Decoding empties what it is given, and the file may be needed again.
    const sounds = await Promise.all(recordings.map(async r => context.decodeAudioData((await this.fetch(r)).slice(0))))
    if (reading !== this.reading) return
    const level = context.createGain()
    level.gain.value = LOUDNESS
    level.connect(out)
    let at = context.currentTime + 0.02
    const sources = sounds.map(sound => {
      const source = context.createBufferSource()
      source.buffer = sound
      source.connect(level)
      source.start(at)
      at += sound.duration + PAUSE
      return source
    })
    this.playing = { level, sources }
  }

  private fetch({ url }: Recording): Promise<ArrayBuffer> {
    let file = this.files.get(url)
    if (!file) {
      file = fetch(url).then(answer => { if (!answer.ok) throw new Error(`${url}: ${answer.status}`); return answer.arrayBuffer() })
      this.files.set(url, file)
      // Try again next time, if the connection was lost.
      file.catch(() => this.files.delete(url))
    }
    return file
  }
}
