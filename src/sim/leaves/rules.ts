/** Chapter 4: The Golden Leaves. All of its rules, with no graphics. */
import type { LineId } from '../../text/lines'
import { type Battle, type BattleMoment, carryBack, isBattle, join, newBand, newBattle, newMan, ownMen, type OwnMan, stepBattle } from '../battle'
import { BaseChapter, type ChapterState, emptyHud, type Hud, isPlayable, type Marker, type Save, type SharedScene } from '../chapter'
import { FOOTING, newFighter, scatter, steady } from '../fight'
import { fightHud } from '../fight-hud'
import { distance } from '../math'
import { GROWN, type Input, noInput, stepPlayer } from '../player'
import { HELPERS, readTeacherResult, type TeacherResult } from '../teacher/rules'
import type { Village } from '../teacher/world'
import { walk, type Walker } from '../walker'
import { type Point, pushOut } from '../world'
import { bring, type Brother, BROTHERS, type BrotherState, CANDA_NEEDS, type Hunt, inAnyOrder, leaderOf, leaves, newHunt, plantedAt, rested, stepCanda, wouldYield } from './brothers'
import { LASTS, type Told } from './talk'
import {
  BOAT, CANDA_FIELD, CANDA_SITS, CANDA_WATCHES, DRAWINGS, FATHER, FATHER_COMES, FIELD_BACK, FIELD_STAND, GOLDEN_LEAF, GROUPS, heightAt, HIS_PLACE, LEAVES, PALI, PALI_DRAWS, PALI_SHORE, placeOn, seatInCamp, SHORE_START, SOLDIERS,
  STAND, STAND_BACK, START, WAGON, WAGON_LATER,
} from './world'

export type LeavesScene = SharedScene | 'wagon' | 'leaves' | 'soldiers' | 'flags' | 'field' | 'father' | 'river'
export type Word = 'promise' | 'try'

export type LeavesMoment =
  | BattleMoment | 'name' | 'leaf' | 'give' | 'feed' | 'gold' | 'word' | 'drawing' | 'sleep'
  /** Brothers come. One has been chosen by Canda, is reached by him, gives up, or is lost. */
  | 'comes' | 'chosen' | 'iron' | 'saved' | 'lost'
  | 'flag' | 'flags' | 'boat'

/** How the chapter ended. `men` have eaten from the golden leaves, and are still there. */
export interface LeavesResult { word: Word; brothers: Brother[]; men: number }

export interface LeavesState extends ChapterState {
  scene: LeavesScene
  /** Whom he helped in Chapter 3. It is kept here, so that playing that chapter again cannot change a half-played Chapter 4. */
  helped: Village[]
  battle: Battle
  /** Seconds of play in this chapter. */
  played: number
  /** Seconds since the last thing of a scene has happened. */
  after: number
  named: boolean
  picked: boolean[]
  given: boolean
  fed: boolean[]
  /** Which group he fed last. He stands there when all of them eat. */
  last: number
  /** Seconds since the leaves began to turn to gold. Null: they have not. */
  gold: number | null
  word: Word | null
  /** What the father's soldiers do: the first band, then two together, then it is over. */
  part: 'first' | 'both' | 'won'
  /** He has led his men into a band that was out of breath. */
  learnt: boolean
  /** How often a first band has come. */
  waves: number
  /** Whose flag he has looked at, and what else he has done on that evening. */
  looked: Brother[]
  warned: boolean
  leaf: boolean
  /** In the order in which they come. */
  brothers: BrotherState[]
  hunt: Hunt
  /** The flags that he has picked up. */
  flags: Brother[]
  /** What was due to the father has been given to him. */
  done: boolean
  met: boolean
  pali: Walker
  canda: Walker
  father: Walker
  /** Lines that are said only once in a scene. */
  said: LineId[]
  /** What people still have to say, one after the other, and for how long the line goes on that is heard now. Below 0 it is how long nobody has spoken. */
  script: Told[]
  talk: number
}

type Action =
  | { kind: 'name' | 'give' | 'canda' | 'gold' | 'sleep' | 'flags' | 'sword' | 'boat' }
  | { kind: 'leaf'; leaf: number } | { kind: 'feed'; group: number } | { kind: 'cousin' | 'flag'; brother: Brother }

/** His men: six, and two more for every village that he has helped. */
export const MEN = 6, MEN_EACH_VILLAGE = 2
/** With fewer than this he does not go to meet the brothers. */
export const AT_LEAST = 6
/** The first band waits so long for him to give the order, and comes back for no longer than this. */
const WAITS = 40, LESSON = 120
/** So long he is reminded of the two orders when he meets the brothers. */
const REMINDS = 25
/** After this long Canda brings more men against the soldiers. */
export const CANDA_COMES = 90
/** So long he is away when his men have carried him back. */
export const CARRIED = 15
/** When the leaves of each group turn to gold, how long that is, and how long nobody says a word. */
export const TURNS: readonly number[] = [1.5, 4, 6.5, 9], GOLD_SECONDS = 13
/** It begins where he stands, and goes round from there. */
export const turnsAt = ({ last }: Pick<LeavesState, 'last'>, group: number) => TURNS[(last - group + GROUPS.length) % GROUPS.length]!
/** So far behind him his men come down the road. He can look back, and sees them. */
const BEHIND_HIM = 6.4
const NEAR_PERSON = 3.4, NEAR_LEAF = 1.7, NEAR_GROUP = 3.6, NEAR_FLAG = 2.2, NEAR_BROTHER = 5
/** How long a brother needs to give up, and how long it stays quiet after the last word, before the next scene begins. */
const YIELDS = 7, REST = { wagon: 1, answer: 1.5, won: 4, field: 4, father: 6 }

export class LeavesChapter extends BaseChapter<LeavesState, LeavesMoment> {
  readonly id = 'leaves'
  /** Seconds pass without him, and nobody must hear a whole battle at once. */
  private unheard = false

  constructor(save?: Save | null, past: TeacherResult = readTeacherResult(null)) { super(save ? save.state as LeavesState : newState(past.helped)) }

  begin() { if (this.state.scene === 'prologue') this.enter('wagon') }

  get result(): LeavesResult | null {
    const s = this.state
    return s.scene === 'epilogue' && s.word ? { word: s.word, brothers: BROTHERS.filter(name => this.brother(name)?.at === 'saved'), men: ownMen(s.battle).filter(hasEaten).length } : null
  }

  get world() { return placeOn(isLater(this.state.scene) ? 'later' : 'first') }
  /** Whether he leads his men with orders now. */
  get leads() { const { scene, part } = this.state; return (scene === 'soldiers' && part !== 'won') || (scene === 'field' && this.brothersLeft > 0) }
  /** For the drums. */
  get isFighting() { return this.leads && this.state.battle.bands.some(b => b.mode !== 'gone' && !b.waits) }

  private brother(name: Brother) { return this.state.brothers.find(b => b.name === name) }
  private get brothersLeft() { return this.state.brothers.filter(b => b.at === 'away' || b.at === 'field').length }
  private get lost() { return BROTHERS.filter(name => this.brother(name)?.at === 'lost') }
  /** Seconds since the last word. Below 0 while somebody still has something to say. */
  private get silence() { const { script, talk } = this.state; return script.length ? -1 : -talk }
  private get asks() { const s = this.state; return s.scene === 'leaves' && !s.word && s.said.includes('pali.promise') && this.silence >= 0 }

  /** What pressing Act would do right now, besides striking and shooting. */
  get action(): Action | null {
    const s = this.state, p = s.player, near = (to: Point, reach: number) => distance(p.x, p.z, to.x, to.z) < reach
    if (s.caught) return null
    switch (s.scene) {
      case 'wagon': return !s.named && s.said.includes('pali.stays') && this.silence >= 0 && near(PALI, NEAR_PERSON) ? { kind: 'name' } : null
      case 'leaves': {
        if (s.gold !== null) return null
        if (!s.picked.every(Boolean)) { const leaf = LEAVES.findIndex((at, i) => !s.picked[i] && near(at, NEAR_LEAF)); return leaf < 0 ? null : { kind: 'leaf', leaf } }
        if (!s.given) return near(PALI, NEAR_PERSON) ? { kind: 'give' } : null
        const group = GROUPS.findIndex((at, i) => !s.fed[i] && near(at, NEAR_GROUP))
        return group < 0 ? null : { kind: 'feed', group }
      }
      case 'flags':
        if (!s.leaf && near(GOLDEN_LEAF, NEAR_LEAF)) return { kind: 'gold' }
        if (!s.warned) return near(CANDA_SITS, NEAR_PERSON - 0.6) ? { kind: 'canda' } : null
        return near(HIS_PLACE, 2) && this.silence >= 0 ? { kind: 'sleep' } : null
      case 'field': {
        const b = s.brothers.find(o => o.at === 'field' && near(o, NEAR_BROTHER) && wouldYield(s.battle, o.name))
        return b ? { kind: 'cousin', brother: b.name } : null
      }
      case 'father': {
        if (s.done) return null
        const far = (b: BrotherState) => distance(p.x, p.z, b.x, b.z)
        const [flag] = s.brothers.filter(b => b.at === 'lost' && !s.flags.includes(b.name) && far(b) < NEAR_FLAG).sort((a, b) => far(a) - far(b))
        if (flag) return { kind: 'flag', brother: flag.name }
        return s.flags.length === this.lost.length && near(s.father, NEAR_PERSON) ? { kind: this.lost.length ? 'flags' : 'sword' } : null
      }
      case 'river': return s.met && this.silence > 1.5 && near(BOAT, NEAR_PERSON + 0.6) ? { kind: 'boat' } : null
      default: return null
    }
  }

  // What is shown -------------------------------------------------------------

  get hud(): Hud {
    const s = this.state, { battle, hunt } = s, { fight } = battle, { goal = null, count = null, hint = null } = this.goal, leads = this.leads, there = s.scene === 'field' && hunt.time > 0
    const shown = leads && !s.caught ? fightHud(fight, s.player, this.world) : null
    return {
      ...emptyHud, ...shown, goal, count, hint, prompt: this.prompt,
      choice: this.asks && !s.caught ? ['aba.vow', 'aba.try'] : null,
      down: leads ? 'guardLabel' : null,
      order: leads ? { text: battle.order === 'stay' ? 'orderFollow' : 'orderStay', men: ownMen(battle).length } : null,
      clock: there ? { text: 'candaThere', left: 1 - hunt.time / CANDA_NEEDS, low: hunt.time > CANDA_NEEDS * 0.6 } : null,
      danger: leads ? 0.08 + 0.6 * (1 - fight.footing / FOOTING) : 0,
      caught: 'knockedOver',
      markers: s.caught ? [] : this.markers,
    }
  }

  private get goal(): Partial<Pick<Hud, 'goal' | 'count' | 'hint'>> {
    const s = this.state
    switch (s.scene) {
      case 'wagon': return s.named ? {} : this.action ? { goal: 'goalName' } : { goal: 'goalWagon', hint: 'hintMove' }
      case 'leaves':
        if (s.gold !== null) return this.asks ? { goal: 'goalPromisePali' } : {}
        if (!s.picked.every(Boolean)) return { goal: 'goalLeaves', count: { done: s.picked.filter(Boolean).length, of: LEAVES.length } }
        return s.given ? { goal: 'goalFeed', count: { done: s.fed.filter(Boolean).length, of: GROUPS.length } } : { goal: 'goalBringLeaves' }
      case 'soldiers': return s.part === 'won' ? {} : this.battleGoal
      case 'flags':
        if (s.looked.length < BROTHERS.length && !s.warned) return { goal: 'goalFlags', count: { done: s.looked.length, of: BROTHERS.length } }
        return { goal: s.warned ? 'goalSleep' : 'goalCanda' }
      case 'field': {
        const count = { label: 'brothersSafe', done: s.brothers.filter(b => b.at === 'saved').length, of: BROTHERS.length } as const
        if (!this.brothersLeft) return { count }
        return { goal: this.action?.kind === 'cousin' ? 'goalCousin' : 'goalBrothers', count, hint: s.time < REMINDS ? 'hintOrder' : null }
      }
      case 'father':
        if (s.done) return {}
        return s.flags.length < this.lost.length ? { goal: 'goalLostFlags', count: { done: s.flags.length, of: this.lost.length } } : { goal: 'goalFather' }
      case 'river': return { goal: 'goalRiver' }
      default: return {}
    }
  }

  /** In the first battle the goal says what the moment needs. */
  private get battleGoal(): Partial<Pick<Hud, 'goal' | 'count' | 'hint'>> {
    const { battle, part, learnt } = this.state, stays = battle.order === 'stay', is = (...modes: string[]) => battle.bands.some(b => modes.includes(b.mode))
    if (part === 'both' && learnt && !is('open')) return { goal: 'goalSoldiers', hint: 'hintOrder' }
    if (is('open')) return { goal: 'goalLead', hint: stays ? 'hintFollow' : null }
    return stays ? { goal: 'goalHold' } : { goal: 'goalStay', hint: 'hintStay' }
  }

  private get prompt(): Hud['prompt'] {
    switch (this.action?.kind) {
      case 'name': return { text: 'actName' }
      case 'leaf': return { text: 'actLeaf' }
      case 'give': return { text: 'actGive', who: 'pali' }
      case 'feed': return { text: 'actFeed' }
      case 'canda': return { text: 'actTalk', who: 'canda' }
      case 'gold': return { text: 'actGold' }
      case 'sleep': return { text: 'actSleep' }
      case 'cousin': return { text: 'actCousin' }
      case 'flag': return { text: 'actFlag' }
      case 'flags': return { text: 'actFlags' }
      case 'sword': return { text: 'actSword' }
      case 'boat': return { text: 'actBoat' }
      default: return null
    }
  }

  private get markers(): Marker[] {
    const s = this.state, on = (p: Point, up: number, kind: Marker['kind']): Marker => ({ x: p.x, z: p.z, y: Math.max(heightAt(p.x, p.z), 0) + up, kind })
    switch (s.scene) {
      case 'wagon': return s.named ? [] : [on(WAGON, 3, 'wagon')]
      case 'leaves':
        if (s.gold !== null) return []
        if (!s.picked.every(Boolean)) return LEAVES.filter((_, i) => !s.picked[i]).map(at => on(at, 0.8, 'leaf'))
        return s.given ? GROUPS.filter((_, i) => !s.fed[i]).map(at => on(at, 2, 'bowl')) : [on(PALI, 2, 'friend')]
      case 'flags':
        if (!s.warned) return s.looked.length < BROTHERS.length ? [on(PALI_DRAWS, 2, 'flag')] : [on(CANDA_SITS, 1.7, 'friend')]
        return [on(HIS_PLACE, 1.2, 'camp')]
      case 'field': return s.brothers.filter(b => b.at === 'field').map(b => on(b, 4, s.hunt.who === b.name ? 'canda' : 'flag'))
      case 'father':
        if (s.done) return []
        return s.flags.length < this.lost.length ? this.lost.filter(name => !s.flags.includes(name)).map(name => on(this.brother(name)!, 1, 'flag')) : [on(s.father, 2.2, 'friend')]
      case 'river': return [on(BOAT, 1.6, 'boat')]
      default: return []
    }
  }

  // Playing -------------------------------------------------------------------

  protected play(input: Input, dt: number): void {
    const s = this.state
    s.played += dt
    s.after = s.after && s.after + dt
    s.talk -= dt
    if (s.talk <= 0 && s.script.length) { const next = s.script.shift()!; this.say(next); s.talk = LASTS[next] }
    if (this.asks) {
      if (input.choose === undefined) return
      this.answer(input.choose === 0 ? 'promise' : 'try')
    }
    // The prompt first: it must do what it promises, before anybody strikes.
    if (input.act && this.action) { this.act(this.action); input = { ...input, act: false, hold: false } }
    // Whoever runs away after the last fight still has to get out of sight.
    if (s.scene === 'soldiers' || s.scene === 'field') this.stepLeading(input, dt)
    else {
      stepPlayer(s.player, { ...input, down: false }, dt, GROWN, this.world)
      this.stepOwn(dt)
    }
    switch (s.scene) {
      case 'wagon': this.stepWagon(); break
      case 'leaves': this.stepLeaves(dt); break
      case 'soldiers': this.stepSoldiers(dt); break
      case 'flags': this.stepFlags(); break
      case 'field': this.stepField(dt); break
      case 'father': this.stepFather(dt); break
      case 'river': this.stepRiver(); break
    }
  }

  private stepLeading(input: Input, dt: number) {
    const s = this.state, { battle } = s, open = battle.bands.filter(b => b.mode === 'open').map(b => b.name), before = battle.fight.men.filter(m => open.includes(m.band) && m.mode === 'flee').length
    for (const moment of stepBattle(battle, s.player, input, GROWN, this.world, dt)) {
      this.happen(moment)
      if (moment === 'down' && !this.unheard) this.goDark(dt)
      if (moment === 'breaks' && battle.order === 'stay') this.sayOnce('man.side')
    }
    if (battle.order === 'follow' && battle.fight.men.filter(m => open.includes(m.band) && m.mode === 'flee').length > before) s.learnt = true
  }

  /** His men when there is nobody to fight: each of them goes where he belongs in this scene. */
  private stepOwn(dt: number) {
    const s = this.state, men = ownMen(s.battle)
    men.forEach((m, i) => { const { x, z, faces } = this.postOf(i); if (walk(m, { x, z }, distance(m.x, m.z, x, z) > 6 ? 4.6 : 2.2, dt)) m.heading = faces; pushOut(m, 0.3, this.world.obstacles) })
    // Canda comes down the road with them.
    if (s.scene === 'wagon') walk(s.canda, { x: Math.min(s.player.x - BEHIND_HIM - 1, -70), z: 13.4 }, 4.2, dt)
    if (s.scene === 'leaves') walk(s.canda, CANDA_WATCHES, 2.2, dt)
  }

  private postOf(i: number): Point & { faces: number } {
    const { scene, player: p } = this.state, row = Math.floor(i / 4), side = (i % 4) - 1.5
    const round = (at: Point, ring: number, seats: number, seat: number) => { const a = (seat / seats) * Math.PI * 2 + 0.5; return { x: at.x + Math.sin(a) * ring, z: at.z + Math.cos(a) * ring, faces: a + Math.PI } }
    switch (scene) {
      // They come down the road with him, and stop well before the wagon.
      case 'wagon': return { x: Math.min(p.x - BEHIND_HIM, -71) - row * 1.7, z: 10 + side * 1.6, faces: 1.8 }
      case 'leaves': return round(GROUPS[i % 4]!, 1.7, 3, row)
      case 'flags': { const { x, z, heading } = seatInCamp(i); return { x, z, faces: heading } }
      case 'field': case 'father': return { x: 13 + side * 1.6, z: 13 + row * 1.7, faces: 2.9 }
      case 'river': return { x: 88 + side * 1.6, z: -6 - row * 1.7, faces: 1.6 }
      default: return { x: STAND.x - 3 - row * 1.7, z: STAND.z + side * 1.6, faces: Math.PI / 2 }
    }
  }

  // Scenes --------------------------------------------------------------------

  private enter(scene: LeavesScene) {
    const s = this.state, { battle } = s, { fight } = battle
    this.startScene(scene)
    Object.assign(s, { said: [], after: 0, script: [], talk: 0 })
    if (scene !== 'wagon' && scene !== 'leaves' && scene !== 'epilogue') this.emit({ type: 'blink' })
    Object.assign(battle, { bands: [], order: 'follow' })
    Object.assign(fight, { men: [], sword: false, bow: false })
    for (const m of battle.own) m.foe = null
    steady(fight)
    switch (scene) {
      case 'wagon': break
      case 'leaves': this.tell('pali.rice', 'aba.many', 'pali.share'); break
      case 'soldiers':
        this.put(STAND, SOLDIERS.first)
        this.arm()
        Object.assign(s, { part: 'first', learnt: false, waves: 0, canda: standing({ x: STAND.x - 1.5, z: STAND.z + 4 }, Math.PI / 2) })
        this.comeFirst()
        this.say('canda.soldiers', 'canda.stay')
        break
      case 'flags':
        this.put({ x: PALI_DRAWS.x + 4, z: PALI_DRAWS.z - 7 }, PALI_DRAWS)
        Object.assign(s, { pali: standing(PALI_DRAWS, 0), canda: standing(CANDA_SITS, 0) })
        rested(battle, 0, () => sent(0))
        this.settle()
        break
      case 'field':
        this.put(FIELD_STAND, { x: 48, z: 0 })
        // Every game is played at another speed, so the brothers come in another order each time.
        fight.seed = (fight.seed + Math.floor(s.played * 977)) | 0
        rested(battle, AT_LEAST, sent)
        this.arm()
        Object.assign(s, { brothers: inAnyOrder(fight), hunt: newHunt(), pali: standing({ x: WAGON_LATER.x + 2.4, z: WAGON_LATER.z + 1 }, Math.PI / 2), canda: standing(CANDA_FIELD, Math.PI / 2) })
        this.say('pali.there', 'canda.far')
        break
      case 'father':
        this.put({ x: 17, z: 3 }, FATHER)
        Object.assign(s, { flags: [], done: false, father: standing(FATHER_COMES, 0), canda: standing({ x: 20, z: 12 }, 2.9), pali: standing({ x: WAGON_LATER.x + 3, z: WAGON_LATER.z - 2 }, 2) })
        for (const b of s.brothers) if (b.at === 'saved') { const to = plantedAt(b.name); Object.assign(b, { x: to.x + 1.1, z: to.z + 0.3, moving: false, heading: Math.PI / 2 }) }
        this.settle()
        break
      case 'river':
        this.put(SHORE_START, BOAT)
        Object.assign(s, { met: false, pali: standing(PALI_SHORE, Math.PI / 2), canda: standing({ x: 86, z: 9 }, 1.3) })
        this.settle()
        break
      case 'epilogue': break
    }
    if (scene !== 'epilogue') this.mark()
  }

  private put({ x, z }: Point, towards: Point) {
    Object.assign(this.state.player, { x, z, y: heightAt(x, z), vx: 0, vz: 0, heading: Math.atan2(towards.x - x, towards.z - z), place: 'land', breath: 1, gasping: false })
  }

  private arm() {
    const { battle, player: p } = this.state
    Object.assign(battle.fight, { sword: true, bow: true })
    ownMen(battle).forEach((m, i) => Object.assign(m, { x: p.x - 2.5 - Math.floor(i / 4) * 1.5, z: p.z + ((i % 4) - 1.5) * 1.5, heading: p.heading, moving: false }))
    Object.assign(battle.line, { x: p.x, z: p.z, heading: p.heading, time: 0 })
  }

  /** His men are where they belong from the first moment on. */
  private settle() { ownMen(this.state.battle).forEach((m, i) => { const { x, z, faces } = this.postOf(i); Object.assign(m, { x, z, heading: faces, moving: false }) }) }

  private act(action: Action) {
    const s = this.state
    switch (action.kind) {
      case 'name':
        s.named = true
        this.happen('name')
        this.tell('aba.hunted', 'pali.name', 'aba.hungry', 'pali.asks')
        break
      case 'leaf': s.picked[action.leaf] = true; this.happen('leaf'); break
      case 'give': s.given = true; this.happen('give'); break
      case 'feed':
        s.fed[action.group] = true
        s.last = action.group
        this.happen('feed')
        if (s.fed.filter(Boolean).length === 2) this.say('man.eats')
        if (s.fed.every(Boolean)) { Object.assign(s, { gold: 0, script: [], talk: 0 }); this.emit({ type: 'quiet' }) }
        break
      case 'canda': s.warned = true; this.tell('canda.tomorrow', 'canda.stranger', 'canda.first'); break
      case 'gold': s.leaf = true; this.happen('leaf'); this.tell('aba.leaf'); break
      case 'sleep': this.happen('sleep'); this.enter('field'); break
      case 'cousin': this.sayOnce('aba.cousin'); this.save(action.brother); break
      case 'flag': s.flags.push(action.brother); this.happen('flag'); break
      case 'flags': case 'sword':
        s.done = true
        this.happen('flags')
        if (action.kind === 'sword') this.tell('aba.sword', 'siva.all')
        else this.tell('siva.flags', ...(this.lost.length === BROTHERS.length ? ['siva.nobody' as const] : []))
        this.tell('siva.goes')
        break
      case 'boat': this.happen('boat'); this.enter('epilogue'); break
    }
  }

  private stepWagon() {
    const s = this.state, d = distance(s.player.x, s.player.z, PALI.x, PALI.z)
    if (d < 27) this.tellOnce('reaper.run')
    if (d < 15) this.tellOnce('pali.stays')
    if (s.named && this.silence > REST.wagon) this.enter('leaves')
  }

  private stepLeaves(dt: number) {
    const s = this.state, p = s.player
    if (s.word) { if (this.silence > REST.answer) this.enter('soldiers'); return }
    if (s.gold === null) return
    const before = s.gold
    s.gold += dt
    for (const at of TURNS) if (before < at && s.gold >= at) this.happen('gold')
    if (s.gold < GOLD_SECONDS) return
    this.tellOnce('man.sun')
    // She comes to him.
    if (s.gold > GOLD_SECONDS + 3 && distance(s.pali.x, s.pali.z, p.x, p.z) > 2) { walk(s.pali, p, 2.2, dt); pushOut(s.pali, 0.3, this.world.obstacles) }
    else s.pali.moving = false
    if (s.gold > GOLD_SECONDS + 4) { this.tellOnce('pali.come'); this.tellOnce('pali.promise') }
  }

  private answer(word: Word) {
    const s = this.state
    s.word = word
    this.happen('word')
    this.tell('pali.heard')
  }

  // Her father's soldiers -------------------------------------------------------

  private come(name: string, at: Point, waits = false) {
    const { battle, player } = this.state, heading = Math.atan2(player.x - at.x, player.z - at.z)
    join(battle, { ...newBand(name, at, heading), waits }, [newFighter(at, heading, name, 'sword', 'leader'), ...Array.from({ length: 3 }, (_, i) => newFighter(at, heading, name, i % 2 ? 'sword' : 'spear'))])
  }

  private comeFirst() { const s = this.state; s.waves++; this.come(`first${s.waves}`, SOLDIERS.first, s.waves === 1) }

  private stepSoldiers(dt: number) {
    const s = this.state, { battle } = s, open = battle.bands.some(b => b.mode === 'open')
    if (s.part === 'won') { if (this.silence > REST.won) this.enter('flags'); return }
    if (open && !s.learnt) this.sayOnce('canda.follow')
    if (s.part === 'first') {
      const [band] = battle.bands
      if (battle.order === 'stay' || s.time > WAITS) band!.waits = false
      // Nobody is stuck here. If he does not find out how it is done, Canda drives them away.
      if (s.time > LESSON + 20) for (const b of battle.bands) scatter(battle.fight, b.name)
      if (isBattle(battle)) { s.after = 0; return }
      if (!s.after) { s.after = 0.001; if (!s.learnt && s.time < LESSON) this.sayOnce('canda.again') }
      if (s.after < 3) return
      if (!s.learnt && s.time < LESSON) { s.after = 0; this.comeFirst(); return }
      Object.assign(s, { part: 'both', after: 0.001 })
      this.come('east', SOLDIERS.east)
      this.come('north', SOLDIERS.north)
      this.say('canda.two')
      return
    }
    walk(s.canda, { x: -60, z: 8 }, 4.4, dt)
    if (s.after > CANDA_COMES && isBattle(battle)) {
      Object.assign(s.canda, standing(STAND_BACK, Math.PI / 2))
      for (const b of battle.bands) scatter(battle.fight, b.name)
      this.say('canda.back')
    } else if (isBattle(battle)) return
    s.part = 'won'
    this.tell('man.won')
  }

  // Five flags ------------------------------------------------------------------

  private stepFlags() {
    const s = this.state, p = s.player
    if (s.time > 1) this.tellOnce('pali.flags')
    DRAWINGS.forEach((at, i) => {
      const name = BROTHERS[i]!
      // She tells him about one flag after the other.
      if (s.looked.includes(name) || distance(p.x, p.z, at.x, at.z) > 1.25 || this.silence < 0) return
      s.looked.push(name)
      this.happen('drawing')
      this.tell(`pali.${name}`)
    })
  }

  // The red field -----------------------------------------------------------------

  private stepField(dt: number) {
    const s = this.state, { battle } = s, { men } = battle.fight
    // Those who have given up go to the wagon. Their flags are planted beside it.
    for (const b of s.brothers) if (b.at === 'saved') { const to = plantedAt(b.name); walk(b, { x: to.x + 1.1, z: to.z + 0.3 }, 3.4, dt) }
    if (!this.brothersLeft) { s.canda.moving = false; if (this.silence > REST.field) this.enter('father'); return }

    if (bring(battle, s.brothers, s.time).length) this.happen('comes')
    for (const b of s.brothers) {
      if (b.at !== 'field') continue
      const { x, z, heading, moving, mode } = leaderOf(battle, b.name)!
      Object.assign(b, { x, z, heading, moving })
      if (mode === 'yield') this.save(b.name)
    }
    const { chose, reached, lost } = stepCanda(s.hunt, s.canda, battle, s.brothers, s.player, dt)
    if (chose) this.happen('chosen')
    if (reached) { this.happen('iron'); this.sayOnce('man.canda') }
    if (lost) { this.happen('lost'); this.emit({ type: 'quiet' }) }
    if (battle.bands.some(b => b.mode === 'open') && men.length) this.sayOnce('man.held')
    if (!this.brothersLeft) s.talk = 0
  }

  private save(name: Brother) {
    const s = this.state
    leaves(s.battle, this.brother(name)!, 'saved')
    this.happen('saved')
    this.say(`${name}.yields`)
    if (!this.brothersLeft) s.talk = YIELDS
  }

  // The father and the river --------------------------------------------------------

  private stepFather(dt: number) {
    const s = this.state
    if (s.time > 1) this.tellOnce('siva.sons')
    if (!s.done || this.silence < 0) { if (walk(s.father, FATHER, 2.4, dt)) s.father.heading = Math.atan2(s.player.x - s.father.x, s.player.z - s.father.z); return }
    // He goes home with the sons who are left.
    walk(s.father, FATHER_COMES, 1.8, dt)
    s.brothers.filter(b => b.at === 'saved').forEach((b, i) => walk(b, { x: s.father.x - 1.4 + 0.9 * (i % 2), z: s.father.z + 1.8 + i * 1.1 }, 3.2, dt))
    if (this.silence > REST.father) this.enter('river')
  }

  private stepRiver() {
    const s = this.state
    if (s.met) return
    if (distance(s.player.x, s.player.z, s.pali.x, s.pali.z) > 6) return
    s.met = true
    s.talk = 0
    this.tell(...this.lastWords)
  }

  /** What Pali says depends on what he said, and on what he did. Sometimes she says nothing. */
  private get lastWords(): Told[] {
    const { lost } = this, promised = this.state.word === 'promise'
    if (!lost.length) return [promised ? 'pali.kept' : 'pali.more']
    if (lost.length === BROTHERS.length) return promised ? [] : ['pali.tonight']
    return [...lost.map(name => `pali.lost.${name}` as const), promised ? 'pali.broken' : 'pali.honest']
  }

  // Being knocked down ----------------------------------------------------------

  /** His men carry him back. The battle goes on meanwhile. */
  protected override recover() {
    const s = this.state, { battle } = s, field = s.scene === 'field', to = field ? FIELD_BACK : STAND_BACK
    s.caught = 0
    this.put(to, field ? { x: 48, z: 0 } : STAND)
    for (const moment of carryBack(battle, s.player, to, Math.PI / 2, this.world)) this.happen(moment)
    this.unheard = true
    steady(battle.fight)
    for (let left = CARRIED; left > 0 && this.leads; left -= 0.05) {
      s.time += 0.05
      this.play(noInput(), 0.05)
      battle.fight.footing = FOOTING
    }
    this.unheard = false
    steady(battle.fight)
    this.emit({ type: 'blink' })
    if (this.leads) this.say('aba.stands')
  }

  /** What happens while he is carried away is not heard, except who was lost and who was saved. */
  protected override happen(name: LeavesMoment) { if (!this.unheard || name === 'lost' || name === 'saved') super.happen(name) }

  protected sayAgain() { /* No scene of this chapter begins again. */ }

  /** People who talk with each other. Nobody interrupts them, and nothing goes on before they have finished. In a battle there is no time for that: see `say`. */
  private tell(...lines: Told[]) { this.state.script.push(...lines) }
  private tellOnce(id: Told) { if (!this.state.said.includes(id)) { this.state.said.push(id); this.tell(id) } }

  private sayOnce(id: LineId) {
    if (this.state.said.includes(id)) return
    this.state.said.push(id)
    this.say(id)
  }
}

const isLater = (scene: LeavesScene) => scene === 'field' || scene === 'father' || scene === 'river' || scene === 'epilogue'
/** Canda's new men have not eaten from the golden leaves. */
const hasEaten = (m: OwnMan) => !m.name.startsWith('sent')
const sent = (i: number) => newMan(`sent${i + 1}`, CANDA_FIELD)

const standing = ({ x, z }: Point, heading: number): Walker => ({ x, z, heading, moving: false })

/** Whoever has come from a village brings somebody with him. */
function menOf(helped: readonly Village[]): OwnMan[] {
  const friends = helped.flatMap(v => [newMan(HELPERS[v], START, 'spear', true), ...Array.from({ length: MEN_EACH_VILLAGE - 1 }, (_, i) => newMan(`${v}${i + 1}`, START))])
  const men = [...friends, ...Array.from({ length: MEN }, (_, i) => newMan(`man${i + 1}`, START, i % 3 ? 'spear' : 'sword'))]
  men.forEach((m, i) => { m.x = START.x - BEHIND_HIM - Math.floor(i / 4) * 1.7; m.z = 10 + ((i % 4) - 1.5) * 1.6; m.heading = Math.PI / 2 })
  return men
}

export function newState(helped: readonly Village[]): LeavesState {
  return {
    scene: 'prologue', time: 0, seen: 0, caught: 0, retries: 0,
    player: { ...START, y: heightAt(START.x, START.z), vx: 0, vz: 0, heading: Math.PI / 2, place: 'land', breath: 1, gasping: false },
    helped: [...helped], battle: newBattle(menOf(helped), 20), played: 0, after: 0,
    named: false, picked: LEAVES.map(() => false), given: false, fed: GROUPS.map(() => false), last: 0, gold: null, word: null,
    part: 'first', learnt: false, waves: 0, looked: [], warned: false, leaf: false, brothers: [], hunt: newHunt(), flags: [], done: false, met: false,
    pali: standing(PALI, -Math.PI / 2), canda: standing({ x: START.x - BEHIND_HIM - 1, z: 13.4 }, Math.PI / 2), father: standing(FATHER_COMES, 0), said: [], script: [], talk: 0,
  }
}

export const isLeavesState = (state: unknown) => isPlayable(state, newState([]))
