import { expect, test } from '@playwright/test'

test('the menu opens, works and closes by keyboard', async ({ page }) => {
  await page.goto('/test-sections/')
  const button = page.locator('#menu-button')
  const menu = page.locator('#menu')
  await page.keyboard.press('Tab')
  await expect(page.locator('.skip')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(button).toBeFocused()
  await expect(menu).toBeHidden()

  await page.keyboard.press('Enter')
  await expect(menu).toBeVisible()
  await expect(button).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Tab')
  await expect(menu.getByRole('link').first()).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(button).toHaveAttribute('aria-expanded', 'false')
  await expect(button).toBeFocused()

  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page).not.toHaveURL(/test-sections/)
})

test('the skip link goes to the content', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toBeFocused()
})

test('a chosen theme is remembered, and is there before anything is drawn', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  const toggle = page.locator('[data-theme-toggle]')
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  const dark = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)

  // Looks the moment the body starts to exist, which is before the first paint.
  await page.addInitScript(() => {
    new MutationObserver((_, watcher) => {
      if (!document.body) return
      watcher.disconnect()
      Object.assign(window, { themeAtStart: document.documentElement.dataset.theme })
    }).observe(document, { childList: true, subtree: true })
  })
  await page.reload()
  expect(await page.evaluate(() => (window as unknown as { themeAtStart?: string }).themeAtStart)).toBe(
    'dark',
  )
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)).toBe(dark)
  await toggle.click()
  await page.reload()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
})

test('a page with no title shows the name of the site', async ({ page }) => {
  await page.goto('/')
  const name = await page.title()
  await page.goto('/test-untitled/')
  await expect(page).toHaveTitle(name)
  await page.goto('/test-sections/')
  await expect(page).toHaveTitle(`Every section | ${name}`)
})

test('the play button is in the middle of its picture', async ({ page }) => {
  await page.goto('/test-sections/')
  const off = await page.locator('.video').evaluate(box => {
    const middle = (e: Element) => e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2
    return Math.abs(middle(box) - middle(box.querySelector('a') as Element))
  })
  expect(off).toBeLessThan(2)
})

test('a video loads nothing from YouTube until someone plays it', async ({ page }) => {
  const asked: string[] = []
  await page.route(/youtube|ytimg/, route => {
    asked.push(route.request().url())
    return route.fulfill({ body: 'player' })
  })
  await page.goto('/test-sections/', { waitUntil: 'networkidle' })
  expect(asked).toEqual([])
  await page.getByRole('link', { name: 'A test video' }).click()
  await expect(page.locator('iframe[title="A test video"]')).toBeVisible()
  expect(asked[0]).toContain('youtube-nocookie.com/embed/M7lc1UVf-VE')
})

test('the footer links to the privacy policy and terms', async ({ page }) => {
  await page.goto('/')
  for (const path of ['/privacy/', '/terms/'])
    if ((await page.request.get(path)).ok())
      await expect(page.locator(`footer a[href="${path}"]`)).toBeVisible()
})
