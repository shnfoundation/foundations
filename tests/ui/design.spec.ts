import { readFileSync } from 'node:fs'
import { type Page, expect, test } from '@playwright/test'
import { LOWEST, contrast, pairs } from '../../scripts/lib/contrast.ts'
import { themes } from './helpers.ts'

const colours = ['ink', 'ink-soft', 'paper', 'paper-sunk', 'island', 'island-bg', 'rule']

/** The pairs of values this site asks for, from its brand file or else the design's own. */
function wanted(name: string): { light: string; dark: string } {
  for (const file of ['src/site/brand.css', 'src/core/ui/styles/tokens.css']) {
    const pair = new RegExp(`--${name}:\\s*light-dark\\(\\s*(#\\w{6}),\\s*(#\\w{6})\\s*\\)`).exec(
      readFileSync(file, 'utf8'),
    )
    if (pair) return { light: pair[1] ?? '', dark: pair[2] ?? '' }
  }
  throw new Error(`--${name} has no light and dark value`)
}

const shown = (page: Page, names: string[]) =>
  page.evaluate(names => {
    const probe = document.body.appendChild(document.createElement('i'))
    const values = names.map(name => {
      probe.style.color = `var(--${name})`
      const parts = getComputedStyle(probe).color.match(/\d+/g) ?? []
      return `#${parts
        .slice(0, 3)
        .map(n => Number(n).toString(16).padStart(2, '0'))
        .join('')}`
    })
    probe.remove()
    return values
  }, names)

for (const theme of themes) {
  const other = theme === 'light' ? 'dark' : 'light'
  test(`the seven colours are right in the ${theme} theme`, async ({ page }) => {
    const right = colours.map(name => wanted(name)[theme])
    await page.emulateMedia({ colorScheme: theme })
    await page.goto('/')
    expect(await shown(page, colours), 'following the device').toEqual(right)

    await page.emulateMedia({ colorScheme: other })
    await page.evaluate(t => (document.documentElement.dataset.theme = t), theme)
    expect(await shown(page, colours), 'chosen by the visitor').toEqual(right)
  })

  test(`every text is easy to read in the ${theme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme })
    await page.goto('/')
    const values = await shown(page, pairs.flat())
    const measured = pairs.map(([text, ground], i) => ({
      pair: `${text} on ${ground}`,
      ratio: contrast(values[2 * i] ?? '', values[2 * i + 1] ?? ''),
    }))
    test.info().annotations.push({ type: 'contrast', description: JSON.stringify(measured) })
    expect(measured.filter(m => m.ratio < LOWEST)).toEqual([])
  })
}

test('Auk components take the colours, the font and the corners of the design', async ({ page }) => {
  await page.goto('/test-sections/')
  const button = page.locator('.auk-button').first()
  const [ground, text, corner] = await shown(page, ['island', 'paper']).then(async ([a, b]) => [
    a,
    b,
    await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--radius').trim()),
  ])
  const rgb = (hex = '') => `rgb(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`
  await expect(button).toHaveCSS('background-color', rgb(ground))
  await expect(button).toHaveCSS('color', rgb(text))
  expect(await button.evaluate(e => getComputedStyle(e).borderRadius)).toBe(
    `${parseFloat(corner ?? '') * 16}px`,
  )
})
