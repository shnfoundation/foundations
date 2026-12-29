import type { LoggingAdapter } from '../contract.ts'

export default {
  provider: 'none',
  log: () => undefined,
  flush: () => Promise.resolve(),
} satisfies LoggingAdapter
