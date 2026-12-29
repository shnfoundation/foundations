import { join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { SiteCopy } from '../foundation/site-copy.ts'

let site: SiteCopy
afterEach(() => {
  site.remove()
})

it('marks the test site and hides it from search, and does neither on the real one', async () => {
  site = new SiteCopy({ keep: true })
  const build = async (env: Record<string, string>) => {
    const r = await site.run(join(site.dir, 'node_modules/.bin/astro'), ['build'], {
      COMMIT_REF: 'abc123',
      ...env,
    })
    expect(r.code, r.output).toBe(0)
    const pages = site.built().filter(f => f.endsWith('.html'))
    return {
      pages: pages.length,
      labelled: pages.filter(f => site.read(`dist/${f}`).includes('>Test site<')).length,
      hidden: pages.filter(f => /<meta name="robots" content="noindex/.test(site.read(`dist/${f}`))).length,
      version: JSON.parse(site.read('dist/version.json')) as unknown,
    }
  }
  for (const CONTEXT of ['branch-deploy', 'deploy-preview']) {
    const staging = await build({ CONTEXT })
    expect(staging.pages).toBeGreaterThan(5)
    expect(staging).toMatchObject({
      labelled: staging.pages,
      hidden: staging.pages,
      version: { commit: 'abc123', stage: 'staging' },
    })
  }
  expect(await build({ CONTEXT: 'production' })).toMatchObject({
    labelled: 0,
    hidden: 0,
    version: { commit: 'abc123', stage: 'production' },
  })
})
