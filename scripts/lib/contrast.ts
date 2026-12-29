// Measures whether text is easy to read on the colours behind it. 4.5 is the lowest allowed (WCAG 2.2 AA).
import { readFileSync } from 'node:fs'

export const LOWEST = 4.5

/** Every pair of text and background the design uses. */
export const pairs: [text: string, ground: string][] = [
  ...['paper', 'paper-sunk'].flatMap(ground =>
    ['ink', 'ink-soft', 'island', 'success', 'warning', 'danger', 'info'].map((text): [string, string] => [
      text,
      ground,
    ]),
  ),
  ['ink', 'island-bg'],
  ['island', 'island-bg'],
  ['paper', 'island'],
  ['paper', 'danger'],
  ['paper', 'ink'],
  ['paper', 'ink-soft'],
  ...['success', 'warning', 'danger', 'info'].map((kind): [string, string] => [kind, `${kind}-bg`]),
]

const light = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Rounded down, so 4.499 never reads as a pass. */
export function contrast(a: string, b: string): number {
  const [dim = 0, bright = 0] = [light(a), light(b)].sort((x, y) => x - y)
  return Math.floor(((bright + 0.05) / (dim + 0.05)) * 100) / 100
}

/** A site's colours: its brand file first, then the design's own. Only colours written as #rrggbb. */
export function readColours(...files: URL[]): Record<string, { light: string; dark: string }> {
  const colours: Record<string, { light: string; dark: string }> = {}
  for (const file of files) {
    const text = readFileSync(file, 'utf8')
    const own: string[] = []
    for (const [, name = '', light = '', dark = ''] of text.matchAll(
      /--([\w-]+):\s*light-dark\(\s*(#[\da-f]{6})\s*,\s*(#[\da-f]{6})\s*\)/gi,
    )) {
      own.push(name)
      colours[name] ??= { light, dark }
    }
    // A colour this cannot read must not pass as if it had been measured.
    for (const name of new Set(pairs.flat()))
      if (new RegExp(`^\\s*--${name}:`, 'm').test(text) && !own.includes(name))
        throw new Error(`--${name} cannot be measured. Write it as light-dark(#7a1f3d, #e59ab2)`)
  }
  return colours
}

export const siteColours = () =>
  readColours(
    new URL('../../src/site/brand.css', import.meta.url),
    new URL('../../src/core/ui/styles/tokens.css', import.meta.url),
  )

export function measure(colours: ReturnType<typeof readColours>) {
  return pairs.flatMap(([text, ground]) =>
    (['light', 'dark'] as const).flatMap(theme => {
      const [a, b] = [colours[text]?.[theme], colours[ground]?.[theme]]
      return a && b ? [{ theme, text, ground, ratio: contrast(a, b) }] : []
    }),
  )
}
