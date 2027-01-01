/**
 * How long people need for what they say when they talk with each other, in seconds: as long as it stays on the screen, and as long as the
 * recording is. The rules cannot hear the voice, so `tests/voice.test.ts` checks these numbers.
 */
import type { LineId } from '../../text/lines'

export const LASTS = {
  'reaper.run': 3.9, 'pali.stays': 4.9, 'aba.hunted': 4.4, 'pali.name': 4.9, 'aba.hungry': 5.8, 'pali.asks': 6.3, 'pali.rice': 4.4, 'aba.many': 2.6, 'pali.share': 4.2,
  'man.sun': 3.3, 'pali.come': 5.3, 'pali.promise': 6.3, 'pali.heard': 3.3, 'man.won': 3.7, 'pali.flags': 4.9, 'pali.gaja': 4.7, 'pali.ravi': 4.7, 'pali.megha': 5.1,
  'pali.mayura': 4.5, 'pali.hansa': 5.4, 'canda.tomorrow': 5.6, 'canda.stranger': 7.4, 'canda.first': 3.2, 'aba.leaf': 4, 'siva.sons': 2.7, 'siva.flags': 3.4, 'siva.nobody': 3.3,
  'aba.sword': 4.3, 'siva.all': 5, 'siva.goes': 6, 'pali.lost.gaja': 2.7, 'pali.lost.ravi': 2.7, 'pali.lost.megha': 2.7, 'pali.lost.mayura': 2.8, 'pali.lost.hansa': 2.7,
  'pali.kept': 4.9, 'pali.more': 5.1, 'pali.broken': 2.5, 'pali.honest': 4.3, 'pali.tonight': 3.2,
} satisfies Partial<Record<LineId, number>>

export type Told = keyof typeof LASTS
