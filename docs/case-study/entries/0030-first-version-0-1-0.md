---
pr: 30
title: Calling the first release 0.1.0
url: https://github.com/shnfoundation/foundations/pull/30
merged: 2027-01-02
commit: 0989d0fd71adde7efbece74b1b8a436e621b5d10
steps: none
agent_minutes: 5
person_minutes: not recorded
time_basis: estimated
---

# Calling the first release 0.1.0

## In short

Foundations' files said version 1.1.0, although nothing had ever been released. They now say 0.1.0, which will be the first release. This change released nothing.

## Why we did it

A version number tells a site which updates it has. One that was never released would mislead the people upgrading, and a guide already pointed to it.

## How it was built

1. **Change the number where the project records it:** `package.json`, `package-lock.json` and `foundations.json`, which the upgrade command reads.

From [`foundations.json`](https://github.com/shnfoundation/foundations/blob/0989d0fd71adde7efbece74b1b8a436e621b5d10/foundations.json#L1-L5):

```json
{
  "$comment": "Written by Foundations. `npm run upgrade` reads this to know what it may change.",
  "version": "0.1.0",
  "repository": "https://github.com/shnfoundation/foundations.git",
  "core": [
```

2. **Rename the first version in the changelog** and keep it marked as not released.
3. **Replace a version number in a guide with a date.** "Before version 1.1.0" pointed at a version that never existed.

## Decisions

- **The first release is 0.1.0.** Version 1.0.0 waits until a non-developer has tested the setup guide.
- **The version fix went in on its own.** Turned down: the plan's single pull request with the header settings. Why: the reason was not recorded beyond putting this first.

## What went wrong

The change itself was simple, but it has a catch: a copy made while the files said 1.1.0 will not move to 0.1.0 by itself, because that is a lower number. Its `foundations.json` has to be set by hand once `v0.1.0` is tagged.

## Try it yourself

Open `foundations.json` in your copy and read its `version`. If it says 1.1.0, note that it needs setting by hand after the first release.

## For developers

- [Pull request 30](https://github.com/shnfoundation/foundations/pull/30)
- **Time:** about 5 minutes, estimated. The Build notes do not say whose time, so it is recorded as agent time.
- The upgrade tests and `docs/architecture.md` still use 1.1.0 as an example number.
- **Still open when it merged:** no tag had been made.

## Video idea

- **Worth a video:** not on its own. It could join a video about releases.
- **The one idea:** going back a version number does not happen by itself
- **Opening:** your site says it is newer than anything ever released
- **Show:** the version line before and after
- **Facts it may use:** only from this entry
