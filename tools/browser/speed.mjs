/**
 * How many frames a second there are in the heaviest scenes of Chapter 3, and how much is downloaded.
 * Run it alone: whatever else the computer does makes it slower.
 *
 *   node tools/browser/speed.mjs [build]
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { addPlayer, openGame, sleep, titlePage } from './browser.mjs'

const [, , build = 'dist'] = process.argv
/** As many pixels as on a laptop with a fine screen. */
const game = await openGame(build, { width: 1440, height: 900, scale: 2 })

/** What came over the wire, packed as a web server packs it. */
function weight(urls) {
  const bytes = [...new Set(urls)].map(url => join(build, decodeURIComponent(new URL(url).pathname).replace(/\/$/, '/index.html'))).filter(existsSync).map(file => { const all = readFileSync(file); return /\.(html|js|css)$/.test(file) ? gzipSync(all).length : all.length })
  return `${Math.round(bytes.reduce((a, b) => a + b, 0) / 1000)} KB`
}

async function measure(what) {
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

await titlePage(game)
await sleep(500)
console.log(`First download: ${weight(game.fetched)}`)
const first = game.fetched.length
// The men know of him, so there is one more of them in the last fight.
await game.run(`localStorage['pandukabhaya.chapter2'] = '{"sena":"home","told":"everything"}'`)
await game.openChapter('teacher')
console.log(`Chapter 3 adds: ${weight(game.fetched.slice(first))}`)
await addPlayer(game)
await game.run('void player.start()')
await measure('Yard')
await game.run('{ const { bot } = player; bot.toRoad(); bot.toMountain(); bot.wait(4, { down: true }) }')
await measure('Last fight')
await game.run('{ const { bot } = player; bot.lastFight(); bot.toFires(); bot.wait(3); bot.go({ x: 108, z: 0 }, 3, { run: false }) }')
await measure('Fires')
const errors = await game.close()
console.log(errors.length ? `ERRORS: ${errors.join('\n')}` : 'No errors.')
process.exit(errors.length ? 1 : 0)
