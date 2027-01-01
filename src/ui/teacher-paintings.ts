/** The paintings of Chapter 3. */
import type { Village } from '../sim/teacher/world'
import { court, cow, dog, flute, PRINCES, tallGrass } from './herdsmen-paintings'
import { CREAM, DARK, type Figure, figure, GOLD, ground, INK, light, NIGHT, RED, scatter, tree, wrap } from './paintings'

export const ABA = { robe: '#f0dcae', trim: RED }, CANDA = { robe: '#4c7f86', trim: CREAM }
const FATHER = { robe: CREAM, trim: '#9a5a2c', beard: true }, MOTHER = { robe: '#c98a45', trim: CREAM, long: true }
const PANDULA = { robe: '#f4ecd6', trim: '#b98a2f', beard: true }
export const HELPERS: Record<Village, Pick<Figure, 'robe' | 'trim' | 'long' | 'beard'>> = {
  tank: { robe: '#2f8f83', trim: CREAM, long: true }, forest: { robe: '#4f6b34', trim: '#d9a24a', beard: true }, rice: { robe: '#d9942e', trim: CREAM },
}

const grey = (who: Figure) => figure(who).replaceAll(DARK, '#d8d0c0')
export const stars = (count: number) => Array.from({ length: count }, (_, i) => `<circle cx="${-900 + ((i * i * 61 + i * 173) % 2760)}" cy="${-260 + ((i * i * 41 + i * 89) % 520)}" r="${1.3 + (i % 3)}" fill="${CREAM}" opacity="0.8"/>`).join('')
const coins = (at: readonly (readonly [number, number])[], r = 7) => at.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>`).join('')
export const staff = (x: number, y: number, top: number, lean = 6) => ['11', '6'].map((width, i) => `<path d="M${x} ${y} L${x + lean} ${top}" stroke="${i ? '#b48552' : INK}" stroke-width="${width}" stroke-linecap="round"/>`).join('')
const fire = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-linecap="round"><path d="M-34 4 L34 -12 M-34 -12 L34 4" stroke-width="13"/><path d="M-34 4 L34 -12 M-34 -12 L34 4" stroke="#7a4a2c" stroke-width="8"/>
  <path d="M-24 -10 Q-34 -40 -8 -58 Q-10 -76 4 -92 Q8 -66 24 -48 Q34 -24 20 -10 Z" fill="#ff8a3a" stroke-width="3"/><path d="M-11 -10 Q-15 -28 2 -46 Q16 -28 11 -10 Z" fill="${GOLD}" stroke="none"/></g>`
const house = (x: number, y: number, s: number, wall: string, door: string) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-width="4"><path d="M-150 0 V-150 H150 V0 Z" fill="${wall}"/><path d="M-150 -34 H150 V-22 H-150 Z" fill="${CREAM}" stroke-width="2"/>
  <path d="M-192 -140 Q0 -330 192 -140 Q0 -176 -192 -140 Z" fill="#c69045"/><path d="M-34 0 V-104 Q0 -130 34 -104 V0 Z" fill="${door}"/></g>`

const alone = wrap('A young man walks alone with the cattle, where two boys walked before', '#7fa08c', `
  <circle cx="236" cy="120" r="62" fill="${CREAM}" stroke="${INK}" stroke-width="4"/><circle cx="236" cy="120" r="88" fill="none" stroke="${CREAM}" stroke-width="4" stroke-dasharray="3 16" stroke-linecap="round"/>
  ${scatter('#93b19c')}${tree(80, 428, 1.3)}${tree(884, 436, 1.6)}${tree(700, 412, 0.8)}
  ${tallGrass(-1440, 2400, 452, '#b9a24a', 74)}${ground('#7f9444', 446)}
  ${cow(300, 480, 1.1, '#9a5a34', false, true)}${cow(610, 474, 1, '#e6d7b8')}${cow(806, 500, 1.22, '#7d5138')}
  ${figure({ x: 452, y: 504, size: 1.34, ...ABA, arms: 'reach' })}${staff(500, 502, 330, 10)}${dog(566, 522, 0.95, '#2b211e')}`)

/** Three people at the fire, and a place that nobody takes. He lives: far away, somebody walks under a blue light. He does not: his bowl is still there. */
const thePlace = (sena: 'home' | 'lost') => wrap(sena === 'home' ? 'A family sits by the fire, and far away somebody walks alone under a small light' : 'A family stands by the fire at night, beside a full bowl that nobody takes', NIGHT, `
  ${stars(110)}
  ${sena === 'home' ? `<path d="M-1440 452 V360 Q-300 300 120 372 Q300 330 420 452 Z" fill="#24405a" stroke="${INK}" stroke-width="3"/>${light(186, 268, '#6fc7ff', 44)}${figure({ x: 186, y: 366, size: 0.52, robe: '#e5c04f', trim: '#8a2c1c', left: true, arms: 'reach' })}` : ''}
  ${ground('#3a3f35')}${house(790, 456, 1.02, '#8f4d30', GOLD)}${tree(8, 484, 1.4, '#27473c', '#3d2a20')}
  ${light(470, 440, '#ff9a4a', 120)}${fire(470, 474, 1)}
  ${figure({ x: 600, y: 496, size: 1.3, ...FATHER, left: true })}${figure({ x: 690, y: 500, size: 1.2, ...MOTHER, left: true, arms: sena === 'lost' ? 'carry' : 'down' })}${figure({ x: 330, y: 500, size: 1.26, ...ABA })}
  ${sena === 'lost' ? `${light(216, 440, GOLD, 40)}<path d="M160 508 H276" stroke="#c98a45" stroke-width="9" stroke-linecap="round"/><path d="M184 480 Q188 508 216 508 Q246 508 250 480 Z" fill="#b5643a" stroke="${INK}" stroke-width="3.500"/><path d="M186 480 Q216 452 248 480 Z" fill="${CREAM}" stroke="${INK}" stroke-width="3"/>` : ''}`)

/** Hidden: after four summers a stranger tells the princes. */
const theNews = court(`
  ${[0, 1, 2, 3].map(i => `<g transform="translate(${336 + i * 96} 128)"><circle r="${22 + i * 5}" fill="${i === 3 ? GOLD : '#d9694a'}" stroke="${INK}" stroke-width="3"/><circle r="${33 + i * 5}" fill="none" stroke="${GOLD}" stroke-width="3" stroke-dasharray="3 10" stroke-linecap="round"/></g>`).join('')}
  ${[0, 1, 2].map(i => figure({ x: 84 + i * 94, y: 480 + (i % 2) * 8, size: 1.3, robe: PRINCES[i]!, crown: true, beard: true, arms: i === 2 ? 'up' : 'down' })).join('')}
  ${figure({ x: 482, y: 492, size: 1.2, robe: '#9a6a3c', trim: CREAM, left: true, arms: 'reach' })}${staff(530, 490, 306)}
  ${[0, 1, 2].map(i => figure({ x: 670 + i * 94, y: 486 - (i % 2) * 6, size: 1.26, robe: PRINCES[(i + 1) % 3]!, crown: true, left: true, beard: i !== 2, arms: i ? 'down' : 'point' })).join('')}`,
  'Four suns have passed, and a stranger brings the princes news')

/** Told: they come back to the same house, every year. */
const theHouse = wrap('Men with staffs stand before a house and point at it, and a man in the doorway holds up his hand', '#b5402a', `
  <circle cx="150" cy="300" r="92" fill="${GOLD}" stroke="${INK}" stroke-width="4"/>${scatter('#c9543a')}
  ${tree(52, 470, 1.5, '#3a3a24', '#3a2219')}${ground('#5e3324')}${house(730, 458, 1.3, '#b5643a', '#4a2417')}
  ${figure({ x: 700, y: 484, size: 1.28, ...FATHER, left: true, arms: 'up' })}
  ${[0, 1, 2].map(i => `${staff(196 + i * 122, 498 + (i % 2) * 8, 236)}${figure({ x: 236 + i * 122, y: 490 + (i % 2) * 8, size: 1.36, robe: i === 2 ? '#6d1b16' : '#35324f', trim: i === 2 ? GOLD : RED, beard: true, arms: i ? 'point' : 'down' })}`).join('')}
  ${dog(556, 520, 1.1, '#8a4a24', false, GOLD)}`)

const theMessage = wrap('A woman in a high window hands down a bag of coins to a man at night, and two lights watch', NIGHT, `
  ${stars(120)}<circle cx="846" cy="104" r="46" fill="${CREAM}" stroke="${INK}" stroke-width="3"/><circle cx="866" cy="92" r="41" fill="${NIGHT}"/>
  ${ground('#33503f')}
  <path d="M150 -1200 V330 H470 V-1200 Z" fill="#b5643a" stroke="${INK}" stroke-width="4"/><path d="M118 330 H502 V356 H118 Z" fill="${CREAM}" stroke="${INK}" stroke-width="3"/><path d="M262 356 L250 462 H370 L358 356 Z" fill="#a08f78" stroke="${INK}" stroke-width="4"/>
  <path d="M206 306 V120 Q310 32 414 120 V306 Z" fill="${GOLD}" stroke="${INK}" stroke-width="4"/>
  <svg x="206" y="60" width="300" height="246" viewBox="206 60 300 246">${figure({ x: 330, y: 432, size: 2, robe: '#e7879a', trim: RED, long: true, arms: 'reach' })}</svg>
  <path d="M196 306 H424 V322 H196 Z" fill="${CREAM}" stroke="${INK}" stroke-width="3"/>
  <path d="M424 160 Q548 214 566 356" fill="none" stroke="${GOLD}" stroke-width="4" stroke-dasharray="2 15" stroke-linecap="round"/>
  <path d="M398 176 Q388 136 414 126 L408 114 H432 L427 126 Q452 138 442 176 Q420 188 398 176 Z" fill="${RED}" stroke="${INK}" stroke-width="3.500"/>${coins([[546, 236], [566, 292], [532, 268], [580, 338], [556, 332]])}
  ${light(560, 110, GOLD, 60)}${light(660, 150, '#6fc7ff', 60)}
  ${figure({ x: 620, y: 488, size: 1.36, robe: '#5d7f93', trim: CREAM, left: true, arms: 'up' })}${tree(850, 480, 1.6, '#27473c', '#3d2a20')}`)

const theTeacher = wrap('A young man comes down the road to a yard, where an old man and his son wait at the gate', '#e0a84c', `
  <path d="M-1440 452 V330 Q-200 270 200 352 Q520 246 900 340 Q1500 280 2400 330 V452 Z" fill="#8aa07a" stroke="${INK}" stroke-width="3"/>
  <circle cx="330" cy="128" r="66" fill="${GOLD}" stroke="${INK}" stroke-width="4"/>${scatter('#eabb66')}
  ${ground('#a88b4a', 446)}<path d="M-1440 512 Q100 470 560 478 L620 500 Q200 520 -1440 620 Z" fill="#d9b679"/>
  ${tree(420, 420, 0.8)}${house(800, 452, 1.12, '#c9774a', '#4a2417')}${tree(936, 476, 1.3)}
  ${[566, 594].map(x => `<path d="M${x} 476 V398" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M${x} 476 V398" stroke="#8a5a34" stroke-width="8" stroke-linecap="round"/>`).join('')}
  ${grey({ x: 668, y: 492, size: 1.3, ...PANDULA, left: true, arms: 'reach' })}${figure({ x: 760, y: 496, size: 1.34, ...CANDA, left: true })}
  ${figure({ x: 226, y: 504, size: 1.34, ...ABA, arms: 'reach' })}${staff(280, 504, 318, 8)}<circle cx="186" cy="388" r="21" fill="#b5643a" stroke="${INK}" stroke-width="3.500"/><path d="M186 388 L246 372" stroke="${INK}" stroke-width="4"/>`)

export const openingPaintings = (sena: 'home' | 'lost', told: boolean) => [alone, thePlace(sena), told ? theHouse : theNews, theMessage, theTeacher]

/** The last painting: a mountain full of fires, and those who came. */
export function firesAtNight(helped: readonly Village[]): string {
  const fires = Array.from({ length: 170 }, (_, i) => {
    // Two numbers that never fall into rows.
    const down = Math.sqrt((i * 0.7549 + 0.1) % 1), across = ((i * 0.5698) % 1) * 2 - 1, x = 545 + across * (30 + down * 640), y = 78 + down * 350
    return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(6 + down * 5).toFixed(1)}" fill="#ff8a3a" opacity="0.3"/><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1.8 + down * 1.8).toFixed(1)}" fill="${GOLD}"/>`
  }).join('')
  const beside = helped.map((v, i) => figure({ x: 690 + i * 92, y: 500 + (i % 2) * 6, size: 1.3, ...HELPERS[v], left: true, arms: i % 2 ? 'down' : 'up' })).join('')
  return wrap(`Aba plays the flute under a mountain full of fires. Beside him: ${['Canda', ...helped.map(v => ({ tank: 'Uttara', forest: 'Gutta', rice: 'Bharana' })[v])].join(', ')}`, '#16243a', `
    ${stars(120)}<path d="M-2880 470 H-1440 L-420 420 Q120 300 380 96 Q560 10 700 92 Q980 300 1500 420 L2400 470 H3840 Z" fill="#0f1826" stroke="${INK}" stroke-width="4"/>${fires}
    ${ground('#2a2a26', 456)}${light(420, 470, '#ff9a4a', 170)}${fire(420, 508, 1.1)}
    ${figure({ x: 300, y: 504, size: 1.36, ...ABA, arms: 'reach' })}${flute(352, 326, -6, 0.95)}
    ${figure({ x: 566, y: 500, size: 1.36, ...CANDA, left: true })}${beside}`)
}
