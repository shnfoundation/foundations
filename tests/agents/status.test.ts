import { envField } from 'astro/config'
import { afterEach, expect, it } from 'vitest'
import { describeStatus } from '../../scripts/lib/status.ts'
import { type Provider, providers } from '../../src/core/config/providers.ts'
import { type Site, checkSite } from '../../src/core/config/site.ts'

const email = providers.email as Record<string, () => Promise<{ default: Provider }>>
afterEach(() => {
  Reflect.deleteProperty(email, 'pigeon')
})
const secret = envField.string({ context: 'server', access: 'secret' })
const site: Site = checkSite({
  name: 'Test Pantry',
  url: 'https://example.org',
  description: 'A test.',
  menu: [],
  auth: false,
  database: false,
  logging: false,
  email: false,
  pwa: false,
})

it('says what is on and what is missing, and never shows a key', async () => {
  email.pigeon = () =>
    Promise.resolve({
      default: {
        env: {
          PIGEON_KEY: secret,
          PIGEON_LOFT: secret,
          PIGEON_NAME: envField.string({ context: 'server', access: 'secret', optional: true }),
        },
      },
    })
  const fake = 'sk_live_FAKE-KEY-123'
  const { lines, ready } = await describeStatus(
    { ...site, email: 'pigeon' },
    [{ name: 'extra', env: { EXTRA_KEY: secret } }],
    {
      PIGEON_KEY: fake,
      PIGEON_LOFT: 'YOUR_PIGEON_LOFT',
      EXTRA_KEY: fake,
    },
  )
  const text = lines.join('\n')
  expect(ready).toBe(false)
  expect(text).toMatch(/Email: on, with pigeon/)
  expect(text).toMatch(/PIGEON_KEY: set/)
  expect(text).toMatch(/PIGEON_LOFT: MISSING/)
  expect(text).toMatch(/PIGEON_NAME: not set \(optional\)/)
  expect(text).toMatch(/EXTRA_KEY: set/)
  expect(text).not.toContain('FAKE')
  expect(text).not.toContain('sk_')
})

it('is ready when everything is off', async () => {
  const { lines, ready } = await describeStatus(site, [], {})
  expect(ready).toBe(true)
  expect(lines.filter(l => l.endsWith(': off'))).toHaveLength(6)
})

it('knows every provider, and says when database changes are not looked after', async () => {
  const everything: Site = {
    ...site,
    auth: 'clerk',
    database: 'supabase',
    logging: 'axiom',
    email: 'resend',
  }
  const { lines, ready } = await describeStatus(everything, [], {}, false)
  expect(ready).toBe(false)
  for (const name of [
    'PUBLIC_CLERK_PUBLISHABLE_KEY',
    'CLERK_SECRET_KEY',
    'SUPABASE_URL',
    'SUPABASE_PUBLISHABLE_KEY',
    'AXIOM_TOKEN',
    'AXIOM_DATASET',
    'RESEND_API_KEY',
    'EMAIL_FROM',
  ])
    expect(lines).toContain(`    ${name}: MISSING`)
  expect(lines.join()).toMatch(/does not check or apply database changes/)
  expect((await describeStatus(everything, [], {})).lines.join()).not.toMatch(/does not check or apply/)
})
