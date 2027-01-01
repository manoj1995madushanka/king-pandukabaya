/**
 * Real events of a mouse, a keyboard and fingers, while the game runs by itself: do they do what they should, and nothing else?
 *
 *   node tools/browser/hands.mjs [build]
 */
import { addPlayer, openGame, sleep, titlePage } from './browser.mjs'

const [, , build = 'dist'] = process.argv
let bad = 0
const check = (what, good, seen = '') => { if (!good) bad++; console.log(`${good ? 'good' : 'BAD '} ${what}${good ? '' : `: ${seen}`}`) }
const STATE = `(() => { const { fight } = game.chapter.state; return { stance: fight.stance, yaw: game.stage.view.yaw, broken: fight.pots.filter(p => p.broken).length } })()`
/** How many pixels the ring is away from the next pot. */
const OFF = `(() => { const pot = game.chapter.state.fight.pots.find(p => !p.broken), at = game.stage.project(pot.x, 1.35, pot.z); return at.x * innerWidth - Number(document.querySelector('.aim').style.transform.match(/[\\d.]+/)[0]) })()`

/** Plays as far as `until`, and then lets the game run by itself. */
async function begin(how, until, chapter = 'teacher', dt = 1 / 60) {
  const game = await openGame(build, how)
  await titlePage(game)
  await game.openChapter(chapter)
  const capture = 'Element.prototype.setPointerCapture'
  await game.run(`window.capture = ${capture}`)
  await addPlayer(game)
  await game.run(`{ const bot = player.start('nearPerfect', 1, ${dt}); ${until}; player.release(); ${capture} = window.capture; freeRun() }`)
  await sleep(700)
  return game
}
/** Turns the view until the ring lies on a pot. `move` moves by so many pixels. */
async function aim(game, move, most) {
  for (let i = 0; i < 40; i++) {
    const off = await game.run(OFF)
    if (Math.abs(off) < 5) return
    await move(Math.max(-most, Math.min(most, off * 0.35)))
    await sleep(40)
  }
}
const finish = async (game, who) => { const errors = await game.close(); check(`no errors (${who})`, !errors.length, errors.join('\n')) }

async function mouse() {
  const game = await begin({}, 'bot.sayName(); bot.wait(1)'), state = () => game.run(STATE)
  await game.mouse('down', 700, 300); await game.mouse('up', 700, 300); await sleep(80)
  check('a click strikes', (await state()).stance === 'strike', (await state()).stance)
  await sleep(1200)
  const before = await state()
  await game.mouse('down', 700, 300)
  for (const x of [715, 730, 745, 760]) await game.mouse('move', x, 300)
  await game.mouse('up', 760, 300); await sleep(60)
  const after = await state()
  check('dragging looks, and does not strike', after.stance !== 'strike' && Math.abs(before.yaw - after.yaw) > 0.2, JSON.stringify(after))
  await finish(game, 'mouse')
}

async function bow() {
  const game = await begin({}, 'bot.sayName(); bot.learnSword(); bot.wait(1)')
  await game.key('KeyE', true); await sleep(300)
  let x = 600
  await game.mouse('down', x, 300)
  await aim(game, by => game.mouse('move', x += by, 300), 25)
  await game.mouse('up', x, 300); await sleep(600)
  await game.key('KeyE', false); await sleep(900)
  const { broken } = await game.run(STATE)
  check('hold E, drag the mouse, let go: a pot breaks', broken === 1, `${broken} pots`)
  await finish(game, 'bow')
}

async function fingers() {
  const game = await begin({ touch: true, width: 844, height: 390 }, 'bot.sayName(); bot.learnSword(); bot.wait(1)'), state = () => game.run(STATE), from = await state()
  const button = await game.run(`(() => { const r = document.querySelector('[data-part=act]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, id: 1 } })()`), walks = { x: 120, y: 300, id: 2 }
  await game.touches([button]); await sleep(200)
  check('a thumb on the button draws the bow', (await state()).stance === 'draw', (await state()).stance)
  await game.touches([button, walks]); await game.touches([button, { ...walks, y: 270 }]); await sleep(300)
  const moved = await game.run('Math.hypot(game.chapter.state.player.vx, game.chapter.state.player.vz)')
  check('the other thumb walks at the same time', moved > 0.3 && (await state()).stance === 'draw', `${moved} m/s, ${(await state()).stance}`)
  await game.touches([button]); await sleep(50)
  check('and can let go without letting go of the bow', (await state()).stance === 'draw', (await state()).stance)
  await aim(game, by => { button.x += by; return game.touches([button]) }, 20); await sleep(600)
  const aimed = await state()
  await game.touches([]); await sleep(900)
  const { broken } = await state()
  check('moving the thumb on the button aims, and letting go shoots', broken === 1 && Math.abs(from.yaw - aimed.yaw) > 0.05, `${broken} pots, turned ${(aimed.yaw - from.yaw).toFixed(2)}`)
  await finish(game, 'fingers')
}

const BATTLE = `(() => { const { battle, player: p } = game.chapter.state; return { order: battle.order, stance: battle.fight.stance, guards: battle.fight.guard, speed: Math.hypot(p.vx, p.vz) } })()`
const place = (game, part) => game.run(`(() => { const r = document.querySelector('[data-part=${part}]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, r: r.width / 2 } })()`)

/** Chapter 4 has three buttons for one thumb. The other thumb walks. */
async function threeButtons(width, height) {
  const who = `three buttons, ${width} x ${height}`, game = await begin({ touch: true, width, height }, 'bot.toSoldiers(); bot.wait(1)', 'leaves', 1 / 30), state = () => game.run(BATTLE)
  const parts = { act: await place(game, 'act'), down: await place(game, 'down'), order: await place(game, 'order') }, all = Object.values(parts), hud = await place(game, 'pauseButton')
  const apart = Math.min(...all.flatMap((a, i) => all.slice(i + 1).map(b => Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r)))
  check(`they do not touch each other, the pause button or the edge (${who})`, apart >= 6 && all.every(b => b.r >= 36 && b.x + b.r < width && b.y + b.r < height && Math.hypot(b.x - hud.x, b.y - hud.y) > b.r + hud.r), `${apart.toFixed(1)} px apart`)
  const walks = { x: width * 0.18, y: height * 0.75, id: 2 }, on = (part, id) => ({ x: parts[part].x, y: parts[part].y, id }), before = (await state()).order
  await game.touches([walks]); await game.touches([{ ...walks, y: walks.y - 60 }]); await sleep(300)
  const stick = { ...walks, y: walks.y - 60 }
  await game.touches([stick, on('order', 3)]); await sleep(60)
  await game.touches([stick]); await sleep(120)
  const ordered = await state()
  check(`a tap on the top button gives the other order while the other thumb walks (${who})`, ordered.order !== before && ordered.speed > 1 && ordered.stance !== 'strike', JSON.stringify(ordered))
  await sleep(250)
  check(`and gives it only once (${who})`, (await state()).order === ordered.order)
  await game.touches([stick, on('down', 4)]); await sleep(200)
  const guards = await state()
  check(`Guard is held, and the order stays (${who})`, guards.stance === 'guard' && guards.order === ordered.order, JSON.stringify(guards))
  // One thumb slides from Guard up to the order: the order needs a tap of its own.
  await game.touches([stick, { ...on('order', 4) }]); await sleep(120)
  check(`sliding from Guard over the order button gives no order (${who})`, (await state()).order === ordered.order)
  await game.touches([stick]); await sleep(200)
  await game.touches([stick, on('act', 5)]); await sleep(250)
  const acts = await state()
  check(`the red button strikes or shoots, and gives no order (${who})`, ['strike', 'draw'].includes(acts.stance) && acts.order === ordered.order, JSON.stringify(acts))
  await game.touches([]); await sleep(300)
  await game.touches([on('order', 6)]); await sleep(40); await game.touches([]); await sleep(120)
  check(`the next tap gives the first order again (${who})`, (await state()).order === before)
  await finish(game, who)
}

await Promise.all([mouse(), bow(), fingers()])
await Promise.all([threeButtons(844, 390), threeButtons(667, 320), threeButtons(360, 640)])
process.exit(bad ? 1 : 0)
