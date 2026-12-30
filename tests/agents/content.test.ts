import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  type Spec,
  checkChanges,
  checkEntries,
  codeProblems,
  readTypes,
  specFields,
} from '../../scripts/lib/content.ts'
import { z } from 'astro/zod'
import { Repo, removeRepos } from '../releases/repos.ts'

// This exists only inside Astro. The script has its own stand-in, which the test runner does not use.
vi.mock('astro:content', () => ({ defineCollection: (c: unknown) => c }))

const here = new URL('../../', import.meta.url)
const post = (fields = '', body = 'Words.') =>
  `---\ntitle: A post\ndescription: A test.\ndate: 2027-01-05\n${fields}---\n\n${body}\n`

describe('cms-publish.json', () => {
  it('matches the content types of the site', async () => {
    const spec = JSON.parse(readFileSync(new URL('cms-publish.json', here), 'utf8')) as Spec
    const types = await readTypes(here)
    expect(spec.contentTypes.map(t => t.name).sort()).toEqual(Object.keys(types).sort())
    for (const { name, fields } of spec.contentTypes)
      expect(fields, 'run: npm run content:check -- --update-spec').toEqual(
        specFields(types[name] as z.ZodType),
      )
  })
  it('refuses a field an agent could not fill in', () => {
    expect(() => specFields(z.object({ a: z.object({ b: z.string() }).describe('x') }))).toThrow(/flat/)
    expect(() => specFields(z.object({ a: z.string() }))).toThrow(/no description/)
  })
})

describe('the entries of this site', () => {
  it('are complete', async () => {
    expect(await checkEntries(fileURLToPath(here), here)).toEqual([])
  })
})

describe('an entry', () => {
  let site: Repo
  beforeEach(() => {
    site = new Repo()
  })
  afterEach(removeRepos)
  const check = (text: string, name = 'src/content/posts/a.mdx') =>
    checkEntries(site.write({ [name]: text, 'src/content/images/a.webp': 'x' }).dir, here)

  it('passes when it is whole', async () => {
    expect(
      await check(
        post(
          'image: a.webp\nimageAlt: A garden\ntags: [garden]\n',
          '<Figure image="a.webp" imageAlt="A > B" />\n\n![A bed](/images/a.webp)\n\n`![](x)`\n\n```html\n<img src="x">\n```',
        ),
      ),
    ).toEqual([])
  })
  it('hears about every problem at once', async () => {
    const problems = await check('---\nimage: a.webp\n---\nWords\n')
    expect(problems).toHaveLength(4)
    expect(problems.join('\n')).toMatch(/title[\s\S]*description[\s\S]*date[\s\S]*imageAlt/)
  })
  it('may use a picture from public/', async () => {
    const text = post('image: /images/b.png\nimageAlt: B\n')
    expect((await check(text)).join()).toMatch(/b\.png is not in public/)
    site.write({ 'public/images/b.png': 'x' })
    expect(await check(text)).toEqual([])
  })
  it.each([
    ['no title', post().replace('title: A post\n', ''), /a\.mdx: title is missing/],
    ['an empty title', post().replace('A post', '""'), /title/],
    ['an empty date', post().replace('2027-01-05', ''), /date/],
    ['a tag without a letter', post('tags: ["!"]\n'), /tags/],
    ['no date', post().replace('date: 2027-01-05\n', ''), /date/],
    ['a date that is not one', post().replace('2027-01-05', 'soon'), /date/],
    ['a misspelled field', post('auther: Dana\n'), /auther is not something/],
    ['a picture nobody described', post('image: a.webp\n'), /imageAlt is missing/],
    ['a picture that is not there', post('image: b.webp\nimageAlt: B\n'), /b\.webp is not in/],
    ['a picture in the text nobody described', post('', '![](/images/a.webp)'), /no description/],
    ['an img tag nobody described', post('', '<img src="/images/a.webp" />'), /no description/],
    [
      'a section with a picture nobody described',
      post('', '<Hero title="Hi" image="a.webp" />'),
      /picture in Hero/,
    ],
    ['an empty description', post('', '<Hero title="Hi" image="a.webp" imageAlt=" " />'), /picture in Hero/],
    [
      'a section with a missing picture',
      post('', '<Hero title="Hi" image="c.webp" imageAlt="C" />'),
      /c\.webp is not in/,
    ],
    [
      'a moving picture whose still one is missing',
      post('', '<Hero title="Hi" image="a.webp" imageAlt="A" imageStill="d.svg" />'),
      /d\.svg is not in/,
    ],
    ['fields that cannot be read', '---\ntitle: "A\n---\n', /cannot be read/],
    ['no fields', 'Only words\n', /must start with ---/],
  ])('is refused with %s', async (_what, text, message) => {
    expect((await check(text)).join('\n')).toMatch(message)
  })
})

describe('a change on a content branch', () => {
  let site: Repo
  beforeEach(() => {
    site = new Repo().write({ 'src/core/Layout.astro': 'layout', 'src/content/posts/a.md': post() })
    site.save('one')
    site.git('switch', '--quiet', '-c', 'content/new')
  })
  afterEach(removeRepos)
  const change = (files: Record<string, string>) => {
    site.write(files).save('change')
    return checkChanges(site.dir, 'main')
  }

  it('may add and edit words and pictures', () => {
    expect(
      change({
        'src/content/posts/b.md': post(),
        'src/content/pages/home.mdx': `${post()}\n<LatestPosts count={2} />\n{/* a note */}\n\nTwo \\{ braces\n\nWe import food and export joy.\n`,
        'public/images/b.webp': 'x',
        'src/content/images/b.png': 'x',
      }),
    ).toEqual([])
  })
  it('must be saved, or the check would miss it', () => {
    site.write({ 'src/core/Layout.astro': 'mine' })
    expect(checkChanges(site.dir, 'main').join()).toMatch(/Layout\.astro: it is not saved/)
  })
  it('may not touch anything else', () => {
    expect(change({ 'src/core/Layout.astro': 'mine' }).join()).toMatch(
      /Layout\.astro: a content change may only/,
    )
    expect(change({ '.github/workflows/x.yml': 'x' }).join()).toMatch(/x\.yml/)
  })
  it('may not move a file out of the code', () => {
    site.git('mv', 'src/core/Layout.astro', 'src/content/posts/Layout.md')
    site.save('move')
    expect(checkChanges(site.dir, 'main').join()).toMatch(/src\/core\/Layout\.astro/)
  })
  it('may not bring a program or a link to another file', () => {
    expect(change({ 'src/content/posts/run.ts': 'x' }).join()).toMatch(/not content/)
    site.git('config', 'core.symlinks', 'true')
    const blob = site.git('hash-object', '-w', '--', 'src/core/Layout.astro')
    site.git('update-index', '--add', '--cacheinfo', `120000,${blob},src/content/images/x.png`)
    site.git('commit', '--quiet', '-m', 'link')
    expect(checkChanges(site.dir, 'main').join()).toMatch(/x\.png: a link/)
  })
  it.each([
    ['import x from "node:fs"'],
    ['export const a = 1'],
    ['{process.env.SECRET}'],
    ['<Hero title={process.env.SECRET} />'],
    ['<script>alert(1)</script>'],
    ['<a href="javascript:alert(1)">x</a>'],
    ['<img src="x" alt="x" onerror="alert(1)" />'],
    ['{/* a */ process.exit() /* b */}'],
    ['\\\\{process.env.SECRET}'],
    ['~~~\n```\n~~~\n\n{process.env.SECRET}\n\n```\n```'],
    ['\\`{process.env.SECRET}\\`'],
    ['[x](java&#x73;cript:alert(1))'],
    ['[x][y]\n\n[y]: javascript:alert(1)'],
    ['<CallToAction buttonHref=" java&#10;script:alert(1)" />'],
    ['<Hero {...globalThis} />'],
    ['<Fragment set:html="x" />'],
    ['<svg><script>1</script></svg>'],
    ['<Hero title="unclosed'],
  ])('may not hold code: %s', code => {
    expect(codeProblems('src/content/pages/x.mdx', `${post()}\n${code}\n`)).not.toEqual([])
  })
  it('may not hold HTML or a bad link in a .md file, where HTML is passed on as it is', () => {
    for (const bad of ['<script>1</script>', '<b onclick=x>x</b>', '[x](javascript:alert(1))'])
      expect(codeProblems('a.md', `${post()}\n${bad}\n`), bad).not.toEqual([])
    expect(
      codeProblems('a.md', `${post()}\nUse {braces} and [a](https://example.org) or <a@example.org>.\n`),
    ).toEqual([])
  })
  it('may not hide code behind a second end of the fields', () => {
    expect(codeProblems('a.mdx', '---\ntitle: x\n---{process.env.SECRET}\n---\n')).not.toEqual([])
  })
  it('may not bring an SVG picture, which can hold code', () => {
    expect(change({ 'public/images/a.svg': '<svg/>' }).join()).toMatch(/a\.svg: an SVG/)
  })
  it('may show code as a sample', () => {
    expect(codeProblems('a.mdx', `${post()}\nUse \`{a}\`.\n\n\`\`\`js\nimport a from 'a'\n\`\`\`\n`)).toEqual(
      [],
    )
  })
})
