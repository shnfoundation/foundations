---
pr: 21
title: A privacy policy and terms of service
url: https://github.com/shnfoundation/foundations/pull/21
merged: 2026-12-31
commit: a52fa977621b688c36f263a7cec849de128cca4a
steps: none
agent_minutes: not recorded
person_minutes: not recorded
time_basis: not recorded
---

# A privacy policy and terms of service

## In short

Foundations' website now has a privacy policy and terms of service, linked at the foot of each page and under the sign-in forms. Setting up a new copy of Foundations removes them, so no one else publishes promises that are not theirs.

## Why we did it

People can make accounts on the site, so it should say what it collects and what the rules are. The text is a first version written for this site, with no outside template, and it has **not had a legal review**.

## How it was built

1. **Write what the site really does.** The text describes the code and the live site. The live sign-in options and cookies were read from the running site, because its switches are not in the code.
2. **Link only to pages that exist.** The footer and the line under the sign-in forms ask for the two pages and show whatever is there. Notice that a page already in the menu is not listed twice.

From [`src/core/ui/components/SiteFooter.astro`](https://github.com/shnfoundation/foundations/blob/a52fa977621b688c36f263a7cec849de128cca4a/src/core/ui/components/SiteFooter.astro#L6-L12):

```astro
const { email, phone } = site.contact
const menu = [...site.menu, ...featureMenu]
// A privacy policy or terms that the menu does not already name.
const legal = (await getLegalPages())
  .map(page => ({ label: page.data.title, href: address(page) }))
  .filter(link => !menu.some(item => item.href.replace(/\/?$/, '/') === link.href))
const links = [...menu, ...legal]
```

3. **Take the pages out of new copies.** Setup removes them even when it keeps the owner's other words. A page the owner has rewritten stays.

From [`scripts/setup-site.ts`](https://github.com/shnfoundation/foundations/blob/a52fa977621b688c36f263a7cec849de128cca4a/scripts/setup-site.ts#L88-L92):

```ts
  // Foundations' own pages are about Foundations. A new site starts from the sample instead.
  const sample = 'src/site/sample'
  if (existsSync(at(sample))) swapInSample(sample)
  // One the owner has rewritten is theirs, and stays.
  for (const file of LEGAL.filter(f => existsSync(at(f)) && asShipped([f]))) rmSync(at(file))
```

4. **Test both sides.** One test checks the links, and another checks that setup removes Foundations' pages and keeps a rewritten one.

## Decisions

- **Unknown answers are left out.** Turned down: publishing marked blanks. Why: so the pages could go up now. The full legal name, a private contact address, a minimum age, how long data is kept and the governing law are still to add.
- **Questions go through GitHub issues.** Why: it is the one channel the site already publishes.
- **Upgrades do not add legal pages to existing sites.** They do not touch content, so each owner writes their own.

## What went wrong

The first draft showed the missing answers as marked blanks. They were taken out before the merge. The hard part was saying only what really happens.

## Try it yourself

In a copy of this repository, after `npm ci`, run `npm run dev` and look at the foot of the home page. Then rename `src/content/pages/terms.mdx` for a moment: the terms link should no longer be listed.

## For developers

- [Pull request 21](https://github.com/shnfoundation/foundations/pull/21)
- **Time:** the notes say "Under an hour, estimated", so no number of minutes is recorded.
- [`src/content/pages/privacy.mdx`](https://github.com/shnfoundation/foundations/blob/a52fa977621b688c36f263a7cec849de128cca4a/src/content/pages/privacy.mdx), [`src/content/pages/terms.mdx`](https://github.com/shnfoundation/foundations/blob/a52fa977621b688c36f263a7cec849de128cca4a/src/content/pages/terms.mdx) and [`src/core/ui/components/LegalNote.astro`](https://github.com/shnfoundation/foundations/blob/a52fa977621b688c36f263a7cec849de128cca4a/src/core/ui/components/LegalNote.astro).
- Tests: `tests/agents/setup.builds.test.ts`, `tests/extras/every-switch.builds.test.ts` and `tests/ui/shell.spec.ts`. The check that nothing from an extra that is off reaches the site now skips the privacy page, which names the services in words. The sign-in line was checked in the built pages, not inside a live Clerk form.
- **Still to confirm when it merged:** whether Axiom is on for the live site, and that the contact form stays off, since turning email on needs a policy update.

## Video idea

- **Worth a video:** not on its own
- **The one idea:** a template should not hand its own promises to the sites made from it
- **Opening:** you copy a template and find someone else's privacy policy on your site
- **Show:** the footer links, the sign-up line and setup removing the two pages
- **Facts it may use:** only from this entry
