// Proves the database changes in a pull request before anyone merges them.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { attempt } from '../lib/run.ts'
import { FOLDER, LocalDatabase } from './local.ts'

const NAME = /^\d{14}_[a-z\d_]+\.sql$/

export const changesIn = (site: string): string[] =>
  existsSync(join(site, FOLDER))
    ? readdirSync(join(site, FOLDER))
        .filter(name => name.endsWith('.sql'))
        .sort()
    : []

/** The changes as they were at `ref`, by name. */
function changesAt(site: string, ref: string): Map<string, string> {
  const { out } = attempt('git', ['ls-tree', '-r', '--name-only', ref, '--', FOLDER], site)
  const names = out.split('\n').filter(name => name.endsWith('.sql'))
  return new Map(
    names.map(name => [name.slice(FOLDER.length + 1), attempt('git', ['show', `${ref}:${name}`], site).out]),
  )
}

/** Changes that are new, and what is wrong with the files themselves. */
export function compare(site: string, base: string): { added: string[]; problems: string[] } {
  const shipped = changesAt(site, base)
  const now = changesIn(site)
  const problems: string[] = []
  for (const [name, sql] of shipped)
    if (!now.includes(name))
      problems.push(`${name} was removed or renamed, but it was already applied. Put it back.`)
    else if (readFileSync(join(site, FOLDER, name), 'utf8') !== sql)
      problems.push(
        `${name} was edited, but it was already applied, so the edit would never run. Put it back, and make a new change.`,
      )
  const added = now.filter(name => !shipped.has(name))
  const last = [...shipped.keys()].sort().at(-1) ?? ''
  for (const name of added)
    if (!NAME.test(name))
      problems.push(
        `${name} needs a name such as 20270105120000_add_events.sql: the date, the time, then words.`,
      )
    // A core change arrives with an upgrade, and may be older than a site's own.
    else if (name < last && !name.includes('_foundations_'))
      problems.push(`${name} comes before ${last}, which was already applied. Give it a later date and time.`)
  return { added, problems }
}

/** Everything the site can name in its own part of the database, in plain words. */
// ponytail: it does not see a rule that got stricter, or an empty value that is no longer allowed. A person reviews those.
const WHAT_EXISTS = `
  select 'table ' || c.relname as thing, c.relname as name from pg_class c
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm')
  union all
  select 'column ' || c.relname || '.' || a.attname || ' (' || format_type(a.atttypid, a.atttypmod) || ')', a.attname
    from pg_attribute a join pg_class c on c.oid = a.attrelid
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm') and a.attnum > 0 and not a.attisdropped
  union all
  select 'function ' || p.proname || '(' || pg_get_function_arguments(p.oid) || ') returns ' || pg_get_function_result(p.oid), p.proname
    from pg_proc p where p.pronamespace = 'public'::regnamespace
  union all
  select 'choice ' || t.typname || ' ' || e.enumlabel, e.enumlabel
    from pg_enum e join pg_type t on t.oid = e.enumtypid where t.typnamespace = 'public'::regnamespace`

const usedBy = (site: string, ref: string, name: string): boolean =>
  attempt('git', ['grep', '--quiet', '--word-regexp', '--fixed-strings', name, ref, '--', 'src'], site).ok

/**
 * Applies every change, in order, to an empty database, and says what went wrong.
 * `live` is what visitors use now. Anything it names must still be there afterwards.
 */
export function prove(
  site: string,
  added: string[],
  live: string,
  { name = 'check', port = 55331 }: { name?: string; port?: number } = {},
): string[] {
  const db = new LocalDatabase({ name, port })
  try {
    const all = changesIn(site)
    const read = (file: string) => readFileSync(join(site, FOLDER, file), 'utf8')
    db.write(Object.fromEntries(all.filter(f => !added.includes(f)).map(f => [f, read(f)])))
    db.start()
    const before = db.query<{ thing: string; name: string }>(WHAT_EXISTS)

    db.write(Object.fromEntries(added.map(f => [f, read(f)])))
    const applied = db.try('db', 'push', '--db-url', db.url, '--include-all', '--yes')
    if (!applied.ok) return [`A change does not work:\n${`${applied.error}\n${applied.out}`.trim()}`]

    const after = new Set(db.query<{ thing: string }>(WHAT_EXISTS).map(r => r.thing))
    const meant = added.map(read).join('\n')
    const problems = before
      .filter(({ thing }) => !after.has(thing))
      .flatMap(({ thing, name }) => {
        if (usedBy(site, live, name))
          return [
            `This removes, renames or alters the ${thing}, and the live site uses "${name}". Release a version that no longer uses it first, then remove it.`,
          ]
        if (!new RegExp(`^\\s*--\\s*removes:.*\\b${name}\\b`, 'im').test(meant))
          return [
            `This removes, renames or alters the ${thing}. If you are sure, add this line to the change: -- removes: ${name}`,
          ]
        return []
      })
    if (problems.length) return problems

    if (db.copy(join(site, 'supabase/tests'), 'tests')) {
      const tests = db.try('test', 'db')
      if (!tests.ok) return [`The database's own tests fail:\n${`${tests.out}\n${tests.error}`.trim()}`]
    }
    return []
  } finally {
    db.stop()
  }
}
