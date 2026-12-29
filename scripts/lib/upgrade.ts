// Moves a site to a newer Foundations release. Site files are never opened.
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, matchesGlob } from 'node:path'
import { Stop, attempt, run } from './run.ts'

/** Never touched, even if a release lists them as core by mistake. */
const SITE_FILES = [
  'site.config.ts',
  'src/site/**',
  'src/pages/**',
  'src/content/**',
  'src/content.config.ts',
  'public/**',
  'cms-publish.json',
  '.env',
  '.github/workflows/**',
]
const REFS = 'refs/foundations'

/** AGENTS.md as a site has it: without the part that is only about work on Foundations. */
export const siteInstructions = (text: string): string =>
  `${text.replace(/^## After a pull request merges\n[\s\S]*?(?=^## |(?![\s\S]))/m, '').trimEnd()}\n`

export interface Upgrade {
  outcome: 'none' | 'ready' | 'failed' | 'conflicts'
  from: string
  to: string
  branch: string
  updated: string[]
  merged: string[]
  conflicts: string[]
  notes: string[]
  migrations: string[]
  checks: string
}

type Version = [number, number, number]
const parse = (tag: string): Version | undefined => {
  const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(tag)
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : undefined
}
export const newer = (a: Version, b: Version): number => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]
/** The lowest version a range such as ^7.5.4 or ~6.0 allows. */
const lowest = (range: string): Version | undefined => {
  const m = /^[\^~>=v\s]*(\d+)(?:\.(\d+))?(?:\.(\d+))?$/.exec(range.trim())
  return m ? [Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0)] : undefined
}

type Json = Record<string, unknown>
type Lines = Record<string, string>

/**
 * Updates only the packages and scripts that Foundations owns, which are the ones its releases name.
 * A site that moved one ahead by itself keeps the newer version.
 */
export function mergePackage(base: Json, next: Json, own: Json): { result: Json; notes: string[] } {
  const result = structuredClone(own)
  const notes: string[] = []
  for (const part of ['engines', 'scripts', 'dependencies', 'devDependencies']) {
    const [b, n] = [(base[part] ?? {}) as Lines, (next[part] ?? {}) as Lines]
    const o = { ...((own[part] ?? {}) as Lines) }
    for (const name of new Set([...Object.keys(b), ...Object.keys(n)])) {
      const [was, will, is] = [b[name], n[name], o[name]]
      if (was === will || is === will) continue
      if (is === was) {
        if (will === undefined) Reflect.deleteProperty(o, name)
        else o[name] = will
        continue
      }
      if (is === undefined) {
        notes.push(`package.json: you removed ${name} from ${part}, so it was left out`)
        continue
      }
      const [mine, theirs] = [lowest(is), lowest(will ?? '')]
      if (part !== 'scripts' && mine && theirs && newer(theirs, mine) > 0) o[name] = will as string
      else notes.push(`package.json: kept your own ${name} (${is}). This release has ${will ?? 'removed it'}`)
    }
    if (Object.keys(o).length || own[part])
      result[part] =
        part === 'dependencies' || part === 'devDependencies'
          ? Object.fromEntries(Object.entries(o).sort(([x], [y]) => (x < y ? -1 : 1)))
          : o
  }
  return { result, notes }
}

export function upgrade(site: string, { to }: { to?: string | undefined } = {}): Upgrade {
  const git = (...args: string[]) => run('git', args, site)
  const file = (name: string) => join(site, name)
  if (!attempt('git', ['rev-parse', '--verify', 'HEAD'], site).ok)
    throw new Stop('This folder has no saved version in Git yet. Make a first commit, then try again.')
  if (git('status', '--porcelain').trim())
    throw new Stop('You have unsaved work. Commit it first, so nothing can be lost, then try again.')

  const installed = JSON.parse(readFileSync(file('foundations.json'), 'utf8')) as {
    version: string
    repository: string
  }
  // Kept apart from the site's own tags, which may have the same names.
  const fetched = attempt(
    'git',
    ['fetch', '--quiet', '--no-tags', '--force', installed.repository, `refs/tags/v*:${REFS}/v*`],
    site,
  )
  if (!fetched.ok)
    throw new Stop(
      `Could not reach ${installed.repository}. Check your connection and try again.\n${fetched.error.trim()}`,
    )
  const current = parse(installed.version)
  if (!current)
    throw new Stop(`foundations.json has the version "${installed.version}", which is not a release`)
  const releases = git('for-each-ref', '--format=%(refname:lstrip=2)', REFS)
    .split('\n')
    .map(tag => ({ tag, version: parse(tag) }))
    .filter((r): r is { tag: string; version: Version } => r.version !== undefined)
    .sort((a, b) => newer(b.version, a.version))
  const wanted = to ? releases.find(r => r.tag.replace(/^v/, '') === to.replace(/^v/, '')) : releases[0]
  if (to && !wanted) throw new Stop(`There is no release ${to}`)
  const report: Upgrade = {
    outcome: 'none',
    from: installed.version,
    to: wanted?.tag.replace(/^v/, '') ?? installed.version,
    branch: '',
    updated: [],
    merged: [],
    conflicts: [],
    notes: [],
    migrations: [],
    checks: '',
  }
  if (!wanted || newer(wanted.version, current) <= 0) return { ...report, to: installed.version }

  const [base, next] = [`${REFS}/v${installed.version}`, `${REFS}/${wanted.tag}`]
  if (!attempt('git', ['rev-parse', '--verify', base], site).ok)
    throw new Stop(
      `Release ${installed.version}, which this site started from, is not in ${installed.repository}`,
    )

  const branch = `foundations-${wanted.tag}`
  if (attempt('git', ['rev-parse', '--verify', `refs/heads/${branch}`], site).ok)
    throw new Stop(
      `The branch ${branch} is already there from an earlier try. Finish it, or delete it, then try again.`,
    )
  git('switch', '--quiet', '-c', branch)
  report.branch = branch

  const list = (ref: string) => git('ls-tree', '-r', '-z', '--name-only', ref).split('\0').filter(Boolean)
  const show = (ref: string, name: string) => git('show', `${ref}:${name}`)
  const released = JSON.parse(show(next, 'foundations.json')) as { core: string[] }
  // The new list alone: a file that is no longer on it belongs to the site from now on.
  const { core } = released
  const matches = (name: string, globs: string[]) => globs.some(glob => matchesGlob(name, glob))
  const before = new Set(list(base))
  const after = new Set(list(next))
  const names = [...new Set([...before, ...after])]
    .filter(name => matches(name, core) && !matches(name, SITE_FILES))
    .sort()

  const id = (ref: string, name: string) => git('rev-parse', `${ref}:${name}`).trim()
  const take = (name: string) => {
    git('checkout', '--quiet', next, '--', name)
    report.updated.push(name)
  }
  for (const name of names) {
    const was = before.has(name) ? id(base, name) : undefined
    const will = after.has(name) ? id(next, name) : undefined
    if (was === will) continue
    const is = existsSync(file(name)) ? git('hash-object', '--', name).trim() : undefined
    if (is === will) continue
    if (is === was) {
      if (will) take(name)
      else {
        git('rm', '--quiet', '--', name)
        report.updated.push(name)
      }
    } else if (is === undefined) report.notes.push(`${name}: you removed this file, so it was left out`)
    else if (will === undefined)
      report.conflicts.push(
        `${name}: this release removes it, but you changed it. Keep your copy or delete it`,
      )
    else {
      const temporary = mkdtempSync(join(tmpdir(), 'foundations-merge-'))
      try {
        const [old, fresh] = [join(temporary, 'old'), join(temporary, 'new')]
        const mine = readFileSync(file(name), 'utf8')
        // A site has no part about Foundations' own pull requests, so that part cannot clash.
        const read = (text: string) =>
          name === 'AGENTS.md' && siteInstructions(mine) === mine ? siteInstructions(text) : text
        writeFileSync(old, was ? read(show(base, name)) : '')
        writeFileSync(fresh, read(show(next, name)))
        const mode = statSync(file(name)).mode
        const result = attempt(
          'git',
          [
            'merge-file',
            '-L',
            'yours',
            '-L',
            `Foundations ${report.from}`,
            '-L',
            `Foundations ${report.to}`,
            file(name),
            old,
            fresh,
          ],
          site,
        )
        chmodSync(file(name), mode)
        if (result.ok) report.merged.push(name)
        // 255 means it could not merge at all, as with a picture. Then the site's file is as it was.
        else if (result.code >= 128)
          report.conflicts.push(`${name}: you and this release both changed it. Your copy was kept`)
        else
          report.conflicts.push(
            `${name}: you and this release changed the same lines. Both are in the file, between <<<<<<< and >>>>>>>`,
          )
      } finally {
        rmSync(temporary, { recursive: true, force: true })
      }
    }
  }
  report.migrations = [...after].filter(
    name => /^supabase\/migrations\/.*_foundations_.*\.sql$/.test(name) && !before.has(name),
  )

  const own = readFileSync(file('package.json'), 'utf8')
  const { result, notes } = mergePackage(
    JSON.parse(show(base, 'package.json')) as Json,
    JSON.parse(show(next, 'package.json')) as Json,
    JSON.parse(own) as Json,
  )
  report.notes.push(...notes)
  const text = `${JSON.stringify(result, null, 2)}\n`
  if (text !== own) {
    writeFileSync(file('package.json'), text)
    report.updated.push('package.json')
  }

  if (report.conflicts.length) return { ...report, outcome: 'conflicts' }

  const installedPackages = attempt('npm', ['install', '--no-audit', '--no-fund'], site)
  git('add', '--all')
  git('commit', '--quiet', '-m', `chore: upgrade Foundations from ${report.from} to ${report.to}`)
  const check = installedPackages.ok ? attempt('npm', ['run', 'check'], site) : installedPackages
  return { ...report, outcome: check.ok ? 'ready' : 'failed', checks: `${check.out}\n${check.error}`.trim() }
}

const bullets = (title: string, items: string[]) =>
  items.length ? [`**${title}**`, '', ...items.map(i => `- ${i}`), ''] : []

export function describeUpgrade(r: Upgrade, repository = ''): string {
  if (r.outcome === 'none') return `This site already has the newest release, ${r.from}.`
  const first = {
    ready: `Foundations ${r.from} to ${r.to}. Every check passed. None of your own files changed.`,
    failed: `Foundations ${r.from} to ${r.to}. The checks failed, so this needs a look before it is used. None of your own files changed.`,
    conflicts: `Foundations ${r.from} to ${r.to} needs a person. You changed some of the files that this release changes too.`,
  }[r.outcome]
  const notes = /^https:\/\/github\.com\//.test(repository)
    ? [`[What is new](${repository.replace(/\.git$/, '')}/releases/tag/v${r.to})`, '']
    : []
  return [
    first,
    '',
    ...notes,
    ...bullets('To settle by hand', r.conflicts),
    ...bullets('New database changes to apply', r.migrations),
    ...bullets('Your changes, combined with the new ones', r.merged),
    ...bullets('Good to know', r.notes),
    `${r.updated.length} files updated.`,
    ...(r.outcome === 'failed'
      ? ['', '**The end of the check**', '', '````text', r.checks.split('\n').slice(-40).join('\n'), '````']
      : []),
  ].join('\n')
}
