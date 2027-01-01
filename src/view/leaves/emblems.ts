/**
 * The pictures on the flags of Pali's five brothers, and on the one of their father's soldiers. Each fits the name, so nobody has to know the colours.
 * They are SVG paths, because they are sewn on cloth, drawn in the sand, and painted on the pages. So nothing here knows about 3D.
 */
import type { Brother } from '../../sim/leaves/brothers'

export type FlagName = Brother | 'siva'
/** A shape is filled, with one line round all of its parts. A stroke is only a line. Later ones lie on top. */
export type Mark = { fill: number; parts: readonly string[] } | { line: number; width: number; path: string }
export interface Emblem { cloth: number; edge: number; marks: readonly Mark[] }

const shape = (fill: number, ...parts: string[]): Mark => ({ fill, parts })
const stroke = (line: number, width: number, path: string): Mark => ({ line, width, path })
/** `turn` is in degrees. */
const oval = (x: number, y: number, rx: number, ry: number, turn = 0) => {
  const a = turn * Math.PI / 180, dx = Math.cos(a) * rx, dy = Math.sin(a) * rx
  return `M${x - dx} ${y - dy} A${rx} ${ry} ${turn} 0 1 ${x + dx} ${y + dy} A${rx} ${ry} ${turn} 0 1 ${x - dx} ${y - dy} Z`
}
const box = (x: number, y: number, w: number, h: number, r = 6) => `M${x + r} ${y} h${w - 2 * r} a${r} ${r} 0 0 1 ${r} ${r} v${h - 2 * r} a${r} ${r} 0 0 1 ${-r} ${r} h${2 * r - w} a${r} ${r} 0 0 1 ${-r} ${-r} v${2 * r - h} a${r} ${r} 0 0 1 ${r} ${-r} Z`
const ray = (i: number) => {
  const at = (r: number, turn: number) => `${(Math.cos(i * Math.PI / 6 + turn) * r).toFixed(1)} ${(Math.sin(i * Math.PI / 6 + turn) * r).toFixed(1)}`
  return `M${at(42, -0.2)} Q${at(64, -0.12)} ${at(i % 2 ? 66 : 76, 0.1)} Q${at(56, 0.16)} ${at(42, 0.2)} Z`
}

const DARK = 0x2a120d, WHITE = 0xfff6e2, GOLD = 0xffc94d

/** All of them fit between -105 and 105 to the sides, and between -75 and 75 from top to bottom. */
export const emblems: Record<FlagName, Emblem> = {
  gaja: {
    cloth: 0xb3281c, edge: GOLD, marks: [
      shape(WHITE, oval(12, -6, 62, 40), oval(-54, -18, 32, 32), box(-38, 10, 24, 56), box(-10, 14, 22, 52), box(28, 14, 22, 52), box(50, 6, 24, 60),
        'M-82 -24 Q-104 10 -90 44 Q-84 58 -98 62 L-92 70 Q-70 64 -74 40 Q-82 16 -56 2 Z'),
      shape(0xffe1c4, 'M-50 -38 Q-12 -48 -16 -12 Q-20 18 -42 10 Q-54 -8 -50 -38'),
      shape(GOLD, 'M-74 2 Q-80 26 -104 22 Q-88 14 -84 -2 Z'),
      shape(GOLD, box(-8, -50, 46, 42, 4)),
      stroke(DARK, 6, 'M74 -18 Q90 0 82 26'),
      shape(DARK, oval(-64, -24, 4, 4)),
    ],
  },
  ravi: {
    cloth: 0x23305e, edge: GOLD, marks: [
      ...Array.from({ length: 12 }, (_, i) => shape(i % 2 ? 0xff9a2e : GOLD, ray(i))),
      shape(0xffd45e, oval(0, 0, 38, 38)),
      stroke(0xa8321f, 6, 'M-16 9 Q0 24 16 9'),
      shape(0xa8321f, oval(-13, -7, 5, 4), oval(13, -7, 5, 4)),
    ],
  },
  megha: {
    cloth: 0xf1e3bf, edge: 0x5a6470, marks: [
      shape(0x8a97a3, oval(-52, 4, 32, 27), oval(-18, -20, 36, 34), oval(28, -24, 38, 34), oval(62, 4, 30, 26), box(-80, 2, 170, 30, 15)),
      stroke(0xf1e3bf, 7, 'M-34 -8 Q-30 -38 -4 -28 Q8 -14 -10 -10'),
      stroke(0xf1e3bf, 7, 'M16 -12 Q22 -44 48 -30 Q56 -12 38 -10'),
      ...[[-58, 44], [-22, 50], [14, 44], [50, 50]].map(([x, y]) => stroke(0x3f6f9a, 8, `M${x} ${y} q-4 8 -8 18`)),
    ],
  },
  mayura: {
    cloth: 0x1f6a46, edge: GOLD, marks: [
      stroke(0xf3e2b8, 7, 'M-100 62 Q-40 44 4 8'),
      ...Array.from({ length: 7 }, (_, i) => stroke(0xbfd36a, 4, `M${-102 + i * 13} ${34 - i * 8.5} Q${-90 + i * 13} ${42 - i * 6.5} ${-88 + i * 13} ${58 - i * 6.5} q12 8 10 ${20 + i}`)),
      shape(0xd9a53c, oval(34, -14, 62, 46, -28.6)),
      shape(0x3f9a5a, oval(36, -15, 46, 34, -28.6)),
      shape(0x35c0cc, oval(38, -16, 31, 23, -28.6)),
      shape(0x1b2a72, oval(42, -18, 17, 13, -28.6)),
    ],
  },
  hansa: {
    cloth: 0xd58f2c, edge: 0x7a2a1a, marks: [
      shape(0xfffaf0, 'M-34 30 Q-70 -6 -42 -36 Q-30 -52 -46 -56 L-52 -72 Q-14 -76 -18 -42 Q-26 -14 6 -12 Q54 -12 96 -34 Q86 34 20 42 Q-18 46 -34 30'),
      shape(0xe2542a, 'M-50 -72 L-84 -58 L-50 -52 Z'),
      shape(0xf3dcb0, 'M-6 8 Q28 -8 74 -12 Q50 24 14 24 Z'),
      shape(DARK, oval(-38, -62, 4, 4)),
      stroke(0xe2542a, 7, 'M6 42 Q6 54 0 66 Q-6 68 -14 68'),
      stroke(0xe2542a, 7, 'M30 40 Q32 52 28 64 Q22 66 14 66'),
    ],
  },
  // Ginkanda, the mountain with two heads.
  siva: {
    cloth: 0x4a2f4e, edge: 0xf0dcae, marks: [
      shape(0xe9b64a, 'M-96 56 Q-62 30 -50 -22 Q-34 -62 -14 -24 Q-4 2 12 -4 Q34 -38 52 -2 Q66 36 96 56 Z'),
      stroke(0x7a4a1c, 6, 'M-66 42 Q-44 24 -34 -14'),
      stroke(0x7a4a1c, 6, 'M22 42 Q36 30 36 6'),
    ],
  },
}
