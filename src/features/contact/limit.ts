import { limiter } from './receive.ts'

/** One count for the whole server. */
export const mayTry = limiter()
