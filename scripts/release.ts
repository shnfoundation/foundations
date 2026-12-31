// The work behind the Release button on GitHub. It is started by .github/workflows/release.yml.
//   node scripts/release.ts show      lists what would go live, and changes nothing
//   node scripts/release.ts release   puts it live
//   node scripts/release.ts undo      puts the release before it back
import { fileURLToPath } from 'node:url'
import config from '../site.config.ts'
import {
  addresses,
  checksProblem,
  needsDatabase,
  plan,
  release,
  showing,
  undo,
  waitFor,
} from './lib/release.ts'
import { Stop, main, run, summary } from './lib/run.ts'
import { apply, target, waiting } from './migrations/apply.ts'

const site = fileURLToPath(new URL('../', import.meta.url))
const say = (text: string) => {
  console.log(text)
  summary(text)
}

await main(async () => {
  const what = process.argv[2] ?? 'show'
  if (!['show', 'release', 'undo'].includes(what)) throw new Stop('Say show, release or undo')
  const day = new Date().toISOString().slice(0, 10)
  const { production, staging } = addresses({ ...config, url: process.env.SITE_URL || config.url })
  const confirm = async (commit: string) => {
    if (await waitFor(production, commit)) {
      say(`It is live: ${production}`)
      return 0
    }
    say(`It was published, but ${production} does not show it yet. Look at the newest deploy in Netlify.`)
    return 1
  }

  if (what === 'undo') {
    const { commit, undone } = undo(site, day)
    say(`Went back to the version before "${undone}". The database, if you have one, was not changed.`)
    return confirm(commit)
  }

  const next = plan(site, process.env.GITHUB_SHA)
  if (!next) {
    say('Nothing to release. The real site already has everything.')
    return 0
  }
  say(`**This will go live**\n\n${next.ships.map(s => `- ${s}`).join('\n')}\n`)

  const problems: string[] = []
  // This runs on GitHub, which does not see the host's SITE_SWITCHES.
  if (!config.database && next.migrations.length)
    say(
      `**Database changes that are not applied for you**\n\n${next.migrations.map(m => `- ${m}`).join('\n')}\n\nIf your database is switched on with SITE_SWITCHES, run these by hand in your real database before you release, and record each one. See docs/guides/turn-on-features.md, "Turn on for one site only".\n`,
    )
  // Only when this release changes the database. Any other release needs no database password.
  const database =
    Boolean(config.database) && needsDatabase(site, next) ? target('production', process.env) : undefined
  if (database) {
    const untested = waiting(site, target('staging', process.env))
    if (untested.length)
      problems.push(`The test database does not have these changes yet: ${untested.join(', ')}`)
    const changes = waiting(site, database)
    say(
      changes.length
        ? `**Database changes to apply first**\n\n${changes.map(m => `- ${m}`).join('\n')}\n`
        : 'The real database already has every change.',
    )
  }
  if ((await showing(staging)) !== next.sha)
    problems.push(
      `The test site, ${staging}, does not show this version yet. Wait for it, look at it, then release again.`,
    )
  const runs = run(
    'gh',
    ['run', 'list', '--workflow', 'ci.yml', '--commit', next.sha, '--json', 'status,conclusion,createdAt'],
    site,
  )
  const failed = checksProblem(JSON.parse(runs) as Parameters<typeof checksProblem>[0])
  if (failed) problems.push(failed)
  if (problems.length) {
    say(problems.join('\n'))
    return 1
  }
  if (what === 'show') {
    say(`It is on the test site and its checks passed: ${staging}`)
    return 0
  }
  // The database goes first, so the new site never meets an old one. If this fails, the old site stays.
  if (database) {
    const applied = apply(site, database)
    if (applied.length) say(`The real database now has: ${applied.join(', ')}`)
  }
  return confirm(release(site, next, day))
})
