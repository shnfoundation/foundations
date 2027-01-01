import { expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { project } from '../foundation/site-copy.ts'

// The rules of Foundations' own services page. Its words may change, so no sentence is checked here.
const page = readFileSync(join(project, 'src/content/pages/services.mdx'), 'utf8')
const words = page.replace(/^---[\s\S]*?\n---/, '')

it('keeps the services page to its shape and rules', () => {
  const sections = [...words.matchAll(/^<(Cards|Text|Questions|CallToAction)\b/gm)].map(m => m[1])
  expect(sections).toEqual(['Cards', 'Text', 'Text', 'Questions', 'CallToAction'])
  expect(words.match(/<Card /g), 'three services').toHaveLength(3)
  expect(words, 'no figures').not.toMatch(/[0-9$€£]/)
  expect(words, 'no promised reply time').not.toMatch(/\b(within|hours?|days?|weeks?)\b/i)
  // Setup takes the page off a new site only while it says who sells.
  expect(words).toContain('SHN Inc.')
})
