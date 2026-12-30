/** Paintings between the scenes: flat figures on a coloured wall, in SVG. These are the ones of Chapter 1. */
export const INK = '#2a120d', CREAM = '#f3e2b8', GOLD = '#ffc94d', RED = '#a8321f', SKIN = '#8a5230', DARK = '#1d1210', NIGHT = '#1d2f45', LEAF = '#3f6b3c'

export interface Figure { x: number; y: number; size: number; robe: string; trim?: string; left?: boolean; arms?: 'down' | 'up' | 'point' | 'carry' | 'reach'; beard?: boolean; crown?: boolean; long?: boolean; sword?: boolean; skin?: string }

/** A standing person in profile. `x`, `y` is where the feet are. */
export function figure({ x, y, size, robe, trim = GOLD, left = false, arms = 'down', beard, crown, long, sword, skin = SKIN }: Figure): string {
  const arm = {
    down: 'M8 -98 q14 22 4 46', up: 'M6 -100 q22 -10 24 -46', point: 'M6 -98 q24 4 50 -8', carry: 'M4 -96 q18 24 42 12', reach: 'M6 -100 q20 -18 40 -34',
  }[arms]
  return `<g transform="translate(${x} ${y}) scale(${(left ? -1 : 1) * size} ${size})" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
    <path d="M-9 -8 L-9 0 L6 0 M8 -8 L8 0 L23 0" fill="none" stroke="${skin}" stroke-width="9"/>
    <path d="M-16 -72 Q-24 -36 -25 -8 Q0 0 26 -8 Q22 -40 14 -72 Z" fill="${robe}"/>
    <path d="M-25 -16 Q0 -8 25.500 -16 L26 -8 Q0 0 -25 -8 Z" fill="${trim}"/>
    <path d="M-4 -70 Q-6 -36 -2 -6 M6 -70 Q10 -36 10 -6" fill="none" stroke-width="1.6"/>
    <path d="M-15 -74 Q-20 -100 -10 -108 Q4 -114 13 -106 Q19 -92 14 -72 Z" fill="${long ? robe : skin}"/>
    <path d="M-14 -106 Q4 -88 14 -78" fill="none" stroke="${trim}" stroke-width="5"/>
    ${long ? `<path d="M-14 -138 Q-26 -112 -20 -76 Q-10 -72 -8 -90 L-4 -122 Z" fill="${DARK}"/>` : ''}
    <path d="M-5 -120 L-5 -108 L6 -108 L6 -120 Z" fill="${skin}"/>
    <path d="M-14 -134 Q-14 -152 4 -152 Q18 -151 18 -138 L22 -132 L17 -129 Q17 -116 4 -116 Q-13 -118 -14 -134 Z" fill="${skin}"/>
    <path d="M-15 -130 Q-20 -156 4 -157 Q16 -157 18 -145 Q4 -150 -4 -140 Q-6 -130 -10 -126 Z" fill="${DARK}"/>
    ${crown ? `<path d="M-12 -150 L-10 -170 L-3 -160 L3 -178 L8 -160 L16 -168 L17 -146 Q2 -156 -12 -150 Z" fill="${GOLD}"/>` : `<circle cx="-8" cy="-160" r="8" fill="${DARK}"/>`}
    <path d="M3 -138 Q10 -144 17 -137 Q10 -133 3 -138 Z" fill="${CREAM}" stroke-width="1.6"/><circle cx="11" cy="-138" r="2.2" fill="${INK}" stroke="none"/>
    <path d="M2 -145 Q10 -150 17 -145" fill="none" stroke-width="2"/>
    ${beard ? `<path d="M2 -122 Q12 -120 17 -127 Q18 -106 8 -104 Q0 -110 2 -122 Z" fill="${DARK}"/>` : `<path d="M11 -124 L17 -125" stroke="${RED}" stroke-width="2.4"/>`}
    <path d="${arm}" fill="none" stroke="${INK}" stroke-width="12.500"/><path d="${arm}" fill="none" stroke="${skin}" stroke-width="8"/>
    ${sword ? `<path d="M14 -52 L56 -92 L60 -90 L19 -46 Z" fill="#d8d4c4"/>` : ''}
  </g>`
}

export const tree = (x: number, y: number, s: number, leaf = LEAF, trunk = '#6d3f26') => {
  const blobs = [[0, -150, 46], [-42, -122, 36], [42, -124, 38], [-14, -108, 34], [22, -100, 30]]
  const marks = blobs.flatMap(([cx, cy, r]) => [0, 1, 2, 3, 4].map(i => { const a = i * 1.26 + cx!, px = cx! + Math.cos(a) * r! * 0.55, py = cy! + Math.sin(a) * r! * 0.5; return `<path d="M${px - 7} ${py} q7 -7 14 0 q-7 7 -14 0" fill="#86a344" stroke-width="1"/>` })).join('')
  return `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-width="2.6"><path d="M-10 0 Q-6 -50 -12 -96 L14 -96 Q6 -50 12 0 Z" fill="${trunk}"/>${blobs.map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${leaf}"/>`).join('')}${marks}</g>`
}
export const flower = (x: number, y: number, s: number, colour = '#e7879a') =>
  `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-width="1.6">${[-64, -32, 0, 32, 64].map(a => `<path d="M0 0 Q-10 -18 0 -36 Q10 -18 0 0" fill="${colour}" transform="rotate(${a})"/>`).join('')}</g>`
export const scatter = (colour: string) => Array.from({ length: 96 }, (_, i) => flower(-900 + ((i * 197) % 2760), -260 + ((i * 131) % 640), 0.32 + (i % 3) * 0.08, colour)).join('')
export const light = (x: number, y: number, colour: string, r = 80) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${colour}" opacity="0.2"/><circle cx="${x}" cy="${y}" r="${r * 0.6}" fill="${colour}" opacity="0.3"/><path d="M${x} ${y - 34} Q${x + 20} ${y} ${x} ${y + 17} Q${x - 20} ${y} ${x} ${y - 34} Z" fill="#fffbe8" stroke="${colour}" stroke-width="5"/>`
// Walls and ground run far past the frame, so any screen shape is filled.
export const ground = (colour: string, y = 452) => `<path d="M-2880 ${y} H-1440 Q-1200 ${y - 16} -960 ${y} T-480 ${y} T0 ${y} T480 ${y} T960 ${y} T1440 ${y} T1920 ${y} T2400 ${y} H3840 V1200 H-2880 Z" fill="${colour}" stroke="${INK}" stroke-width="3"/>`

export const wrap = (label: string, wall: string, inside: string) =>
  `<svg viewBox="0 0 960 540" role="img" aria-label="${label}" preserveAspectRatio="xMidYMax meet"><rect x="-2880" y="-1200" width="6720" height="2400" fill="${wall}"/>${inside}</svg>`

const prophecy = wrap('Two wise men point at a baby girl while her ten brothers watch', '#b5402a', `${scatter('#d9694a')}
  ${ground('#d49a4a')}
  <path d="M396 452 L396 226 Q480 150 564 226 L564 452 Z" fill="#7e2417" stroke="${INK}" stroke-width="4"/><path d="M414 452 L414 236 Q480 176 546 236 L546 452 Z" fill="#e0bd7c" stroke="${INK}" stroke-width="3"/>
  ${figure({ x: 470, y: 456, size: 1.3, robe: '#e7879a', trim: RED, arms: 'carry', long: true })}
  <ellipse cx="528" cy="330" rx="26" ry="15" fill="${CREAM}" stroke="${INK}" stroke-width="3" transform="rotate(-14 528 330)"/><circle cx="548" cy="319" r="11" fill="${SKIN}" stroke="${INK}" stroke-width="2.600"/>
  ${figure({ x: 654, y: 470, size: 1.2, robe: CREAM, trim: '#d98a2b', left: true, arms: 'point', beard: true })}${figure({ x: 726, y: 474, size: 1.2, robe: CREAM, trim: '#d98a2b', left: true, arms: 'up', beard: true })}
  ${[0, 1, 2, 3, 4].map(i => figure({ x: 52 + i * 62, y: 440 - (i % 2) * 5, size: 0.88, robe: ['#35324f', '#6d1b16', '#4f6d5a'][i % 3]!, crown: true, beard: i % 2 === 0 })).join('')}
  ${[0, 1, 2, 3, 4].map(i => figure({ x: 26 + i * 66, y: 498, size: 1.02, robe: ['#6d1b16', '#4f6d5a', '#35324f'][i % 3]!, crown: true, arms: i === 4 ? 'point' : 'down', beard: i % 2 === 1 })).join('')}
  ${tree(872, 470, 1.35)}`)

const pillar = wrap('A man climbs a rope to a chamber on one tall pillar at night', NIGHT, `
  ${Array.from({ length: 150 }, (_, i) => `<circle cx="${-900 + ((i * i * 53 + i * 211) % 2760)}" cy="${-260 + ((i * i * 37 + i * 97) % 640)}" r="${1.4 + (i % 3)}" fill="${CREAM}" opacity="0.8"/>`).join('')}
  <circle cx="176" cy="120" r="52" fill="${CREAM}" stroke="${INK}" stroke-width="3"/><circle cx="198" cy="108" r="46" fill="${NIGHT}"/>
  ${ground('#33503f')}
  <path d="M452 458 L460 292 L520 292 L528 458 Z" fill="#a08f78" stroke="${INK}" stroke-width="4"/>${[330, 368, 406].map(y => `<path d="M456 ${y} Q490 ${y + 9} 524 ${y}" fill="none" stroke="${INK}" stroke-width="2"/>`).join('')}
  <path d="M378 292 L602 292 L588 142 L392 142 Z" fill="#b5643a" stroke="${INK}" stroke-width="4"/><path d="M352 148 Q490 20 628 148 Q490 118 352 148 Z" fill="#c69045" stroke="${INK}" stroke-width="4"/>
  <path d="M392 262 H588 L589 274 H391 Z" fill="${CREAM}" stroke="${INK}" stroke-width="2"/>
  <path d="M452 252 V196 Q490 162 528 196 V252 Z" fill="${GOLD}" stroke="${INK}" stroke-width="4"/>
  <g clip-path="inset(0)"><svg x="440" y="160" width="100" height="92" viewBox="440 160 100 92">${figure({ x: 486, y: 330, size: 0.94, robe: '#e7879a', trim: RED, long: true, arms: 'reach' })}</svg></g>
  <path d="M556 252 Q604 344 596 458" fill="none" stroke="${CREAM}" stroke-width="5"/>${[282, 312, 342, 372, 402, 432].map((y, i) => `<path d="M${566 + i * 4} ${y} l24 3" stroke="${CREAM}" stroke-width="4"/>`).join('')}
  ${figure({ x: 616, y: 424, size: 0.9, robe: '#d98a2b', trim: RED, left: true, arms: 'reach' })}
  ${[0, 1].map(i => figure({ x: 760 + i * 88, y: 486, size: 1.12, robe: '#35324f', trim: RED, beard: true, sword: true, left: i === 0 })).join('')}
  ${tree(90, 478, 1.5, '#27473c', '#3d2a20')}${tree(300, 466, 0.9, '#2c5143', '#3d2a20')}`)

const servants = wrap('Two servants stand before armed men, and two lights rise above them', '#3b1a1f', `
  ${light(330, 150, GOLD, 104)}${light(478, 118, '#6fc7ff', 104)}
  <path d="M330 200 Q318 260 338 300 M478 170 Q492 240 470 300" fill="none" stroke="${CREAM}" stroke-width="3" stroke-dasharray="3 13" stroke-linecap="round"/>
  ${ground('#6d3325')}
  ${figure({ x: 334, y: 474, size: 1.1, robe: '#9a6a3c', trim: GOLD })}${figure({ x: 468, y: 474, size: 1.06, robe: '#5d7f93', trim: '#6fc7ff', skin: '#6f3d23' })}
  ${[0, 1, 2].map(i => figure({ x: 662 + i * 96, y: 480 + (i % 2) * 8, size: 1.24, robe: ['#6d1b16', '#35324f', '#6d1b16'][i]!, crown: true, beard: true, sword: true, left: true })).join('')}
  <path d="M-1440 -1200 H190 Q150 260 196 1200 H-1440 Z" fill="#241015"/>${tree(92, 492, 1.55, '#2b3f2c', '#3a2219')}`)

const basket = wrap('A woman carries a basket through the forest while a boar draws the princes away', '#d49a4a', `
  ${scatter('#e6b767')}
  ${tree(120, 440, 1.25)}${tree(330, 420, 1.05)}${tree(610, 424, 1.1)}${tree(850, 440, 1.3)}
  ${ground('#6f8440', 446)}
  ${figure({ x: 236, y: 500, size: 1.42, robe: '#b9543a', trim: CREAM, left: true, long: true, arms: 'carry' })}
  <path d="M124 356 Q168 420 214 356 Z" fill="#c69045" stroke="${INK}" stroke-width="4"/>${[138, 156, 174, 192].map(x => `<path d="M${x} 358 l${(168 - x) * 0.35} 34" stroke="${INK}" stroke-width="2"/>`).join('')}
  <path d="M136 358 Q168 326 204 358 Z" fill="${CREAM}" stroke="${INK}" stroke-width="3"/><circle cx="152" cy="346" r="12" fill="${SKIN}" stroke="${INK}" stroke-width="3"/>
  ${light(66, 250, GOLD, 50)}${light(290, 216, '#6fc7ff', 50)}
  <g transform="translate(560 484)" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"><path d="M-66 -20 Q-70 -62 -20 -66 Q24 -74 48 -50 L78 -40 Q86 -30 76 -24 L50 -16 Q0 -4 -66 -20 Z" fill="#4a342c"/><path d="M-60 -52 l-8 -14 l14 6 l2 -16 l12 10 l6 -16 l10 14 l10 -12 l6 14" fill="${DARK}"/><path d="M-44 -14 V4 M-24 -12 V6 M22 -14 V6 M42 -18 V2" stroke-width="10"/><path d="M64 -26 q10 -14 14 -18" stroke="${CREAM}" stroke-width="5" fill="none"/><circle cx="50" cy="-40" r="3" fill="${CREAM}"/></g>
  ${[0, 1, 2].map(i => figure({ x: 712 + i * 84, y: 496 - (i % 2) * 6, size: 1, robe: ['#35324f', '#6d1b16', '#4f6d5a'][i]!, crown: true, left: true, arms: i ? 'point' : 'up', sword: i === 0 })).join('')}`)

const men = wrap('Armed men on the road at first light', '#8f2c1c', `
  <circle cx="480" cy="300" r="150" fill="${GOLD}" stroke="${INK}" stroke-width="4"/><circle cx="480" cy="300" r="190" fill="none" stroke="${GOLD}" stroke-width="4" stroke-dasharray="4 18" stroke-linecap="round"/>
  ${ground('#4a2417', 430)}
  ${[0, 1, 2, 3].map(i => figure({ x: 300 + i * 118, y: 486 + (i % 2) * 8, size: 1.36, robe: i ? '#35324f' : '#6d1b16', trim: i ? RED : GOLD, beard: true, sword: true, left: true })).join('')}
  ${tree(96, 480, 1.6, '#3a2a1c', '#2a160f')}${tree(872, 486, 1.7, '#3a2a1c', '#2a160f')}`)

export const paintings = [prophecy, pillar, servants, basket, men]

/** The band of lotus petals that frames the screens. */
export const petalBand = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="44" height="26"><rect width="44" height="26" fill="#7e2417"/><path d="M0 26 Q2 8 11 3 Q20 8 22 26 Z M22 26 Q24 8 33 3 Q42 8 44 26 Z" fill="#d49a4a" stroke="#2a120d" stroke-width="1.6"/><path d="M6 26 Q7 14 11 10 Q15 14 16 26 Z M28 26 Q29 14 33 10 Q37 14 38 26 Z" fill="#f3e2b8" stroke="#2a120d" stroke-width="1"/><path d="M0 1.500 H44" stroke="#ffc94d" stroke-width="3"/></svg>`)}")`

const robes: Record<string, [string, string]> = { sumana: ['#d98a2b', '#7a3a1c'], deva: ['#5d8f6b', CREAM], vela: ['#b9543a', '#f0c66a'], nanda: ['#7e96a8', CREAM] }

/** The last painting. It shows only those who came home. */
export function homecoming(names: string[], clothKept: boolean): string {
  return wrap('Aba at home at dusk with the friends who came back', '#7a2f2a', `
    <circle cx="742" cy="330" r="96" fill="${GOLD}" stroke="${INK}" stroke-width="3"/>${scatter('#93423a')}
    ${tree(872, 460, 1.5, '#3a3a24', '#3a2219')}${tree(604, 446, 0.95, '#4a4a2c', '#3a2219')}${ground('#5e3324')}
    <path d="M58 462 V300 H330 V462 Z" fill="#b5643a" stroke="${INK}" stroke-width="4"/><path d="M58 430 H330 V442 H58 Z" fill="${CREAM}" stroke="${INK}" stroke-width="2"/>
    <path d="M20 312 Q190 110 368 312 Q190 280 20 312 Z" fill="#c69045" stroke="${INK}" stroke-width="4"/>${[70, 110, 150, 190, 230, 270, 310].map(x => `<path d="M${190 + (x - 190) * 0.35} 236 L${x} 292" stroke="${INK}" stroke-width="1.6"/>`).join('')}
    <path d="M158 462 V346 Q190 322 222 346 V462 Z" fill="${GOLD}" stroke="${INK}" stroke-width="4"/>
    ${figure({ x: 300, y: 484, size: 1.24, robe: CREAM, trim: '#9a5a2c', beard: true, arms: 'reach' })}
    ${figure({ x: 420, y: 490, size: 0.86, robe: '#f0dcae', trim: clothKept ? RED : '#d8bd86', left: true })}
    ${names.map((name, i) => figure({ x: 512 + i * 82, y: 492 + (i % 2) * 6, size: 0.84, robe: robes[name]![0], trim: robes[name]![1], left: true, arms: i % 2 ? 'up' : 'down' })).join('')}`)
}
