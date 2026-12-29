import { type Server, createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  addresses,
  checksProblem,
  history,
  plan,
  release,
  showing,
  undo,
  waitFor,
} from '../../scripts/lib/release.ts'
import { Repo, removeRepos } from './repos.ts'

let github: Repo
let work: Repo
const day = '2027-01-05'

beforeEach(() => {
  github = new Repo('--bare')
  work = new Repo()
  work.git('remote', 'add', 'origin', github.dir)
  merge('one')
  work.git('push', '--quiet', 'origin', 'main:production')
})
afterEach(removeRepos)

/** What a merged pull request does: a new version on main. */
const merge = (text: string, more: Record<string, string> = {}) => {
  const sha = work.write({ 'page.txt': text, ...more }).save(`feat: ${text}`)
  work.git('push', '--quiet', 'origin', 'main')
  return sha
}
const live = () => github.git('show', 'production:page.txt')
const ship = () => {
  const next = plan(work.dir)
  if (!next) throw new Error('nothing to release')
  return release(work.dir, next, day)
}

describe('a release', () => {
  it('puts exactly what is on main live, and only when it is asked to', () => {
    const sha = merge('two', { 'supabase/migrations/2_things.sql': 'x' })
    expect(live()).toBe('one')
    const next = plan(work.dir, sha)
    expect(next).toMatchObject({
      sha,
      ships: ['feat: two'],
      migrations: ['supabase/migrations/2_things.sql'],
    })
    expect(live()).toBe('one')

    const commit = ship()
    expect(live()).toBe('two')
    expect(github.git('rev-parse', 'production')).toBe(commit)
    expect(github.git('rev-parse', 'production^{tree}')).toBe(github.git('rev-parse', 'main^{tree}'))
    // Both branches are its parents, so the next release lists only what is new.
    expect(github.git('merge-base', '--is-ancestor', sha, 'production')).toBe('')
    merge('three')
    expect(plan(work.dir)?.ships).toEqual(['feat: three'])
  })

  it('says when there is nothing to release', () => {
    expect(plan(work.dir)).toBeUndefined()
    merge('two')
    ship()
    expect(plan(work.dir)).toBeUndefined()
  })

  it('stops when something newer was added to main', () => {
    const asked = merge('two')
    const next = plan(work.dir, asked)
    merge('three')
    expect(() => plan(work.dir, asked)).toThrow(/newer/)
    expect(() => release(work.dir, next as NonNullable<typeof next>, day)).toThrow(/newer/)
    expect(live()).toBe('one')
  })

  it('explains a missing production branch', () => {
    github.git('branch', '-D', 'production')
    expect(() => plan(work.dir)).toThrow(/no production branch/)
  })
})

describe('an undo', () => {
  it('puts the version before it back, one release at a time', () => {
    merge('two')
    ship()
    merge('three')
    ship()
    expect(undo(work.dir, day).undone).toContain('release')
    expect(live()).toBe('two')
    undo(work.dir, day)
    expect(live()).toBe('one')
    expect(() => undo(work.dir, day)).toThrow(/no earlier release/)
    expect(live()).toBe('one')
  })

  it('does not lose the undone work: the next release has all of main', () => {
    merge('two', { 'other.txt': 'kept' })
    ship()
    undo(work.dir, day)
    expect(plan(work.dir)?.ships).toEqual(['feat: two'])
    merge('fixed')
    expect(plan(work.dir)?.ships).toEqual(['feat: fixed', 'feat: two'])
    ship()
    expect(live()).toBe('fixed')
    expect(github.git('show', 'production:other.txt')).toBe('kept')
    expect(history(work.dir)).toHaveLength(2)
    undo(work.dir, day)
    expect(live()).toBe('one')
  })
})

describe('the checks before a release', () => {
  const ran = (status: string, conclusion: string | null, createdAt = '2027-01-01') => ({
    status,
    conclusion,
    createdAt,
  })
  it('allow it only after the newest run passed', () => {
    expect(checksProblem([ran('completed', 'success')])).toBeUndefined()
    expect(checksProblem([])).toMatch(/not run/)
    expect(checksProblem([ran('in_progress', null)])).toMatch(/still running/)
    expect(checksProblem([ran('completed', 'failure')])).toMatch(/failed/)
    expect(checksProblem([ran('completed', 'success'), ran('completed', 'failure', '2027-01-02')])).toMatch(
      /failed/,
    )
    expect(
      checksProblem([ran('completed', 'failure'), ran('completed', 'success', '2027-01-02')]),
    ).toBeUndefined()
  })
})

describe('the version an address shows', () => {
  let server: Server
  let body = ''
  let address = ''
  beforeEach(async () => {
    server = createServer((_, response) => response.end(body)).listen(0)
    await new Promise(done => server.once('listening', done))
    address = `http://localhost:${(server.address() as AddressInfo).port}`
  })
  afterEach(() => {
    server.close()
  })
  it('is read from the small file each build leaves', async () => {
    body = '{"commit":"abc"}'
    expect(await showing(`${address}/`)).toBe('abc')
    body = '<html>not found</html>'
    expect(await showing(address)).toBeUndefined()
    expect(await showing('http://localhost:1')).toBeUndefined()
  })
  it('is waited for, and not for ever', async () => {
    body = '{"commit":"old"}'
    setTimeout(() => (body = '{"commit":"new"}'), 60)
    expect(await waitFor(address, 'new', { minutes: 0.05, every: 20 })).toBe(true)
    expect(await waitFor(address, 'never', { minutes: 0.001, every: 20 })).toBe(false)
  })
})

describe('the test site’s address', () => {
  it('is known on Netlify, and asked for anywhere else', () => {
    expect(addresses({ url: 'https://pantry.netlify.app' }).staging).toBe('https://main--pantry.netlify.app')
    expect(addresses({ url: 'https://pantry.org', stagingUrl: 'https://test.pantry.org' }).staging).toBe(
      'https://test.pantry.org',
    )
    expect(() => addresses({ url: 'https://pantry.org' })).toThrow(/stagingUrl/)
  })
})
