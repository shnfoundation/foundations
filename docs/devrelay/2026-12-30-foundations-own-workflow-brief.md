---
status: draft
created: 2026-12-30
updated: 2026-12-30
repo: shnfoundation/foundations
priority: Medium
difficulty: Medium
artifact: 639c8f9b-a6fb-4cb1-8329-8de6fbcae921
---

# Implementation brief: A skill that sets up a site's own workflow

**View:** [published page](https://claude.ai/artifact/DJRkXFfRLEkhVPRLn5iuFW)

**Goal:** A site owner who is not a developer talks to their AI, and it guides them step by step to a basic GitHub workflow in their own repository. Their site then runs without calling ours, and they take updates from Foundations only when they want them.

**Scope:**

- An `own-workflow` skill that explains each step in plain words, asks one question at a time, and does the technical work itself.
- A basic workflow in the owner's repository: check every change, release to the real site, and undo a release. For a site with a database, it also applies database changes to the test database, then to the real one on release.
- A script the skill runs to write those files.
- Every new site gets it during `site-setup`, unless the owner opts out. The same steps for people are in `docs/guides/`.
- No automatic updates. The basic workflow has no update step; owners ask the `upgrade-site` skill, which has its own brief.

**Constraints:**

- The basic workflow is written for owners. It is not a copy of the workflows SHN Inc. uses, and it calls nothing in `shnfoundation/foundations`.
- Changing workflow files on GitHub needs extra permission. The skill checks for it first and says what to turn on. It never asks for a key in chat.
- Nothing changes on GitHub without a clear yes. The change arrives as a pull request the owner can read.
- Opting out leaves the site with no workflow, not with calls to ours. The skill says what they give up: automatic checks, and releasing or undoing from GitHub. They can add it later.
- `scripts/setup-site.ts` stops writing the files that call our workflows. Existing sites keep theirs until they run the skill.
- Running it twice is safe. A workflow the owner wrote or changed is never overwritten without asking.
- `release-site` keeps working. It needs a check named `ci.yml`, a release named `release.yml` with its three choices, and a test site, so the skill sets up a test site or leaves release out.
- The new skill is listed in `foundations.json`, or updates would never reach it.
- Database passwords go in GitHub's secrets, never in chat, and a check on a pull request never gets them. The skill walks the owner through adding them.
- `docs/guides/turn-on-features.md` tells owners to copy two files that call our workflows. Change that to this skill.
- Not included: other code hosts, changes to how updates work, and changes to our own workflows.

**Developer handoff:**

Before starting:

- [ ] Merge [pull request 10](https://github.com/shnfoundation/foundations/pull/10). Nothing here starts before it.

Before merging:

- [ ] Go through the skill once as an owner and say whether the words are plain enough.

**Acceptance criteria:**

- [ ] After setup, with or without opting out, `.github/workflows/` holds no mention of `shnfoundation/foundations`; proven by a test.
- [ ] On that copy, a good change passes its check on GitHub and a broken one fails; proven by two pull requests.
- [ ] On that copy, a release that includes a database change and an undo both work through `release-site`; proven by the live site and its database.
- [ ] `npm run upgrade` brings a newer version to that copy and leaves its workflow files as they were; proven by a test.
- [ ] A second run changes nothing, and a workflow the owner edited is kept unless they say yes; proven by a test.
- [ ] Without permission to change workflow files, the skill stops before changing anything and says what to turn on; proven by a run with a limited token.

**Verification:** Start from a new copy of Foundations. Tell the AI "Set up my workflow" and follow only what it says until the pull request is merged. Make a change, release it, undo it, then ask for an update. A second person repeats this on another copy.

**Delivery:** One pull request with the skill, script, basic files, guide and tests. It is step 6 of the free version and handover plan, and the first of the three briefs to build.

**Approval:** Awaiting approval. "Approve and create an issue", "Approve only" or "Request changes"?
