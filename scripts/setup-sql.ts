// Writes supabase/setup.sql, one file that makes the whole database, for people who paste it into Supabase.
//   node scripts/setup-sql.ts           writes it
//   node scripts/setup-sql.ts --check   says whether it is up to date
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Stop, main } from './lib/run.ts'

const site = fileURLToPath(new URL('../', import.meta.url))
const folder = join(site, 'supabase/migrations')
const file = join(site, 'supabase/setup.sql')

/** Also notes each change as applied, exactly as Supabase does, so a later release does not repeat it. */
export function setupSql(changes: { name: string; sql: string }[]): string {
  return [
    '-- Written by `node scripts/setup-sql.ts`. Do not edit it: change the files in supabase/migrations/.',
    '-- Paste all of it into the SQL editor of a new Supabase project, once.',
    'begin;',
    ...changes.map(({ name, sql }) => `-- ${name}\n${sql.trim()}`),
    '-- Remembers what was applied.',
    `create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (
  version text not null primary key,
  statements text[],
  name text
);`,
    ...changes.map(({ name }) => {
      const [, version, title] = /^(\d+)_(.*)\.sql$/.exec(name) ?? []
      return `insert into supabase_migrations.schema_migrations (version, name) values ('${version}', '${title}') on conflict do nothing;`
    }),
    'commit;',
    '',
  ].join('\n\n')
}

export const coreChanges = () =>
  readdirSync(folder)
    .filter(name => /^\d+_foundations_.*\.sql$/.test(name))
    .sort()
    .map(name => ({ name, sql: readFileSync(join(folder, name), 'utf8') }))

if (import.meta.main)
  await main(() => {
    const text = setupSql(coreChanges())
    if (!process.argv.includes('--check')) writeFileSync(file, text)
    else if (readFileSync(file, 'utf8') !== text)
      throw new Stop('supabase/setup.sql is out of date. Run: node scripts/setup-sql.ts')
    console.log('supabase/setup.sql is up to date.')
    return 0
  })
