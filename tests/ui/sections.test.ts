import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LOWEST, contrast, measure, siteColours } from '../../scripts/lib/contrast.ts'
import { readSection, readSections, sectionList } from '../../scripts/lib/sections.ts'

const read = (file: string) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8')

describe('the page sections', () => {
  it('are listed for agents exactly as they are in the code', () => {
    expect(read('src/core/ui/SECTIONS.md'), 'run: npm run sections').toBe(sectionList(readSections()))
  })
  it('can all be used by name in content', () => {
    const index = read('src/core/ui/sections/index.ts')
    const usable = /export const sections = \{([\s\S]*?)\}/.exec(index)?.[1]?.match(/\b[A-Z]\w+/g) ?? []
    expect(usable.sort()).toEqual(readSections().map(s => s.name))
  })
  it('are on the test page with every option and every choice', () => {
    const page = read('tests/ui/fixtures/every-section.mdx')
    for (const section of readSections()) {
      const tags = page.match(new RegExp(`<${section.name}\\b[^>]*>`, 'g'))?.join('\n') ?? ''
      expect(tags, `${section.name} is not on the test page`).not.toBe('')
      for (const option of section.options) {
        expect(tags, `${section.name} is never shown with ${option.name}`).toMatch(
          new RegExp(`\\b${option.name}\\b`),
        )
        for (const choice of option.choices.slice(1))
          expect(tags, `${section.name} is never shown with ${option.name}="${choice}"`).toContain(
            `${option.name}="${choice}"`,
          )
      }
    }
  })
  it('must describe themselves', () => {
    expect(() => readSection('Bare', '---\ninterface Props {\n  a: string\n}\n---\n')).toThrow(
      'no description',
    )
    expect(() => readSection('Half', '---\n/** Yes. */\ninterface Props {\n  a: string\n}\n---\n')).toThrow(
      'option a',
    )
  })
})

describe('the design', () => {
  it('keeps every text easy to read in the colours of this site', () => {
    const measured = measure(siteColours())
    expect(measured.length).toBeGreaterThan(20)
    expect(measured.filter(m => m.ratio < LOWEST)).toEqual([])
  })
  it('measures as the standard does, and never rounds a fail up to a pass', () => {
    expect(contrast('#000000', '#ffffff')).toBe(21)
    expect(contrast('#777777', '#ffffff')).toBe(4.47)
    expect(contrast('#767676', '#ffffff')).toBe(4.54)
  })

  it('starts from the seven colours of the design it was carried over from', () => {
    const tokens = read('src/core/ui/styles/tokens.css')
    const pairs = Object.fromEntries(
      [
        ...tokens.matchAll(
          /--(ink|ink-soft|paper|paper-sunk|island|island-bg|rule): light-dark\((#\w+), (#\w+)\)/g,
        ),
      ].map(([, name, light, dark]) => [name, [light, dark]]),
    )
    expect(pairs).toEqual({
      ink: ['#101418', '#e8eaed'],
      'ink-soft': ['#5a6472', '#99a2ad'],
      paper: ['#fcfcfd', '#0d1014'],
      'paper-sunk': ['#f1f3f5', '#151a20'],
      island: ['#0b6070', '#6bb9c9'],
      'island-bg': ['#e6f2f6', '#102a33'],
      rule: ['#dde1e6', '#262c33'],
    })
  })
})
