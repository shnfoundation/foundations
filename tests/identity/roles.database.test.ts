// Takes the built site, a real Supabase and a stand-in for Clerk, and visits it as people with each role.
import { type Server, createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import AxeBuilder from '@axe-core/playwright'
import { type Browser, type Page, chromium } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { serveBuilt } from '../foundation/built-server.ts'
import { SiteCopy, settings } from '../foundation/site-copy.ts'
import { PUBLISHABLE_KEY, type StubUser, clerkApi } from './clerk-stub.ts'
import { startDatabase } from './database.ts'

const users: StubUser[] = [
  { id: 'user_sue', first_name: 'Sue', last_name: 'Park' },
  { id: 'user_mel', first_name: 'Mel', last_name: 'Ito' },
]
let clerk: Server
let local: ReturnType<typeof startDatabase>
let site: SiteCopy
let server: Awaited<ReturnType<typeof serveBuilt>>
let withoutDatabase: Awaited<ReturnType<typeof serveBuilt>>
let browser: Browser

beforeAll(async () => {
  local = startDatabase()
  clerk = createServer(clerkApi(() => users))
  await new Promise<void>(ready => clerk.listen(0, ready))
  site = new SiteCopy()
  site.write(
    'site.config.ts',
    settings(`auth: 'clerk', database: 'supabase', admin: true,`).replace(
      'auth: false, database: false,',
      '',
    ),
  )
  const keys = {
    PUBLIC_CLERK_PUBLISHABLE_KEY: PUBLISHABLE_KEY,
    CLERK_SECRET_KEY: `sk_${'test'}_stub`,
    CLERK_JWT_KEY: local.key.pem,
    CLERK_API_URL: `http://localhost:${(clerk.address() as AddressInfo).port}`,
    SUPABASE_URL: local.db.api,
    SUPABASE_PUBLISHABLE_KEY: local.publishableKey,
  }
  const built = await site.run(`${site.dir}/node_modules/.bin/astro`, ['build'], keys)
  expect(built.code, built.output).toBe(0)
  server = await serveBuilt(site, keys)
  withoutDatabase = await serveBuilt(site, { ...keys, SUPABASE_URL: 'http://127.0.0.1:9' })
  browser = await chromium.launch()
})
afterAll(async () => {
  await browser?.close()
  server?.stop()
  withoutDatabase?.stop()
  clerk?.close()
  site?.remove()
  local?.db.stop()
})

const as = (user?: string) => (user ? { authorization: `Bearer ${local.key.token(user)}` } : undefined)
const open = async (path: string, user?: string, base = server.base) => {
  const headers = as(user)
  const response = await fetch(base + path, { redirect: 'manual', ...(headers ? { headers } : {}) })
  return {
    status: response.status,
    to: response.headers.get('location'),
    text: await response.text(),
    response,
  }
}
const CLERK_SCRIPT = `
  window.Clerk ??= new Proxy({ loaded: true, load: async () => {} }, { get: (own, name) => own[name] ?? (() => {}) })
  window.__internal_ClerkUICtor ??= class {}
`
/** On a slow connection, what someone does before the script is there must not get lost. */
const slowly = (page: Page) =>
  page.route('**/_astro/People*.js', async route => {
    await new Promise(done => setTimeout(done, 1500))
    await route.continue()
  })
/** A browser in which this person is signed in. */
const visit = async (user: string) => {
  const context = await browser.newContext({ extraHTTPHeaders: as(user) ?? {} })
  // Clerk's own script is not here, and what it draws is Clerk's to test. It must load, though: Clerk's package
  // holds back every React component until then.
  await context.route(/clerk\.accounts\.dev/, route =>
    route.fulfill({
      contentType: 'text/javascript',
      headers: { 'access-control-allow-origin': '*' },
      body: CLERK_SCRIPT,
    }),
  )
  return context.newPage()
}

// One story: each test goes on from the one before.
describe('a fresh site with sign-in, a database and staff screens', () => {
  it('keeps public pages as plain files', () => {
    expect(site.has('dist/index.html')).toBe(true)
    expect(site.has('dist/sign-in/index.html')).toBe(true)
    expect(site.has('dist/account')).toBe(false)
    expect(site.has('dist/admin')).toBe(false)
  })

  it.each([
    '/account',
    '/account/',
    '/%61ccount',
    '//account',
    '/account//',
    '/./account',
    '/x/..%2faccount',
    '/ACCOUNT',
    '/admin',
    '/%61dmin/',
    '//admin',
  ])('shows nothing at %s to someone who is not signed in', async path => {
    const seen = await open(path)
    expect([301, 302, 307, 308, 400, 403, 404]).toContain(seen.status)
    expect(seen.text).not.toMatch(/astro-island|user_/)
    if (path === '/account/') expect(seen.to).toBe('/sign-in/?redirect_url=%2Faccount%2F')
  })

  it('does not believe a token that someone else signed', async () => {
    const [head, , signature] = local.key.token('user_mel').split('.')
    const claims = Buffer.from(JSON.stringify({ sub: 'user_sue', role: 'authenticated', exp: 9999999999 }))
    const forged = [head, claims.toString('base64url'), signature].join('.')
    const response = await fetch(`${server.base}/account/`, {
      headers: { authorization: `Bearer ${forged}` },
      redirect: 'manual',
    })
    expect(response.status).toBe(302)
  })

  it('makes someone a member on their first visit, and keeps the staff page shut', async () => {
    const mine = await open('/account/', 'user_mel')
    expect(mine.status).toBe(200)
    expect(mine.text).toContain('user_mel')
    expect(mine.response.headers.get('cache-control')).toContain('no-store')
    const staff = await open('/admin/', 'user_mel')
    expect(staff.status).toBe(403)
    expect(staff.text).not.toContain('user_')
    expect((await open('/%61dmin', 'user_mel')).text).not.toContain('user_')
  })

  it('refuses a member who asks for a role without the page', async () => {
    const ask = (user?: string, type = 'application/json') =>
      fetch(`${server.base}/api/people`, {
        method: 'PUT',
        headers: { ...as(user), 'content-type': type, origin: server.base },
        body: JSON.stringify({ userId: 'user_mel', role: 'super_admin' }),
      }).then(r => r.status)
    expect(await ask('user_mel')).toBe(403)
    expect(await ask()).toBe(401)
    expect(await ask('user_mel', 'text/plain')).toBe(415)
    expect((await open('/account/', 'user_mel')).text).toContain('Member')
  })

  it('gets its first super admin from the line on the account page alone', async () => {
    const page = await visit('user_sue')
    await page.goto(`${server.base}/account/`)
    await page.locator('summary').click()
    const line = (await page.locator('pre').textContent()) ?? ''
    expect(line).toContain('user_sue')
    local.db.execute(line)
    await page.reload()
    expect(await page.locator('pre').count()).toBe(0)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    await page.locator('main a[href="/admin/"]').click()
    await page.getByRole('row', { name: /Sue Park/ }).waitFor()
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  })

  it('lets a super admin change a role, and an admin only look', async () => {
    const page = await visit('user_sue')
    await slowly(page)
    await page.goto(`${server.base}/admin/`, { waitUntil: 'commit' })
    const mel = page.getByRole('row', { name: /Mel Ito/ })
    await mel.getByRole('combobox').selectOption('admin')
    await mel.getByRole('button', { name: /^Save/ }).click()
    await page.getByRole('status').filter({ hasText: /\w/ }).waitFor()
    expect(local.db.query(`select role from public.profiles where user_id = 'user_mel'`)).toEqual([
      { role: 'admin' },
    ])
    const asMel = await visit('user_mel')
    expect((await asMel.goto(`${server.base}/admin/`))?.status()).toBe(200)
    await asMel.getByRole('row', { name: /Sue Park/ }).waitFor()
    expect(await asMel.getByRole('combobox').count()).toBe(0)
  })

  it('will not remove the last super admin, and says so', async () => {
    const page = await visit('user_sue')
    await page.goto(`${server.base}/admin/`)
    const sue = page.getByRole('row', { name: /Sue Park/ })
    await sue.getByRole('combobox').selectOption('member')
    await sue.getByRole('button', { name: /^Save/ }).click()
    await page.getByRole('alert').waitFor()
    expect((await open('/admin/', 'user_sue')).status).toBe(200)
  })

  it('marks someone who left, and removes what they left behind', async () => {
    users.splice(1, 1)
    const page = await visit('user_sue')
    await slowly(page)
    await page.goto(`${server.base}/admin/`, { waitUntil: 'commit' })
    const gone = page.getByRole('row', { name: /user_mel/ })
    await gone.getByRole('button', { name: /^Remove/ }).click()
    await gone.waitFor({ state: 'detached' })
    expect(local.db.query(`select 1 from public.profiles where user_id = 'user_mel'`)).toEqual([])
  })

  it('refuses everyone when the database cannot be reached', async () => {
    for (const path of ['/account/', '/admin/']) {
      const seen = await open(path, 'user_sue', withoutDatabase.base)
      expect(seen.status).toBe(503)
      expect(seen.text).not.toContain('user_')
    }
  })
})
