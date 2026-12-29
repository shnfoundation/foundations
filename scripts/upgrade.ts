// Takes the newest Foundations release: npm run upgrade
// For one release:                      npm run upgrade -- --to 1.2.0
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { attempt, main, setOutput } from './lib/run.ts'
import { describeUpgrade, upgrade } from './lib/upgrade.ts'

const site = fileURLToPath(new URL('../', import.meta.url))

await main(() => {
  const { values } = parseArgs({ options: { to: { type: 'string' }, report: { type: 'string' } } })
  const start = attempt('git', ['branch', '--show-current'], site).out.trim() || 'main'
  const { repository } = JSON.parse(readFileSync(join(site, 'foundations.json'), 'utf8')) as {
    repository: string
  }
  console.log('Looking for a new release. With one, the checks take a few minutes.')
  const result = upgrade(site, { to: values.to })
  const text = describeUpgrade(result, repository)
  if (values.report) writeFileSync(values.report, `${text}\n`)
  setOutput({ outcome: result.outcome, branch: result.branch, version: result.to })
  console.log(`\n${text}`)
  if (result.outcome !== 'none') {
    console.log(`\nThe upgrade is on the branch ${result.branch}. Your ${start} branch is as it was.`)
    if (result.outcome === 'ready')
      console.log(`To use it: git switch ${start} && git merge ${result.branch}`)
    if (result.outcome === 'conflicts')
      console.log('Settle the files above, then run: npm install && npm run check, and commit.')
    if (result.outcome === 'failed') console.log(`To go back: git switch ${start} && npm install`)
  }
  return { none: 0, ready: 0, failed: 2, conflicts: 3 }[result.outcome]
})
