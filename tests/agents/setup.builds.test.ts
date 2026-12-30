import { afterEach, expect, it } from 'vitest'
import { SiteCopy, project } from '../foundation/site-copy.ts'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

let site: SiteCopy
afterEach(() => {
  site.remove()
})
const setup = () => site.run(process.execPath, ['scripts/setup-site.ts'])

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

it('refuses to run in Foundations itself', async () => {
  site = new SiteCopy({ keep: true })
  await site.run('git', ['init', '--quiet'])
  await site.run('git', ['remote', 'add', 'origin', 'https://github.com/shnfoundation/foundations.git'])
  const refused = await setup()
  expect(refused.code).toBe(1)
  expect(refused.output).toMatch(/Use this template/)
  expect(site.has('.github/build-notes.mjs')).toBe(existsSync(join(project, '.github/build-notes.mjs')))
})
