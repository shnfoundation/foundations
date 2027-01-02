---
pr: 26
title: Four answers that shape the free version plan
url: https://github.com/shnfoundation/foundations/pull/26
merged: 2027-01-01
commit: 2ac352442ed6910f1a5cd3919a3c5697ca8024b7
steps: none
agent_minutes: 15
person_minutes: not recorded
time_basis: estimated
---

# Four answers that shape the free version plan

## In short

The plan for the free version of Foundations had open questions. The developer's answers are now written into it. Nothing in the plan was built.

## Why we did it

Building could not be planned well while the plan did not say whether the website explains costs, where a request for help goes, how people donate, or who tests the setup checklist.

## How it was built

1. **Turn each answer into a plain statement** in the plan.

From [`docs/devrelay/2026-12-30-foundations-free-version-and-handover-blueprint.md`](https://github.com/shnfoundation/foundations/blob/2ac352442ed6910f1a5cd3919a3c5697ca8024b7/docs/devrelay/2026-12-30-foundations-free-version-and-handover-blueprint.md#L60-L64):

```markdown
- **People can give on GitHub or on Zeffy.** GitHub's Sponsor button can list both. GitHub Sponsors is not set up yet.
- **Zeffy has a stand-in for now:** [a general giving form](https://www.zeffy.com/en-US/donation-form/recurring-giving-form), not one made for Foundations. Its gifts go to Say Hello Neighbor. Wherever we use the link, the donation request says so, so nobody thinks the money goes to Foundations itself. Nobody has checked the form as part of this plan, because the site blocks automated checks. It is confirmed or replaced before release.
- **The website explains costs, donations and support too,** and says the same as the README.
- **"Need help installing, or want more?" opens [the Foundations contact page](https://foundations.shninc.dev/contact/) for now.** It moves to a services page once that is live. That page gets its own brief.
- **The product manager tests the checklist,** following only the written steps, with no help from a developer.
```

2. **Carry each answer through.** The about and contact pages joined the file list, the steps gained checks, and the acceptance criteria now say that every donation request names who receives the gift.
3. **Ask what the answers raised.** The contact page offers only public GitHub issues, so the plan gained a new open question about asking for paid help in private.

## Decisions

- **A general Zeffy giving form stands in for now.** Its gifts go to Say Hello Neighbor, and every donation request in words says so. It is to be confirmed or replaced before release.
- **GitHub Sponsors holds up only step 2.** The other steps can start with the Zeffy link.
- **The product manager tests the checklist** from the written steps alone, with no help from a developer.

## What went wrong

GitHub's Sponsor button shows only links, so it cannot say who receives a Zeffy gift. The plan has the README say it. The review also found that the changelog line was missing, and it was added.

## Try it yourself

Read the "README words" part of the plan and answer from it alone: who receives a gift through Zeffy, and is support included?

## For developers

- [Pull request 26](https://github.com/shnfoundation/foundations/pull/26), part of the work on issue 2.
- **Time:** about 15 minutes, estimated. The Build notes do not say whose time, so it is recorded as agent time.
- Changed: [the plan](https://github.com/shnfoundation/foundations/blob/2ac352442ed6910f1a5cd3919a3c5697ca8024b7/docs/devrelay/2026-12-30-foundations-free-version-and-handover-blueprint.md) and the changelog.
- `npm run check` passed, and the file paths in the plan were checked against `main`.
- **Still open when it merged:** GitHub Sponsors, the final Zeffy form and the private way to ask for help. The plan stayed a draft.

## Video idea

- **Worth a video:** not on its own. It could join a video about the free version.
- **The one idea:** say who receives the money wherever you ask for it
- **Opening:** you click "donate" for one project and the form names someone else
- **Show:** the draft README words and the line about Zeffy gifts
- **Facts it may use:** only from this entry
