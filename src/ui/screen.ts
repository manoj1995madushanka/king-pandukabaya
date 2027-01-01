/** Everything drawn over the 3D view: title, prologue, subtitles, goals, meters, markers, pause and the ending. */
import type { Chapter, ChapterId, Hud, Marker } from '../sim/chapter'
import type { Language, LineId } from '../text/lines'
import { lines, speakers } from '../text/lines'
import { type TextId, ui } from '../text/ui'
import type { Ending, Panel } from './chapter-pages'
import { petalBand } from './paintings'
import { Subtitles } from './subtitles'

type Project = (x: number, y: number, z: number) => { x: number; y: number; z: number }
export interface Actions {
  begin(): void; resumeSave(): void; open(chapter: ChapterId): void; toTitle(): void
  prologueDone(): void; unpause(): void; pause(): void; restart(): void; language(): void; mute(): void
  act(): void; choose(answer: 0 | 1): void; down(held: boolean): void
  /** Act is held down, or let go. While it is held, the thumb turns the view. */
  hold(held: boolean): void; turn(dx: number, dy: number): void
  /** Gives his men the other order. */
  order(): void
  /** Reads texts aloud, in place of what is being read. Returns for how many seconds, or 0 if nothing is heard. */
  read(...texts: string[]): number
}
export interface TitlePage {
  chapters: readonly { id: ChapterId; title: TextId; finished: boolean }[]
  /** Which chapter Begin starts, and which one Continue goes on with. */
  begin: ChapterId
  resume: ChapterId | null
}

const icon = (path: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`
const icons: Record<Marker['kind'], string> = {
  cloth: icon('<path d="M4 7q8-4 16 0v10q-8 4-16 0z"/><path d="M8 5.500v12.500"/>'),
  pod: icon('<path d="M5 8q7-4 14 0l-5 8h-4z"/><path d="M12 16v5"/>'),
  light: icon('<path d="M12 3q6 8 0 17q-6-9 0-17z"/>'),
  friend: icon('<circle cx="12" cy="7" r="4"/><path d="M5 21q1-9 7-9t7 9z"/>'),
  tree: icon('<path d="M10 21l1-8h2l1 8z"/><path d="M12 3q8 1 7 7t-7 4q-6 2-7-4t7-7z"/>'),
  home: icon('<path d="M3 12l9-8 9 8z"/><path d="M6 12v8h12v-8"/>'),
  camp: icon('<path d="M12 4q5 5 4 9a4 4 0 0 1-8 0q0-3 2-4 0 2 2 2 1-3 0-7z"/><path d="M5 21l14-3M5 18l14 3"/>'),
  pot: icon('<path d="M8 4h8l-1 3q5 3 4 8-1 6-7 6t-7-6q-1-5 4-8z"/>'),
  tank: icon('<path d="M2 9q5-5 10 0t10 0v3q-5 5-10 0t-10 0zM2 16q5-5 10 0t10 0v3q-5 5-10 0t-10 0z"/>'),
  forest: icon('<path d="M12 2l7 9h-4l5 7H4l5-7H5z"/><path d="M12 18v4"/>'),
  rice: icon('<path d="M12 22q-1-9 0-19"/><path d="M12 4q5 1 4 6-4 0-4-6zM12 10q5 1 4 6-4 0-4-6zM12 7q-5 1-4 6 4 0 4-6zM12 13q-5 1-4 6 4 0 4-6z"/>'),
  stone: icon('<path d="M3 18l3-9 6-4 7 4 2 8-5 3H6z"/>'),
  child: icon('<circle cx="12" cy="8" r="5"/><path d="M7 21q0-7 5-7t5 7z"/>'),
  mountain: icon('<path d="M1 20L9 5l4 7 3-4 7 12z"/>'),
  track: icon('<path d="M11 4q-6 4-4 14h4zM13 4q6 4 4 14h-4z"/>'),
  deer: icon('<path d="M8 21l1-8q-3-2-2-5l5 1 5-1q1 3-2 5l1 8z"/><path d="M9 8L6 3M15 8l3-5M7.500 5.500L4 6M16.500 5.500L20 6"/>'),
  sena: icon('<circle cx="12" cy="7" r="4"/><path d="M5 21q1-9 7-9t7 9z"/>'),
  flute: icon('<path d="M4 17L19 4l2 2L6 19z"/>'),
  wagon: icon('<path d="M2 7h17v6H2z"/><path d="M19 11l4 2"/><circle cx="7" cy="17" r="4"/><circle cx="16" cy="17" r="4"/>'),
  leaf: icon('<path d="M12 2q8 6 7 12-1 5-6 6v2h-2v-2q-5-1-6-6Q4 8 12 2z"/>'),
  bowl: icon('<path d="M3 11h18q-1 8-6 9H9q-5-1-6-9z"/><path d="M7 8q5-6 10 0z"/>'),
  flag: icon('<path d="M5 2h2v20H5z"/><path d="M8 3h13l-4 5 4 5H8z"/>'),
  canda: icon('<path d="M12 1l2.500 3v10h-5V4z"/><path d="M6 14h12v2.500H6zM10.500 16.500h3V23h-3z"/>'),
  boat: icon('<path d="M1 14h22q-3 6-8 6H8q-5 0-7-6z"/><path d="M11 3h2v11h-2z"/>'),
}

/** What an answer means, in small letters above it. In Chapter 2 every pair is the same: he hides it, or he tells it. */
const answerLabels: Partial<Record<LineId, TextId>> = { 'aba.vow': 'choicePromise', 'aba.try': 'choiceTry' }

export class Screen {
  private readonly parts: Record<string, HTMLElement> = {}
  private readonly markers: HTMLElement[] = []
  private readonly subtitles = new Subtitles(id => this.actions.read(lines[id][this.language]))
  private written: LineId | null = null
  private panel = 0
  private view: 'loading' | 'title' | 'prologue' | 'play' | 'paused' | 'ending' | 'error' = 'loading'
  private titlePage: TitlePage = { chapters: [], begin: 'pond', resume: null }
  private controls: readonly TextId[] = []
  private error: TextId = 'noWebgl'
  private opening: readonly Panel[] = []
  private ending: ((language: Language) => Ending) | null = null
  private following: { id: ChapterId; title: TextId } | null = null
  touch = false

  constructor(root: HTMLElement, public language: Language, private muted: boolean, private readonly actions: Actions) {
    document.documentElement.style.setProperty('--petals', petalBand)
    root.innerHTML = `
      <div class="hud" data-part="hud" hidden>
        <div data-part="markers"></div>
        <div class="aim" data-part="aim" hidden><i></i></div>
        <div class="goal" data-part="goalBox"><strong data-part="goal"></strong><span data-part="detail"></span><em data-part="hint"></em></div>
        <button class="corner" data-do="pause" data-part="pauseButton">II</button>
        <div class="tune" data-part="tune" hidden><span data-part="tuneText"></span>${icon('<path d="M2.500 19.500L14 9l1.800 1.900L4 21.500z"/><path d="M16 6.500a4 4 0 0 1 2.500 3"/><path d="M17.500 3.700a7 7 0 0 1 4 5"/><path d="M4 4l16 16"/>')}</div>
        <div class="coming" data-part="coming" hidden><span data-part="comingText"></span><i><b data-part="comingBar"></b></i></div>
        <div class="seen" data-part="seen" hidden>${icon('<path d="M2 12q10-9 20 0q-10 9-20 0z"/><circle cx="12" cy="12" r="3.400"/>')}<span data-part="seenText"></span></div>
        <div class="breath" data-part="breath" hidden><span data-part="breathText"></span><i><b data-part="breathBar"></b></i></div>
        <div class="footing" data-part="footing" hidden><span data-part="footingText"></span><i><b data-part="footingBar"></b></i></div>
        <button class="prompt" data-do="act" data-part="prompt" hidden></button>
        <div class="choice" data-part="choice" role="group" hidden></div>
        <div class="stick" data-part="stick" hidden><b data-part="knob"></b></div>
        <div class="order" data-part="orderBox" hidden><span class="men" data-part="menBox">${icons.friend}<b data-part="men"></b></span><button data-part="order"></button></div>
        <div class="thumb"><button class="strike" data-part="act" hidden></button><button data-part="down" hidden></button></div>
      </div>
      <p class="line" data-part="line" aria-live="polite" hidden></p>
      <div class="danger" data-part="danger"></div>
      <div class="blink" data-part="blink"></div>
      <div class="caught" data-part="caught"><p data-part="caughtText"></p></div>
      <main class="page" data-part="page"></main>`
    root.querySelectorAll<HTMLElement>('[data-part]').forEach(el => (this.parts[el.dataset.part!] = el))
    root.addEventListener('click', e => {
      const { do: what, chapter, answer } = (e.target as HTMLElement).closest<HTMLElement>('[data-do]')?.dataset ?? {}
      if (what === 'next') this.turnPage()
      else if (what === 'open') actions.open(chapter as ChapterId)
      else if (what === 'choose') actions.choose(answer === '0' ? 0 : 1)
      else if (what) (actions as unknown as Record<string, () => void>)[what]?.()
    })
    const { down, act, order } = this.parts as { down: HTMLElement; act: HTMLElement; order: HTMLElement }, thumb = { x: 0, y: 0 }
    const holds = (button: HTMLElement, held: (now: boolean, e: PointerEvent) => void) => {
      button.addEventListener('pointerdown', e => { e.preventDefault(); button.setPointerCapture(e.pointerId); held(true, e) })
      for (const type of ['pointerup', 'pointercancel'] as const) button.addEventListener(type, e => held(false, e))
    }
    holds(down, held => actions.down(held))
    // As soon as it is touched: the other thumb may be walking, and then a browser makes no click of it.
    holds(order, held => { if (held) actions.order() })
    holds(act, (held, e) => { Object.assign(thumb, { x: e.clientX, y: e.clientY }); if (held) actions.act(); actions.hold(held) })
    act.addEventListener('pointermove', e => {
      if (!act.hasPointerCapture(e.pointerId)) return
      actions.turn(e.clientX - thumb.x, e.clientY - thumb.y)
      Object.assign(thumb, { x: e.clientX, y: e.clientY })
    })
    this.draw()
  }

  private t(key: TextId) { return ui[key][this.language] }
  /** Some hints read differently for fingers than for keys. */
  private hint(key: TextId) { return this.t(this.touch && `${key}Touch` in ui ? `${key}Touch` as TextId : key) }

  // Pages --------------------------------------------------------------------

  showTitle(page: TitlePage) { this.titlePage = page; this.go('title') }
  showLoading() { this.go('loading') }
  showOpening(panels: readonly Panel[]) { this.opening = panels; this.panel = 0; this.go('prologue'); this.readPage() }
  showPlay() { this.go('play') }
  /** `controls` are the hints worth reading again in this chapter. */
  showPaused(controls: readonly TextId[]) { this.controls = controls; this.go('paused') }
  showError(error: 'noWebgl' | 'loadFailed') { this.error = error; this.go('error') }
  /** `following` is the next chapter, if there is one. */
  showEnding(ending: (language: Language) => Ending, following: { id: ChapterId; title: TextId } | null) { this.ending = ending; this.following = following; this.go('ending'); this.readPage() }

  set(language: Language, muted: boolean) {
    this.language = language
    this.muted = muted
    this.draw()
    this.readPage()
    if (this.subtitles.now) this.writeLine(this.subtitles.now)
  }

  private go(view: Screen['view']) { this.view = view; this.draw() }

  private turnPage() {
    if (++this.panel >= this.opening.length) this.actions.prologueDone()
    else { this.draw(); this.readPage() }
  }

  /** Reads the story on this page aloud, from its beginning. */
  private readPage() {
    if (this.view === 'prologue') this.actions.read(this.opening[this.panel]!.text[this.language])
    if (this.view === 'ending') this.actions.read(...this.ending!(this.language).lines)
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
      case 'error': page.innerHTML = `<div class="card"><p>${this.t(this.error)}</p>${this.error === 'loadFailed' ? `<div class="row">${button('toTitle', 'toTitle', true)}</div>` : ''}</div>`; break
      case 'title': {
        const { chapters, begin, resume } = this.titlePage, now = resume ?? begin
        page.innerHTML = `<div class="names"><h1>${this.t('title')}</h1><p class="second" lang="${other}">${ui.title[other]}</p><p class="sub">${this.t('subtitle')}</p>
          <div class="row">${resume ? button('resumeSave', 'continue', true) + button('begin', 'begin') : button('begin', 'begin', true)}</div>
          <div class="chapters" role="group" aria-label="${this.t('chapters')}">${chapters.map(c => `<button data-do="open" data-chapter="${c.id}"${c.id === now ? ' class="now"' : ''}>${this.t(c.title)}${c.finished ? `<i>${this.t('finished')}</i>` : ''}</button>`).join('')}</div>${small}</div>`
        break
      }
      case 'prologue':
        page.innerHTML = `<figure>${this.opening[this.panel]!.painting}<figcaption><p>${this.opening[this.panel]!.text[this.language]}</p><div class="row">${button('next', 'next', true)}${button('prologueDone', 'skip')}</div></figcaption></figure>`
        break
      case 'paused':
        page.innerHTML = `<div class="card"><h2>${this.t('paused')}</h2><p>${this.controls.map(key => this.hint(key)).join('<br>')}</p><div class="row">${button('unpause', 'resume', true)}${button('restart', 'restart')}${button('toTitle', 'toTitle')}</div>${small}</div>`
        break
      case 'ending': {
        const { painting, lines, next } = this.ending!(this.language)
        const go = this.following && `<button data-do="open" data-chapter="${this.following.id}" class="main">${this.t(this.following.title)}</button>`
        page.innerHTML = `<figure>${painting}<figcaption>${lines.map(text => `<p>${text}</p>`).join('')}${!go && next ? `<p class="quiet">${this.t(next)}</p>` : ''}<div class="row">${go ?? ''}${button('restart', 'again', !go)}${button('toTitle', 'toTitle')}</div></figcaption></figure>`
        break
      }
      case 'play': page.innerHTML = ''; break
    }
    page.querySelector<HTMLElement>('button.main')?.focus({ preventScroll: true })
    this.parts.breathText!.textContent = this.t('breath')
    this.parts.footingText!.textContent = this.t('footing')
    this.parts.pauseButton!.setAttribute('aria-label', this.t('pauseLabel'))
  }

  // Moments ------------------------------------------------------------------

  say(id: LineId) { this.subtitles.say(id) }
  hush() { this.subtitles.hush(); this.actions.read(); this.writeLine(null) }

  /** A short dark blink that hides a jump of the camera. */
  blink() { const el = this.parts.blink!; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on') }

  stickAt(at: { x: number; y: number; dx: number; dy: number } | null) {
    const stick = this.parts.stick!
    stick.hidden = !at
    if (!at) return
    stick.style.transform = `translate(${at.x}px, ${at.y}px)`
    this.parts.knob!.style.transform = `translate(${at.dx * 40}px, ${at.dy * 40}px)`
  }

  private writeLine(id: LineId | null) {
    const el = this.parts.line!
    this.written = id
    el.hidden = !id
    if (!id) return
    const line = lines[id]
    el.dataset.speaker = line.speaker
    el.innerHTML = `<b>${speakers[line.speaker][this.language]}</b> ${line[this.language]}`
  }

  update({ hud, state }: Chapter, dt: number, project: Project) {
    this.subtitles.update(dt)
    if (this.subtitles.now !== this.written) this.writeLine(this.subtitles.now)
    const set = (part: string, text: string) => { const el = this.parts[part]!; if (el.textContent !== text) el.textContent = text }
    const { count, clock, noticed, flute } = hud
    this.parts.goalBox!.hidden = !hud.goal && !count && !hud.hint
    set('goal', hud.goal ? this.t(hud.goal) : '')
    set('detail', count ? `${count.label ? `${this.t(count.label)} ` : ''}${count.done} / ${count.of}` : '')
    set('hint', hud.hint ? this.hint(hud.hint) : '')

    this.parts.breath!.hidden = hud.breath === null
    if (hud.breath !== null) this.showBar('breath', hud.breath, hud.breath < 0.3)
    // It has the place of the prompt. When there is something to do, the fight is over.
    this.parts.footing!.hidden = hud.footing === null || !!hud.prompt
    if (hud.footing !== null) this.showBar('footing', hud.footing, hud.footing <= 0.5)
    this.parts.coming!.hidden = !clock
    if (clock) { set('comingText', this.t(clock.text)); this.showBar('coming', clock.left, clock.low) }
    this.parts.tune!.hidden = !flute
    if (flute) {
      set('tuneText', this.t(flute.level ? 'fluteOn' : 'fluteOff'))
      this.parts.tune!.dataset.waves = !flute.level ? 'none' : flute.level > 0.4 ? 'two' : 'one'
    }
    this.parts.seen!.hidden = !noticed
    if (noticed) set('seenText', this.t(noticed.text))
    this.parts.danger!.style.opacity = String(hud.danger)
    this.parts.caught!.classList.toggle('on', state.caught > 0)
    set('caughtText', this.t(hud.caught))

    this.showPrompt(hud.prompt)
    this.showChoice(hud.choice)
    this.parts.down!.hidden = !this.touch || !hud.down
    if (hud.down) set('down', this.t(hud.down))
    this.showAct(hud.prompt ? null : hud.act)
    this.showOrder(hud.order)
    this.showAim(hud.bow, project)
    this.placeMarkers(hud.markers, state.player, project)
  }

  private showBar(part: 'breath' | 'coming' | 'footing', full: number, low: boolean) {
    this.parts[`${part}Bar`]!.style.transform = `scaleX(${full.toFixed(3)})`
    this.parts[part]!.classList.toggle('low', low)
  }

  private showAct(text: TextId | null) {
    const act = this.parts.act!, hidden = !this.touch || !text
    // A button that is not there any more cannot be let go.
    if (hidden && !act.hidden) this.actions.hold(false)
    act.hidden = hidden
    if (text) act.textContent = this.t(text)
  }

  /** The button says what it will do. Whoever runs away is missed beside it. */
  private showOrder(order: Hud['order']) {
    const { hud, orderBox, menBox, order: button, men } = this.parts as Record<'hud' | 'orderBox' | 'menBox' | 'order' | 'men', HTMLElement>
    hud.classList.toggle('leads', !!order)
    orderBox.hidden = !order
    orderBox.classList.toggle('round', this.touch)
    if (!order) { men.textContent = ''; return }
    const text = this.t(order.text), label = this.touch ? text : `<kbd>Q</kbd>${text}`
    if (button.dataset.label !== label) { button.dataset.label = label; button.innerHTML = label }
    if (men.textContent === String(order.men)) return
    menBox.classList.toggle('fewer', order.men < Number(men.textContent || 0))
    // Once more from the beginning, for the next one.
    menBox.getAnimations().forEach(a => { a.cancel(); a.play() })
    men.textContent = String(order.men)
    menBox.setAttribute('aria-label', `${this.t('ownMen')}: ${order.men}`)
  }

  /** The ring lies on what the arrow will meet, and closes while he draws the bow. */
  private showAim(bow: Hud['bow'], project: Project) {
    const aim = this.parts.aim!
    aim.hidden = !bow
    if (!bow) return
    const { x, y } = project(bow.at.x, bow.at.y, bow.at.z)
    aim.style.transform = `translate(${(x * innerWidth).toFixed(1)}px, ${(y * innerHeight).toFixed(1)}px)`
    aim.style.setProperty('--wide', `${(110 - 76 * bow.drawn).toFixed(1)}px`)
    aim.classList.toggle('full', bow.drawn === 1)
    aim.classList.toggle('meets', bow.meets)
  }

  private showPrompt(action: Hud['prompt']) {
    const prompt = this.parts.prompt!
    prompt.hidden = !action
    if (!action) return
    const text = action.who ? `${this.t(action.text)} ${speakers[action.who][this.language]}` : this.t(action.text)
    const label = this.touch ? text : `E  ${text}`
    if (prompt.dataset.label !== label) { prompt.dataset.label = label; prompt.innerHTML = this.touch ? text : `<kbd>E</kbd>${text}` }
  }

  private showChoice(answers: Hud['choice']) {
    const choice = this.parts.choice!, now = answers ? `${answers}/${this.language}/${this.touch}` : ''
    choice.hidden = !answers
    if (!answers || choice.dataset.now === now) return
    choice.dataset.now = now
    choice.innerHTML = answers.map((id, i) =>
      `<button data-do="choose" data-answer="${i}">${this.touch ? '' : `<kbd>${i + 1}</kbd>`}<span><small>${this.t(answerLabels[id] ?? (i ? 'choiceTell' : 'choiceHide'))}</small>${lines[id][this.language]}</span></button>`).join('')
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
