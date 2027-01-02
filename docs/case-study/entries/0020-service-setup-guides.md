---
pr: 20
title: Setup guides for Clerk, Supabase, Resend and Axiom
url: https://github.com/shnfoundation/foundations/pull/20
merged: 2026-12-31
commit: cd85c1556f5c21101aebe41dba445549c9188280
steps: none
agent_minutes: 30
person_minutes: not recorded
time_basis: estimated
---

# Setup guides for Clerk, Supabase, Resend and Axiom

## In short

Each outside service that an extra uses now has its own guide. It goes from having no account to a working feature on a test site and then on the real one.

## Why we did it

Turning on sign-in or a contact form means opening accounts, copying keys and adding records to a web address. The guides say where each key comes from, where it goes, how to check it and the common traps.

## How it was built

1. **Write one file per service.** Clerk for sign-in, Supabase for the database, Resend for the contact form and Axiom for error reports.
2. **Keep testing and the real site apart.** Each guide sets up a test side first, then a real one, with different keys.
3. **Say how to check.** Each guide ends the setup with something to see, such as an entry in Axiom or a message in an inbox, and then lists the traps.
4. **Link them from the places people already look.** The list of guides and the guide to turning extras on both point to them.

## Decisions

- **One file per service.** Turned down: not recorded. Why: not recorded.
- **The names of screens in each service come from a setup done by hand.** They were not checked again in every dashboard.

## What went wrong

- **Writing the guides uncovered a fault.** A site with an extra switched on in `site.config.ts` failed GitHub's check, which has no keys, so a release was refused. It was not fixed here. The guides said so, and [pull request 23](https://github.com/shnfoundation/foundations/pull/23) fixed it.
- **A database command needed `--yes`.** A review said an agent could not run it without that flag. The version of the tool that releases use had run it without one, but the flag was added, with a line to check the project first.
- **Axiom can stay empty.** Only pages that run on a server send reports, so the guides name which page to open.
- **The changelog line was missing** when a review first looked, and was then added.

## Try it yourself

Open [the list of guides](https://github.com/shnfoundation/foundations/blob/cd85c1556f5c21101aebe41dba445549c9188280/docs/guides/README.md), pick one service and read its "Common traps" table. It tells you what can go wrong before you have made an account.

## For developers

- [Pull request 20](https://github.com/shnfoundation/foundations/pull/20)
- **Time:** about half an hour, estimated. The notes do not say how it splits between the agent and people, so it is recorded here as agent time.
- The guides: [`docs/guides/clerk.md`](https://github.com/shnfoundation/foundations/blob/cd85c1556f5c21101aebe41dba445549c9188280/docs/guides/clerk.md), [`docs/guides/supabase.md`](https://github.com/shnfoundation/foundations/blob/cd85c1556f5c21101aebe41dba445549c9188280/docs/guides/supabase.md), [`docs/guides/resend.md`](https://github.com/shnfoundation/foundations/blob/cd85c1556f5c21101aebe41dba445549c9188280/docs/guides/resend.md) and [`docs/guides/axiom.md`](https://github.com/shnfoundation/foundations/blob/cd85c1556f5c21101aebe41dba445549c9188280/docs/guides/axiom.md).
- Documentation only. The notes say links from the features guide were still to come, and they were added before the merge, once [pull request 19](https://github.com/shnfoundation/foundations/pull/19) was in.

## Video idea

- **Worth a video:** not on its own. It could join a video about pull request 19.
- **The one idea:** writing the steps down is a good way to find what is broken
- **Opening:** you follow a service's setup and do not know which key goes where
- **Show:** a key table, a "Common traps" table and the known problem a guide admitted
- **Facts it may use:** only from this entry
