---
status: in-progress
type: feature
priority: Medium
difficulty: High
due: none
part: 2 of 2
created: 2026-12-29
updated: 2026-12-30
branch: claude/heuristic-panini-5c452d
repo: shnfoundation/foundations
issue: https://github.com/shnfoundation/foundations/issues/2
artifact: c2568728-8bfb-432f-a2a4-aa03e90e282a
published: e5dccdbcb932
---

# Blueprint: Foundations part 2, sign-in, data and extras when a site needs them

**View:** [published page](https://claude.ai/artifact/QzsDGFNjkMfZS4edod6ymB)

**Issue:** [#2](https://github.com/shnfoundation/foundations/issues/2)

## Objective

A site made from Foundations gains sign-in, roles, a database, error logs, a contact form or phone install when its owner needs them, and pays nothing for the ones left off. Done when: a live static site gains sign-in and roles by changing `site.config.ts` and adding keys, with no other code change, and a member still cannot open the admin page.

## Parts

- **Part 1:** [Launch a static site](https://claude.ai/artifact/KHha5U8eHt8mgbigy9EK7p), in `docs/devrelay/2026-12-29-foundations-part-1-blueprint.md`.
- **Part 2:** Add sign-in, data and extras (this part). Waits for part 1.

## Context

Part 1 leaves a static site with four empty adapter folders, their contracts and their shared tests. This part fills them in and adds phone install. A site that needs none of it changes nothing.

Problems in the old template (`shawn-sandy/astro-basics` at `6a96e3a`) to leave behind, all read in the code:

- **Error logs lose the error.** In production, `src/utils/logger.ts` keeps only the user, endpoint and method, so the error text, status and request ID never reach Axiom.
- **The admin page checks no role.** `src/pages/admin.astro` shows its content to anyone signed in.
- **Role lookups can stop early.** The middleware sets everyone to `member` when the session has no role, so the Supabase role is never read.
- **Two homes for one user.** A 531-line webhook and a sync endpoint copy Clerk users into Supabase.

Constraints:

- Clerk's Supabase integration does not copy user records, and Supabase needs a `"role": "authenticated"` claim in the session token ([Clerk guide](https://clerk.com/docs/guides/development/integrations/databases/supabase)). That claim is not a site role.
- TypeScript is strict everywhere, with no `any` in exported types.

Risk:

- **Clerk loads its script on every page once sign-in is on.** Static sites are not affected. Step 2 measures the cost and records it.

## Decisions

- **Name and home:** `shnfoundation/foundations`, public, under the MIT license. The one-click button needs a public repository, and other organizations need to reach later releases.
- **Everything optional is off by default.** "Off" means the code is not in the build, not just hidden, so a static site carries no cost for features it does not use.
- **Static by default.** Pages are built ahead of time. Only pages that need a session, and form endpoints, run on a server. With every switch off the site needs no server at all.
- **Adapters live in the core app, in folders,** not as published Astro plugins. They can become plugins once two or three sites show which parts are reused.
- **Email is a switch, off by default, starting with Resend.** Turning it on turns on the contact form.
- **The database adapter speaks in site terms** ("get this profile", "set this role"), not in SQL. That is what lets Convex be added later without touching pages.
- **Every database adapter must accept Clerk's sign-in token and enforce access itself.** A database that cannot check that token is not supported while Clerk is the sign-in. The shared test suite proves it for each adapter. Supabase and Convex both document Clerk support.
- **Use Supabase's standard client, `@supabase/supabase-js`.** There is no official Astro plugin. Supabase's Astro guide uses `@supabase/ssr`, which manages Supabase's own sign-in cookies, and Clerk does that job here.
- **Clerk signs people in; Supabase owns roles.** Supabase checks Clerk's session token directly. A profile row is created on first sign-in, so there is no webhook and no user sync. No name or email is copied; pages that need one ask Clerk.
- **No all-powerful database key in the site.** Every query runs as the signed-in person, and database rules decide what they can do.
- **Access fails closed.** If sign-in, the database or a role lookup is unavailable, protected pages refuse.
- **Installing on phones is a switch, `pwa`, off by default.** Most brochure sites do not need it; Say Hello Neighbor does.
- **Astro for the core, React where a page needs it.** Layouts, cards, menus and content pages are Astro. The account and admin screens, and any rich form a site adds, are React. React has no switch, because Astro sends it only to pages with an interactive React component. No core component is built in both.
- **Sign-in uses Clerk's own Astro components,** so it does not need React. The old template already uses them. Its troubles came from Clerk 3 not supporting Astro 7, and from Clerk's scripts breaking pages when no key was set. Clerk 4 fixes the first, and leaving Clerk out of the build when sign-in is off removes the second.
- **Components are rebuilt with Auk.** Where Auk has no matching component, use plain HTML and say so in the pull request.
- **Database changes follow the site: local, staging, production.** Staging and production are separate Supabase projects with separate keys, and staging uses Clerk's development side, so tests never touch real people's data.
- **Lessons from Serve513's pipeline:** keep one folder of database changes, not two copies; skip the database check when a release changes nothing there, because it once blocked every release; and let the action apply changes, so nobody needs the command line.
- **Database changes only add.** Removing something takes two releases: stop using it first, then remove it. An undo republishes the old site and leaves the database alone, which is safe only because of this rule.
- **Every pull request carries build notes,** in four short lines: time (started, finished, and hands-on time for the agent and for Shawn, marked as measured or estimated), challenges and how each was solved, decisions made and why, and anything that changed from this plan. They are written while the work is fresh and are the source for the case study. They are public, so they hold no keys, private names or account details.
- **Contract tests first.** Each adapter kind has one shared test suite, written before the adapter. Every current and future adapter must pass it.
- **Astro's own cross-site form check** replaces the 418-line custom one.
- **One pull request per lane,** plus one for the final steps. `setup` merges first. `identity` and `extras` are then built at the same time and merge in either order, and `database-releases` follows `identity`.

## Files

- `src/features/{contact,account,admin,pwa}/` (new) — pages that exist only when switched on
- `supabase/migrations/`, `supabase/tests/`, `supabase/setup.sql` (new) — tables, rules, their tests and a single file to paste
- `src/adapters/{auth/clerk,database/supabase,logging/axiom,email/resend}/` (new) — one provider for each adapter
- `.claude/skills/turn-on-features/` (new) — the guide an agent follows to switch features on

## Developer Handoff

### Before starting

- [ ] Create test projects in Clerk and Supabase, connect them with Clerk's Supabase setup page, and put the keys in your local `.env`. Why you: the accounts are yours. Blocks: step 2. Confirm: say "Clerk and Supabase are connected".
- [ ] Create a test Axiom dataset and a Resend key with a verified sending address, and put them in your local `.env`. Why you: the accounts are yours. Blocks: step 12. Confirm: say "Axiom and email are set".
- [ ] Create separate Supabase projects for staging and production, and add both database passwords and a Supabase access token as GitHub secrets. Check the cost of a second project on your plan first. Why you: the account and its passwords are yours. Blocks: step 9. Confirm: say "the database secrets are set".

### Before merging

- [ ] Install a site with `pwa` on, on a real Android phone and a real iPhone. Open it from the home screen, turn on airplane mode and open it again, then release a change and check it appears. Why you: it needs real phones. Blocks: the merge of the `extras` lane. Confirm: all three work on both phones.

### After merge

- [ ] Publish release `v1.1.0`. Why you: only you may publish. Confirm: the release shows, and part 1 sites get an upgrade pull request for it.

## Steps

### Lane: setup (owns: package.json, package-lock.json, .env.example, site.config.ts, src/core/config/**, .github/workflows/ci.yml)

1. Add the packages this part needs, the provider names `clerk`, `supabase`, `axiom` and `resend`, and a second CI build with every switch on and stub keys. Why: moves "a switch that is on without its keys fails the build"; the other lanes must not edit these shared files. Verify: CI builds the site both ways, and `auth: 'clerk'` with no keys stops the build and names both missing keys.
   Blocked: both builds pass here, and a missing key stops the build and names every one. The workflow has not run on GitHub, because nothing is pushed yet.

### Lane: identity (owns: src/adapters/auth/clerk/**, src/adapters/database/supabase/**, src/features/account/**, src/features/admin/**, supabase/**, tests/identity/**; after: setup)

2. Build the Clerk adapter: session lookup, sign-in and sign-up pages and the account menu. Give protected pages one guard to call. Why: moves "signed-out visitors never see a protected page". Verify: the shared sign-in suite passes, encoded and doubled-slash addresses for `/account` are refused, a public page still builds as static, and the pull request records how much script Clerk adds to it.
   Blocked: the shared suite passes, odd spellings of `/account` are refused, and public pages stay static. How much script Clerk adds is not measured: its own script comes from a real Clerk project, which waits for Shawn. The site's own scripts with every switch on are 13,317 bytes compressed.
3. [x] Write the Supabase migration for `profiles` (Clerk user ID, role, created date) with its access rules and a `set_role` function only a super admin can use, and generate `supabase/setup.sql` for people who paste it. Name core migrations `<date>_foundations_<name>.sql` so a site's own never clash. Why: moves "a member cannot raise their own role". Verify: `supabase test db` proves that a member reads only their own row, cannot insert or change a role, an admin can list profiles, only a super admin can set roles, and the last super admin cannot be removed.
4. [x] Build the Supabase adapter on that schema, passing Clerk's token through the client's `accessToken` option and creating the profile on first sign-in. Why: moves "gains sign-in and roles by changing `site.config.ts` and adding keys". Verify: the shared database suite passes against a local Supabase, two first requests at once make one profile, and no service-role key appears in the code or `.env.example`.
5. [x] Build the account page and the admin page as React components based on Auk's React examples, where a super admin sees people and changes roles, using the three roles `member`, `admin` and `super_admin`. The account page shows a person their own ID with the one line to paste in Supabase that makes them the first super admin. People deleted in Clerk are marked, and a super admin can remove their leftover row. Why: moves "a member cannot open the admin page". Verify: Playwright, with a test session per role, gets the right page or a 403 for each, a fresh site gets its first super admin by the documented line alone, and an unreachable database refuses instead of letting anyone in.

### Lane: extras (owns: src/adapters/logging/axiom/**, src/adapters/email/resend/**, src/features/contact/**, src/features/pwa/**, tests/extras/**; after: setup)

6. [x] Build the logging adapter on Axiom. Keep the error text, status, duration and request ID; remove tokens, passwords, keys and email addresses; send before the function ends; and fall back to the console. Why: moves "a production error can be traced by its request ID". Verify: the shared logging suite passes in production mode, a forced error arrives with its message and request ID and no secret, and a failing Axiom never breaks a page.
7. [x] Build the email adapter on Resend and the contact form, which is plain HTML and works without JavaScript, with a hidden trap field, size limits and a basic per-visitor limit. With email off, the contact page keeps showing the address and phone from `site.config.ts`, as in part 1. Why: moves "a visitor can reach the organization on every site". Verify: a real form post sends one message to a stub, header injection and oversized posts are refused, and the static version has no form and no server.
8. [x] Build the phone install option as the `pwa` switch: an app manifest and icons made from the site's name and colours, a service worker, an offline page and an install prompt. Never store signed-in pages or form replies on the device, and when the switch is turned off, ship a small worker that removes the old one. Why: moves "can be installed on a phone and opens without a connection". Verify: Playwright loads a visited page and then the offline page with the network off, `/account` is never in the cache, a new release replaces old pages on the next visit, and with the switch off no manifest or worker is in `dist/` except on a site that had it on.

### Lane: database-releases (owns: .github/workflows/migrations.yml, .github/workflows/release.yml, scripts/migrations/**, tests/migrations/**; after: identity)

9. Check every database change on its pull request, then apply it to staging when it merges. The check builds an empty database from all the changes in order, and refuses an edit to a change that already shipped or one that deletes or renames something the live site uses. Why: moves "a database change is proven on staging before production". Verify: a broken change, an edited old change and a dropped column each fail with a plain message; a good one is on staging after the merge, and running the job again does nothing.
   Blocked: every case passes here on throwaway Supabase databases: a broken change, an edited one and a dropped column each fail with a plain message, and a good one applies once. Reaching the real staging project on a merge needs the database secrets, which wait for Shawn.
10. Add the database to the Release action. When a release holds database changes, it confirms they are on staging, shows a dry run, applies them to production, checks the record of applied changes, and only then publishes the site. When it holds none, it skips all of this. Why: moves "a database change is proven on staging before production"; the database goes first so the new site never meets an old one. Verify: a release with a change applies it before the site updates, a failed change stops the release with the old site still working, a release with no change needs no database password, and a missing password stops with its name.
   Blocked: the real Release script passes all four cases here, against two throwaway databases and a stand-in repository. A real release needs the production branch and the database secrets, which wait for Shawn.

### Lane: lead (after: setup, identity, extras, database-releases)

11. Add the `turn-on-features` agent skill and its plain guide, teach `scripts/status.ts` about every provider, and update the README, `docs/architecture.md` and the changelog. Why: moves "gives working sign-in and roles with no other code change". Verify: a fresh agent session given only "turn on sign-in" gets a static site to working sign-in and roles, asks for no key in chat, and `status.ts` prints none.
   Blocked: the skill, guide, status command and docs are written, and `npm run status` lists every key without showing one. The fresh agent session needs Clerk and Supabase keys, which wait for Shawn.
12. Make two trial sites from the template, one with everything off and one with everything on, and take both through an upgrade to a second test release. Add this part's build notes to `docs/case-study/log.md`. Why: moves the objective's three parts together. Verify: both are live on preview addresses, and the walk in Verification passes on them.
   Blocked: not started. Two live trial sites need the accounts and keys, and each needs its own repository and Netlify site.

## Acceptance Criteria

- [x] That build contains no code from a provider that is off (search `dist/` for Clerk, Supabase and Axiom).
- [ ] Turning on `auth` and `database` and adding keys gives working sign-in and roles with no other code change.
  Blocked: works here with a real local Supabase and a stand-in for Clerk. It has not been tried with real keys, which wait for Shawn.
- [x] A switch that is on without its keys fails the build with a plain message that names what is missing.
- [x] Signed-out visitors never see a protected page, a member cannot open the admin page, and a member cannot raise their own role even by calling the database directly.
- [ ] With `pwa` on, a site can be installed on a phone and opens without a connection, and no signed-in page is ever stored on the device.
  Blocked: proven in Chrome on this computer: it reports no reason not to install, opens offline and never stores a signed-in page. Real phones wait for Shawn.
- [ ] A production error can be traced in the logs by its request ID, with its message and without any secret.
  Blocked: proven with the real server build and a stand-in for Axiom. Finding one in Axiom itself needs a key, which waits for Shawn.
- [ ] A visitor can reach the organization on every site: by form when email is on, by listed details when it is off.
  Blocked: proven with the real server build and a stand-in for Resend. A message arriving in an inbox needs a key, which waits for Shawn.
- [ ] A database change is proven on staging before production, is applied before the site that needs it, and a failed one leaves the live site working.
  Blocked: proven here on throwaway databases, including a failed change that leaves the old site up. The real staging and production projects wait for Shawn.
- [ ] Staging and production share no keys and no data.
  Blocked: the release refuses one project for both, and a test site refuses a live Clerk key. The two projects do not exist yet.
- [x] React loads only on pages that use an interactive React component, and never on a starter page.
- [ ] Every merged pull request has build notes, and `docs/case-study/log.md` includes them.
  Blocked: no pull request is open yet. A draft of the build notes is ready.
- [ ] `npm run check` exits 0, and CI passes with every switch off and with every switch on.
  Blocked: every part of it passes here with every switch off and on. The command itself stops on formatting in an untracked `.agents/` folder that is not part of this work, and CI has not run because nothing is pushed.

## Verification

1. Take the live static site from part 1. Turn on sign-in, database, logging, email and phone install, add keys, and deploy again.
2. Sign up as two people and make one a super admin. As the other, try the admin page and a direct database call to change your own role; both are refused.
3. Send a contact message, force an error, and find it in Axiom by its request ID.
4. Add a small database change, watch it reach staging on merge, then release and watch production get the change before the new site.
5. Install the site on a phone and open it in airplane mode.
6. Turn everything off again, build, and check that no provider's code is left in `dist/`.
7. Run `npm run upgrade` on both trial sites and compare their site files before and after.

## Follow-ups

- For donations and the shop: a payment company reports a payment with no signed-in person, which the rule "every query runs as the signed-in person" does not allow. Their brief must add one narrow, checked way to record a payment. Card details stay with the payment company and never touch the site.
- A Convex database adapter.
- A content security policy that works with Clerk on.
- A form limit shared across servers; the one in step 7 works per server only.
- Optional extras as switches: donations, newsletter sign-up, events.
