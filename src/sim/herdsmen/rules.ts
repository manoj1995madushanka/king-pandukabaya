/** Chapter 2: The Herdsmen. All of its rules, with no graphics. */
import type { LineId } from '../../text/lines'
import { BaseChapter, type ChapterState, emptyHud, type Hud, isPlayable, type Marker, type Save, type SharedScene } from '../chapter'
import { approach, clamp, distance, turnTowards } from '../math'
import { type Body, type Input, noInput, stepPlayer } from '../player'
import type { PondResult } from '../pond/rules'
import { FRIEND_SPOTS, type FriendName } from '../pond/world'
import { walk, type Walker } from '../walker'
import { canSee, type Gait, type Hunted, noiseOf } from '../watch'
import type { Point } from '../world'
import { type Man, menComingBack, menGoingOut, stepMen } from './men'
import { alongPath, CAMP, DATTA, DEER_TRAILS, FLUTE, FORD, FRIEND_SPOT, heightAt, herdsmenWorld, HOUSE, PATH_LENGTH, pathProgress, RING, SENA_WALKS, SIGNS, SONA, SPLIT_ROCK } from './world'

export type HerdsmenScene = SharedScene | 'herd' | 'tracks' | 'deer' | 'fire' | 'choice' | 'flute' | 'wayHome' | 'cattle'
export type Sign = 'prints' | 'dog' | 'ashes' | 'friend'
/** What he told Sena. Everything but `feet` breaks the promise. */
export type Told = 'feet' | 'uneasy' | 'tracks' | 'everything'

/** Aba at twelve. */
const FRESH: Body = {
  radius: 0.3, low: 1.6, walk: 2.8, run: 5.4, wade: 1.9, swim: 2.3, swimFast: 3, dive: 2.6,
  breathSeconds: 18, refillSeconds: 3, swimDepth: 1, floatY: -1.05, headUnderY: -1.4,
}
/** With a thorn in his foot. In scene 5 he only limps; when it matters, he can run in spite of it. */
const LIMPING: Body = { ...FRESH, low: 1.4, walk: 2, run: 2, wade: 1.6 }
const SORE: Body = { ...FRESH, low: 1.4, walk: 2.4, run: 4.4, wade: 1.8 }

const NEAR_TRACK = 1.5, NEAR_PERSON = 2.4, NEAR_DOOR = 3, NEAR_DEER = 3.5
const SEEN_SECONDS = 1.5, SMELLED_SECONDS = 4
const SMELL = 5, SMELL_WITH_CLOTH = 8
/** The gold light warns him this far before the ring. */
const RING_WARNING = 8
const DEER_EATS = 4, DEER_LOOKS = 2, DEER_SPEED = 9
/** Fast enough that nobody reaches it by running or walking straight at it. */
const DEER_ALARM_SECONDS = 0.8, DEER_CALM_SECONDS = 2.5
/** After this long without progress, a marker shows the way. */
const HELP_AFTER = 12
const FLUTE_STOPS_AFTER = 3
/** Then nobody speaks for a moment, so that the player hears it. */
const SILENCE = 1.5
/** How long the screen says that it has stopped. */
const FLUTE_SIGN_STAYS = 6
/** Long enough to read what he answers. */
const SENA_LEAVES_AFTER = 8

/** Where Sena walks while the player tries to reach him: when he starts, and when he steps into the ring. */
const SENA_TIMES: Record<Told, { go: number; ring: number }> = {
  feet: { go: 0, ring: 32 }, uneasy: { go: 15, ring: 50 }, tracks: { go: 0, ring: 65 }, everything: { go: 80, ring: 90 },
}

export interface Deer extends Walker {
  mode: 'away' | 'eat' | 'look' | 'run'
  /** Seconds until it lifts or lowers its head. */
  left: number
  /** 0 is calm, 1 is off. */
  alarm: number
  /** Which resting place it is at, or running to. */
  rest: number
}

export type HerdsmenMoment =
  | 'promise' | 'track' | 'sign' | 'fled' | 'mine' | 'thorn' | 'bark' | 'heard' | 'growl' | 'sena' | 'lost' | 'fluteStops' | 'flute'

export interface HerdsmenResult { sena: 'home' | 'lost'; told: Told }

export interface HerdsmenState extends ChapterState {
  scene: HerdsmenScene
  /** How Chapter 1 ended. It is kept here, so that playing Chapter 1 again cannot change a half-played Chapter 2. */
  pond: PondResult
  gait: Gait
  low: boolean
  /** How far away he can be heard, in metres. */
  noise: number
  promised: boolean
  /** Seconds he has practised staying low. */
  practised: number
  /** Tracks read on the trail the deer took last. */
  read: number
  /** Seconds since he last came closer to the deer. */
  stuck: number
  deer: Deer
  signs: Record<Sign, boolean>
  told: Told | null
  sena: Walker & { with: 'house' | 'ahead' | 'aba' | 'lost' }
  /** Where Aba has just been. Whoever follows him walks here. */
  trail: Point[]
  father: Walker
  men: Man[]
  /** Metres along the path that the cattle have come. */
  herd: number
  /** Whether Datta is playing. */
  flute: boolean
  ownFlute: boolean
  /** He has stepped on a thorn. */
  thorn: boolean
  /** Lines that are said only once in a scene. */
  said: LineId[]
}

type Action =
  | { kind: 'promise' | 'track' | 'friend' | 'sena' | 'flute' }
  | { kind: 'sign'; sign: 'prints' | 'dog' | 'ashes' }

/** Used when nobody has played Chapter 1 here. */
const NO_POND: PondResult = { saved: ['sumana', 'vela'], clothKept: true }

/** Reads how Chapter 1 ended. Nothing stored, or damaged data, gives a fixed result. */
export function readPondResult(json: string | null): PondResult {
  try {
    const { saved, clothKept } = JSON.parse(json ?? '') as PondResult
    const known = FRIEND_SPOTS.map(f => f.name)
    if (Array.isArray(saved) && saved.every(name => known.includes(name)) && typeof clothKept === 'boolean') return { saved: known.filter(name => saved.includes(name)), clothKept }
  } catch { /* use the fixed result */ }
  return structuredClone(NO_POND)
}

export const friendWhoWaits = ({ pond: { saved } }: HerdsmenState): FriendName | null => (saved.includes('nanda') ? 'nanda' : saved[0] ?? null)

/** The next track of the deer, if there is one to read. */
export const trackToRead = ({ scene, deer, read }: HerdsmenState): Point | null =>
  scene === 'tracks' || scene === 'deer' ? DEER_TRAILS[deer.rest]?.tracks[read] ?? null : null

/** How loud Datta's flute is where he stands, from 0 to 1. It reaches the whole pasture. */
export const fluteHeard = ({ flute, player: p }: HerdsmenState) => (flute ? 1 / (1 + distance(p.x, p.z, DATTA.x, DATTA.z) / 24) : 0)

export class HerdsmenChapter extends BaseChapter<HerdsmenState, HerdsmenMoment> {
  readonly id = 'herdsmen'
  private noticedBy: 'seen' | 'smelled' = 'seen'

  constructor(save?: Save | null, pond: PondResult = NO_POND) { super(save ? save.state as HerdsmenState : newState(pond)) }

  begin() { if (this.state.scene === 'prologue') this.enter('herd') }

  get result(): HerdsmenResult | null {
    const s = this.state
    return s.scene === 'epilogue' ? { sena: s.sena.with === 'aba' ? 'home' : 'lost', told: s.told! } : null
  }

  /** The friend from the pond who waits at the edge of the village. */
  get friend() { return friendWhoWaits(this.state) }

  /** What he can say besides hiding it. It depends on what he has noticed. */
  get truth(): Exclude<Told, 'feet'> {
    const known = Object.values(this.state.signs).filter(Boolean).length
    return known >= 3 ? 'everything' : known === 2 ? 'tracks' : 'uneasy'
  }

  /** Seconds until Sena steps into the ring. */
  get secondsLeft(): number { return this.state.scene === 'flute' ? SENA_TIMES[this.state.told!].ring - this.state.time : 0 }

  /** What pressing Act would do right now. */
  get action(): Action | null {
    const s = this.state, near = (p: Point, reach: number) => distance(s.player.x, s.player.z, p.x, p.z) < reach
    if (s.caught) return null
    switch (s.scene) {
      case 'herd': return !s.promised && near(s.father, 4) ? { kind: 'promise' } : null
      case 'tracks': case 'deer': return this.track && near(this.track, NEAR_TRACK) ? { kind: 'track' } : null
      case 'fire': {
        for (const sign of ['prints', 'dog', 'ashes'] as const) if (!s.signs[sign] && near(SIGNS[sign], NEAR_TRACK)) return { kind: 'sign', sign }
        return this.friend && !s.signs.friend && near(FRIEND_SPOT, NEAR_PERSON) ? { kind: 'friend' } : null
      }
      case 'flute': return near(s.sena, NEAR_PERSON) ? { kind: 'sena' } : null
      case 'cattle': return !s.ownFlute && near(FLUTE, 2) ? { kind: 'flute' } : null
      default: return null
    }
  }

  get track() { return trackToRead(this.state) }

  get hud(): Hud {
    const s = this.state, left = this.secondsLeft, { goal = null, count = null, hint = null } = this.goal
    return {
      ...emptyHud, goal, count, hint, prompt: this.prompt, down: this.asking ? null : 'lowLabel',
      choice: this.asking ? ['aba.feet', `aba.${this.truth}`] : null,
      clock: left > 0 ? { text: 'senaTime', left: left / SENA_TIMES[s.told!].ring, low: left < 12 } : null,
      flute: this.flute, noticed: this.noticed, danger: Math.max(s.seen, s.men.some(m => m.heard) ? 0.2 : 0),
      markers: s.caught ? [] : this.markers,
    }
  }

  private get flute(): Hud['flute'] {
    const s = this.state, level = fluteHeard(s)
    // In the morning the sign comes when he says what it is.
    if (level) return s.scene !== 'herd' || s.said.includes('aba.flute') ? { level } : null
    return s.scene === 'wayHome' && s.time < FLUTE_STOPS_AFTER + FLUTE_SIGN_STAYS ? { level } : null
  }

  private get noticed(): Hud['noticed'] {
    const s = this.state
    if (s.scene === 'deer') return s.deer.alarm > 0.02 && s.deer.mode !== 'run' ? { text: 'deerAlarm', level: s.deer.alarm } : null
    return s.seen > 0.02 && !s.caught ? { text: this.noticedBy, level: s.seen } : null
  }

  private get goal(): Partial<Pick<Hud, 'goal' | 'count' | 'hint'>> {
    const s = this.state
    switch (s.scene) {
      case 'herd':
        if (!s.promised) return { goal: 'goalPromise' }
        return this.nearCamp ? { goal: 'goalLow', hint: 'hintLow' } : { goal: 'goalCamp', hint: 'hintMove' }
      case 'tracks': case 'deer': {
        const { tracks } = DEER_TRAILS[Math.min(s.deer.rest, DEER_TRAILS.length - 1)]!
        return this.track ? { goal: 'goalTracks', count: { label: 'tracksRead', done: s.read, of: tracks.length } } : { goal: 'goalDeer', hint: 'hintLow' }
      }
      case 'fire': return { goal: 'goalFire' }
      case 'choice': return this.asking ? { goal: 'goalAnswer' } : {}
      case 'flute': return { goal: 'goalSena', hint: 'hintLow' }
      case 'wayHome': return { goal: s.sena.with === 'aba' ? 'goalWayHomeSena' : 'goalWayHome', hint: 'hintLow' }
      case 'cattle': return { goal: s.ownFlute ? 'goalCattle' : 'goalEmptyCamp' }
      default: return {}
    }
  }

  private get prompt(): Hud['prompt'] {
    switch (this.action?.kind) {
      case 'promise': return { text: 'actPromise' }
      case 'track': return { text: 'actRead' }
      case 'sign': return { text: 'actLook' }
      case 'friend': return { text: 'actTalk', who: this.friend! }
      case 'sena': return { text: 'actReach', who: 'sena' }
      case 'flute': return { text: 'actFlute' }
      default: return null
    }
  }

  private get markers(): Marker[] {
    const s = this.state, on = (p: Point, up: number, kind: Marker['kind']): Marker => ({ x: p.x, z: p.z, y: heightAt(p.x, p.z) + up, kind })
    switch (s.scene) {
      case 'herd': return [s.promised ? on(SONA, 2, 'camp') : on(s.father, 2.1, 'friend')]
      case 'tracks': case 'deer':
        // Finding the way is the game here. Help comes only to those who are lost.
        if (this.track) return s.stuck > HELP_AFTER || (s.scene === 'tracks' && s.read === 0) ? [on(this.track, 0.5, 'track')] : []
        return s.stuck > HELP_AFTER && s.deer.mode !== 'run' ? [on(s.deer, 1.6, 'deer')] : []
      case 'fire': case 'wayHome': return [on(HOUSE.door, 1.8, 'home')]
      case 'flute': return [on(s.sena, 1.9, 'sena')]
      case 'cattle': return [s.ownFlute ? on(FORD, 1.5, 'home') : on(FLUTE, 0.8, 'flute')]
      default: return []
    }
  }

  private get nearCamp() { return distance(this.state.player.x, this.state.player.z, SONA.x, SONA.z) < 13 }
  /** Sena has asked, and nothing happens until he is answered. */
  private get asking() { return this.state.scene === 'choice' && !this.state.told }

  protected play(input: Input, dt: number): void {
    const s = this.state
    if (this.asking) {
      if (input.choose !== undefined) this.answer(input.choose ? this.truth : 'feet')
      input = noInput()
    }
    // Act first: it must do what the prompt on screen promised, before anything moves.
    if (input.act) this.act()
    this.move(input, dt)
    this.stepHerd(dt)

    switch (s.scene) {
      case 'herd': this.stepWalkToCamp(dt); break
      case 'tracks': s.stuck += dt; break
      case 'deer': this.stepDeer(dt); break
      case 'fire': if (this.isHome) this.enter('choice'); break
      case 'choice': this.stepChoice(dt); break
      case 'flute': this.stepFlute(dt); break
      case 'wayHome': this.stepWayHome(dt); break
      case 'cattle': this.stepCattle(dt); break
    }
  }

  // Aba ---------------------------------------------------------------------

  private get body(): Body {
    const { scene, thorn } = this.state
    if (!thorn) return FRESH
    return scene === 'deer' || scene === 'fire' ? LIMPING : SORE
  }

  private move(input: Input, dt: number) {
    const s = this.state, p = s.player
    stepPlayer(p, input, dt, this.body, herdsmenWorld)
    const moves = Math.hypot(p.vx, p.vz) > 0.3
    s.low = input.down
    s.gait = !moves ? 'still' : input.down ? 'low' : input.run && this.body.run > this.body.walk ? 'run' : 'walk'
    s.noise = noiseOf(this.hunted)
    const last = s.trail[0]!
    if (distance(last.x, last.z, p.x, p.z) > 0.25) { s.trail.unshift({ x: p.x, z: p.z }); s.trail.length = Math.min(s.trail.length, 14) }
  }

  private get hunted(): Hunted {
    const { player, sena, gait, low } = this.state
    return { gait, low, at: sena.with === 'aba' && this.state.scene === 'wayHome' ? [player, sena] : [player] }
  }

  /** Walks where Aba has walked, some metres behind him. */
  private follow(w: Walker, behind: number, dt: number) {
    const { player: p, trail } = this.state, speed = Math.max(Math.hypot(p.vx, p.vz), 1.2) * 1.15
    if (distance(w.x, w.z, p.x, p.z) <= behind) { w.moving = false; return }
    // The newest place on his trail that is at least this far from him.
    const to = trail.find(t => distance(t.x, t.z, p.x, p.z) >= behind) ?? trail[trail.length - 1]!
    walk(w, to, speed, dt)
  }

  private get isHome() { return distance(this.state.player.x, this.state.player.z, HOUSE.door.x, HOUSE.door.z) < NEAR_DOOR }

  private put(x: number, z: number, towards: Point) {
    const s = this.state
    Object.assign(s.player, { x, z, y: heightAt(x, z), vx: 0, vz: 0, heading: Math.atan2(towards.x - x, towards.z - z), place: 'land' })
    s.trail = [{ x, z }]
  }

  // Scenes ------------------------------------------------------------------

  private enter(scene: HerdsmenScene) {
    const s = this.state
    this.startScene(scene)
    s.stuck = 0
    s.said = []
    switch (scene) {
      case 'herd': this.say('father.promise'); break
      case 'tracks': this.say('datta.brother', 'mitta.wedding', 'sona.track'); break
      case 'deer':
        s.deer = restingDeer(0)
        this.say('sona.head')
        break
      case 'fire': this.say('datta.fire'); break
      case 'choice':
        this.emit({ type: 'blink' })
        // He looks a little past Sena, so that the camera shows them both.
        this.put(HOUSE.door.x + 1.4, HOUSE.door.z - 0.4, { x: HOUSE.door.x, z: HOUSE.door.z - 1.2 })
        s.sena = { ...HOUSE.door, heading: Math.PI / 2, moving: false, with: 'house' }
        this.say('sena.offer', 'sena.all')
        break
      case 'flute':
        this.emit({ type: 'blink' })
        this.put(HOUSE.door.x + 3, HOUSE.door.z - 0.6, FORD)
        s.men = menGoingOut()
        s.sena = { ...SENA_WALKS[s.told!].from, heading: Math.PI / 2, moving: false, with: 'ahead' }
        this.happen('bark')
        this.say('aba.dogs', 'light.line')
        break
      case 'wayHome':
        this.emit({ type: 'blink' })
        this.put(SPLIT_ROCK.x, SPLIT_ROCK.z, HOUSE.door)
        s.men = menComingBack()
        s.seen = 0
        if (s.sena.with === 'aba') Object.assign(s.sena, { x: SPLIT_ROCK.x + 1.4, z: SPLIT_ROCK.z, heading: -Math.PI / 2, moving: false })
        break
      case 'cattle':
        this.emit({ type: 'blink' })
        this.put(31, 1.4, CAMP)
        s.men = []
        s.father = { x: 29.4, z: 3, heading: Math.PI / 2, moving: false }
        this.say('father.come')
        break
      case 'epilogue': break
    }
    if (scene !== 'deer' && scene !== 'epilogue') this.mark()
  }

  private act() {
    const s = this.state, { action } = this
    switch (action?.kind) {
      case 'promise':
        s.promised = true
        this.happen('promise')
        this.say('aba.promise', 'father.field')
        break
      case 'track': this.readTrack(); break
      case 'sign':
        s.signs[action.sign] = true
        this.happen('sign')
        this.say(({ prints: 'aba.prints', dog: 'aba.dogTrack', ashes: 'aba.ashes' } as const)[action.sign])
        break
      case 'friend':
        s.signs.friend = true
        this.say(`${this.friend!}.strangers`)
        break
      case 'sena':
        s.sena.with = 'aba'
        this.happen('sena')
        this.enter('wayHome')
        this.say(s.told === 'feet' ? 'sena.sore' : 'sena.came')
        break
      case 'flute':
        s.ownFlute = true
        this.happen('flute')
        this.say('aba.keep', 'father.kalu', s.sena.with === 'aba' ? 'father.leave' : 'father.knows')
        break
    }
  }

  private stepWalkToCamp(dt: number) {
    const s = this.state, p = s.player
    if (!s.promised) return
    if (pathProgress(p) > 62) this.sayOnce('aba.flute')
    if (!this.nearCamp) return
    this.sayOnce('sona.low')
    if (s.low) s.practised += dt
    if (s.practised > 1.5 && distance(p.x, p.z, SONA.x, SONA.z) < 3.5) this.enter('tracks')
  }

  private readTrack() {
    const s = this.state, first: LineId[] = ['aba.track1', 'aba.track2', 'aba.track3', 'aba.track4', 'aba.track5', 'aba.track6']
    this.happen('track')
    this.say((s.deer.rest === 0 ? first : (['aba.trackRan', 'aba.trackStopped', 'aba.trackCalm'] as const))[s.read]!)
    s.read++
    s.stuck = 0
    if (s.scene === 'tracks' && s.read === DEER_TRAILS[0]!.tracks.length) this.enter('deer')
  }

  private stepDeer(dt: number) {
    const s = this.state, { deer, player: p } = s
    s.stuck += dt
    if (deer.mode === 'away') return
    if (deer.mode === 'run') {
      const next = DEER_TRAILS[deer.rest]
      if (!walk(deer, next ? next.rest : SONA, DEER_SPEED, dt)) return
      if (next) s.deer = restingDeer(deer.rest)
      else {
        deer.mode = 'away'
        this.enter('fire')
      }
      return
    }
    deer.left -= dt
    if (deer.left <= 0) {
      deer.mode = deer.mode === 'eat' ? 'look' : 'eat'
      deer.left = deer.mode === 'eat' ? DEER_EATS : DEER_LOOKS
    }
    const d = distance(deer.x, deer.z, p.x, p.z)
    if (d < NEAR_DEER) { this.chaseToSona(); return }
    // It hears like a dog, and it sees only while its head is up.
    const notices = d < s.noise || (deer.mode === 'look' && canSee(herdsmenWorld, deer, deer.heading, p, s.low))
    deer.alarm = approach(deer.alarm, notices ? 1 : 0, dt / (notices ? DEER_ALARM_SECONDS : DEER_CALM_SECONDS))
    if (deer.alarm < 1) return
    if (deer.rest + 1 >= DEER_TRAILS.length) { this.chaseToSona(); return }
    Object.assign(deer, { mode: 'run', rest: deer.rest + 1 })
    s.read = 0
    s.stuck = 0
    this.happen('fled')
    this.say('aba.fled')
  }

  private chaseToSona() {
    const { deer } = this.state
    Object.assign(deer, { mode: 'run', rest: DEER_TRAILS.length })
    this.state.thorn = true
    this.happen('mine')
    this.happen('thorn')
    this.say('sona.mine', 'aba.thorn')
  }

  private answer(told: Told) {
    const s = this.state
    s.told = told
    s.time = 0
    // Aba's own words were on the button.
    this.say(`sena.${told}`)
  }

  private stepChoice(dt: number) {
    const s = this.state
    if (!s.told) return
    if (s.time > 4.5) walk(s.sena, alongPath(40), 2.6, dt)
    if (s.time > SENA_LEAVES_AFTER) this.enter('flute')
  }

  private stepFlute(dt: number) {
    const s = this.state, walkOfSena = SENA_WALKS[s.told!], { go, ring } = SENA_TIMES[s.told!]
    const t = clamp((s.time - go) / (ring - go), 0, 1), from = { ...s.sena }
    s.sena.x = walkOfSena.from.x + (walkOfSena.to.x - walkOfSena.from.x) * t
    s.sena.z = walkOfSena.from.z + (walkOfSena.to.z - walkOfSena.from.z) * t
    s.sena.moving = distance(from.x, from.z, s.sena.x, s.sena.z) > 0.05 * dt
    if (s.sena.moving) s.sena.heading = turnTowards(s.sena.heading, Math.atan2(walkOfSena.to.x - walkOfSena.from.x, walkOfSena.to.z - walkOfSena.from.z), dt * 6)
    this.search(dt)
    if (s.caught || t < 1) return
    // This is not being caught. He is lost for good, and the story goes on.
    s.sena.with = 'lost'
    s.sena.moving = false
    this.happen('lost')
    this.enter('wayHome')
    this.say('aba.late')
  }

  private stepWayHome(dt: number) {
    const s = this.state, now = (moment: number) => s.time - dt < moment && s.time >= moment
    if (now(FLUTE_STOPS_AFTER)) {
      s.flute = false
      this.happen('fluteStops')
    }
    if (now(FLUTE_STOPS_AFTER + SILENCE)) this.say('aba.stopped', ...(s.sena.with === 'aba' ? ['aba.follow' as const] : []), 'light.back')
    if (s.sena.with === 'aba') this.follow(s.sena, 1.5, dt)
    const gap = s.men.find(m => m.duty.kind === 'gap')!
    if (distance(gap.x, gap.z, s.player.x, s.player.z) < 17) this.sayOnce('light.gap')
    this.search(dt)
    if (!s.caught && this.isHome) this.enter('cattle')
  }

  private stepCattle(dt: number) {
    const s = this.state
    this.follow(s.father, 2.2, dt)
    if (s.ownFlute && distance(s.player.x, s.player.z, FORD.x, FORD.z) < 4) this.enter('epilogue')
  }

  // Everybody else ----------------------------------------------------------

  private search(dt: number) {
    const s = this.state, toCamp = distance(s.player.x, s.player.z, CAMP.x, CAMP.z)
    const { seen, smelled, heardBy, growling } = stepMen(s.men, this.hunted, s.pond.clothKept ? SMELL : SMELL_WITH_CLOTH, s.time, dt)
    if (heardBy.length) { this.happen('heard'); this.say('captain.who') }
    if (growling.length) { this.happen('growl'); if (!heardBy.length) this.say('captain.dog') }
    if (toCamp < RING + RING_WARNING) this.sayOnce('light.ring')
    // Far enough away again: next time he needs a new warning.
    if (toCamp > RING + RING_WARNING + 3) s.said = s.said.filter(id => id !== 'light.ring')
    const inRing = toCamp < RING
    if (inRing || seen) this.noticedBy = 'seen'
    else if (smelled) this.noticedBy = 'smelled'
    if (inRing) this.watch(true, dt, dt)
    else this.watch(seen || smelled, seen ? SEEN_SECONDS : SMELLED_SECONDS, dt)
  }

  /** The cattle keep a little ahead of him on the way out, and a little behind him on the way home. */
  private stepHerd(dt: number) {
    const s = this.state, at = pathProgress(s.player)
    if (s.scene === 'herd' && s.promised) s.herd = approach(s.herd, clamp(at + 7, s.herd, PATH_LENGTH), 3.4 * dt)
    if (s.scene === 'cattle' && s.ownFlute) s.herd = approach(s.herd, clamp(at + 6, 0, s.herd), 2.6 * dt)
  }

  private sayOnce(id: LineId) {
    if (this.state.said.includes(id)) return
    this.state.said.push(id)
    this.say(id)
  }

  protected sayAgain() { this.say('light.again') }
}

function restingDeer(rest: number): Deer {
  // It looks away from the side he will come from.
  const { rest: { x, z }, tracks } = DEER_TRAILS[rest]!, last = tracks[tracks.length - 1]!
  return { x, z, heading: Math.atan2(x - last.x, z - last.z) + 0.5, moving: false, mode: 'eat', left: DEER_EATS, alarm: 0, rest }
}

function newState(pond: PondResult): HerdsmenState {
  const start = { x: HOUSE.door.x + 1.6, z: HOUSE.door.z - 0.2 }
  return {
    scene: 'prologue', time: 0, seen: 0, caught: 0, retries: 0,
    player: { ...start, y: heightAt(start.x, start.z), vx: 0, vz: 0, heading: -Math.PI / 2, place: 'land', breath: 1, gasping: false },
    pond: structuredClone(pond),
    gait: 'still', low: false, noise: 0, promised: false, practised: 0, read: 0, stuck: 0,
    deer: { ...restingDeer(0), mode: 'away' },
    signs: { prints: false, dog: false, ashes: false, friend: false },
    told: null,
    sena: { x: HOUSE.door.x - 0.4, z: HOUSE.door.z - 2.6, heading: Math.PI / 2, moving: false, with: 'house' },
    trail: [start],
    father: { x: HOUSE.door.x, z: HOUSE.door.z, heading: Math.PI / 2, moving: false },
    men: [], herd: 12, flute: true, ownFlute: false, thorn: false, said: [],
  }
}

export const isHerdsmenState = (state: unknown) => isPlayable(state, newState(NO_POND))
