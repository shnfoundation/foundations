import { type PostgrestError, type SupabaseClient, createClient } from '@supabase/supabase-js'
import type { Role, Session } from '../../auth/contract.ts'
import { Unavailable } from '../../unavailable.ts'
import { type DatabaseAdapter, NotAllowed, type Profile } from '../contract.ts'

interface Row {
  user_id: string
  role: Role
  created_at: string
}
interface Answer<T> {
  data: T | null
  error: PostgrestError | null
  count?: number | null
}

const profile = (row: Row): Profile => ({
  userId: row.user_id,
  role: row.role,
  createdAt: new Date(row.created_at),
})

/** How long a page waits for the database before it refuses. */
const PATIENCE = 8000
/** "You may not", and "there is no such person". Any other error means that the database could not answer. */
const refusals = new Set(['42501', 'P0002'])

export function supabaseDatabase(url: string, publishableKey: string): DatabaseAdapter {
  /** Makes one call as this person. Supabase checks their token itself. */
  async function as<T>(session: Session, call: (db: SupabaseClient) => PromiseLike<Answer<T>>) {
    let answer: Answer<T>
    try {
      const token = await session.getToken()
      if (!token) throw new NotAllowed('Nobody is signed in')
      // A new client each time, so one person's token can never be used for another's call.
      const db = createClient(url, publishableKey, {
        accessToken: () => Promise.resolve(token),
        global: {
          fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(PATIENCE) }),
        },
      })
      answer = await call(db)
    } catch (error) {
      if (error instanceof NotAllowed) throw error
      throw new Unavailable('The database', { cause: error })
    }
    const { data, error, count } = answer
    if (error && refusals.has(error.code)) throw new NotAllowed(error.message)
    if (error) throw new Unavailable('The database', { cause: error })
    return { data, count: count ?? 0 }
  }

  return {
    provider: 'supabase',
    firstSuperAdmin: userId =>
      `insert into public.profiles (user_id, role) values ('${userId.replaceAll("'", "''")}', 'super_admin') on conflict (user_id) do update set role = 'super_admin';`,
    getProfile: async session => {
      const { data } = await as<Row>(session, db => db.rpc('my_profile'))
      if (!data) throw new Unavailable('The database')
      return profile(data)
    },
    listProfiles: async session => {
      const people: Profile[] = []
      // Supabase sends at most a set number of rows at once, usually 1000.
      for (;;) {
        const { data, count } = await as<Row[]>(session, db =>
          db.rpc('list_profiles', {}, { count: 'exact' }).range(people.length, people.length + 999),
        )
        people.push(...(data ?? []).map(profile))
        if (!data?.length || people.length >= count) return people
      }
    },
    setRole: async (session, userId, role) => {
      await as(session, db => db.rpc('set_role', { person: userId, new_role: role }))
    },
    removeProfile: async (session, userId) => {
      await as(session, db => db.rpc('remove_profile', { person: userId }))
    },
  }
}
