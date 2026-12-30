import { describe, expect, it, vi } from 'vitest'
import { DATTAS_TUNE } from '../../src/audio/tunes'
import type { GameEvent, Save } from '../../src/sim/chapter'
import { isFighting, isOn } from '../../src/sim/fight'
import { distance } from '../../src/sim/math'
import { DAY, dayOf, friendAtFire, isTeacherState, readPast, SHORTER_DAY, TeacherChapter, type TeacherState, TUNE_SECONDS } from '../../src/sim/teacher/rules'
import { FOOT, heightAt, inTallGrass, SPEAKERS, STONES, teacherWorld, type Village, VILLAGES, WAKES } from '../../src/sim/teacher/world'
import { DT } from '../player-bot'
import { Bot, players } from './bot'
import { atTheGate, atTheMountain, onTheRoad, past, start, type Told } from './starts'

// Whole games are played here. A busy computer needs more than the usual five seconds.
vi.setConfig({ testTimeout: 30_000 })

const types = (events: GameEvent[]) => events.map(e => (e.type === 'moment' ? e.name : e.type === 'line' ? e.id : e.type === 'scene' ? `scene ${e.scene}` : e.type))
const heard = (bot: Bot) => types(bot.chapter.takeEvents())
/** Everybody who stands in deep water or inside something, as text. */
const misplaced = ({ fight: { men, friends }, chuti, canda }: TeacherState) => [...men.filter(m => m.mode !== 'gone' && m.mode !== 'flee'), ...friends, chuti, canda].flatMap(m => [
  ...(heightAt(m.x, m.z) < -0.5 ? [`in water at ${m.x.toFixed(0)}, ${m.z.toFixed(0)}`] : []),
  ...teacherWorld.obstacles.filter(o => distance(o.x, o.z, m.x, m.z) < o.radius + 0.1).map(o => `inside the thing at ${o.x.toFixed(1)}, ${o.z.toFixed(1)}`),
])
const watchEveryStep = (bot: Bot, watch: () => void) => { const step = bot.chapter.step.bind(bot.chapter); bot.chapter.step = (input, dt) => { step(input, dt); watch() } }

describe('Chapter 3', () => {
  it.each([['feet', DAY], ['everything', SHORTER_DAY]] as const)('can be played to the end with all three villages, after "%s", in %i seconds of daylight', (told, day) => {
    const bot = start(told)
    expect(dayOf(bot.state)).toBe(day)
    const wrong = new Set<string>()
    let most = 0
    watchEveryStep(bot, () => {
      misplaced(bot.state).forEach(text => wrong.add(text))
      const { player: p, fight, scene } = bot.state
      if (scene === 'road' || scene === 'mountain') most = Math.max(most, 1 + [...fight.men.filter(m => m.mode !== 'gone'), ...fight.friends].filter(m => distance(m.x, m.z, p.x, p.z) < 45).length)
    })
    bot.playAll(VILLAGES)
    expect(bot.chapter.result).toEqual({ helped: ['tank', 'forest', 'rice'] })
    expect([...wrong]).toEqual([])
    expect(most).toBeLessThanOrEqual(14)

    const happened = heard(bot)
    expect(happened.filter(e => e.startsWith('scene '))).toEqual(['name', 'sword', 'bow', 'road', 'mountain', 'fires', 'epilogue'].map(s => `scene ${s}`))
    for (const line of ['aba.name', 'canda.won', 'pandula.leaves', 'uttara.thanks', 'gutta.thanks', 'chuti.father', 'bharana.thanks', 'uttara.here', 'aba.all', 'sumana.fire', 'canda.fires', 'aba.tune']) expect(happened).toContain(line)
    expect(happened).toContain(told === 'feet' ? 'captain.boy' : 'captain.house')
    expect(happened).not.toContain(told === 'feet' ? 'captain.house' : 'captain.boy')
  })

  it('goes on to its end when he helps nobody', () => {
    const bot = start('everything', players.careful)
    bot.playAll([])
    expect(bot.chapter.result).toEqual({ helped: [] })
    expect(heard(bot)).toContain('canda.alone')
  })

  it('lets a very good player help the villages in any order', () => {
    for (const [a, b, c] of [['tank', 'rice', 'forest'], ['rice', 'tank', 'forest'], ['rice', 'forest', 'tank'], ['forest', 'tank', 'rice'], ['forest', 'rice', 'tank']] as const) {
      const bot = onTheRoad('everything', players.nearPerfect, 4)
      for (const v of [a, b, c]) bot.help(v)
      expect(bot.state.helped).toEqual([a, b, c])
      expect(bot.state.day).toBeGreaterThan(5)
    }
  })

  it('helps the tank and the forest without a fight', () => {
    const bot = onTheRoad(), fought = new Set<string>()
    watchEveryStep(bot, () => bot.state.fight.men.filter(isFighting).forEach(m => fought.add(m.band)))
    bot.help('tank', true)
    expect(bot.state.helped).toEqual(['tank'])
    expect(bot.state.fight.men.filter(m => m.band === 'tank').every(m => m.mode === 'flee' || m.mode === 'gone')).toBe(true)
    const forest = onTheRoad()
    watchEveryStep(forest, () => forest.state.fight.men.filter(isFighting).forEach(m => fought.add(m.band)))
    // Round the two men with their dog, and low where the others walk.
    forest.state.fight.men.filter(m => m.band === 'road').forEach(m => { m.mode = 'gone' })
    forest.help('forest', true)
    expect(forest.state.helped).toEqual(['forest'])
    expect([...fought]).toEqual([])
  })

  it('counts only what is finished when the sun goes down', () => {
    const bot = onTheRoad('feet', players.nearPerfect, 1, DT, { stones: [true, true, true, false], read: 5, day: 3 })
    bot.wait(4, { moveX: 1 })
    expect(bot.state).toMatchObject({ scene: 'mountain', helped: [], day: 0 })
    expect(heard(bot)).toContain('horn')
    expect(distance(bot.state.player.x, bot.state.player.z, FOOT.x, FOOT.z)).toBeLessThan(5)
  })

  it('does not let the day run while he is still in the yard', () => {
    const bot = onTheRoad()
    bot.wait(20)
    expect(bot.state.day).toBe(DAY)
  })
})

describe('being knocked down', () => {
  it('costs 25 seconds on the way, and the men who have run stay away', () => {
    const bot = onTheRoad('feet', players.nearPerfect, 1, DT, { day: 120 }), { fight } = bot.state
    Object.assign(bot.state.player, { x: 24, z: 26 })
    const spear = fight.men.findIndex(m => m.band === 'rice' && m.weapon === 'spear')
    Object.assign(fight.men[spear]!, { mode: 'gone' })
    bot.until(() => bot.state.caught > 0)
    const before = bot.state.day
    bot.until(() => bot.state.caught === 0)
    expect(bot.state.day).toBeCloseTo(before - 25, 1)
    expect(bot.state).toMatchObject({ scene: 'road', retries: 0, fight: { footing: 4 } })
    expect(distance(bot.state.player.x, bot.state.player.z, WAKES.rice.x, WAKES.rice.z)).toBeLessThan(0.5)
    expect(bot.state.fight.men.filter(m => m.band === 'rice').map(m => m.mode)).toEqual(['calm', 'gone', 'calm', 'calm'])
    expect(heard(bot)).toContain('aba.wakes')
    // And nobody sees him where he wakes up.
    bot.wait(10)
    expect(isOn(bot.state.fight)).toBe(false)
  })

  it('leaves no place where he is found again at once', () => {
    for (const at of ['tank', 'forest', 'rice'] as const) {
      const bot = onTheRoad()
      Object.assign(bot.state.player, WAKES[at])
      bot.wait(15)
      expect({ at, on: isOn(bot.state.fight), seen: bot.state.seen }).toEqual({ at, on: false, seen: 0 })
    }
  })

  it('makes the girl wait where she is, and she can be fetched again', () => {
    const bot = onTheRoad('feet', players.nearPerfect, 1, DT, { read: 6 })
    Object.assign(bot.state.player, { x: 90.2, z: -51 })
    bot.act()
    expect(bot.state.chuti.with).toBe('aba')
    Object.assign(bot.state.fight, { footing: 0.5 })
    const m = bot.state.fight.men.find(o => o.band === 'forest')!
    Object.assign(m, { x: bot.state.player.x - 1.5, z: bot.state.player.z, mode: 'ready' })
    bot.until(() => bot.state.caught > 0)
    bot.until(() => bot.state.caught === 0)
    expect(bot.state.chuti.with).toBe('waits')
    bot.help('forest')
    expect(bot.state.helped).toEqual(['forest'])
  })

  it('starts the mountain again, a little easier each time, and keeps the villages', () => {
    const bot = atTheMountain(['forest', 'rice'], 'everything'), paces: number[] = []
    for (let n = 1; n <= 4; n++) {
      bot.until(() => bot.state.caught > 0)
      bot.until(() => bot.state.caught === 0)
      bot.press()
      expect(bot.state).toMatchObject({ scene: 'mountain', retries: n, helped: ['forest', 'rice'] })
      paces.push(bot.state.fight.pace)
    }
    expect(paces[0]).toBeGreaterThan(1)
    expect(paces[1]).toBeGreaterThan(paces[0]!)
    expect(paces[3]).toBe(paces[2])
    bot.lastFight()
    bot.toFires()
    expect(bot.state.helped).toEqual(['forest', 'rice'])
  })
})

describe('the last fight', () => {
  it('has one man less to fight for every village he helped, and one more after the truth', () => {
    const against = (helped: Village[], told: Told) => {
      const bot = atTheMountain(helped, told)
      bot.until(() => bot.state.time > 3.6)
      return bot.state.fight.men.filter(isFighting).length
    }
    const counts = ([[], ['rice'], ['rice', 'tank'], ['rice', 'tank', 'forest']] as Village[][]).map(h => [against(h, 'feet'), against(h, 'everything')])
    expect(counts).toEqual([[5, 6], [4, 5], [3, 4], [2, 3]])
  })

  it('ends with his name, and with a captain who goes', () => {
    const bot = atTheMountain(['tank'])
    bot.lastFight()
    expect(bot.chapter.hud).toMatchObject({ goal: 'goalName', prompt: { text: 'actName' } })
    // He may take his time.
    bot.wait(30)
    expect(bot.state.scene).toBe('mountain')
    bot.toFires()
    expect(heard(bot).filter(e => e.startsWith('captain.') || e === 'aba.all')).toEqual(['captain.boy', 'captain.you', 'aba.all', 'captain.pond'])
  })
})

describe('the fires', () => {
  const atTheFires = (saved?: string[]) => {
    const bot = new Bot(new TeacherChapter(null, past('feet', saved)))
    bot.chapter.begin()
    // Straight to the last scene, through a saved game.
    const save = structuredClone(atTheGate.feet)
    Object.assign(save.state, { past: bot.state.past })
    const late = new Bot(new TeacherChapter(save))
    Object.assign(late.state.player, { x: FOOT.x - 2, z: FOOT.z })
    late.toMountain(); late.lastFight(); late.toFires()
    return late
  }

  it('lets nobody speak from the first note until two seconds after the last', () => {
    const { beat, notes } = DATTAS_TUNE, last = notes.length - 1
    expect(notes[last]![0]).toBeNull()
    expect(TUNE_SECONDS).toBeCloseTo(beat * notes.slice(0, last).reduce((sum, [, beats]) => sum + beats, 0), 1)
    const bot = atTheFires()
    const happened: { at: number; what: string }[] = []
    watchEveryStep(bot, () => heard(bot).forEach(what => happened.push({ at: bot.seconds, what })))
    bot.playFlute()
    const first = happened.find(e => e.what === 'tune')!.at, end = happened.find(e => e.what === 'scene epilogue')!.at
    expect(end - first).toBeGreaterThan(TUNE_SECONDS + 2)
    expect(happened.filter(e => e.at > first && e.at < end)).toEqual([])
  })

  it.each([[['nanda', 'deva'], 'nanda'], [['deva'], 'deva'], [[], null]] as const)('have a friend from the pond: saved %j, sees %s', (saved, who) => {
    const bot = atTheFires([...saved])
    expect(friendAtFire(bot.state)).toBe(who)
    bot.playFlute()
    expect(heard(bot).filter(e => /^(sumana|deva|vela|nanda)\.fire$/.test(e))).toEqual(who ? [`${who}.fire`] : [])
  })
})

describe('starting and going on', () => {
  it.each([null, '', 'nonsense', '{}', '[]', 'null', '{"sena":"gone","told":"feet"}', '{"sena":"home","told":"lies"}', '{"told":"everything"}'])('starts without a usable result of Chapter 2: %s', json => {
    expect(readPast(json, json)).toEqual({ saved: ['sumana', 'vela'], sena: 'home', told: 'feet' })
  })

  it('keeps what happened before in its own save', () => {
    const before = readPast('{"saved":["deva"],"clothKept":false}', '{"sena":"lost","told":"tracks"}')
    expect(before).toEqual({ saved: ['deva'], sena: 'lost', told: 'tracks' })
    const bot = new Bot(new TeacherChapter(null, before))
    bot.sayName()
    const again = new TeacherChapter(JSON.parse(JSON.stringify(bot.chapter.toSave())), readPast(null, null))
    expect(again.state).toMatchObject({ scene: 'sword', past: before })
  })

  it('goes on from every checkpoint, and to the same end', () => {
    const bot = start('everything'), saves: Save[] = []
    watchEveryStep(bot, () => { if (bot.chapter.takeEvents().some(e => e.type === 'checkpoint')) saves.push(JSON.parse(JSON.stringify(bot.chapter.toSave())) as Save) })
    bot.playAll(['rice', 'tank'])
    expect(saves.map(s => `${s.state.scene} ${(s.state as TeacherState).helped.length}`)).toEqual(['name 0', 'sword 0', 'bow 0', 'road 0', 'road 1', 'road 2', 'mountain 2', 'fires 2'])
    for (const save of saves) {
      expect(isTeacherState(save.state)).toBe(true)
      const again = new Bot(new TeacherChapter(save), players.nearPerfect, 2), { helped } = again.state
      if (save.state.scene === 'name') again.toRoad()
      else if (save.state.scene === 'sword') { again.learnSword(); again.shootPots() } else if (save.state.scene === 'bow') again.shootPots()
      for (const v of ['rice', 'tank'] as const) if (!helped.includes(v)) again.help(v)
      again.toMountain()
      if (again.state.scene === 'mountain') { again.lastFight(); again.toFires() }
      again.playFlute()
      expect(again.chapter.result).toEqual({ helped: ['rice', 'tank'] })
    }
  })

  it('plays the same at 30 and 144 frames per second', () => {
    const [slow, fast] = [1 / 30, 1 / 144].map(dt => { const bot = start('feet', players.nearPerfect, 4, dt); bot.playAll(VILLAGES); return bot })
    expect(fast!.chapter.result).toEqual({ helped: ['tank', 'forest', 'rice'] })
    expect(slow!.chapter.result).toEqual(fast!.chapter.result)
    // The men choose at random, so the fights differ. Everything else takes as long.
    expect(Math.abs(fast!.seconds - slow!.seconds) / slow!.seconds).toBeLessThan(0.12)
  })
})

describe('the lessons', () => {
  it('cannot be failed', () => {
    const bot = start()
    bot.sayName()
    bot.wait(40)
    expect(bot.state).toMatchObject({ scene: 'sword', lesson: 0, caught: 0 })
    bot.until(() => bot.state.lesson === 2, () => ({ down: !bot.state.fight.men.some(m => m.mode === 'open'), act: bot.state.fight.men.some(m => m.mode === 'open') }), 90)
    // He does nothing in the bout. It still ends, and nobody makes him do it again.
    bot.until(bot.scene('bow'), {}, 90)
    expect(bot.state.retries).toBe(0)
    expect(heard(bot)).toContain('canda.lost')
  })

  it('teach what the buttons do', () => {
    const bot = start()
    bot.chapter.begin()
    expect(bot.chapter.hud).toMatchObject({ goal: 'goalPandula', act: null, down: null, footing: null })
    bot.sayName()
    expect(bot.chapter.hud).toMatchObject({ goal: 'goalGuard', act: 'strikeLabel', down: 'guardLabel', footing: 1 })
    bot.learnSword()
    expect(bot.chapter.hud).toMatchObject({ goal: 'goalPots', act: 'bowLabel', down: null, bow: null })
    // The ring lies on what the arrow will meet.
    const [pot] = bot.state.fight.pots, p = bot.state.player, aim = Math.atan2(pot!.x - p.x, pot!.z - p.z)
    bot.press({ act: true, hold: true, aim })
    bot.wait(0.45, { hold: true, aim })
    expect(bot.chapter.hud).toMatchObject({ act: 'bowLabel', bow: { at: { x: pot!.x, z: pot!.z }, meets: true } })
    expect(bot.chapter.hud.bow!.drawn).toBeCloseTo(0.5, 1)
    bot.wait(0.6, { hold: true, aim: aim - 1 })
    expect(bot.chapter.hud.bow).toMatchObject({ drawn: 1, meets: false })
    bot.press()
    expect(bot.chapter.hud.bow).toBeNull()
    bot.shootPots()
    expect(bot.chapter.hud).toMatchObject({ goal: 'goalVillages', act: 'bowLabel', down: 'lowLabel', clock: { left: 1 } })
  })
})

describe('the afternoon', () => {
  it('shows where to go, and nothing that is done', () => {
    const bot = onTheRoad()
    const kinds = () => bot.chapter.hud.markers.map(m => m.kind)
    expect(kinds()).toEqual(['tank', 'forest', 'rice', 'mountain'])
    bot.help('rice')
    expect(kinds()).toEqual(['tank', 'forest', 'mountain'])
    Object.assign(bot.state.player, { x: SPEAKERS.tank.x, z: SPEAKERS.tank.z })
    expect(kinds()).toEqual([...STONES.map(() => 'stone'), 'forest', 'mountain'])
  })

  it('hides him in tall grass beside the road, but not from the dog', () => {
    const passes = (z: number) => {
      const bot = onTheRoad()
      bot.state.fight.men.forEach(m => { if (m.band !== 'road') m.mode = 'gone' })
      Object.assign(bot.state.player, { x: 20, z })
      expect(inTallGrass(20, z)).toBe(z < -5)
      bot.wait(100, { down: true })
      return !heard(bot).includes('man.there')
    }
    expect(passes(-9)).toBe(true)
    expect(passes(5)).toBe(false)
  })

  it('lets the men forget him when he dives', () => {
    const bot = onTheRoad()
    Object.assign(bot.state.player, { x: -19, z: -42.4 })
    bot.until(() => isOn(bot.state.fight), {}, 20)
    bot.until(() => !isOn(bot.state.fight), () => ({ moveZ: bot.state.player.z > -50 ? -1 : 0, down: true }), 20)
    expect(bot.state.fight.men.filter(m => m.band === 'tank').map(m => m.mode)).toEqual(['calm', 'calm'])
    expect(heard(bot)).toContain('man.gone')
  })
})
