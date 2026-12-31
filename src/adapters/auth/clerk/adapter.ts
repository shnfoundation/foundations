/// <reference types="@clerk/astro/env" />
import type { clerkClient } from '@clerk/astro/server'
import type { APIContext, MiddlewareHandler } from 'astro'
import { Unavailable } from '../../unavailable.ts'
import type { AuthAdapter, Person } from '../contract.ts'

/** Why Clerk could not check a token. Any other reason means that nobody is signed in. */
const cannotTell = new Set([
  'jwk-remote-failed-to-load',
  'jwk-remote-invalid',
  'jwk-local-missing',
  'jwk-local-invalid',
  'jwk-failed-to-resolve',
  'secret-key-invalid',
  'unexpected-error',
])

/** An address on this site, whatever was asked for. */
const onThisSite = (to: string): string => {
  const base = 'http://this.site'
  const url = URL.parse(to, base)
  return url?.origin === base && !url.pathname.startsWith('//') ? url.pathname + url.search : '/'
}

/** The most people Clerk returns at once. */
const BATCH = 100

export function clerkAuth(
  middleware: MiddlewareHandler,
  users: (context: APIContext) => Pick<ReturnType<typeof clerkClient>['users'], 'getUserList'>,
): AuthAdapter {
  return {
    provider: 'clerk',
    middleware,
    getSession: async ({ locals }) => {
      // Clerk's middleware puts these here. Without them it did not run.
      if (typeof locals.auth !== 'function' || cannotTell.has(locals.authReason ?? ''))
        throw new Unavailable('Sign-in', { cause: locals.authReason })
      const { userId, getToken } = locals.auth()
      return userId ? { userId, getToken: () => getToken() } : null
    },
    signInUrl: returnTo => `/sign-in/?redirect_url=${encodeURIComponent(onThisSite(returnTo))}`,
    findPeople: async (context, userIds) => {
      const people = new Map<string, Person>()
      try {
        for (let at = 0; at < userIds.length; at += BATCH) {
          const { data } = await users(context).getUserList({
            userId: userIds.slice(at, at + BATCH),
            limit: BATCH,
          })
          for (const user of data) {
            const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username
            const email = user.primaryEmailAddress?.emailAddress
            people.set(user.id, { ...(name ? { name } : {}), ...(email ? { email } : {}) })
          }
        }
      } catch (error) {
        throw new Unavailable('Sign-in', { cause: error })
      }
      return people
    },
  }
}
