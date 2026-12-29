// Run with: node --test .claude/skills/build-story/scripts/test-story.ts
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import { check, index, missing, parse } from './story.ts'

const SHA = 'a'.repeat(40)
const FILE = ['one', 'two', 'three']
const read = (commit: string) => (commit === SHA ? FILE : null)
const from = (lines: string, commit = SHA) => `From [\`src/a.ts\`](https://github.com/o/r/blob/${commit}/src/a.ts#${lines}):`

function entry(built: string, changes: Record<string, string> = {}, file = '0012-sign-in.md') {
  const meta = { pr: '12', title: 'Sign-in works', url: 'https://github.com/o/r/pull/12', merged: '2027-01-02', commit: SHA, steps: 'part 1, step 9', agent_minutes: '50', person_minutes: 'not recorded', time_basis: 'measured', ...changes }
  const head = Object.entries(meta).map(([k, v]) => `${k}: ${v}`).join('\n')
  const body = ['In short', 'Why we did it', 'How it was built', 'Decisions', 'What went wrong', 'Try it yourself', 'For developers', 'Video idea'].map(s => `## ${s}\n\n${s === 'How it was built' ? built : 'Text.'}`).join('\n\n')
  return parse(file, `---\n${head}\n---\n\n# Sign-in works\n\n${body}\n`)
}
const good = `${from('L2-L3')}\n\n\`\`\`ts\ntwo\nthree\n\`\`\``

test('a correct entry passes', () => assert.deepEqual(check(entry(good), read), []))
test('edited code is caught', () => assert.match(check(entry(good.replace('two', 'TWO')), read).join(), /differs from the repository/))
test('code without a source is caught', () => assert.match(check(entry('```ts\nmade up\n```'), read).join(), /has no "From/))
test('commands need no source', () => assert.deepEqual(check(entry('```bash\nnpm test\n```'), read), []))
test('a commit this clone lacks is reported, not passed', () => assert.match(check(entry(good.replaceAll(SHA, 'b'.repeat(40))), read).join(), /not in this clone/))
test('code from an earlier commit is caught, even when the quote is exact', () => {
  const old = 'c'.repeat(40)
  assert.match(check(entry(good.replaceAll(SHA, old)), () => FILE).join(), /must use this entry's merge commit/)
})
test('an empty section is caught', () => assert.match(check(entry(''), read).join(), /"How it was built" is empty/))
test('minutes and their basis must agree', () => {
  assert.match(check(entry(good, { time_basis: 'not recorded' }), read).join(), /does not match/)
  assert.match(check(entry(good, { agent_minutes: 'about 50' }), read).join(), /whole number/)
})
test('private details are caught', () => {
  assert.match(check(entry(`Mail someone@example.org\n\n${good}`), read).join(), /an email address/)
  assert.match(check(entry(`Key sk_${'live'}_${'x'.repeat(20)}`), read).join(), /a secret key/)
})
test('the file name must match the number', () => assert.match(check(entry(good, {}, '0013-x.md'), read).join(), /must start with 0012-/))
test('the untouched template fails', () => {
  const file = new URL('../assets/entry.md', import.meta.url)
  assert.ok(check(parse('0000-x.md', readFileSync(file, 'utf8')), read).length > 5)
})
test('missing skips unmerged, bots, story and done pull requests, oldest first', () => {
  const pull = (number: number, merged_at: string | null, type = 'User', label?: string) => ({ number, title: `t${number}`, merged_at, user: { type }, labels: label ? [{ name: label }] : [] })
  const list = [pull(5, '2027-01-05'), pull(1, '2027-01-01'), pull(2, null), pull(3, '2027-01-03', 'Bot'), pull(4, '2027-01-04', 'User', 'build-story'), pull(6, '2027-01-06')]
  assert.deepEqual(missing(list, new Set([6])).map(p => p.number), [1, 5])
})
test('the log is oldest first and totals only recorded time', () => {
  const text = index([entry(good), entry(good, { pr: '9', merged: '2027-01-01', agent_minutes: '25' }, '0009-a.md')])
  assert.ok(text.indexOf('#9') < text.indexOf('#12'))
  assert.match(text, /Agent time:\*\* 1 h 15 min, recorded for 2 of 2/)
  assert.match(text, /People's time:\*\* not recorded/)
})
