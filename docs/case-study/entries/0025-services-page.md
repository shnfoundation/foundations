---
pr: 25
title: A Services page that new sites do not inherit
url: https://github.com/shnfoundation/foundations/pull/25
merged: 2027-01-01
commit: d2fb1a9993136b82358e1e32abcf891f133bef56
steps: none
agent_minutes: 90
person_minutes: not recorded
time_basis: estimated
---

# A Services page that new sites do not inherit

## In short

The Foundations website has a Services page that says what paid help SHN Inc. offers and how to ask. Setup removes it from a new site, together with the links to it. When it merged, its words and its email address were still placeholders.

## Why we did it

Someone who needs help installing Foundations had nowhere to learn what is offered for pay. The page is about SHN Inc., though, so a nonprofit starting its own site from Foundations must not end up advertising it.

## How it was built

The useful idea is a link that shows only while its page exists.

1. **Write the brief, then the page.** The page uses sections that already existed. It lists setup, on-site work and custom fixes, and gives no figures.
2. **Let setup remove the page.** It is removed if it still names SHN Inc. A page the owner has rewritten so that it no longer does is theirs, and stays.

From [`scripts/setup-site.ts`](https://github.com/shnfoundation/foundations/blob/d2fb1a9993136b82358e1e32abcf891f133bef56/scripts/setup-site.ts#L91-L95):

```ts
  // One the owner has rewritten is theirs, and stays.
  for (const file of LEGAL.filter(f => existsSync(at(f)) && asShipped([f]))) rmSync(at(file))
  // What SHN Inc. sells goes too. A page rewritten so that it no longer names SHN Inc. is the owner's.
  const offer = at('src/content/pages/services.mdx')
  if (existsSync(offer) && readFileSync(offer, 'utf8').includes('SHN Inc.')) rmSync(offer)
```

3. **Hide the links when the site is built.** Setup keeps files the owner has changed exactly as they are, so it cannot edit a link out of them. A menu item or call to action can instead name a page with `ifPage`.

From [`src/core/ui/lib/content.ts`](https://github.com/shnfoundation/foundations/blob/d2fb1a9993136b82358e1e32abcf891f133bef56/src/core/ui/lib/content.ts#L42-L49):

```ts
/** The menu, without the items whose page is not here. */
export async function getMenu() {
  const items = [...site.menu, ...featureMenu]
  const shown = await Promise.all(
    items.map(async item => !item.ifPage || Boolean(await getPage(item.ifPage))),
  )
  return items.filter((_, i) => shown[i])
}
```

4. **Test both kinds of owner.** One test keeps other words and checks that no link to the page is built. Another rewrites the page and checks that it and its links remain.

## Decisions

- **Hiding is a small `ifPage` option on the menu and the call to action.** Turned down: a new section. Why: the reason was not recorded.
- **The price is "ask us".** Turned down: not recorded. The brief rules out figures and says the price is known before work starts.
- **Tests check the page's shape and rules, not its sentences.** Why: the words are placeholders and may change.

## What went wrong

Setup keeps an owner's changed files as they are, so a removed page could leave links behind. Hiding them at build time solved it.

The pull request carried a "Do not merge" warning because the words still needed approval and the address read `EMAIL ADDRESS TO COME`. It was merged with both still open. Why it was merged then was not recorded.

## Try it yourself

In a copy of this repository, run `npm run dev`, then move `src/content/pages/services.mdx` somewhere else. "Services" leaves the menu, with no edit to `site.config.ts`. Put the file back when you are done.

## For developers

- [Pull request 25](https://github.com/shnfoundation/foundations/pull/25)
- **Time:** about 1.5 hours for the brief and the build, estimated. The Build notes do not say whose time, so it is recorded as agent time.
- The brief is [`docs/devrelay/2026-12-31-foundations-services-page-brief.md`](https://github.com/shnfoundation/foundations/blob/d2fb1a9993136b82358e1e32abcf891f133bef56/docs/devrelay/2026-12-31-foundations-services-page-brief.md).
- `tests/agents/setup.builds.test.ts` and `tests/agents/services.builds.test.ts` cover it.
- **Still open when it merged:** the real email address, who replies, a content design review and approval of the words, a lawyer's or accountant's review, a team member's read and a test request.

## Video idea

- **Worth a video:** yes
- **The one idea:** a link should disappear with its page
- **Opening:** you start your own site from a template and its menu still sells someone else's services
- **Show:** the menu with "Services", the page removed, and the menu without it
- **Facts it may use:** only from this entry
