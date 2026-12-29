import { describe, expect, it } from 'vitest'
import { lines, speakers } from '../src/text/lines'
import { fourYears, listed, prologue, type Text, ui, yearsBetween } from '../src/text/ui'

const named = (name: string, texts: Text[]) => Object.fromEntries(texts.map((text, i) => [`${name} ${i + 1}`, text]))
const everything = Object.entries<Text>({
  ...lines, ...speakers, ...ui, ...named('prologue', prologue), ...named('cloth taken', yearsBetween(true)), ...named('cloth left', yearsBetween(false)),
  ...named('Sena left', fourYears('home', false)), ...named('Sena lost', fourYears('lost', true)),
})
const SINHALA = /[\u0D80-\u0DFF]/

describe('every text', () => {
  it.each(everything)('%s is written in Sinhala and in English', (id, { si, en }) => {
    // The button that changes the language names the other one.
    const [first, second] = id === 'otherLanguage' ? [en, si] : [si, en]
    expect(first).toMatch(SINHALA)
    expect(second).toMatch(/[A-Za-z]/)
    expect(second).not.toMatch(SINHALA)
  })

  it('puts names in a row without borrowing words from the other language', () => {
    expect([['සුමන'], ['සුමන', 'දේව'], ['සුමන', 'දේව', 'වේල']].map(names => listed(names, 'si'))).toEqual(['සුමන', 'සුමන සහ දේව', 'සුමන, දේව සහ වේල'])
    expect(listed(['Sumana', 'Deva', 'Vela'], 'en')).toBe('Sumana, Deva, and Vela')
  })

  it('fills in the same names in both languages', () => {
    for (const [, { si, en }] of everything) expect(si.match(/\{\w+\}/g)?.sort()).toEqual(en.match(/\{\w+\}/g)?.sort())
  })
})
