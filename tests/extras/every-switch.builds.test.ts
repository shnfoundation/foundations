// The site with every switch on, with stand-in keys, and what is left of it with every switch off.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { afterAll, describe, expect, it } from 'vitest'
import { SiteCopy, settings } from '../foundation/site-copy.ts'
import { standInKeys as keys } from '../foundation/stand-in-keys.ts'

let site = new SiteCopy()
afterAll(() => {
  site.remove()
})
const OFF = 'auth: false, database: false, logging: false, email: false, pwa: false,'
const ON = `contact: { email: 'office@example.org' },
  auth: 'clerk', database: 'supabase', logging: 'axiom', email: 'resend', pwa: true, admin: true,`
const build = (env: Record<string, string> = {}) =>
  site.run(join(site.dir, 'node_modules/.bin/astro'), ['build'], env)

/** The scripts a built page starts with, and everything those load in turn. */
const scripts = (page: string) => {
  const found = new Set<string>()
  const follow = (text: string) => {
    for (const [, name] of text.matchAll(/["'`(](?:\/_astro\/|\.\/)([\w.-]+\.js)["'`)]/g))
      if (name && !found.has(name)) {
        found.add(name)
        follow(site.read(`dist/_astro/${name}`))
      }
  }
  follow(site.read(`dist/${page}`))
  return [...found]
}

describe('every switch on', () => {
  // A site with extras on has its check built with these, and has no keys of its own on GitHub.
  it.each(['shared-ci', 'shared-upgrade'])('has a made-up value for every key in %s', name => {
    const workflow = site.read(`.github/workflows/${name}.yml`)
    for (const [key, value] of Object.entries(keys))
      expect(workflow).toContain(`          ${key}: ${value}\n`)
  })

  it('names every key that is missing, and builds nothing', async () => {
    site.write('site.config.ts', settings(ON).replace(OFF, ''))
    const stopped = await build()
    expect(stopped.code).not.toBe(0)
    for (const name of Object.keys(keys)) expect(stopped.output).toContain(`${name} is missing`)
    expect(stopped.output).not.toContain('AXIOM_URL is missing')
    expect(site.has('dist/index.html')).toBe(false)
  })

  it('refuses the database key that may do anything', async () => {
    const stopped = await build({ ...keys, SUPABASE_PUBLISHABLE_KEY: 'sb_secret_stub' })
    expect(stopped.code).not.toBe(0)
    expect(stopped.output).toContain('SUPABASE_PUBLISHABLE_KEY')
    expect(stopped.output).not.toContain('sb_secret_stub')
  })

  it('builds, and keeps public pages plain, without React and without a secret', async () => {
    const built = await build(keys)
    expect(built.code, built.output).toBe(0)
    expect(site.has('dist/index.html')).toBe(true)
    for (const secret of [keys.CLERK_SECRET_KEY, keys.AXIOM_TOKEN, keys.RESEND_API_KEY])
      expect(site.builtWith(secret)).toEqual([])
    for (const page of ['index.html', 'contact/index.html', 'sign-in/index.html']) {
      const files = scripts(page)
      expect(files.some(f => /^client/.test(f))).toBe(true)
      expect(files.filter(f => site.read(`dist/_astro/${f}`).includes('react.dev/errors'))).toEqual([])
    }
    const size = scripts('index.html').reduce(
      (sum, f) => sum + gzipSync(readFileSync(join(site.dir, 'dist/_astro', f))).length,
      0,
    )
    console.log(`With every switch on, the home page's own scripts are ${size} bytes compressed`)
    // What a person accepts by making an account, under Clerk's form, as well as in the footer.
    for (const page of ['sign-in', 'sign-up'])
      for (const legal of ['privacy', 'terms'])
        expect(site.read(`dist/${page}/index.html`).split(`href="/${legal}/"`)).toHaveLength(3)
    const map = site.read('dist/sitemap-0.xml')
    expect(map).toContain('/about/')
    expect(map).not.toMatch(/account|admin|offline|contact\/sen/)
  })
})

describe('every switch off', () => {
  it('leaves no provider behind, no server and no form', async () => {
    site.remove()
    site = new SiteCopy()
    site.write('site.config.ts', settings(`contact: { email: 'office@example.org' },`))
    const built = await build()
    expect(built.code, built.output).toBe(0)
    for (const word of [/clerk/i, /supabase/i, /axiom/i, /resend/i]) {
      // A privacy policy names the services a site uses, in words.
      const left = site
        .built()
        .filter(f => f !== 'privacy/index.html' && /\.(?:html|js|css|json)$/.test(f))
        .filter(f => word.test(site.read(`dist/${f}`)))
      expect(left, String(word)).toEqual([])
    }
    // Astro always writes React's file. No page may load it.
    for (const page of site.built().filter(f => f.endsWith('.html'))) expect(scripts(page)).toEqual([])
    expect(site.has('.netlify')).toBe(false)
    expect(site.builtWith('<form')).toEqual([])
    expect(site.read('dist/contact/index.html')).toContain('office@example.org')
  })
})
