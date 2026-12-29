// Finds undocumented pull requests, checks entries and rebuilds the log.
// Runs on Node 22.18+ with no packages: node story.ts <missing|check|index>
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'

type Pull = {
  number: number
  title: string
  merged_at: string | null
  user: { type?: string } | null
  labels: { name: string }[]
}
type Entry = { file: string; meta: Map<string, string>; body: string }

const DIR = 'docs/case-study'
const ENTRIES = join(DIR, 'entries')
const SECTIONS = ['In short', 'Why we did it', 'How it was built', 'Decisions', 'What went wrong', 'Try it yourself', 'For developers', 'Video idea']
const BASIS = ['measured', 'estimated', 'mixed', 'not recorded']
/** Languages a reader types or sees printed. Every other code block must be quoted from the repository. */
const UNSOURCED = new Set(['bash', 'sh', 'console', 'text', ''])
const PRIVATE: [string, RegExp][] = [
  ['a secret key', /\b(?:sk|rk|whsec|re|xaat|sb_secret|ghp|gho|github_pat)_[A-Za-z0-9_]{12,}/],
  ['a signed token', /\beyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/],
  ['a database address with a password', /\bpostgres(?:ql)?:\/\/[^\s:@/]+:[^\s@/]+@/],
  ['an email address', /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}\b/],
]

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

function toPull(v: unknown): Pull {
  if (!isRecord(v) || typeof v.number !== 'number' || typeof v.title !== 'string') throw new Error('the input is not a list of pull requests')
  return {
    number: v.number,
    title: v.title,
    merged_at: typeof v.merged_at === 'string' ? v.merged_at : null,
    user: isRecord(v.user) ? { ...(typeof v.user.type === 'string' ? { type: v.user.type } : {}) } : null,
    labels: Array.isArray(v.labels) ? v.labels.flatMap(l => (isRecord(l) && typeof l.name === 'string' ? [{ name: l.name }] : [])) : [],
  }
}

export function parse(file: string, text: string): Entry {
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text.replace(/\r\n/g, '\n'))
  const meta = new Map<string, string>()
  for (const line of (m?.[1] ?? '').split('\n')) {
    const at = line.indexOf(':')
    if (at > 0) meta.set(line.slice(0, at).trim(), line.slice(at + 1).trim())
  }
  return { file, meta, body: m?.[2] ?? text }
}

/** Lines of a file at a commit, or null when this clone does not have that commit. */
export type ReadAt = (commit: string, path: string) => string[] | null

const readAt: ReadAt = (commit, path) => {
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 })
  try {
    git('cat-file', '-e', `${commit}^{commit}`)
  } catch {
    return null
  }
  try {
    return git('show', `${commit}:${path}`).split('\n')
  } catch {
    return []
  }
}

export function check(entry: Entry, read: ReadAt = readAt): string[] {
  const errors: string[] = []
  const get = (k: string) => entry.meta.get(k) ?? ''
  const pr = get('pr')
  if (!/^[1-9]\d*$/.test(pr)) errors.push('pr: must be the pull request number')
  if (!basename(entry.file).startsWith(`${pr.padStart(4, '0')}-`)) errors.push(`the file name must start with ${pr.padStart(4, '0')}-`)
  if (!get('title') || get('title').startsWith('What changed,')) errors.push('title: is missing or still the template text')
  if (!get('url').endsWith(`/pull/${pr}`)) errors.push('url: must be the address of this pull request')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(get('merged'))) errors.push('merged: must be a date like 2027-01-05')
  if (!/^[0-9a-f]{40}$/.test(get('commit'))) errors.push('commit: must be the full merge commit')
  if (!get('steps')) errors.push('steps: give the blueprint steps, or none')
  for (const k of ['agent_minutes', 'person_minutes']) if (!/^(?:\d+|not recorded)$/.test(get(k))) errors.push(`${k}: must be a whole number or not recorded`)
  if (!BASIS.includes(get('time_basis'))) errors.push(`time_basis: must be one of ${BASIS.join(', ')}`)
  const timed = [get('agent_minutes'), get('person_minutes')].some(v => /^\d+$/.test(v))
  if (timed === (get('time_basis') === 'not recorded')) errors.push('time_basis: does not match the minutes')

  const lines = entry.body.split('\n')
  const found: string[] = []
  const filled = new Set<string>()
  let source: { commit: string; path: string; from: number; to: number } | null = null
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? ''
    const fence = /^(`{3,})(\S*)/.exec(line)
    if (fence) {
      const end = lines.findIndex((l, j) => j > i && l.trim() === fence[1])
      if (end < 0) {
        errors.push(`line ${i + 1} of the text: a code block is never closed`)
        break
      }
      const code = lines.slice(i + 1, end)
      if (source) {
        const real = read(source.commit, source.path)
        if (real === null) errors.push(`${source.path}: commit ${source.commit.slice(0, 7)} is not in this clone; run git fetch and check again`)
        else if (real.slice(source.from - 1, source.to).join('\n') !== code.join('\n')) errors.push(`${source.path}#L${source.from}-L${source.to}: the quoted code differs from the repository`)
      } else if (!UNSOURCED.has(fence[2] ?? '')) errors.push(`line ${i + 1} of the text: a ${fence[2]} code block has no "From [file](link):" line above it`)
      const last = found.at(-1)
      if (last) filled.add(last)
      source = null
      i = end
      continue
    }
    const heading = /^## (.+?)\s*$/.exec(line)
    if (heading?.[1]) {
      found.push(heading[1])
      source = null
      continue
    }
    if (!line.trim()) continue
    const last = found.at(-1)
    if (last) filled.add(last)
    const from = /^\s*From \[`([^`]+)`\]\(https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/([0-9a-f]{40})\/([^#)]+)#L(\d+)(?:-L(\d+))?\):\s*$/.exec(line)
    if (from) {
      if (from[1] !== from[3]) errors.push(`${from[1]}: the name shown and the link are different files`)
      if (from[2] !== get('commit')) errors.push(`${from[3]}: the link must use this entry's merge commit, so the code shown is what was merged`)
      source = { path: from[3] ?? '', commit: from[2] ?? '', from: Number(from[4]), to: Number(from[5] ?? from[4]) }
    } else {
      if (source) errors.push(`${source.path}: a "From" line must be followed directly by its code`)
      if (/^\s*From \[/.test(line)) errors.push(`line ${i + 1} of the text: the link must name a full commit and its lines`)
      source = null
    }
  }
  if (found.join('|') !== SECTIONS.join('|')) errors.push(`the sections must be, in order: ${SECTIONS.join(', ')}`)
  for (const s of found) if (!filled.has(s)) errors.push(`"${s}" is empty`)
  const all = [...entry.meta.values(), entry.body].join('\n')
  if (/<commit>|YYYY-MM-DD|\/pull\/0\b/.test(all)) errors.push('template text is left in')
  for (const [what, re] of PRIVATE) if (re.test(all)) errors.push(`it seems to contain ${what}; remove it`)
  return errors
}

export function missing(pulls: Pull[], done: Set<number>): Pull[] {
  return pulls
    .filter(p => p.merged_at && p.user?.type !== 'Bot' && !p.labels.some(l => l.name === 'build-story') && !done.has(p.number))
    .sort((a, b) => (a.merged_at ?? '').localeCompare(b.merged_at ?? ''))
}

const hours = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`)

export function index(entries: Entry[]): string {
  const sorted = [...entries].sort((a, b) => (a.meta.get('merged') ?? '').localeCompare(b.meta.get('merged') ?? '') || Number(a.meta.get('pr')) - Number(b.meta.get('pr')))
  const total = (k: string) => {
    const known = sorted.map(e => Number(e.meta.get(k))).filter(Number.isInteger)
    return known.length ? `${hours(known.reduce((a, b) => a + b, 0))}, recorded for ${known.length} of ${sorted.length}` : 'not recorded'
  }
  const cell = (k: string, e: Entry) => {
    const v = e.meta.get(k) ?? ''
    return /^\d+$/.test(v) ? hours(Number(v)) : v
  }
  const rows = sorted.map(e => `| ${e.meta.get('merged')} | [${(e.meta.get('title') ?? '').replace(/[|[\]]/g, '\\$&')}](entries/${basename(e.file)}) | [#${e.meta.get('pr')}](${e.meta.get('url')}) | ${cell('agent_minutes', e)} | ${cell('person_minutes', e)} | ${e.meta.get('time_basis')} |`)
  return `# How Foundations was built\n\nOne entry for each merged pull request, oldest first. Generated by the build-story skill; edit the entries, not this file.\n\n- **Entries:** ${sorted.length}\n- **Agent time:** ${total('agent_minutes')}\n- **People's time:** ${total('person_minutes')}\n\n| Merged | What we built | Pull request | Agent | People | Time is |\n| --- | --- | --- | --- | --- | --- |\n${rows.join('\n')}\n`
}

const load = (): Entry[] =>
  existsSync(ENTRIES)
    ? readdirSync(ENTRIES)
        .filter(f => f.endsWith('.md'))
        .sort()
        .map(f => parse(join(ENTRIES, f), readFileSync(join(ENTRIES, f), 'utf8')))
    : []

function main(command: string | undefined): number {
  if (command === 'missing') {
    const input: unknown = JSON.parse(readFileSync(0, 'utf8'))
    if (!Array.isArray(input)) throw new Error('the input is not a list of pull requests')
    const found = missing(input.flat().map(toPull), new Set(load().map(e => Number(e.meta.get('pr')))))
    console.log(found.length ? found.map(p => `#${p.number}  ${p.merged_at?.slice(0, 10)}  ${p.title}`).join('\n') : 'Every merged pull request has an entry.')
    return 0
  }
  if (command === 'check' || command === 'index') {
    const entries = load()
    const seen = new Map<string, string>()
    let bad = 0
    for (const e of entries) {
      const errors = check(e)
      const pr = e.meta.get('pr') ?? ''
      const twin = seen.get(pr)
      if (twin) errors.push(`${twin} already covers this pull request`)
      seen.set(pr, basename(e.file))
      bad += errors.length
      for (const x of errors) console.error(`${e.file}: ${x}`)
    }
    if (bad) {
      console.error(`${bad} to fix`)
      return 1
    }
    if (command === 'index' && entries.length) writeFileSync(join(DIR, 'log.md'), index(entries))
    console.log(`${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} ok`)
    return 0
  }
  console.error('Use: node story.ts missing | check | index')
  return 2
}

if (import.meta.main ?? process.argv[1]?.endsWith('story.ts')) {
  try {
    process.exitCode = main(process.argv[2])
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 2
  }
}
