import type { APIContext, MiddlewareHandler } from 'astro'

/** From least to most able. */
export const roles = ['member', 'admin', 'super_admin'] as const
export type Role = (typeof roles)[number]

export interface Session {
  /** The person's ID at the sign-in provider. */
  userId: string
  /** Proves to the database who is asking. A fresh one each time. */
  getToken: () => Promise<string | null>
}

/** Someone with an account, as the sign-in provider knows them. The site keeps no copy of this. */
export interface Person {
  name?: string
  email?: string
}

/** Who is signed in. It says nothing about what they may do: roles live in the database. */
export interface AuthAdapter {
  readonly provider: string
  /** Runs around every server request, for providers that need it. */
  readonly middleware?: MiddlewareHandler
  /** The signed-in person, or null for nobody. Throws `Unavailable` when it cannot tell. */
  getSession: (context: APIContext) => Promise<Session | null>
  /** Where to send someone to sign in, and back to `returnTo` afterwards. Null when there is no sign-in. */
  signInUrl: (returnTo: string) => string | null
  /**
   * Names for these people, by ID. Someone the provider no longer has is left out.
   * Throws `Unavailable` when it cannot tell, so nobody is taken for deleted by mistake.
   */
  findPeople: (context: APIContext, userIds: string[]) => Promise<Map<string, Person>>
}
