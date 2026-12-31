// Only for Foundations. Node is a minimum, set by engines.node, never one exact version on a computer.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { expect, it } from 'vitest'

const read = (name: string) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8')

it('has no version file, which would make a version switcher ask for that exact Node', () => {
  for (const name of ['.nvmrc', '.node-version'])
    expect(existsSync(new URL(`../${name}`, import.meta.url)), name).toBe(false)
})

it('runs every workflow on Node 22, without reading a version file a site may not have', () => {
  for (const name of readdirSync(new URL('workflows/', import.meta.url))) {
    const text = read(`.github/workflows/${name}`)
    const setups = text.match(/uses: actions\/setup-node@/g)?.length ?? 0
    expect(text.match(/node-version: 22$/gm)?.length ?? 0, name).toBe(setups)
    expect(text, name).not.toContain('node-version-file')
  }
})

it('builds on Netlify with a Node that engines.node allows', () => {
  const version = (text: string, pattern: RegExp) => pattern.exec(text)?.[1] ?? ''
  const lowest = version(read('package.json'), /"node": ">=([\d.]+)"/)
  const netlify = version(read('netlify.toml'), /NODE_VERSION = "([\d.]+)"/)
  expect(lowest).not.toBe('')
  expect(netlify.localeCompare(lowest, 'en', { numeric: true })).toBeGreaterThanOrEqual(0)
})

// The file is gone from here but stays on the list: that is what makes `npm run upgrade` remove a site's copy.
it('still counts .nvmrc as a Foundations file', () => {
  expect(read('foundations.json')).toContain('".nvmrc"')
})
