import { Unavailable } from '../../unavailable.ts'
import type { DatabaseAdapter } from '../contract.ts'

const off = () => Promise.reject(new Unavailable('The database'))

export default {
  provider: 'none',
  getProfile: off,
  listProfiles: off,
  setRole: off,
  removeProfile: off,
} satisfies DatabaseAdapter
