---
status: in-progress
branch: claude/services-page-brief-2ae85a
created: 2026-12-31
updated: 2026-12-31
repo: shnfoundation/foundations
priority: Medium
difficulty: Medium
artifact: 6470d49e-ac71-44a3-83a9-2ab802c23a56
published: 7f0ca4ba1a35
---

# Implementation brief: a Services page for the Foundations website

**View:** [published page](https://claude.ai/artifact/DQNC8FEMpAD9jnXA1rLpsX)

**Goal:** Foundations is SHN Inc.'s free, open source website base for nonprofits and small businesses. Someone using it who needs help installing it, or wants more, learns on one page what SHN Inc. offers for pay, how the price works, and how to ask.

**Scope:**

- A page at `/services/` (`src/content/pages/services.mdx`), built from the existing sections. The first version is a skeleton: six sections with short placeholder words, until a content design review and your approval. Until the email address is known, the marker `EMAIL ADDRESS TO COME` stands in for it, for building and review only. Nothing unfinished or invented goes live.
- "Services" in the menu in `site.config.ts`, before Contact.
- Links to it from `README.md` and from `contact.mdx`, `install.mdx` and `features.mdx`. "Need help installing, or want more?" opens the contact page until this page is live, then leads here.
- A line in `privacy.mdx` on what happens to a request.
- Setup keeps the page off new sites.

| Section, in order | You supply or approve |
| --- | --- |
| Opening | Who the services are for |
| What we offer | A short line for each of three: **setup** (help installing); **on-site work** (we work inside your organization until an agreed end date, in person or remote); **custom fixes** |
| How pricing works | "Ask us" for all three: the price is known before work starts |
| Free or paid | The free version has no support, and custom fixes are paid work |
| Questions | One or two, with answers |
| Ask us | The email address, what to include, what happens next. Its button is the one call to action |

**Constraints:**

- Decided: Foundations stays free for anyone (MIT), without support. The page lists these three services and shows no figures. No claim that gifts are tax-deductible.
- Assumed (defaults you can still change): the page is called "Services", no reply time is promised, and you approve the words after one team member reads them.
- The website's words on what is free, hosting costs, donating and support are separate work ([free version plan](2026-12-30-foundations-free-version-and-handover-blueprint.md)). This page covers only paid work, and links there once those words exist.
- Asking is by email, never a public GitHub issue. No made-up address: only the marker, then the real one.
- A release takes everything on `main`, and new copies start from `main`. So the pull request is not merged while the marker is there.
- The page must not reach a new site. Today it would: `scripts/setup-site.ts` removes only pages it lists by name, and keeps all of them when the owner has already changed some words. So remove it even then, unless the owner rewrote it so that it no longer names SHN Inc.
- When the page is removed, no link to it shows. Files the owner changed, `site.config.ts` included, stay byte for byte, as the setup tests require. When the owner's own page stays, so do its links.
- A copy that has not run setup shows the page, and upgrades never change pages. So it names SHN Inc. as the seller and foundations.shninc.dev as where to find the current version.
- Not included: payments, booking, a contact form, a new section type or turning on an extra.

**Developer handoff:** The page does not go live until every task here is done.

Before starting:

- [ ] Approve the short words for the six sections.
  The build may go ahead with placeholder words. The final words come after a content design review and your approval.

Before merging:

- [ ] Give the public email address for requests (suggested: a shared SHN Inc. one).
- [ ] Have the words go through a content design review, then approve them.
- [ ] Have a lawyer or accountant review the service agreement and the tax questions.
- [ ] Have one team member read the finished page, then say the words are right.
- [ ] Send a test request to the address, and see it arrive.

**Acceptance criteria:**

- [x] `/services/` shows the six sections in order, names SHN Inc. and foundations.shninc.dev, and is in the menu, and `/privacy/` says what happens to a request; `npm run check` and `npm run test:ui` exit 0.
- [ ] The built page has only approved words: the three services and no other, "ask us" with the price known before work starts, and no figure, reply time or invented text. The address marker is the one exception.
  Blocked: every word on the page is a placeholder until the content design review and the developer's approval.
- [ ] A search of the built site finds no `EMAIL ADDRESS TO COME`, and the button writes to the approved address, which also shows as text. This fails until the real address is in.
  Blocked: the real address is not given. The built `/services/` page has `EMAIL ADDRESS TO COME` twice.
- [x] The README and the built contact, install and features pages link to `/services/`, and the README's help line no longer leads to the contact page.
- [x] After setup of an unchanged copy, `services.mdx` is gone and no built page links to `/services/` (`tests/agents/setup.builds.test.ts`; `npm run test:builds` exits 0).
- [x] With a contact email already added, setup still removes the page and shows no link to it. A page with one word changed that still names SHN Inc. is removed; a rewritten one is kept, links and all (same test file).
- [ ] After release: a fresh copy, set up by hand, shows no trace of the page.

**Verification:** Start on the README, follow "Need help installing, or want more?", read the page on a wide screen and at 320 pixels, and use its button. Setup compares a copy with Foundations' published `main`, so try a real fresh copy only after the merge; before it, the tests stand in.

Ran: built the site and opened it in a browser at 1280 and 320 pixels. From the contact, install and features pages, "See our services" opened `/services/`, and neither width scrolled sideways. The button points at the marker, so no request could be sent. The README's link goes to the live site, which gets the page only at a release.

**Open questions:**

1. Which public email address takes requests? Suggested: a shared SHN Inc. one. The page does not go live without it.
2. Who replies? Suggested: one named person.

**Delivery:** One pull request with tests and a `CHANGELOG.md` line, once the words are approved.

**Approval:** Approved by the developer on 2026-12-31, with an issue. This approves the brief, not the page's words: every developer task and check above is still open, and building waits for the words.
