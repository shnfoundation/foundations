import type { envField } from 'astro/config'
import type { AstroIntegration } from 'astro'

export type EnvRules = Record<string, ReturnType<(typeof envField)[keyof typeof envField]>>

/**
 * What a provider needs while the site is being built. It lives in `provider.ts` in the
 * provider's own folder. The code that runs on the site lives in `index.ts` beside it.
 */
export interface Provider {
  env?: EnvRules
  integrations?: () => AstroIntegration[]
}

export type AdapterKind = 'auth' | 'database' | 'logging' | 'email'
type Load = () => Promise<{ default: Provider }>

/**
 * Every provider a site can choose. To add one, make its folder in `src/adapters/<kind>/<name>/`
 * and add one line here.
 */
export const providers = {
  auth: { clerk: () => import('../../adapters/auth/clerk/provider.ts') },
  database: { supabase: () => import('../../adapters/database/supabase/provider.ts') },
  logging: { axiom: () => import('../../adapters/logging/axiom/provider.ts') },
  email: { resend: () => import('../../adapters/email/resend/provider.ts') },
} satisfies Record<AdapterKind, Record<string, Load>>

export const adapterKinds = Object.keys(providers) as AdapterKind[]

export type ProviderName<K extends AdapterKind> = keyof (typeof providers)[K] & string
