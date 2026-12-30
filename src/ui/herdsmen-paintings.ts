/** The paintings of Chapter 2. */
import { CREAM, DARK, figure, GOLD, ground, INK, light, NIGHT, RED, scatter, SKIN, tree, wrap } from './paintings'

const ABA = { robe: '#f0dcae', trim: RED }, SENA = { robe: '#e5c04f', trim: '#8a2c1c' }, FATHER = { robe: CREAM, trim: '#9a5a2c', beard: true }
export const PRINCES = ['#35324f', '#6d1b16', '#4f6d5a']

/** Cattle with a hump, in profile. They look to the right. `x`, `y` is where the front feet are. */
export const cow = (x: number, y: number, s: number, colour: string, left = false, grazing = false) => `<g transform="translate(${x} ${y}) scale(${left ? -s : s} ${s})" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <path d="M-96 -62 Q-114 -40 -108 -14" fill="none" stroke-width="4"/><path d="M-108 -18 q-7 12 0 20 q7 -8 0 -20" fill="${DARK}"/>
  <path d="M-86 -40 L-88 0 H-76 L-70 -36 M-8 -40 L-12 0 H0 L8 -38" fill="${colour}"/>
  <path d="M-98 -66 Q-92 -84 -60 -80 Q-34 -80 -24 -84 Q-18 -108 -2 -104 Q10 -98 8 -82 Q22 -74 18 -50 Q8 -28 -20 -30 Q-56 -24 -84 -32 Q-102 -42 -98 -66 Z" fill="${colour}"/>
  <path d="M-72 -34 L-76 0 H-64 L-56 -32 M8 -44 L8 0 H20 L22 -44" fill="${colour}"/>
  <g transform="${grazing ? 'rotate(78 14 -66)' : ''}"><path d="M6 -84 Q26 -92 40 -96 L48 -72 Q34 -52 16 -48 Q12 -60 6 -84 Z" fill="${colour}"/>
  <path d="M38 -98 Q54 -104 62 -90 L78 -72 Q80 -62 68 -62 Q52 -64 44 -74 Z" fill="${colour}"/><path d="M40 -98 Q30 -104 24 -98 Q30 -90 42 -92 Z" fill="${colour}"/>
  <path d="M44 -100 Q34 -124 50 -136 M52 -102 Q48 -122 62 -132" fill="none" stroke="${CREAM}" stroke-width="7"/><path d="M44 -100 Q34 -124 50 -136 M52 -102 Q48 -122 62 -132" fill="none" stroke-width="1.6"/>
  <circle cx="58" cy="-86" r="3" fill="${INK}"/></g></g>`

export const dog = (x: number, y: number, s: number, colour: string, left = false, collar = '') => `<g transform="translate(${x} ${y}) scale(${left ? -s : s} ${s})" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <path d="M-52 -44 Q-74 -56 -68 -74" fill="none" stroke-width="9"/><path d="M-52 -44 Q-74 -56 -68 -74" fill="none" stroke="${colour}" stroke-width="4.500"/>
  <path d="M-50 -28 L-54 0 H-45 L-38 -26 M-4 -28 L-6 0 H3 L8 -28" fill="${colour}"/>
  <path d="M-56 -44 Q-50 -54 -30 -50 Q-6 -52 8 -58 Q20 -50 12 -32 Q0 -20 -16 -28 Q-36 -30 -46 -22 Q-60 -28 -56 -44 Z" fill="${colour}"/>
  <path d="M2 -54 L16 -80 L22 -92 L28 -80 Q36 -78 38 -70 L54 -62 Q54 -54 42 -54 Q30 -54 26 -58 Q20 -48 12 -42 Z" fill="${colour}"/>${collar && `<path d="M6 -58 Q14 -52 20 -50" fill="none" stroke="${collar}" stroke-width="6"/>`}
  <circle cx="32" cy="-70" r="2.4" fill="${INK}"/><circle cx="53" cy="-60" r="3" fill="${INK}"/></g>`

export const tallGrass = (from: number, to: number, y: number, colour: string, high = 70) =>
  Array.from({ length: Math.ceil((to - from) / 9) }, (_, i) => { const x = from + i * 9, h = high * (0.7 + ((i * 37) % 10) / 24), lean = ((i * 53) % 9) - 4; return `<path d="M${x - 4} ${y} Q${x + lean} ${y - h * 0.6} ${x + lean * 2.4} ${y - h} Q${x + lean + 4} ${y - h * 0.5} ${x + 4} ${y} Z" fill="${colour}" stroke="${INK}" stroke-width="1.4"/>` }).join('')

export const flute = (x: number, y: number, turn: number, s = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"><path d="M-34 -4 H34 V4 H-34 Z" fill="#d9b063" stroke="${INK}" stroke-width="2.4"/><path d="M-22 -4 V4 M14 -4 V4 M24 -4 V4" stroke="${RED}" stroke-width="4"/></g>`

const quietYears = wrap('Two boys walk with cattle through tall grass in the morning', '#d9a648', `
  <circle cx="742" cy="150" r="76" fill="${GOLD}" stroke="${INK}" stroke-width="4"/><circle cx="742" cy="150" r="104" fill="none" stroke="${CREAM}" stroke-width="4" stroke-dasharray="3 16" stroke-linecap="round"/>
  ${scatter('#e6bd66')}${tree(110, 430, 1.5)}${tree(330, 414, 0.9)}${tree(890, 432, 1.2)}
  ${tallGrass(-1440, 2400, 452, '#c9993f', 78)}${ground('#8d9a45', 446)}
  ${cow(300, 484, 1.12, '#e6d7b8')}${cow(860, 476, 1.05, '#9a5a34', false, true)}${cow(676, 498, 1.24, '#7d5138')}
  ${figure({ x: 402, y: 502, size: 1.02, ...ABA, arms: 'reach' })}${figure({ x: 484, y: 506, size: 1.04, ...SENA, left: true, arms: 'up' })}
  ${dog(210, 516, 0.95, '#2b211e')}`)

const theTruth = wrap('At night a man tells a boy a secret by a small fire, while another boy sleeps', NIGHT, `
  ${Array.from({ length: 120 }, (_, i) => `<circle cx="${-900 + ((i * i * 61 + i * 173) % 2760)}" cy="${-260 + ((i * i * 41 + i * 89) % 560)}" r="${1.3 + (i % 3)}" fill="${CREAM}" opacity="0.8"/>`).join('')}
  ${tree(80, 470, 1.6, '#27473c', '#3d2a20')}${ground('#3a3f35')}
  <path d="M566 462 V286 H920 V462 Z" fill="#8f4d30" stroke="${INK}" stroke-width="4"/><path d="M566 428 H920 V440 H566 Z" fill="${CREAM}" stroke="${INK}" stroke-width="2"/>
  <path d="M520 298 Q742 92 968 298 Q742 262 520 298 Z" fill="#8f6230" stroke="${INK}" stroke-width="4"/>
  <path d="M664 462 V346 Q720 306 776 346 V462 Z" fill="${GOLD}" stroke="${INK}" stroke-width="4"/>
  <path d="M674 456 Q676 430 706 428 L762 432 Q774 442 772 456 Z" fill="#e5c04f" stroke="${INK}" stroke-width="3"/><circle cx="690" cy="430" r="13" fill="${SKIN}" stroke="${INK}" stroke-width="2.600"/><path d="M678 426 Q684 412 700 418 Q692 424 680 432 Z" fill="${DARK}"/>
  ${light(412, 436, '#ff9a4a', 92)}
  <path d="M378 462 L446 446 M378 446 L446 462" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M378 462 L446 446 M378 446 L446 462" stroke="#7a4a2c" stroke-width="8" stroke-linecap="round"/>
  ${figure({ x: 292, y: 486, size: 1.34, ...FATHER, arms: 'reach' })}${figure({ x: 516, y: 488, size: 1.02, ...ABA, left: true })}`)

export const court = (inside: string, label: string) => wrap(label, '#6d1b16', `
  ${scatter('#8a2c22')}${ground('#c98a45')}
  ${[-60, 300, 660, 1020].map(x => `<path d="M${x - 18} 452 L${x - 13} 60 H${x + 13} L${x + 18} 452 Z" fill="#b5643a" stroke="${INK}" stroke-width="3"/><path d="M${x - 28} 60 H${x + 28} L${x + 20} 34 H${x - 20} Z" fill="${GOLD}" stroke="${INK}" stroke-width="3"/>`).join('')}
  ${inside}`)

const theCloth = court(`
  ${[0, 1, 2].map(i => figure({ x: 112 + i * 92, y: 478 + (i % 2) * 8, size: 1.28, robe: PRINCES[i]!, crown: true, beard: i !== 1, arms: i === 2 ? 'carry' : 'down' })).join('')}
  <path d="M322 368 Q378 344 442 366 L452 436 Q436 424 424 440 Q404 424 388 442 Q366 428 344 440 Z" fill="${RED}" stroke="${INK}" stroke-width="4"/><path d="M326 382 Q380 360 444 380" fill="none" stroke="${CREAM}" stroke-width="7"/>
  ${figure({ x: 520, y: 488, size: 1.2, robe: '#9a6a3c', trim: CREAM, left: true, arms: 'point' })}
  ${[0, 1, 2].map(i => figure({ x: 700 + i * 88, y: 486 - (i % 2) * 6, size: 1.16, robe: PRINCES[(i + 1) % 3]!, crown: true, left: true, beard: i === 1, arms: i ? 'down' : 'point' })).join('')}`,
  'The princes look at a red cloth, and a man points at it')

const theTraveller = court(`
  ${[0, 1, 2].map(i => figure({ x: 96 + i * 88, y: 478 + (i % 2) * 8, size: 1.28, robe: PRINCES[i]!, crown: true, beard: i !== 1, arms: i === 2 ? 'point' : 'down' })).join('')}
  ${figure({ x: 452, y: 490, size: 1.22, robe: '#5d7f93', trim: CREAM, left: true, beard: true, arms: 'up' })}<path d="M470 486 L498 296" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M470 486 L498 296" stroke="#b48552" stroke-width="5" stroke-linecap="round"/>
  <path d="M556 260 Q520 190 590 150 Q640 78 728 108 Q820 70 862 142 Q934 176 890 246 Q868 310 780 296 Q700 330 640 292 Q580 300 556 260 Z" fill="${CREAM}" stroke="${INK}" stroke-width="4"/><circle cx="540" cy="296" r="12" fill="${CREAM}" stroke="${INK}" stroke-width="3"/><circle cx="520" cy="324" r="7" fill="${CREAM}" stroke="${INK}" stroke-width="3"/>
  ${figure({ x: 668, y: 282, size: 0.94, ...ABA, crown: true })}${cow(790, 278, 0.62, '#9a5a34')}
  ${figure({ x: 830, y: 486, size: 1.16, robe: PRINCES[1]!, crown: true, left: true, arms: 'point', beard: true })}`,
  'A traveller tells the princes about a herd boy who looks like one of them')

const theOrder = wrap('Men with dogs walk out before dawn, and two lights watch them', '#2b1a2b', `
  <path d="M-1440 452 V330 Q480 230 2400 330 V452 Z" fill="#8f2c1c"/>${light(104, 150, GOLD, 60)}${light(196, 120, '#6fc7ff', 60)}
  ${ground('#3b1f16', 440)}${tallGrass(-1440, 330, 470, '#6d4a26', 84)}
  ${[0, 1, 2, 3].map(i => `${figure({ x: 420 + i * 132, y: 488 + (i % 2) * 8, size: 1.32, robe: i === 1 ? '#6d1b16' : '#35324f', trim: i === 1 ? GOLD : RED, beard: true, left: true, arms: i === 1 ? 'point' : 'reach' })}
  <path d="M${376 + i * 132} ${496 + (i % 2) * 8} L${370 + i * 132} 236" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M${376 + i * 132} ${496 + (i % 2) * 8} L${370 + i * 132} 236" stroke="#9a6c42" stroke-width="4.500" stroke-linecap="round"/><path d="M${362 + i * 132} 238 L${370 + i * 132} 204 L${378 + i * 132} 238 Z" fill="#d8d4c4" stroke="${INK}" stroke-width="2.4"/><path d="M${372 + i * 132} 250 q18 -10 36 2 q-16 8 -35 22 Z" fill="${RED}" stroke="${INK}" stroke-width="2.4"/>`).join('')}
  ${dog(330, 512, 1.2, '#8a4a24', true, GOLD)}${dog(600, 522, 1.2, '#7a3f20', true, GOLD)}${tree(930, 486, 1.7, '#3a2a1c', '#2a160f')}`)

export const openingPaintings = (clothKept: boolean) => [quietYears, theTruth, clothKept ? theTraveller : theCloth, theOrder]

/** The last painting. The cattle come home. Sena is in it only if he lives, and he has to leave. */
export function cattleHome(senaLives: boolean): string {
  return wrap(senaLives ? 'The cattle come home at dusk, and Sena walks away into the night' : 'The cattle come home at dusk, and three staffs lie on the ground', '#7a2f2a', `
    <circle cx="560" cy="318" r="104" fill="${GOLD}" stroke="${INK}" stroke-width="3"/>${scatter('#93423a')}
    ${tree(66, 452, 1.5, '#3a3a24', '#3a2219')}${tree(902, 446, 1.3, '#3a3a24', '#3a2219')}${tallGrass(-1440, 2400, 456, '#8a4f2a', 58)}${ground('#5e3324')}
    ${cow(700, 480, 1.1, '#c9a98a', true)}${cow(826, 496, 1.16, '#7d4a30', true)}${cow(600, 508, 0.78, '#b07a50', true)}
    ${figure({ x: 398, y: 500, size: 1.28, ...FATHER, left: true })}${figure({ x: 480, y: 506, size: 1.04, ...ABA, left: true, arms: 'carry' })}${flute(440, 414, -12, 0.9)}
    ${dog(330, 516, 0.92, '#2b211e', true)}
    ${senaLives
      ? `${light(214, 236, '#6fc7ff', 46)}${figure({ x: 150, y: 500, size: 1.04, ...SENA, left: true, arms: 'reach' })}<circle cx="176" cy="396" r="17" fill="#b5643a" stroke="${INK}" stroke-width="3"/>`
      : `${light(150, 300, GOLD, 60)}${[[96, 506, -7], [150, 518, 5], [204, 500, -16]].map(([x, y, turn]) => `<g transform="translate(${x} ${y}) rotate(${turn})"><path d="M-76 0 H76" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M-76 0 H76" stroke="#b48552" stroke-width="4.500" stroke-linecap="round"/></g>`).join('')}`}`)
}
