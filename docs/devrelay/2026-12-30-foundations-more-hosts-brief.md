---
status: draft
created: 2026-12-30
updated: 2026-12-30
repo: shnfoundation/foundations
priority: Medium
difficulty: High
artifact: 5596adf0-22ed-4528-8dc9-9bc38b2d34f3
---

# Implementation brief: Run Foundations on more hosts

**View:** [published page](https://claude.ai/artifact/BZzbKoZtqTqS8EdUnrnRjQ)

**Goal:** An owner chooses where their site runs, and the setup skill gets it there. Netlify stays the default. Vercel, Cloudflare and any host that runs Node work just as well, sign-in and database included.

**Scope:**

- A host setting in `site.config.ts` and one small driver for each: Netlify, Vercel, Cloudflare and Node. Each uses Astro's official adapter for that host.
- Each driver tells Foundations what it reads from Netlify today: which copy of the site is being built, and which saved version it is.
- `site-setup` asks where to host and guides the owner through it, with a guide for each host in `docs/guides/`.
- Every host is tested for real: a basic site, and one with sign-in, roles, the database, logs and the contact form.
- A table in the guides of what works on each host, and what does not.

**Constraints:**

- Sites on Netlify change nothing, and a basic site still sends no more than it does today. Only the chosen host's adapter is in the build.
- **Releases fail on other hosts today.** The release checks `version.json`, which gets its version from Netlify's `COMMIT_REF` or GitHub's `GITHUB_SHA`. Each driver must supply its host's own value.
- Cloudflare does not run Node itself, so Clerk, Supabase and every server page are tested there first. If one cannot work, the table says so.
- The contact form counts tries in the server's memory. Hosts that run many short-lived copies weaken that limit, so check it on each.
- Each guide says how to publish the real site from the `production` branch and how to get a test site address, because a release needs both.
- Each guide says what the host's free plan allows. Vercel's is for [personal, non-commercial use](https://vercel.com/docs/limits/fair-use-guidelines), so a business needs a paid one.
- Preview copies must never use live keys or show up in search engines, on any host.
- Not included: moving a live site between hosts, and other hosts.

**Developer handoff:**

Before starting:

- [ ] Merge [pull request 10](https://github.com/shnfoundation/foundations/pull/10). Nothing here starts before it.
- [ ] Create accounts for testing at Vercel, Cloudflare and one Node host such as Render, and connect them to a test repository.
- [ ] Add test keys for Clerk, Supabase, Axiom and Resend to each.

**Acceptance criteria:**

- [ ] A basic site builds and every page opens on all four hosts; proven by running the page checks against each live address.
- [ ] On each host an admin signs in and changes a role, and an ordinary user is refused `/admin/`; proven on the live test sites.
- [ ] On each host a release and an undo reach the real site; proven by `version.json`.
- [ ] On each host a logged error reaches Axiom and the contact form sends; proven by the log entry and the email.
- [ ] A build for one host holds no code from another host's adapter; proven by a test.
- [ ] An unknown host stops the build with a plain message; proven by a test.

**Verification:** Starting from a new copy, tell the AI "put my site on Vercel" and follow only what it says until the site is live. Turn on sign-in, release a change and undo it. Repeat for Cloudflare and the Node host. A second person repeats one.

**Delivery:** One pull request for the setting and drivers with Vercel, then one each for Cloudflare and Node. A host is listed as supported only after its checks pass. Build it after the other two briefs.

**Approval:** Awaiting approval. "Approve and create an issue", "Approve only" or "Request changes"?
