import { afterEach, expect, it } from 'vitest'
import { type Result, SiteCopy } from '../foundation/site-copy.ts'

let site: SiteCopy
afterEach(() => {
  site.remove()
})
const ok = (r: Result) => {
  expect(r.code, r.output).toBe(0)
}

it('changes the home page, and adds a page, from content files alone', async () => {
  site = new SiteCopy({ keep: true })
  site.write(
    'src/content/pages/home.mdx',
    '---\ntitle: Home\ndescription: A test.\n---\n\n<Hero title="WORDS-FROM-CONTENT" />\n',
  )
  site.write(
    'src/content/pages/programs/summer.mdx',
    '---\ntitle: Summer\ndescription: A test.\n---\n\nNEW-PAGE\n',
  )
  site.write(
    'src/content/pages/secret.mdx',
    '---\ntitle: Secret\ndescription: A test.\ndraft: true\n---\n\nDRAFT-PAGE\n',
  )
  ok(await site.astro('build'))
  expect(site.builtWith('WORDS-FROM-CONTENT')).toEqual(['index.html'])
  expect(site.builtWith('NEW-PAGE')).toEqual(['programs/summer/index.html'])
  expect(site.builtWith('DRAFT-PAGE')).toEqual([])
})

it('takes a new name, menu, colour and font from site.config.ts and brand.css alone', async () => {
  site = new SiteCopy()
  site.edit('site.config.ts', "label: 'Home'", "label: 'START-HERE'")
  site.edit('src/site/brand.css', '#0b6070', '#7a1f3d')
  site.edit('src/site/brand.css', "--font-display: 'Inter'", "--font-display: 'Georgia'")
  ok(await site.astro('build'))
  const home = site.read('dist/index.html')
  expect(home).toContain('<title>Test Pantry</title>')
  expect(home).toContain('START-HERE')
  const styles = site
    .built()
    .filter(f => f.endsWith('.css'))
    .map(f => site.read(`dist/${f}`))
    .join('')
  expect(styles + home).toContain('#7a1f3d')
  expect(styles + home).toMatch(/--font-display:\s*["']?Georgia/)
})

it.each([
  ['a missing title', 'description: A test.\ndate: 2027-01-05', /title/],
  [
    'a picture nobody described',
    'title: A\ndescription: A test.\ndate: 2027-01-05\nimage: garden.webp',
    /imageAlt is missing/,
  ],
  ['a field that does not exist', 'title: A\ndescription: A test.\ndate: 2027-01-05\ntitel: B', /titel/],
])('refuses a post with %s', async (_what, fields, message) => {
  site = new SiteCopy({ keep: true })
  site.write('src/content/posts/broken.md', `---\n${fields}\n---\n\nWords.\n`)
  const result = await site.astro('build')
  expect(result.code).not.toBe(0)
  expect(result.output).toMatch(message)
})

it('starts blank: one empty home page that builds, and never by losing unsaved work', async () => {
  site = new SiteCopy({ keep: true })
  const before = site.read('src/content/pages/about.mdx')
  const refused = await site.run(process.execPath, ['scripts/start-blank.ts'])
  expect(refused.code).toBe(1)
  expect(site.read('src/content/pages/about.mdx')).toBe(before)

  ok(await site.run(process.execPath, ['scripts/start-blank.ts', '--force']))
  ok(await site.astro('check'))
  ok(await site.astro('build'))
  expect(
    site
      .built()
      .filter(f => f.endsWith('.html'))
      .sort(),
  ).toEqual(['404.html', 'index.html'])
  expect(site.read('dist/index.html')).not.toContain('href="/about/"')
  expect(site.builtWith('010-0100')).toEqual([])

  // Details someone already gave are kept.
  site.edit('site.config.ts', '  contact: {},', "  contact: {\n    phone: '(513) 555-0142',\n  },")
  ok(await site.run(process.execPath, ['scripts/start-blank.ts', '--force']))
  expect(site.read('site.config.ts')).toContain('(513) 555-0142')
})
