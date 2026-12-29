import { describe, expect, it } from 'vitest'
import type { LoggingAdapter } from './contract.ts'

export interface LoggingHarness {
  adapter: LoggingAdapter
  /** Everything that left the site so far, as text. */
  sent: () => string
  /** The same adapter with a service that always fails. Leave out only for `none`. */
  broken?: LoggingAdapter
}

/** Every logging provider must pass this. */
export function loggingContract(name: string, make: () => LoggingHarness): void {
  describe(`logging contract: ${name}`, () => {
    const failure = {
      level: 'error',
      message: 'The page failed',
      error: new Error('the printer is on fire'),
      requestId: 'req-123',
      method: 'POST',
      path: '/contact',
      status: 500,
      durationMs: 12,
    } as const

    it('names its provider', () => expect(make().adapter.provider).toBe(name))

    if (name === 'none') {
      it('sends nothing', async () => {
        const h = make()
        h.adapter.log(failure)
        await h.adapter.flush()
        expect(h.sent()).toBe('')
      })
      return
    }

    it('keeps what is needed to trace an error', async () => {
      const h = make()
      h.adapter.log(failure)
      await h.adapter.flush()
      for (const part of [
        'The page failed',
        'the printer is on fire',
        'req-123',
        'POST',
        '/contact',
        '500',
        '12',
      ])
        expect(h.sent()).toContain(part)
    })

    it('removes keys, passwords and email addresses', async () => {
      const h = make()
      // Put together here so that no scanner takes them for real keys.
      const secrets = [
        `sk_${'live'}_abcdefghijklmnop1234`,
        'hunter2-hunter2',
        'person@example.org',
        `eyJhbGciOi.${'a'.repeat(30)}.sig`,
      ]
      h.adapter.log({
        level: 'error',
        message: `failed for ${secrets[2]} with key ${secrets[0]}`,
        error: new Error(`password=${secrets[1]} Authorization: Bearer ${secrets[3]}`),
        path: `/reset?token=${secrets[1]}&email=${secrets[2]}`,
      })
      await h.adapter.flush()
      expect(h.sent()).toContain('failed for')
      for (const secret of secrets) expect(h.sent()).not.toContain(secret)
    })

    it('sends each entry once', async () => {
      const h = make()
      h.adapter.log({ level: 'info', message: 'only once' })
      await h.adapter.flush()
      await h.adapter.flush()
      expect(h.sent().split('only once')).toHaveLength(2)
    })

    it('never breaks a page when the service is down', async () => {
      const { broken } = make()
      if (!broken) throw new Error('the harness needs broken')
      expect(() => broken.log(failure)).not.toThrow()
      await expect(broken.flush()).resolves.toBeUndefined()
    })
  })
}
