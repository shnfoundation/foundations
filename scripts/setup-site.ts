// Turns a fresh copy of Foundations into a site of its own: node scripts/setup-site.ts
// It removes what belongs only to Foundations. Safe to run twice.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Stop, attempt, main } from './lib/run.ts'
import { siteInstructions } from './lib/upgrade.ts'

const site = fileURLToPath(new URL('../', import.meta.url))
const at = (name: string) => join(site, name)

const ONLY_FOUNDATIONS = [
  'docs/case-study',
  'docs/devrelay',
  '.claude/skills/build-story',
  '.github/build-notes.test.ts',
  '.github/pull_request_template.md',
  '.github/dependabot.yml',
  'CHANGELOG.md',
]
const FOUNDATIONS_WORKFLOWS = [
  'astro-latest.yml',
  'build-notes.yml',
  'shared-ci.yml',
  'shared-content-check.yml',
  'shared-migrations.yml',
  'shared-release.yml',
  'shared-upgrade.yml',
]

await main(() => {
  const remote = attempt('git', ['remote', 'get-url', 'origin'], site).out.trim()
  if (/[/:]shnfoundation\/foundations(?:\.git)?$/i.test(remote))
    throw new Stop('This is Foundations itself. Make your own copy first with "Use this template" on GitHub.')

  // Only Foundations has this file, and it is removed last. Without it, the rest belongs to the owner.
  const mark = '.github/build-notes.mjs'
  if (!existsSync(at(mark))) {
    console.log('This was already done.')
    return 0
  }
  const removed = [...ONLY_FOUNDATIONS, ...FOUNDATIONS_WORKFLOWS.map(w => `.github/workflows/${w}`)].filter(
    name => existsSync(at(name)),
  )
  for (const name of removed) rmSync(at(name), { recursive: true })

  // Small workflow files that call the shared ones, so they are kept up to date from there.
  const own = at('scripts/site-files/workflows')
  mkdirSync(at('.github/workflows'), { recursive: true })
  for (const name of readdirSync(own)) cpSync(join(own, name), at(`.github/workflows/${name}`))

  if (existsSync(at('AGENTS.md')))
    writeFileSync(at('AGENTS.md'), siteInstructions(readFileSync(at('AGENTS.md'), 'utf8')))
  cpSync(at('scripts/site-files/README.md'), at('README.md'))
  rmSync(at(mark))
  console.log(`Removed what only Foundations needs:\n${[...removed, mark].map(r => `  ${r}`).join('\n')}`)
  return 0
})
