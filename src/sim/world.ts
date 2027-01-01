import { distance } from './math'

/** What a place must offer, so that people can walk in it and be drawn in it. Units are metres. */
export interface Point { x: number; z: number }

/** All open water has its surface at this height. */
export const WATER_Y = 0

/** A space inside something standing in the water, where a boy can hide and breathe. */
export interface Hollow extends Point {
  /** Height of its floor. */
  bottomY: number
  /** Where he looks while he is inside, and where he looks when he comes out. */
  facing: number
  wayOut: number
}

export interface Obstacle extends Point { radius: number }

export interface World {
  heightAt(x: number, z: number): number
  /** Every round thing you cannot walk through. */
  readonly obstacles: readonly Obstacle[]
  /** Pulls a point back when it has crossed the edge of the place. */
  keepInside(p: Point): void
  readonly hollow: Hollow | null
  /** Whether this point is among grass as high as a man. */
  inTallGrass(x: number, z: number): boolean
  /** Whether this point is deep mud, where nobody can run. Without it, there is none. */
  isMud?(x: number, z: number): boolean
  /** The camera must not look out from inside these. */
  readonly blocksView: readonly Obstacle[]
}

/** Nobody walks through things: moves a round body out of whatever it touches. */
export function pushOut(p: Point, radius: number, obstacles: readonly Obstacle[]): void {
  for (const o of obstacles) {
    const gap = o.radius + radius
    // Nearly everything is far away, and this runs for everybody in every frame.
    if (Math.abs(p.x - o.x) >= gap || Math.abs(p.z - o.z) >= gap) continue
    const d = distance(p.x, p.z, o.x, o.z)
    if (d < gap && d > 0.0001) {
      p.x = o.x + ((p.x - o.x) / d) * gap
      p.z = o.z + ((p.z - o.z) / d) * gap
    }
  }
}

export type TreeKind = 'broad' | 'tall' | 'palm'
export interface Plant extends Point { kind: TreeKind; size: number; turn: number; radius: number }
export interface Rock extends Point { size: number; turn: number; radius: number }
