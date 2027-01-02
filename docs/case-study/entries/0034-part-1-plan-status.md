---
pr: 34
title: Bringing the part 1 plan up to date with what is really left
url: https://github.com/shnfoundation/foundations/pull/34
merged: 2027-01-02
commit: 252df01b9c323ca4d3d2ac7dc9e52a7282f7d811
steps: part 1 (status notes only, no box newly ticked)
agent_minutes: not recorded
person_minutes: not recorded
time_basis: not recorded
---

# Bringing the part 1 plan up to date with what is really left

## In short

The plan for the first part of Foundations now says, for every open item, what is done and what is still missing. It changes the record only, not how Foundations works.

## Why we did it

Several lines in the plan were out of date. Someone reading it could not tell what had been proven and what had only been tried on one computer.

## How it was built

1. **Compare the plan with what can be seen.** GitHub and the hosting were checked on 2027-01-02, including run logs and the live pages.
2. **Tick a box only when its whole wording is proven.** None of the open ones passed that test.
3. **Write down what is missing.** Each open step and check got a dated note, and the wording of the items themselves was left as it was.

## Decisions

- **A box stays open unless its whole wording is proven.** Turned down: ticking an item that is partly done. The reason was not recorded beyond the rule itself.

## What went wrong

Two failures did not show in any required check. One is that the check for content changes had never run on GitHub: GitHub blocks the way it is triggered on public repositories unless a setting allows it. This change records that and does not fix it. The plan also found that the build story's log held only 3 of the merged pull requests.

## Try it yourself

Open the [part 1 plan](https://github.com/shnfoundation/foundations/blob/252df01b9c323ca4d3d2ac7dc9e52a7282f7d811/docs/devrelay/2026-12-29-foundations-part-1-blueprint.md) and read one note that starts with "Blocked". You should be able to tell what has been shown and what has not.

## For developers

- [Pull request 34](https://github.com/shnfoundation/foundations/pull/34) and [issue 1](https://github.com/shnfoundation/foundations/issues/1).
- **Time:** not measured, as the Build notes say.
- The live site is hidden from search engines on purpose until it is launched. The plan and the website brief now say so.
- **Still open when it merged:** the items the notes describe, including the content check on GitHub.

## Video idea

- **Worth a video:** not on its own. It could join a video about checking your own claims.
- **The one idea:** done means proven, not tried once
- **Opening:** a plan says one thing and the website does another
- **Show:** an open box with its dated note
- **Facts it may use:** only from this entry
