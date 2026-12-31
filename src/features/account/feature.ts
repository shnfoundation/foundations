import { defineFeature } from '../../core/features.ts'

export default defineFeature({
  name: 'account',
  needs: ['auth', 'database'],
  pages: [{ pattern: '/account', entrypoint: new URL('./account.astro', import.meta.url), role: 'member' }],
})
