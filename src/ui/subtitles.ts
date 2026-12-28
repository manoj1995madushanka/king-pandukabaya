import type { LineId } from '../text/lines'
import { lines } from '../text/lines'

/** How much longer a line may stay when something new has been said: a moment, or a little more to finish a spoken sentence. */
const HURRY = 0.9, HURRY_SPOKEN = 2.2

/** Which line is on screen, and for how long. Lines wait for each other, but not for ever. */
export class Subtitles {
  private readonly queue: LineId[] = []
  private left = 0
  private since = 0
  private spoken = false
  /** The line on screen. */
  now: LineId | null = null

  /** `read` says a line aloud. It returns for how many seconds, or 0 if nobody says it. */
  constructor(private readonly read: (id: LineId) => number) {}

  say(id: LineId) {
    // Something new has happened: do not let an old line hold it up.
    if (this.now && this.since > 0.8) this.left = Math.min(this.left, this.spoken ? HURRY_SPOKEN : HURRY)
    this.queue.push(id)
    while (this.queue.length > 3) this.queue.shift()
  }

  hush() { this.queue.length = 0; this.left = 0; this.now = null }

  update(dt: number) {
    this.left -= dt
    this.since += dt
    if (this.left > 0) return
    this.now = this.queue.shift() ?? null
    this.since = 0
    if (!this.now) return
    const seconds = this.read(this.now)
    this.spoken = seconds > 0
    this.left = Math.max(1.5 + lines[this.now].en.length * 0.052, seconds && seconds + 0.3)
  }
}
