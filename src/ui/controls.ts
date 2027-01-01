import type { Input } from '../sim/player'
import { clamp } from '../sim/math'

const STICK_REACH = 56

/** Keyboard, mouse and touch, turned into one kind of input. */
export class Controls {
  private readonly keys = new Set<string>()
  private actPressed = false
  private orderPressed = false
  private chosen: 0 | 1 | undefined
  private lookX = 0
  private lookY = 0
  private stick: { id: number; x: number; y: number; dx: number; dy: number } | null = null
  private drag: { id: number; x: number; y: number; since: number; far: number } | null = null
  /** Held by the Down and Act buttons on touch screens. */
  downHeld = false
  actHeld = false
  /** Whether a click with the mouse is Act too. */
  clickActs = false
  enabled = false

  constructor(surface: HTMLElement, private readonly on: { pause(): void; touch(): void; stick(at: { x: number; y: number; dx: number; dy: number } | null): void }) {
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) return on.pause()
      if (!this.enabled) return
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault()
      if (e.code === 'KeyE' && !e.repeat) this.actPressed = true
      if (e.code === 'KeyQ' && !e.repeat) this.order()
      if (/^(Digit|Numpad)[12]$/.test(e.code)) this.choose(e.code.endsWith('1') ? 0 : 1)
      this.keys.add(e.code)
    })
    addEventListener('keyup', e => this.keys.delete(e.code))
    addEventListener('blur', () => this.release())

    surface.addEventListener('pointerdown', e => {
      if (!this.enabled) return
      surface.setPointerCapture(e.pointerId)
      if (e.pointerType === 'touch') {
        on.touch()
        if (e.clientX < innerWidth * 0.45 && !this.stick) {
          this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }
          return on.stick(this.stick)
        }
      }
      this.drag ??= { id: e.pointerId, x: e.clientX, y: e.clientY, since: e.timeStamp, far: 0 }
    })
    surface.addEventListener('pointermove', e => {
      if (this.stick?.id === e.pointerId) {
        const dx = e.clientX - this.stick.x, dy = e.clientY - this.stick.y, scale = 1 / Math.max(STICK_REACH, Math.hypot(dx, dy))
        this.stick.dx = dx * scale; this.stick.dy = dy * scale
        on.stick(this.stick)
      } else if (this.drag?.id === e.pointerId) {
        const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y
        this.turn(dx, dy, e.pointerType === 'touch')
        this.drag.x = e.clientX; this.drag.y = e.clientY; this.drag.far += Math.hypot(dx, dy)
      }
    })
    const end = (e: PointerEvent) => {
      if (this.stick?.id === e.pointerId) { this.stick = null; on.stick(null) }
      if (this.drag?.id !== e.pointerId) return
      const { since, far } = this.drag
      this.drag = null
      if (this.clickActs && e.type === 'pointerup' && e.pointerType === 'mouse' && far < 6 && e.timeStamp - since < 250) this.press()
    }
    surface.addEventListener('pointerup', end)
    surface.addEventListener('pointercancel', end)
    surface.addEventListener('contextmenu', e => e.preventDefault())
  }

  press() { if (this.enabled) this.actPressed = true }
  /** Gives his men the other order. */
  order() { if (this.enabled) this.orderPressed = true }

  /** Turns the view by so many pixels of a finger or of the mouse. */
  turn(dx: number, dy: number, touch: boolean) {
    const speed = touch ? 0.0062 : 0.0045
    this.lookX += dx * speed; this.lookY += dy * speed
  }

  /** Picks one of two answers. */
  choose(answer: 0 | 1) { if (this.enabled) this.chosen = answer }

  release() {
    this.keys.clear()
    this.actPressed = this.orderPressed = this.downHeld = this.actHeld = false
    this.chosen = undefined
    this.stick = this.drag = null
    this.on.stick(null)
  }

  takeLook() {
    const look = { x: this.lookX, y: this.lookY }
    this.lookX = this.lookY = 0
    return look
  }

  /** `yaw` is the direction the camera faces, so that "up" always means "away from me". `aim` is where an arrow should go. */
  read(yaw: number, aim: number): Input {
    const held = (...codes: string[]) => codes.some(code => this.keys.has(code))
    let side = Number(held('KeyD', 'ArrowRight')) - Number(held('KeyA', 'ArrowLeft'))
    let ahead = Number(held('KeyW', 'ArrowUp')) - Number(held('KeyS', 'ArrowDown'))
    let run = held('ShiftLeft', 'ShiftRight')
    if (this.stick) {
      side = this.stick.dx; ahead = -this.stick.dy
      run = Math.hypot(side, ahead) > 0.92
    }
    const length = Math.hypot(side, ahead), scale = length > 1 ? 1 / length : length < 0.12 ? 0 : 1
    side = clamp(side * scale, -1, 1); ahead = clamp(ahead * scale, -1, 1)
    const input: Input = {
      moveX: Math.sin(yaw) * ahead - Math.cos(yaw) * side,
      moveZ: Math.cos(yaw) * ahead + Math.sin(yaw) * side,
      run, down: this.downHeld || held('Space', 'KeyC'), act: this.actPressed, hold: this.actHeld || held('KeyE'), order: this.orderPressed, aim, choose: this.chosen,
    }
    this.actPressed = this.orderPressed = false
    this.chosen = undefined
    return input
  }
}
