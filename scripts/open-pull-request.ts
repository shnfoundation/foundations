// Opens a pull request for work a scheduled job did, or updates the one it opened before.
// When the repository does not let jobs open pull requests, it opens an issue with a link instead.
//   node scripts/open-pull-request.ts --branch <name> --title <title> --body <file> --passed yes|no [--issue-only]
import { readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { Stop, attempt, main, run, summary } from './lib/run.ts'

await main(() => {
  const { values } = parseArgs({
    options: {
      branch: { type: 'string', default: '' },
      title: { type: 'string', default: '' },
      body: { type: 'string', default: '' },
      passed: { type: 'string', default: 'no' },
      'issue-only': { type: 'boolean', default: false },
    },
  })
  const { branch, title, body } = values
  if (!branch || !title || !body) throw new Stop('branch, title and body are needed')
  const here = process.cwd()
  const gh = (...args: string[]) => run('gh', args, here)
  const text = readFileSync(body, 'utf8')

  // One issue per job, found by a hidden mark, so a second run updates it.
  const mark = `<!-- foundations:${branch} -->`
  const issue = (words: string) => {
    const open = JSON.parse(
      gh('issue', 'list', '--state', 'open', '--limit', '200', '--json', 'number,body,author'),
    ) as {
      number: number
      body: string
      author: { is_bot: boolean }
    }[]
    // Anyone can copy the mark into an issue of their own.
    const old = open.find(i => i.author.is_bot && i.body.includes(mark))
    const full = `${words}\n\n${mark}\n`
    if (old)
      run('gh', ['issue', 'edit', String(old.number), '--title', title, '--body-file', '-'], here, full)
    else run('gh', ['issue', 'create', '--title', title, '--body-file', '-'], here, full)
    console.log(old ? `Updated issue ${old.number}` : 'Opened an issue')
  }
  if (values['issue-only']) {
    issue(text)
    return 0
  }

  // The job makes its branch anew each time, so it may replace its own work. It never replaces a person's.
  const there = run('git', ['ls-remote', 'origin', `refs/heads/${branch}`], here).split('\t')[0] ?? ''
  if (there) {
    run('git', ['fetch', '--quiet', '--depth=1', 'origin', there], here)
    const last = run('git', ['log', '-1', '--format=%ae', there], here).trim()
    if (last !== run('git', ['config', 'user.email'], here).trim()) {
      const left = `Someone has worked on the branch ${branch}, so it was left as it is. Merge it, or close its pull request and delete the branch to get a new one.`
      console.log(left)
      summary(left)
      return 0
    }
  }
  // The lease stops the push when someone adds something in this very moment.
  run(
    'git',
    [
      'push',
      '--quiet',
      `--force-with-lease=refs/heads/${branch}:${there}`,
      'origin',
      `HEAD:refs/heads/${branch}`,
    ],
    here,
  )
  // GitHub does not start the usual checks for a job's own pull request, so the result is attached here.
  const head = run('git', ['rev-parse', 'HEAD'], here).trim()
  gh(
    'api',
    `repos/{owner}/{repo}/statuses/${head}`,
    '-f',
    `state=${values.passed === 'yes' ? 'success' : 'failure'}`,
    '-f',
    'context=Checks run by this job',
  )
  const main = JSON.parse(gh('repo', 'view', '--json', 'defaultBranchRef,url')) as {
    defaultBranchRef: { name: string }
    url: string
  }
  // A copy of this repository can have a branch of the same name. Its pull requests are not this job's.
  const open = (
    JSON.parse(
      gh(
        'pr',
        'list',
        '--head',
        branch,
        '--base',
        main.defaultBranchRef.name,
        '--state',
        'open',
        '--limit',
        '100',
        '--json',
        'number,isCrossRepository',
      ),
    ) as { number: number; isCrossRepository: boolean }[]
  ).filter(p => !p.isCrossRepository)
  if (open[0]) {
    run('gh', ['pr', 'edit', String(open[0].number), '--title', title, '--body-file', '-'], here, text)
    console.log(`Updated pull request ${open[0].number}`)
    return 0
  }
  const made = attempt(
    'gh',
    [
      'pr',
      'create',
      '--head',
      branch,
      '--base',
      main.defaultBranchRef.name,
      '--title',
      title,
      '--body-file',
      '-',
    ],
    here,
    text,
  )
  if (made.ok) console.log(made.out.trim())
  else if (/not permitted to create/i.test(made.error))
    issue(`${text}\n\n[Open the pull request](${main.url}/compare/${branch}?expand=1)`)
  else throw new Stop(`Could not open the pull request:\n${made.error.trim()}`)
  return 0
})
