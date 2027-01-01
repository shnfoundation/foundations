---
status: approved
type: docs
priority: Medium
difficulty: Medium
created: 2026-12-30
updated: 2027-01-01
repo: shnfoundation/foundations
artifact: 295806f1-6eb8-45d6-a6e9-16432f2270c7
issue: https://github.com/shnfoundation/foundations/issues/27
published: 27b983f8bdf2
---

# Plan: Foundations free version and handover

**View:** [published page](https://claude.ai/artifact/677HLTQ1suNEatUcN6awQa)

## Objective

A nonprofit, a church or anyone else can take the free version of Foundations, know what it costs and what help to expect, and later run or move their site without depending on SHN Inc. Done when: someone who is not a developer follows only the README and the guides to set up a site with sign-in, restore it from a backup, and move it to accounts that SHN Inc. cannot reach.

## Context

Foundations is free and open source. This plan covers the work in this repository. Prices, services and customers are kept elsewhere, because this repository is public.

What is here already:

- Skills that set up a site and change its menu, hours, words and look from a plain request (`.claude/skills/`).
- Guides with the same steps for people (`docs/guides/`), and one for each outside service: [Clerk](../guides/clerk.md), [Supabase](../guides/supabase.md), [Resend](../guides/resend.md) and [Axiom](../guides/axiom.md). They cover accounts, keys, the test side and the real side. The Supabase guide already warns that the free plan has no automatic backups.
- Sign-in, roles, the database and the `/admin/` page, all off until a site turns them on.
- Setup that swaps the pages about Foundations for a sample organization, and removes what only Foundations needs, its privacy policy and terms included (`scripts/setup-site.ts`).
- Foundations' own website pages (`src/content/pages/`), such as `install.mdx` and `features.mdx`.

Three briefs go with this plan:

- [A site's own workflow](https://github.com/shnfoundation/foundations/blob/main/docs/devrelay/2026-12-30-foundations-own-workflow-brief.md), which is step 6
- [Safe updates](https://github.com/shnfoundation/foundations/blob/main/docs/devrelay/2026-12-30-foundations-safe-updates-brief.md)
- [More hosts](https://github.com/shnfoundation/foundations/blob/main/docs/devrelay/2026-12-30-foundations-more-hosts-brief.md)

Build order:

1. A site's own workflow
2. Safe updates
3. The other steps of this plan
4. More hosts
5. The README and website words, last

Risks:

- **A site still calls this repository after it moves.** The workflows in `scripts/site-files/workflows/` call the shared ones here, so a moved site would depend on us, and a change we release runs in it at once. Step 6 removes that.
- **Sign-in accounts are not in the database backup.** Clerk holds them, so a restore can bring back roles that no longer match. Step 4 checks this.
- **Two changes touch `README.md`:** step 1 and the update brief. Do step 1 last.
- **The website would still promise automatic updates.** `README.md`, step 5 of `docs/guides/set-up.md`, `docs/guides/upgrade.md` and `src/content/pages/features.mdx` all say that new versions arrive by themselves or by a weekly check. The safe updates brief covers the README and "the guide" that describes the Monday check. It does not name step 5 of the setup guide or the features page, so both still need a place in the work.
- **A check with no keys fails once sign-in or the database is on,** and a release then stops. The shared check has made-up keys for this (`.github/workflows/shared-ci.yml`). The basic workflow in step 6 needs them too, or steps 6 and 8 cannot release a database change.
- **There is no published version to upgrade to.** `npm run upgrade` looks for a version tag, and there is none. Until there is, step 6 can prove its upgrade only in a test, as its brief says.
- **Moving accounts is not proven.** We have not shown that members keep their sign-ins when Netlify, Supabase and Clerk move. Step 5 finds out.

## Decisions

- **The free version is for anyone,** developers and agencies included, under the MIT license.
- **We ask for donations and never require one.** Nothing is locked or held back without it.
- **People can give on GitHub or on Zeffy.** GitHub's Sponsor button can list both. GitHub Sponsors is not set up yet.
- **Zeffy has a stand-in for now:** [a general giving form](https://www.zeffy.com/en-US/donation-form/recurring-giving-form), not one made for Foundations. Its gifts go to Say Hello Neighbor. Wherever we use the link, the donation request says so, so nobody thinks the money goes to Foundations itself. Nobody has checked the form as part of this plan, because the site blocks automated checks. It is confirmed or replaced before release.
- **The website explains costs, donations and support too,** and says the same as the README.
- **"Need help installing, or want more?" opens [the Foundations contact page](https://foundations.shninc.dev/contact/) for now.** It moves to a services page once that is live. That page gets its own brief.
- **The product manager tests the checklist,** following only the written steps, with no help from a developer.
- **The free version has no support.** Anyone may open an issue. We decide which ones we address, and promise no reply, fix or date. Custom fixes are paid work.
- **A skill gives a site its own basic workflow.** It sets up a simple one in the owner's repository, for checks and releases, and guides them step by step. Every new site gets it during setup, unless its owner opts out. It has its own brief. It does not copy the workflows SHN Inc. uses, and it calls nothing in this repository.
- **Updates are optional and come from Foundations.** They are separate from the workflow. Nothing updates by itself. An owner asks the `upgrade-site` skill, which checks the new version first, tries it on a throwaway copy, and updates only if both pass. That change has its own brief. An upgrade never touches `.github/workflows/`.
- **Owners can hide the donation request** in the admin area.
- **No tax claims.** The donation request does not say gifts are tax-deductible until an accountant confirms what we may say.

## README words

A draft to build from. The final words for the README, the website, the guides and the admin area are settled before release.

```text
Foundations is free and open source. Anyone can use it.

Hosting and services are yours. Many have free plans. A site people rely on may need paid ones, which you pay to those companies directly.

If you use Foundations, please donate to support it. Gifts through Zeffy go to Say Hello Neighbor.

Support is not included. You can open an issue, but we decide which ones we address and can't promise a reply or a fix. Custom fixes are paid work.

Need help installing, or want more? Contact us.
```

## Files

- README.md (modified) — free version, costs, donations, support and a help link
- src/content/pages/about.mdx (modified) — costs, donations and support, the same as the README
- src/content/pages/contact.mdx (modified) — what to write for help installing or more, and that support is not included
- CHANGELOG.md (modified) — a line under Unreleased for each pull request, as `AGENTS.md` asks
- .github/FUNDING.yml (new) — the Sponsor button, only in this repository
- scripts/setup-site.ts (modified) — adds the Sponsor button to the list of files it already removes from a new site, and gives the site its own workflow unless the owner opts out
- tests/agents/setup.builds.test.ts (modified) — proves both. Today it expects a new site to call the workflows here.
- docs/guides/set-up.md (modified) — costs, the donation request and a link to the backup warning
- docs/guides/README.md (modified) — links to the new guides
- docs/guides/back-up-and-restore.md (new) — the restore steps
- docs/guides/move-your-site.md (new) — moving a site to other accounts
- docs/guides/checklist.md (new) — what the owner does, in plain words
- .claude/skills/own-workflow/SKILL.md (new) — sets up a site's own basic workflow
- foundations.json (modified) — lists the new skill, so updates include it
- scripts/own-workflow.ts and scripts/site-files/basic-workflow/ (new) — the script the skill runs, and the basic files
- src/features/admin/, src/content/words.json and src/core/ui/lib/words.ts (modified) — the request in the admin area. An upgrade does not change a site's own `words.json`, so the words need a default in `words.ts` too.

## Developer Handoff

### Before starting

- [ ] Turn on GitHub Sponsors for the organization. Why you: it needs the organization's bank and tax details. Blocks: step 2. Steps 1, 3 and 7 can start with the Zeffy link, and add this one before release. Confirm: give the link.
- [ ] Finish the accounts for our own test site. The Clerk and Supabase test projects exist. What is left:
  - the separate staging and production Supabase projects and their GitHub secrets, which is an open task in [the part 2 plan](2026-12-29-foundations-part-2-blueprint.md#before-starting). Do it there.
  - a paid Supabase plan for the project we restore in step 4, because the free plan has no automatic backups
  - a Netlify site for it, and Clerk's production side, which needs a web address we own

  Why you: they need your billing details. Blocks: steps 4, 5, 6 and 8. Confirm: say "the test accounts are ready".

### Before merging

- [ ] Before release, replace the stand-in Zeffy form with one made for Foundations, or confirm that gifts through Say Hello Neighbor are what you want and that the wording says so. Why you: it decides who receives people's money. Blocks: the release of steps 1, 2, 3 and 7. Confirm: give the new link, or say "gifts go to Say Hello Neighbor".
- [ ] Settle the final words for the README, the website, the guides and the donation request before release. Why you: they are public promises made in your name. Confirm: say "the words are right".

## Steps

1. Update `README.md` to say the base is free and open source, how to install it, what the providers may cost, that support is not included, and "If you use Foundations, please donate to support it." Say who receives a gift beside the Zeffy link. End with a "Need help installing, or want more?" link to the contact page. Start from README words above. Then say the same on the website: costs, donations and support in `src/content/pages/about.mdx`, and in `src/content/pages/contact.mdx` what to write for help installing or more. Why: moves "a visitor learns from the README alone"; it is the first page most people see. Verify: someone new to the project reads only the README and correctly says what is free, what may cost money, what help they get, how to donate and who receives a Zeffy gift. Someone else reads only the website and gives the same answers, and the link opens the contact page.
2. Add `.github/FUNDING.yml` with GitHub Sponsors and the Zeffy link, and add it to `ONLY_FOUNDATIONS` in `scripts/setup-site.ts`, the list of files that setup already removes from a new site. The button can show only links, so the README is where people read who receives a Zeffy gift. Why: moves "both ways to donate open the right page"; without the removal, every site's own repository would ask for donations to us. Verify: this repository shows a Sponsor button that lists both, each opens the right page, and a copy has no `FUNDING.yml` after setup.
3. Add what `docs/guides/set-up.md` still lacks: what a site may cost, and the donation request. For the costs and the backup warning, link to the service guides and do not repeat them. Why: moves "a visitor learns from the README alone" into the guide people follow, before they rely on a site. Verify: the guide shows the costs and the donation request, the request says who receives a Zeffy gift, and its link to the Supabase guide opens the warning that the free plan has no automatic backups.
4. Write `docs/guides/back-up-and-restore.md` and try it on our own test site: agree the time to go back to and what will be lost, stop changes, save the current data, restore the backup, check sign-in, roles and recent records, then tell people what was lost. Link to the Supabase and Clerk guides for how each is set up. Why: moves "restoring yesterday's backup brings back its records and roles". Verify: change a record and a role on the test site, restore yesterday's backup by the guide, and both return to yesterday's values while the same people can still sign in.
5. Write `docs/guides/move-your-site.md` and try it on our own test site: transfer or rebuild the repository, site, database and sign-in in the new owner's accounts; delete our secrets, deploy keys and webhooks; change every key and password; give it its own workflow with the step 6 skill; then remove our access. Why: moves "a moved site keeps its members and lets nobody from SHN Inc. in". Verify: after the move a member signs in, a release works, the member lists show none of our people, and our old keys are refused.
6. Add an `own-workflow` skill, with a script it runs, that writes a basic workflow into the owner's repository: one file that checks every change, and one that releases to the real site or undoes a release. It first checks that the agent may change workflow files, removes the files that call this repository, and opens a pull request for the owner to read. Why: moves "a site with its own workflow calls nothing in this repository"; it lets an owner run without us. Verify: on our test site, after the skill runs, a search of `.github/workflows/` finds no `shnfoundation/foundations`, a broken change fails its check, a release and an undo both work, and `npm run upgrade` still brings a newer version and leaves the workflow files as they were.
7. Add the donation request to the admin area, with its words in `src/content/words.json` and a setting that hides it. Why: moves "an admin sees the donation request and can hide it". Verify: an admin sees it and it says who receives a Zeffy gift, a member cannot open the page, and hiding it removes it after the next build.
8. Write `docs/guides/checklist.md`. It links to the setup, service and backup guides and does not repeat them, and it tells owners to write their own privacy policy and terms before people can sign in or send messages, because setup removes ours. Then set up our own test site twice by hand from the guides and record how long each setup took. Why: moves "someone who is not a developer finishes unaided"; the times show what a setup really takes. Verify: in both its test and real versions an admin signs in and changes a role, an ordinary user is refused `/admin/`, a release with a database change reaches the real database, and both times are written down. Then the product manager finishes the checklist from the written steps alone.

## Open questions

For the developer. Not answered yet.

- **How does someone ask for paid help in private?** The contact page offers only GitHub issues, which are public and need a GitHub account. Step 1 sends people there for help installing or more.

## Acceptance Criteria

- [ ] A visitor learns from the README alone what is free, what may cost money, that support is not included, and how to donate.
- [ ] The website says the same as the README about costs, donations and support.
- [ ] Every donation request in words says who receives the gift.
- [ ] Both ways to donate open the right page from the repository.
- [ ] Restoring yesterday's backup by the written steps brings back its records and roles, and people can still sign in.
- [ ] A moved site keeps its members' sign-ins and lets nobody from SHN Inc. in.
- [ ] A site with its own workflow calls nothing in this repository, can still release and undo, and can still upgrade when its owner asks.
- [ ] An admin sees the donation request in the admin area and can hide it.
- [ ] The product manager finishes the checklist from the written steps alone, with no help from a developer.
- [ ] `npm run check`, `npm run test:ui` and `npm run test:builds` exit 0.

## Verification

Take our own test site from an empty copy to a working site with sign-in, following only the README and the guides. Release a database change, restore yesterday's backup, then move the site to accounts SHN Inc. cannot reach. A second person repeats the walk.

## Follow-ups

- A script that creates the Supabase projects, the Clerk app, the Netlify keys and the first admin. Clerk's own Supabase switch stays manual. It gets its own plan after the two setups by hand.
- AI help for people who use the free version, as a support site or a skill. It gets its own brief.
