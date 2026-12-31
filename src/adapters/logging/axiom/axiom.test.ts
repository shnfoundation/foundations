import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Unavailable } from '../../unavailable.ts'
import { loggingContract } from '../contract.suite.ts'
import { axiomLogging, scrub } from './adapter.ts'

const keys = { token: 'xaat-stub', dataset: 'site' }
const answer = (body: object, status = 200) => Promise.resolve(Response.json(body, { status }))
const recorder = () => {
  const bodies: string[] = []
  const send: typeof fetch = (_url, init) => {
    bodies.push(String(init?.body))
    return answer({ ingested: 1, failed: 0 })
  }
  return { bodies, send }
}

let written: string[]
beforeEach(() => {
  written = []
  vi.spyOn(console, 'error').mockImplementation((...parts) => void written.push(parts.join(' ')))
})
afterEach(() => vi.restoreAllMocks())

loggingContract('axiom', () => {
  const { bodies, send } = recorder()
  return {
    adapter: axiomLogging(keys, send),
    sent: () => bodies.join('\n'),
    broken: axiomLogging(keys, () => Promise.reject(new Error('no network'))),
  }
})

describe('axiom', () => {
  it.each([
    ['cannot be reached', () => Promise.reject(new Error('no network'))],
    ['says no', () => answer({}, 403)],
    ['drops an entry', () => answer({ ingested: 0, failed: 1 })],
  ])('writes to the console when the service %s', async (_what, send) => {
    const log = axiomLogging(keys, send)
    log.log({ level: 'error', message: 'for person@example.org', requestId: 'req-9' })
    await log.flush()
    expect(written.join('\n')).toContain('req-9')
    expect(written.join('\n')).not.toContain('person@example.org')
  })

  it('keeps what caused an error', async () => {
    const { bodies, send } = recorder()
    const log = axiomLogging(keys, send)
    const error = new Unavailable('The database', { cause: { code: 'PGRST202', message: 'no function' } })
    log.log({ level: 'error', message: 'x', error })
    await log.flush()
    expect(bodies[0]).toContain('PGRST202: no function')
  })

  it('waits for entries that another visit is already sending', async () => {
    let arrive: () => void = () => undefined
    const log = axiomLogging(keys, () => new Promise(done => (arrive = () => done(Response.json({})))))
    log.log({ level: 'info', message: 'one' })
    void log.flush()
    let ended = false
    const second = log.flush().then(() => (ended = true))
    await new Promise(done => setTimeout(done, 5))
    expect(ended).toBe(false)
    arrive()
    await second
  })

  it.each([
    ['postgres://postgres:s3cretword@db.example.org/x', 's3cretword'],
    ['{"access_token":"abcd1234efgh"}', 'abcd1234efgh'],
    ['?email=a.person%40example.org', 'person%40'],
    [`re_${'A'.repeat(20)}`, 'AAAA'],
    ['Cookie: __session=abc123', 'abc123'],
  ])('cleans %s', (text, secret) => {
    expect(scrub(text)).not.toContain(secret)
  })
  // A visitor chooses the address, and cleaning it must not keep the server busy.
  it.each(['token', 'a', 'a.', 'eyJ-', 'secret_', '//a:', 'token=', 'a@a.', 'sk-', 'bearer '])(
    'cleans a long address made of "%s" quickly',
    part => {
      const started = performance.now()
      scrub(`/${part.repeat(8000 / part.length)}`)
      expect(performance.now() - started).toBeLessThan(200)
    },
  )
  it('leaves ordinary words alone', () => {
    expect(scrub('The page /contact failed after 12 ms')).toBe('The page /contact failed after 12 ms')
  })
})
