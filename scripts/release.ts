// The work behind the Release button on GitHub. It is started by .github/workflows/release.yml.
//   node scripts/release.ts show      lists what would go live, and changes nothing
//   node scripts/release.ts release   puts it live
//   node scripts/release.ts undo      puts the release before it back
import { fileURLToPath } from 'node:url'
import config from '../site.config.ts'
import { addresses, checksProblem, plan, release, showing, undo, waitFor } from './lib/release.ts'
import { Stop, main, run, summary } from './lib/run.ts'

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
  if (next.migrations.length)
    say(`**Database changes to apply first**\n\n${next.migrations.map(m => `- ${m}`).join('\n')}\n`)

  const problems: string[] = []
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
  return confirm(release(site, next, day))
})
