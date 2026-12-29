import type { EmailAdapter } from '../contract.ts'

export default {
  provider: 'none',
  send: () => Promise.resolve({ sent: false, reason: 'off' } as const),
} satisfies EmailAdapter
