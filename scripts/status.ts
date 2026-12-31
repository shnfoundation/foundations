// What is on, and what is missing: npm run status
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vite'
import config from '../site.config.ts'
import { readSite } from '../src/core/config/env.ts'
import { SettingsError } from '../src/core/config/site.ts'
import { builtInFeatures, chooseFeatures } from '../src/core/routes.ts'
import extension from '../src/site/astro.ts'
import { describeStatus } from './lib/status.ts'

const root = new URL('../', import.meta.url)
try {
  const values = loadEnv('production', fileURLToPath(root), '')
  const site = readSite(config, values)
  const added = extension.features ?? []
  chooseFeatures(site, await builtInFeatures(), added)
  const { lines, ready } = await describeStatus(
    site,
    added,
    values,
    existsSync(new URL('.github/workflows/migrations.yml', root)),
  )
  const { version } = JSON.parse(readFileSync(new URL('foundations.json', root), 'utf8')) as {
    version: string
  }
  console.log([`Foundations ${version}`, ...lines].join('\n'))
  if (!ready) process.exitCode = 1
} catch (error) {
  if (!(error instanceof SettingsError)) throw error
  console.error(error.message)
  process.exitCode = 1
}
