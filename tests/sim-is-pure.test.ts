import { describe, expect, it } from 'vitest'

/** Every file of the rules as text, by its path from this folder. */
const files = import.meta.glob<string>('../src/sim/**/*.ts', { query: '?raw', import: 'default', eager: true })

/** Imports that bring in more than types from outside `src/sim`. */
function leaks(path: string, code: string): string[] {
  const imports = [...code.matchAll(/(?:^|\n)\s*(?:import|export)\s+(type\s)?(?:[^'";]*?\sfrom\s*)?['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]/g)]
  return imports.flatMap(([, onlyTypes, from, later]) => {
    const target = from ?? later!
    const inside = target.startsWith('.') && new URL(target, new URL(path, 'file:///tests/')).pathname.startsWith('/src/sim/')
    return inside || onlyTypes ? [] : [target]
  })
}

describe('the rules', () => {
  it('import nothing but types from the other folders', () => {
    expect(Object.keys(files).length).toBeGreaterThan(4)
    for (const [file, code] of Object.entries(files)) expect({ file, leaks: leaks(file, code) }).toEqual({ file, leaks: [] })
  })

  it.each([
    ["import { ui } from '../text/ui'", ['../text/ui']],
    ["import {\n  a,\n  type B,\n} from '../../text/ui'", ['../../text/ui']],
    ["import { type LineId } from '../text/lines'", ['../text/lines']],
    ["import 'three'", ['three']],
    ["export { x } from '../view/util'", ['../view/util']],
    ["const later = () => import('../view/stage')", ['../view/stage']],
    ["import type { LineId } from '../text/lines'\nimport { clamp } from './math'", []],
  ])('would notice: %s', (code, expected) => {
    expect(leaks('../src/sim/example.ts', code)).toEqual(expected)
  })
})
