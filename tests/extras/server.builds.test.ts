// Builds the site with email and logging on, and runs its real server code. Resend and Axiom are stand-ins.
import { type Server, createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import AxeBuilder from '@axe-core/playwright'
import { type Browser, chromium } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { serveBuilt } from '../foundation/built-server.ts'
import { SiteCopy, settings } from '../foundation/site-copy.ts'

const received: { path: string; body: string }[] = []
let refuseLogs = false
let stub: Server
let site: SiteCopy
let server: Awaited<ReturnType<typeof serveBuilt>>
let browser: Browser

beforeAll(async () => {
  stub = createServer((request, response) => {
    let body = ''
    request.on('data', (chunk: Buffer) => (body += chunk.toString()))
    request.on('end', () => {
      received.push({ path: request.url ?? '', body })
      if (refuseLogs && request.url?.startsWith('/v1/')) response.statusCode = 500
      response.setHeader('content-type', 'application/json').end('{"ingested":1,"failed":0}')
    })
  })
  await new Promise<void>(ready => stub.listen(0, ready))
  const stubUrl = `http://localhost:${(stub.address() as AddressInfo).port}`

  site = new SiteCopy()
  site.write(
    'site.config.ts',
    settings(`contact: { email: 'office@example.org' }, logging: 'axiom', email: 'resend',`).replace(
      'logging: false, email: false,',
      '',
    ),
  )
  // The page a new site gets. Foundations' own points to GitHub and has no form.
  site.write('src/content/pages/contact.mdx', site.read('src/site/sample/pages/contact.mdx'))
  site.write(
    'src/pages/boom.astro',
    `---\nexport const prerender = false\nthrow new Error('BOOM for ann@example.org with token=abc123secret')\n---\n`,
  )
  site.write('src/site/Broken.astro', `---\nthrow new Error('INSIDE')\n---\n`)
  site.write(
    'src/pages/inside.astro',
    `---\nimport Broken from '../site/Broken.astro'\nexport const prerender = false\n---\n<html><body><p>Before</p><Broken /></body></html>\n`,
  )
  site.translate({ pageFailed: 'Algo salió mal. Número:' })
  const keys = {
    AXIOM_TOKEN: 'xaat-stub-key',
    AXIOM_DATASET: 'site',
    AXIOM_URL: stubUrl,
    RESEND_API_KEY: 're_stub_key',
    EMAIL_FROM: 'site@example.org',
  }
  const built = await site.run(`${site.dir}/node_modules/.bin/astro`, ['build'], keys)
  expect(built.code, built.output).toBe(0)
  server = await serveBuilt(site, { ...keys, RESEND_STUB: stubUrl })
  browser = await chromium.launch()
})
afterAll(async () => {
  await browser?.close()
  server?.stop()
  stub?.close()
  site?.remove()
})

const emails = () => received.filter(r => r.path === '/emails')
const good = { name: 'Ann Lee', email: 'ann@example.org', message: 'When are you open?' }
const post = (fields: Record<string, string>, origin = server.base) =>
  fetch(`${server.base}/contact/send`, {
    method: 'POST',
    body: new URLSearchParams(fields),
    headers: { origin },
    redirect: 'manual',
  })

describe('the contact form on a real server', () => {
  it('sends one message, with scripts turned off', async () => {
    const page = await browser.newPage({ javaScriptEnabled: false })
    await page.goto(`${server.base}/contact/`)
    await page.getByLabel('Your name').fill(good.name)
    await page.getByLabel('Your email address').fill(good.email)
    await page.getByLabel('Your message').fill(good.message)
    await page.getByRole('button', { name: 'Send' }).click()
    await page.waitForURL('**/contact/sent/')
    expect(emails()).toHaveLength(1)
    expect(JSON.parse(emails()[0]?.body ?? '')).toMatchObject({
      to: 'office@example.org',
      from: 'site@example.org',
      reply_to: good.email,
    })
  })

  it('shows what was typed again, safely, when something is wrong', async () => {
    const before = emails().length
    const response = await post({ ...good, email: 'nobody', message: '</textarea><script>bad()</script>' })
    expect(response.status).toBe(400)
    // An installed site never keeps an answer with this, so nothing typed stays on the device.
    expect(response.headers.get('x-request-id')).toBeTruthy()
    const html = await response.text()
    expect(html).toContain('Ann Lee')
    expect(html).not.toContain('<script>bad()')
    expect(emails()).toHaveLength(before)
  })

  it('is easy for everyone, also when something is wrong', async () => {
    const page = await (await browser.newContext()).newPage()
    await page.goto(`${server.base}/contact/`)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    await page.locator('form[action="/contact/send"]').evaluate((form: HTMLFormElement) => {
      form.noValidate = true
    })
    await page.getByRole('button', { name: 'Send' }).click()
    await page.waitForURL('**/contact/send')
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  })

  it('refuses an extra header, a huge post, and a form on another website', async () => {
    const before = emails().length
    expect((await post({ ...good, name: 'Ann\r\nBcc: all@example.org' })).status).toBe(400)
    expect((await post({ ...good, message: 'x'.repeat(100_000) })).status).toBe(413)
    expect((await post(good, 'https://evil.example')).status).toBe(403)
    expect(emails()).toHaveLength(before)
  })
})

describe('logging on a real server', () => {
  const logs = () => received.filter(r => r.path === '/v1/ingest/site').map(r => r.body)

  it('brings an error to the log by its request ID, with its message and no secret', async () => {
    const response = await fetch(`${server.base}/boom`)
    expect(response.status).toBe(500)
    const entry = logs().find(body => body.includes('BOOM')) ?? ''
    const [logged] = JSON.parse(entry) as { requestId: string; status: number; durationMs: number }[]
    expect(logged).toMatchObject({ status: 500, path: '/boom' })
    expect(logged?.requestId).toMatch(/^[\da-f-]{36}$/)
    expect(typeof logged?.durationMs).toBe('number')
    expect(entry).not.toMatch(/ann@example|abc123secret|xaat-stub/)
    // What the person saw, so they can quote it.
    expect(response.headers.get('x-request-id')).toBe(logged?.requestId)
  })

  it('also finds an error in a part of a page, which happens after the page began', async () => {
    const response = await fetch(`${server.base}/inside`)
    expect(response.status).toBe(500)
    const entry = logs().find(body => body.includes('INSIDE')) ?? ''
    expect(entry).toContain(response.headers.get('x-request-id') ?? 'no ID')
    // In the site's own words, with the number to quote.
    expect(await response.text()).toBe(`Algo salió mal. Número: ${response.headers.get('x-request-id')}`)
  })

  it('never breaks a page when the log service fails', async () => {
    refuseLogs = true
    expect((await fetch(`${server.base}/contact/send`)).status).toBe(200)
    expect(server.output()).toContain('did not take these')
  })
})
