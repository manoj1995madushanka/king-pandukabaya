/**
 * Plays Chapter 3 or 4 from the title page to its end, with keys and mouse, and takes pictures on the way into shots/.
 *
 *   node tools/browser/play.mjs teacher [villages=tank,rice] [who=nearPerfect] [told=feet]
 *   node tools/browser/play.mjs leaves [villages=tank,rice] [who=nearPerfect] [word=promise]
 *
 * villages: tank, rice, forest, or none. told: feet or everything. word: promise or try.
 * who: nearPerfect, careful or beginner. In Chapter 4 also silent, who gives no orders, and nobody, who does nothing at all in the battles.
 * Also: luck=1 (another number is another game), build=dist, sound=on.
 */
import { addPlayer, openGame, sleep, titlePage } from './browser.mjs'

const [, , id = 'teacher', ...options] = process.argv
const { villages = 'tank,rice', who = 'nearPerfect', luck = '1', told = 'feet', word = 'promise', build = 'dist', sound = 'off' } = Object.fromEntries(options.map(o => o.split('=')))
const helped = villages === 'none' ? [] : villages.split(','), from = Date.now(), idle = who === 'nobody'
/** What is played one after the other. A third word asks for a picture when it is done. */
const chapters = {
  teacher: {
    number: 3, name: `${villages.replaceAll(',', '-')}-${told}`,
    steps: [
      ['the name', 'bot.sayName()'], ['the sword', 'bot.learnSword()'], ['the bow', 'bot.shootPots()', 'picture'], ...helped.map(v => [v, `bot.help('${v}')`]),
      ['to the mountain', 'bot.toMountain()', 'picture'], ['the last fight', 'bot.lastFight()'], ['to the fires', 'bot.toFires()', 'picture'], ['the flute', 'bot.playFlute()'],
    ],
    now: `\`in "\${s.scene}", helped \${s.helped.join(', ') || 'nobody'}, \${Math.round(s.day)} s of the day left\``,
  },
  leaves: {
    number: 4, name: `${villages.replaceAll(',', '-')}-${who}-${word}`,
    steps: [
      ['the name', 'bot.sayName()', 'picture'], ['the meal', 'bot.feed(); bot.wait(7)', 'picture'], ['the word', `bot.answer('${word}')`],
      ['the first run', `bot.until(() => bot.state.battle.bands.some(b => b.mode === 'run'), () => ${idle ? '({})' : 'bot.lead()'}, 90)`, 'picture'], ['the soldiers', idle ? `bot.until(bot.scene('flags'), {}, 400)` : 'bot.fight()'],
      ['the evening', 'bot.evening()', 'picture'], ['forty seconds of the battle', `bot.until(() => bot.state.time > 40 || bot.state.scene !== 'field', () => ${idle ? '({})' : 'bot.lead()'}, 60)`, 'picture'],
      ['the brothers', idle ? `bot.until(bot.scene('father'), {}, 900)` : 'bot.meetBrothers()', 'picture'], ['the father', 'bot.toFather()'], ['the river', 'bot.toBoat()'],
    ],
    now: `\`in "\${s.scene}", \${s.battle.own.filter(m => m.mode === 'with' || m.mode === 'shaken').length} men, saved: \${s.brothers.filter(b => b.at === 'saved').map(b => b.name).join(', ') || 'nobody'}, lost: \${s.brothers.filter(b => b.at === 'lost').map(b => b.name).join(', ') || 'nobody'}\``,
  },
}
const { number, name, steps, now } = chapters[id]
const game = await openGame(build, { muted: sound !== 'on', results: { 1: { saved: ['nanda', 'deva'], clothKept: true }, 2: { sena: told === 'feet' ? 'home' : 'lost', told }, ...(id === 'leaves' && { 3: { helped } }) } })
/** The screen blinks when the scene changes. A picture waits until it is open again. */
const picture = async what => { await sleep(900); await game.picture(`shots/${id}-${name}-${what.replaceAll(' ', '-')}.jpg`) }
await titlePage(game)
await game.openChapter(id)
await addPlayer(game)
await game.run(`void player.start(${JSON.stringify(idle ? 'nearPerfect' : who)}, ${Number(luck)}, ${id === 'leaves' ? '1 / 30' : '1 / 60'})`)
for (const [what, code, shows] of steps) {
  const line = await game.run(`(() => { const { bot } = player; ${code}; const s = game.chapter.state; return ${now} + \` after \${Math.round(bot.seconds)} s, knocked down \${bot.downs} times\` })()`)
  console.log(`${what}: now ${line}`)
  if (shows) await picture(what)
}
await game.run('player.release(); freeRun()')
await game.waitFor('document.querySelector(".page.ending figure")')
await picture('ending')
console.log('It ends with:', await game.run(`[...document.querySelectorAll('figcaption p, figcaption button')].map(p => p.textContent).join(' | ')`))
console.log('Stored:', await game.run(`localStorage['pandukabhaya.chapter${number}']`), 'Save:', await game.run('localStorage["pandukabhaya.save"] ?? "none, as it should be"'))
const errors = await game.close()
console.log(errors.length ? `ERRORS: ${errors.join('\n')}` : `No errors. It took ${Math.round((Date.now() - from) / 1000)} s.`)
process.exit(errors.length ? 1 : 0)
