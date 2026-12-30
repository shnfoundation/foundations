import { beforeEach, vi } from 'vitest'
import { emailContract } from '../contract.suite.ts'
import type { Message } from '../contract.ts'
import { resendEmail } from './adapter.ts'

const keys = { key: 're_stub', from: 'site@example.org' }
beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => undefined))

emailContract('resend', () => {
  const sent: Message[] = []
  return {
    adapter: resendEmail(keys, (_url, init) => {
      const { to, subject, text, reply_to } = JSON.parse(String(init?.body)) as Message & { reply_to: string }
      sent.push({ to, subject, text, replyTo: reply_to })
      return Promise.resolve(Response.json({ id: '1' }))
    }),
    sent: () => sent,
    broken: resendEmail(keys, () => Promise.resolve(Response.json({}, { status: 500 }))),
  }
})
