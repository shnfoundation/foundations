// Runs the shared suite on Clerk's real code, with tokens signed by a key made here. Nothing leaves this computer.
import { clerkMiddleware, createClerkClient } from '@clerk/astro/server'
import type { APIContext } from 'astro'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll } from 'vitest'
import { PUBLISHABLE_KEY, clerkApi, signingKey } from '../../../../tests/identity/clerk-stub.ts'
import type { AuthAdapter } from '../contract.ts'
import { authContract } from '../contract.suite.ts'
import { clerkAuth } from './adapter.ts'

const key = signingKey()
const api = createServer(clerkApi(() => [{ id: 'user_1', first_name: 'Ann', last_name: 'Lee' }]))
beforeAll(() => new Promise<void>(done => api.listen(0, '127.0.0.1', done)))
afterAll(() => {
  api.close()
})

const secretKey = `sk_${'test'}_stub`
const NOWHERE = 'http://127.0.0.1:9'
const visit = (token: string | null, down = false) =>
  ({
    request: new Request(
      'https://site.test/account',
      token ? { headers: { authorization: `Bearer ${token}` } } : {},
    ),
    locals: { down },
  }) as unknown as APIContext

/** The adapter as the site runs it: Clerk's middleware first, then the question. */
function connected(): AuthAdapter {
  const settings = { publishableKey: PUBLISHABLE_KEY, secretKey }
  const up = clerkMiddleware({ ...settings, jwtKey: key.pem })
  const down = clerkMiddleware({ ...settings, apiUrl: NOWHERE })
  const isDown = (context: APIContext) => (context.locals as { down?: boolean }).down === true
  const adapter = clerkAuth(
    up,
    context =>
      createClerkClient({
        secretKey,
        apiUrl: isDown(context) ? NOWHERE : `http://127.0.0.1:${(api.address() as AddressInfo).port}`,
      }).users,
  )
  return {
    ...adapter,
    getSession: context =>
      new Promise((found, failed) => {
        const ran = (isDown(context) ? down : up)(context, () => {
          adapter.getSession(context).then(found, failed)
          return Promise.resolve(new Response())
        })
        Promise.resolve(ran).catch(failed)
      }),
  }
}

authContract('clerk', () => ({
  adapter: connected(),
  signedOut: () => visit(null),
  signedIn: userId => visit(key.token(userId)),
  unreachable: () => visit(key.token('user_1'), true),
}))
