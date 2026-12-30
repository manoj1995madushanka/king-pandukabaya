/** Chapter 1: The Pond. All of its rules, with no graphics. */
import { BaseChapter, type ChapterState, emptyHud, type Hud, isPlayable, type Marker, type Save, type SharedScene } from '../chapter'
import { clamp, distance, lerp } from '../math'
import { type Body, type Input, isUnderWater, stepPlayer } from '../player'
import { walk, type Walker } from '../walker'
import type { Point } from '../world'
import {
  CLOTH_STONE, CRACK_HEADING, EXIT, FRIEND_SPOTS, type FriendName, heightAt, HOUSE, LIGHT_PATH, LOG, OPENING, PODS, pondDistance, pondWorld,
  ringPoint, ROAD, START, TREE,
} from './world'

export type PondScene = SharedScene | 'morning' | 'diving' | 'lights' | 'warning' | 'search' | 'silence'

/** Aba at seven. */
export const BOY: Body = {
  radius: 0.3, walk: 2.5, run: 4.8, wade: 1.6, swim: 2.1, swimFast: 2.8, dive: 2.4,
  breathSeconds: 14, refillSeconds: 3, swimDepth: 0.8, floatY: -0.85, headUnderY: -1.15,
}

const WARNING_SECONDS = 40
const NEAR_FRIEND = 2.4, NEAR_CLOTH = 2, NEAR_POD = 1.5, NEAR_OPENING = 2.3
const SEEN_SECONDS_IN_TREE = 0.9, SEEN_SECONDS_OUTSIDE = 1.8
/** How long each look into the tree lasts. The boy's breath lasts 14 seconds. */
const LOOKS = [4, 7, 10], LOOKS_WITH_CLOTH_LEFT = [5, 7, 9, 10, 10.8]
const GAP_SECONDS = 5, GAP_SECONDS_WITH_CLOTH_LEFT = 3.8
/** The time between the first footstep on the log and the eye at the crack. */
export const APPROACH_SECONDS = 2.4

export interface Friend extends Walker { name: FriendName; mood: 'playing' | 'fleeing' | 'gone' | 'home' }

export type Action =
  | { kind: 'dropCloth' | 'takeCloth' | 'enterTree' | 'leaveTree' }
  | { kind: 'warn'; friend: number }

export type PondMoment = 'pod' | 'light' | 'cloth' | 'warned' | 'enter' | 'leave' | 'approach' | 'look' | 'lookEnd'

/** Which friends escaped, and whether the men found his cloth. */
export interface PondResult { saved: FriendName[]; clothKept: boolean }

/** Later chapters use this when nobody has played this one here. */
const NO_POND: PondResult = { saved: ['sumana', 'vela'], clothKept: true }

/** Reads how this chapter ended. Nothing stored, or damaged data, gives a fixed result. */
export function readPondResult(json: string | null): PondResult {
  try {
    const { saved, clothKept } = JSON.parse(json ?? '') as PondResult
    const known = FRIEND_SPOTS.map(f => f.name)
    if (Array.isArray(saved) && saved.every(name => known.includes(name)) && typeof clothKept === 'boolean') return { saved: known.filter(name => saved.includes(name)), clothKept }
  } catch { /* use the fixed result */ }
  return structuredClone(NO_POND)
}

export interface PondState extends ChapterState {
  scene: PondScene
  cloth: 'worn' | 'ground'
  pods: boolean[]
  lightStep: number
  /** Seconds until the next thing happens: Sena's shout, or the armed men reaching the pond. */
  countdown: number
  friends: Friend[]
  sena: Walker
  men: Walker[]
  search: { phase: 'counting' | 'away' | 'approach' | 'look' | 'done'; look: number; left: number }
}

export class PondChapter extends BaseChapter<PondState, PondMoment> {
  readonly id = 'pond'

  constructor(save?: Save | null) { super(save ? save.state as PondState : newState()) }

  /** Leaves the prologue and starts to play. */
  begin() { if (this.state.scene === 'prologue') this.enter('morning') }

  /** What pressing Act would do right now. */
  get action(): Action | null {
    const s = this.state, p = s.player
    if (s.caught) return null
    if (p.place === 'hollow') return s.scene === 'warning' || s.scene === 'silence' ? { kind: 'leaveTree' } : null
    if (s.scene === 'lights' || s.scene === 'warning') {
      const atOpening = distance(p.x, p.z, OPENING.x, OPENING.z) < NEAR_OPENING && isUnderWater(p, BOY)
      if (atOpening && (s.scene === 'warning' || s.lightStep === LIGHT_PATH.length - 1)) return { kind: 'enterTree' }
    }
    if (s.scene === 'warning') {
      const friend = s.friends.findIndex(f => f.mood === 'playing' && distance(p.x, p.z, f.x, f.z) < NEAR_FRIEND)
      if (friend >= 0) return { kind: 'warn', friend }
    }
    if (distance(p.x, p.z, CLOTH_STONE.x, CLOTH_STONE.z) < NEAR_CLOTH) {
      if (s.scene === 'diving' && s.cloth === 'worn') return { kind: 'dropCloth' }
      if (s.scene === 'warning' && s.cloth === 'ground') return { kind: 'takeCloth' }
    }
    return null
  }

  /** Where the player should go, to be marked on screen. */
  get targets(): Marker[] {
    const s = this.state
    const on = (p: Point, up: number) => ({ x: p.x, z: p.z, y: Math.max(heightAt(p.x, p.z), 0) + up })
    switch (s.scene) {
      case 'morning': return [{ ...on(CLOTH_STONE, 1.2), kind: 'cloth' }]
      case 'diving':
        if (s.cloth === 'worn') return [{ ...on(CLOTH_STONE, 1.2), kind: 'cloth' }]
        return PODS.flatMap((pod, i) => (s.pods[i] ? [] : [{ ...pod, y: heightAt(pod.x, pod.z) + 0.7, kind: 'pod' as const }]))
      case 'lights': return [{ ...LIGHT_PATH[s.lightStep]!, y: -1.5, kind: 'light' }]
      case 'warning': return [
        ...s.friends.filter(f => f.mood === 'playing').map(f => ({ ...on(f, 1.7), kind: 'friend' as const })),
        ...(s.cloth === 'ground' ? [{ ...on(CLOTH_STONE, 1.2), kind: 'cloth' as const }] : []),
        { ...OPENING, y: -1.2, kind: 'tree' },
      ]
      case 'silence': return s.player.place === 'hollow' ? [] : [{ ...on(HOUSE.door, 1.8), kind: 'home' }]
      default: return []
    }
  }

  private get gap() { return this.state.cloth === 'ground' ? GAP_SECONDS_WITH_CLOTH_LEFT : GAP_SECONDS }
  get looksPlanned(): readonly number[] { return this.state.cloth === 'ground' ? LOOKS_WITH_CLOTH_LEFT : LOOKS }

  get hud(): Hud {
    const s = this.state, p = s.player, { goal = null, count = null, hint = null } = this.goal
    return {
      ...emptyHud, goal, count, hint, prompt: this.prompt,
      down: p.place === 'land' ? null : 'diveLabel',
      breath: p.place !== 'land' && (p.breath < 0.995 || isUnderWater(p, BOY)) ? p.breath : null,
      clock: s.scene === 'warning' && s.countdown > 0 ? { text: 'coming', left: s.countdown / WARNING_SECONDS, low: s.countdown < 17 } : null,
      noticed: s.seen > 0.02 && !s.caught ? { text: 'seen', level: s.seen } : null,
      danger: Math.max(s.seen, s.scene === 'search' && s.search.phase === 'look' ? 0.28 : 0),
      markers: p.place === 'hollow' || s.caught ? [] : this.targets,
    }
  }

  private get goal(): Partial<Pick<Hud, 'goal' | 'count' | 'hint'>> {
    const s = this.state, inTree = s.player.place === 'hollow'
    switch (s.scene) {
      case 'morning': return { goal: 'goalPond', hint: 'hintMove' }
      case 'diving': return s.cloth === 'worn' ? { goal: 'goalCloth' } : { goal: 'goalPods', count: { done: s.pods.filter(Boolean).length, of: s.pods.length }, hint: 'hintDive' }
      case 'lights': return inTree ? { goal: 'goalRest' } : { goal: 'goalLights', hint: 'hintDive' }
      case 'warning':
        if (inTree) return { goal: 'goalOut' }
        if (s.countdown <= 0) return { goal: 'goalLate', hint: 'hintDive' }
        return { goal: 'goalWarn', count: { label: 'friends', done: this.saved, of: s.friends.length }, ...(s.cloth === 'ground' && { hint: 'clothLeft' }) }
      case 'search': return { goal: 'goalHide', hint: 'hintDive' }
      case 'silence': return { goal: inTree ? 'goalLeave' : 'goalHome' }
      default: return {}
    }
  }

  private get prompt(): Hud['prompt'] {
    const action = this.action
    if (action?.kind === 'warn') return { text: 'actWarn', who: this.state.friends[action.friend]!.name }
    return action && { text: ({ dropCloth: 'actDropCloth', takeCloth: 'actTakeCloth', enterTree: 'actEnterTree', leaveTree: 'actLeaveTree' } as const)[action.kind] }
  }

  get result(): PondResult | null {
    const s = this.state
    return s.scene === 'epilogue' ? { saved: s.friends.filter(f => f.mood !== 'playing').map(f => f.name), clothKept: s.cloth === 'worn' } : null
  }

  protected play(input: Input, dt: number): void {
    const s = this.state
    // Act first: it must do what the prompt on screen promised, before anything moves.
    if (input.act) this.act()
    stepPlayer(s.player, input, dt, BOY, pondWorld)
    this.stepPeople(dt)

    switch (s.scene) {
      case 'morning':
        if (pondDistance(s.player.x, s.player.z) < 1.4) this.enter('diving')
        break
      case 'diving': this.stepDiving(); break
      case 'lights': this.stepLights(dt); break
      case 'warning': this.stepWarning(dt); break
      case 'search': this.stepSearch(dt); break
      case 'silence': this.stepSilence(); break
    }
  }

  // Scenes ------------------------------------------------------------------

  private enter(scene: PondScene) {
    const s = this.state
    this.startScene(scene)
    switch (scene) {
      case 'morning': this.say('father.goodbye', 'aba.pond'); break
      case 'diving': this.say('sumana.cloth'); break
      case 'lights': this.say('aba.lights'); break
      case 'warning':
        s.countdown = WARNING_SECONDS
        s.sena = { x: 23, z: 17, heading: -2.2, moving: false }
        this.say('sena.men', 'sena.cloth')
        break
      case 'search':
        s.seen = 0
        s.search = { phase: 'counting', look: 0, left: 9 }
        placeMenOnBank(s.men)
        this.say('captain.count', s.cloth === 'ground' ? 'captain.mismatch' : this.saved === 4 ? 'captain.nobody' : 'captain.match')
        this.say('light.hide')
        break
      case 'silence':
        // By the time he dares to move, the men are on the road again.
        s.men.forEach((man, i) => Object.assign(man, alongRoad(0.88 - i * 0.07), { heading: Math.atan2(ROAD[0]!.x - ROAD[2]!.x, ROAD[0]!.z - ROAD[2]!.z) }))
        this.say(this.saved === 4 ? 'captain.lie' : 'captain.report', 'aba.quiet'); break
      case 'epilogue': break
    }
    if (scene === 'morning' || scene === 'diving' || scene === 'warning' || scene === 'search' || scene === 'silence') this.mark()
  }

  private act() {
    const s = this.state, action = this.action
    switch (action?.kind) {
      case 'dropCloth':
        s.cloth = 'ground'
        this.happen('cloth')
        this.say('sumana.dare')
        break
      case 'takeCloth':
        s.cloth = 'worn'
        this.happen('cloth')
        this.say('aba.cloth')
        break
      case 'warn': {
        const friend = s.friends[action.friend]!
        friend.mood = 'fleeing'
        this.happen('warned')
        this.say(`${friend.name}.run`)
        break
      }
      case 'enterTree':
        Object.assign(s.player, { x: TREE.x, z: TREE.z, vx: 0, vz: 0, place: 'hollow', heading: CRACK_HEADING })
        this.emit({ type: 'blink' })
        this.happen('enter')
        if (s.scene === 'lights') {
          // A moment of peace, then the shout from the bank.
          s.countdown = 6.5
          this.say('aba.hollow')
        } else this.enter('search')
        break
      case 'leaveTree':
        Object.assign(s.player, { ...EXIT, y: Math.min(s.player.y, BOY.floatY - 0.4), place: 'water', heading: Math.PI / 2 - TREE.openingAngle })
        this.emit({ type: 'blink' })
        this.happen('leave')
        break
    }
  }

  private stepDiving() {
    const s = this.state, p = s.player
    if (s.cloth === 'worn') return
    PODS.forEach((pod, i) => {
      if (s.pods[i] || !isUnderWater(p, BOY)) return
      if (distance(p.x, p.z, pod.x, pod.z) > NEAR_POD || p.y > heightAt(pod.x, pod.z) + 1.5) return
      s.pods[i] = true
      this.happen('pod')
      const found = s.pods.filter(Boolean).length
      if (found === 1) this.say('sumana.one')
      if (found === 2) this.say('vela.two')
    })
    if (s.pods.every(Boolean)) this.enter('lights')
  }

  private stepLights(dt: number) {
    const s = this.state, p = s.player
    if (p.place === 'hollow') {
      s.countdown -= dt
      if (s.countdown <= 0) this.enter('warning')
      return
    }
    const light = LIGHT_PATH[s.lightStep]!
    if (s.lightStep < LIGHT_PATH.length - 1 && distance(p.x, p.z, light.x, light.z) < 3) {
      s.lightStep++
      this.happen('light')
      if (s.lightStep === LIGHT_PATH.length - 1) this.say('aba.opening')
    }
  }

  private stepWarning(dt: number) {
    const s = this.state, before = s.countdown
    s.countdown -= dt
    if (before > 20 && s.countdown <= 20) this.say('light.hurry')
    if (before > 0 && s.countdown <= 0) this.say('captain.there')
    if (s.countdown > 0) return
    if (s.player.place === 'hollow') this.enter('search')
    else this.watch(!isUnderWater(s.player, BOY), SEEN_SECONDS_OUTSIDE, dt)
  }

  private stepSearch(dt: number) {
    const s = this.state, search = s.search, looks = this.looksPlanned
    search.left -= dt
    this.watch(search.phase === 'look' && !isUnderWater(s.player, BOY), SEEN_SECONDS_IN_TREE, dt)
    if (s.caught || search.left > 0) return
    switch (search.phase) {
      case 'counting':
      case 'away':
        search.phase = 'approach'; search.left = APPROACH_SECONDS
        this.happen('approach')
        break
      case 'approach':
        search.phase = 'look'; search.left = looks[search.look]!
        this.happen('look')
        break
      case 'look':
        search.look++
        this.happen('lookEnd')
        if (search.look < looks.length) {
          search.phase = 'away'; search.left = this.gap
          if (search.look === 1) this.say('captain.again')
        } else {
          search.phase = 'done'; search.left = 4
        }
        break
      case 'done': this.enter('silence'); break
    }
  }

  private stepSilence() {
    const s = this.state
    if (s.time > 1 && s.time < 40) for (const f of s.friends) if (f.mood === 'fleeing' || f.mood === 'gone') this.bringHome(f)
    if (distance(s.player.x, s.player.z, HOUSE.door.x, HOUSE.door.z) < 3.4) this.enter('epilogue')
  }

  /** Friends who escaped wait at the house with Sena. */
  private bringHome(f: Friend) {
    const i = this.state.friends.indexOf(f)
    f.mood = 'home'; f.moving = false
    f.x = HOUSE.door.x - 0.4 + (i % 2) * 1.3
    f.z = HOUSE.door.z - 3.4 + i * 0.85 + (i > 1 ? 2.6 : 0)
    f.heading = -Math.PI / 2 - 0.4
  }

  // People ------------------------------------------------------------------

  private stepPeople(dt: number) {
    const s = this.state
    for (const f of s.friends) {
      if (f.mood !== 'fleeing') continue
      const exit = FRIEND_SPOTS.find(spot => spot.name === f.name)!.exit
      if (walk(f, exit, 4.4, dt)) { f.mood = 'gone'; f.moving = false }
    }
    if (s.scene === 'warning') {
      if (s.time > 7) walk(s.sena, { x: HOUSE.door.x + 0.2, z: HOUSE.door.z - 1.8 }, 4.2, dt)
      s.men.forEach((man, i) => {
        // They come down the road so that the first of them arrives as the time runs out.
        const place = alongRoad(clamp(1 - (s.countdown + i * 0.8) / 17, 0, 1))
        const moving = s.countdown < 17 && s.countdown > -i
        Object.assign(man, place, { x: place.x + (i % 2) * 1.1, z: place.z + (i % 2) * 0.7, moving })
      })
    } else if (s.scene === 'search') this.stepMenSearching(dt)
    else if (s.scene === 'silence') for (const man of s.men) walk(man, ROAD[0]!, 2.4, dt)
  }

  private stepMenSearching(dt: number) {
    const { men, search } = this.state
    men.forEach((man, i) => {
      if (i === 0) {
        const onLog = search.phase === 'approach' ? 1 - search.left / APPROACH_SECONDS
          : search.phase === 'look' ? 1
          : search.phase === 'away' ? clamp(1 - (this.gap - search.left) / 2, 0, 1)
          : 0
        man.moving = onLog > 0 && onLog < 1
        man.x = lerp(LOG.from.x, LOG.to.x, onLog); man.z = lerp(LOG.from.z, LOG.to.z, onLog)
        man.heading = Math.atan2(LOG.to.x - LOG.from.x, LOG.to.z - LOG.from.z)
        return
      }
      const angle = Math.atan2(man.z / 14.5, man.x / 19) + 0.12 * (i % 2 ? 1 : -1)
      walk(man, ringPoint(angle, 1.12), 1.3, dt)
    })
  }

  // Helpers -----------------------------------------------------------------

  /** How many friends were warned. */
  get saved(): number { return this.state.friends.filter(f => f.mood !== 'playing').length }

  protected sayAgain() { this.say(this.state.scene === 'search' ? 'light.again' : 'sena.men') }
}

function newState(): PondState {
  return {
    scene: 'prologue',
    time: 0,
    player: {
      ...START, y: heightAt(START.x, START.z), vx: 0, vz: 0,
      heading: Math.atan2(CLOTH_STONE.x - START.x, CLOTH_STONE.z - START.z),
      place: 'land', breath: 1, gasping: false,
    },
    cloth: 'worn',
    pods: PODS.map(() => false),
    lightStep: 0,
    countdown: 0,
    friends: FRIEND_SPOTS.map(({ name, x, z }) => ({ name, x, z, heading: Math.atan2(-x, -z), moving: false, mood: 'playing' })),
    sena: { x: HOUSE.door.x + 0.2, z: HOUSE.door.z - 1.8, heading: -1.8, moving: false },
    men: [0, 1, 2, 3].map(() => ({ ...ROAD[0]!, heading: -2, moving: false })),
    search: { phase: 'counting', look: 0, left: 0 },
    seen: 0,
    caught: 0,
    retries: 0,
  }
}

function placeMenOnBank(men: Walker[]) {
  men.forEach((man, i) => Object.assign(man, i === 0 ? LOG.from : ringPoint([0, -0.5, 1.1, 2.6][i]!, 1.12)))
}

function alongRoad(t: number): Walker {
  const at = t * (ROAD.length - 1), i = Math.min(ROAD.length - 2, Math.floor(at)), f = at - i
  const a = ROAD[i]!, b = ROAD[i + 1]!
  return { x: lerp(a.x, b.x, f), z: lerp(a.z, b.z, f), heading: Math.atan2(b.x - a.x, b.z - a.z), moving: true }
}

export const isPondState = (state: unknown) => isPlayable(state, newState())
