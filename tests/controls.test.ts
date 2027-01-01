import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Controls } from '../src/ui/controls'

/** The picture on screen, as far as the controls know it, with fingers and a mouse. */
class Surface extends EventTarget {
  private now = 0
  setPointerCapture() {}
  wait(ms: number) { this.now += ms }
  pointer(type: 'down' | 'move' | 'up' | 'cancel', x: number, y = 300, more: { pointerType?: string; pointerId?: number } = {}) {
    const event = Object.assign(new Event(`pointer${type}`), { pointerId: 1, pointerType: 'mouse', clientX: x, clientY: y, ...more })
    Object.defineProperty(event, 'timeStamp', { value: this.now })
    this.dispatchEvent(event)
  }
}

describe('the controls', () => {
  let surface: Surface, controls: Controls, key: (code: string, repeat?: boolean) => void
  beforeEach(() => {
    vi.stubGlobal('addEventListener', (type: string, listener: (e: object) => void) => { if (type === 'keydown') key = (code, repeat = false) => listener({ code, repeat, preventDefault() {} }) })
    vi.stubGlobal('innerWidth', 1000)
    surface = new Surface()
    controls = new Controls(surface as unknown as HTMLElement, { pause() {}, touch() {}, stick() {} })
    controls.enabled = controls.clickActs = true
  })
  afterEach(() => { vi.unstubAllGlobals() })
  const read = () => controls.read(1, 0.9)

  it('take a click for a strike, once', () => {
    surface.pointer('down', 500)
    surface.wait(120)
    surface.pointer('up', 500)
    expect(read()).toMatchObject({ act: true, hold: false, aim: 0.9 })
    expect(read().act).toBe(false)
    expect(controls.takeLook()).toEqual({ x: 0, y: 0 })
  })

  it('do not strike when the mouse is dragged to look, not even back to where it began', () => {
    surface.pointer('down', 500)
    for (const x of [508, 516, 508, 500]) surface.pointer('move', x)
    surface.wait(100)
    surface.pointer('up', 500)
    expect(read().act).toBe(false)
    surface.pointer('down', 500)
    surface.pointer('move', 600)
    surface.pointer('up', 600)
    expect(read().act).toBe(false)
    expect(controls.takeLook().x).toBeGreaterThan(0.3)
  })

  it('do not strike after a long press, with a finger, when it is cancelled, or when there is nobody to strike', () => {
    surface.pointer('down', 500); surface.wait(400); surface.pointer('up', 500)
    surface.pointer('down', 800, 300, { pointerType: 'touch' }); surface.pointer('up', 800, 300, { pointerType: 'touch' })
    surface.pointer('down', 500); surface.pointer('cancel', 500)
    controls.clickActs = false
    surface.pointer('down', 500); surface.pointer('up', 500)
    expect(read().act).toBe(false)
  })

  it('let one thumb walk while the other one holds the bow and aims', () => {
    surface.pointer('down', 100, 500, { pointerType: 'touch', pointerId: 1 })
    surface.pointer('move', 100, 400, { pointerType: 'touch', pointerId: 1 })
    controls.press()
    controls.actHeld = true
    controls.turn(-40, 0, true)
    const input = read()
    expect(input).toMatchObject({ act: true, hold: true })
    expect(Math.hypot(input.moveX, input.moveZ)).toBeCloseTo(1)
    expect(controls.takeLook().x).toBeLessThan(-0.2)
    controls.actHeld = false
    expect(read()).toMatchObject({ act: false, hold: false })
  })

  it('give one order for each press of Q or of the button', () => {
    key('KeyQ')
    for (let i = 0; i < 5; i++) key('KeyQ', true)
    expect(read()).toMatchObject({ order: true, act: false, hold: false, down: false })
    expect(read().order).toBe(false)
    controls.order()
    expect(read().order).toBe(true)
    controls.enabled = false
    key('KeyQ')
    controls.order()
    controls.enabled = true
    expect(read().order).toBe(false)
  })

  it('let go of everything when the game is paused', () => {
    controls.actHeld = controls.downHeld = true
    controls.press()
    controls.order()
    controls.release()
    expect(read()).toMatchObject({ act: false, hold: false, down: false, order: false })
  })
})
