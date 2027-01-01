import { type Page, expect, test } from '@playwright/test'
import { accentProblems, accessibilityProblems, everyPage, limits, themes, weigh } from './helpers.ts'

test.describe.configure({ timeout: 120_000 })

const answers = async (page: Page, path: string) => (await page.request.get(path)).status()

test('no link inside the site is broken', async ({ page }) => {
  const checked = new Map<string, number>()
  const broken: string[] = []
  for (const path of await everyPage(page)) {
    await page.goto(path)
    const links = await page
      .locator('a[href], link[href], img[src]')
      .evaluateAll(all => all.map(e => (e as HTMLAnchorElement).href || (e as HTMLImageElement).src))
    for (const link of links) {
      const { origin, pathname, search, hash } = new URL(link)
      if (origin !== new URL(page.url()).origin) continue
      const address = pathname + search
      if (!checked.has(address)) checked.set(address, await answers(page, address))
      if (checked.get(address) !== 200 && pathname !== path) broken.push(`${path} links to ${address}`)
      if (
        hash &&
        pathname === path &&
        !(await page.locator(`[id="${decodeURIComponent(hash.slice(1))}"]`).count())
      )
        broken.push(`${path} links to ${hash}`)
    }
  }
  expect(checked.size).toBeGreaterThan(3)
  expect(broken).toEqual([])
})

test('a wrong address gets a helpful page that is marked as missing', async ({ page }) => {
  expect((await page.goto('/an-address-that-does-not-exist/'))?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('the feed is valid and lists posts, newest first', async ({ page }) => {
  await page.goto('/')
  const feed = await page.evaluate(async () => {
    const xml = new DOMParser().parseFromString(await (await fetch('/rss.xml')).text(), 'application/xml')
    const text = (from: Element | Document, tag: string) => from.querySelector(tag)?.textContent ?? ''
    return {
      broken: xml.querySelector('parsererror') !== null,
      head: ['title', 'link', 'description'].map(tag => text(xml, `channel > ${tag}`)),
      items: [...xml.querySelectorAll('item')].map(i => ({
        title: text(i, 'title'),
        path: new URL(text(i, 'link')).pathname,
        date: Date.parse(text(i, 'pubDate')),
      })),
    }
  })
  expect(feed.broken).toBe(false)
  expect(feed.head.every(Boolean)).toBe(true)
  test.skip((await answers(page, '/blog/')) === 404, 'this site has no blog')
  expect(feed.items.length).toBeGreaterThanOrEqual(12)
  expect(feed.items.map(i => i.date)).toEqual(feed.items.map(i => i.date).sort((a, b) => b - a))
  for (const item of feed.items) expect(await answers(page, item.path), item.path).toBe(200)
})

test('a draft is nowhere on the site', async ({ page }) => {
  expect(await answers(page, '/blog/test-draft/')).toBe(404)
  expect(await answers(page, '/tags/test-draft/')).toBe(404)
  for (const path of [...(await everyPage(page)), '/rss.xml', '/sitemap-0.xml'])
    expect(await (await page.request.get(path)).text(), path).not.toContain('test-draft')
})

test('a long blog has more than one page, and each shows different posts', async ({ page }) => {
  await page.goto('/blog/')
  test.skip((await answers(page, '/blog/')) === 404, 'this site has no blog')
  const titles = () => page.locator('.main h2').allTextContents()
  const first = await titles()
  await page.locator('a[rel=next]').click()
  await expect(page).toHaveURL(/\/blog\/2\/$/)
  await expect(page.locator('[aria-current=page]').last()).toHaveText('2')
  const second = await titles()
  expect(second.length).toBeGreaterThan(0)
  expect(first.filter(t => second.includes(t))).toEqual([])
  await page.locator('a[rel=prev]').click()
  await expect(page).toHaveURL(/\/blog\/$/)
})

for (const theme of themes)
  test(`every page is accessible in the ${theme} theme, and keeps the brand colour for controls`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    for (const path of await everyPage(page)) {
      await page.goto(path)
      expect(await accessibilityProblems(page), path).toEqual([])
      expect(await accentProblems(page), path).toEqual([])
      await expect(page.locator('h1'), path).toHaveCount(1)
    }
    await page.locator('#menu-button').click()
    expect(await accessibilityProblems(page), 'with the menu open').toEqual([])
  })

test('every page fits a screen 320 pixels wide', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const path of await everyPage(page)) {
    await page.goto(path)
    const wide = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(wide, `${path} is wider than the screen`).toBeLessThanOrEqual(0)
  }
  await page.locator('#menu-button').click()
  const box = await page.locator('#menu').boundingBox()
  expect((box?.x ?? -1) >= 0 && (box?.x ?? 0) + (box?.width ?? 999) <= 320).toBe(true)
})

test('every page is light', async ({ page }) => {
  const weights: Record<string, { css: number; js: number }> = {}
  // Clerk sends its own script to every page once sign-in is on.
  const signIn = (await answers(page, '/sign-in/')) === 200 ? limits.jsOfSignIn : 0
  for (const path of await everyPage(page)) {
    const { css, js } = (weights[path] = await weigh(page, path))
    expect(css, `styles on ${path}`).toBeLessThanOrEqual(limits.css)
    // A page only has one of these when its owner put a React component on it.
    const component = (await page.locator('astro-island').count()) > 0
    expect(js, `scripts on ${path}`).toBeLessThanOrEqual(
      (component ? limits.jsWithComponent : limits.js) + signIn,
    )
  }
  expect(
    Object.values(weights).every(w => w.css > 1),
    'styles were measured',
  ).toBe(true)
  const most = (kind: 'css' | 'js') => Math.max(...Object.values(weights).map(w => w[kind])).toFixed(1)
  console.log(`Heaviest page: ${most('css')} KB of styles, ${most('js')} KB of scripts`)
})

test('a moving picture is swapped for its still one when someone asks for less motion', async ({ page }) => {
  const shown = async (reducedMotion: 'reduce' | 'no-preference') => {
    await page.emulateMedia({ reducedMotion })
    await page.goto('/test-sections/')
    return page.locator('.hero img').evaluate(async (img: HTMLImageElement) => {
      await img.decode()
      const address = new URL(img.currentSrc)
      // With a server in the build, Netlify's own address comes first and names the picture.
      return address.searchParams.get('url') ?? address.pathname
    })
  }
  expect(await shown('no-preference')).toMatch(/\.webp$/)
  expect(await shown('reduce')).toBe('/favicon.svg')
})

// The checks above are only worth something if they can fail.
test('the checks notice a heavy script, a picture without words and a coloured heading', async ({ page }) => {
  const noise = Array.from({ length: 50_000 }, () => Math.random().toString(36)[2] ?? 'x').join('')
  await page.route('**/heavy.js', route =>
    route.fulfill({ contentType: 'text/javascript', body: `window.x='${noise}'` }),
  )
  await page.route('/test-sections/', async route => {
    const response = await route.fetch()
    const bad =
      '<script src="/heavy.js"></script><img src="/favicon.svg" width="9" height="9"><h2 style="color:var(--island)">Bad</h2>'
    await route.fulfill({ response, body: (await response.text()).replace('</main>', `${bad}</main>`) })
  })
  expect((await weigh(page, '/test-sections/')).js).toBeGreaterThan(limits.js)
  expect((await accessibilityProblems(page)).join()).toContain('image-alt')
  expect((await accentProblems(page)).join()).toContain('Bad')
})

test('the opening picture stands free, with no label or card around it', async ({ page }) => {
  await page.goto('/')
  const figure = page.locator('.hero figure')
  await expect(figure.locator('figcaption')).toHaveCount(0)
  await expect(figure).toHaveCSS('border-top-width', '0px')
  await expect(figure).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
})
