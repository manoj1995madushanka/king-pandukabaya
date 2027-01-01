/**
 * Plays Chapter 3 from the title page to its end, with keys and mouse, and takes pictures on the way into shots/.
 *
 *   node tools/browser/play.mjs [build] [villages, such as tank,rice, or none] [beginner|careful|nearPerfect] [luck] [feet|everything]
 */
import { addPlayer, openGame, sleep, titlePage } from './browser.mjs'

const [, , build = 'dist', villages = 'tank,rice', who = 'nearPerfect', luck = '1', told = 'feet'] = process.argv
const helped = villages === 'none' ? [] : villages.split(','), name = `${villages.replaceAll(',', '-')}-${told}`, from = Date.now()
const game = await openGame(build, { results: { 1: { saved: ['nanda', 'deva'], clothKept: true }, 2: { sena: told === 'feet' ? 'home' : 'lost', told } } })
const picture = what => game.picture(`shots/play-${name}-${what}.jpg`)
await titlePage(game)
await game.openChapter('teacher')
await addPlayer(game)
await game.run(`void player.start(${JSON.stringify(who)}, ${Number(luck)})`)
const steps = [
  ['the name', 'sayName()'], ['the sword', 'learnSword()'], ['the bow', 'shootPots()'], ...helped.map(v => [v, `help('${v}')`]),
  ['to the mountain', 'toMountain()'], ['the last fight', 'lastFight()'], ['to the fires', 'toFires()'], ['the flute', 'playFlute()'],
]
for (const [what, code] of steps) {
  const { scene, helped, day, downs, seconds } = await game.run(`(() => { const { bot } = player; bot.${code}; const s = game.chapter.state; return { scene: s.scene, helped: s.helped, day: Math.round(s.day), downs: bot.downs, seconds: Math.round(bot.seconds) } })()`)
  console.log(`${what}: now in "${scene}" after ${seconds} s. Helped: ${helped.join(', ') || 'nobody'}. ${day} s of the day left. Knocked down ${downs} times.`)
  if (['the bow', 'to the mountain', 'to the fires'].includes(what)) await picture(what.replaceAll(' ', '-'))
}
await game.run('player.release(); freeRun()')
await game.waitFor('document.querySelector(".page.ending figure")')
await sleep(500)
await picture('ending')
console.log('Stored:', await game.run('localStorage["pandukabhaya.chapter3"]'), 'Save:', await game.run('localStorage["pandukabhaya.save"] ?? "none, as it should be"'))
const errors = await game.close()
console.log(errors.length ? `ERRORS: ${errors.join('\n')}` : `No errors. It took ${Math.round((Date.now() - from) / 1000)} s.`)
process.exit(errors.length ? 1 : 0)
