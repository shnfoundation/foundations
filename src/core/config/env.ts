import type { EnvRules } from './providers.ts'
import { SettingsError } from './site.ts'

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
