---
pr: 33
title: Planning a fix that a normal update cannot give
url: https://github.com/shnfoundation/foundations/pull/33
merged: 2027-01-02
commit: 009ec80876714edd6867699b2d6d96cf0bbd6d24
steps: none
agent_minutes: not recorded
person_minutes: not recorded
time_basis: not recorded
---

# Planning a fix that a normal update cannot give

## In short

There is now an approved plan for fixing known weaknesses in packages that Foundations brings in, meaning other people's code that it installs. This change adds the plan only: nothing is fixed by it.

## Why we did it

A site built on Foundations installs what Foundations installs. A small organization is unlikely to spot or repair a weak package on its own.

## How it was built

1. **Check whether updating is enough.** It was not: the newest versions of the packages that bring the weak ones in still ask for them.
2. **Plan to name the fixed versions in Foundations**, and try that in a throwaway copy before writing it into the plan.
3. **Plan how sites receive them.** An upgrade has to add them without undoing choices a site has made.
4. **Review the plan for gaps and try to break it** before approval, and put the findings into it.

## Decisions

- **Foundations names the fixed versions itself.** Turned down: a normal update, which does not help, and forcing fixes automatically, which goes back to much older major versions.
- **Upgrades carry them to sites under rules of their own.** Why: the existing rules would skip a fix a site never had.

## What went wrong

The obvious fix, updating, does not work here. The review of the pull request also found that the changelog line was missing, and it was added.

## Try it yourself

In your own project, run `npm audit` and read what it reports. It only reads and reports.

## For developers

- [Pull request 33](https://github.com/shnfoundation/foundations/pull/33) and [issue 32](https://github.com/shnfoundation/foundations/issues/32).
- **Time:** not measured, as the Build notes say.
- **Still open when it merged:** the whole build, which the developer asked to hold.

## Video idea

- **Worth a video:** not on its own. It should wait for the entry about the fix.
- **The one idea:** when updating is not enough, a base has to pass its fix on
- **Opening:** you update everything and the warning is still there
- **Show:** not until the fix is built
- **Facts it may use:** only from this entry
