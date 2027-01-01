/** People who come back in more than one chapter. */
import { pigment } from './paint'
import type { Look } from './people'

export const ABA = { cloth: 0xf0dcae, trim: 0xb2321f, shawl: 0xc23b22 }

export const children = {
  aba: { height: 1.16, child: true, cloth: ABA.cloth, trim: ABA.trim, hair: 'knot', shawl: ABA.shawl },
  sumana: { height: 1.2, child: true, cloth: 0xd98a2b, trim: 0x7a3a1c, hair: 'short', skin: 0x7a4527 },
  deva: { height: 1.1, child: true, cloth: 0x5d8f6b, trim: 0xf0dcae, hair: 'knot', skin: 0x9a5f3a },
  vela: { height: 1.24, child: true, cloth: 0xb9543a, trim: 0xf0c66a, hair: 'short', skin: 0x6f3d23 },
  nanda: { height: 1.05, child: true, cloth: 0x7e96a8, trim: 0xf0dcae, hair: 'long', skin: 0x8a5230 },
  sena: { height: 1.17, child: true, cloth: 0xe5c04f, trim: 0x8a2c1c, hair: 'short' },
} satisfies Record<string, Look>

/** The same child, five years later. */
export const atTwelve = (look: Look): Look => ({ ...look, height: look.height * 1.23, youth: true })

export const father: Look = { height: 1.68, cloth: 0xefe0bd, trim: 0x9a5a2c, hair: 'long', greyHair: true, beard: true, skin: 0x7a4527, shawl: 0xc98a45 }
/** The men of the princes, and the one who leads them. */
export const man: Look = { height: 1.74, cloth: 0x35324f, trim: 0xa8321f, hair: 'knot', beard: true, stern: true, skin: 0x7c4829 }
export const captain: Look = { height: 1.8, cloth: 0x6d1b16, trim: pigment.gold, hair: 'knot', beard: true, stern: true, shawl: 0x2c2a44, skin: 0x74412a }

/** The same one nine years after the pond: nearly a man. */
export const atSixteen = (look: Look): Look => ({ height: look.height * 1.46, cloth: look.cloth, trim: look.trim, hair: look.hair, skin: look.skin })
/** Four years later he wears the cloth of a man over his shoulder. */
export const atTwenty = (look: Look): Look => ({ ...atSixteen(look), height: look.height * 1.52, shawl: look.shawl })
export const canda: Look = { height: 1.76, cloth: 0x4c7f86, trim: 0xf0dcae, hair: 'knot', skin: 0x87522f, shawl: 0xf0dcae }
/** The men of the princes are not all alike. */
export const men: readonly Look[] = [
  man, { ...man, height: 1.69, hair: 'short', skin: 0x8c5633, beard: false }, { ...man, height: 1.8, hair: 'long', skin: 0x6b3b22 }, { ...man, height: 1.72, hair: 'short', cloth: 0x3d3a58, skin: 0x94603c },
]
