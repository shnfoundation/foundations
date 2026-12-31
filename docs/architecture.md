# How Foundations is built

A site is static: every page is made ahead of time. A page runs on a server only when it has to know who is asking. With every switch off, no page does, and nothing is loaded for what is off.

## Where things are

| Folder               | What                                                                    | Whose                |
| -------------------- | ----------------------------------------------------------------------- | -------------------- |
| `site.config.ts`     | Name, address, menu, contact details, switches                          | Site                 |
| `src/site/`          | Colours, font, and additions to Astro in `astro.ts`                     | Site                 |
| `src/content/`       | Pages, posts, pictures and small words                                  | Site                 |
| `src/pages/`         | The addresses. Short files that call `src/core/ui/views/`               | Site                 |
| `src/core/config/`   | Checks the settings and keys, and lists the providers                   | Foundations          |
| `src/core/routes.ts` | Turns the settings into an Astro configuration                          | Foundations          |
| `src/core/ui/`       | Layout, components, page sections and styles                            | Foundations          |
| `src/adapters/`      | One folder for each kind of service, and in it one for each provider    | Foundations          |
| `supabase/`          | Database changes, their tests, and `setup.sql`, one file made from them | Foundations and site |
| `src/features/`      | Built-in features. Each is a folder with a `feature.ts`                 | Foundations          |

`foundations.json` is the exact list of what an upgrade may change.

## How a switch works

`site.config.ts` says `database: 'convex'`. While the site is built, `src/core/routes.ts` points the name `#database` at `src/adapters/database/convex/`. When it says `false`, `#database` is `src/adapters/database/none/`, which refuses every call. Code imports `#auth`, `#database`, `#logging` or `#email` and never a provider, so what is off is not in the build at all. A host's `SITE_SWITCHES` variable can lay other switches over the file for one deployed copy (`readSite` in `src/core/config/env.ts`). Only the build and `npm run status` read it; the GitHub scripts do not.

Three rules follow:

- **`Unavailable` is not "no".** A provider throws it when it cannot answer. A protected page then refuses.
- **The database decides who may do what.** It checks the person's token itself. A page that hides a button is not protection. The site holds no key that may do everything.
- **`session.getToken()`** gives a fresh token for each call. Do not keep it.

## Add a provider

A provider is a folder and one line. Say you add `convex` to `database`:

1. **Read the contract:** `src/adapters/database/contract.ts` is what it must do, and `contract.suite.ts` is how that is tested.
2. **Make `src/adapters/database/convex/`** with:
   - `index.ts`: the code that runs on the site. It exports the adapter as default, and its `provider` is the folder's name.
   - `provider.ts`: what it needs while the site is built, which is its keys and any Astro integrations.
   - `adapter.ts`: the work itself, as a function that is given its keys, so a test can run it.
   - `convex.test.ts`: runs the shared suite. Any name that ends in `.test.ts` is found.
3. **Add one line** in `src/core/config/providers.ts`:

   ```ts
   database: {
     supabase: () => import('../../adapters/database/supabase/provider.ts'),
     convex: () => import('../../adapters/database/convex/provider.ts'),
   },
   ```

4. Run `npm run check`.

The real ones are the best examples: `auth/clerk`, `database/supabase`, `logging/axiom` and `email/resend`.

Now `database: 'convex'` is allowed in `site.config.ts`, the build stops if a key is missing, and `npm run status` lists its keys. If it needs a package, that goes in `package.json`, which is the only other file it touches.

A sign-in provider also has an `AccountMenu.astro`, which the header shows.

### Example: Convex

This shows the shape. It is not part of Foundations and has not been run. Check it against [Convex's guide for Clerk](https://docs.convex.dev/auth/clerk).

`provider.ts` lists the keys. A missing one stops the build with its name.

```ts
import { envField } from 'astro/config'
import type { Provider } from '../../../core/config/providers.ts'

export default {
  env: { CONVEX_URL: envField.string({ context: 'server', access: 'secret', url: true }) },
} satisfies Provider
```

`adapter.ts` does the work. It is separate from `index.ts` because `astro:env/server` exists only inside Astro, and a test runs outside it.

```ts
import { ConvexHttpClient } from 'convex/browser'
import { ConvexError } from 'convex/values'
import type { Session } from '../../auth/contract.ts'
import { Unavailable } from '../../unavailable.ts'
import { type DatabaseAdapter, NotAllowed, type Profile } from '../contract.ts'
import { api } from './functions/_generated/api'

export function convexDatabase(url: string): DatabaseAdapter {
  /** Runs one call as this person, and turns Convex's errors into the site's own. */
  async function as<T>(session: Session, call: (client: ConvexHttpClient) => Promise<T>): Promise<T> {
    const token = await session.getToken()
    if (!token) throw new NotAllowed('Nobody is signed in')
    // A new client each time, so one person's token can never be used for another's call.
    const client = new ConvexHttpClient(url)
    client.setAuth(token)
    try {
      return await call(client)
    } catch (error) {
      if (error instanceof ConvexError && error.data === 'not allowed') throw new NotAllowed('Not allowed')
      throw new Unavailable('The database', { cause: error })
    }
  }
  const profile = (p: { userId: string; role: Profile['role']; createdAt: number }): Profile => ({
    ...p,
    createdAt: new Date(p.createdAt),
  })

  return {
    provider: 'convex',
    getProfile: s => as(s, async c => profile(await c.mutation(api.profiles.mine, {}))),
    listProfiles: s => as(s, async c => (await c.query(api.profiles.all, {})).map(profile)),
    setRole: (s, userId, role) =>
      as(s, async c => void (await c.mutation(api.profiles.setRole, { userId, role }))),
    removeProfile: (s, userId) => as(s, async c => void (await c.mutation(api.profiles.remove, { userId }))),
  }
}
```

`index.ts` joins the two. Read a key with `getSecret`. Importing it by name, as Astro's own guide shows, fails the type check in every site that has not turned this provider on. A missing key has already stopped the build.

```ts
import { getSecret } from 'astro:env/server'
import { convexDatabase } from './adapter.ts'

export default convexDatabase(getSecret('CONVEX_URL') ?? '')
```

`functions/profiles.ts` runs inside Convex. This is where access is decided: each function calls `ctx.auth.getUserIdentity()`, which checks the token, then looks up that person's role and throws `new ConvexError('not allowed')`. A Convex mutation is one transaction, so "never lose the last super admin" is a count and a write in the same function.

`convex.test.ts` proves it, against a test deployment. You write `test-help.ts`: `tokenFor` makes a token the test database accepts, and `emptyAndSeed` empties it and returns `seed`, which adds a profile without going through the adapter. `DatabaseHarness` in `contract.suite.ts` explains each part.

```ts
import { databaseContract } from '../contract.suite.ts'
import { convexDatabase } from './adapter.ts'
import { emptyAndSeed, tokenFor } from './test-help.ts'

databaseContract('convex', async () => ({
  adapter: convexDatabase(process.env.CONVEX_TEST_URL ?? ''),
  session: userId => ({ userId, getToken: () => tokenFor(userId) }),
  badSession: userId => ({ userId, getToken: () => Promise.resolve('not-a-real-token') }),
  unreachable: convexDatabase('http://127.0.0.1:9'),
  ...(await emptyAndSeed()),
}))
```

`tests/foundation/memory-adapters.ts` has a small version of every kind that passes its suite. Start there.

## Add a feature

A feature is a page, a form, a page section or several of these. It is one file:

```ts
import { defineFeature } from '../../core/features.ts'

export default defineFeature({
  name: 'donate',
  pages: [{ pattern: '/donate', entrypoint: new URL('./donate.astro', import.meta.url) }],
  menu: [{ label: 'Donate', href: '/donate/' }],
})
```

- **Built in:** `src/features/<name>/feature.ts`. It is found by its folder. `needs: ['email']` leaves it out while email is off.
- **From a package, or only for one site:** add it to `features` in `src/site/astro.ts`. To remove it, take that line out.

`src/core/features.ts` lists everything a feature can have. A page with a `role` needs sign-in and a database, and the build stops without them. `src/middleware.ts` checks the role on every visit. An endpoint has no such check, so it checks who is asking itself. `unlisted: true` keeps a page out of the sitemap, and `everyPage` adds something small to every page.

## Add a React component to a page

React is ready but sends nothing until a page uses it. Use it for something that changes while people use it. For everything else use an `.astro` file, which sends no script.

1. Put the component in `src/site/`, such as `src/site/Counter.tsx`:

   ```tsx
   import { useState } from 'react'

   export default function Counter({ label }: { label: string }) {
     const [count, setCount] = useState(0)
     return (
       <button type="button" onClick={() => setCount(count + 1)}>
         {label}: {count}
       </button>
     )
   }
   ```

2. Wrap it, in `src/site/CounterSection.astro`. `client:visible` loads the script only when someone scrolls to it.

   ```astro
   ---
   import Counter from './Counter.tsx'
   interface Props {
     label: string
   }
   const { label } = Astro.props
   ---

   <Counter client:visible label={label} />
   ```

3. Give it a name that pages can use. In `src/site/astro.ts`, add `features` to what is already inside `extendSite({ })`:

   ```ts
   import { defineFeature } from '../core/features.ts'
   import { extendSite } from '../core/routes.ts'

   export default extendSite({
     features: [
       defineFeature({
         name: 'counter',
         sections: [
           {
             name: 'Counter',
             description: 'A button that counts how often it is pressed.',
             entrypoint: new URL('./CounterSection.astro', import.meta.url),
           },
         ],
       }),
     ],
   })
   ```

4. Use it in any page in `src/content/pages/`: `<Counter label="Pressed" />`. [Build pages](guides/build-pages.md) shows how to make one.

The first React component on a page adds React itself, about 65 KB compressed. The page test allows a page with a component 100 KB of scripts, and any other page 10 KB.

## Staging and releases

`main` is the test site and `production` is the real one. `src/core/config/env.ts` works out which is being built from what Netlify says. Only production is open to search engines, and every other one shows a label. Every build writes `version.json` with its commit, so the Release action can see what an address is really showing. See [Test and release](guides/test-and-release.md).

## Sign-in and roles

Clerk says who someone is. Supabase checks Clerk's token itself, and holds one row for each person with their ID and role. No name or email address is copied, so the staff page asks Clerk for them. The first visit makes the row, always as a member. Only `set_role` changes a role, only a super admin may call it, and it never removes the last one.

With sign-in on, every page loads Clerk's script. A page with a role is never stored by a browser or by an installed copy.

## An installed copy

`src/features/pwa/worker.js` runs on the visitor's device. It asks the network first, so a release shows on the next visit, and keeps only pages that were built ahead of time: every answer from the server carries `x-request-id`, and those are never kept. On each visit it reads `version.json`. When that no longer says `pwa`, the worker removes itself and everything it saved, so nothing has to stay in the build.

## Database changes

`supabase/migrations/` is the only place for them. Foundations' own are named `<date>_foundations_<name>.sql`. `scripts/migrate.ts` is the check on a pull request: it applies everything to an empty database, runs the tests in `supabase/tests/`, and refuses an edit to a change that was applied, or the loss of something the live site names. `scripts/release.ts` applies changes to the real database before it publishes. An undo leaves the database alone, which is safe only because changes add and do not remove.

## Make a version of Foundations

Once, before the first: in GitHub's **Settings**, **Secrets and variables**, **Actions**, add a variable named `SITE_URL` with the `.netlify.app` address of Foundations' own Netlify project. `site.config.ts` keeps `https://example.org`, because every new site starts as a copy of it.

1. In `CHANGELOG.md`, move the lines under **Unreleased** to a heading with the new version, and leave **Unreleased** empty for what comes next. Put the same version in `foundations.json` and `package.json`.
2. Merge it, then release it, so `production` has the workflows that sites call.
3. Make the tag, such as `v1.1.0`, on that commit. Sites find versions by their tags.

A file taken out of `foundations.json` is no longer updated. A new kind of core file must be added to it.
