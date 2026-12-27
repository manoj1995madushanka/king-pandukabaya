/** A note: how many half steps above the root it is, or null for a breath, and how many beats it lasts. */
export type Note = readonly [step: number | null, beats: number]
export interface Tune { root: number; beat: number; notes: readonly Note[] }

/** What Datta plays, over and over. It comes to rest only at the very end. */
export const DATTAS_TUNE: Tune = {
  root: 587.3, beat: 0.46,
  notes: [
    [0, 1.5], [3, 0.5], [5, 1], [7, 2], [5, 0.5], [3, 0.5], [5, 2], [null, 0.75],
    [7, 1], [10, 0.5], [12, 1.5], [10, 0.5], [7, 0.5], [5, 1], [7, 2.5], [null, 0.75],
    [12, 1], [10, 0.5], [7, 0.5], [10, 1.5], [7, 0.5], [5, 0.5], [3, 1], [5, 0.5], [3, 0.5], [0, 3], [null, 2.5],
  ],
}

/** What Sena sings on his way with the fire. A walking song. */
export const SENAS_SONG: Tune = {
  root: 349.2, beat: 0.36,
  notes: [
    [0, 1], [0, 0.5], [2, 0.5], [4, 1], [7, 1], [4, 1], [2, 1], [0, 2], [null, 1],
    [4, 1], [4, 0.5], [7, 0.5], [9, 1], [7, 1], [4, 0.5], [2, 0.5], [4, 2], [null, 2],
  ],
}
