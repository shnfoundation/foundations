import { existsSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import mdx from '@astrojs/mdx'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import type { AstroIntegration, AstroUserConfig } from 'astro'
import { mergeConfig } from 'astro/config'
import { loadEnv } from 'vite'
import { roles } from '../adapters/auth/contract.ts'
import { type Stage, checkEnv, isPlaceholder, readSite, readStage } from './config/env.ts'
import {
  type AdapterKind,
  type EnvRules,
  type Provider,
  adapterKinds,
  providers,
} from './config/providers.ts'
import { type Site, SettingsError, adapterFolder, isOn } from './config/site.ts'
import type { Feature } from './features.ts'

/** What `src/site/astro.ts` may hold: any Astro setting, and features from other packages. */
export type SiteExtension = AstroUserConfig & { features?: Feature[] }
export const extendSite = (extension: SiteExtension): SiteExtension => extension

const root = new URL('../../', import.meta.url)
const path = (entry: string | URL) => (entry instanceof URL ? fileURLToPath(entry) : entry)

/** Built-in features, found by their folder so that adding one changes no shared file. */
export async function builtInFeatures(): Promise<Feature[]> {
  const folder = new URL('src/features/', root)
  if (!existsSync(folder)) return []
  const found: Feature[] = []
  for (const name of readdirSync(folder).sort()) {
    const file = new URL(`${name}/feature.ts`, folder)
    if (existsSync(file))
      found.push(((await import(/* @vite-ignore */ file.href)) as { default: Feature }).default)
  }
  return found
}

/** The features that belong in this build, with their settings checked. */
export function chooseFeatures(
  site: Site,
  builtIn: Feature[],
  added: Feature[],
): { features: Feature[]; settings: Record<string, unknown> } {
  const unmet = (f: Feature) => (f.needs ?? []).filter(name => !isOn(site, name))
  const problems: string[] = []
  for (const f of added)
    if (unmet(f).length) problems.push(`the feature "${f.name}" needs ${unmet(f).join(' and ')} to be on`)

  const features = [...builtIn.filter(f => unmet(f).length === 0), ...added]
  const known = new Set<string>()
  for (const f of [...builtIn, ...added]) {
    if (known.has(f.name)) problems.push(`two features are both named "${f.name}"`)
    known.add(f.name)
  }
  for (const f of features)
    for (const page of f.pages ?? []) {
      if (page.role !== undefined && !roles.includes(page.role))
        problems.push(
          `the page ${page.pattern} asks for "${page.role}", which is not a role. Use ${roles.join(', ')}`,
        )
      if (page.role && !(site.auth && site.database))
        problems.push(
          `the page ${page.pattern} is only for the role "${page.role}", which needs both auth and database to be on`,
        )
    }
  for (const name of Object.keys(site.features))
    if (!known.has(name))
      problems.push(`features.${name} has settings, but no feature with that name is installed`)

  const settings: Record<string, unknown> = {}
  for (const f of features) {
    if (!f.settings) {
      if (site.features[f.name] !== undefined)
        problems.push(`features.${f.name}: this feature has no settings`)
      continue
    }
    const checked = f.settings.safeParse(site.features[f.name] ?? {}, { reportInput: true })
    if (checked.success) settings[f.name] = checked.data
    else
      for (const issue of checked.error.issues)
        problems.push(
          `${['features', f.name, ...issue.path].join('.')}: ${issue.code === 'invalid_type' && issue.input === undefined ? 'is missing' : issue.message}`,
        )
  }
  if (problems.length) throw new SettingsError(problems)
  return { features, settings }
}

/** Data and page sections that core code reads, without core code importing any one feature. */
function virtualModules(site: Site, stage: Stage, features: Feature[], settings: Record<string, unknown>) {
  const data = {
    site,
    stage,
    settings,
    featureMenu: features.flatMap(f => f.menu ?? []),
    // Read by src/middleware.ts, which checks the role on every visit.
    pageRoles: Object.fromEntries(
      features
        .flatMap(f => f.pages ?? [])
        .flatMap(p => (p.role ? [[p.pattern.replace(/^\/+|\/+$/g, ''), p.role]] : [])),
    ),
  }
  const sections = features.flatMap(f => f.sections ?? [])
  const modules: Record<string, string> = {
    'virtual:foundations': Object.entries(data)
      .map(([name, value]) => `export const ${name} = ${JSON.stringify(value)}`)
      .join('\n'),
    // Separate, so a page that needs the site's name does not load every section's styles.
    'virtual:foundations/sections': [
      ...sections.map((s, i) => `import S${i} from ${JSON.stringify(path(s.entrypoint))}`),
      `export const sections = {${sections.map((s, i) => `${JSON.stringify(s.name)}: S${i}`).join(', ')}}`,
    ].join('\n'),
  }
  for (const place of ['head', 'end'] as const) {
    const files = features.flatMap(f => f.everyPage?.[place] ?? [])
    modules[`virtual:foundations/${place}`] = [
      ...files.map((file, i) => `import C${i} from ${JSON.stringify(path(file))}`),
      `export default [${files.map((_, i) => `C${i}`).join(', ')}]`,
    ].join('\n')
  }
  return {
    name: 'foundations',
    resolveId: (id: string) => (id in modules ? `\0${id}` : undefined),
    load: (id: string) => (id.startsWith('\0virtual:foundations') ? modules[id.slice(1)] : undefined),
  }
}

/** The one small hook that adds pages for features that are on. Astro cannot leave a page out any other way. */
function featurePages(site: Site, features: Feature[], env: EnvRules, stage: Stage): AstroIntegration {
  return {
    name: 'foundations',
    hooks: {
      'astro:config:setup': ({ command, injectRoute, logger }) => {
        if (command === 'build' || command === 'dev') {
          const values = loadEnv(command === 'dev' ? 'development' : 'production', fileURLToPath(root), '')
          if (command === 'build') checkEnv(env, values, stage)
          else
            try {
              checkEnv(env, values, stage)
            } catch (error) {
              logger.warn(error instanceof Error ? error.message : String(error))
            }
          // Astro reads an empty value as "not set", so an optional key left as YOUR_... stays off.
          for (const name of Object.keys(env)) if (isPlaceholder(values[name] ?? '')) process.env[name] = ''
        }
        for (const feature of features) {
          for (const page of feature.pages ?? [])
            injectRoute({
              pattern: page.pattern,
              entrypoint: page.entrypoint,
              prerender: !(page.server || page.role),
            })
          for (const endpoint of feature.endpoints ?? [])
            injectRoute({ pattern: endpoint.pattern, entrypoint: endpoint.entrypoint, prerender: false })
        }
      },
      // Says which saved version an address is showing. The Release action reads it on both addresses.
      // `pwa` tells a phone that installed the site whether to keep its copy. See src/features/pwa/.
      'astro:build:done': ({ dir }) => {
        const commit = process.env.COMMIT_REF ?? process.env.GITHUB_SHA ?? null
        writeFileSync(
          new URL('version.json', dir),
          `${JSON.stringify({ commit, stage, ...(site.pwa ? { pwa: true } : {}) })}\n`,
        )
      },
    },
  }
}

export const needsServer = (features: Feature[]): boolean =>
  features.some(f => (f.endpoints?.length ?? 0) > 0 || f.pages?.some(p => p.server || p.role))

/** Turns the settings file and the site's own additions into an Astro configuration. */
export async function foundations(config: unknown, extension: SiteExtension = {}): Promise<AstroUserConfig> {
  const site = readSite(config, loadEnv('production', fileURLToPath(root), ''))
  const { features: added = [], ...own } = extension
  const { features, settings } = chooseFeatures(site, await builtInFeatures(), added)
  const stage = readStage(process.env)

  const chosen: Provider[] = []
  for (const kind of adapterKinds) {
    const load = (providers[kind] as Record<string, () => Promise<{ default: Provider }>>)[site[kind] || '']
    if (load) chosen.push((await load()).default)
  }
  const env: EnvRules = Object.assign({}, ...chosen.map(p => p.env), ...features.map(f => f.env))
  const folder = (kind: AdapterKind) =>
    fileURLToPath(new URL(`src/adapters/${kind}/${adapterFolder(site, kind)}`, root))

  // Search engines have no use for these: only some people may open them, or only after something else.
  const hidden = new Set(
    features
      .flatMap(f => f.pages ?? [])
      .filter(p => p.role || p.unlisted)
      .map(p => p.pattern.replace(/^\/+|\/+$/g, '')),
  )

  const core: AstroUserConfig = {
    site: site.url,
    output: 'static',
    env: { schema: env },
    integrations: [
      react(),
      mdx(),
      sitemap({ filter: page => !hidden.has(new URL(page).pathname.replace(/^\/+|\/+$/g, '')) }),
      ...chosen.flatMap(p => p.integrations?.() ?? []),
      featurePages(site, features, env, stage),
    ],
    vite: {
      plugins: [virtualModules(site, stage, features, settings)],
      resolve: {
        // The heart of the switches: `#auth` is one provider's folder, so the others are never in the build.
        alias: adapterKinds.flatMap(kind => [
          { find: new RegExp(`^#${kind}$`), replacement: `${folder(kind)}/index.ts` },
          { find: new RegExp(`^#${kind}/`), replacement: `${folder(kind)}/` },
        ]),
      },
    },
  }
  if (needsServer(features) && !own.adapter) core.adapter = (await import('@astrojs/netlify')).default()
  return mergeConfig(core, own) as AstroUserConfig
}
