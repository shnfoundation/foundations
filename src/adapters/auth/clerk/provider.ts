import clerk from '@clerk/astro'
import type { AstroIntegration } from 'astro'
import { envField } from 'astro/config'
import type { Provider } from '../../../core/config/providers.ts'

/** Plain pages that hold Clerk's own forms. They are built ahead of time, like the rest of the site. */
const signInPages: AstroIntegration = {
  name: 'foundations-sign-in',
  hooks: {
    'astro:config:setup': ({ injectRoute }) => {
      for (const page of ['sign-in', 'sign-up'])
        injectRoute({
          pattern: `/${page}`,
          entrypoint: new URL(`./${page}.astro`, import.meta.url),
          prerender: true,
        })
    },
  },
}

export default {
  env: {
    PUBLIC_CLERK_PUBLISHABLE_KEY: envField.string({
      context: 'client',
      access: 'public',
      startsWith: 'pk_',
    }),
    CLERK_SECRET_KEY: envField.string({ context: 'server', access: 'secret' }),
    CLERK_JWT_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
  },
  // Clerk's own list of keys makes every key optional, which would hide a missing one.
  integrations: () => [
    clerk({ signInUrl: '/sign-in/', signUpUrl: '/sign-up/', enableEnvSchema: false }),
    signInPages,
  ],
} satisfies Provider
