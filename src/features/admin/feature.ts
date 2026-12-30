import { defineFeature } from '../../core/features.ts'

export default defineFeature({
  name: 'admin',
  // `admin` needs sign-in and a database, and site.config.ts is refused without them.
  needs: ['admin'],
  pages: [{ pattern: '/admin', entrypoint: new URL('./admin.astro', import.meta.url), role: 'admin' }],
  endpoints: [{ pattern: '/api/people', entrypoint: new URL('./people.ts', import.meta.url) }],
})
