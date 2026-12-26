import '@fontsource/abhaya-libre/latin-500.css'
import '@fontsource/abhaya-libre/latin-800.css'
import '@fontsource/abhaya-libre/sinhala-500.css'
import '@fontsource/abhaya-libre/sinhala-800.css'
import '@fontsource/yaldevi/latin-500.css'
import '@fontsource/yaldevi/sinhala-500.css'
import './style.css'
import { Sound } from './audio/sound'
import { Chapter, type GameEvent, readSave } from './sim/chapter'
import { isUnderWater, noInput } from './sim/player'
import type { Language } from './text/lines'
import { Controls } from './ui/controls'
import { Screen } from './ui/screen'
import type { Stage } from './view/stage'

const SAVE = 'pandukabhaya.save', SETTINGS = 'pandukabhaya.settings', RESULT = 'pandukabhaya.chapter1'
/** Storage can be switched off in the browser. The game must still work. */
const store = {
  get(key: string) { try { return localStorage.getItem(key) } catch { return null } },
  set(key: string, value: string | null) { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value) } catch { /* play on without saving */ } },
}

function readSettings(): { language: Language; muted: boolean } {
  const fromSriLanka = navigator.languages.some(l => l.startsWith('si')) || Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Colombo'
  const settings = { language: (fromSriLanka ? 'si' : 'en') as Language, muted: false }
  try {
    const saved = JSON.parse(store.get(SETTINGS) ?? '{}') as Partial<typeof settings>
    if (saved.language === 'si' || saved.language === 'en') settings.language = saved.language
    if (typeof saved.muted === 'boolean') settings.muted = saved.muted
  } catch { /* keep the defaults */ }
  return settings
}

const settings = readSettings()
const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
const sound = new Sound(settings.muted)
let chapter = new Chapter()
let mode: 'title' | 'prologue' | 'play' | 'paused' | 'ending' = 'title'
let stage: Stage | null = null

const screen = new Screen(document.querySelector<HTMLElement>('#ui')!, settings.language, settings.muted, {
  begin() { sound.wake(); chapter = new Chapter(); mode = 'prologue'; screen.showPrologue() },
  resumeSave() { sound.wake(); chapter = new Chapter(readSave(store.get(SAVE))); play() },
  prologueDone() { chapter.begin(); play() },
  pause,
  unpause() { sound.wake(); play() },
  restart() { store.set(SAVE, null); chapter = new Chapter(); screen.hush(); mode = 'prologue'; screen.showPrologue() },
  language() { settings.language = settings.language === 'si' ? 'en' : 'si'; saveSettings() },
  mute() { sound.wake(); settings.muted = sound.muted = !settings.muted; saveSettings() },
  act() { controls.press() },
  dive(held) { controls.diveHeld = held },
})
const controls = new Controls(canvas, {
  pause() { if (mode === 'play') pause(); else if (mode === 'paused') { sound.wake(); play() } },
  touch() { screen.touch = true },
  stick(at) { screen.stickAt(at) },
})
screen.touch = matchMedia('(pointer: coarse)').matches

function saveSettings() { store.set(SETTINGS, JSON.stringify(settings)); screen.set(settings.language, settings.muted) }
function play() { mode = 'play'; controls.enabled = true; screen.showPlay(); (document.activeElement as HTMLElement | null)?.blur() }
function pause() {
  if (mode !== 'play') return
  mode = 'paused'; controls.enabled = false; controls.release(); sound.sleep(); screen.showPaused()
}

function react(event: GameEvent) {
  stage!.react(event, chapter.state)
  switch (event.type) {
    case 'line': screen.say(event.id); break
    case 'checkpoint': store.set(SAVE, JSON.stringify(chapter.toSave())); break
    case 'pod': sound.found(); break
    case 'light': sound.spirit(); break
    case 'cloth': sound.cloth(); break
    case 'warned': sound.warned(); break
    case 'enter': case 'leave': screen.blink(); sound.splash(0.5); break
    case 'approach': sound.footsteps(); break
    case 'look': sound.look(); break
    case 'caught': sound.caught(); break
    case 'retry': screen.hush(); break
    case 'scene':
      screen.hush()
      if (event.scene === 'lights') sound.spirit()
      if (event.scene === 'warning') sound.alarm()
      if (event.scene === 'epilogue') finish()
  }
}

function finish() {
  mode = 'ending'; controls.enabled = false; controls.release()
  const s = chapter.state
  store.set(RESULT, JSON.stringify({ saved: s.friends.filter(f => f.mood !== 'playing').map(f => f.name), clothKept: s.cloth === 'worn' }))
  store.set(SAVE, null)
  screen.showEnding(s)
}

let last = 0, titleSeconds = 0, wasUnder = false, slowFrames = 0
function frame(now: number) {
  requestAnimationFrame(frame)
  const passed = (now - last) / 1000, dt = Math.min(0.05, passed)
  last = now
  if (!stage) return
  if (mode === 'play') {
    const look = controls.takeLook()
    if (look.x || look.y) stage.view.look(look.x, look.y)
    chapter.step(controls.read(stage.view.yaw), dt)
    for (const event of chapter.takeEvents()) react(event)
    // A steady run of slow frames means the picture is too fine for this machine.
    slowFrames = passed > 0.03 && passed < 0.5 ? slowFrames + 1 : Math.max(0, slowFrames - 2)
    if (slowFrames > 45) { stage.coarser(); slowFrames = 0 }
  }
  titleSeconds += dt
  const s = chapter.state, p = s.player, onTitle = mode === 'title' || mode === 'prologue'
  stage.draw(chapter, mode === 'paused' ? 0 : dt, onTitle, titleSeconds)

  const under = !onTitle && isUnderWater(p)
  if (under !== wasUnder) { sound.setUnder(under); if (mode === 'play') sound.splash(under ? 0.7 : 0.45); wasUnder = under }
  sound.setPlace(onTitle ? 'day' : p.place === 'hollow' || s.scene === 'search' ? 'tree' : s.scene === 'warning' ? 'quiet' : s.scene === 'silence' || s.scene === 'epilogue' ? 'dusk' : 'day')
  const danger = s.scene === 'warning' ? 0.15 + 0.5 * Math.max(0, 1 - s.countdown / 30) : s.scene === 'search' && s.search.phase !== 'done' ? (s.search.phase === 'look' ? 0.8 : 0.3) : 0
  sound.update(dt, p.place === 'land' && mode === 'play' ? Math.hypot(p.vx, p.vz) : 0, mode === 'play' ? danger : 0)
  if (mode === 'play') screen.update(chapter, dt, (x, y, z) => stage!.project(x, y, z))
}

addEventListener('resize', () => stage?.resize())
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })

async function start() {
  // Let the loading text appear before the heavy work begins.
  await new Promise(done => setTimeout(done, 30))
  try {
    const { Stage } = await import('./view/stage')
    stage = new Stage(canvas, !matchMedia('(pointer: coarse)').matches)
    await stage.warmUp(chapter)
  } catch (error) {
    console.error(error)
    screen.showError()
    return
  }
  screen.showTitle(readSave(store.get(SAVE)) !== null)
  requestAnimationFrame(now => { last = now; frame(now) })
}
void start()

// Lets the automatic play test read the state. Only with ?debug in the address.
if (new URLSearchParams(location.search).has('debug')) {
  Object.assign(window, { game: { get chapter() { return chapter }, get stage() { return stage }, noInput } })
}
