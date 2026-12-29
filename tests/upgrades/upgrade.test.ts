import { existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { describeUpgrade, mergePackage, upgrade } from '../../scripts/lib/upgrade.ts'
import { Repo, removeRepos } from '../releases/repos.ts'

const lines = (...changes: [number, string][]) => {
  const all = Array.from({ length: 20 }, (_, i) => `line ${i + 1}`)
  for (const [n, text] of changes) all[n - 1] = text
  return `${all.join('\n')}\n`
}
const manifest = (
  version: string,
  repository: string,
  core = ['src/core/**', 'supabase/migrations/*_foundations_*.sql', 'foundations.json'],
) => JSON.stringify({ version, repository, core })
const pack = (check = 'node -e 0', more = {}) =>
  `${JSON.stringify({ name: 'x', version: '1.0.0', scripts: { check, ...more } }, null, 2)}\n`

let foundations: Repo
let site: Repo
const SITE = {
  'site.config.ts': 'my settings\n',
  'src/site/brand.css': 'my colours\n',
  'src/pages/index.astro': 'my page\n',
  'src/content/pages/home.mdx': 'my words\n',
  'src/content.config.ts': 'my fields\n',
  'public/logo.svg': 'my logo\n',
  'cms-publish.json': '{"mine":true}\n',
  '.github/workflows/ci.yml': 'my workflow\n',
}
const FIRST = {
  'src/core/a.ts': lines(),
  'src/core/b.ts': lines(),
  'src/core/gone.ts': 'old\n',
  'package.json': pack(),
}

beforeEach(() => {
  foundations = new Repo()
  const address = foundations.dir
  foundations.write({
    ...FIRST,
    'site.config.ts': 'sample\n',
    'foundations.json': manifest('1.0.0', address),
  })
  foundations.save('one')
  foundations.git('tag', 'v1.0.0')
  // A site made from the template: the same files, but no shared history.
  site = new Repo()
  site.write({ ...FIRST, ...SITE, 'foundations.json': manifest('1.0.0', address) }).save('my site')
})
afterEach(removeRepos)

const publish = (version: string, files: Record<string, string>, core?: string[]) => {
  foundations.write({ ...files, 'foundations.json': manifest(version, foundations.dir, core) })
  foundations.save(version)
  foundations.git('tag', `v${version}`)
}

describe('npm run upgrade', () => {
  it('updates core files, combines edits, lists database changes and leaves site files alone', () => {
    site.write({ 'src/core/b.ts': lines([2, 'MINE']) }).save('an edit in a core file')
    rmSync(join(foundations.dir, 'src/core/gone.ts'))
    publish('1.1.0', {
      'src/core/a.ts': lines([1, 'NEW']),
      'src/core/b.ts': lines([19, 'NEW']),
      'src/core/added.ts': 'added\n',
      'supabase/migrations/0002_foundations_things.sql': 'create table things ();\n',
      'site.config.ts': 'a new sample\n',
      'src/site/brand.css': 'new colours\n',
      'public/logo.svg': 'new logo\n',
      '.github/workflows/ci.yml': 'new workflow\n',
    })
    const result = upgrade(site.dir)

    expect(result).toMatchObject({
      outcome: 'ready',
      from: '1.0.0',
      to: '1.1.0',
      conflicts: [],
      merged: ['src/core/b.ts'],
    })
    expect(result.migrations).toEqual(['supabase/migrations/0002_foundations_things.sql'])
    expect(site.read('src/core/a.ts')).toBe(lines([1, 'NEW']))
    expect(site.read('src/core/b.ts')).toBe(lines([2, 'MINE'], [19, 'NEW']))
    expect(site.read('src/core/added.ts')).toBe('added\n')
    expect(existsSync(join(site.dir, 'src/core/gone.ts'))).toBe(false)
    for (const [name, text] of Object.entries(SITE)) expect(site.read(name), name).toBe(text)
    expect(site.git('diff', '--name-only', 'main', '--', ...Object.keys(SITE))).toBe('')
    expect(site.git('status', '--porcelain')).toBe('')
    expect(site.git('branch', '--show-current')).toBe('foundations-v1.1.0')
  })

  it('leaves a file alone once a release stops counting it as core, changed or removed', () => {
    rmSync(join(foundations.dir, 'src/core/gone.ts'))
    publish('1.1.0', { 'src/core/a.ts': lines([1, 'NEW']), 'src/core/b.ts': lines([1, 'NEW']) }, [
      'src/core/b.ts',
      'foundations.json',
    ])
    expect(upgrade(site.dir)).toMatchObject({ outcome: 'ready', conflicts: [] })
    expect(site.read('src/core/a.ts')).toBe(lines())
    expect(site.read('src/core/gone.ts')).toBe('old\n')
    expect(site.read('src/core/b.ts')).toBe(lines([1, 'NEW']))
  })

  it('never opens a site file, even when a release claims it as core', () => {
    publish('1.1.0', { 'site.config.ts': 'taken over\n', 'src/content/pages/home.mdx': 'taken over\n' }, [
      '**',
    ])
    upgrade(site.dir)
    expect(site.read('site.config.ts')).toBe(SITE['site.config.ts'])
    expect(site.read('src/content/pages/home.mdx')).toBe(SITE['src/content/pages/home.mdx'])
  })

  it('lists a file both sides changed, and does not call it done', () => {
    site.write({ 'src/core/a.ts': lines([1, 'MINE']) }).save('an edit')
    publish('1.1.0', { 'src/core/a.ts': lines([1, 'NEW']) })
    const before = site.git('rev-parse', 'main')
    const result = upgrade(site.dir)
    expect(result.outcome).toBe('conflicts')
    expect(result.conflicts.join()).toContain('src/core/a.ts')
    expect(site.read('src/core/a.ts')).toMatch(/<<<<<<< yours\nMINE\n[\s\S]*NEW\n>>>>>>>/)
    expect(site.git('rev-parse', 'HEAD')).toBe(before)
  })

  it('leaves the original branch as it was when the checks fail', () => {
    const before = site.git('rev-parse', 'main')
    publish('1.1.0', {
      'src/core/a.ts': 'broken\n',
      'package.json': pack(`node -e "console.log('SAD');process.exit(1)"`),
    })
    const result = upgrade(site.dir)
    expect(result.outcome).toBe('failed')
    expect(describeUpgrade(result)).toContain('SAD')
    expect(site.git('rev-parse', 'main')).toBe(before)
    site.git('switch', '--quiet', 'main')
    expect(site.read('src/core/a.ts')).toBe(lines())
  })

  it('refuses when there is unsaved work', () => {
    publish('1.1.0', { 'src/core/a.ts': 'new\n' })
    site.write({ 'notes.txt': 'not saved' })
    expect(() => upgrade(site.dir)).toThrow(/unsaved work/)
    expect(site.git('branch', '--show-current')).toBe('main')
    expect(site.read('notes.txt')).toBe('not saved')
  })

  it('does nothing on the newest release, and never goes back', () => {
    foundations.git('tag', 'v0.9.0')
    foundations.git('tag', 'v2.0.0-beta.1')
    expect(upgrade(site.dir).outcome).toBe('none')
    expect(site.git('branch', '--show-current')).toBe('main')
  })

  it('takes the highest number, not the last one by name', () => {
    publish('1.9.0', { 'src/core/a.ts': 'nine\n' })
    publish('1.10.0', { 'src/core/a.ts': 'ten\n' })
    expect(upgrade(site.dir).to).toBe('1.10.0')
    expect(site.read('src/core/a.ts')).toBe('ten\n')
  })
})

describe('package.json', () => {
  const base = { scripts: { check: 'a', old: 'x' }, dependencies: { astro: '^7.5.4', react: '^19.0.0' } }
  const next = {
    scripts: { check: 'b', extra: 'y' },
    dependencies: { astro: '^7.6.0', react: '^19.1.0', rss: '^4.0.0' },
  }

  it('changes only what Foundations owns', () => {
    const own = {
      name: 'mine',
      scripts: { ...base.scripts, mine: 'z' },
      dependencies: { ...base.dependencies, maps: '^1.0.0' },
    }
    const { result, notes } = mergePackage(base, next, own)
    expect(result).toEqual({
      name: 'mine',
      scripts: { check: 'b', mine: 'z', extra: 'y' },
      dependencies: { astro: '^7.6.0', maps: '^1.0.0', react: '^19.1.0', rss: '^4.0.0' },
    })
    expect(notes).toEqual([])
  })

  it('keeps a package the site moved ahead, and catches up one it left behind', () => {
    const own = (astro: string) => ({ ...base, dependencies: { ...base.dependencies, astro } })
    const at = (astro: string) =>
      (mergePackage(base, next, own(astro)).result.dependencies as Record<string, string>).astro
    expect(at('^8.0.0')).toBe('^8.0.0')
    expect(at('^7.5.9')).toBe('^7.6.0')
  })

  it('keeps a script the site rewrote, and says so', () => {
    const { result, notes } = mergePackage(base, next, {
      ...base,
      scripts: { ...base.scripts, check: 'mine' },
    })
    expect((result.scripts as Record<string, string>).check).toBe('mine')
    expect(notes.join()).toContain('check')
  })
})
