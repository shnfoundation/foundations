// Checks and releases database changes on real databases, which it starts itself: npm run test:database
import { chmodSync, cpSync, readFileSync, writeFileSync } from 'node:fs'
import { type Server, createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { join } from 'node:path'
import { execFile } from 'node:child_process'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { prove } from '../../scripts/migrations/check.ts'
import { LocalDatabase } from '../../scripts/migrations/local.ts'
import { coreChanges } from '../../scripts/setup-sql.ts'
import { cleanEnv, project } from '../foundation/site-copy.ts'
import { Repo, removeRepos } from '../releases/repos.ts'

const at = (name: string) => `supabase/migrations/${name}`
const core = Object.fromEntries(coreChanges().map(({ name, sql }) => [at(name), sql]))
const RULES = 'supabase/tests/foundations_profiles.test.sql'
const EVENTS = '20270101120000_events.sql'
const NEXT = '20270102120000_next.sql'

describe('the check on a pull request', () => {
  afterEach(removeRepos)
  /** The live site uses `title`, and nothing uses `notes`. */
  const check = (sql: string) => {
    const site = new Repo().write({
      ...core,
      [RULES]: readFileSync(join(project, RULES), 'utf8'),
      [at(EVENTS)]: 'create table public.events (id int primary key, title text, notes text);',
      'src/events.ts': 'export const show = (event: { title: string }) => event.title\n',
    })
    const live = site.save('feat: events')
    site.write({ [at(NEXT)]: sql })
    return prove(site.dir, [NEXT], live, { name: 'check-test', port: 55341 }).join('\n')
  }

  it('passes a change that only adds', () => {
    expect(check('alter table public.events add column place text;')).toBe('')
  })
  it.each([
    [
      'a change that does not work',
      'alter table public.nowhere add column x text;',
      /does not work[^]*nowhere/,
    ],
    [
      'removing what the live site uses',
      'alter table public.events drop column title;',
      /live site uses "title"/,
    ],
    [
      'renaming what the live site uses, even when it is marked',
      '-- removes: title\nalter table public.events rename column title to name;',
      /live site uses "title"/,
    ],
    [
      'removing something without saying so',
      'alter table public.events drop column notes;',
      /-- removes: notes/,
    ],
    [
      'a change that breaks the rules for people',
      'grant update on public.profiles to authenticated; create policy oops on public.profiles for update to authenticated using (true);',
      /own tests fail/,
    ],
  ])('stops %s', (_what, sql, expected) => {
    expect(check(sql)).toMatch(expected)
  })
  it('lets something unused go when the change says so', () => {
    expect(check('-- removes: notes\nalter table public.events drop column notes;')).toBe('')
  })
})

describe('setup.sql', () => {
  it('makes the whole database when it is pasted, and a release then has nothing left to apply', () => {
    const db = new LocalDatabase({ name: 'pasted', port: 55351 })
    try {
      db.start()
      db.paste(readFileSync(join(project, 'supabase/setup.sql'), 'utf8'))
      db.write(Object.fromEntries(coreChanges().map(({ name, sql }) => [name, sql])))
      const push = db.try('db', 'push', '--db-url', db.url, '--dry-run', '--yes')
      expect(push.ok, push.error).toBe(true)
      expect(push.out + push.error).toMatch(/up to date/i)
      db.copy(join(project, 'supabase/tests'), 'tests')
      const tests = db.try('test', 'db')
      expect(tests.ok, tests.out + tests.error).toBe(true)
    } finally {
      db.stop()
    }
  })
})

// One story, with the real Release script: each test goes on from the one before.
describe('from the test site to the real one', () => {
  const databases = {
    staging: new LocalDatabase({ name: 'staging', port: 55361 }),
    production: new LocalDatabase({ name: 'production', port: 55371 }),
  }
  let github: Repo
  let work: Repo
  let web: Server
  let live = ''

  beforeAll(async () => {
    databases.staging.start()
    databases.production.start()
    // Both addresses show what GitHub has on their branch, as Netlify does.
    web = createServer((request, response) => {
      const branch = request.url?.startsWith('/live') ? 'production' : 'main'
      response.end(JSON.stringify({ commit: github.git('rev-parse', branch) }))
    })
    await new Promise<void>(ready => web.listen(0, ready))
    const base = `http://localhost:${(web.address() as AddressInfo).port}`

    github = new Repo('--bare')
    work = new Repo()
    work.git('remote', 'add', 'origin', github.dir)
    cpSync(join(project, 'scripts'), join(work.dir, 'scripts'), { recursive: true })
    // Stands in for GitHub's own answer that the checks passed.
    writeFileSync(
      join(work.dir, 'gh'),
      `#!/bin/sh\necho '[{"status":"completed","conclusion":"success","createdAt":"1"}]'\n`,
    )
    chmodSync(join(work.dir, 'gh'), 0o755)
    merge({
      'site.config.ts': `export default {\n  url: '${base}/live',\n  stagingUrl: '${base}/test',\n  database: 'supabase',\n}\n`,
      'package.json': '{"type":"module"}',
      ...core,
    })
    work.git('push', '--quiet', 'origin', 'main:production')
    live = github.git('rev-parse', 'production')
  })
  afterAll(() => {
    web?.close()
    for (const db of Object.values(databases)) db.stop()
    removeRepos()
  })

  const merge = (files: Record<string, string>) => {
    work.write(files).save('feat: something')
    work.git('push', '--quiet', 'origin', 'main')
  }
  /** A database on this computer has no certificate. */
  const plain = (db: LocalDatabase) => `${db.url}?sslmode=disable`
  const node = (args: string[], passwords = true) =>
    new Promise<{ code: number; text: string }>(done => {
      const env = {
        ...cleanEnv(),
        PATH: `${work.dir}:${process.env.PATH}`,
        ...(passwords
          ? { STAGING_DB_URL: plain(databases.staging), PRODUCTION_DB_URL: plain(databases.production) }
          : {}),
      }
      execFile(process.execPath, args, { cwd: work.dir, env }, (error, out, err) => {
        done({ code: error ? 1 : 0, text: out + err })
      })
    })
  const release = (passwords = true) => node(['scripts/release.ts', 'release'], passwords)
  const staging = () => node(['scripts/migrate.ts', 'staging'])
  const has = (which: keyof typeof databases, table: string) =>
    databases[which].query(`select 1 from pg_tables where schemaname = 'public' and tablename = '${table}'`)
      .length === 1
  const isLive = () => github.git('rev-parse', 'production')

  it('puts a merged change on the test database, once', async () => {
    merge({ [at(EVENTS)]: 'create table public.events (id int);' })
    const first = await staging()
    expect(first.text).toContain(EVENTS)
    expect(first.code).toBe(0)
    expect(has('staging', 'events')).toBe(true)
    expect(has('production', 'events')).toBe(false)
    expect((await staging()).text).toMatch(/already has every change/)
  })

  it('names the password that is missing, and changes nothing', async () => {
    const stopped = await release(false)
    expect(stopped.code).toBe(1)
    expect(stopped.text).toMatch(/PRODUCTION_DB_PASSWORD/)
    expect(isLive()).toBe(live)
  })

  it('applies it to the real database, then publishes the site', async () => {
    const released = await release()
    expect(released.code, released.text).toBe(0)
    expect(released.text.indexOf('The real database now has')).toBeGreaterThan(-1)
    expect(released.text.indexOf('The real database now has')).toBeLessThan(
      released.text.indexOf('It is live'),
    )
    expect(has('production', 'events')).toBe(true)
    expect(isLive()).not.toBe(live)
    live = isLive()
  })

  it('needs no database password when a release changes only pages', async () => {
    merge({ 'page.txt': 'new' })
    const released = await release(false)
    expect(released.code, released.text).toBe(0)
    live = isLive()
  })

  it('will not release a change that is not on the test database', async () => {
    merge({ [at(NEXT)]: 'create table public.places (id int);' })
    const stopped = await release()
    expect(stopped.code).toBe(1)
    expect(stopped.text).toMatch(/test database does not have these changes yet/)
    expect(has('production', 'places')).toBe(false)
    expect(isLive()).toBe(live)
  })

  it('leaves the old site in place when the real database refuses a change', async () => {
    expect((await staging()).code).toBe(0)
    // Something only the real database has, so the test database could not warn about it.
    databases.production.execute('create table public.places (mine int)')
    const stopped = await release()
    expect(stopped.code).toBe(1)
    expect(stopped.text).toMatch(/did not work on the real database/)
    expect(stopped.text).not.toContain('postgres:postgres@')
    expect(isLive()).toBe(live)
  })
})
