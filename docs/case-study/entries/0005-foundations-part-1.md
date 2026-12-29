---
pr: 5
title: A website anyone can launch, with extras that cost nothing until they are on
url: https://github.com/shnfoundation/foundations/pull/5
merged: 2026-12-29
commit: 7c6068786f8d0afadb6e552cb271c873f01db5fa
steps: part 1, steps 1 to 23 (16 finished when it merged)
agent_minutes: 83
person_minutes: 20
time_basis: mixed
---

# A website anyone can launch, with extras that cost nothing until they are on

## In short

Foundations can now make a complete website: pages, a blog, light and dark themes, and guides for the people who run it. It works with no database, no accounts and no secret keys. A small organization can start with a simple site and turn on extras later.

## Why we did it

The template before this one built most pages again for each visit, and a site made from it had no way to receive later fixes. Small organizations rarely have someone to look after that. They need a site that is quick, cheap to keep online, and able to take updates without losing their own words and colors.

## How it was built

The most useful idea here is how an extra can be "off" and cost nothing.

1. **Write the switches down in one file.** An owner changes one word to turn something on.

From [`site.config.ts`](https://github.com/shnfoundation/foundations/blob/7c6068786f8d0afadb6e552cb271c873f01db5fa/site.config.ts#L30-L36):

```ts
  // Extras. Each is off, and costs nothing until you turn it on.
  auth: false,
  database: false,
  logging: false,
  email: false,
  pwa: false,
})
```

2. **Agree on what each extra must do.** A short contract lists what any sign-in, database, error report or email service must offer. The rest of the site only knows the contract.
3. **Write the "off" version first.** It keeps the contract and does nothing. Here, nobody is ever signed in, and there is nowhere to sign in.

From [`src/adapters/auth/none/index.ts`](https://github.com/shnfoundation/foundations/blob/7c6068786f8d0afadb6e552cb271c873f01db5fa/src/adapters/auth/none/index.ts#L1-L7):

```ts
import type { AuthAdapter } from '../contract.ts'

export default {
  provider: 'none',
  getSession: () => Promise.resolve(null),
  signInUrl: () => null,
} satisfies AuthAdapter
```

4. **Choose the version while the site is being built.** The rest of the code asks for `#auth`. This is where that name is pointed at one folder. Notice that the other folders are never mentioned, so their code cannot end up in the site.

From [`src/core/routes.ts`](https://github.com/shnfoundation/foundations/blob/7c6068786f8d0afadb6e552cb271c873f01db5fa/src/core/routes.ts#L195-L199):

```ts
        // The heart of the switches: `#auth` is one provider's folder, so the others are never in the build.
        alias: adapterKinds.flatMap(kind => [
          { find: new RegExp(`^#${kind}$`), replacement: `${folder(kind)}/index.ts` },
          { find: new RegExp(`^#${kind}/`), replacement: `${folder(kind)}/` },
        ]),
```

5. **Test it by looking for what should not be there.** A test adds a made-up email service with a marker word in it. With the switch on, the word is in the finished site. With it off, the word is gone.

The same script measured the old template and the new site. The home page's styles went from 30.0 KB to 6.0 KB, and the About page's scripts from 65.4 KB to 0.6 KB, both compressed. The full numbers are in `before.md` and `after.md`.

## Decisions

- **An extra is chosen when the site is built.** Turned down: loading every service and picking one on each visit. Why: an extra that is off then adds nothing to the site.
- **A site calls shared automatic jobs in Foundations.** Turned down: giving each site its own full copy. Why: a fix reaches every site without anyone editing those files.
- **New packages are tested in a job that can only read.** Turned down: one job that both tests and saves. Why: a harmful package could otherwise change the repository.
- **Most pages may send 10 KB of scripts, and a page with a React component 100 KB.** Turned down: one limit for all. Why: the first React component on a page brings React with it, about 65 KB.
- **One pull request for all five parts.** Turned down: one for each, as planned. Why: the parts were built together.

## What went wrong

- **A check that could be fooled.** Content changes are refused when they hold code. The first version looked for code with text patterns, and a review showed ways around them. It now reads content with the same parser the site uses.
- **Test sites that mixed.** Two test sites shared a cache, so a page from one turned up in the other. Each now has its own.
- **A lock that was only a label.** A page could say it was for staff only, but nothing checked that when someone visited. No site was affected, because no real sign-in service existed yet. A test with a real server showed the problem, and every visit is now checked.
- **An upgrade that reached too far.** An upgrade could still change a file after Foundations had handed it over to the site. The review found it, and a test now covers it.
- **An update job that could overwrite a person's work, and a blank start that erased contact details.** A review before the pull request found both.

One question is still open: the old template had 35 failing tests of 612 when measured, and the plan says 28 of 547. The reason is not known.

## Try it yourself

In a copy of this repository with Node 22.23.4 or newer:

```bash
npm ci
npm run build
npm run status
```

You should get a finished site in `dist/`, with no key asked for, and a list that shows every extra as off. Now misspell a switch in `site.config.ts`, such as `email: 'pigeon'`, and build again. The build stops and names the setting.

## For developers

- [Pull request 5](https://github.com/shnfoundation/foundations/pull/5) and [issue 1](https://github.com/shnfoundation/foundations/issues/1)
- [`docs/architecture.md`](https://github.com/shnfoundation/foundations/blob/7c6068786f8d0afadb6e552cb271c873f01db5fa/docs/architecture.md) explains the switches, and how to add a provider or a feature.
- `tests/foundation/switches.builds.test.ts` builds whole sites with different switches. `src/adapters/*/contract.suite.ts` holds the tests every provider must pass.
- **Time:** 83 minutes of agent time, measured from the timestamps of the session that built it: from its start at 19:01 UTC to the merge at 20:36, less 11 minutes waiting between turns. Helpers that ran side by side are not counted twice, and one command that took 10 minutes is counted. The two spec commits made before that session are not counted. People's time was about 20 minutes, estimated afterwards and confirmed by the person. It does not count planning.
- **Still open when it merged:** releases to a real address, a trial site online, the automatic updates on GitHub, and a rule that makes the checks required.

## Video idea

- **Worth a video:** yes
- **The one idea:** an extra that is off should not be in your website at all
- **Opening:** your simple website is slow because of features you never use
- **Show:** the list of switches, the marker word appearing and disappearing, and the before and after sizes
- **Facts it may use:** only from this entry
