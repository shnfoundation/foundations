import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { type Result, SiteCopy, cleanEnv, settings } from './site-copy.ts'

const copies: SiteCopy[] = []
const copy = () => {
  const c = new SiteCopy()
  copies.push(c)
  return c
}
afterEach(() => {
  for (const c of copies.splice(0)) c.remove()
})
const ok = (r: Result) => {
  expect(r.code, r.output).toBe(0)
}

/** Runs the copy on a real server for as long as `visit` takes. */
const serve = async (site: SiteCopy, visit: (base: string) => Promise<void>) => {
  const server = spawn(join(site.dir, 'node_modules/.bin/astro'), ['dev', '--port', '4391'], {
    cwd: site.dir,
    env: cleanEnv(),
  })
  try {
    await visit(
      await new Promise<string>((found, failed) => {
        let text = ''
        const read = (chunk: Buffer) => {
          text += chunk.toString()
          const at = /http:\/\/localhost:\d+/.exec(text)
          if (at) found(at[0])
        }
        server.stdout.on('data', read)
        server.stderr.on('data', read)
        server.on('exit', () => {
          failed(new Error(text))
        })
      }),
    )
  } finally {
    server.kill()
  }
}

const PROVIDERS = 'src/core/config/providers.ts'
const addProvider = (site: SiteCopy, env = '{}') => {
  site.write(
    'src/adapters/email/pigeon/provider.ts',
    `import { envField } from 'astro/config'
export default { env: ${env} }
export const field = envField\n`,
  )
  site.write(
    'src/adapters/email/pigeon/index.ts',
    `import type { EmailAdapter } from '../contract.ts'
export default { provider: 'PIGEON-MARKER', send: () => Promise.resolve({ sent: true } as const) } satisfies EmailAdapter\n`,
  )
  site.edit(
    PROVIDERS,
    'email: {',
    `email: { pigeon: () => import('../../adapters/email/pigeon/provider.ts'),`,
  )
  site.write('src/pages/uses-email.astro', `---\nimport email from '#email'\n---\n<p>{email.provider}</p>\n`)
}
const withPigeon = () =>
  settings(`email: 'pigeon', contact: { email: 'a@example.org' },`).replace('email: false,', '')

describe('a site with every switch off', () => {
  it('builds with no .env file to plain files only', async () => {
    const site = copy()
    ok(await site.astro('build'))
    expect(site.has('dist/index.html')).toBe(true)
    expect(site.has('dist/server')).toBe(false)
    expect(site.has('.netlify')).toBe(false)
    expect(site.built().filter(f => /^(account|admin)\b|\.mjs$/.test(f))).toEqual([])
  })
})

describe('a provider', () => {
  it('is in the build when it is on, absent when it is off, and type checks both ways', async () => {
    const site = copy()
    addProvider(site)
    ok(await site.astro('check'))
    ok(await site.astro('build'))
    expect(site.has('dist/uses-email/index.html')).toBe(true)
    expect(site.builtWith('PIGEON-MARKER')).toEqual([])

    site.write('site.config.ts', withPigeon())
    ok(await site.astro('check'))
    ok(await site.astro('build'))
    expect(site.builtWith('PIGEON-MARKER')).toEqual(['uses-email/index.html'])
  })

  it('stops the build when its keys are missing or still the example, and names each one', async () => {
    const site = copy()
    const rule = `envField.string({ context: 'server', access: 'secret' })`
    addProvider(site, `{ PIGEON_KEY: ${rule}, PIGEON_LOFT: ${rule} }`)
    site.write('site.config.ts', withPigeon())
    site.write('.env', 'PIGEON_KEY=YOUR_PIGEON_KEY\n')
    const stopped = await site.astro('build')
    expect(stopped.code).not.toBe(0)
    expect(stopped.output).toMatch(/PIGEON_KEY is missing/)
    expect(stopped.output).toMatch(/PIGEON_LOFT is missing/)

    site.write('.env', 'PIGEON_KEY=coo\nPIGEON_LOFT=roof\n')
    ok(await site.astro('build'))
  })
})

describe('SITE_SWITCHES', () => {
  it('turns a switch on for this build alone, and still needs its keys', async () => {
    const site = copy()
    addProvider(site, `{ PIGEON_KEY: envField.string({ context: 'server', access: 'secret' }) }`)
    const build = (env: Record<string, string>) =>
      site.run(join(site.dir, 'node_modules/.bin/astro'), ['build'], env)
    const SITE_SWITCHES = 'email=pigeon,contact.email=a@example.org'

    const stopped = await build({ SITE_SWITCHES })
    expect(stopped.code).not.toBe(0)
    expect(stopped.output).toMatch(/PIGEON_KEY is missing/)

    ok(await build({ SITE_SWITCHES, PIGEON_KEY: 'coo' }))
    expect(site.builtWith('PIGEON-MARKER')).toEqual(['uses-email/index.html'])
  })
})

describe('a mistake in site.config.ts', () => {
  it.each([
    [
      'a misspelled provider',
      settings(`auth: 'clrk' as never,`).replace('auth: false,', ''),
      /auth: is "clrk"/,
    ],
    ['a missing name', settings().replace("name: 'Test Pantry',", ''), /name is missing/],
    [
      'staff screens with sign-in off',
      settings('admin: true,'),
      /admin is on, but auth and database are off/,
    ],
  ])('stops the build and names the setting: %s', async (_what, text, expected) => {
    const site = copy()
    site.write('site.config.ts', text)
    const r = await site.astro('build')
    expect(r.code).not.toBe(0)
    expect(r.output).toMatch(expected)
  })
})

describe('src/site/astro.ts', () => {
  it('runs an integration the site adds', async () => {
    const site = copy()
    site.write(
      'src/site/astro.ts',
      `import { writeFileSync } from 'node:fs'
import { extendSite } from '../core/routes.ts'
export default extendSite({ integrations: [{ name: 'mine', hooks: { 'astro:build:done': ({ dir }) => writeFileSync(new URL('mine.txt', dir), 'ran') } }] })\n`,
    )
    ok(await site.astro('build'))
    expect(site.read('dist/mine.txt')).toBe('ran')
  })
})

describe('a feature from another package', () => {
  const ADDON = 'node_modules/@pantry/donations'
  it('adds a page, a setting and a section, and leaves nothing behind when it is removed', async () => {
    const site = copy()
    site.write(
      'src/pages/sections.astro',
      `---\nimport { sections } from 'virtual:foundations/sections'\n---\n{Object.values(sections).map(Section => <Section />)}\n`,
    )
    site.write(
      `${ADDON}/package.json`,
      JSON.stringify({
        name: '@pantry/donations',
        version: '1.0.0',
        type: 'module',
        exports: { '.': './feature.js', './*': './*' },
      }),
    )
    site.write(
      `${ADDON}/feature.js`,
      `import { z } from 'astro/zod'
export default {
  name: 'donations',
  settings: z.object({ goal: z.number() }),
  pages: [{ pattern: '/donate', entrypoint: '@pantry/donations/page.astro' }],
  sections: [{ name: 'DonateButton', description: 'A donate button.', entrypoint: '@pantry/donations/button.astro' }],
}\n`,
    )
    site.write(
      `${ADDON}/page.astro`,
      `---\nimport { settings } from 'virtual:foundations'\n---\n<p>ADDON-PAGE goal {settings.donations.goal}</p>\n`,
    )
    site.write(`${ADDON}/button.astro`, `<a href="/donate">ADDON-BUTTON</a>\n`)
    site.write(
      'src/site/astro.ts',
      `import donations from '@pantry/donations'
import { extendSite } from '../core/routes.ts'
export default extendSite({ features: [donations] })\n`,
    )

    const unset = await site.astro('build')
    expect(unset.code).not.toBe(0)
    expect(unset.output).toMatch(/features\.donations\.goal: is missing/)

    site.write('site.config.ts', settings('features: { donations: { goal: 500 } },'))
    ok(await site.astro('build'))
    expect(site.read('dist/donate/index.html')).toMatch(/ADDON-PAGE goal 500/)
    expect(site.read('dist/sections/index.html')).toMatch(/ADDON-BUTTON/)

    site.write('site.config.ts', settings())
    site.write(
      'src/site/astro.ts',
      `import { extendSite } from '../core/routes.ts'\nexport default extendSite({})\n`,
    )
    ok(await site.astro('build'))
    expect(site.has('dist/donate')).toBe(false)
    expect(site.builtWith('ADDON-')).toEqual([])
  })
})

describe('a page that needs a server', () => {
  const addServerPage = (site: SiteCopy) => {
    site.write(
      'src/features/visit/feature.ts',
      `import { defineFeature } from '../../core/features.ts'
export default defineFeature({ name: 'visit', pages: [{ pattern: '/visit', entrypoint: new URL('./page.astro', import.meta.url), server: true }] })\n`,
    )
    site.write(
      'src/features/visit/page.astro',
      `---
Astro.cookies.set('seen', 'yes')
if (Astro.url.searchParams.has('go')) return Astro.redirect('/')
---
<p>visit {Astro.locals.requestId} {String(Astro.locals.session)}</p>\n`,
    )
  }

  it('brings a server with it, and the other pages stay plain files', async () => {
    const site = copy()
    addServerPage(site)
    ok(await site.astro('build'))
    expect(site.has('dist/index.html')).toBe(true)
    expect(site.has('dist/visit/index.html')).toBe(false)
    expect(site.built('.netlify').length).toBeGreaterThan(0)
  })

  it('gives each visit an ID, and keeps cookies and redirects working', async () => {
    const site = copy()
    addServerPage(site)
    await serve(site, async base => {
      const page = await fetch(`${base}/visit`)
      const id = page.headers.get('x-request-id')
      expect(id).toMatch(/^[\da-f-]{36}$/)
      expect(await page.text()).toContain(`visit ${id} null`)
      expect(page.headers.get('set-cookie')).toContain('seen=yes')
      const moved = await fetch(`${base}/visit?go`, { redirect: 'manual' })
      expect(moved.status).toBe(302)
      expect(moved.headers.get('x-request-id')).toBeTruthy()
      expect((await fetch(`${base}/account`)).status).toBe(404)
    })
  })

  it('lets only people with the right role open a page that names one', async () => {
    const site = copy()
    for (const [kind, make] of [
      ['auth', 'memoryAuth().adapter'],
      ['database', 'people.adapter'],
    ] as const) {
      const name = `memory${kind === 'auth' ? 'Auth' : 'Database'}`
      site.write(`src/adapters/${kind}/memory/provider.ts`, 'export default {}\n')
      site.write(
        `src/adapters/${kind}/memory/index.ts`,
        `import { ${name} } from '../../../../tests/foundation/memory-adapters.ts'
${kind === 'auth' ? '' : `const people = memoryDatabase()\nawait people.seed('ann', 'admin')\nawait people.seed('sue', 'super_admin')`}
const adapter = ${make}
export default ${kind === 'auth' ? `{ ...adapter, signInUrl: to => (to === '/staff/closed' ? null : adapter.signInUrl(to)) }` : `{ ...adapter, getProfile: s => (s.userId === 'lost' ? people.unreachable : adapter).getProfile(s) }`}\n`,
      )
      site.edit(
        PROVIDERS,
        `${kind}: {`,
        `${kind}: { memory: () => import('../../adapters/${kind}/memory/provider.ts'),`,
      )
    }
    site.write('src/adapters/auth/memory/AccountMenu.astro', '')
    site.write(
      'site.config.ts',
      settings(`auth: 'memory', database: 'memory',`).replace('auth: false, database: false,', ''),
    )
    site.write(
      'src/features/staff/feature.ts',
      `import { defineFeature } from '../../core/features.ts'
export default defineFeature({ name: 'staff', pages: [{ pattern: '/staff/[id]/', entrypoint: new URL('./page.astro', import.meta.url), role: 'admin' }] })\n`,
    )
    site.write('src/features/staff/page.astro', `<p>STAFF-ONLY</p>\n`)
    site.translate({
      signInFirst: 'Inicie sesión.',
      noAccess: 'Sin acceso.',
      pageUnavailable: 'No disponible.',
    })
    await serve(site, async base => {
      const open = async (user?: string, path = '/staff/1') => {
        const r = await fetch(base + path, { redirect: 'manual', headers: user ? { user } : {} })
        const text = await r.text()
        return {
          status: r.status,
          to: r.headers.get('location'),
          shown: text.includes('STAFF-ONLY'),
          ...(r.status >= 400 ? { text } : {}),
        }
      }
      expect(await open()).toEqual({ status: 302, to: '/sign-in?to=%2Fstaff%2F1', shown: false })
      expect(await open(undefined, '/%73taff/1')).toMatchObject({ shown: false })
      expect(await open(undefined, '/staff/closed')).toMatchObject({ status: 401, text: 'Inicie sesión.' })
      expect(await open('down')).toMatchObject({ status: 302, shown: false })
      expect(await open('mel')).toMatchObject({ status: 403, shown: false, text: 'Sin acceso.' })
      expect(await open('lost')).toMatchObject({ status: 503, shown: false, text: 'No disponible.' })
      expect(await open('ann')).toMatchObject({ status: 200, shown: true })
      expect(await open('sue')).toMatchObject({ status: 200, shown: true })
    })
  })
})
