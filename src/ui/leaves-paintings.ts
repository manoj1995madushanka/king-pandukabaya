/** The paintings of Chapter 4. */
import { type Brother, BROTHERS } from '../sim/leaves/brothers'
import type { Village } from '../sim/teacher/world'
import { emblems } from '../view/leaves/emblems'
import { CREAM, figure, type Figure, flower, GOLD, ground, INK, light, RED, scatter, tree, wrap } from './paintings'
import { ABA, CANDA, HELPERS, staff, stars } from './teacher-paintings'

const PALI = { robe: '#d9694a', trim: GOLD, long: true }, FATHER = { robe: '#4a2f4e', trim: '#f0dcae', beard: true }
const SONS: Record<Brother, string> = { gaja: '#b3281c', ravi: '#23305e', megha: '#8a97a3', mayura: '#1f6a46', hansa: '#d58f2c' }
const CLOTHS = ['#9a6a3c', '#5d7f93', '#7d8a4a', '#8f4d30', '#6b5a86']

const css = (colour: number) => `#${colour.toString(16).padStart(6, '0')}`
const spear = (x: number, y: number, top: number, lean = 6) => `${staff(x, y, top, lean)}<path d="M${x + lean} ${top - 26} l7 18 l-7 12 l-7 -12 Z" fill="#d8d4c4" stroke="${INK}" stroke-width="2.4"/>`
/** One of his men, with a spear. */
const man = (i: number, x: number, y: number, size: number, more: Partial<Figure> = {}) =>
  `${spear(x + (more.left ? -20 : 20) * size, y, y - 176 * size, more.left ? -6 : 6)}${figure({ x, y, size, robe: CLOTHS[i % CLOTHS.length]!, trim: i % 2 ? CREAM : RED, beard: i % 3 === 1, arms: 'reach', ...more })}`

/** The flag of a brother on its pole. `x`, `y` is where the pole stands. */
const flag = (name: Brother, x: number, y: number, s: number, left = false) => {
  const { cloth, edge, marks } = emblems[name]
  const picture = marks.map(mark => 'path' in mark
    ? `<path d="${mark.path}" fill="none" stroke="${css(mark.line)}" stroke-width="${mark.width}"/>`
    : `${mark.parts.map(d => `<path d="${d}" stroke="${INK}" stroke-width="9"/>`).join('')}${mark.parts.map(d => `<path d="${d}" fill="${css(mark.fill)}"/>`).join('')}`).join('')
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 V-212" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M0 0 V-212" stroke="#b48552" stroke-width="5" stroke-linecap="round"/>
    <g transform="translate(${left ? -62 : 62} -168) scale(0.44)"><path d="M-135 -94 Q-60 -112 0 -94 T135 -94 L135 94 Q70 112 0 94 T-135 94 Z" fill="${css(cloth)}" stroke="${INK}" stroke-width="9"/><path d="M-120 -78 Q-60 -94 0 -79 T120 -79 L120 79 Q70 95 0 79 T-120 79 Z" fill="none" stroke="${css(edge)}" stroke-width="7"/><g stroke-linecap="round" stroke-linejoin="round">${picture}</g></g></g>`
}

/** A row of very small men with spears, along a line of points. */
const farMen = (at: readonly (readonly [number, number])[], colour = INK) => at.map(([x, y]) => `<path d="M${x} ${y} v-11 M${x + 4} ${y} v-19" stroke="${colour}" stroke-width="2.6" stroke-linecap="round"/><circle cx="${x}" cy="${y - 14}" r="3" fill="${colour}"/>`).join('')
const along = (many: number, x: (t: number) => number, y: (t: number) => number) => Array.from({ length: many }, (_, i) => { const t = i / (many - 1); return [Math.round(x(t)), Math.round(y(t))] as const })

/** Four summers ago: they come down from Mount Kasa. Whoever he has helped walks in front. */
const comingDown = (helped: readonly Village[]) => wrap(`Aba and Canda come down from a mountain at dawn with very many men${helped.length ? `, and beside them walk ${helped.map(v => ({ tank: 'Uttara', forest: 'Gutta', rice: 'Bharana' })[v]).join(' and ')}` : ''}`, '#e39a6a', `
  <circle cx="186" cy="206" r="74" fill="${GOLD}" stroke="${INK}" stroke-width="4"/><circle cx="186" cy="206" r="100" fill="none" stroke="${CREAM}" stroke-width="4" stroke-dasharray="3 16" stroke-linecap="round"/>${scatter('#eab083')}
  <path d="M-2880 470 H-1440 L-420 430 Q120 330 430 96 Q590 6 720 92 Q980 300 1500 420 L2400 470 H3840 Z" fill="#5d5a78" stroke="${INK}" stroke-width="4"/>
  <path d="M560 70 Q690 150 520 210 Q330 268 560 322 Q800 372 640 452" fill="none" stroke="#c9a07a" stroke-width="13" stroke-linecap="round"/>
  ${farMen([...along(9, t => 566 + t * 62, t => 82 + t * 56), ...along(13, t => 612 - t * 176, t => 166 + t * 74), ...along(13, t => 448 + t * 196, t => 268 + t * 80)])}
  ${ground('#9aa05a', 450)}${tree(930, 470, 1.5)}
  ${[0, 1, 2].map(i => man(i, 62 + i * 66, 486 + (i % 2) * 8, 1.1)).join('')}
  ${helped.map((v, i) => figure({ x: 300 + i * 84, y: 496 + (i % 2) * 8, size: 1.28, ...HELPERS[v], arms: i % 2 ? 'down' : 'reach' })).join('')}
  ${figure({ x: 604, y: 498, size: 1.36, ...CANDA })}${figure({ x: 716, y: 506, size: 1.4, ...ABA, sword: true })}`)

const campFire = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="11" fill="#ff8a3a" opacity="0.35"/><circle cx="${x}" cy="${y}" r="4.500" fill="${GOLD}"/>`
/** Four hills for four years, with their fires, and those who look for them. */
const fromHillToHill = wrap('A long row of men moves over four hills, each in the colour of another season, and soldiers with torches look for them', '#35506a', `
  ${stars(90)}<circle cx="480" cy="92" r="44" fill="${CREAM}" stroke="${INK}" stroke-width="3"/><circle cx="500" cy="80" r="39" fill="#35506a"/>
  ${['#5f7f4a', '#b98a3a', '#8a4a34', '#5d5a78'].map((colour, i) => { const x = 90 + i * 262, top = 226 - (i % 2) * 46; return `<path d="M${x - 250} 470 Q${x - 120} ${top + 40} ${x} ${top} Q${x + 130} ${top + 40} ${x + 260} 470 Z" fill="${colour}" stroke="${INK}" stroke-width="4"/>${[[-46, 96], [38, 72], [-4, 138], [78, 136], [-96, 158]].map(([dx, dy]) => campFire(x + dx!, top + dy!)).join('')}` }).join('')}
  ${farMen([...along(8, t => 30 + t * 110, t => 250 - Math.sin(t * Math.PI) * 24), ...along(8, t => 300 + t * 110, t => 204 - Math.sin(t * Math.PI) * 24), ...along(8, t => 560 + t * 110, t => 250 - Math.sin(t * Math.PI) * 24), ...along(8, t => 824 + t * 110, t => 204 - Math.sin(t * Math.PI) * 24)], CREAM)}
  ${ground('#2b3a34', 452)}
  ${[0, 1, 2, 3].map(i => { const x = 150 + i * 196, y = 492 + (i % 2) * 10; return `${staff(x + 48, y - 40, y - 196, 4)}${light(x + 52, y - 206, '#ff9a4a', 46)}${figure({ x, y, size: 1.24, robe: i % 2 ? '#6d1b16' : '#35324f', trim: i % 2 ? GOLD : RED, beard: i !== 2, arms: 'up', left: i > 1 })}` }).join('')}`)

/** A bare tree, a field that has cracked, and a pot with nothing in it. */
const bareTree = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke-linecap="round" stroke-linejoin="round">${[[INK, 6], ['#7a5a44', 0]].map(([colour, more]) => `<g stroke="${colour}"><path d="M0 0 Q-8 -60 2 -112" stroke-width="${14 + Number(more)}"/><path d="M0 -78 Q-34 -110 -66 -116 M2 -100 Q34 -136 64 -142 M0 -108 Q-16 -150 -34 -172" stroke-width="${7 + Number(more)}"/><path d="M-38 -106 Q-52 -130 -74 -136 M36 -130 Q40 -156 58 -172 M-14 -142 Q2 -166 2 -186" stroke-width="${4 + Number(more) * 0.8}"/></g>`).join('')}</g>`
const noRice = wrap('Thin light, bare trees and cracked ground. Men with spears stand round an empty pot, and Aba holds an empty bowl', '#dfb56a', `
  <circle cx="700" cy="118" r="84" fill="${CREAM}" stroke="${INK}" stroke-width="4"/><circle cx="700" cy="118" r="112" fill="none" stroke="${CREAM}" stroke-width="5" stroke-dasharray="26 15"/>
  <path d="M-1440 452 V366 Q-200 300 260 372 Q560 314 960 366 Q1500 310 2400 360 V452 Z" fill="#c08a52" stroke="${INK}" stroke-width="3"/>
  ${bareTree(96, 458, 1.5)}${bareTree(884, 462, 1.25)}${ground('#b8814a', 450)}
  ${Array.from({ length: 34 }, (_, i) => { const x = -700 + i * 71, y = 474 + ((i * 29) % 62); return `<path d="M${x} ${y} l26 ${-8 + (i % 3) * 6} l22 ${10 - (i % 4) * 5} M${x + 26} ${y - 8 + (i % 3) * 6} l6 ${16 + (i % 3) * 5}" fill="none" stroke="#7d4e2a" stroke-width="3" stroke-linecap="round"/>` }).join('')}
  ${[0, 1, 2].map(i => man(i + 1, 214 + i * 78, 484 + (i % 2) * 10, 1.14, { arms: 'down' })).join('')}
  <g transform="translate(492 488) rotate(84)" stroke="${INK}" stroke-width="3.500"><path d="M-20 -58 H20 L13 -42 Q46 -28 38 2 Q28 26 0 26 Q-28 26 -38 2 Q-46 -28 -13 -42 Z" fill="#a8532f"/><path d="M-36 -8 Q0 6 36 -8" fill="none" stroke="${CREAM}" stroke-width="5"/></g>
  ${figure({ x: 606, y: 498, size: 1.38, ...ABA, left: true, arms: 'carry' })}<path d="M528 372 Q531 396 552 396 Q575 396 578 372 Z" fill="#b5643a" stroke="${INK}" stroke-width="3.500"/>
  ${figure({ x: 716, y: 494, size: 1.34, ...CANDA, left: true })}${man(4, 800, 490, 1.14, { left: true, arms: 'down' })}`)

const sheaf = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"><path d="M-16 0 Q-8 -30 -30 -74 Q-14 -90 0 -82 Q14 -90 30 -74 Q8 -30 16 0 Z" fill="#e8b23c"/><path d="M-12 -34 H12" stroke="${RED}" stroke-width="6"/><path d="M-18 -72 L-6 -36 M0 -80 V-36 M18 -72 L6 -36" fill="none" stroke-width="1.6"/></g>`
/** The two heads of Ginkanda, and a golden valley. Two people look at it from behind a hill. */
const theHarvest = wrap('A wide golden valley with reapers and sheaves under a mountain with two heads. Aba and Canda look down on it from the shade', '#f0c469', `
  ${scatter('#f5d48c')}
  <path d="M-2880 400 H120 Q300 330 400 196 Q462 116 528 190 Q566 236 612 226 Q690 142 748 224 Q850 340 1040 372 H3840 V470 H-2880 Z" fill="#8a7a9a" stroke="${INK}" stroke-width="4"/>
  ${ground('#e3a92f', 380)}
  ${Array.from({ length: 150 }, (_, i) => { const x = Math.round(-900 + ((i * 0.5698) % 1) * 2760), y = Math.round(394 + ((i * 0.7549) % 1) * 92); return `<path d="M${x} ${y} q3 -10 -3 -19 M${x + 7} ${y} q0 -9 5 -17" fill="none" stroke="#b9791c" stroke-width="2.6" stroke-linecap="round"/>` }).join('')}
  ${[[300, 404, 0.5], [372, 412, 0.56], [690, 402, 0.5], [780, 414, 0.6], [902, 424, 0.72]].map(([x, y, s]) => sheaf(x!, y!, s!)).join('')}
  ${[0, 1, 2, 3, 4].map(i => { const x = 446 + i * 92, y = 424 + (i % 3) * 12, s = 0.62 + (i % 3) * 0.07; return `${figure({ x, y, size: s, robe: ['#f3e2b8', '#c98a45', '#5d8f6b', '#d9694a', '#f3e2b8'][i]!, trim: RED, left: i % 2 === 1, long: i === 3, arms: i % 2 ? 'carry' : 'reach' })}<path d="M${x + (i % 2 ? -1 : 1) * 50 * s} ${y - (i % 2 ? 84 : 134) * s} q16 -14 6 -28" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` }).join('')}
  <path d="M-2880 470 H-200 Q120 372 420 468 Q620 530 900 540 V1200 H-2880 Z" fill="#3a4a2c" stroke="${INK}" stroke-width="4"/>
  ${figure({ x: 150, y: 458, size: 1.44, ...ABA, arms: 'reach' })}${figure({ x: 268, y: 474, size: 1.4, ...CANDA })}${spear(44, 470, 214, 4)}${man(0, 24, 470, 1.2, { arms: 'down' })}
  ${[[330, 492], [64, 506], [210, 512]].map(([x, y]) => flower(x!, y!, 0.5, '#e7b23a')).join('')}`)

export const openingPaintings = (helped: readonly Village[]) => [comingDown(helped), fromHillToHill, noRice, theHarvest]

/** One banyan leaf. How much of it is gold is how many of her brothers live: all, half, or nothing. */
const leaf = (x: number, y: number, s: number, gold: 'all' | 'some' | 'none', turn = 0) => {
  const edge = 'M0 30 Q-34 10 -24 -18 Q-16 -36 0 -46 Q16 -36 24 -18 Q34 10 0 30 Z'
  return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})" stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="${edge}" fill="${gold === 'all' ? GOLD : '#8a6a3a'}"/>${gold === 'some' ? `<path d="M0 30 Q34 10 24 -18 Q16 -36 0 -46 Z" fill="${GOLD}"/>` : ''}<path d="M0 46 V-34 M0 12 L-15 0 M0 12 L15 0 M0 -6 L-14 -18 M0 -6 L14 -18" fill="none" stroke-width="2"/></g>`
}

/**
 * The last painting. In front Aba and Pali in a boat, and how far away from him she sits. Behind them the men who are still there.
 * On the other side her father goes home, with the sons who live and their flags.
 */
export function theRiver(home: readonly Brother[], men: number): string {
  const gold = home.length === BROTHERS.length ? 'all' : home.length ? 'some' : 'none', sky = { all: '#e9ad58', some: '#c9785a', none: '#4a5a6c' }[gold], water = { all: '#3f8f93', some: '#3f6f86', none: '#2c4358' }[gold]
  const lost = BROTHERS.length - home.length, boat = (x: number, y: number, half: number, deep: number) => `<path d="M${x - half - 34} ${y - 26} Q${x - half} ${y} ${x} ${y} T${x + half + 34} ${y - 26} Q${x + half} ${y + deep} ${x + half - 50} ${y + deep} H${x - half + 50} Q${x - half} ${y + deep} ${x - half - 34} ${y - 26} Z" fill="#7a4a2c" stroke="${INK}" stroke-width="4"/><path d="M${x - half + 4} ${y + 12} Q${x} ${y + 16} ${x + half - 4} ${y + 12}" fill="none" stroke="${GOLD}" stroke-width="4"/>`
  // The ones who go home are far away, on the bank that he leaves.
  const father = 380 - home.length * 56, bank = 290, stride = men > 7 ? 28 : 42
  const family = `${figure({ x: father, y: bank, size: 0.78, ...FATHER, left: true, arms: lost ? 'carry' : 'down' })}${BROTHERS.filter(name => !home.includes(name)).map((name, i) => `<path d="M${father - 46 + i * 9} ${bank - 56 - i * 2} l${-10 + i * 3} -70" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M${father - 46 + i * 9} ${bank - 56 - i * 2} l${-10 + i * 3} -70" stroke="${css(emblems[name].cloth)}" stroke-width="8" stroke-linecap="round"/>`).join('')}
    ${home.map((name, i) => `${flag(name, father + 62 + i * 70, bank, 0.72)}${figure({ x: father + 52 + i * 70, y: bank + 2, size: 0.74, robe: SONS[name], trim: css(emblems[name].edge), left: true, beard: i % 2 === 0 })}`).join('')}`
  const crew = Array.from({ length: men }, (_, i) => man(i, 556 + i * stride, 402 + (i % 2) * 5, 0.66, { arms: 'down' })).join(''), crewWide = men * stride
  return wrap(`A river at evening. Aba and Pali ${gold === 'none' ? 'sit at the two ends of a boat' : 'are in a boat'}. ${men || 'None'} of his men follow. Girikandasiva goes home with ${home.length || 'none'} of his sons`, sky, `
    ${gold === 'none' ? stars(70) : `<circle cx="742" cy="214" r="84" fill="${GOLD}" stroke="${INK}" stroke-width="4"/>${scatter(gold === 'all' ? '#f0c27a' : '#d68e70')}`}
    <path d="M-2880 330 H300 Q470 250 560 138 Q620 84 680 140 Q716 176 760 168 Q826 108 880 172 Q980 290 1200 320 H3840 V360 H-2880 Z" fill="${gold === 'none' ? '#33405a' : '#7a6480'}" stroke="${INK}" stroke-width="4"/>
    <path d="M-2880 320 H3840 V1200 H-2880 Z" fill="${water}" stroke="none"/>
    <path d="M-2880 272 H430 Q530 280 590 322 H-2880 Z" fill="${gold === 'none' ? '#3d4a3a' : '#9a8a3f'}" stroke="${INK}" stroke-width="4"/>
    ${family}
    ${Array.from({ length: 64 }, (_, i) => { const x = -900 + ((i * 211) % 2760), y = 356 + ((i * 47) % 190); return `<path d="M${x} ${y} q16 -9 32 0 t32 0" fill="none" stroke="${CREAM}" stroke-width="2.6" stroke-linecap="round" opacity="0.5"/>` }).join('')}
    ${men ? `${crew}${boat(540 + crewWide / 2, 396, crewWide / 2 + 26, 30)}` : ''}
    ${figure({ x: gold === 'none' ? 490 : 300, y: 492, size: 1.34, ...ABA, arms: gold === 'all' ? 'reach' : 'down' })}
    ${gold === 'all' ? `${figure({ x: 420, y: 496, size: 1.28, ...PALI, left: true, arms: 'reach' })}${light(360, 340, GOLD, 52)}${leaf(360, 342, 0.84, gold)}`
      : gold === 'some' ? `${figure({ x: 500, y: 496, size: 1.28, ...PALI, left: true, arms: 'carry' })}${leaf(430, 372, 0.84, gold, -10)}`
      : `${figure({ x: 176, y: 496, size: 1.28, ...PALI, left: true })}${leaf(36, 510, 0.7, gold, -74)}`}
    ${boat(gold === 'none' ? 336 : 400, 470, gold === 'none' ? 226 : 190, 46)}`)
}
