import type { AuthAdapter } from '../contract.ts'

export default {
  provider: 'none',
  getSession: () => Promise.resolve(null),
  signInUrl: () => null,
} satisfies AuthAdapter
