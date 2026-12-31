import { type EnvRules, type Provider, adapterKinds, providers } from '../../src/core/config/providers.ts'
import { isMissing } from '../../src/core/config/env.ts'
import { type Site, isOn } from '../../src/core/config/site.ts'
import type { Feature } from '../../src/core/features.ts'

const names = {
  auth: 'Sign-in',
  database: 'Database',
  logging: 'Error reports',
  email: 'Email',
  pwa: 'Install on a phone',
  admin: 'Staff screens',
} as const

/** What is on and which keys it still needs. Says whether a key is there, and never what it is. */
export async function describeStatus(
  site: Site,
  features: Feature[],
  values: Record<string, string | undefined>,
  hasDatabaseChecks = true,
): Promise<{ lines: string[]; ready: boolean }> {
  const lines: string[] = [`Site: ${site.name}, ${site.url}`, '']
  let ready = true
  const keys = (rules: EnvRules = {}) => {
    for (const [name, rule] of Object.entries(rules)) {
      const missing = isMissing(values[name])
      const needed = !rule.optional && rule.default === undefined
      if (missing && needed) ready = false
      lines.push(`    ${name}: ${missing ? (needed ? 'MISSING' : 'not set (optional)') : 'set'}`)
    }
  }
  for (const kind of adapterKinds) {
    const name = site[kind]
    lines.push(`  ${names[kind]}: ${name ? `on, with ${name}` : 'off'}`)
    const load = (providers[kind] as Record<string, () => Promise<{ default: Provider }>>)[name || '']
    if (load) keys((await load()).default.env)
  }
  for (const kind of ['pwa', 'admin'] as const)
    lines.push(`  ${names[kind]}: ${isOn(site, kind) ? 'on' : 'off'}`)
  for (const feature of features) {
    lines.push(`  Added: ${feature.name}`)
    keys(feature.env)
  }
  if (site.database && !hasDatabaseChecks)
    lines.push(
      '',
      'GitHub does not check or apply database changes yet. See docs/guides/turn-on-features.md, "Database changes".',
    )
  lines.push(
    '',
    ready ? 'Nothing is missing.' : 'Add the missing keys to your .env file, never to chat or GitHub.',
  )
  return { lines, ready }
}
