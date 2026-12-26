/** Everything drawn over the 3D view: title, prologue, subtitles, goals, meters, markers, pause and the ending. */
import type { Chapter, Hud, Marker } from '../sim/chapter'
import type { Language, LineId } from '../text/lines'
import { lines, speakers } from '../text/lines'
import { type TextId, ui } from '../text/ui'
import type { Ending, Panel } from './chapter-pages'
import { petalBand } from './paintings'

type Project = (x: number, y: number, z: number) => { x: number; y: number; z: number }
export interface Actions { begin(): void; resumeSave(): void; prologueDone(): void; unpause(): void; pause(): void; restart(): void; language(): void; mute(): void; act(): void; down(held: boolean): void }

const icon = (path: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`
const icons: Record<Marker['kind'], string> = {
  cloth: icon('<path d="M4 7q8-4 16 0v10q-8 4-16 0z"/><path d="M8 5.500v12.500"/>'),
  pod: icon('<path d="M5 8q7-4 14 0l-5 8h-4z"/><path d="M12 16v5"/>'),
  light: icon('<path d="M12 3q6 8 0 17q-6-9 0-17z"/>'),
  friend: icon('<circle cx="12" cy="7" r="4"/><path d="M5 21q1-9 7-9t7 9z"/>'),
  tree: icon('<path d="M10 21l1-8h2l1 8z"/><path d="M12 3q8 1 7 7t-7 4q-6 2-7-4t7-7z"/>'),
  home: icon('<path d="M3 12l9-8 9 8z"/><path d="M6 12v8h12v-8"/>'),
  camp: icon('<path d="M12 4q5 5 4 9a4 4 0 0 1-8 0q0-3 2-4 0 2 2 2 1-3 0-7z"/><path d="M5 21l14-3M5 18l14 3"/>'),
  track: icon('<path d="M11 4q-6 4-4 14h4zM13 4q6 4 4 14h-4z"/>'),
  deer: icon('<path d="M8 21l1-8q-3-2-2-5l5 1 5-1q1 3-2 5l1 8z"/><path d="M9 8L6 3M15 8l3-5M7.500 5.500L4 6M16.500 5.500L20 6"/>'),
  sena: icon('<circle cx="12" cy="7" r="4"/><path d="M5 21q1-9 7-9t7 9z"/>'),
  flute: icon('<path d="M4 17L19 4l2 2L6 19z"/>'),
}

export class Screen {
  private readonly parts: Record<string, HTMLElement> = {}
  private readonly markers: HTMLElement[] = []
  private readonly queue: LineId[] = []
  private saying: LineId | null = null
  private sayLeft = 0
  private saidFor = 0
  private panel = 0
  private view: 'loading' | 'title' | 'prologue' | 'play' | 'paused' | 'ending' | 'error' = 'loading'
  private canContinue = false
  private opening: readonly Panel[] = []
  private ending: ((language: Language) => Ending) | null = null
  touch = false

  constructor(root: HTMLElement, public language: Language, private muted: boolean, private readonly actions: Actions) {
    document.documentElement.style.setProperty('--petals', petalBand)
    root.innerHTML = `
      <div class="hud" data-part="hud" hidden>
        <div data-part="markers"></div>
        <div class="goal"><strong data-part="goal"></strong><span data-part="detail"></span><em data-part="hint"></em></div>
        <button class="corner" data-do="pause" data-part="pauseButton">II</button>
        <div class="coming" data-part="coming" hidden><span data-part="comingText"></span><i><b data-part="comingBar"></b></i></div>
        <div class="seen" data-part="seen" hidden>${icon('<path d="M2 12q10-9 20 0q-10 9-20 0z"/><circle cx="12" cy="12" r="3.400"/>')}<span data-part="seenText"></span></div>
        <div class="breath" data-part="breath" hidden><span data-part="breathText"></span><i><b data-part="breathBar"></b></i></div>
        <button class="prompt" data-do="act" data-part="prompt" hidden></button>
        <div class="stick" data-part="stick" hidden><b data-part="knob"></b></div>
        <button class="down" data-part="down" hidden></button>
      </div>
      <p class="line" data-part="line" aria-live="polite" hidden></p>
      <div class="danger" data-part="danger"></div>
      <div class="blink" data-part="blink"></div>
      <div class="caught" data-part="caught"><p data-part="caughtText"></p></div>
      <main class="page" data-part="page"></main>`
    root.querySelectorAll<HTMLElement>('[data-part]').forEach(el => (this.parts[el.dataset.part!] = el))
    root.addEventListener('click', e => {
      const what = (e.target as HTMLElement).closest<HTMLElement>('[data-do]')?.dataset.do
      if (what === 'next') this.turnPage()
      else if (what) (actions as unknown as Record<string, () => void>)[what]?.()
    })
    const down = this.parts.down!
    down.addEventListener('pointerdown', e => { e.preventDefault(); down.setPointerCapture(e.pointerId); actions.down(true) })
    for (const type of ['pointerup', 'pointercancel'] as const) down.addEventListener(type, () => actions.down(false))
    this.draw()
  }

  private t(key: TextId) { return ui[key][this.language] }
  /** Some hints read differently for fingers than for keys. */
  private hint(key: TextId) { return this.t(this.touch && `${key}Touch` in ui ? `${key}Touch` as TextId : key) }

  // Pages --------------------------------------------------------------------

  showTitle(canContinue: boolean) { this.canContinue = canContinue; this.go('title') }
  showOpening(panels: readonly Panel[]) { this.opening = panels; this.panel = 0; this.go('prologue') }
  showPlay() { this.go('play') }
  showPaused() { this.go('paused') }
  showError() { this.go('error') }
  showEnding(ending: (language: Language) => Ending) { this.ending = ending; this.go('ending') }

  set(language: Language, muted: boolean) {
    this.language = language
    this.muted = muted
    this.draw()
    if (this.saying) this.writeLine(this.saying)
  }

  private go(view: Screen['view']) { this.view = view; this.draw() }

  private turnPage() {
    if (++this.panel >= this.opening.length) this.actions.prologueDone()
    else this.draw()
  }

  private draw() {
    const page = this.parts.page!, button = (what: string, key: TextId, main = false) => `<button data-do="${what}"${main ? ' class="main"' : ''}>${this.t(key)}</button>`
    const small = `<div class="row small"><button data-do="language" lang="${this.language === 'si' ? 'en' : 'si'}">${this.t('otherLanguage')}</button><button data-do="mute">${this.t(this.muted ? 'soundOff' : 'soundOn')}</button></div>`
    document.documentElement.lang = this.language
    this.parts.hud!.hidden = this.view !== 'play' && this.view !== 'paused'
    page.className = `page ${this.view}`
    page.hidden = this.view === 'play'
    const other: Language = this.language === 'si' ? 'en' : 'si'
    switch (this.view) {
      case 'loading': page.innerHTML = `<p class="quiet">${this.t('loading')}</p>`; break
      case 'error': page.innerHTML = `<p class="quiet">${this.t('noWebgl')}</p>`; break
      case 'title':
        page.innerHTML = `<div class="names"><h1>${this.t('title')}</h1><p class="second" lang="${other}">${ui.title[other]}</p><p class="sub">${this.t('subtitle')}</p>
          <div class="row">${this.canContinue ? button('resumeSave', 'continue', true) + button('begin', 'begin') : button('begin', 'begin', true)}</div>${small}</div>`
        break
      case 'prologue':
        page.innerHTML = `<figure>${this.opening[this.panel]!.painting}<figcaption><p>${this.opening[this.panel]!.text[this.language]}</p><div class="row">${button('next', 'next', true)}${button('prologueDone', 'skip')}</div></figcaption></figure>`
        break
      case 'paused':
        page.innerHTML = `<div class="card"><h2>${this.t('paused')}</h2><p>${this.hint('hintMove')}<br>${this.hint('hintDive')}</p><div class="row">${button('unpause', 'resume', true)}${button('restart', 'restart')}</div>${small}</div>`
        break
      case 'ending': {
        const { painting, lines, next } = this.ending!(this.language)
        page.innerHTML = `<figure>${painting}<figcaption>${lines.map(text => `<p>${text}</p>`).join('')}<p class="quiet">${this.t(next)}</p><div class="row">${button('restart', 'again', true)}</div></figcaption></figure>`
        break
      }
      case 'play': page.innerHTML = ''; break
    }
    page.querySelector<HTMLElement>('button.main')?.focus({ preventScroll: true })
    this.parts.breathText!.textContent = this.t('breath')
    this.parts.seenText!.textContent = this.t('seen')
    this.parts.caughtText!.textContent = this.t('caught')
    this.parts.pauseButton!.setAttribute('aria-label', this.t('pauseLabel'))
  }

  // Moments ------------------------------------------------------------------

  say(id: LineId) {
    // Something new has happened: do not let an old line hold it up.
    if (this.saying && this.saidFor > 0.8) this.sayLeft = Math.min(this.sayLeft, 0.9)
    this.queue.push(id)
    while (this.queue.length > 3) this.queue.shift()
  }
  hush() { this.queue.length = 0; this.sayLeft = 0; this.saying = null; this.parts.line!.hidden = true }

  /** A short dark blink that hides a jump of the camera. */
  blink() { const el = this.parts.blink!; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on') }

  stickAt(at: { x: number; y: number; dx: number; dy: number } | null) {
    const stick = this.parts.stick!
    stick.hidden = !at
    if (!at) return
    stick.style.transform = `translate(${at.x}px, ${at.y}px)`
    this.parts.knob!.style.transform = `translate(${at.dx * 40}px, ${at.dy * 40}px)`
  }

  private writeLine(id: LineId) {
    const line = lines[id], el = this.parts.line!
    el.hidden = false
    el.dataset.speaker = line.speaker
    el.innerHTML = `<b>${speakers[line.speaker][this.language]}</b> ${line[this.language]}`
  }

  update({ hud, state }: Chapter, dt: number, project: Project) {
    this.sayLeft -= dt
    this.saidFor += dt
    if (this.sayLeft <= 0) {
      const next = this.queue.shift() ?? null
      this.saying = next
      this.saidFor = 0
      if (next) { this.writeLine(next); this.sayLeft = 1.5 + lines[next].en.length * 0.052 } else this.parts.line!.hidden = true
    }
    const set = (part: string, text: string) => { const el = this.parts[part]!; if (el.textContent !== text) el.textContent = text }
    const { count, clock } = hud, seen = state.caught ? 0 : state.seen
    set('goal', hud.goal ? this.t(hud.goal) : '')
    set('detail', count ? `${count.label ? `${this.t(count.label)} ` : ''}${count.done} / ${count.of}` : '')
    set('hint', hud.hint ? this.hint(hud.hint) : '')

    this.parts.breath!.hidden = hud.breath === null
    if (hud.breath !== null) this.showBar('breath', hud.breath, hud.breath < 0.3)
    this.parts.coming!.hidden = !clock
    if (clock) { set('comingText', this.t(clock.text)); this.showBar('coming', clock.left, clock.low) }
    this.parts.seen!.hidden = seen < 0.02
    this.parts.danger!.style.opacity = String(Math.max(state.seen, hud.danger))
    this.parts.caught!.classList.toggle('on', state.caught > 0)

    this.showPrompt(hud.prompt)
    this.parts.down!.hidden = !this.touch || !hud.down
    if (hud.down) set('down', this.t(hud.down))
    this.placeMarkers(hud.markers, state.player, project)
  }

  private showBar(part: 'breath' | 'coming', full: number, low: boolean) {
    this.parts[`${part}Bar`]!.style.transform = `scaleX(${full.toFixed(3)})`
    this.parts[part]!.classList.toggle('low', low)
  }

  private showPrompt(action: Hud['prompt']) {
    const prompt = this.parts.prompt!
    prompt.hidden = !action
    if (!action) return
    const text = action.who ? `${this.t(action.text)} ${speakers[action.who][this.language]}` : this.t(action.text)
    const label = this.touch ? text : `E  ${text}`
    if (prompt.dataset.label !== label) { prompt.dataset.label = label; prompt.innerHTML = this.touch ? text : `<kbd>E</kbd>${text}` }
  }

  private placeMarkers(targets: readonly Marker[], from: { x: number; z: number }, project: Project) {
    while (this.markers.length < targets.length) {
      const el = document.createElement('div')
      el.className = 'marker'
      this.parts.markers!.append(el)
      this.markers.push(el)
    }
    this.markers.forEach((el, i) => {
      const target = targets[i]
      el.hidden = !target
      if (!target) return
      if (el.dataset.kind !== target.kind) { el.dataset.kind = target.kind; el.innerHTML = `${icons[target.kind]}<span></span>` }
      const at = project(target.x, target.y, target.z)
      let { x, y } = at
      const behind = at.z > 1
      if (behind) { x = 1 - x; y = 0.92 }
      // Keep it on screen when the target is out of view.
      const out = behind || x < 0.05 || x > 0.95 || y < 0.14 || y > 0.86
      if (out && !behind) y = Math.min(0.8, Math.max(0.16, 150 / innerHeight, y))
      if (behind) x = x < 0.5 ? 0.05 : 0.95, y = 0.5
      x = Math.min(0.95, Math.max(0.05, x))
      el.classList.toggle('out', out)
      el.style.transform = `translate(${(x * innerWidth).toFixed(1)}px, ${(y * innerHeight).toFixed(1)}px)`
      const far = `${Math.round(Math.hypot(target.x - from.x, target.z - from.z))} m`
      if (el.lastElementChild!.textContent !== far) el.lastElementChild!.textContent = far
    })
  }
}
