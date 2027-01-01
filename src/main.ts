import '@fontsource/abhaya-libre/latin-500.css'
import '@fontsource/abhaya-libre/latin-800.css'
import '@fontsource/abhaya-libre/sinhala-500.css'
import '@fontsource/abhaya-libre/sinhala-800.css'
import '@fontsource/yaldevi/latin-500.css'
import '@fontsource/yaldevi/sinhala-500.css'
import './style.css'
import type { Air } from './audio/chapter-sound'
import { Sound } from './audio/sound'
import { chapterAfter, type ChapterInfo, chapterInfo, chapters, readSave, resultKey, type StoredResults, suggested } from './chapters'
import type { GameEvent, Save } from './sim/chapter'
import { noInput } from './sim/player'
import type { Language } from './text/lines'
import { Controls } from './ui/controls'
import { Screen } from './ui/screen'
import type { Stage } from './view/stage'

const SAVE = 'pandukabhaya.save', SETTINGS = 'pandukabhaya.settings'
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
const rich = !matchMedia('(pointer: coarse)').matches
const results: StoredResults = id => store.get(resultKey(id))
const savedGame = () => readSave(store.get(SAVE))
/** The chapter that is open, and the one whose scenery is on the stage. */
let info: ChapterInfo = chapterInfo(savedGame()?.chapter ?? suggested(results).id)
let onStage = info
let chapter = info.start(null, results)
let mode: 'title' | 'prologue' | 'play' | 'paused' | 'ending' = 'title'
let stage: Stage | null = null

const screen = new Screen(document.querySelector<HTMLElement>('#ui')!, settings.language, settings.muted, {
  begin() { sound.wake(); void openChapter(suggested(results)) },
  resumeSave() { sound.wake(); const save = savedGame(); void openChapter(save ? chapterInfo(save.chapter) : suggested(results), save) },
  open(id) { sound.wake(); void openChapter(chapterInfo(id)) },
  toTitle() { sound.wake(); toTitle() },
  prologueDone() { chapter.begin(); play() },
  pause,
  unpause() { sound.wake(); play() },
  restart() { sound.wake(); store.set(SAVE, null); screen.hush(); void openChapter(info) },
  language() { sound.voice.stop(); settings.language = settings.language === 'si' ? 'en' : 'si'; saveSettings() },
  mute() { sound.wake(); settings.muted = sound.muted = !settings.muted; saveSettings() },
  act() { controls.press() },
  choose(answer) { controls.choose(answer) },
  down(held) { controls.downHeld = held },
  hold(held) { controls.actHeld = held },
  turn(dx, dy) { controls.turn(dx, dy, true) },
  order() { controls.order() },
  read(...texts) { return sound.voice.read(...(settings.muted ? [] : texts)) },
})
const controls = new Controls(canvas, {
  pause() { if (mode === 'play') pause(); else if (mode === 'paused') { sound.wake(); play() } },
  touch() { screen.touch = true },
  stick(at) { screen.stickAt(at) },
})
screen.touch = !rich

function saveSettings() { store.set(SETTINGS, JSON.stringify(settings)); screen.set(settings.language, settings.muted) }

function toTitle() {
  mode = 'title'; controls.enabled = false; controls.release(); screen.hush()
  info = onStage
  chapter = info.start(null, results)
  screen.showTitle({ chapters: chapters.map(c => ({ id: c.id, title: c.title, finished: results(c.id) !== null })), begin: suggested(results).id, resume: savedGame()?.chapter ?? null })
}

/** Lets the page show a text before heavy work begins. */
const breathe = () => new Promise(done => setTimeout(done, 30))

/** Opens a chapter from its first panel, or goes on from a save. Its scenery is fetched when it is first needed. */
async function openChapter(next: ChapterInfo, save: Save | null = null) {
  sound.voice.stop()
  if (next !== onStage) {
    mode = 'title'
    screen.showLoading()
    try {
      const [scenery] = await Promise.all([next.scenery(rich), breathe()])
      stage!.change(scenery)
      onStage = next
      chapter = next.start(save, results)
      await stage!.warmUp(chapter.state)
    } catch (error) {
      console.error(error)
      screen.showError('loadFailed')
      return
    }
  }
  info = next
  chapter = next.start(save, results)
  stage!.view.face(chapter.state.player)
  const opening = save ? [] : info.pages.opening(chapter.state)
  if (!settings.muted) void sound.voice.prepare([...opening.map(panel => panel.text), ...info.lines].map(text => text[settings.language]))
  if (save) play()
  else { mode = 'prologue'; screen.showOpening(opening) }
}

function play() { mode = 'play'; controls.enabled = true; screen.showPlay(); (document.activeElement as HTMLElement | null)?.blur() }
function pause() {
  if (mode !== 'play') return
  mode = 'paused'; controls.enabled = false; controls.release(); sound.sleep(); screen.showPaused(info.pages.controls)
}

function react(event: GameEvent) {
  stage!.react(event, chapter.state)
  switch (event.type) {
    case 'line': screen.say(event.id); break
    case 'checkpoint': store.set(SAVE, JSON.stringify(chapter.toSave())); break
    case 'moment': info.sound.moments[event.name]?.(sound, chapter); break
    case 'blink': screen.blink(); stage!.view.face(chapter.state.player); break
    case 'caught': sound.caught(); break
    case 'retry': case 'quiet': screen.hush(); break
    case 'scene':
      screen.hush()
      info.sound.scenes[event.scene]?.(sound, chapter)
      if (event.scene === 'epilogue') finish()
  }
}

function finish() {
  mode = 'ending'; controls.enabled = false; controls.release()
  const result = chapter.result!, { pages, id } = info
  store.set(resultKey(id), JSON.stringify(result))
  store.set(SAVE, null)
  screen.showEnding(language => pages.ending(result, language), chapterAfter(id))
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
    controls.clickActs = chapter.hud.act === 'strikeLabel'
    chapter.step(controls.read(stage.view.yaw, stage.view.aim), dt)
    for (const event of chapter.takeEvents()) react(event)
    // A steady run of slow frames means the picture is too fine for this machine.
    slowFrames = passed > 0.03 && passed < 0.5 ? slowFrames + 1 : Math.max(0, slowFrames - 2)
    if (slowFrames > 45) { stage.coarser(); slowFrames = 0 }
  }
  titleSeconds += dt
  const p = chapter.state.player, onTitle = mode === 'title' || mode === 'prologue', playing = mode === 'play'
  stage.draw(chapter.state, mode === 'paused' ? 0 : dt, onTitle, titleSeconds)

  const air: Air = onTitle ? { place: 'day', danger: 0, under: false } : info.sound.air(chapter)
  if (air.under !== wasUnder) { sound.setUnder(air.under); if (playing) sound.splash(air.under ? 0.7 : 0.45); wasUnder = air.under }
  sound.update(dt, p.place === 'land' && playing ? Math.hypot(p.vx, p.vz) : 0, playing ? air : { ...air, danger: 0, sources: {} }, { x: p.x, z: p.z, yaw: stage.view.yaw })
  if (playing) screen.update(chapter, dt, (x, y, z) => stage!.project(x, y, z))
}

addEventListener('resize', () => stage?.resize())
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })

async function start() {
  await breathe()
  sound.voice.load().catch(error => console.error(error))
  try {
    const [{ Stage }, scenery] = await Promise.all([import('./view/stage'), info.scenery(rich)])
    stage = new Stage(canvas, rich, scenery)
    await stage.warmUp(chapter.state)
  } catch (error) {
    console.error(error)
    screen.showError('noWebgl')
    return
  }
  toTitle()
  requestAnimationFrame(now => { last = now; frame(now) })
}
void start()

// Lets the automatic play test read the state. Only with ?debug in the address.
if (new URLSearchParams(location.search).has('debug')) {
  Object.assign(window, { game: { get chapter() { return chapter }, get stage() { return stage }, sound, noInput } })
}
