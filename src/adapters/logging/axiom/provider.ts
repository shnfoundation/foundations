import { envField } from 'astro/config'
import type { Provider } from '../../../core/config/providers.ts'

export default {
  env: {
    AXIOM_TOKEN: envField.string({ context: 'server', access: 'secret' }),
    AXIOM_DATASET: envField.string({ context: 'server', access: 'secret' }),
    AXIOM_URL: envField.string({ context: 'server', access: 'secret', url: true, optional: true }),
  },
} satisfies Provider
