import type { EmailAdapter } from '../contract.ts'

const PATIENCE = 8000

export function resendEmail(
  { key, from }: { key: string; from: string },
  send: typeof fetch = fetch,
): EmailAdapter {
  return {
    provider: 'resend',
    send: async ({ to, subject, text, replyTo }) => {
      // A line break here could add recipients or change the message.
      if ([to, subject, replyTo ?? ''].some(v => /[\r\n]/.test(v))) return { sent: false, reason: 'invalid' }
      try {
        const { ok, status } = await send('https://api.resend.com/emails', {
          method: 'POST',
          headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
          body: JSON.stringify({ from, to, subject, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
          signal: AbortSignal.timeout(PATIENCE),
        })
        if (ok) return { sent: true }
        // Only the number: the answer can repeat the message.
        console.error(`Resend answered ${status}`)
      } catch (error) {
        console.error(`Resend could not be reached: ${error instanceof Error ? error.name : 'unknown'}`)
      }
      return { sent: false, reason: 'failed' }
    },
  }
}
