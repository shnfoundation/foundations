// Runs the shared suite on a real Supabase, started for this test: npm run test:database
import { createClient } from '@supabase/supabase-js'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { signingKey } from '../../../../tests/identity/clerk-stub.ts'
import { startDatabase } from '../../../../tests/identity/database.ts'
import { databaseContract } from '../contract.suite.ts'
import type { DatabaseAdapter } from '../contract.ts'
import { supabaseDatabase } from './adapter.ts'

let local: ReturnType<typeof startDatabase>
let adapter: DatabaseAdapter
beforeAll(() => {
  local = startDatabase()
  adapter = supabaseDatabase(local.db.api, local.publishableKey)
})
afterAll(() => {
  local?.db.stop()
})

const session = (userId: string) => ({ userId, getToken: () => Promise.resolve(local.key.token(userId)) })
const stranger = signingKey()

databaseContract('supabase', () => {
  local.db.execute('delete from public.profiles')
  return {
    adapter,
    session,
    seed: (userId, role) => {
      local.db.execute(`insert into public.profiles (user_id, role) values ('${userId}', '${role}')`)
      return Promise.resolve()
    },
    badSession: userId => ({ userId, getToken: () => Promise.resolve(stranger.token(userId)) }),
    unreachable: supabaseDatabase('http://127.0.0.1:9', local.publishableKey),
  }
})

describe('supabase', () => {
  it('makes a first super admin from the documented line alone, before or after a first visit', async () => {
    local.db.execute('delete from public.profiles')
    for (const who of ['user_new', 'user_visited']) {
      if (who === 'user_visited') await adapter.getProfile(session(who))
      local.db.execute(adapter.firstSuperAdmin?.(who) ?? '')
      expect((await adapter.getProfile(session(who))).role).toBe('super_admin')
    }
  })

  it('refuses someone who skips the site and asks the database directly', async () => {
    local.db.execute('delete from public.profiles')
    await adapter.getProfile(session('user_direct'))
    const db = createClient(local.db.api, local.publishableKey, {
      accessToken: () => Promise.resolve(local.key.token('user_direct')),
    })
    const tries = await Promise.all([
      db.from('profiles').update({ role: 'super_admin' }).eq('user_id', 'user_direct'),
      db.from('profiles').insert({ user_id: 'user_other', role: 'super_admin' }),
      db.rpc('set_role', { person: 'user_direct', new_role: 'super_admin' }),
    ])
    expect(tries.map(t => t.error?.code)).toEqual(['42501', '42501', '42501'])
    expect((await adapter.getProfile(session('user_direct'))).role).toBe('member')
  })

  it('lists more people than Supabase sends at once', async () => {
    local.db.execute(`delete from public.profiles`)
    local.db.execute(`insert into public.profiles (user_id) select 'p' || n from generate_series(1, 1500) n`)
    local.db.execute(adapter.firstSuperAdmin?.('boss') ?? '')
    const all = await adapter.listProfiles(session('boss'))
    expect(new Set(all.map(p => p.userId)).size).toBe(1501)
  })

  it('keeps one super admin when two remove each other at the same time', async () => {
    local.db.execute(`delete from public.profiles`)
    for (const who of ['a', 'b']) local.db.execute(adapter.firstSuperAdmin?.(who) ?? '')
    const done = await Promise.allSettled([
      adapter.removeProfile(session('a'), 'b'),
      adapter.removeProfile(session('b'), 'a'),
    ])
    expect(done.map(d => d.status).sort()).toEqual(['fulfilled', 'rejected'])
    expect(local.db.query(`select 1 from public.profiles where role = 'super_admin'`)).toHaveLength(1)
  })

  it('passes its own tests in SQL', () => {
    expect(local.db.copy('supabase/tests', 'tests')).toBe(true)
    const tests = local.db.try('test', 'db')
    expect(tests.ok, tests.out + tests.error).toBe(true)
  })
})
