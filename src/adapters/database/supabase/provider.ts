import { envField } from 'astro/config'
import type { Provider } from '../../../core/config/providers.ts'

export default {
  env: {
    // Neither is a secret: the database decides what each person may do. So the build can check both.
    SUPABASE_URL: envField.string({ context: 'server', access: 'public', url: true }),
    // The other kind of key, sb_secret_, may do anything. This refuses it.
    SUPABASE_PUBLISHABLE_KEY: envField.string({
      context: 'server',
      access: 'public',
      startsWith: 'sb_publishable_',
    }),
  },
} satisfies Provider
