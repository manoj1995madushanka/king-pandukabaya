/** Everything drawn over the 3D view: title, prologue, subtitles, goals, meters, markers, pause and the ending. */
import { type Chapter, type ChapterState, WARNING_SECONDS } from '../sim/chapter'
import { isUnderWater } from '../sim/player'
import type { Language, LineId } from '../text/lines'
import { lines, speakers } from '../text/lines'
import { prologue, ui } from '../text/ui'
import { homecoming, paintings, petalBand } from './paintings'

type Key = keyof typeof ui
export interface Actions { begin(): void; resumeSave(): void; prologueDone(): void; unpause(): void; pause(): void; restart(): void; language(): void; mute(): void; act(): void; dive(held: boolean): void }

const icon = (path: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`
const icons = {
  cloth: icon('<path d="M4 7q8-4 16 0v10q-8 4-16 0z"/><path d="M8 5.500v12.500"/>'),
  pod: icon('<path d="M5 8q7-4 14 0l-5 8h-4z"/><path d="M12 16v5"/>'),
  light: icon('<path d="M12 3q6 8 0 17q-6-9 0-17z"/>'),
  friend: icon('<circle cx="12" cy="7" r="4"/><path d="M5 21q1-9 7-9t7 9z"/>'),
  tree: icon('<path d="M10 21l1-8h2l1 8z"/><path d="M12 3q8 1 7 7t-7 4q-6 2-7-4t7-7z"/>'),
  home: icon('<path d="M3 12l9-8 9 8z"/><path d="M6 12v8h12v-8"/>'),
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
  private ending: ChapterState | null = null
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
        <button class="dive" data-part="dive" hidden></button>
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
    const dive = this.parts.dive!
    dive.addEventListener('pointerdown', e => { e.preventDefault(); dive.setPointerCapture(e.pointerId); actions.dive(true) })
    for (const type of ['pointerup', 'pointercancel'] as const) dive.addEventListener(type, () => actions.dive(false))
    this.draw()
  }

  private t(key: Key) { return ui[key][this.language] }

  // Pages --------------------------------------------------------------------

  showTitle(canContinue: boolean) { this.canContinue = canContinue; this.go('title') }
  showPrologue() { this.panel = 0; this.go('prologue') }
  showPlay() { this.go('play') }
  showPaused() { this.go('paused') }
  showError() { this.go('error') }
  showEnding(state: ChapterState) { this.ending = state; this.go('ending') }

  set(language: Language, muted: boolean) {
    this.language = language
    this.muted = muted
    this.draw()
    if (this.saying) this.writeLine(this.saying)
  }

  private go(view: Screen['view']) { this.view = view; this.draw() }

  private turnPage() {
    if (++this.panel >= prologue.length) this.actions.prologueDone()
    else this.draw()
  }

  private draw() {
    const page = this.parts.page!, button = (what: string, key: Key, main = false) => `<button data-do="${what}"${main ? ' class="main"' : ''}>${this.t(key)}</button>`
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
        page.innerHTML = `<figure>${paintings[this.panel]}<figcaption><p>${prologue[this.panel]![this.language]}</p><div class="row">${button('next', 'next', true)}${button('prologueDone', 'skip')}</div></figcaption></figure>`
        break
      case 'paused':
        page.innerHTML = `<div class="card"><h2>${this.t('paused')}</h2><p>${this.t(this.touch ? 'hintMoveTouch' : 'hintMove')}<br>${this.t(this.touch ? 'hintDiveTouch' : 'hintDive')}</p><div class="row">${button('unpause', 'resume', true)}${button('restart', 'restart')}</div>${small}</div>`
        break
      case 'ending': page.innerHTML = this.endingPage(button); break
      case 'play': page.innerHTML = ''; break
    }
    page.querySelector<HTMLElement>('button.main')?.focus({ preventScroll: true })
    this.parts.dive!.textContent = this.t('diveLabel')
    this.parts.breathText!.textContent = this.t('breath')
    this.parts.comingText!.textContent = this.t('coming')
    this.parts.seenText!.textContent = this.t('seen')
    this.parts.caughtText!.textContent = this.t('caught')
    this.parts.pauseButton!.setAttribute('aria-label', this.t('pauseLabel'))
  }

  private endingPage(button: (what: string, key: Key, main?: boolean) => string) {
    const s = this.ending!, name = (f: { name: LineSpeaker }) => speakers[f.name][this.language]
    const home = s.friends.filter(f => f.mood !== 'playing'), lost = s.friends.filter(f => f.mood === 'playing')
    const list = new Intl.ListFormat(this.language, { type: 'conjunction' })
    const fate = !lost.length ? this.t('endAll') : !home.length ? this.t('endNone')
      : this.t('endSome').replace('{home}', list.format(home.map(name))).replace('{lost}', list.format(lost.map(name)))
    return `<figure>${homecoming(home.map(f => f.name), s.cloth === 'worn')}<figcaption><p>${fate}</p><p>${this.t(s.cloth === 'worn' ? 'endClothKept' : 'endClothLeft')}</p><p class="quiet">${this.t('endNext')}</p><div class="row">${button('restart', 'again', true)}</div></figcaption></figure>`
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

  update(chapter: Chapter, dt: number, project: (x: number, y: number, z: number) => { x: number; y: number; z: number }) {
    this.sayLeft -= dt
    this.saidFor += dt
    if (this.sayLeft <= 0) {
      const next = this.queue.shift() ?? null
      this.saying = next
      this.saidFor = 0
      if (next) { this.writeLine(next); this.sayLeft = 1.5 + lines[next].en.length * 0.052 } else this.parts.line!.hidden = true
    }
    const s = chapter.state, p = s.player, set = (part: string, text: string) => { const el = this.parts[part]!; if (el.textContent !== text) el.textContent = text }
    const [goal, detail, hint] = this.goal(chapter)
    set('goal', goal); set('detail', detail); set('hint', hint)

    const showBreath = p.place !== 'land' && (p.breath < 0.995 || isUnderWater(p))
    this.parts.breath!.hidden = !showBreath
    this.parts.breath!.classList.toggle('low', p.breath < 0.3)
    this.parts.breathBar!.style.transform = `scaleX(${p.breath.toFixed(3)})`

    const coming = s.scene === 'warning' && s.countdown > 0
    this.parts.coming!.hidden = !coming
    if (coming) { this.parts.comingBar!.style.transform = `scaleX(${(s.countdown / WARNING_SECONDS).toFixed(3)})`; this.parts.coming!.classList.toggle('low', s.countdown < 17) }
    this.parts.seen!.hidden = s.seen < 0.02 || s.caught > 0
    this.parts.danger!.style.opacity = String(Math.max(s.seen, s.scene === 'search' && s.search.phase === 'look' ? 0.28 : 0))
    this.parts.caught!.classList.toggle('on', s.caught > 0)

    const action = chapter.action, prompt = this.parts.prompt!
    prompt.hidden = !action
    if (action) {
      const text = action.kind === 'warn' ? `${this.t('actWarn')} ${speakers[s.friends[action.friend]!.name][this.language]}`
        : this.t(({ dropCloth: 'actDropCloth', takeCloth: 'actTakeCloth', enterTree: 'actEnterTree', leaveTree: 'actLeaveTree' } as const)[action.kind])
      const label = this.touch ? text : `E  ${text}`
      if (prompt.dataset.label !== label) { prompt.dataset.label = label; prompt.innerHTML = this.touch ? text : `<kbd>E</kbd>${text}` }
    }
    this.parts.dive!.hidden = !this.touch || p.place === 'land'
    this.placeMarkers(chapter, project)
  }

  private goal(chapter: Chapter): [string, string, string] {
    const s = chapter.state, inTree = s.player.place === 'hollow', dive = this.t(this.touch ? 'hintDiveTouch' : 'hintDive')
    switch (s.scene) {
      case 'morning': return [this.t('goalPond'), '', this.t(this.touch ? 'hintMoveTouch' : 'hintMove')]
      case 'diving': return s.cloth === 'worn' ? [this.t('goalCloth'), '', ''] : [this.t('goalPods'), `${s.pods.filter(Boolean).length} / ${s.pods.length}`, dive]
      case 'lights': return inTree ? [this.t('goalRest'), '', ''] : [this.t('goalLights'), '', dive]
      case 'warning':
        if (inTree) return [this.t('goalOut'), '', '']
        if (s.countdown <= 0) return [this.t('goalLate'), '', dive]
        return [this.t('goalWarn'), `${this.t('friends')} ${chapter.saved} / ${s.friends.length}`, s.cloth === 'ground' ? this.t('clothLeft') : '']
      case 'search': return [this.t('goalHide'), '', dive]
      case 'silence': return [this.t(inTree ? 'goalLeave' : 'goalHome'), '', '']
      default: return ['', '', '']
    }
  }

  private placeMarkers(chapter: Chapter, project: (x: number, y: number, z: number) => { x: number; y: number; z: number }) {
    const p = chapter.state.player, targets = p.place === 'hollow' || chapter.state.caught ? [] : chapter.targets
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
      const far = `${Math.round(Math.hypot(target.x - p.x, target.z - p.z))} m`
      if (el.lastElementChild!.textContent !== far) el.lastElementChild!.textContent = far
    })
  }
}

type LineSpeaker = keyof typeof speakers
