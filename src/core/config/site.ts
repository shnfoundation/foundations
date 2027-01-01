import { z } from 'astro/zod'
import { type AdapterKind, type ProviderName, adapterKinds, providers } from './providers.ts'

export interface MenuItem {
  label: string
  href: string
  /** The name of a page. The item shows only while that page exists. */
  ifPage?: string
}

export interface OpeningHours {
  days: string
  hours: string
}

/** Everything a site owner sets. `site.config.ts` holds one of these. */
export interface SiteConfig {
  /** The organization's name, as visitors should read it. */
  name: string
  /** The live address, such as https://example.org */
  url: string
  /** The address of the test site. Not needed when `url` ends in .netlify.app. */
  stagingUrl?: string
  /** One sentence for search engines and link previews. */
  description: string
  /** Language code of the content, such as en or es. */
  language?: string
  menu: MenuItem[]
  contact?: {
    email?: string
    phone?: string
    address?: string[]
    hours?: OpeningHours[]
  }

  /** Switches. Each is off (false) or the name of a provider. */
  auth: false | ProviderName<'auth'>
  database: false | ProviderName<'database'>
  logging: false | ProviderName<'logging'>
  email: false | ProviderName<'email'>
  /** Lets visitors install the site on a phone. */
  pwa: boolean
  /** Staff screens. Needs auth and database. */
  admin?: boolean
  /** Settings for added features, by feature name. */
  features?: Record<string, unknown>
}

export type SwitchName = AdapterKind | 'pwa' | 'admin'

const text = z.string().trim().min(1, 'is empty')
const link = text.refine(
  v => /^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/.test(v),
  'must start with / or https://',
)

const webAddress = z
  .url({ protocol: /^https?$/, error: 'must be a full address, such as https://example.org' })
  .transform(u => u.replace(/\/+$/, ''))

const adapterSwitch = (kind: AdapterKind) => {
  const names = Object.keys(providers[kind])
  const choices = ['false', ...names.map(n => `'${n}'`)].join(' or ')
  return z.custom<string | false>(v => v === false || (typeof v === 'string' && names.includes(v)), {
    error: issue => `is ${JSON.stringify(issue.input) ?? 'missing'}, but it must be ${choices}`,
  })
}

const schema = z.strictObject({
  name: text,
  url: webAddress,
  stagingUrl: webAddress.optional(),
  description: text,
  language: text.default('en'),
  menu: z.array(z.strictObject({ label: text, href: link, ifPage: text.optional() })),
  contact: z
    .strictObject({
      email: z.email('is not an email address').optional(),
      phone: text.optional(),
      address: z.array(text).optional(),
      hours: z.array(z.strictObject({ days: text, hours: text })).optional(),
    })
    .default({}),
  auth: adapterSwitch('auth'),
  database: adapterSwitch('database'),
  logging: adapterSwitch('logging'),
  email: adapterSwitch('email'),
  pwa: z.boolean(),
  admin: z.boolean().default(false),
  features: z.record(z.string(), z.unknown()).default({}),
})

/** The settings after checking, with every default filled in. */
export type Site = z.infer<typeof schema>

/** A mistake in a site's settings. The message is written for the person who made it. */
export class SettingsError extends Error {
  override name = 'SettingsError'
  constructor(problems: string[], where = 'site.config.ts') {
    super(`Please check ${where}:\n${problems.map(p => `  - ${p}`).join('\n')}`)
  }
}

/** Gives `site.config.ts` its editor hints. The checking happens in `checkSite`. */
export const defineSite = (config: SiteConfig): SiteConfig => config

const describe = (issue: z.core.$ZodIssue): string[] => {
  const at = issue.path.join('.')
  if (issue.code === 'unrecognized_keys')
    return issue.keys.map(k => `${[...issue.path, k].join('.')} is not a setting. Check the spelling.`)
  if (issue.code === 'invalid_type' && issue.input === undefined) return [`${at} is missing`]
  return [`${at || 'the settings'}: ${issue.message}`]
}

export function checkSite(config: unknown, where?: string): Site {
  const result = schema.safeParse(config, { reportInput: true })
  if (!result.success) throw new SettingsError(result.error.issues.flatMap(describe), where)
  const site = result.data
  if (site.admin) {
    const off = (['auth', 'database'] as const).filter(k => !site[k])
    if (off.length)
      throw new SettingsError(
        [
          `admin is on, but ${off.join(' and ')} ${off.length > 1 ? 'are' : 'is'} off. Staff screens need both sign-in (auth) and a database, or anyone could open them.`,
        ],
        where,
      )
  }
  if (site.email && !site.contact.email)
    throw new SettingsError(
      [
        'email is on, but contact.email is not set. It is the address that messages from the contact form go to.',
      ],
      where,
    )
  return site
}

export const isOn = (site: Site, name: SwitchName): boolean => Boolean(site[name])
export const adapterFolder = (site: Site, kind: AdapterKind): string => site[kind] || 'none'
export { adapterKinds }
