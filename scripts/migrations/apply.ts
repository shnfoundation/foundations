// Applies database changes to the test site's database, or to the real one.
import { Stop, attempt } from '../lib/run.ts'
import { changesIn } from './check.ts'

export type Which = 'staging' | 'production'

export interface Target {
  which: Which
  args: string[]
  env: Record<string, string>
  /** What must never appear in a message. */
  secrets: string[]
}

const called: Record<Which, string> = { staging: 'the test database', production: 'the real database' }

/** Whether anyone began to set up the test database on GitHub. */
export const isSetUp = (values: Record<string, string | undefined>): boolean =>
  ['STAGING_DB_URL', 'STAGING_PROJECT_ID', 'STAGING_DB_PASSWORD', 'SUPABASE_ACCESS_TOKEN'].some(
    name => values[name],
  )

/** How to reach a database, from the secrets and variables on GitHub. Names every one that is missing. */
export function target(which: Which, values: Record<string, string | undefined>): Target {
  const upper = which.toUpperCase()
  // For a Supabase that is not on supabase.com, and for the tests.
  const url = values[`${upper}_DB_URL`]
  if (url)
    return { which, args: ['--db-url', url], env: {}, secrets: [url, new URL(url).password].filter(Boolean) }
  const names = [`${upper}_PROJECT_ID`, `${upper}_DB_PASSWORD`, 'SUPABASE_ACCESS_TOKEN'] as const
  const missing = names.filter(name => !values[name])
  if (missing.length)
    throw new Stop(
      `Nothing was changed. To reach ${called[which]}, add ${missing.join(' and ')} on GitHub, under Settings, Secrets and variables, Actions. If they are there already, .github/workflows/release.yml is an older one: copy the new one from scripts/site-files/workflows/.`,
    )
  if (values.STAGING_PROJECT_ID === values.PRODUCTION_PROJECT_ID)
    throw new Stop('Nothing was changed. The test site and the real site must not share one database.')
  const [id = '', password = '', token = ''] = names.map(name => values[name])
  return {
    which,
    args: ['--project-ref', id],
    env: { SUPABASE_DB_PASSWORD: password, SUPABASE_ACCESS_TOKEN: token },
    secrets: [password, token],
  }
}

function supabase(site: string, to: Target, ...args: string[]): string {
  const r = attempt('supabase', [...args, ...to.args, '--agent', 'no'], site, undefined, to.env)
  if (r.ok) return r.out
  let why = `${r.error}\n${r.out}`.trim()
  for (const secret of to.secrets) why = why.replaceAll(secret, '[removed]')
  throw new Stop(`This did not work on ${called[to.which]}:\n${why}`)
}

/** Changes that this database does not have yet, in order. */
export function waiting(site: string, to: Target): string[] {
  const { migrations } = JSON.parse(supabase(site, to, 'migration', 'list', '--output-format', 'json')) as {
    migrations: { local: string; remote: string }[]
  }
  const has = new Set(migrations.map(m => m.remote).filter(Boolean))
  return changesIn(site).filter(name => !has.has(name.split('_')[0] ?? ''))
}

/** Applies what is waiting, and checks that the database then remembers every change. */
export function apply(site: string, to: Target): string[] {
  const changes = waiting(site, to)
  if (!changes.length) return []
  supabase(site, to, 'db', 'push', '--include-all', '--yes')
  const left = waiting(site, to)
  if (left.length) throw new Stop(`${called[to.which]} still does not have: ${left.join(', ')}`)
  return changes
}
