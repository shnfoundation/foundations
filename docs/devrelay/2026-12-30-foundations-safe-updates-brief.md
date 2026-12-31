---
status: draft
created: 2026-12-30
updated: 2026-12-30
repo: shnfoundation/foundations
priority: Medium
difficulty: Medium
artifact: c8524d12-3cba-4e04-8d57-abbc57e8772e
---

# Implementation brief: Safe updates an owner asks for

**View:** [published page](https://claude.ai/artifact/Rjim2BCovfZPtcXV6rk4uK)

**Goal:** An owner tells their AI "update my site", and it proves the new version works with their site before anything changes. An update never arrives by itself, so it can never break a site the owner has changed.

**Scope:**

- **Check first:** the `upgrade-site` skill looks at the new version without touching the site. It says what is new, which files clash with the owner's changes, and any database or Node change.
- **Dry run:** it tries the update on a throwaway copy, then builds the site and runs every check there, including the pages in a real browser.
- **Update:** only when both pass and the owner says yes. The result is a pull request or branch to look at, not a change to the live site.
- **When something fails:** it stops, leaves the site as it was, says why in plain words, and offers to help fix it.
- **Tell, never do:** new sites no longer get the Monday check. Instead, when an owner uses the site's skills, they mention a new version once and say if it fixes a security problem. Nothing changes until the owner asks.

**Constraints:**

- Improve the `upgrade-site` skill and `npm run upgrade`; do not add a second update skill. Today the command works on its own branch and runs `npm run check`, but it makes that branch before it knows about clashes, and does not open the pages in a browser.
- The owner's files are never changed: settings, pages, posts, pictures, `src/site/` and `.github/workflows/`.
- The dry run leaves nothing behind, uses no real keys, and never touches a real database.
- Passing the checks does not prove the site looks right. The skill shows the owner the result before they merge.
- A site runs the update command it already has, so an existing site gets the new safety only after one more update the old way.
- Where the agent cannot open a browser, the skill says those checks did not run.
- Each release says whether it fixes a security problem, in a form the skills can read. Looking for one never stops other work.
- Sites that already have the Monday check keep it until their owner removes it.
- The README says new versions "arrive by themselves", and the guide describes the Monday check. Change both in the same pull request.
- Not included: undoing database changes, and updating sites for their owners.

**Developer handoff:**

Before starting:

- [ ] Merge [pull request 10](https://github.com/shnfoundation/foundations/pull/10). Nothing here starts before it.

Before merging:

- [ ] Run one update as an owner and say whether the words are plain enough.

**Acceptance criteria:**

- [ ] The check names the new version, any security fix and every clash, and leaves files, branches and packages as they were; proven by a test.
- [ ] A site with a change that the new version breaks fails the dry run and is left exactly as it was; proven by a test.
- [ ] A site whose pages break only in the browser fails the dry run too; proven by a test.
- [ ] A compatible site updates after a yes, and does not after a no; proven by a run of the skill.
- [ ] After an update the owner's own files are the same; proven by a test.
- [ ] A new site has no scheduled update check; proven by a test.

**Verification:** Take a site on an older version with its own changes. Say "update my site", read the report, agree, look at the result and merge. Then add a change that clashes, ask again, and confirm that it stops and the site is unchanged. A second person repeats both.

**Delivery:** One pull request with the skill, command, guides, README words and tests. Build it after the workflow brief, because both change what `scripts/setup-site.ts` writes.

**Approval:** Awaiting approval. "Approve and create an issue", "Approve only" or "Request changes"?
