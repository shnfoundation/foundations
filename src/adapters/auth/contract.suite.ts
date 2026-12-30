import type { APIContext } from 'astro'
import { describe, expect, it } from 'vitest'
import { Unavailable } from '../unavailable.ts'
import type { AuthAdapter } from './contract.ts'

export interface AuthHarness {
  adapter: AuthAdapter
  signedOut: () => APIContext
  /** Leave these out only for the `none` version, which has nobody to sign in. */
  /** Its context must also know `user_1`, and no `user_gone`, for `findPeople`. */
  signedIn?: (userId: string) => APIContext
  /** A visit made while the provider cannot be reached. */
  unreachable?: () => APIContext
}

/** Every sign-in provider must pass this. */
export function authContract(name: string, make: () => AuthHarness): void {
  describe(`sign-in contract: ${name}`, () => {
    it('names its provider', () => expect(make().adapter.provider).toBe(name))

    it('says nobody is signed in on a plain visit', async () => {
      const h = make()
      await expect(h.adapter.getSession(h.signedOut())).resolves.toBeNull()
    })

    if (name === 'none') {
      it('has nowhere to sign in', () => expect(make().adapter.signInUrl('/account')).toBeNull())
      return
    }

    it('knows who is signed in, and gives a token for them', async () => {
      const h = make()
      if (!h.signedIn) throw new Error('the harness needs signedIn')
      const session = await h.adapter.getSession(h.signedIn('user_1'))
      expect(session?.userId).toBe('user_1')
      expect(await session?.getToken()).toEqual(expect.stringMatching(/.+/))
    })

    it('keeps two people apart', async () => {
      const h = make()
      if (!h.signedIn) throw new Error('the harness needs signedIn')
      const [a, b] = await Promise.all(
        ['user_1', 'user_2'].map(id => h.adapter.getSession((h.signedIn as (id: string) => APIContext)(id))),
      )
      expect([a?.userId, b?.userId]).toEqual(['user_1', 'user_2'])
    })

    // Clerk tries again for several seconds, with pauses of a random length, before it gives up.
    it(
      'says it cannot tell, instead of "nobody", when the provider is down',
      { timeout: 30_000 },
      async () => {
        const h = make()
        if (!h.unreachable) throw new Error('the harness needs unreachable')
        await expect(h.adapter.getSession(h.unreachable())).rejects.toBeInstanceOf(Unavailable)
      },
    )

    it('finds people by their ID, and leaves out those who are gone', async () => {
      const h = make()
      if (!h.signedIn || !h.unreachable) throw new Error('the harness needs signedIn and unreachable')
      const people = await h.adapter.findPeople(h.signedIn('user_1'), ['user_1', 'user_gone'])
      expect([...people.keys()]).toEqual(['user_1'])
      await expect(h.adapter.findPeople(h.unreachable(), ['user_1'])).rejects.toBeInstanceOf(Unavailable)
    })

    it('sends people back only to this site after they sign in', () => {
      const { adapter } = make()
      const to = (path: string) => decodeURIComponent(adapter.signInUrl(path) ?? '')
      expect(to('/account')).toContain('/account')
      for (const bad of ['https://evil.example/x', '//evil.example/x', '/\\evil.example/x'])
        expect(to(bad)).not.toContain('evil.example')
    })
  })
}
