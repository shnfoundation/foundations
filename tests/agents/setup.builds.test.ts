import { afterEach, expect, it } from 'vitest'
import { type Result, SiteCopy, project } from '../foundation/site-copy.ts'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

let site: SiteCopy
const SERVICES = 'src/content/pages/services.mdx'
afterEach(() => {
  site.remove()
})
const setup = () => site.run(process.execPath, ['scripts/setup-site.ts'])
const git = async (...args: string[]) => {
  ok(await site.run('git', ['-c', 'user.name=t', '-c', 'user.email=t@t.invalid', ...args]))
}
const commit = async () => {
  await git('add', '-A')
  await git('commit', '--quiet', '-m', 'saved')
}
/** As a new copy arrives. Its `main` stands in for Foundations, and the owner works beside it. */
const save = async () => {
  site.edit('foundations.json', 'https://github.com/shnfoundation/foundations.git', '.')
  await git('init', '--quiet', '-b', 'main')
  await commit()
  await git('checkout', '--quiet', '-b', 'mine')
}
const ok = (r: Result) => {
  expect(r.code, r.output).toBe(0)
}

it('turns a copy into a site of its own, and leaves it passing its checks', async () => {
  site = new SiteCopy({ keep: true })
  for (const file of [
    'docs/case-study/log.md',
    'docs/devrelay/plan.md',
    'docs/guides/README.md',
    '.claude/skills/build-story/SKILL.md',
  ])
    site.write(file, 'x\n')
  site.write(
    'AGENTS.md',
    '# A\n\n## Before\n\nkept\n\n## After a pull request merges\n\nbuild-story\n\n## Last\n\nalso kept\n',
  )

  await save()

  const first = await setup()
  expect(first.code, first.output).toBe(0)
  for (const gone of [
    'docs/case-study',
    'docs/devrelay',
    '.claude/skills/build-story',
    '.github/build-notes.mjs',
    '.github/workflows/build-notes.yml',
    '.github/workflows/shared-ci.yml',
    '.github/workflows/astro-latest.yml',
  ])
    expect(site.has(gone), gone).toBe(false)
  for (const kept of [
    'docs/guides/README.md',
    '.claude/skills/site-setup/SKILL.md',
    'src/content/pages/home.mdx',
  ])
    expect(site.has(kept), kept).toBe(true)
  for (const name of ['ci', 'release', 'upgrade', 'content-check', 'migrations'])
    expect(site.read(`.github/workflows/${name}.yml`)).toContain('uses: shnfoundation/foundations/')
  expect(site.read('AGENTS.md')).toBe('# A\n\n## Before\n\nkept\n\n## Last\n\nalso kept\n')
  expect(site.read('README.md')).toContain('# Our website')
  // The sample organization, not the pages about Foundations.
  expect(site.read('site.config.ts')).toContain("name: 'Riverside Neighbors'")
  expect(site.read('src/content/pages/home.mdx')).toContain('food pantry')
  expect(site.has('src/content/posts/meet-foundations.md')).toBe(false)
  expect(site.has('src/content/images/market-day.webp')).toBe(true)
  expect(site.has('src/site/sample')).toBe(false)
  for (const file of [
    'pages/features.mdx',
    'pages/install.mdx',
    'pages/privacy.mdx',
    'pages/terms.mdx',
    'pages/services.mdx',
    'posts/what-is-coming.md',
  ])
    expect(site.has(`src/content/${file}`), file).toBe(false)
  const sampled = await site.astro('build')
  expect(sampled.code, sampled.output).toBe(0)
  expect(site.builtWith('shninc.dev')).toEqual([])
  expect(site.builtWith('href="/services/')).toEqual([])
  expect(site.builtWith('Foundations is a fast')).toEqual([])

  // A second run must not undo what the owner wrote since.
  site.write('README.md', 'mine\n')
  site.write('CHANGELOG.md', 'mine\n')
  site.write('.github/workflows/ci.yml', 'mine\n')
  expect((await setup()).code).toBe(0)
  for (const file of ['README.md', 'CHANGELOG.md', '.github/workflows/ci.yml'])
    expect(site.read(file)).toBe('mine\n')

  const tests = await site.run(process.execPath, [
    'node_modules/vitest/vitest.mjs',
    'run',
    '--project',
    'unit',
  ])
  expect(tests.code, tests.output).toBe(0)
})

it('changes nothing while Foundations cannot be asked what it shipped', async () => {
  site = new SiteCopy({ keep: true })
  site.write('.github/build-notes.mjs', 'x\n')
  await save()
  site.edit('foundations.json', '"."', '"./nowhere"')
  const refused = await setup()
  expect(refused.code).toBe(1)
  expect(refused.output).toMatch(/Nothing was changed/)
  expect(site.read('site.config.ts')).toContain("name: 'Foundations'")
  expect(site.has('src/content/posts/meet-foundations.md')).toBe(true)
  expect(site.has('src/site/sample')).toBe(true)
})

it.each([
  ['a contact email, saved', 'site.config.ts', 'contact: {}', "contact: { email: 'me@ours.invalid' }", true],
  ['a new name, not saved', 'site.config.ts', "name: 'Foundations'", "name: 'Ours'", false],
  ['a page of ours, saved', 'src/content/pages/about.mdx', 'Small organizations', 'Our group', true],
  ['a post of ours, not saved', 'src/content/posts/meet-foundations.md', '## Why', '## Us', false],
])('keeps every word after %s', async (_what, file, from, to, saved) => {
  site = new SiteCopy({ keep: true })
  site.write('.github/build-notes.mjs', 'x\n')
  site.write('src/content/pages/privacy.mdx', 'Foundations own\n')
  site.write('src/content/pages/terms.mdx', 'Foundations own\n')
  await save()
  site.write('src/content/pages/terms.mdx', 'Ours\n')
  site.edit(file, from, to)
  if (saved) await commit()
  const mine = site.read(file)
  const home = site.read('src/content/pages/home.mdx')
  const done = await setup()
  ok(done)
  expect(done.output).toMatch(/Your words were kept/)
  expect(site.read(file)).toBe(mine)
  expect(site.read('src/content/pages/home.mdx')).toBe(home)
  expect(site.has('src/content/posts/meet-foundations.md')).toBe(true)
  // Foundations' privacy policy never stays on someone else's site. Terms they rewrote are theirs.
  expect(site.has('src/content/pages/privacy.mdx')).toBe(false)
  expect(site.read('src/content/pages/terms.mdx')).toBe('Ours\n')
})

it('takes the services page, and every link to it, when other words are kept', async () => {
  site = new SiteCopy({ keep: true })
  site.write('.github/build-notes.mjs', 'x\n')
  await save()
  site.edit('site.config.ts', 'contact: {}', "contact: { email: 'me@ours.invalid' }")
  // Changed a little, and it still names SHN Inc.
  site.write(SERVICES, `${site.read(SERVICES)}\nMore words.\n`)
  await commit()
  const kept = ['site.config.ts', 'src/content/pages/contact.mdx'].map(file => [file, site.read(file)])
  const done = await setup()
  ok(done)
  expect(done.output).toMatch(/Your words were kept/)
  expect(site.has(SERVICES)).toBe(false)
  for (const [file = '', words] of kept) expect(site.read(file), file).toBe(words)
  ok(await site.astro('build'))
  expect(site.builtWith('href="/services/')).toEqual([])
})

it('keeps a services page the owner rewrote, and the links to it', async () => {
  site = new SiteCopy({ keep: true })
  site.write('.github/build-notes.mjs', 'x\n')
  await save()
  site.edit('site.config.ts', 'contact: {}', "contact: { email: 'me@ours.invalid' }")
  site.write(SERVICES, '---\ntitle: Our help\ndescription: Ours.\n---\n\nWords.\n')
  await commit()
  ok(await setup())
  expect(site.has(SERVICES)).toBe(true)
  ok(await site.astro('build'))
  expect(site.builtWith('href="/services/')).toEqual(
    expect.arrayContaining(['index.html', 'contact/index.html', 'install/index.html', 'features/index.html']),
  )
})

it('keeps a post the owner added, and copes with a folder they emptied', async () => {
  site = new SiteCopy({ keep: true })
  site.write('.github/build-notes.mjs', 'x\n')
  await save()
  site.write('src/content/pages/mine.mdx', '---\ntitle: Mine\ndescription: Mine.\n---\n')
  await git('rm', '-rq', 'src/content/posts')
  await commit()
  ok(await setup())
  expect(site.has('src/content/pages/mine.mdx')).toBe(true)
  expect(site.has('src/content/posts/garden-beds.md')).toBe(true)
  expect(site.has('src/content/pages/features.mdx')).toBe(false)
})

it('refuses to run in Foundations itself', async () => {
  site = new SiteCopy({ keep: true })
  await site.run('git', ['init', '--quiet'])
  await site.run('git', ['remote', 'add', 'origin', 'https://github.com/shnfoundation/foundations.git'])
  const refused = await setup()
  expect(refused.code).toBe(1)
  expect(refused.output).toMatch(/Use this template/)
  expect(site.has('.github/build-notes.mjs')).toBe(existsSync(join(project, '.github/build-notes.mjs')))
})
