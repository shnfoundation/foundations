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
          exclude: ['tests/**/*.builds.test.ts'],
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
    ],
  },
})
