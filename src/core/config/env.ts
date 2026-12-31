import { z } from 'astro/zod'
import { type EnvRules, adapterKinds, providers } from './providers.ts'
import { type Site, SettingsError, checkSite } from './site.ts'

type Values = Record<string, string | undefined>

/** An untouched example value, such as YOUR_SUPABASE_URL, is the same as no value. */
export const isPlaceholder = (value: string): boolean => /^["']?YOUR_/i.test(value.trim())

export const isMissing = (value: string | undefined): boolean =>
  value === undefined || value.trim() === '' || isPlaceholder(value)

const isRequired = (rule: EnvRules[string]): boolean => !rule.optional && rule.default === undefined

/** Names of required keys with no usable value. Never returns a value. */
export const missingKeys = (rules: EnvRules, values: Values): string[] =>
  Object.entries(rules)
    .filter(([name, rule]) => isRequired(rule) && isMissing(values[name]))
    .map(([name]) => name)

/** Stops a build that would go live half set up, or a test site that holds real keys. */
export function checkEnv(rules: EnvRules, values: Values, stage: Stage): void {
  const missing = missingKeys(rules, values)
  if (missing.length)
    throw new SettingsError(
      missing.map(name => `${name} is missing`),
      'the keys for what you turned on (your .env file, or your host’s settings)',
    )
  if (stage !== 'production') {
    const live = Object.keys(rules).filter(name => /(?:^|_)live_/.test(values[name] ?? ''))
    if (live.length)
      throw new SettingsError(
        live.map(name => `${name} is a live key. Use a test key here.`),
        'the keys on this test site',
      )
  }
}

export type Stage = 'local' | 'staging' | 'production'

/**
 * Which copy of the site this is. Netlify sets CONTEXT on every build: `production` for the branch that
 * goes live, and `branch-deploy` or `deploy-preview` for everything else. Other hosts set SITE_STAGE.
 */
export function readStage(values: Values): Stage {
  const set = values.SITE_STAGE
  if (set) {
    if (set !== 'local' && set !== 'staging' && set !== 'production')
      throw new SettingsError(
        [`SITE_STAGE is "${set}", but it must be local, staging or production`],
        'SITE_STAGE',
      )
    return set
  }
  if (values.CONTEXT) return values.CONTEXT === 'production' ? 'production' : 'staging'
  return 'local'
}

const SWITCHES = 'SITE_SWITCHES'

/**
 * Checks `site.config.ts` with the host's `SITE_SWITCHES` laid over it, so one deployed copy can turn
 * extras on while the file stays as it is. Such as `auth=clerk,database=supabase,admin=true`.
 * Keys are still needed for whatever is on: `checkEnv` sees to that.
 */
export function readSite(config: unknown, values: Values): Site {
  const set = values[SWITCHES]?.trim()
  if (!set) return checkSite(config)
  const own = config as Record<string, unknown>
  const changed: Record<string, unknown> = { ...own }
  const problems: string[] = []
  const allowed = [...adapterKinds, 'pwa', 'admin', 'contact.email']
  for (const part of set.split(',').map(p => p.trim())) {
    if (!part) continue
    const [name = '', ...rest] = part.split('=')
    const key = name.trim()
    const value = rest.join('=').trim()
    if (!allowed.includes(key) || !value) {
      problems.push(`"${part}" must be name=value, and the name one of ${allowed.join(', ')}`)
      continue
    }
    if (key === 'contact.email') {
      if (z.email().safeParse(value).success)
        changed.contact = { ...(own.contact as object | undefined), email: value }
      else problems.push('contact.email is not an email address')
      continue
    }
    const kind = adapterKinds.find(k => k === key)
    const choices = ['false', ...(kind ? Object.keys(providers[kind]) : ['true'])]
    if (choices.includes(value)) changed[key] = value === 'false' ? false : value === 'true' ? true : value
    else problems.push(`${key} is "${value}", but it must be ${choices.join(' or ')}`)
  }
  if (problems.length) throw new SettingsError(problems, SWITCHES)
  return checkSite(changed, `site.config.ts and ${SWITCHES}`)
}
