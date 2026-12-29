import { describe, expect, it } from 'vitest'
import type { Role, Session } from '../auth/contract.ts'
import { Unavailable } from '../unavailable.ts'
import { type DatabaseAdapter, NotAllowed } from './contract.ts'

export interface DatabaseHarness {
  adapter: DatabaseAdapter
  /** A real session for this person, with a token the database accepts. */
  session: (userId: string) => Session
  /** Leave these out only for the `none` version. Puts a profile in place without the adapter. */
  seed?: (userId: string, role: Role) => Promise<void>
  /** A session whose token the database must refuse. */
  badSession?: (userId: string) => Session
  /** The same adapter, pointed at a database that does not answer. */
  unreachable?: DatabaseAdapter
}

/** Every database must pass this. `make` starts each test with an empty database. */
export function databaseContract(name: string, make: () => DatabaseHarness | Promise<DatabaseHarness>): void {
  describe(`database contract: ${name}`, () => {
    it('names its provider', async () => expect((await make()).adapter.provider).toBe(name))

    const everyCall = (db: DatabaseAdapter, s: Session) => [
      () => db.getProfile(s),
      () => db.listProfiles(s),
      () => db.setRole(s, 'member_1', 'admin'),
      () => db.removeProfile(s, 'member_1'),
    ]

    if (name === 'none') {
      it('refuses everything, so nothing is let in by mistake', async () => {
        const h = await make()
        for (const call of everyCall(h.adapter, h.session('user_1')))
          await expect(call()).rejects.toBeInstanceOf(Unavailable)
      })
      return
    }

    const start = async () => {
      const h = await make()
      const { seed } = h
      if (!seed) throw new Error('the harness needs seed')
      await seed('super_1', 'super_admin')
      await seed('admin_1', 'admin')
      await seed('member_1', 'member')
      return h
    }
    const roleOf = async (h: DatabaseHarness, userId: string) =>
      (await h.adapter.getProfile(h.session(userId))).role

    it('makes one member profile on the first visit, even for two visits at once', async () => {
      const h = await start()
      const [a, b] = await Promise.all([1, 2].map(() => h.adapter.getProfile(h.session('new_1'))))
      expect(a).toMatchObject({ userId: 'new_1', role: 'member' })
      expect(a?.createdAt).toBeInstanceOf(Date)
      expect(b).toEqual(a)
      const all = await h.adapter.listProfiles(h.session('super_1'))
      expect(all.filter(p => p.userId === 'new_1')).toHaveLength(1)
    })

    it('reads a role that was set elsewhere', async () => {
      expect(await roleOf(await start(), 'admin_1')).toBe('admin')
    })

    it('lists people for admins and for nobody else', async () => {
      const h = await start()
      const seen = await h.adapter.listProfiles(h.session('admin_1'))
      expect(seen.map(p => p.userId).sort()).toEqual(['admin_1', 'member_1', 'super_1'])
      await expect(h.adapter.listProfiles(h.session('member_1'))).rejects.toBeInstanceOf(NotAllowed)
    })

    it('lets only a super admin change roles or remove people', async () => {
      const h = await start()
      for (const who of ['member_1', 'admin_1']) {
        const s = h.session(who)
        await expect(h.adapter.setRole(s, who, 'super_admin')).rejects.toBeInstanceOf(NotAllowed)
        await expect(h.adapter.removeProfile(s, 'super_1')).rejects.toBeInstanceOf(NotAllowed)
      }
      expect(await roleOf(h, 'member_1')).toBe('member')
      await h.adapter.setRole(h.session('super_1'), 'member_1', 'admin')
      expect(await roleOf(h, 'member_1')).toBe('admin')
    })

    it('never loses its last super admin', async () => {
      const h = await start()
      const s = h.session('super_1')
      await expect(h.adapter.setRole(s, 'super_1', 'member')).rejects.toBeInstanceOf(NotAllowed)
      await expect(h.adapter.removeProfile(s, 'super_1')).rejects.toBeInstanceOf(NotAllowed)
      expect(await roleOf(h, 'super_1')).toBe('super_admin')
    })

    it('removes a person', async () => {
      const h = await start()
      await h.adapter.removeProfile(h.session('super_1'), 'member_1')
      const left = await h.adapter.listProfiles(h.session('super_1'))
      expect(left.map(p => p.userId)).not.toContain('member_1')
    })

    it('checks the token itself, and refuses a bad one', async () => {
      const h = await start()
      if (!h.badSession) throw new Error('the harness needs badSession')
      const bad = h.badSession('super_1')
      for (const call of everyCall(h.adapter, bad)) await expect(call()).rejects.toThrow()
    })

    it('says so when the database does not answer', async () => {
      const h = await start()
      if (!h.unreachable) throw new Error('the harness needs unreachable')
      for (const call of everyCall(h.unreachable, h.session('super_1')))
        await expect(call()).rejects.toBeInstanceOf(Unavailable)
    })
  })
}
