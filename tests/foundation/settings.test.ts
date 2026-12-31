import { describe, expect, it } from 'vitest'
import { envField } from 'astro/config'
import { z } from 'astro/zod'
import { checkEnv, missingKeys, readSite, readStage } from '../../src/core/config/env.ts'
import { checkSite } from '../../src/core/config/site.ts'
import { type Feature, defineFeature } from '../../src/core/features.ts'
import { chooseFeatures, needsServer } from '../../src/core/routes.ts'

const good = {
  name: 'Food Pantry',
  url: 'https://pantry.example.org/',
  description: 'Food for all.',
  menu: [{ label: 'Home', href: '/' }],
  auth: false,
  database: false,
  logging: false,
  email: false,
  pwa: false,
}
const message = (fn: () => unknown) => {
  try {
    fn()
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
  throw new Error('it did not fail')
}

describe('site.config.ts', () => {
  it('fills in what may be left out', () => {
    expect(checkSite(good)).toMatchObject({ language: 'en', contact: {}, admin: false, features: {} })
    expect(checkSite(good).url).toBe('https://pantry.example.org')
  })

  it.each([
    ['a misspelled provider', { auth: 'clrk' }, /auth.*clrk/],
    ['a switch set to true', { email: true }, /email.*true/],
    ['a missing name', { name: undefined }, /name.*missing/],
    ['an empty name', { name: '  ' }, /name.*empty/],
    ['an address without https', { url: 'pantry.org' }, /url.*https/],
    ['a script as an address', { url: 'javascript:alert(1)' }, /url/],
    ['a misspelled setting', { emial: false }, /emial/],
    ['a script in the menu', { menu: [{ label: 'x', href: 'javascript:alert(1)' }] }, /menu\.0\.href/],
    ['another site disguised as a path', { menu: [{ label: 'x', href: '//evil.example' }] }, /menu\.0\.href/],
    ['a wrong contact address', { contact: { email: 'nope' } }, /contact\.email/],
  ])('names the setting for %s', (_what, change, expected) => {
    expect(message(() => checkSite({ ...good, ...change }))).toMatch(expected)
  })

  it('refuses staff screens without sign-in and a database, and says why', () => {
    expect(message(() => checkSite({ ...good, admin: true }))).toMatch(/admin.*auth and database/s)
  })
})

describe('SITE_SWITCHES', () => {
  const read = (value: string | undefined) => readSite(good, { SITE_SWITCHES: value })

  it('changes nothing when it is not set or empty', () => {
    expect(read(undefined)).toEqual(checkSite(good))
    expect(read('  ')).toEqual(checkSite(good))
  })

  it('turns on only what it names', () => {
    const site = read(
      'auth=clerk, database=supabase,admin=true,email=resend,contact.email=office@example.org,',
    )
    expect(site).toMatchObject({
      auth: 'clerk',
      database: 'supabase',
      admin: true,
      email: 'resend',
      contact: { email: 'office@example.org' },
      logging: false,
      pwa: false,
    })
    expect(readSite({ ...good, pwa: true }, { SITE_SWITCHES: 'pwa=false' }).pwa).toBe(false)
  })

  it.each([
    ['a misspelled name', 'atuh=clerk', /atuh=clerk.*name=value/],
    ['a setting that is not a switch', 'url=https://evil.example', /name=value/],
    ['a name without a value', 'auth', /"auth" must be name=value/],
    ['a misspelled provider', 'auth=clrk', /auth is "clrk", but it must be false or clerk/],
    ['a yes for true', 'pwa=yes', /pwa is "yes", but it must be false or true/],
    ['a wrong address', 'contact.email=nope', /contact\.email is not an email address/],
    ['staff screens alone', 'admin=true', /SITE_SWITCHES.*admin is on/s],
    ['email with nowhere to go', 'email=resend', /SITE_SWITCHES.*contact\.email is not set/s],
  ])('stops and says why: %s', (_what, value, expected) => {
    expect(message(() => read(value))).toMatch(expected)
  })
})

describe('keys', () => {
  const rules = {
    SECRET: envField.string({ context: 'server', access: 'secret' }),
    PUBLIC_ID: envField.string({ context: 'client', access: 'public' }),
    EXTRA: envField.string({ context: 'server', access: 'secret', optional: true }),
    REGION: envField.string({ context: 'server', access: 'public', default: 'us' }),
  }

  it('treats an empty value and an untouched example as missing', () => {
    expect(missingKeys(rules, { SECRET: 'YOUR_SECRET', PUBLIC_ID: ' ' })).toEqual(['SECRET', 'PUBLIC_ID'])
    expect(missingKeys(rules, { SECRET: 'a', PUBLIC_ID: 'b' })).toEqual([])
  })

  it('names every missing key and prints no value', () => {
    const text = message(() => checkEnv(rules, { EXTRA: 'private-value' }, 'production'))
    expect(text).toMatch(/SECRET/)
    expect(text).toMatch(/PUBLIC_ID/)
    expect(text).not.toMatch(/EXTRA|REGION|private-value/)
  })

  it('refuses a live key on a test site, without printing it', () => {
    const values = { SECRET: `sk_${'live'}_abc`, PUBLIC_ID: 'b' }
    const text = message(() => checkEnv(rules, values, 'staging'))
    expect(text).toMatch(/SECRET/)
    expect(text).not.toContain(values.SECRET)
    expect(() => {
      checkEnv(rules, values, 'production')
    }).not.toThrow()
  })
})

describe('which copy of the site this is', () => {
  it.each([
    [{}, 'local'],
    [{ CONTEXT: 'production' }, 'production'],
    [{ CONTEXT: 'branch-deploy' }, 'staging'],
    [{ CONTEXT: 'deploy-preview' }, 'staging'],
    [{ CONTEXT: 'branch-deploy', SITE_STAGE: 'production' }, 'production'],
  ])('%o is %s', (values, stage) => {
    expect(readStage(values)).toBe(stage)
  })
  it('refuses a stage it does not know', () => {
    expect(message(() => readStage({ SITE_STAGE: 'prod' }))).toMatch(/SITE_STAGE/)
  })
})

describe('features', () => {
  const site = checkSite(good)
  const page = { pattern: '/x', entrypoint: 'x.astro' }
  const names = (f: { features: Feature[] }) => f.features.map(x => x.name)

  it('leaves a built-in feature out until its switches are on', () => {
    const pwa = defineFeature({ name: 'install', needs: ['pwa'] })
    expect(names(chooseFeatures(site, [pwa], []))).toEqual([])
    expect(names(chooseFeatures({ ...site, pwa: true }, [pwa], []))).toEqual(['install'])
  })

  it('refuses an added feature whose switch is off, instead of dropping it silently', () => {
    const shop = defineFeature({ name: 'shop', needs: ['email'] })
    expect(message(() => chooseFeatures(site, [], [shop]))).toMatch(/shop.*email/)
  })

  it('refuses a role that does not exist, which would otherwise protect nothing', () => {
    for (const role of ['admn', '']) {
      const staff = defineFeature({ name: 'staff', pages: [{ ...page, role: role as never }] })
      expect(() => chooseFeatures({ ...site, auth: 'a', database: 'b' } as never, [], [staff])).toThrow(
        /is not a role/,
      )
    }
  })

  it('refuses a page for a role when nobody can sign in', () => {
    const staff = defineFeature({ name: 'staff', pages: [{ ...page, role: 'admin' }] })
    expect(message(() => chooseFeatures(site, [], [staff]))).toMatch(/\/x.*admin.*auth and database/)
    const both = { ...site, auth: 'a', database: 'b' }
    expect(names(chooseFeatures(both, [], [staff]))).toEqual(['staff'])
  })

  it('checks the settings of a feature and names the one that is wrong', () => {
    const donate = defineFeature({ name: 'donate', settings: z.object({ goal: z.number() }) })
    const at = (features: Record<string, unknown>) => chooseFeatures({ ...site, features }, [], [donate])
    expect(at({ donate: { goal: 5 } }).settings).toEqual({ donate: { goal: 5 } })
    expect(message(() => at({}))).toMatch(/features\.donate\.goal.*missing/)
    expect(message(() => at({ donate: { goal: 5 }, donat: {} }))).toMatch(/features\.donat /)
  })

  it('asks for a server only when something needs one', () => {
    expect(needsServer([{ name: 'a', pages: [page] }])).toBe(false)
    expect(needsServer([{ name: 'a', pages: [{ ...page, server: true }] }])).toBe(true)
    expect(needsServer([{ name: 'a', endpoints: [page] }])).toBe(true)
  })
})
