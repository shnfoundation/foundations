---
status: draft
created: 2026-12-31
updated: 2026-12-31
repo: shnfoundation/foundations
priority: Medium
difficulty: Medium
artifact: 6470d49e-ac71-44a3-83a9-2ab802c23a56
published: bd4dcc6ff621
---

# Implementation brief: a Services page for the Foundations website

**View:** [published page](https://claude.ai/artifact/DQNC8FEMpAD9jnXA1rLpsX)

**Goal:** Foundations is SHN Inc.'s free, open source website base for nonprofits and small businesses. Someone using it who needs help installing it, or wants more, learns on one page what SHN Inc. offers for pay, roughly how the price works, and how to ask.

**Scope:**

- A page at `/services/` (`src/content/pages/services.mdx`), built from the existing sections.
- "Services" in the menu in `site.config.ts`, before Contact.
- Links to it from `README.md` and from `contact.mdx`, `install.mdx` and `features.mdx`. "Need help installing, or want more?" in the README leads here: change that line if it exists, else add it.
- A line in `privacy.mdx` on what happens to a request.
- Setup keeps the page off new sites.

| Section, in order | You supply |
| --- | --- |
| Opening | Who the services are for |
| What we offer | Each service: its name, what someone gets, what is not included |
| How pricing works | What the price depends on, when someone learns it, any figures you choose to show |
| Free or paid | Approval of one line: the free version has no support, and custom fixes are paid work |
| Questions | Three or four, with answers |
| Ask us | Where to write, what to include, what happens next. Its button is the one call to action |

**Constraints:**

- Settled: Foundations stays free for anyone (MIT). Support is not included. Custom fixes are paid work. No claim that gifts are tax-deductible.
- The website's words on what is free, hosting costs, donating and support are separate work ([free version plan](2026-12-30-foundations-free-version-and-handover-blueprint.md)). This page covers only what SHN Inc. charges for, and links there once it exists.
- That plan keeps prices and services out of this public repository. Publish only what you choose to; invent nothing.
- Asking must not be public. The contact page now sends people to GitHub issues, which anyone can read.
- The page must not reach a new site. Today it would: `scripts/setup-site.ts` removes only pages it lists by name, and keeps all of them when the owner has already changed some words. So remove it even then, unless the owner rewrote it so that it no longer names SHN Inc.
- When the page is removed, no link to it shows. Files the owner changed, `site.config.ts` included, stay byte for byte, as the setup tests require. When the owner's own page stays, so do its links.
- A copy that has not run setup shows the page, and upgrades never change pages. So it names SHN Inc. as the seller and foundations.shninc.dev as where to find the current version.
- Not included: payments, booking, a new section type or turning on an extra.

**Developer handoff:**

Before starting:

- [ ] Answer the open questions.
- [ ] Supply the words in the table.

Before merging:

- [ ] Read the finished page and say the words are right.
- [ ] Send a test request the way the page says, and see it arrive.

**Acceptance criteria:**

- [ ] `/services/` shows the six sections in order, names SHN Inc. and foundations.shninc.dev, and is in the menu; `npm run check` and `npm run test:ui` exit 0.
- [ ] Every service, figure and promise on the page is one the developer supplied, checked line by line against their words.
- [ ] The button opens the agreed private way to ask, not a GitHub issue, and `/privacy/` says what happens to a request (built pages).
- [ ] The README and the built contact, install and features pages each link to `/services/`.
- [ ] After setup of an unchanged copy, `services.mdx` is gone and no built page links to `/services/` (`tests/agents/setup.builds.test.ts`; `npm run test:builds` exits 0).
- [ ] With a contact email already added, setup still removes the page and shows no link to it. A page with one word changed that still names SHN Inc. is removed; a rewritten one is kept, links and all (same test file).
- [ ] After release: a fresh copy, set up by hand, shows no trace of the page.

**Verification:** Start on the README, follow "Need help installing, or want more?", read the page on a wide screen and at 320 pixels, and use its button. Setup compares a copy with Foundations' published `main`, so try a real fresh copy only after the merge; before it, the tests stand in.

**Open questions:**

1. Which services? Suggested: start with the two already public, help installing and custom fixes.
2. Prices, "from" prices or "ask us"? Suggested: "ask us" at first, saying the price is known before work starts.
3. How does someone ask? Suggested: one SHN Inc. email address; a form later if needed.
4. Who replies, and is a reply time promised? Suggested: one named person, and no promised time until you can keep it.
5. "Services" or "Pricing"? Suggested: Services; it fits with or without figures.
6. Who approves the words? Suggested: you, after one team member has read them.

**Delivery:** One pull request with tests and a `CHANGELOG.md` line, after the questions are answered and the words supplied.

**Approval:** Awaiting approval. No issue is open yet; one is opened if this is approved. Ask: "Approve and create an issue", "Approve only" or "Request changes"?
