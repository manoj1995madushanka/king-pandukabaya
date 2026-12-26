import './style.css'
import { Chapter } from './sim/chapter'
import { noInput } from './sim/player'
import { Stage } from './view/stage'

const chapter = new Chapter()
const stage = new Stage(document.querySelector('canvas')!, true)
Object.assign(window, { game: { chapter, stage, noInput } })
let last = performance.now()
const frame = (now: number) => {
  const dt = Math.min(0.05, (now - last) / 1000); last = now
  stage.draw(chapter, dt, chapter.state.scene === 'prologue', now / 1000)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
addEventListener('resize', () => stage.resize())
