// Puts the version on staging live, and can put the one before it back.
import { Stop, attempt, run } from './run.ts'

const RELEASE = 'Foundations-Release'
const UNDO = 'Foundations-Undo'

export interface Release {
  /** The saved version that was asked for. It must still be the newest on main. */
  sha: string
  ships: string[]
  migrations: string[]
}

export interface Addresses {
  production: string
  staging: string
}

/** Netlify gives each branch its own address. Any other setup names its staging address itself. */
export function addresses(site: { url: string; stagingUrl?: string | undefined }): Addresses {
  if (site.stagingUrl) return { production: site.url, staging: site.stagingUrl }
  const { hostname } = new URL(site.url)
  if (/^[^.]+\.netlify\.app$/.test(hostname))
    return { production: site.url, staging: `https://main--${hostname}` }
  throw new Stop(
    'The address of the test site is not set. Add stagingUrl to site.config.ts, such as https://main--your-site.netlify.app',
  )
}

const git = (cwd: string, ...args: string[]) => run('git', args, cwd)
const tree = (cwd: string, ref: string) => git(cwd, 'rev-parse', `${ref}^{tree}`).trim()

export function fetchBranches(cwd: string): void {
  git(cwd, 'fetch', '--quiet', 'origin', '+refs/heads/main:refs/remotes/origin/main')
  if (
    !attempt(
      'git',
      ['fetch', '--quiet', 'origin', '+refs/heads/production:refs/remotes/origin/production'],
      cwd,
    ).ok
  )
    throw new Stop(
      'There is no production branch yet. Create it from main, and choose it in Netlify as the one that goes live.',
    )
}

/** What would go live, or undefined when the real site already has everything. */
export function plan(cwd: string, asked?: string): Release | undefined {
  fetchBranches(cwd)
  const sha = git(cwd, 'rev-parse', 'origin/main').trim()
  if (asked && asked !== sha)
    throw new Stop(
      'Something newer was added to main after you started. Look at the test site again, then release again.',
    )
  if (tree(cwd, 'origin/main') === tree(cwd, 'origin/production')) return undefined
  // Compared with what is live now. After an undo, production still remembers the work that was undone.
  const now = history(cwd).at(-1) ?? 'origin/production'
  const lines = (text: string) => text.split('\n').filter(Boolean)
  const ships = lines(git(cwd, 'log', '--no-merges', '--format=%s', 'origin/main', `^${now}`))
  return {
    sha,
    ships: ships.length ? ships : ['Changes without a description'],
    migrations: lines(
      git(
        cwd,
        'diff',
        '--name-only',
        '--diff-filter=A',
        'origin/production',
        'origin/main',
        '--',
        'supabase/migrations',
      ),
    ),
  }
}

/** Whether this release changes the database, or is the first one that uses it. */
export function needsDatabase(cwd: string, { migrations }: Release): boolean {
  if (migrations.length) return true
  // Production starts as a copy of main, so before a first release nobody has made its database ready.
  if (!git(cwd, 'log', '--first-parent', '--format=%B', 'origin/production').includes(`\n${RELEASE}: `))
    return true
  const live = attempt('git', ['show', 'origin/production:site.config.ts'], cwd).out
  return !/^\s*database:\s*['"]/m.test(live)
}

/**
 * Saves a version on production whose files are exactly those of `files`, and publishes it.
 * It is a merge, so both branches stay in step, but nothing is mixed: what was tested is what goes live.
 */
function publish(cwd: string, files: string, parents: string[], message: string): string {
  const commit = git(
    cwd,
    'commit-tree',
    tree(cwd, files),
    ...parents.flatMap(p => ['-p', p]),
    '-m',
    message,
  ).trim()
  const pushed = attempt('git', ['push', '--quiet', 'origin', `${commit}:refs/heads/production`], cwd)
  if (!pushed.ok)
    throw new Stop(
      `Nothing was released. GitHub did not accept the change to production:\n${pushed.error.trim()}`,
    )
  return commit
}

export function release(cwd: string, what: Release, day: string): string {
  // Once more, right before the point of no return.
  plan(cwd, what.sha)
  const production = git(cwd, 'rev-parse', 'origin/production').trim()
  return publish(
    cwd,
    what.sha,
    [production, what.sha],
    `release: ${day}\n\n${what.ships.map(s => `- ${s}`).join('\n')}\n\n${RELEASE}: ${what.sha}`,
  )
}

/** Every version that has been live, oldest first, without those that were undone. */
export function history(cwd: string): string[] {
  const live: string[] = []
  let released = false
  const log = git(cwd, 'log', '--first-parent', '--reverse', '--format=%H%x00%B%x01', 'origin/production')
  for (const entry of log
    .split('\x01')
    .map(e => e.trim())
    .filter(Boolean)) {
    const [commit = '', body = ''] = entry.split('\0')
    if (body.includes(`\n${UNDO}: `)) live.pop()
    else {
      const isRelease = body.includes(`\n${RELEASE}: `)
      // Before the first release, production is only where the branch began. That counts as one version.
      if (!isRelease && !released) live.length = 0
      released ||= isRelease
      live.push(commit)
    }
  }
  return live
}

export function undo(cwd: string, day: string): { commit: string; undone: string } {
  fetchBranches(cwd)
  const live = history(cwd)
  const [previous, current] = live.slice(-2)
  if (!previous || !current) throw new Stop('There is no earlier release to go back to.')
  const undone = git(cwd, 'log', '-1', '--format=%s', current).trim()
  const production = git(cwd, 'rev-parse', 'origin/production').trim()
  const commit = publish(cwd, previous, [production], `undo: ${undone} (${day})\n\n${UNDO}: ${current}`)
  return { commit, undone }
}

/** The saved version that an address is showing, from the small file every build leaves there. */
export async function showing(address: string): Promise<string | undefined> {
  try {
    const response = await fetch(`${address.replace(/\/$/, '')}/version.json?${Date.now()}`, {
      signal: AbortSignal.timeout(15_000),
    })
    if (!response.ok) return undefined
    const { commit } = (await response.json()) as { commit?: unknown }
    return typeof commit === 'string' ? commit : undefined
  } catch {
    return undefined
  }
}

export async function waitFor(
  address: string,
  commit: string,
  { minutes = 10, every = 10_000 }: { minutes?: number; every?: number } = {},
): Promise<boolean> {
  const end = Date.now() + minutes * 60_000
  for (;;) {
    if ((await showing(address)) === commit) return true
    if (Date.now() + every > end) return false
    await new Promise(done => setTimeout(done, every))
  }
}

/** Says why the checks of a saved version do not allow a release, or nothing when they passed. */
export function checksProblem(
  runs: { status: string; conclusion: string | null; createdAt: string }[],
): string | undefined {
  const last = [...runs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
  if (!last) return 'The checks have not run on this version yet. Wait for them, then release again.'
  if (last.status !== 'completed')
    return 'The checks are still running on this version. Wait for them, then release again.'
  if (last.conclusion !== 'success')
    return 'The checks failed on this version, so it was not released. Fix that first.'
  return undefined
}
