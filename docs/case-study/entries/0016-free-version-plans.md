---
pr: 16
title: Plans for the free version of Foundations
url: https://github.com/shnfoundation/foundations/pull/16
merged: 2026-12-31
commit: 26f16da715dd704c7e27ea239e47bf3eecac23ff
steps: none
agent_minutes: not recorded
person_minutes: not recorded
time_basis: not recorded
---

# Plans for the free version of Foundations

## In short

There is now a written plan for giving Foundations away free, so a nonprofit, a church or anyone else knows what to expect and can later move their site without depending on SHN Inc. Three short specs go with it. Nothing is built from them yet.

## Why we did it

An organization that takes a free website needs to know what may cost money, what help there is, and whether it can leave. The plan sets out how to answer those before any of it is built.

## How it was built

1. **Write the goal so it can be tested.** Someone who is not a developer should set up a site, restore it from a backup and move it away, using only the guides.
2. **Write one plan with ordered steps.** Each step says why it is there and how to check it.
3. **Give each larger piece its own short spec:** a skill that gives a site its own basic workflow, updates that are checked and tried before they are applied, and running on Vercel, Cloudflare and Node hosts.
4. **Name what has to come first.** All of it waits for sign-in and the database, in [pull request 10](https://github.com/shnfoundation/foundations/pull/10).
5. **Review the plans and close the gaps** before merging.

## Decisions

- **The free version is for anyone, and donations are asked for but never required.** Turned down: not recorded. Why: nothing is locked or held back.
- **No support comes with it.** Custom fixes are paid work.
- **Every new site gets its own workflow unless its owner opts out.** Why: a moved site then does not call back to this repository.
- **Nothing updates by itself.** An owner asks, and the update is tried on a throwaway copy first.
- **Prices and customer details are kept elsewhere.** Why: this repository is public.

## What went wrong

The review found two traps in the plans. A Sponsor button added here would be copied into every new site, so setup has to remove it. And releases fail today on hosts other than Netlify.

## Try it yourself

Read [the plan](https://github.com/shnfoundation/foundations/blob/26f16da715dd704c7e27ea239e47bf3eecac23ff/docs/devrelay/2026-12-30-foundations-free-version-and-handover-blueprint.md) and pick one step. Its "Verify" line says how you would know it was done.

## For developers

- [Pull request 16](https://github.com/shnfoundation/foundations/pull/16)
- **Time:** not measured.
- The specs: [own workflow](https://github.com/shnfoundation/foundations/blob/26f16da715dd704c7e27ea239e47bf3eecac23ff/docs/devrelay/2026-12-30-foundations-own-workflow-brief.md), [safe updates](https://github.com/shnfoundation/foundations/blob/26f16da715dd704c7e27ea239e47bf3eecac23ff/docs/devrelay/2026-12-30-foundations-safe-updates-brief.md) and [more hosts](https://github.com/shnfoundation/foundations/blob/26f16da715dd704c7e27ea239e47bf3eecac23ff/docs/devrelay/2026-12-30-foundations-more-hosts-brief.md).
- This change is documents only. The plan was marked draft and the specs were awaiting approval.

## Video idea

- **Worth a video:** not on its own. It could open a video about the features these plans lead to.
- **The one idea:** free software should say how you can leave
- **Opening:** you get a free website and do not know what happens if you need to move it
- **Show:** the goal, the list of steps and one "Verify" line
- **Facts it may use:** only from this entry
