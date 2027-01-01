/**
 * Does a change leave the finished chapters as they were? Plays the same recorded inputs in two builds, with the same clock
 * and without chance, and compares everything that happens and that is seen.
 *
 *   node tools/browser/compare.mjs <old build> <new build> [pond herdsmen caught teacher leaves]
 *
 * Pictures that differ are kept in shots/compare-.../.
 */
import { mkdirSync, rmdirSync, writeFileSync } from 'node:fs'
import { runnerImport } from 'vite'
import { openGame, titlePage } from './browser.mjs'

const [, , before, after, ...wanted] = process.argv
if (!after) { console.log('node tools/browser/compare.mjs <old build> <new build> [pond herdsmen caught teacher leaves]'); process.exit(1) }
/** Steps of the rules for each picture that is drawn, drawn pictures between two that are compared, and states that are compared together. */
const STEPS = 6, EVERY = 90, LOOK = 3
const OUT = `shots/compare-${process.pid}`

/** The page moves only when it is told to. There is no chance: a fixed row of numbers would depend on which file arrives first. */
const SAME = `
  window.driven = true
  Math.random = () => 0.37
  addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>*{animation:none!important;transition:none!important;caret-color:transparent!important}</style>'))`

async function play(build, { chapter, inputs }) {
  const game = await openGame(build, { width: 960, height: 540, before: SAME }), log = []
  await titlePage(game)
  await game.openChapter(chapter)
  await game.run(`(() => {
    const inputs = ${JSON.stringify(inputs)}, chapter = game.chapter, step = chapter.step.bind(chapter)
    let at = 0
    chapter.step = () => { for (let i = 0; i < ${STEPS} && at < inputs.length; i++) step(inputs[at++], 1 / 60) }
    const written = () => [...document.querySelectorAll('[data-part]')].filter(e => !e.children.length && e.checkVisibility()).map(e => [e.dataset.part, e.textContent, e.style.cssText])
    window.go = () => { const states = []; for (let i = 0; i < ${EVERY} && at < inputs.length; i++) { tick(1 / 60); if (i % ${LOOK} === 0) states.push(JSON.stringify([chapter.state, written()])) } return { states, scene: chapter.state.scene, done: at >= inputs.length } }
  })()`)
  for (let done = false; !done;) {
    const part = await game.run('go()')
    done = part.done
    log.push({ ...part, picture: await game.picture() })
  }
  return { log, errors: await game.close() }
}

const firstDifference = (a, b) => { let i = 0; while (a[i] === b[i]) i++; return `...${a.slice(Math.max(0, i - 60), i + 40)}\n   ...${b.slice(Math.max(0, i - 60), i + 40)}` }

const { module: { recordings } } = await runnerImport('./tools/browser/recordings.ts')
const names = wanted.length ? wanted : Object.keys(recordings)
mkdirSync(OUT, { recursive: true })
const results = await Promise.all(names.map(async name => {
  const recording = recordings[name]()
  const [a, b] = await Promise.all([play(before, recording), play(after, recording)])
  let states = 0, other = 0, pictures = 0, told = ''
  a.log.forEach((x, i) => {
    const y = b.log[i]
    x.states.forEach((s, j) => { states++; if (s !== y?.states[j]) { other++; told ||= `\n  first in "${x.scene}":\n   ${firstDifference(s, y?.states[j] ?? '')}` } })
    if (!y || x.picture.equals(y.picture)) return
    pictures++
    writeFileSync(`${OUT}/${name}-${i}-old.png`, x.picture); writeFileSync(`${OUT}/${name}-${i}-new.png`, y.picture)
  })
  const errors = [...a.errors, ...b.errors], good = !other && !pictures && !errors.length && a.log.length === b.log.length, { scene } = b.log.at(-1)
  if (scene !== recording.end) told += `\n  The player who was recorded got to "${recording.end}", but this one only to "${scene}".`
  console.log(`${good && scene === recording.end ? 'same     ' : 'DIFFERENT'} ${name}: ${states} states, ${other} different. ${a.log.length} pictures, ${pictures} different. Scenes: ${[...new Set(a.log.map(x => x.scene))].join(', ')}.${errors.length ? ` Errors: ${errors.join(' ')}` : ''}${told}`)
  return good && scene === recording.end
}))
// Nothing was different.
try { rmdirSync(OUT) } catch { console.log(`Pictures are in ${OUT}.`) }
process.exit(results.every(Boolean) ? 0 : 1)
