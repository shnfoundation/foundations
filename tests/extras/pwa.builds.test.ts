// Installs a site in a real browser, then takes the network away.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { type Server, createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { type BrowserContext, type Page, chromium, devices } from '@playwright/test'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SiteCopy, settings } from '../foundation/site-copy.ts'

const PWA = settings().replace('pwa: false', 'pwa: true')
const types: Record<string, string> = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
}

/** A plain host. `/account/` answers as the real server does: with a visit's ID, and never to be kept. */
class Host {
  #server: Server | undefined
  #port = 0
  constructor(public dir: string) {}
  get base() {
    return `http://localhost:${this.#port}`
  }
  async start() {
    this.#server = createServer((request, response) => {
      const { pathname } = new URL(request.url ?? '/', this.base)
      if (pathname === '/account/') {
        response.writeHead(200, {
          'content-type': 'text/html',
          'cache-control': 'private, no-store',
          'x-request-id': 'visit',
        })
        return response.end('<h1>PRIVATE</h1>')
      }
      if (pathname === '/contact/send') {
        response.writeHead(200, { 'content-type': 'text/html', 'x-request-id': 'visit' })
        return response.end('<h1>TYPED</h1>')
      }
      let file = join(this.dir, 'dist', pathname)
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
      if (!existsSync(file)) return response.writeHead(404).end()
      response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' })
      return createReadStream(file).pipe(response)
    })
    await new Promise<void>(ready => this.#server?.listen(this.#port, ready))
    this.#port = (this.#server.address() as AddressInfo).port
  }
  async stop() {
    this.#server?.closeAllConnections()
    await new Promise(done => this.#server?.close(done) ?? done(undefined))
    this.#server = undefined
  }
}

const cleanUp: (() => unknown)[] = []
afterEach(async () => {
  for (const undo of cleanUp.splice(0).reverse()) await undo()
})

const saved = (page: Page) =>
  page.evaluate(async () => {
    const found: string[] = []
    for (const name of await caches.keys())
      for (const { url } of await (await caches.open(name)).keys()) found.push(new URL(url).pathname)
    return found
  })
const build = async (site: SiteCopy, config: string) => {
  site.write('site.config.ts', config)
  const result = await site.astro('build')
  expect(result.code, result.output).toBe(0)
}
const start = async () => {
  const site = new SiteCopy()
  cleanUp.push(() => {
    site.remove()
  })
  await build(site, PWA)
  const host = new Host(site.dir)
  await host.start()
  cleanUp.push(() => host.stop())
  const browser = await chromium.launch()
  cleanUp.push(() => browser.close())
  const context: BrowserContext = await browser.newContext()
  const page = await context.newPage()
  await page.goto(`${host.base}/about/`)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  return { site, host, page }
}

describe('a site with pwa on', () => {
  it('can be installed, and opens without a connection', async () => {
    const { site, host, page } = await start()
    const manifest = JSON.parse(site.read('dist/site.webmanifest')) as {
      name: string
      theme_color: string
      icons: { src: string; sizes: string }[]
    }
    expect(manifest.name).toBe('Test Pantry')
    expect(site.read('src/site/brand.css')).toContain(manifest.theme_color)
    for (const { src, sizes } of manifest.icons) {
      const png = await (await fetch(host.base + src)).arrayBuffer()
      const view = new DataView(png)
      expect(`${view.getUint32(16)}x${view.getUint32(20)}`).toBe(sizes)
    }
    // Chrome itself says whether it would offer to install this.
    const chrome = await page.context().newCDPSession(page)
    expect((await chrome.send('Page.getInstallabilityErrors')).installabilityErrors).toEqual([])

    await page.goto(`${host.base}/blog/?ticket=PRIVATE`)
    await page.goto(`${host.base}/account/`)
    expect(await page.textContent('h1')).toBe('PRIVATE')
    await page.goto(`${host.base}/contact/send`)
    await vi.waitFor(async () => {
      expect(await saved(page)).toContain('/blog/')
    })
    const kept = await saved(page)
    expect(kept).not.toContain('/account/')
    expect(
      await page.evaluate(async () => {
        const all = await Promise.all(
          (await caches.keys()).map(async name => (await caches.open(name)).keys()),
        )
        return all.flat().some(({ url }) => url.includes('PRIVATE'))
      }),
    ).toBe(false)
    expect(kept).not.toContain('/contact/send')

    await host.stop()
    for (const path of ['/', '/about/', '/blog/']) {
      await page.goto(host.base + path)
      expect(new URL(page.url()).pathname).toBe(path)
      expect(await page.title()).not.toMatch(/offline/i)
      // It has its styles too.
      expect(await page.evaluate(() => getComputedStyle(document.body).display)).toBe('flex')
    }
    for (const path of ['/contact/', '/account/']) {
      await page.goto(host.base + path)
      expect(await page.title()).toMatch(/offline/i)
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    }
  })

  it('says how to install on Android straight away, then offers the button when Chrome allows it', async () => {
    const { host, page } = await start()
    const visit = async (device: string, { installed = false, inApp = false } = {}) => {
      const kind = devices[device]
      if (!kind) throw new Error(`Playwright does not know ${device}`)
      const context = await page
        .context()
        .browser()
        ?.newContext({
          ...kind,
          // How a browser inside another app, such as a social one, names itself. Its menu cannot install.
          ...(inApp ? { userAgent: kind.userAgent.replace(')', '; wv)') } : {}),
        })
      if (!context) throw new Error('The browser has closed')
      const phone = await context.newPage()
      if (installed)
        await phone.addInitScript(() => {
          const real = window.matchMedia.bind(window)
          window.matchMedia = query => real(query.includes('standalone') ? 'all' : query)
        })
      await phone.goto(`${host.base}/about/`)
      // The install script registers the worker before it decides what to show.
      await phone.evaluate(() => navigator.serviceWorker.ready)
      return { phone, help: phone.locator('[data-install-android]'), button: phone.locator('[data-install]') }
    }

    const { phone, help, button } = await visit('Pixel 7')
    expect([await help.isVisible(), await button.isVisible()]).toEqual([true, false])
    const top = async (selector: string) => (await phone.locator(selector).boundingBox())?.y ?? NaN
    expect(await top('[data-install-android]')).toBeLessThan(await top('body > footer'))
    expect((await new AxeBuilder({ page: phone }).analyze()).violations).toEqual([])

    // Chrome sends this after a tap and about 30 seconds, which a test cannot wait for.
    await phone.evaluate(() => dispatchEvent(new Event('beforeinstallprompt', { cancelable: true })))
    expect([await help.isVisible(), await button.isVisible()]).toEqual([false, true])
    expect(await top('[data-install]')).toBeLessThan(await top('body > footer'))
    expect((await new AxeBuilder({ page: phone }).analyze()).violations).toEqual([])

    expect(await (await visit('Pixel 7', { installed: true })).help.isVisible()).toBe(false)
    expect(await (await visit('Pixel 7', { inApp: true })).help.isVisible()).toBe(false)
    expect(await (await visit('Desktop Chrome')).help.isVisible()).toBe(false)
  })

  it('shows a new release on the next visit', async () => {
    const { site, host, page } = await start()
    const before = await page.evaluate(() => caches.keys())
    await build(site, PWA.replace('Test Pantry', 'RELEASE-TWO'))
    await page.goto(`${host.base}/`)
    expect(await page.title()).toContain('RELEASE-TWO')
    await vi.waitFor(async () => {
      const names = await page.evaluate(() => caches.keys())
      expect(names).toHaveLength(1)
      expect(names).not.toEqual(before)
    }, 10_000)
    await host.stop()
    await page.goto(`${host.base}/`)
    expect(await page.title()).toContain('RELEASE-TWO')
  })

  it('leaves nothing on the device once it is turned off, and nothing in the build', async () => {
    const { site, host, page } = await start()
    await build(site, settings())
    expect(site.built().filter(f => /manifest|worker|offline|icons\//.test(f))).toEqual([])
    expect(site.builtWith('serviceWorker')).toEqual([])
    await page.goto(`${host.base}/`)
    await vi.waitFor(async () => {
      expect(await page.evaluate(() => caches.keys())).toEqual([])
      expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(
        0,
      )
    }, 10_000)
  })
})
