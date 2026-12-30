import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: [
      {
        // Fast tests. They run in `npm run check`, in Foundations and in every site.
        test: {
          name: 'unit',
          // A provider keeps its test in its own folder, so adding one touches nothing else.
          include: ['tests/**/*.test.ts', 'src/adapters/**/*.test.ts', '.github/*.test.ts'],
          exclude: ['tests/**/*.builds.test.ts', '**/*.database.test.ts'],
          // It reads import.meta.env, which only exists in code that Vite has handled.
          server: { deps: { inline: ['@clerk/astro'] } },
        },
      },
      {
        // Tests that build whole sites in temporary folders. They run in Foundations' own CI.
        test: {
          name: 'builds',
          include: ['tests/**/*.builds.test.ts'],
          testTimeout: 180_000,
          hookTimeout: 180_000,
          maxWorkers: 2,
        },
      },
      {
        // Tests against a real Supabase, which they start themselves. They need Docker.
        test: {
          name: 'database',
          include: ['{tests,src/adapters}/**/*.database.test.ts'],
          testTimeout: 120_000,
          hookTimeout: 400_000,
          fileParallelism: false,
        },
      },
    ],
  },
})
