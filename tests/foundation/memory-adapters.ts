// Small providers that live in memory. Only the tests use them.
import type { APIContext } from 'astro'
import type { AuthHarness } from '../../src/adapters/auth/contract.suite.ts'
import type { Role, Session } from '../../src/adapters/auth/contract.ts'
import type { DatabaseHarness } from '../../src/adapters/database/contract.suite.ts'
import { type DatabaseAdapter, NotAllowed, type Profile } from '../../src/adapters/database/contract.ts'
import type { EmailHarness } from '../../src/adapters/email/contract.suite.ts'
import type { EmailAdapter, Message } from '../../src/adapters/email/contract.ts'
import type { LoggingHarness } from '../../src/adapters/logging/contract.suite.ts'
import type { LogEntry, LoggingAdapter } from '../../src/adapters/logging/contract.ts'
import { Unavailable } from '../../src/adapters/unavailable.ts'

const visit = (user: string | null) =>
  ({ request: new Request('https://x.test', user ? { headers: { user } } : {}) }) as APIContext

export function memoryAuth(): AuthHarness {
  return {
    adapter: {
      provider: 'memory',
      getSession: ({ request }) => {
        const userId = request.headers.get('user')
        if (userId === 'down') return Promise.reject(new Unavailable('Sign-in'))
        return Promise.resolve(userId ? { userId, getToken: () => Promise.resolve(`token:${userId}`) } : null)
      },
      findPeople: ({ request }, ids) =>
        request.headers.get('user') === 'down'
          ? Promise.reject(new Unavailable('Sign-in'))
          : Promise.resolve(new Map(ids.filter(id => id !== 'user_gone').map(id => [id, { name: id }]))),
      signInUrl: to => `/sign-in?to=${encodeURIComponent(/^\/(?![/\\])/.test(to) ? to : '/')}`,
    },
    signedOut: () => visit(null),
    signedIn: visit,
    unreachable: () => visit('down'),
  }
}

export function memoryDatabase(): DatabaseHarness {
  const people = new Map<string, Profile>()
  const connect = (up: boolean): DatabaseAdapter => {
    const as = async (session: Session, needs?: Role[]) => {
      if (!up) throw new Unavailable('The database')
      if ((await session.getToken()) !== `token:${session.userId}`) throw new NotAllowed('bad token')
      let me = people.get(session.userId)
      if (!me)
        people.set(session.userId, (me = { userId: session.userId, role: 'member', createdAt: new Date() }))
      if (needs && !needs.includes(me.role)) throw new NotAllowed(`needs ${needs.join(' or ')}`)
      return me
    }
    const keepOne = (userId: string) => {
      const supers = [...people.values()].filter(p => p.role === 'super_admin')
      if (supers.length === 1 && supers[0]?.userId === userId) throw new NotAllowed('the last super admin')
    }
    return {
      provider: 'memory',
      getProfile: async s => ({ ...(await as(s)) }),
      listProfiles: async s => {
        await as(s, ['admin', 'super_admin'])
        return [...people.values()]
      },
      setRole: async (s, userId, role) => {
        await as(s, ['super_admin'])
        if (role !== 'super_admin') keepOne(userId)
        const person = people.get(userId)
        if (person) person.role = role
      },
      removeProfile: async (s, userId) => {
        await as(s, ['super_admin'])
        keepOne(userId)
        people.delete(userId)
      },
    }
  }
  return {
    adapter: connect(true),
    unreachable: connect(false),
    session: userId => ({ userId, getToken: () => Promise.resolve(`token:${userId}`) }),
    badSession: userId => ({ userId, getToken: () => Promise.resolve('forged') }),
    seed: (userId, role) => {
      people.set(userId, { userId, role, createdAt: new Date() })
      return Promise.resolve()
    },
  }
}

export function memoryLogging(): LoggingHarness {
  let sent = ''
  const connect = (up: boolean): LoggingAdapter => {
    let waiting: LogEntry[] = []
    return {
      provider: 'memory',
      log: entry => void waiting.push(entry),
      flush: () => {
        const text = waiting
          .map(e => JSON.stringify({ ...e, error: e.error instanceof Error ? e.error.message : e.error }))
          .join('\n')
        waiting = []
        if (up)
          sent += text.replace(/sk_\w+|(?:Bearer\s+|token=|password=)[^\s&"]+|[\w.]+@[\w.]+/g, '[removed]')
        return Promise.resolve()
      },
    }
  }
  return { adapter: connect(true), broken: connect(false), sent: () => sent }
}

export function memoryEmail(): EmailHarness {
  const sent: Message[] = []
  const connect = (up: boolean): EmailAdapter => ({
    provider: 'memory',
    send: message => {
      const risky = [message.to, message.subject, message.replyTo ?? ''].some(v => /[\r\n]/.test(v))
      if (risky) return Promise.resolve({ sent: false, reason: 'invalid' })
      if (!up) return Promise.resolve({ sent: false, reason: 'failed' })
      sent.push(message)
      return Promise.resolve({ sent: true })
    },
  })
  return { adapter: connect(true), broken: connect(false), sent: () => sent }
}
