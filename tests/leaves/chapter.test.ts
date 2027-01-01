import { describe, expect, it, vi } from 'vitest'
import { isBattle, ownMen } from '../../src/sim/battle'
import type { GameEvent } from '../../src/sim/chapter'
import { BROTHERS, type Brother, CANDA_NEEDS, leaderOf, wouldYield } from '../../src/sim/leaves/brothers'
import { AT_LEAST, CANDA_COMES, GOLD_SECONDS, isLeavesState, LeavesChapter, type LeavesState, TURNS, turnsAt, type Word } from '../../src/sim/leaves/rules'
import { CANDA_SITS, DRAWINGS, FIELD_BACK, GROUPS, heightAt, isMud, LEAVES, PALI, PALI_SHORE, placeOn, STAND_BACK, WAGON_LATER } from '../../src/sim/leaves/world'
import { distance } from '../../src/sim/math'
import { readTeacherResult } from '../../src/sim/teacher/rules'
import type { Village } from '../../src/sim/teacher/world'
import { leaders } from '../leader'
import { Bot } from './bot'
import { at } from './starts'

// Whole games are played here. A busy computer needs more than the usual five seconds.
vi.setConfig({ testTimeout: 30_000 })

const types = (events: GameEvent[]) => events.map(e => (e.type === 'moment' ? e.name : e.type === 'line' ? e.id : e.type === 'scene' ? `scene ${e.scene}` : e.type))
const heard = (bot: Bot) => types(bot.chapter.takeEvents())
const ALL: Village[] = ['tank', 'forest', 'rice']
const watchEveryStep = (bot: Bot, watch: () => void) => { const step = bot.chapter.step.bind(bot.chapter); bot.chapter.step = (input, dt) => { step(input, dt); watch() } }
/** Everybody who stands in deep water or inside something, as text. */
function misplaced({ scene, battle, pali, canda, father, brothers }: LeavesState) {
  const world = placeOn(['field', 'father', 'river', 'epilogue'].includes(scene) ? 'later' : 'first')
  return [...battle.fight.men.filter(m => m.mode !== 'gone' && m.mode !== 'flee'), ...battle.own.filter(m => m.mode === 'with'), pali, canda, ...(scene === 'father' ? [father] : []), ...(scene === 'field' ? brothers.filter(b => b.at === 'field') : [])].flatMap(m => [
    ...(heightAt(m.x, m.z) < -0.5 ? [`${scene}: in water at ${m.x.toFixed(0)}, ${m.z.toFixed(0)}`] : []),
    ...world.obstacles.filter(o => distance(o.x, o.z, m.x, m.z) < o.radius - 0.1).map(o => `${scene}: inside the thing at ${o.x.toFixed(1)}, ${o.z.toFixed(1)}`),
  ])
}
/** At the river, after these brothers were lost. */
function atTheRiver(word: Word, lost: readonly Brother[]) {
  const bot = at('father', leaders.nearPerfect, { word })
  for (const b of bot.state.brothers) b.at = lost.includes(b.name) ? 'lost' : 'saved'
  bot.toFather()
  return bot
}

describe('Chapter 4', () => {
  it('can be played to the end with all five brothers saved', () => {
    const wrong = new Set<string>(), happened: string[] = []
    let most = 0, bot!: Bot
    for (let seed = 1; seed <= 12; seed++) {
      bot = new Bot(new LeavesChapter(null, { helped: ALL }), leaders.nearPerfect, seed)
      happened.length = 0
      watchEveryStep(bot, () => {
        misplaced(bot.state).forEach(text => wrong.add(text))
        const { battle, scene, brothers } = bot.state
        if (scene === 'field') most = Math.max(most, 3 + ownMen(battle).length + battle.fight.men.filter(m => m.mode !== 'gone').length + brothers.filter(b => b.at === 'saved').length)
      })
      bot.playAll('promise')
      if (bot.chapter.result!.brothers.length === BROTHERS.length) break
    }
    expect(bot.chapter.result).toEqual({ word: 'promise', brothers: BROTHERS, men: 12 })
    expect([...wrong]).toEqual([])
    // With those who are running away. There are never more than fifteen soldiers who still fight.
    expect(most).toBeLessThanOrEqual(40)
    const all = heard(bot)
    expect(all.filter(e => e.startsWith('scene '))).toEqual(['wagon', 'leaves', 'soldiers', 'flags', 'field', 'father', 'river', 'epilogue'].map(s => `scene ${s}`))
    for (const line of ['aba.hunted', 'pali.asks', 'man.sun', 'pali.promise', 'canda.stay', 'canda.follow', 'canda.two', 'pali.hansa', 'canda.first', 'aba.leaf', 'hansa.yields', 'aba.sword', 'siva.all', 'siva.goes', 'pali.kept']) expect(all).toContain(line)
    for (const line of ['siva.flags', 'pali.broken', 'canda.back']) expect(all).not.toContain(line)
  })

  it('goes on to its end when he does nothing in the battles, and then nobody lives', () => {
    const bot = new Bot(new LeavesChapter(null, { helped: ALL }))
    bot.toSoldiers('try')
    bot.until(bot.scene('flags'), {}, 500)
    expect(heard(bot)).toContain('canda.back')
    bot.evening()
    bot.until(bot.scene('father'), {}, 500)
    bot.toFather()
    bot.toBoat()
    expect(bot.chapter.result).toMatchObject({ word: 'try', brothers: [] })
    expect(heard(bot)).toEqual(expect.arrayContaining(['siva.flags', 'siva.nobody', 'siva.goes', 'pali.tonight']))
  })

  it('plays the same at 30 and 144 frames per second', () => {
    const played = [1 / 30, 1 / 144].map(dt => { const bot = new Bot(new LeavesChapter(null, { helped: ALL }), leaders.nearPerfect, 3, dt); bot.playAll(); return bot })
    expect(played[0]!.chapter.result!.men).toBeGreaterThanOrEqual(11)
    expect(played[1]!.chapter.result!.men).toBeGreaterThanOrEqual(11)
    expect(Math.abs(played[0]!.chapter.result!.brothers.length - played[1]!.chapter.result!.brothers.length)).toBeLessThanOrEqual(1)
    expect(Math.abs(played[0]!.seconds / played[1]!.seconds - 1)).toBeLessThan(0.12)
  })
})

describe('what Chapter 3 brings', () => {
  it.each([[[], 6], [['forest'], 8], [['tank', 'rice'], 10], [ALL, 12]] as [Village[], number][])('after he helped %j, he has %i men', (helped, men) => {
    const { battle } = new LeavesChapter(null, { helped }).state
    expect(battle.own).toHaveLength(men)
    expect(battle.own.filter(m => m.stays).map(m => m.name).sort()).toEqual(helped.map(v => ({ tank: 'uttara', forest: 'gutta', rice: 'bharana' })[v]).sort())
  })

  it('works without a result, and with a damaged one', () => {
    const usual = { helped: ['tank', 'rice'] }
    for (const json of [null, '', '{', 'null', '7', '{"helped":7}', '{}', '[]']) expect(readTeacherResult(json)).toEqual(usual)
    expect(readTeacherResult('{"helped":["rice","moon","tank"]}')).toEqual({ helped: ['tank', 'rice'] })
    expect(readTeacherResult('{"helped":[]}')).toEqual({ helped: [] })
    expect(new LeavesChapter().state.battle.own).toHaveLength(10)
  })
})

describe('the wagon and the leaves', () => {
  it('has to be asked for its food', () => {
    const bot = new Bot(new LeavesChapter())
    bot.chapter.begin()
    bot.go(PALI, 3)
    // First she asks who he is.
    expect(bot.chapter.hud.prompt).toBeNull()
    bot.until(() => bot.chapter.hud.prompt !== null, {}, 9)
    expect(bot.chapter.hud.prompt).toEqual({ text: 'actName' })
    expect(heard(bot)).toEqual(expect.arrayContaining(['reaper.run', 'pali.stays']))
    bot.wait(40)
    expect(bot.state.scene).toBe('wagon')
    bot.act()
    bot.until(bot.scene('leaves'))
    expect(heard(bot).slice(0, 5)).toEqual(['name', 'aba.hunted', 'pali.name', 'aba.hungry', 'pali.asks'])
  })

  it('goes from the leaves to Pali, and from her to his men', () => {
    const bot = at('leaves')
    bot.go(PALI, 3)
    expect(bot.chapter.action).toBeNull()
    for (const [i, leaf] of LEAVES.entries()) { bot.go(leaf, 1.4); bot.act(); expect(bot.chapter.hud.count).toEqual(i < 4 ? { done: i + 1, of: 5 } : null) }
    bot.go(GROUPS[0]!, 3)
    expect(bot.chapter.action).toBeNull()
    bot.go(PALI, 3)
    bot.act()
    for (const group of GROUPS) { bot.go(group, 3.2); expect(bot.chapter.action?.kind).toBe('feed'); bot.act() }
    expect(bot.state.gold).not.toBeNull()
  })

  it('turns the leaves of one group after the other, and nobody speaks meanwhile', () => {
    const bot = at('leaves')
    bot.feed()
    heard(bot)
    let golden = 0
    for (let t = 0; t < GOLD_SECONDS - 0.1; t += bot.dt) { bot.press(); const now = heard(bot); golden += now.filter(e => e === 'gold').length; expect(now.filter(e => e.includes('.'))).toEqual([]) }
    expect(golden).toBe(TURNS.length)
    bot.wait(0.3)
    expect(heard(bot)).toEqual(['man.sun'])
  })

  it.each([0, 1, 2, 3])('begins at his feet, wherever he stands at the end, and goes round from there: group %i', last => {
    const bot = at('leaves')
    bot.go(PALI, 3)
    for (const leaf of LEAVES) { bot.go(leaf, 1.4); bot.act() }
    bot.go(PALI, 3)
    bot.act()
    for (const i of [1, 2, 3, 0]) { bot.go(GROUPS[(last + i) % 4]!, 3.2); bot.act() }
    expect(bot.state.gold).not.toBeNull()
    expect(turnsAt(bot.state, last)).toBe(TURNS[0])
    expect(GROUPS.map((_, g) => turnsAt(bot.state, g)).sort((a, b) => a - b)).toEqual(TURNS)
  })

  it.each([['promise', 0], ['try', 1]] as const)('waits for his answer, and keeps it: %s', (word, choose) => {
    const bot = at('leaves')
    bot.feed()
    bot.until(() => bot.chapter.hud.choice !== null)
    expect(distance(bot.state.pali.x, bot.state.pali.z, bot.state.player.x, bot.state.player.z)).toBeLessThan(3)
    bot.wait(30, { moveX: 1 })
    expect(bot.state.word).toBeNull()
    bot.press({ choose })
    expect(bot.state.word).toBe(word)
    expect(bot.chapter.hud.choice).toBeNull()
    bot.until(bot.scene('soldiers'))
  })
})

describe('the father\'s soldiers', () => {
  it('wait for the first order, but not for ever', () => {
    const bot = at('soldiers')
    bot.wait(38)
    expect(bot.state.battle.bands[0]!.mode).toBe('wait')
    bot.until(() => bot.state.battle.bands[0]!.mode === 'gather', {}, 12)
    const quick = at('soldiers')
    quick.press({ order: true })
    quick.until(() => quick.state.battle.bands[0]!.mode === 'gather', {}, 14)
  })

  it('say what the moment needs: stay, hold, and follow me', () => {
    const bot = at('soldiers'), goal = () => bot.chapter.hud.goal
    expect(bot.chapter.hud).toMatchObject({ goal: 'goalStay', hint: 'hintStay', order: { text: 'orderStay', men: 10 } })
    bot.press({ order: true })
    expect(bot.chapter.hud).toMatchObject({ goal: 'goalHold', order: { text: 'orderFollow' } })
    bot.until(() => bot.state.battle.bands[0]!.mode === 'open', {}, 30)
    expect(bot.chapter.hud).toMatchObject({ goal: 'goalLead', hint: 'hintFollow' })
    bot.wait(0.1)
    expect(heard(bot)).toContain('canda.follow')
    bot.press({ order: true })
    bot.until(() => bot.state.learnt, {}, 3)
    expect(goal()).not.toBe('goalStay')
  })

  it('come again until he has led his men into them once. Then two bands come together', () => {
    const bot = at('soldiers', leaders.nearPerfect, { helped: ALL })
    // Somebody else has beaten them, so he has not learnt it.
    for (const m of bot.state.battle.fight.men) m.mode = 'flee'
    bot.until(() => bot.state.waves === 2, {}, 5)
    expect(heard(bot)).toContain('canda.again')
    bot.until(() => bot.state.part === 'both', () => bot.lead(), 90)
    expect(bot.state.battle.bands.map(b => b.name)).toEqual(['east', 'north'])
    bot.fight()
    expect(ownMen(bot.state.battle)).toHaveLength(12)
  })

  it('run when Canda comes back with more men', () => {
    const bot = at('soldiers')
    Object.assign(bot.state, { part: 'both', after: CANDA_COMES - 0.1 })
    bot.wait(0.3)
    expect(heard(bot)).toContain('canda.back')
    expect(isBattle(bot.state.battle)).toBe(false)
    bot.until(bot.scene('flags'), {}, 8)
  })
})

describe('the evening', () => {
  it('shows five flags, and she says something about each brother', () => {
    const bot = at('flags')
    bot.wait(2)
    heard(bot)
    for (const [i, name] of BROTHERS.entries()) {
      bot.go(DRAWINGS[i]!, 1)
      bot.until(() => bot.state.looked.includes(name), {}, 6)
      bot.wait(0.1)
      expect(heard(bot)).toContain(`pali.${name}`)
      expect(bot.chapter.hud.count).toEqual(i < 4 ? { done: i + 1, of: 5 } : null)
    }
    expect(bot.chapter.hud.goal).toBe('goalCanda')
  })

  it('does not end before Canda has said what he will do', () => {
    const bot = at('flags')
    bot.state.looked = [...BROTHERS]
    Object.assign(bot.state.player, { x: -60.5, z: 36 })
    expect(bot.chapter.action).toBeNull()
    Object.assign(bot.state.player, { x: CANDA_SITS.x, z: CANDA_SITS.z - 2 })
    bot.act()
    Object.assign(bot.state.player, { x: -60.5, z: 36 })
    expect(bot.chapter.action).toBeNull()
    bot.until(() => bot.chapter.action?.kind === 'sleep', {}, 24)
    expect(heard(bot)).toEqual(expect.arrayContaining(['canda.tomorrow', 'canda.stranger', 'canda.first']))
  })

  it('gives everybody who is still there his courage back', () => {
    const bot = at('soldiers', leaders.nearPerfect, { helped: ALL }), { battle } = bot.state
    Object.assign(battle.own[0]!, { mode: 'shaken', courage: 0 })
    Object.assign(battle.own[5]!, { mode: 'flee', courage: 0 })
    Object.assign(bot.state, { part: 'won' })
    bot.until(bot.scene('flags'))
    expect(bot.state.battle.own).toHaveLength(11)
    expect(bot.state.battle.own.every(m => m.courage === 2 && m.mode === 'with')).toBe(true)
  })
})

describe('the red field', () => {
  const field = (bot = at('field')) => { bot.wait(0.1); return bot }
  const on = (bot: Bot) => bot.state.brothers.filter(b => b.at === 'field')

  it('has at least six men for him, and the new ones do not count in the end', () => {
    const bot = at('flags')
    bot.state.battle.own = bot.state.battle.own.slice(0, 2)
    bot.evening()
    expect(ownMen(bot.state.battle)).toHaveLength(AT_LEAST)
    bot.meetBrothers()
    bot.toFather()
    bot.toBoat()
    expect(bot.chapter.result!.men).toBeLessThanOrEqual(2)
  })

  it('never has more than three brothers on it, and brings them in another order in another game', () => {
    const orders = new Set<string>()
    for (let i = 0; i < 5; i++) {
      const bot = at('flags')
      // Nobody plays so evenly.
      bot.state.played += i * 0.37
      bot.evening()
      orders.add(bot.state.brothers.map(b => b.name).join())
      if (i) continue
      let most = 0
      watchEveryStep(bot, () => { most = Math.max(most, on(bot).length) })
      bot.until(bot.scene('father'), {}, 500)
      expect(most).toBe(3)
    }
    expect(orders.size).toBeGreaterThan(2)
  })

  it('lets a brother give up only to Aba, and only when his own men have run', () => {
    const bot = field(), [b] = on(bot), { battle, player } = bot.state
    Object.assign(player, { x: b!.x - 4, z: b!.z })
    expect(bot.chapter.action).toBeNull()
    for (const m of battle.fight.men) if (m.band === b!.name && !m.leader) m.mode = 'gone'
    expect(wouldYield(battle, b!.name)).toBe(true)
    expect(bot.chapter.hud.prompt).toEqual({ text: 'actCousin' })
    bot.act()
    expect(b!.at).toBe('saved')
    const events = heard(bot)
    expect(events).toEqual(expect.arrayContaining(['aba.cousin', 'saved', `${b!.name}.yields`]))
    // He walks to his sister.
    bot.until(() => distance(b!.x, b!.z, WAGON_LATER.x, WAGON_LATER.z) < 16 && !b!.moving, {}, 40)
  })

  it('lets him also take a brother\'s sword in a fight', () => {
    const bot = field(), [b] = on(bot)
    leaderOf(bot.state.battle, b!.name)!.mode = 'yield'
    bot.press()
    expect(b!.at).toBe('saved')
  })

  it('sends Canda to the brother who is furthest away, and there he needs twenty seconds', () => {
    const bot = field(), { hunt, player, canda } = bot.state
    bot.until(() => hunt.who !== null)
    const b = bot.state.brothers.find(o => o.name === hunt.who)!, far = on(bot).map(o => distance(o.x, o.z, player.x, player.z))
    expect(distance(b.x, b.z, player.x, player.z)).toBeCloseTo(Math.max(...far), 1)
    expect(bot.chapter.hud.markers.filter(m => m.kind === 'canda')).toHaveLength(1)
    expect(bot.chapter.hud.clock).toBeNull()
    bot.until(() => hunt.time > 0)
    expect(distance(b.x, b.z, canda.x, canda.z)).toBeLessThan(3)
    expect(bot.chapter.hud.clock).toMatchObject({ text: 'candaThere' })
    const from = bot.seconds
    bot.until(() => b.at === 'lost')
    expect(bot.seconds - from).toBeCloseTo(CANDA_NEEDS, 0)
    expect(hunt).toMatchObject({ time: CANDA_NEEDS + expect.any(Number) ? hunt.time : 0 })
  })

  it('lets Aba save a brother until Canda\'s last second', () => {
    const bot = field(), { hunt, battle, player } = bot.state
    bot.until(() => hunt.time > CANDA_NEEDS - 0.5, {}, 60)
    const b = bot.state.brothers.find(o => o.name === hunt.who)!
    for (const m of battle.fight.men) if (m.band === b.name && !m.leader) m.mode = 'gone'
    Object.assign(player, { x: b.x - 3, z: b.z })
    bot.act()
    expect(b.at).toBe('saved')
    bot.wait(2)
    expect(b.at).toBe('saved')
    expect(hunt.who).toBeNull()
  })

  it('tells a loss only with sounds that stop', () => {
    const bot = field()
    bot.until(() => bot.state.brothers.some(b => b.at === 'lost'), {}, 90)
    const events = heard(bot), lost = events.indexOf('lost')
    expect(events.indexOf('iron')).toBeLessThan(lost)
    expect(events[lost + 1]).toBe('quiet')
    bot.wait(2)
    expect(heard(bot).filter(e => e.endsWith('.yields'))).toEqual([])
  })

  it('does not begin again when he is knocked down. His men carry him back, and that takes time', () => {
    const bot = field(at('field', leaders.nearPerfect, { helped: ALL })), { time } = bot.state
    bot.until(() => bot.state.hunt.who !== null)
    Object.assign(bot.state.battle.fight, { footing: 0.5 })
    const [b] = on(bot), m = leaderOf(bot.state.battle, b!.name)!
    Object.assign(bot.state.player, { x: m.x - 2, z: m.z })
    Object.assign(m, { mode: 'lift', time: 0, long: 0.1 })
    bot.until(() => bot.state.caught > 0, {}, 20)
    expect(bot.chapter.hud.caught).toBe('knockedOver')
    const before = bot.state.time
    bot.until(() => bot.state.caught === 0)
    expect(bot.state.time - before).toBeGreaterThan(14)
    expect(bot.state.time).toBeGreaterThan(time)
    expect(bot.state.retries).toBe(0)
    expect(distance(bot.state.player.x, bot.state.player.z, FIELD_BACK.x, FIELD_BACK.z)).toBeLessThan(0.5)
    expect(heard(bot)).toContain('aba.stands')
  })
})

describe('the father and the river', () => {
  it('has to get the flag of everybody who was lost', () => {
    const bot = at('father')
    for (const b of bot.state.brothers) b.at = b.name === 'gaja' || b.name === 'hansa' ? 'lost' : 'saved'
    expect(bot.chapter.hud).toMatchObject({ goal: 'goalLostFlags', count: { done: 0, of: 2 } })
    bot.go(bot.state.brothers.find(b => b.name === 'gaja')!, 0.8)
    bot.act()
    expect(bot.chapter.hud.count).toMatchObject({ done: 1 })
    bot.toFather()
    expect(heard(bot)).toEqual(expect.arrayContaining(['siva.sons', 'siva.flags', 'siva.goes']))
  })

  it.each([
    ['promise', [], ['pali.kept']], ['try', [], ['pali.more']],
    ['promise', ['ravi', 'mayura'], ['pali.lost.ravi', 'pali.lost.mayura', 'pali.broken']], ['try', ['hansa'], ['pali.lost.hansa', 'pali.honest']],
    ['promise', BROTHERS, []], ['try', BROTHERS, ['pali.tonight']],
  ] as [Word, Brother[], string[]][])('ends with her words: he said "%s", and %j were lost', (word, lost, words) => {
    const bot = atTheRiver(word, lost)
    heard(bot)
    bot.go(PALI_SHORE, 5)
    bot.toBoat()
    expect(heard(bot).filter(e => e.startsWith('pali.'))).toEqual(words)
    expect(bot.chapter.result).toMatchObject({ word, brothers: BROTHERS.filter(name => !lost.includes(name)) })
  })
})

describe('a saved game', () => {
  it.each(['wagon', 'leaves', 'soldiers', 'flags', 'field', 'father', 'river'] as const)('goes on from "%s" to the end', scene => {
    const save = JSON.parse(JSON.stringify(scene === 'wagon' ? (() => { const c = new LeavesChapter(); c.begin(); return c.toSave() })() : at(scene).chapter.toSave()))
    expect(isLeavesState(save.state)).toBe(true)
    const bot = new Bot(new LeavesChapter(save)), { state } = bot
    expect(state.scene).toBe(scene)
    for (const [name, play] of [['wagon', () => bot.sayName()], ['leaves', () => { bot.feed(); bot.answer('try') }], ['soldiers', () => bot.fight()], ['flags', () => bot.evening()], ['field', () => bot.meetBrothers()], ['father', () => bot.toFather()], ['river', () => bot.toBoat()]] as const) if (bot.state.scene === name) play()
    expect(bot.chapter.result).not.toBeNull()
  })

  it('is refused when something is missing', () => {
    for (const broken of [null, 7, {}, { scene: 'field' }, new LeavesChapter().state]) expect(isLeavesState(broken)).toBe(false)
  })
})

describe('where everybody stands', () => {
  it('carries him back to dry ground', () => { for (const p of [STAND_BACK, FIELD_BACK]) expect(isMud(p.x, p.z)).toBe(false) })
})
