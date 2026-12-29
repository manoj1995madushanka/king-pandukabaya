/** Chapter 3: The Teacher. All of its rules, with no graphics. */
import type { LineId } from '../../text/lines'
import { BaseChapter, type ChapterState, emptyHud, type Hud, isPlayable, type Marker, type Save, type SharedScene } from '../chapter'
import { aimedAt, DRAW, type Fight, type FightMoment, FOOTING, isFighting, isOn, NEAR, newFight, rouse, scatter, steady, stepFight } from '../fight'
import type { HerdsmenResult } from '../herdsmen/rules'
import { approach, clamp, distance } from '../math'
import { type Body, type Input, isUnderWater, noInput } from '../player'
import { readPondResult } from '../pond/rules'
import type { FriendName } from '../pond/world'
import { follow, leaveTrail, type Trail, walk, type Walker } from '../walker'
import { type Gait, type Hunted, noiseOf } from '../watch'
import type { Point } from '../world'
import { type Band, candaTeaches, type Foe, hunters, menOnTheRoad, stepCalm } from './men'
import {
  BUTTS, CHUTI, FIRES, FOOT, GATE, heightAt, PANDULA, POTS, PRACTICE, SLOPE, SPEAKERS, STONES, SWING, swingAt, teacherWorld, TRACKS, type Village, villageAt, VILLAGES, WAKES,
} from './world'

export type TeacherScene = SharedScene | 'name' | 'sword' | 'bow' | 'road' | 'mountain' | 'fires'

/** Aba at sixteen. */
export const GROWN: Body = {
  radius: 0.3, low: 1.8, walk: 3, run: 6, wade: 2.1, swim: 2.5, swimFast: 3.3, dive: 3,
  breathSeconds: 22, refillSeconds: 3, swimDepth: 1.15, floatY: -1.22, headUnderY: -1.62,
}

/** How long the afternoon is, in seconds. */
export const DAY = 170, SHORTER_DAY = 150
/** What it costs to be knocked down on the way. */
const KNOCKED_DOWN = 25
/** The men who come with the captain. */
const HUNTERS = 5, ONE_MORE = 6
const SEEN_SECONDS = 1.5, SMELLED_SECONDS = 4
const NEAR_PERSON = 3.2, NEAR_TRACK = 1.5, NEAR_STONE = 1.7, NEAR_CHILD = 2.4
/** After this long without progress, a marker shows the way. */
const HELP_AFTER = 12
const LESSON_BLOWS = 3, LESSON_ANSWERS = 3
/** How much more slowly the men attack after each time he was knocked down at the mountain, up to three times. */
const KINDER = 0.2
/** How long Datta's tune is, from its first note to its last. */
export const TUNE_SECONDS = 12.2
/** Then nobody speaks for a moment. */
const SILENCE = 2.2

export type TeacherMoment =
  | FightMoment | 'name' | 'noticed' | 'growl' | 'stone' | 'water' | 'track' | 'child' | 'helped' | 'horn' | 'tune'

/** What has happened before. */
export interface Past extends HerdsmenResult { saved: FriendName[] }

/** Which villages he helped. */
export interface TeacherResult { helped: Village[] }

export interface TeacherState extends ChapterState {
  scene: TeacherScene
  /** It is kept here, so that playing an earlier chapter again cannot change a half-played Chapter 3. */
  past: Past
  fight: Fight<Foe>
  gait: Gait
  low: boolean
  noise: number
  /** He has been asked, and he has said who he is. */
  asked: boolean
  named: boolean
  /** 0: guarding. 1: answering. 2: the bout. 3: it is over. */
  lesson: number
  done: number
  /** Seconds since the last thing of a scene has happened. */
  after: number
  /** Seconds left until sunset. */
  day: number
  helped: Village[]
  /** Villages whose people have told him what they need. */
  met: Village[]
  stones: boolean[]
  read: number
  stuck: number
  chuti: Walker & { with: 'lost' | 'aba' | 'waits' | 'home' }
  trail: Trail
  canda: Walker
  /** Seconds since he began to play the flute. Null: he has not. */
  tune: number | null
  /** Lines that are said only once in a scene. */
  said: LineId[]
}

type Action = { kind: 'name' | 'track' | 'child' | 'mountain' | 'flute' } | { kind: 'stone'; stone: number }

/** Reads how the first two chapters ended. Nothing stored, or damaged data, gives a fixed result. */
export function readPast(pond: string | null, herdsmen: string | null): Past {
  const { saved } = readPondResult(pond)
  try {
    const { sena, told } = JSON.parse(herdsmen ?? '') as HerdsmenResult
    if ((sena === 'home' || sena === 'lost') && ['feet', 'uneasy', 'tracks', 'everything'].includes(told)) return { saved, sena, told }
  } catch { /* use the fixed result */ }
  return { saved, sena: 'home', told: 'feet' }
}

/** Whether the hunters are closer: he told Sena the truth, and the men noticed. */
export const isTold = ({ past }: Pick<TeacherState, 'past'>) => past.told !== 'feet'
export const dayOf = (s: Pick<TeacherState, 'past'>) => (isTold(s) ? SHORTER_DAY : DAY)
/** The friend from the pond who sits at the first fire. */
export const friendAtFire = ({ past: { saved } }: Pick<TeacherState, 'past'>): FriendName | null => (saved.includes('nanda') ? 'nanda' : saved[0] ?? null)
export const trackToRead = (s: TeacherState): Point | null => (s.scene === 'road' && s.chuti.with === 'lost' ? TRACKS[s.read] ?? null : null)

const HELPERS: Record<Village, 'uttara' | 'gutta' | 'bharana'> = { tank: 'uttara', forest: 'gutta', rice: 'bharana' }

export class TeacherChapter extends BaseChapter<TeacherState, TeacherMoment> {
  readonly id = 'teacher'
  private noticedBy: 'seen' | 'smelled' = 'seen'

  constructor(save?: Save | null, past: Past = readPast(null, null)) { super(save ? save.state as TeacherState : newState(past)) }

  begin() { if (this.state.scene === 'prologue') this.enter('name') }

  get result(): TeacherResult | null { return this.state.scene === 'epilogue' ? { helped: [...this.state.helped] } : null }

  /** What pressing Act would do right now, besides striking and shooting. */
  get action(): Action | null {
    const s = this.state, p = s.player, near = (to: Point, reach: number) => distance(p.x, p.z, to.x, to.z) < reach
    if (s.caught) return null
    switch (s.scene) {
      case 'name': return s.asked && !s.named && near(PANDULA, NEAR_PERSON + 1) ? { kind: 'name' } : null
      case 'road': {
        const stone = isUnderWater(p, GROWN) && !s.helped.includes('tank') ? STONES.findIndex((at, i) => !s.stones[i] && near(at, NEAR_STONE)) : -1
        if (stone >= 0) return { kind: 'stone', stone }
        if (isOn(s.fight)) return null
        const track = trackToRead(s)
        if (track && near(track, NEAR_TRACK)) return { kind: 'track' }
        if (this.canTakeChuti && near(s.chuti, NEAR_CHILD)) return { kind: 'child' }
        return near(FOOT, 4) ? { kind: 'mountain' } : null
      }
      case 'mountain': return this.captainAsks && !s.named && near(this.captain!, 7) ? { kind: 'name' } : null
      case 'fires': return s.tune === null && near(FIRES[FIRES.length - 1]!, 3.4) ? { kind: 'flute' } : null
      default: return null
    }
  }

  /** The fight that is seen in the hud and heard in the drums. */
  get isFighting() { return isOn(this.state.fight) }

  private get canTakeChuti() { const { with: at } = this.state.chuti; return at === 'waits' || (at === 'lost' && this.state.read >= TRACKS.length) }
  private get captain(): Foe | null { return this.state.fight.men.find(m => m.yields) ?? null }
  private get captainAsks() { const c = this.captain; return !!c && c.mode === 'yield' && this.state.after > 1.2 }

  // What is shown -------------------------------------------------------------

  get hud(): Hud {
    const s = this.state, p = s.player, { goal = null, count = null, hint = null } = this.goal, { fight } = s, on = isOn(fight), wet = p.place !== 'land'
    const armed = fight.sword || fight.bow, long = dayOf(s)
    const close = fight.men.some(m => (isFighting(m) || m.mode === 'calm') && distance(m.x, m.z, p.x, p.z) < NEAR)
    return {
      ...emptyHud, goal, count, hint, prompt: this.prompt,
      act: armed && !wet && !s.caught ? (fight.stance !== 'draw' && fight.sword && (close || !fight.bow) ? 'strikeLabel' : 'bowLabel') : null,
      down: wet ? 'diveLabel' : on && fight.sword ? 'guardLabel' : s.scene === 'road' ? 'lowLabel' : null,
      breath: wet && (p.breath < 0.995 || isUnderWater(p, GROWN)) ? p.breath : null,
      clock: s.scene === 'road' ? { text: 'sunset', left: s.day / long, low: s.day < 45 } : null,
      footing: on || fight.footing < FOOTING ? fight.footing / FOOTING : null,
      bow: fight.stance === 'draw' ? this.aim : null,
      noticed: s.seen > 0.02 && !s.caught ? { text: this.noticedBy, level: s.seen } : null,
      danger: s.scene === 'sword' ? 0 : Math.max(s.seen * 0.7, on ? 0.12 + 0.6 * (1 - fight.footing / FOOTING) : 0),
      caught: 'knockedDown',
      // The signs over the pots must not hide them while he aims.
      markers: s.caught || (s.scene === 'bow' && fight.stance === 'draw') ? [] : this.markers,
    }
  }

  private get aim(): Hud['bow'] {
    const { fight, player } = this.state, { to: { x, z }, man, pot } = aimedAt(fight, player, teacherWorld)
    return { drawn: Math.min(1, fight.time / DRAW), at: { x, y: heightAt(x, z) + (pot === null ? 1.1 : 1.35), z }, meets: man !== null || pot !== null }
  }

  private get goal(): Partial<Pick<Hud, 'goal' | 'count' | 'hint'>> {
    const s = this.state
    switch (s.scene) {
      case 'name': return s.named ? {} : { goal: s.asked ? 'goalName' : 'goalPandula', hint: s.asked ? null : 'hintMove' }
      case 'sword':
        if (s.lesson === 0) return { goal: 'goalGuard', count: { done: s.done, of: LESSON_BLOWS }, hint: 'hintGuard' }
        if (s.lesson === 1) return { goal: 'goalAnswerBlow', count: { done: s.done, of: LESSON_ANSWERS }, hint: 'hintStrike' }
        return s.lesson === 2 ? { goal: 'goalBout', hint: 'hintFight' } : {}
      case 'bow': return s.after ? {} : { goal: 'goalPots', count: { done: s.fight.pots.filter(p => p.broken).length, of: POTS.length + 1 }, hint: 'hintBow' }
      case 'road': return this.roadGoal
      case 'mountain': return this.isFighting ? { goal: 'goalHunters', hint: 'hintFight' } : this.captainAsks && !s.named ? { goal: 'goalName' } : {}
      case 'fires': return s.tune === null ? { goal: 'goalFires' } : {}
      default: return {}
    }
  }

  private get roadGoal(): Partial<Pick<Hud, 'goal' | 'count' | 'hint'>> {
    const s = this.state, at = villageAt(s.player), villages = { label: 'villages', done: s.helped.length, of: VILLAGES.length } as const
    if (this.isFighting && s.player.place === 'land') return { goal: 'goalMen', count: villages, hint: 'hintFight' }
    if (s.chuti.with === 'aba') return { goal: 'goalBringChuti' }
    if (at && !s.helped.includes(at)) switch (at) {
      case 'tank': return { goal: 'goalStones', count: { done: s.stones.filter(Boolean).length, of: STONES.length }, hint: s.player.place === 'water' ? 'hintDive' : 'hintLow' }
      case 'forest': return this.canTakeChuti ? { goal: 'goalChuti', hint: 'hintLow' } : { goal: 'goalSmallTracks', count: { done: s.read, of: TRACKS.length }, hint: 'hintLow' }
      case 'rice': return { goal: 'goalRice', hint: 'hintBow' }
    }
    return { goal: s.helped.length === VILLAGES.length ? 'goalMountain' : 'goalVillages', count: villages }
  }

  private get prompt(): Hud['prompt'] {
    switch (this.action?.kind) {
      case 'name': return { text: 'actName' }
      case 'stone': return { text: 'actStone' }
      case 'track': return { text: 'actRead' }
      case 'child': return { text: 'actChuti', who: 'chuti' }
      case 'mountain': return { text: 'actMountain' }
      case 'flute': return { text: 'actPlay' }
      default: return null
    }
  }

  private get markers(): Marker[] {
    const s = this.state, on = (p: Point, up: number, kind: Marker['kind']): Marker => ({ x: p.x, z: p.z, y: Math.max(heightAt(p.x, p.z), 0) + up, kind })
    switch (s.scene) {
      case 'name': return s.asked ? [] : [on(PANDULA, 1.9, 'friend')]
      case 'bow': return s.fight.pots.filter(p => !p.broken).map(p => on(p, 2.1, 'pot'))
      case 'road': return [
        ...VILLAGES.filter(v => !s.helped.includes(v)).flatMap(v => this.villageMarkers(v, on)),
        on(FOOT, 2.4, 'mountain'),
      ]
      case 'mountain': return this.captainAsks && !s.named ? [on(this.captain!, 2.2, 'friend')] : []
      case 'fires': return s.tune === null ? [on(FIRES[FIRES.length - 1]!, 1.6, 'camp')] : []
      default: return []
    }
  }

  private villageMarkers(village: Village, on: (p: Point, up: number, kind: Marker['kind']) => Marker): Marker[] {
    const s = this.state
    if (villageAt(s.player) !== village && !(village === 'forest' && s.chuti.with === 'aba')) return [on(SPEAKERS[village], 3.4, village)]
    switch (village) {
      case 'tank': return STONES.flatMap((at, i) => (s.stones[i] ? [] : [{ ...at, y: -1.6, kind: 'stone' as const }]))
      case 'forest': {
        if (s.chuti.with === 'aba') return [on(SPEAKERS.forest, 2.2, 'home')]
        // Finding her is the game here. Help comes only to those who are lost.
        const track = trackToRead(s)
        if (track) return s.read === 0 || s.stuck > HELP_AFTER ? [on(track, 0.5, 'track')] : []
        return s.stuck > HELP_AFTER || s.chuti.with === 'waits' ? [on(s.chuti, 1.7, 'child')] : []
      }
      case 'rice': return []
    }
  }

  // Playing -------------------------------------------------------------------

  protected play(input: Input, dt: number): void {
    const s = this.state
    s.after = s.after && s.after + dt
    if (this.isStill) input = noInput()
    // The prompt first: it must do what it promises, before anybody strikes.
    if (input.act && this.action) { this.act(this.action); input = { ...input, act: false, hold: false } }
    this.stepAba(input, dt)
    switch (s.scene) {
      case 'name': this.stepName(); break
      case 'sword': this.stepSword(); break
      case 'bow': this.stepBow(); break
      case 'road': this.stepRoad(dt); break
      case 'mountain': this.stepMountain(dt); break
      case 'fires': this.stepFires(dt); break
    }
  }

  /** He plays the flute, and nothing else. */
  private get isStill() { return this.state.tune !== null }

  private stepAba(input: Input, dt: number) {
    const s = this.state, p = s.player
    const moments = stepFight(s.fight, p, input, GROWN, teacherWorld, dt)
    const moves = Math.hypot(p.vx, p.vz) > 0.3
    s.low = input.down && !isOn(s.fight) && p.place === 'land'
    s.gait = !moves ? 'still' : input.down ? 'low' : input.run ? 'run' : 'walk'
    s.noise = p.place === 'land' ? noiseOf(this.hunted) : 0
    leaveTrail(s.trail, p)
    for (const moment of moments) { this.happen(moment); this.afterMoment(moment, dt) }
  }

  /** Whom the men could find. Under water, nobody. */
  private get hunted(): Hunted {
    const { player: p, chuti, gait, low } = this.state
    if (p.place !== 'land') return { gait: 'still', low: true, at: isUnderWater(p, GROWN) ? [] : [p] }
    return { gait, low, at: chuti.with === 'aba' ? [p, chuti] : [p] }
  }

  private afterMoment(moment: FightMoment, dt: number) {
    const s = this.state
    if (s.scene === 'sword') { this.learn(moment); return }
    if (moment === 'down') { this.goDark(dt); return }
    if (s.scene !== 'road') return
    if (moment === 'lost') this.sayOnce('man.gone')
    if (moment === 'flee') this.sayOnce('man.run')
  }

  // Scenes --------------------------------------------------------------------

  private enter(scene: TeacherScene) {
    const s = this.state, { fight } = s
    this.startScene(scene)
    Object.assign(s, { said: [], after: 0, done: 0, stuck: 0, seen: 0 })
    if (scene !== 'name' && scene !== 'epilogue') this.emit({ type: 'blink' })
    Object.assign(fight, { men: [], friends: [], pots: [], pace: 1, leash: 30 })
    steady(fight)
    switch (scene) {
      case 'name': break
      case 'sword':
        this.put({ x: PRACTICE.x, z: PRACTICE.z - 3 }, PRACTICE)
        fight.sword = true
        fight.men = [candaTeaches()]
        s.lesson = 0
        rouse(fight, 'canda')
        fight.next = 5
        this.say('canda.guard')
        break
      case 'bow':
        this.put(BUTTS, { x: BUTTS.x, z: BUTTS.z - 10 })
        Object.assign(fight, { sword: false, bow: true, pots: POTS.map(p => ({ ...p, broken: false })) })
        s.canda = standing({ x: BUTTS.x + 4, z: BUTTS.z + 1.6 }, Math.PI)
        this.say('pandula.bow')
        break
      case 'road':
        this.put({ x: GATE.x - 4.5, z: GATE.z }, GATE)
        Object.assign(fight, { sword: true, bow: true, men: menOnTheRoad() })
        s.day = dayOf(s)
        s.canda = standing({ x: GATE.x - 1, z: GATE.z + 2.2 }, -Math.PI / 2)
        this.say('pandula.money', 'pandula.leaves', 'canda.ahead')
        break
      case 'mountain':
        this.put({ x: FOOT.x - 1, z: FOOT.z }, { x: FOOT.x - 20, z: FOOT.z })
        Object.assign(fight, {
          sword: true, bow: true, men: hunters(isTold(s) ? ONE_MORE : HUNTERS), leash: 999,
          friends: ['canda', ...s.helped.map(v => HELPERS[v])].map((name, i) => ({ ...standing({ x: FOOT.x + (i > 1 ? 2.5 : -0.5), z: FOOT.z + (i % 2 ? -6.5 : 6.5) }, -Math.PI / 2), name, foe: null, time: 0 })),
        })
        s.named = false
        this.say('canda.behind', s.helped.length ? `${HELPERS[s.helped[0]!]}.here` : 'canda.alone', isTold(s) ? 'captain.house' : 'captain.boy')
        break
      case 'fires':
        fight.sword = fight.bow = false
        this.put(SLOPE[0]!, SLOPE[1]!)
        s.canda = standing({ x: FIRES[1]!.x - 1.6, z: FIRES[1]!.z + 1.3 }, 2.2)
        break
      case 'epilogue': break
    }
    if (scene !== 'epilogue') this.mark()
  }

  private put({ x, z }: Point, towards: Point) {
    const s = this.state
    Object.assign(s.player, { x, z, y: heightAt(x, z), vx: 0, vz: 0, heading: Math.atan2(towards.x - x, towards.z - z), place: 'land', breath: 1, gasping: false })
    s.trail = [{ x, z }]
  }

  private act(action: Action) {
    const s = this.state
    switch (action.kind) {
      case 'name':
        s.named = true
        s.after = 0.001
        this.happen('name')
        if (s.scene === 'name') this.say('aba.name', 'pandula.king')
        else { this.captain!.mode = 'calm'; this.say('aba.all', 'captain.pond') }
        break
      case 'stone':
        s.stones[action.stone] = true
        this.happen('stone')
        if (s.stones.every(Boolean)) {
          this.happen('water')
          // They were to keep the water back. Now they have nothing left to do here.
          scatter(s.fight, 'tank')
          this.help('tank')
        }
        break
      case 'track': {
        const lines: (LineId | null)[] = ['aba.small1', null, 'aba.small3', null, 'aba.small5', 'aba.small6'], line = lines[s.read]
        s.read++
        s.stuck = 0
        this.happen('track')
        if (line) this.say(line)
        break
      }
      case 'child':
        if (s.chuti.with === 'lost') this.say('chuti.who', 'aba.chuti')
        s.chuti.with = 'aba'
        this.happen('child')
        break
      case 'mountain': this.enter('mountain'); break
      case 'flute':
        s.tune = 0
        this.emit({ type: 'quiet' })
        this.happen('tune')
        break
    }
  }

  private stepName() {
    const s = this.state
    if (s.named) { if (s.after > 9) this.enter('sword'); return }
    const d = distance(s.player.x, s.player.z, PANDULA.x, PANDULA.z)
    if (d < 13) this.sayOnce('pandula.come')
    if (d < NEAR_PERSON + 1 && !s.asked) { s.asked = true; this.say('pandula.ask') }
  }

  /** What Canda makes of it. */
  private learn(moment: FightMoment) {
    const s = this.state, { fight } = s, canda = fight.men[0]!
    if (s.lesson === 3) return
    if (s.lesson === 0 && (moment === 'guard' || moment === 'clean')) s.done++
    if (s.lesson === 1 && moment === 'struck') s.done++
    if (s.lesson < 2 && moment === 'aside') this.sayOnce('canda.early')
    if (s.lesson === 0 && s.done === LESSON_BLOWS) { s.lesson = 1; s.done = 0; this.say('canda.answer') }
    else if (s.lesson === 1 && s.done === LESSON_ANSWERS) {
      s.lesson = 2
      steady(fight)
      fight.next = 3
      canda.courage = 4
      this.say('canda.bout')
    } else if (s.lesson === 2 && (moment === 'yield' || moment === 'down')) {
      s.lesson = 3
      s.after = 0.001
      canda.mode = 'yield'
      this.say(moment === 'yield' ? 'canda.won' : 'canda.lost')
    }
  }

  private stepSword() {
    const s = this.state, { fight } = s, canda = fight.men[0]!
    // Nobody can lose while he is still learning.
    if (s.lesson < 2) { canda.courage = 4; if (fight.footing < 1.01) fight.footing = FOOTING }
    fight.pace = [1.7, 1.4, 1.1, 1][s.lesson]!
    if (s.lesson === 3 && s.after > 5) this.enter('bow')
  }

  private stepBow() {
    const s = this.state, { pots } = s.fight
    if (pots.length === POTS.length && pots.every(p => p.broken)) { pots.push({ x: SWING.x, z: SWING.z, broken: false }); this.say('pandula.swing') }
    const last = pots[POTS.length]
    if (!last) return
    if (!last.broken) { Object.assign(last, swingAt(s.time)); return }
    if (!s.after) { s.after = 0.001; this.say('pandula.arrow') }
    if (s.after > 9) this.enter('road')
  }

  // The afternoon -------------------------------------------------------------

  private stepRoad(dt: number) {
    const s = this.state, p = s.player
    s.stuck += dt
    // The day begins when he leaves the yard.
    if (s.day < dayOf(s) || p.x > GATE.x + 1) s.day = Math.max(0, s.day - dt)
    this.stepCanda(dt)
    this.listen()
    this.watchFor(dt)
    this.stepChuti(dt)
    if (!s.helped.includes('rice') && !s.fight.men.some(m => m.band === 'rice' && (isFighting(m) || m.mode === 'calm' || m.mode === 'busy'))) this.help('rice')
    if (s.helped.includes('tank') && !isUnderWater(p, GROWN)) this.sayOnce('uttara.thanks')
    if (s.day < 45) this.sayOnce('aba.sunset')
    if (s.day > 0 || s.caught) return
    this.happen('horn')
    this.enter('mountain')
  }

  /** People tell him what they need when he comes near. */
  private listen() {
    const s = this.state, needs = { tank: ['uttara.need', 'uttara.stones'], forest: ['gutta.need', 'gutta.tracks'], rice: ['bharana.need'] } as const satisfies Record<Village, readonly LineId[]>
    for (const v of VILLAGES) {
      if (s.met.includes(v) || s.helped.includes(v) || distance(s.player.x, s.player.z, SPEAKERS[v].x, SPEAKERS[v].z) > 7) continue
      s.met.push(v)
      this.say(...needs[v])
    }
  }

  /** The men who have not noticed him yet. */
  private watchFor(dt: number) {
    const s = this.state, { fight } = s
    let sees: Band | null = null, smells: Band | null = null
    for (const band of ['road', ...VILLAGES] as const) {
      const men = fight.men.filter(m => m.band === band && m.mode === 'calm')
      if (!men.length) continue
      const { seen, smelled, heardBy, growling } = stepCalm(men, this.hunted, s.time, dt)
      if (heardBy.length) { this.happen('noticed'); this.sayOnce('man.heard') }
      if (growling.length) this.happen('growl')
      if (seen) sees = band
      if (smelled) smells = band
    }
    const band = sees ?? smells
    if (band) this.noticedBy = sees ? 'seen' : 'smelled'
    // Here it does not end anything. It begins a fight.
    s.seen = approach(s.seen, band ? 1 : 0, dt / (sees ? SEEN_SECONDS : band ? SMELLED_SECONDS : 2.5))
    if (s.seen < 1 || !band) return
    s.seen = 0
    if (rouse(fight, band)) this.say('man.there')
  }

  private stepChuti(dt: number) {
    const s = this.state, { chuti } = s
    if (chuti.with !== 'aba') return
    // She hides while they fight, and nobody looks for her.
    if (this.isFighting) { chuti.moving = false; return }
    follow(chuti, s.player, s.trail, 1.6, dt)
    if (distance(chuti.x, chuti.z, SPEAKERS.forest.x, SPEAKERS.forest.z) > 6) return
    chuti.with = 'home'
    this.say('chuti.father')
    this.help('forest')
  }

  private help(village: Village) {
    const s = this.state
    s.helped.push(village)
    s.stuck = 0
    this.happen('helped')
    // Nobody can be heard under water. She waits until he comes up.
    if (village !== 'tank') this.say(`${HELPERS[village]}.thanks`)
    this.mark()
  }

  /** He goes ahead. */
  private stepCanda(dt: number) {
    const s = this.state
    if (s.time > 13 || s.player.x > GATE.x + 2) walk(s.canda, s.canda.x < GATE.x + 2 ? { x: GATE.x + 3, z: GATE.z + 0.5 } : { x: FOOT.x, z: FOOT.z }, 4.4, dt)
  }

  // The mountain --------------------------------------------------------------

  private stepMountain(dt: number) {
    const s = this.state, { fight } = s, captain = this.captain!
    fight.pace = 1 + KINDER * Math.min(3, s.retries)
    if (s.time > 3.5 && !s.named) rouse(fight, 'hunters')
    if (captain.mode === 'yield' && !s.after) { s.after = 0.001; this.say('captain.you') }
    if (!s.named) return
    if (s.after > 4) walk(captain, { x: FOOT.x - 45, z: FOOT.z + 1 }, 1.7, dt)
    if (s.after > 10.5) this.enter('fires')
  }

  private stepFires(dt: number) {
    const s = this.state, p = s.player, friend = friendAtFire(s)
    if (friend && distance(p.x, p.z, FIRES[0]!.x, FIRES[0]!.z) < 5.5) this.sayOnce(`${friend}.fire`)
    if (distance(p.x, p.z, FIRES[1]!.x, FIRES[1]!.z) < 7.5) this.sayOnce('canda.fires')
    if (p.x > FIRES[2]!.x - 4.5) this.sayOnce('aba.tune')
    if (s.tune === null) return
    s.tune += dt
    if (s.tune > TUNE_SECONDS + SILENCE) this.enter('epilogue')
  }

  // Being knocked down ----------------------------------------------------------

  /** On the way he wakes up again, and it has cost him time. At the mountain, the scene starts again. */
  protected override recover() {
    const s = this.state, { fight } = s
    if (s.scene !== 'road') { super.recover(); return }
    const at = villageAt(s.player) ?? 'road', band = fight.men.find(isFighting)?.band ?? at
    s.caught = s.seen = 0
    s.day = Math.max(0.5, s.day - KNOCKED_DOWN)
    // Whoever has run away stays away. The others go back to their places.
    fight.men = menOnTheRoad().map((fresh, i) => { const m = fight.men[i]!; return isFighting(m) || m.mode === 'busy' ? { ...fresh, courage: m.courage, surprised: m.surprised } : m })
    steady(fight)
    if (s.chuti.with === 'aba') Object.assign(s.chuti, { with: 'waits', moving: false })
    const wakes = at === 'road' ? { x: clamp(s.player.x - 14, GATE.x + 4, FOOT.x), z: s.player.z > 3 ? 12 : -9 } : WAKES[at]
    this.put(wakes, band === 'road' ? FOOT : SPEAKERS[band as Village] ?? FOOT)
    this.emit({ type: 'blink' })
    this.say('aba.wakes')
  }

  protected sayAgain() { this.say('light.again') }

  private sayOnce(id: LineId) {
    if (this.state.said.includes(id)) return
    this.state.said.push(id)
    this.say(id)
  }
}

const standing = ({ x, z }: Point, heading: number): Walker => ({ x, z, heading, moving: false })

function newState(past: Past): TeacherState {
  const start = { x: GATE.x + 5, z: GATE.z + 0.4 }
  return {
    scene: 'prologue', time: 0, seen: 0, caught: 0, retries: 0,
    player: { ...start, y: heightAt(start.x, start.z), vx: 0, vz: 0, heading: -Math.PI / 2, place: 'land', breath: 1, gasping: false },
    past: structuredClone(past), fight: newFight<Foe>(16),
    gait: 'still', low: false, noise: 0, asked: false, named: false, lesson: 0, done: 0, after: 0, day: dayOf({ past }), helped: [], met: [],
    stones: STONES.map(() => false), read: 0, stuck: 0, chuti: { ...standing(CHUTI, 2.4), with: 'lost' }, trail: [start], canda: standing({ x: PANDULA.x + 2.4, z: PANDULA.z + 3 }, 1.2),
    tune: null, said: [],
  }
}

export const isTeacherState = (state: unknown) => isPlayable(state, newState(readPast(null, null)))
