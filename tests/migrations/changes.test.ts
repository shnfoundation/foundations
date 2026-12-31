import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { isSetUp, target } from '../../scripts/migrations/apply.ts'
import { compare } from '../../scripts/migrations/check.ts'
import { needsDatabase } from '../../scripts/lib/release.ts'
import { coreChanges, setupSql } from '../../scripts/setup-sql.ts'
import { Repo, removeRepos } from '../releases/repos.ts'

afterEach(removeRepos)
const at = (name: string) => `supabase/migrations/${name}`
const FIRST = '20270101120000_events.sql'

const repo = () => {
  const site = new Repo().write({ [at(FIRST)]: 'create table public.events (id int);' })
  return { site, base: site.save('feat: events') }
}

describe('the files of a database change', () => {
  it('finds what is new, and nothing when nothing is', () => {
    const { site, base } = repo()
    expect(compare(site.dir, base)).toEqual({ added: [], problems: [] })
    site.write({ [at('20270102120000_places.sql')]: 'x' })
    expect(compare(site.dir, base)).toEqual({ added: ['20270102120000_places.sql'], problems: [] })
  })

  it.each([
    [
      'an edit to a change that was applied',
      { [FIRST]: 'create table public.events (id text);' },
      /was edited/,
    ],
    ['a change with an earlier date', { '20260101120000_old.sql': 'x' }, /comes before/],
    ['a change without a date', { 'places.sql': 'x' }, /needs a name/],
  ])('refuses %s', (_what, files, expected) => {
    const { site, base } = repo()
    site.write(Object.fromEntries(Object.entries(files).map(([name, sql]) => [at(name), sql])))
    expect(compare(site.dir, base).problems.join()).toMatch(expected)
  })

  it('refuses to lose a change that was applied', () => {
    const { site, base } = repo()
    site.git('rm', '--quiet', at(FIRST))
    expect(compare(site.dir, base).problems.join()).toMatch(/was removed/)
  })

  it('takes an older change that comes with an upgrade', () => {
    const { site, base } = repo()
    site.write({ [at('20260101120000_foundations_new.sql')]: 'x' })
    expect(compare(site.dir, base).problems).toEqual([])
  })
})

describe('reaching a database', () => {
  const all = {
    STAGING_PROJECT_ID: 'aaaa',
    STAGING_DB_PASSWORD: 'one',
    PRODUCTION_PROJECT_ID: 'bbbb',
    PRODUCTION_DB_PASSWORD: 'two',
    SUPABASE_ACCESS_TOKEN: 'three',
  }
  it('names everything that is missing', () => {
    expect(() => target('production', { ...all, PRODUCTION_DB_PASSWORD: '' })).toThrow(
      /add PRODUCTION_DB_PASSWORD on GitHub/,
    )
    expect(() => target('staging', {})).toThrow(
      /STAGING_PROJECT_ID and STAGING_DB_PASSWORD and SUPABASE_ACCESS_TOKEN/,
    )
  })
  it('tells a site that has not begun from one that is half done', () => {
    expect(isSetUp({ STAGING_DB_PASSWORD: '', PRODUCTION_PROJECT_ID: 'bbbb' })).toBe(false)
    expect(isSetUp({ STAGING_PROJECT_ID: 'aaaa' })).toBe(true)
  })
  it('never puts a password in a command, where others could read it', () => {
    const to = target('production', all)
    expect(to.args).toEqual(['--project-ref', 'bbbb'])
    expect(to.env.SUPABASE_DB_PASSWORD).toBe('two')
  })
  it('refuses one database for both sites', () => {
    expect(() => target('staging', { ...all, PRODUCTION_PROJECT_ID: 'aaaa' })).toThrow(/must not share/)
  })
})

describe('a release needs the database', () => {
  it.each([
    ['when it changes the database', `database: 'supabase'`, true, ['x.sql'], true],
    ['when it is the first with a database', 'database: false', true, [], true],
    // `production` starts as a copy of `main`, so it can name a database that nobody has set up.
    ['when nothing was ever released', `database: 'supabase'`, false, [], true],
    ['but not when it changes only pages', `database: 'supabase'`, true, [], false],
  ])('%s', (_when, live, released, migrations, expected) => {
    const site = new Repo().write({ 'site.config.ts': `export default {\n  ${live},\n}\n` })
    site.save(released ? 'release: one\n\nFoundations-Release: abc' : 'one')
    site.git('update-ref', 'refs/remotes/origin/production', 'HEAD')
    expect(needsDatabase(site.dir, { sha: '', ships: [], migrations })).toBe(expected)
  })
})

it('keeps setup.sql in step with the changes it is made from', () => {
  expect(readFileSync('supabase/setup.sql', 'utf8')).toBe(setupSql(coreChanges()))
})
