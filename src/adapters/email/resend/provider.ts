import { envField } from 'astro/config'
import type { Provider } from '../../../core/config/providers.ts'

export default {
  env: {
    RESEND_API_KEY: envField.string({ context: 'server', access: 'secret' }),
    EMAIL_FROM: envField.string({ context: 'server', access: 'secret', includes: '@' }),
  },
} satisfies Provider
