import { spawnSync } from 'node:child_process'
import { chmodSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { Repo, removeRepos } from './repos.ts'

const script = fileURLToPath(new URL('../../scripts/open-pull-request.ts', import.meta.url))
// Stands in for GitHub: remembers pull requests and issues in a file, and can refuse pull requests.
const GH = `#!/usr/bin/env node
const { existsSync, readFileSync, writeFileSync } = require('node:fs')
const file = __dirname + '/github.json'
const state = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { pr: [], issue: [], status: [] }
const [kind, action, ...rest] = process.argv.slice(2)
const flag = name => rest[rest.indexOf(name) + 1]
const words = () => readFileSync(0, 'utf8')
if (kind === 'api') state.status.push(rest.join(' '))
else if (kind === 'repo') console.log(JSON.stringify({ defaultBranchRef: { name: 'main' }, url: 'https://github.example/x' }))
else if (action === 'list') console.log(JSON.stringify(state[kind]))
else if (action === 'edit') Object.assign(state[kind].find(i => i.number === Number(rest[0])), { title: flag('--title'), body: words() })
else if (action === 'create') {
  if (kind === 'pr' && process.env.REFUSE) { console.error('GitHub Actions is not permitted to create or approve pull requests'); process.exit(1) }
  state[kind].push({ number: state[kind].length + 1, isCrossRepository: false, author: { is_bot: true }, title: flag('--title'), body: words() })
}
writeFileSync(file, JSON.stringify(state))
`
let github: Repo
let work: Repo
let tools: Repo
beforeEach(() => {
  github = new Repo('--bare')
  work = new Repo()
  work.git('remote', 'add', 'origin', github.dir)
  tools = new Repo().write({ gh: GH, 'body.md': 'The report' })
  chmodSync(join(tools.dir, 'gh'), 0o755)
  work.write({ a: '1' }).save('one')
})
afterEach(removeRepos)

const open = (passed: string, env = {}, ...more: string[]) => {
  const r = spawnSync(
    process.execPath,
    [
      script,
      '--branch',
      'job',
      '--title',
      `T ${passed}`,
      '--body',
      join(tools.dir, 'body.md'),
      '--passed',
      passed,
      ...more,
    ],
    {
      cwd: work.dir,
      encoding: 'utf8',
      env: { ...process.env, PATH: `${tools.dir}:${process.env.PATH}`, ...env },
    },
  )
  expect(r.status, r.stderr).toBe(0)
  return JSON.parse(tools.read('github.json')) as Record<
    'pr' | 'issue',
    { title: string; body: string }[]
  > & { status: string[] }
}

it('opens one pull request with the check result, and a second run updates it', () => {
  const first = open('no')
  expect(first.pr).toMatchObject([{ title: 'T no', body: 'The report' }])
  expect(first.status[0]).toContain('state=failure')
  const sha = work.write({ a: '2' }).save('two')
  const second = open('yes')
  expect(second.pr).toMatchObject([{ title: 'T yes' }])
  expect(second.status[1]).toContain('state=success')
  expect(github.git('rev-parse', 'job')).toBe(sha)
})

it('never edits a pull request or an issue that someone else opened', () => {
  const theirs = { number: 1, title: 'Theirs', body: '<!-- foundations:job -->' }
  tools.write({
    'github.json': JSON.stringify({
      pr: [{ ...theirs, isCrossRepository: true }],
      issue: [{ ...theirs, author: { is_bot: false } }],
      status: [],
    }),
  })
  expect(open('yes').pr).toMatchObject([{ title: 'Theirs' }, { title: 'T yes' }])
  expect(open('no', {}, '--issue-only').issue).toMatchObject([{ title: 'Theirs' }, { title: 'T no' }])
})

it('never replaces what a person added to its branch', () => {
  open('no')
  const person = new Repo()
  person.git('fetch', '--quiet', github.dir, 'job')
  person.git('switch', '--quiet', '-c', 'job', 'FETCH_HEAD')
  person.git('config', 'user.email', 'someone@example.org')
  const fix = person.write({ a: 'fixed by hand' }).save('fix')
  person.git('push', '--quiet', github.dir, 'job')
  work.write({ a: '3' }).save('three')
  const state = open('yes')
  expect(github.git('rev-parse', 'job')).toBe(fix)
  expect(state.pr).toMatchObject([{ title: 'T no' }])
})

it('opens one issue instead when pull requests are not allowed', () => {
  open('yes', { REFUSE: '1' })
  const state = open('yes', { REFUSE: '1' })
  expect(state.pr).toEqual([])
  expect(state.issue).toHaveLength(1)
  expect(state.issue[0]?.body).toContain('/compare/job')
})

it('opens an issue and pushes nothing when a person has to settle something', () => {
  const state = open('no', {}, '--issue-only')
  expect(state.issue).toHaveLength(1)
  expect(github.git('branch', '--list')).toBe('')
})
