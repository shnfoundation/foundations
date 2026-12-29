// Foundations owns this file, and an upgrade may change it.
// Settings go in site.config.ts. Extra Astro settings go in src/site/astro.ts.
import { defineConfig } from 'astro/config'
import config from './site.config.ts'
import { foundations } from './src/core/routes.ts'
import extension from './src/site/astro.ts'

export default defineConfig(await foundations(config, extension))
