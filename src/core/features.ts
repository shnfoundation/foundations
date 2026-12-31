import type { z } from 'astro/zod'
import type { Role } from '../adapters/auth/contract.ts'
import type { EnvRules } from './config/providers.ts'
import type { MenuItem, SwitchName } from './config/site.ts'

export interface FeaturePage {
  /** The address, such as /donate */
  pattern: string
  /** The page's file: a URL beside the feature file, or a package path such as "my-addon/page.astro". */
  entrypoint: string | URL
  /** Built ahead of time unless this is true. A page that knows who is signed in needs a server. */
  server?: boolean
  /** Only people with this role or a higher one may open it. Needs sign-in and a database. */
  role?: Role
  /** Left out of the sitemap, for a page that only makes sense after something else, such as a thank-you page. */
  unlisted?: boolean
}

export interface FeatureSection {
  /** The name used in a page's content, such as DonateButton */
  name: string
  /** One plain sentence. Agents read it to choose a section. */
  description: string
  entrypoint: string | URL
}

/**
 * One feature, built in or added on. Built-in ones are `src/features/<name>/feature.ts`.
 * Added ones come from a package and are listed in `src/site/astro.ts`.
 */
export interface Feature {
  name: string
  /** Switches that must be on. A built-in feature is left out of the build when one is off. */
  needs?: SwitchName[]
  pages?: FeaturePage[]
  /** Addresses that receive forms. They always run on a server. */
  endpoints?: { pattern: string; entrypoint: string | URL }[]
  /** Checks this feature's settings, kept under `features.<name>` in site.config.ts. */
  settings?: z.ZodType
  /** Keys this feature needs, as rules for Astro's env.schema. */
  env?: EnvRules
  menu?: MenuItem[]
  /** Something small for every page: an Astro file for the end of its head, and one for the end of its content, above the footer. */
  everyPage?: { head?: string | URL; end?: string | URL }
  sections?: FeatureSection[]
  /** Folders of database changes this feature brings. */
  migrations?: (string | URL)[]
}

export const defineFeature = (feature: Feature): Feature => feature
