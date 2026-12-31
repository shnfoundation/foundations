// The work behind the database checks on GitHub. It is started by .github/workflows/migrations.yml.
//   node scripts/migrate.ts needed --against <version>   says whether there is anything to do
//   node scripts/migrate.ts check --against <version>    proves the changes on a throwaway database
//   node scripts/migrate.ts staging                      applies them to the test site's database
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import config from '../site.config.ts'
import { Stop, attempt, main, setOutput, summary } from './lib/run.ts'
import { apply, isSetUp, target } from './migrations/apply.ts'
import { compare, prove } from './migrations/check.ts'

const site = fileURLToPath(new URL('../', import.meta.url))
const say = (text: string) => {
  console.log(text)
  summary(text)
}

await main(() => {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { against: { type: 'string', default: 'origin/main' } },
  })
  const [what] = positionals

  if (what === 'staging') {
    if (!config.database) {
      say('This site has no database, so there is nothing to apply.')
      return 0
    }
    if (!isSetUp(process.env)) {
      say(
        'GitHub cannot reach the test database yet, so nothing was applied. docs/guides/turn-on-features.md says how to set that up. A release that changes the database waits for it.',
      )
      return 0
    }
    const applied = apply(site, target('staging', process.env))
    say(
      applied.length
        ? `**Applied to the test database**\n\n${applied.map(a => `- ${a}`).join('\n')}`
        : 'The test database already has every change.',
    )
    return 0
  }

  if (what !== 'needed' && what !== 'check') throw new Stop('Say needed, check or staging')
  if (!attempt('git', ['rev-parse', '--verify', `${values.against}^{commit}`], site).ok)
    throw new Stop(`There is no version called ${values.against} to compare with`)
  const { added, problems } = compare(site, values.against)
  const nothing = !added.length && !problems.length
  if (what === 'needed') {
    setOutput({ needed: nothing ? 'no' : 'yes' })
    say(nothing ? 'There are no database changes here.' : `Database changes: ${added.join(', ') || 'edits'}`)
    return 0
  }
  if (nothing) return 0
  const live = attempt('git', ['rev-parse', '--verify', 'origin/production'], site).ok
    ? 'origin/production'
    : values.against
  const found = problems.length ? problems : prove(site, added, live)
  say(
    found.length
      ? found.join('\n\n')
      : `Every database change works:\n\n${added.map(a => `- ${a}`).join('\n')}`,
  )
  return found.length ? 1 : 0
})
