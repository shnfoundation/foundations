import { gzipSync } from 'node:zlib'
import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'

export const themes = ['light', 'dark'] as const
/** The most a page may send, compressed. */
export const limits = { css: 12, js: 10, jsWithComponent: 100, jsOfSignIn: 150 }

/** Every page of the site: the sitemap, and the page for a wrong address. */
export async function everyPage(page: Page): Promise<string[]> {
  const read = async (path: string) => (await page.request.get(path)).text()
  const locations = (xml: string) =>
    [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => new URL(m[1] ?? '').pathname)
  const found: string[] = []
  for (const map of locations(await read('/sitemap-index.xml'))) found.push(...locations(await read(map)))
  if (found.length < 2) throw new Error('The sitemap is empty, so nothing would be tested')
  return [...found, '/an-address-that-does-not-exist/']
}

/** What a page sends, in KB as compressed. Styles and scripts inside the page count too. */
export async function weigh(page: Page, path: string): Promise<{ css: number; js: number }> {
  const sent = { css: [] as Buffer[], js: [] as Buffer[] }
  const waiting: Promise<unknown>[] = []
  const listen = (response: import('@playwright/test').Response) => {
    const kind = { stylesheet: 'css', script: 'js' }[response.request().resourceType()] as
      'css' | 'js' | undefined
    // A redirect has no body of its own. What it leads to comes as another response.
    if (kind && (response.status() < 300 || response.status() > 399))
      waiting.push(response.body().then(body => sent[kind].push(body)))
  }
  page.on('response', listen)
  await page.goto(path, { waitUntil: 'networkidle' })
  await Promise.all(waiting)
  page.off('response', listen)
  const inside = await page.evaluate(() => ({
    css: [...document.querySelectorAll('style')].map(s => s.textContent ?? '').join('\n'),
    js: [...document.querySelectorAll('script:not([src])')].map(s => s.textContent ?? '').join('\n'),
  }))
  const size = (kind: 'css' | 'js') =>
    [...sent[kind], Buffer.from(inside[kind])].reduce(
      (sum, b) => sum + (b.length ? gzipSync(b).length : 0),
      0,
    ) / 1024
  return { css: size('css'), js: size('js') }
}

/** What an automatic check finds wrong for people using a screen reader, a keyboard or low vision. */
export async function accessibilityProblems(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).analyze()
  return violations.flatMap(v => v.nodes.map(n => `${v.id}: ${n.html.slice(0, 160)}`))
}

/** The rule of the design: the brand colour marks what a visitor can use, and nothing else. */
export const accentProblems = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement('i'))
    probe.style.color = 'var(--island)'
    const accent = getComputedStyle(probe).color
    probe.remove()
    const usable = 'a[href], button, summary, input, select, textarea, label, iframe'
    return [...document.body.querySelectorAll<HTMLElement>('*')]
      .filter(e => !e.closest(usable) && e.getClientRects().length > 0)
      .filter(e => {
        const s = getComputedStyle(e)
        const words = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent?.trim())
        const line = (['Top', 'Right', 'Bottom', 'Left'] as const).some(
          side => parseFloat(s[`border${side}Width`]) > 0 && s[`border${side}Color`] === accent,
        )
        return (words && s.color === accent) || s.backgroundColor === accent || line
      })
      .map(e => e.outerHTML.slice(0, 160))
  })
