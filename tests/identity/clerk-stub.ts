// Stands in for Clerk: a key that signs session tokens, and the one part of its API that the site calls.
import { createPublicKey, generateKeyPairSync, sign } from 'node:crypto'
import type { RequestListener } from 'node:http'

/** Points at an address that does not exist. */
export const PUBLISHABLE_KEY = `pk_${'test'}_${Buffer.from('stub.clerk.accounts.dev$').toString('base64')}`

const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')

export function signingKey() {
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const kid = 'foundations-test'
  return {
    pem: createPublicKey(privateKey).export({ type: 'spki', format: 'pem' }) as string,
    /** The same key, in the form that a local Supabase reads. */
    jwk: {
      ...privateKey.export({ format: 'jwk' }),
      kid,
      use: 'sig',
      key_ops: ['sign', 'verify'],
      alg: 'RS256',
    },
    /** What Clerk puts in a session token once its Supabase setup is done. */
    token(userId: string, claims: Record<string, unknown> = {}): string {
      const now = Math.floor(Date.now() / 1000)
      const body = `${part({ alg: 'RS256', typ: 'JWT', cat: 'cl_B7d4PD111AAA', kid })}.${part({
        iss: 'https://stub.clerk.accounts.dev',
        sub: userId,
        sid: `sess_${userId}`,
        role: 'authenticated',
        iat: now - 10,
        nbf: now - 10,
        exp: now + 3600,
        ...claims,
      })}`
      return `${body}.${sign('RSA-SHA256', Buffer.from(body), privateKey).toString('base64url')}`
    },
  }
}

export interface StubUser {
  id: string
  first_name?: string
  last_name?: string
}

/** Answers `GET /v1/users` as Clerk does: only people it still has. */
export const clerkApi =
  (users: () => StubUser[]): RequestListener =>
  (request, response) => {
    const { pathname, searchParams } = new URL(request.url ?? '/', 'http://localhost')
    response.setHeader('content-type', 'application/json')
    if (pathname === '/v1/users/count') {
      response.end(JSON.stringify({ object: 'total_count', total_count: users().length }))
      return
    }
    if (pathname !== '/v1/users') {
      response.statusCode = 404
      response.end('{}')
      return
    }
    const wanted = searchParams.getAll('user_id').flatMap(v => v.split(','))
    response.end(
      JSON.stringify(
        users()
          .filter(u => wanted.includes(u.id))
          .map(u => ({
            object: 'user',
            email_addresses: [],
            phone_numbers: [],
            web3_wallets: [],
            external_accounts: [],
            ...u,
          })),
      ),
    )
  }
