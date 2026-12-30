import { afterEach, expect, it } from 'vitest'
import { type Result, SiteCopy, project } from '../foundation/site-copy.ts'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

let site: SiteCopy
afterEach(() => {
  site.remove()
})
const setup = () => site.run(process.execPath, ['scripts/setup-site.ts'])
/** As a new copy arrives: everything saved in Git. */
const save = async () => {
  for (const args of [
    ['init', '--quiet'],
    ['add', '.'],
    ['-c', 'user.name=t', '-c', 'user.email=t@t.invalid', 'commit', '--quiet', '-m', 'copy'],
  ])
    ok(await site.run('git', args))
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
  for (const name of ['ci', 'release', 'upgrade', 'content-check'])
    expect(site.read(`.github/workflows/${name}.yml`)).toContain('uses: shnfoundation/foundations/')
  expect(site.read('AGENTS.md')).toBe('# A\n\n## Before\n\nkept\n\n## Last\n\nalso kept\n')
  expect(site.read('README.md')).toContain('# Our website')
  // The sample organization, not the pages about Foundations.
  expect(site.read('site.config.ts')).toContain("name: 'Riverside Neighbors'")
  expect(site.read('src/content/pages/home.mdx')).toContain('food pantry')
  expect(site.has('src/content/posts/meet-foundations.md')).toBe(false)
  expect(site.has('src/content/images/market-day.webp')).toBe(true)
  expect(site.has('src/site/sample')).toBe(false)
  for (const file of ['pages/features.mdx', 'pages/install.mdx', 'posts/what-is-coming.md'])
    expect(site.has(`src/content/${file}`), file).toBe(false)
  const sampled = await site.astro('build')
  expect(sampled.code, sampled.output).toBe(0)
  expect(site.builtWith('shninc.dev')).toEqual([])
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

it.each([
  ['there is no Git to keep the old words', async () => {}],
  [
    'words are not saved',
    async () => {
      await save()
      site.write('src/content/pages/about.mdx', 'mine\n')
    },
  ],
])('changes nothing while %s', async (_why, prepare) => {
  site = new SiteCopy({ keep: true })
  site.write('.github/build-notes.mjs', 'x\n')
  await prepare()
  const about = site.read('src/content/pages/about.mdx')
  const refused = await setup()
  expect(refused.code).toBe(1)
  expect(refused.output).toMatch(/commit first/)
  expect(site.read('site.config.ts')).toContain("name: 'Foundations'")
  expect(site.read('src/content/pages/about.mdx')).toBe(about)
  expect(site.has('src/content/posts/meet-foundations.md')).toBe(true)
  expect(site.has('src/site/sample')).toBe(true)
})

it('keeps every word of a copy someone has already made theirs', async () => {
  site = new SiteCopy({ keep: true })
  site.write('.github/build-notes.mjs', 'x\n')
  site.edit('site.config.ts', "name: 'Foundations'", "name: 'Ours'")
  await save()
  const home = site.read('src/content/pages/home.mdx')
  ok(await setup())
  expect(site.read('site.config.ts')).toContain("name: 'Ours'")
  expect(site.read('src/content/pages/home.mdx')).toBe(home)
  expect(site.has('src/content/posts/meet-foundations.md')).toBe(true)
})

it('keeps a post the owner added, and copes with a folder they emptied', async () => {
  site = new SiteCopy({ keep: true })
  site.write('.github/build-notes.mjs', 'x\n')
  site.write('src/content/pages/mine.mdx', '---\ntitle: Mine\ndescription: Mine.\n---\n')
  await save()
  ok(await site.run('git', ['rm', '-rq', 'src/content/posts']))
  ok(
    await site.run('git', ['-c', 'user.name=t', '-c', 'user.email=t@t.invalid', 'commit', '-qm', 'no posts']),
  )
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
