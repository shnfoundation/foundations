import { Unavailable } from '../../unavailable.ts'
import type { AuthAdapter } from '../contract.ts'

export default {
  provider: 'none',
  getSession: () => Promise.resolve(null),
  signInUrl: () => null,
  findPeople: () => Promise.reject(new Unavailable('Sign-in')),
} satisfies AuthAdapter
