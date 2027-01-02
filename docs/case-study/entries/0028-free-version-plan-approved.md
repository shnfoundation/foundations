---
pr: 28
title: The free version plan is approved
url: https://github.com/shnfoundation/foundations/pull/28
merged: 2027-01-01
commit: eb9039d4f562ff3c2733ba4b56a3bb6505afe55e
steps: none
agent_minutes: not recorded
person_minutes: not recorded
time_basis: not recorded
---

# The free version plan is approved

## In short

The plan for the free version of Foundations and for handing a site over is now marked approved and has its own issue. None of it was built by this change.

## Why we did it

A draft can still change. Recording the approval and linking an issue gives the work one agreed starting point.

## How it was built

1. **Change the record's front matter**, the few lines of facts at the top of the file. The plan's words stay as they were.

From [`docs/devrelay/2026-12-30-foundations-free-version-and-handover-blueprint.md`](https://github.com/shnfoundation/foundations/blob/eb9039d4f562ff3c2733ba4b56a3bb6505afe55e/docs/devrelay/2026-12-30-foundations-free-version-and-handover-blueprint.md#L1-L12):

```yaml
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
```

2. **Update the published page** from the record, so both show the same plan.
3. **Add the changelog line.**

## Decisions

- **The issue link is kept only in the front matter.** Turned down: putting it in the plan's text. Why: the plan's text stays untouched.

## What went wrong

The published page had fallen behind the record and still showed the plan's first version. Updating its status meant bringing its words up to date too.

## Try it yourself

Open [the plan](https://github.com/shnfoundation/foundations/blob/eb9039d4f562ff3c2733ba4b56a3bb6505afe55e/docs/devrelay/2026-12-30-foundations-free-version-and-handover-blueprint.md) and find its status, date and issue at the top.

## For developers

- [Pull request 28](https://github.com/shnfoundation/foundations/pull/28) and [issue 27](https://github.com/shnfoundation/foundations/issues/27).
- **Time:** the Build notes say "under an hour", estimated. That is not one figure, so no minutes are recorded.
- The plan's companion briefs keep their own approvals.

## Video idea

- **Worth a video:** not on its own. It could join a video about the free version.
- **The one idea:** a published copy of a plan can fall behind the file it came from
- **Opening:** two people read "the plan" and see different things
- **Show:** the status line changing from draft to approved
- **Facts it may use:** only from this entry
