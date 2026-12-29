import { describe, expect, it } from 'vitest'
import type { EmailAdapter, Message } from './contract.ts'

export interface EmailHarness {
  adapter: EmailAdapter
  /** Messages that reached the provider. */
  sent: () => Message[]
  /** The same adapter with a service that always fails. Leave out only for `none`. */
  broken?: EmailAdapter
}

/** Every email provider must pass this. */
export function emailContract(name: string, make: () => EmailHarness): void {
  describe(`email contract: ${name}`, () => {
    const message: Message = {
      to: 'office@example.org',
      subject: 'A question',
      text: 'When are you open?\nThank you.',
      replyTo: 'visitor@example.org',
    }

    it('names its provider', () => expect(make().adapter.provider).toBe(name))

    if (name === 'none') {
      it('says that email is off and sends nothing', async () => {
        const h = make()
        await expect(h.adapter.send(message)).resolves.toEqual({ sent: false, reason: 'off' })
        expect(h.sent()).toEqual([])
      })
      return
    }

    it('sends one message, unchanged', async () => {
      const h = make()
      await expect(h.adapter.send(message)).resolves.toEqual({ sent: true })
      expect(h.sent()).toEqual([message])
    })

    it.each(['to', 'subject', 'replyTo'] as const)(
      'refuses a line break in %s, which could add recipients',
      async field => {
        const h = make()
        const bad = { ...message, [field]: `${message[field]}\r\nBcc: everyone@example.org` }
        await expect(h.adapter.send(bad)).resolves.toEqual({ sent: false, reason: 'invalid' })
        expect(h.sent()).toEqual([])
      },
    )

    it('reports a failure instead of throwing', async () => {
      const { broken } = make()
      if (!broken) throw new Error('the harness needs broken')
      await expect(broken.send(message)).resolves.toEqual({ sent: false, reason: 'failed' })
    })
  })
}
