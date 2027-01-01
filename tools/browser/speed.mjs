/**
 * How many frames a second there are in the heaviest scenes of Chapter 3 and 4, and how much is downloaded.
 * Run it alone: whatever else the computer does makes it slower.
 *
 *   node tools/browser/speed.mjs [build] [teacher|leaves]
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { addPlayer, openGame, sleep, titlePage } from './browser.mjs'

const [, , build = 'dist', only] = process.argv
/** As many pixels as on a laptop with a fine screen. */
const openTitle = async results => { const game = await openGame(build, { width: 1440, height: 900, scale: 2, results }); await titlePage(game); await sleep(500); return game }

/** What came over the wire, packed as a web server packs it. */
function weight(urls) {
  const bytes = [...new Set(urls)].map(url => join(build, decodeURIComponent(new URL(url).pathname).replace(/\/$/, '/index.html'))).filter(existsSync).map(file => { const all = readFileSync(file); return /\.(html|js|css)$/.test(file) ? gzipSync(all).length : all.length })
  return `${Math.round(bytes.reduce((a, b) => a + b, 0) / 1000)} KB`
}

async function measure(game, what) {
  await game.run('player.release(); freeRun()')
  // The graphics card still has to finish what was played fast.
  await sleep(1500)
  const { fps, worst, size } = await game.run(`new Promise(done => {
    const gaps = [], from = performance.now(); let last = from
    const count = () => { const now = performance.now(); gaps.push(now - last); last = now; if (now - from < 5000) return requestAnimationFrame(count); const { width, height } = document.querySelector('#scene'); done({ fps: gaps.length / (now - from) * 1000, worst: Math.max(...gaps), size: width + ' x ' + height }) }
    requestAnimationFrame(count)
  })`)
  console.log(`${what}: ${fps.toFixed(1)} frames a second, the longest took ${worst.toFixed(0)} ms (${size})`)
  await game.run('window.driven = true')
  await sleep(100)
}

/** The heaviest scenes: how to get there, and what they are called. */
const chapters = {
  teacher: {
    // The men know of him, so there is one more of them in the last fight.
    name: 'Chapter 3', results: { 2: { sena: 'home', told: 'everything' } },
    scenes: [['Yard', ''], ['Last fight', 'bot.toRoad(); bot.toMountain(); bot.wait(4, { down: true })'], ['Fires', 'bot.lastFight(); bot.toFires(); bot.wait(3); bot.go({ x: 108, z: 0 }, 3, { run: false })']],
  },
  leaves: {
    // All three villages are helped, so that as many men as possible follow him.
    name: 'Chapter 4', results: { 3: { helped: ['tank', 'rice', 'forest'] } },
    scenes: [
      ['The wagon', ''], ['The leaves turn to gold', 'bot.sayName(); bot.feed(); bot.wait(9.5)'], ['Camp', "bot.answer('try'); bot.fight(); bot.wait(2)"],
      ['Against the brothers, at the start', 'bot.evening(); bot.wait(3)'], ['Against the brothers, when the last two have come', "bot.until(() => bot.state.scene !== 'field' || (bot.state.time > 45 && bot.state.battle.bands.length > 2), () => bot.lead(), 120)"],
    ],
  },
}
const errors = []
for (const [id, { name, results, scenes }] of Object.entries(chapters)) if (!only || only === id) {
  const game = await openTitle(results), first = [...game.fetched]
  console.log(`First download: ${weight(first)}`)
  await game.openChapter(id)
  console.log(`${name} adds: ${weight(game.fetched.slice(first.length))} in ${game.fetched.slice(first.length).map(url => url.split('/').at(-1)).join(', ')}`)
  await addPlayer(game)
  await game.run('void player.start()')
  for (const [what, play] of scenes) {
    const people = await game.run(`(() => { const { bot } = player; ${play}; const { battle, scene } = bot.state; return battle ? \`, in "\${scene}" with \${battle.own.filter(m => m.mode === 'with').length} men and \${battle.bands.length} bands\` : '' })()`)
    await measure(game, what + people)
  }
  errors.push(...await game.close())
}
console.log(errors.length ? `ERRORS: ${errors.join('\n')}` : 'No errors.')
process.exit(errors.length ? 1 : 0)
