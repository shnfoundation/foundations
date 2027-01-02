---
pr: 15
title: The site now describes Foundations, and new copies still get a sample
url: https://github.com/shnfoundation/foundations/pull/15
merged: 2026-12-30
commit: ed1ca2ce1e2dd48c4bc6e7bd587212d441de0de7
steps: none
agent_minutes: not recorded
person_minutes: not recorded
time_basis: not recorded
---

# The site now describes Foundations, and new copies still get a sample

## In short

The Foundations website now tells people what Foundations is, with new Features and Get started pages. Someone who makes a copy still gets a sample organization when they run setup, and setup does not write over words they have changed.

## Why we did it

The site at `foundations.shninc.dev` was showing a made-up organization, so a visitor could not learn what Foundations is. Replacing it raised a second problem: every new copy would then start with pages about us.

## How it was built

The useful idea is how to replace files safely when some may hold someone's own work.

1. **Move the sample aside.** The sample organization's pages, posts, pictures and settings went to `src/site/sample/`, and the real pages took their place.
2. **List everything the swap would touch.** That is the settings file, the pages about Foundations, and any file the sample would land on.

From [`scripts/setup-site.ts`](https://github.com/shnfoundation/foundations/blob/ed1ca2ce1e2dd48c4bc6e7bd587212d441de0de7/scripts/setup-site.ts#L57-L63):

```ts
  const touched = [
    ...new Set(['site.config.ts', ...ABOUT_FOUNDATIONS.map(f => `src/content/${f}`), ...incoming]),
  ].filter(file => existsSync(at(file)))
  if (!asShipped(touched)) {
    console.log(`Your words were kept. The sample organization is in ${sample}, if you want to look.`)
    return
  }
```

3. **Ask whether each file is still as shipped.** Setup fetches Foundations from GitHub and looks for each file's exact contents in its history. If it cannot fetch, it stops and changes nothing.

From [`scripts/setup-site.ts`](https://github.com/shnfoundation/foundations/blob/ed1ca2ce1e2dd48c4bc6e7bd587212d441de0de7/scripts/setup-site.ts#L43-L48):

```ts
  return files.every(file => {
    const now = run('git', ['hash-object', file], site).trim()
    return run('git', ['log', '--format=', '--raw', '--no-abbrev', 'FETCH_HEAD', '--', file], site).includes(
      ` ${now} `,
    )
  })
```

4. **Do all of it or nothing.** One changed file, saved in Git or not, keeps every word. Pages and posts the owner added stay either way.
5. **Test the ways it could go wrong.** Tests cover a changed contact email, a new name, an edited page and post, an added post or page, an emptied folder and a failed fetch.

The same change lets the opening picture stand on its own, with no card around it, on every site.

## Decisions

- **The sample stays in this repository, and setup restores it.** Turned down: giving every new copy our pages for good, and keeping the Foundations site in a separate repository. Why: a new site should not be about us. Why not a separate repository was not recorded.
- **Compare with what was shipped.** Why: a saved change is still the owner's change, even though Git could bring the old file back.
- **Features that did not exist yet are marked as coming.** They were sign-in, the database, the contact form, error reports and phone install.

## What went wrong

The first version decided a copy was untouched by looking for the default name, address and one phrase on the home page. An automatic review showed that an owner's saved contact email was then replaced with the sample's. It could also delete pages or swap only half of them. The fix checks every file the swap would remove or overwrite.

## Try it yourself

In a copy of this repository at this change, run the setup tests:

```bash
npx vitest run tests/agents/setup.builds.test.ts
```

They build throwaway copies and should all pass.

## For developers

- [Pull request 15](https://github.com/shnfoundation/foundations/pull/15)
- **Time:** not measured.
- [`scripts/setup-site.ts`](https://github.com/shnfoundation/foundations/blob/ed1ca2ce1e2dd48c4bc6e7bd587212d441de0de7/scripts/setup-site.ts) does the swap, and [`tests/agents/setup.builds.test.ts`](https://github.com/shnfoundation/foundations/blob/ed1ca2ce1e2dd48c4bc6e7bd587212d441de0de7/tests/agents/setup.builds.test.ts) covers it. Setup now needs to be online.
- The Features and Get started pages were not in the plan.
- **Still open when it merged:** the Deploy to Netlify button had not been tried from start to finish.

## Video idea

- **Worth a video:** yes
- **The one idea:** before you overwrite a file, prove nobody has changed it
- **Opening:** you run a setup step and your own contact details are gone
- **Show:** the new Features page, setup swapping in the sample, and setup keeping an edited file
- **Facts it may use:** only from this entry
