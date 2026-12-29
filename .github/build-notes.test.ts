import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { emptyNotes } from './build-notes.mjs'

const template = readFileSync(new URL('./pull_request_template.md', import.meta.url), 'utf8')
const all = ['Time', 'Challenges', 'Decisions', 'Changes from the plan']
const filled = all.reduce((text, name) => text.replace(`**${name}:**`, `**${name}:** none`), template)

it('refuses the untouched template and an empty description', () => {
  expect(emptyNotes(template)).toEqual(all)
  expect(emptyNotes('')).toEqual(all)
})
it('accepts filled-in notes, also with Windows line endings', () => {
  expect(emptyNotes(filled)).toEqual([])
  expect(emptyNotes(filled.replaceAll('\n', '\r\n'))).toEqual([])
})
it('names the one note that is empty, and does not count the next one as its text', () => {
  expect(emptyNotes(filled.replace('**Challenges:** none', '**Challenges:**'))).toEqual(['Challenges'])
})
it('does not count a comment, or notes in another section', () => {
  expect(emptyNotes(filled.replace('**Time:** none', '**Time:** <!-- two hours -->'))).toEqual(['Time'])
  expect(emptyNotes(filled.replace('## Build notes', '## Other'))).toEqual(all)
})
