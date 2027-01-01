/**
 * Opens the built game in the Chrome of this computer, without a window. Nothing has to be installed for it.
 *
 *   const game = await openGame('dist', { touch: true, width: 844, height: 390 })
 *   await game.openChapter('teacher')
 *   await game.run('game.chapter.state.scene')      // any code in the page; it gives its value back
 *   await game.picture('shots/fight.jpg')
 *   await game.close()                              // returns what went wrong in the page
 *
 * Chrome gets an empty profile of its own, which is deleted afterwards. Another browser can be named in CHROME.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, extname, join, normalize, resolve } from 'node:path'

const PLACES = [
  process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
]
const FLAGS = [
  '--headless=new', '--remote-debugging-port=0', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--no-first-run', '--no-default-browser-check',
  '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-extensions', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
]
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png' }

export const sleep = ms => new Promise(done => setTimeout(done, ms))

/** Serves one folder to this computer only. */
async function serve(folder) {
  const root = resolve(folder)
  if (!existsSync(join(root, 'index.html'))) throw new Error(`There is no built game in ${root}. Run "npm run build" first.`)
  const server = createServer((request, answer) => {
    const path = normalize(decodeURIComponent(new URL(request.url, 'http://localhost').pathname)), file = join(root, path.endsWith('/') ? path + 'index.html' : path)
    if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) { answer.writeHead(404).end(); return }
    answer.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
  })
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  return server
}

/** Starts Chrome, and speaks its own language with it: https://chromedevtools.github.io/devtools-protocol */
async function startChrome() {
  const chrome = PLACES.find(path => path && existsSync(path))
  if (!chrome) throw new Error('Chrome was not found. Put its path into CHROME.')
  const profile = mkdtempSync(join(tmpdir(), 'pandukabhaya-')), child = spawn(chrome, [...FLAGS, `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
  const ended = new Promise(done => child.once('exit', done)), stop = () => child.kill()
  process.once('exit', stop)
  const address = await new Promise((done, fail) => {
    let said = ''
    child.stderr.on('data', text => { said += text; const found = said.match(/listening on (ws:\S+)/); if (found) done(found[1]) })
    ended.then(() => fail(new Error(`Chrome did not start:\n${said}`)))
  })
  const socket = new WebSocket(address), waiting = new Map(), listeners = []
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = () => fail(new Error('Chrome does not answer.')) })
  let last = 0
  socket.onmessage = ({ data }) => {
    const { id, result, error, method, params } = JSON.parse(data)
    if (!id) { for (const listen of listeners) listen(method, params); return }
    const { done, fail } = waiting.get(id)
    waiting.delete(id)
    if (error) fail(new Error(error.message)); else done(result)
  }
  return {
    listeners,
    send(method, params = {}, sessionId) { return new Promise((done, fail) => { waiting.set(++last, { done, fail }); socket.send(JSON.stringify({ id: last, method, params, sessionId })) }) },
    async close() {
      process.off('exit', stop)
      stop()
      await ended
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
    },
  }
}

/** Runs in the page before the game. Somebody else can take over its clock, so that it plays faster than a person. */
function takeClock() {
  const next = window.requestAnimationFrame.bind(window)
  let waiting = null, now = 0, ahead = 0
  const later = frame => next(time => { if (window.driven) waiting = frame; else { now = Math.max(now, time + ahead); frame(now) } })
  window.driven = false
  window.requestAnimationFrame = frame => { if (window.driven) waiting = frame; else later(frame); return 0 }
  /** Whether the game is ready for its next frame. */
  window.isWaiting = () => !!waiting
  /** One frame of the game, this many seconds after the one before. */
  window.tick = seconds => { const frame = waiting; waiting = null; now += seconds * 1000; frame?.(now) }
  /** The game runs by itself again. Its clock never goes back. */
  window.freeRun = () => { const frame = waiting; waiting = null; window.driven = false; ahead = Math.max(0, now - performance.now()); if (frame) later(frame) }
}

/**
 * `results` is how earlier chapters ended, by chapter number: { 1: { saved: ['nanda'], clothKept: true } }.
 * `before` is code that runs in the page before the game does.
 */
export async function openGame(build, { width = 1280, height = 720, scale = 1, touch = false, language = 'en', muted = true, results = {}, save = null, before = '' } = {}) {
  const [server, chrome] = await Promise.all([serve(build), startChrome()])
  const { targetId } = await chrome.send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await chrome.send('Target.attachToTarget', { targetId, flatten: true })
  const send = (method, params) => chrome.send(method, params, sessionId), errors = [], fetched = []
  chrome.listeners.push((method, p) => {
    if (method === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text)
    if (method === 'Runtime.consoleAPICalled' && (p.type === 'error' || p.type === 'warning')) errors.push(p.args.map(a => a.value ?? a.description).join(' '))
    if (method === 'Log.entryAdded' && p.entry.level === 'error') errors.push(`${p.entry.text} ${p.entry.url ?? ''}`)
    if (method === 'Network.responseReceived') fetched.push(p.response.url)
  })
  const stored = { 'pandukabhaya.settings': { language, muted }, ...(save && { 'pandukabhaya.save': save }), ...Object.fromEntries(Object.entries(results).map(([n, r]) => [`pandukabhaya.chapter${n}`, r])) }
  const seed = `if (!sessionStorage.seeded) { sessionStorage.seeded = 1; for (const [k, v] of Object.entries(${JSON.stringify(stored)})) localStorage.setItem(k, JSON.stringify(v)) }`
  await Promise.all([
    ...['Page', 'Runtime', 'Log', 'Network'].map(part => send(`${part}.enable`)),
    send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: touch }),
    send('Emulation.setTouchEmulationEnabled', { enabled: touch }),
    send('Page.addScriptToEvaluateOnNewDocument', { source: `${seed}\n;(${takeClock})()\n;${before}` }),
  ])

  const run = async code => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true })
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  const waitFor = async (code, seconds = 30) => {
    for (const until = Date.now() + seconds * 1000; Date.now() < until; await sleep(40)) if (await run(`!!(${code})`)) return
    throw new Error(`Waited ${seconds} s in vain for ${code}. ${errors.join('\n')}`)
  }
  let fingers = new Set()
  const game = {
    send, run, waitFor, errors, fetched,
    /** Clicks on what is really there: a button under something else is not clicked. */
    async click(selector) {
      await waitFor(`document.querySelector(${JSON.stringify(selector)})`)
      const at = await run(`(() => { const b = document.querySelector(${JSON.stringify(selector)}), r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); return b === top || b.contains(top) ? { x, y } : null })()`)
      if (!at) throw new Error(`${selector} cannot be clicked: it is covered or off the page.`)
      for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, ...at, button: 'left', clickCount: 1 })
    },
    async mouse(type, x, y) { await send('Input.dispatchMouseEvent', { type: { down: 'mousePressed', move: 'mouseMoved', up: 'mouseReleased' }[type], x, y, button: 'left', buttons: type === 'up' ? 0 : 1, clickCount: 1 }) },
    /** `code` as in KeyboardEvent, for example KeyE. */
    async key(code, down) { await send('Input.dispatchKeyEvent', { type: down ? 'keyDown' : 'keyUp', code, key: code.replace(/^Key/, '').toLowerCase() }) },
    /** All fingers that are on the glass from now on: [{ x, y, id }]. Chrome finds out who came, moved or left. */
    async touches(points) {
      const type = !points.length ? 'touchEnd' : points.some(p => !fingers.has(p.id)) ? 'touchStart' : 'touchMove'
      fingers = new Set(points.map(p => p.id))
      await send('Input.dispatchTouchEvent', { type, touchPoints: points })
    },
    /** From the title page to the first moment of play. */
    async openChapter(id) {
      await game.click(`button[data-chapter="${id}"]`)
      await game.click('button[data-do="prologueDone"]')
      await waitFor('document.querySelector(".page").hidden')
    },
    /** What is seen now: as a file, or without a name only as bytes. */
    async picture(file = '') {
      const { data } = await send('Page.captureScreenshot', file.endsWith('.jpg') ? { format: 'jpeg', quality: 82 } : { format: 'png' }), bytes = Buffer.from(data, 'base64')
      if (file) { mkdirSync(dirname(resolve(file)), { recursive: true }); writeFileSync(file, bytes) }
      return bytes
    },
    async close() { server.close(); server.closeAllConnections(); await chrome.close(); return errors },
  }
  await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/?debug` })
  return game
}

/** Waits for the title page, which comes when everything is loaded. */
export const titlePage = game => game.waitFor('document.querySelector(".page.title")')

/** Brings the simulated players of `player.ts` into the page, and stops its own clock. */
export async function addPlayer(game) {
  const { build } = await import('vite')
  const [{ output }] = await build({ configFile: false, logLevel: 'error', build: { write: false, minify: false, lib: { entry: new URL('./player.ts', import.meta.url).pathname, formats: ['iife'], name: 'unused' } } })
  await game.run('window.driven = true')
  await game.waitFor('isWaiting()')
  await game.run(`${output[0].code}; 0`)
}
