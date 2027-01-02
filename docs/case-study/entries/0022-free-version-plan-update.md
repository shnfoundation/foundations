---
pr: 22
title: The free version plan caught up with what had merged
url: https://github.com/shnfoundation/foundations/pull/22
merged: 2027-01-01
commit: 28de4daed8d219adca64cbfd8cb226ebc0d61430
steps: none
agent_minutes: not recorded
person_minutes: not recorded
time_basis: not recorded
---

# The free version plan caught up with what had merged

## In short

The draft plan for offering Foundations free, and for handing sites over to their owners, now matches what is really in the code. It is still a draft, and nothing in it was built by this change.

## Why we did it

The plan was written while sign-in was still waiting to be merged, and several guides have arrived since. A plan that describes the past sends the next person after work that is already done.

## How it was built

1. **Check each claim against `main`.** Every file the plan says it changes is there, and every file it calls new is not.
2. **Drop what is no longer waiting.** Pull request 10 had merged, so nothing is described as waiting for it. The build order stayed the same.
3. **Shrink work that is partly done.** The new service guides cover most of one step, so the checklist and the backup guide now link to them and do not repeat them.
4. **Add the risks that showed up.** Several pages still promised automatic updates, GitHub's check failed once sign-in was on, and there was no published version to upgrade to yet.
5. **Ask, do not guess.** Four choices that only the developer can make are listed as open questions.

## Decisions

- **Anything that needs the developer's choice is an open question.** Turned down: guessing an answer. Why: the choice is the developer's.
- **The three briefs that go with the plan were left alone.** Why: they are reviewed separately.

## What went wrong

The hard part was telling apart what the three briefs already cover from what nobody had picked up, such as the website's features page. Two files were also missing from the plan's list: the setup test, and the default words that upgrades can reach.

## Try it yourself

Open [the plan](https://github.com/shnfoundation/foundations/blob/28de4daed8d219adca64cbfd8cb226ebc0d61430/docs/devrelay/2026-12-30-foundations-free-version-and-handover-blueprint.md) and read "Open questions". Each says which steps need the answer, or what would change.

## For developers

- [Pull request 22](https://github.com/shnfoundation/foundations/pull/22), which refers to [issue 2](https://github.com/shnfoundation/foundations/issues/2)
- **Time:** the notes say "Under an hour, estimated", so no number of minutes is recorded.
- Only the plan and the changelog changed. `npm run check` passed.
- **Still open when it merged:** the four questions. [Pull request 26](https://github.com/shnfoundation/foundations/pull/26) later put the developer's answers into the plan.

## Video idea

- **Worth a video:** not on its own
- **The one idea:** a plan is only useful while it is true
- **Opening:** you pick up a plan and half of it has already happened
- **Show:** the old waiting note, the updated risks and the open questions
- **Facts it may use:** only from this entry
