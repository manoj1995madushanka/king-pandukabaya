/** What a place must offer, so that people can walk in it and be drawn in it. Units are metres. */
export interface Point { x: number; z: number }

/** All open water has its surface at this height. */
export const WATER_Y = 0

/** A space inside something standing in the water, where a boy can hide and breathe. */
export interface Hollow extends Point {
  /** Radius, measured outside. */
  outer: number
  /** Height of its floor. */
  bottomY: number
  /** Where he looks while he is inside, and where he looks when he comes out. */
  facing: number
  wayOut: number
}

export interface World {
  heightAt(x: number, z: number): number
  /** Every round thing you cannot walk through. */
  readonly obstacles: readonly (Point & { radius: number })[]
  /** Pulls a point back when it has crossed the edge of the place. */
  keepInside(p: Point): void
  readonly hollow: Hollow | null
}

export type TreeKind = 'broad' | 'tall' | 'palm'
export interface Plant extends Point { kind: TreeKind; size: number; turn: number; radius: number }
export interface Rock extends Point { size: number; turn: number; radius: number }
