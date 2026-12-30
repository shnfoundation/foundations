import { defineFeature } from '../../core/features.ts'

const file = (name: string) => new URL(name, import.meta.url)

export default defineFeature({
  name: 'pwa',
  needs: ['pwa'],
  pages: [
    { pattern: '/site.webmanifest', entrypoint: file('./manifest.ts') },
    { pattern: '/icons/[name].png', entrypoint: file('./icon.ts') },
    { pattern: '/worker.js', entrypoint: file('./worker-file.ts') },
    { pattern: '/offline', entrypoint: file('./offline.astro'), unlisted: true },
  ],
  everyPage: { head: file('./Head.astro'), end: file('./Install.astro') },
})
