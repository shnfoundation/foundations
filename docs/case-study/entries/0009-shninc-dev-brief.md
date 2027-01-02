---
pr: 9
title: A plan for the project's own web address, and how to say SHN Inc.
url: https://github.com/shnfoundation/foundations/pull/9
merged: 2026-12-30
commit: c8ee1741f3fe66582a0b48a400dd2052a0ad0ca4
steps: none
agent_minutes: 20
person_minutes: not recorded
time_basis: estimated
---

# A plan for the project's own web address, and how to say SHN Inc.

## In short

There is now an approved plan for putting the Foundations site at `foundations.shninc.dev`. The project also says how to pronounce SHN Inc.: S-H-N Inc. Nothing went online with this change.

## Why we did it

Putting a site at its own address takes several steps in other services, where a wrong click can be hard to spot. The plan writes them down click by click, with checks for afterwards and a way back. The pronunciation note is there so that `shninc` is not read as one word.

## How it was built

1. **Record where things stand.** The plan starts with a dated table of what the address and the hosting did that day.
2. **Say who does what.** Steps in the hosting account belong to the developer. An agent runs others, after a yes.
3. **Write checks that can pass or fail.** Notice that each one names an address or an action and what should be seen there.

From [`docs/devrelay/2026-12-29-foundations-shninc-dev-brief.md`](https://github.com/shnfoundation/foundations/blob/c8ee1741f3fe66582a0b48a400dd2052a0ad0ca4/docs/devrelay/2026-12-29-foundations-shninc-dev-brief.md#L69-L74):

```md
- [ ] `https://shn-foundations.netlify.app/version.json` shows stage `production` and the commit of `origin/production`.
- [ ] `dig` shows `foundations.shninc.dev` resolving and `v=spf1 -all` on `shninc.dev`, and neither the apex nor `www` serves this site.
- [ ] `https://foundations.shninc.dev/version.json` loads with a valid certificate and the same commit and stage as the first check.
- [ ] The home page there has no "Test site" label and no `noindex` tag, and a made-up path returns 404.
- [ ] `https://main--shn-foundations.netlify.app/` still shows stage `staging`, the label and `noindex`.
- [ ] The Release action, run from `main` with "Show what would go live", ends with "Nothing to release".
```

4. **Say how to go back.** A short section undoes each part.
5. **Add the naming rule for agents.** One line in `AGENTS.md` asks them to write "SHN Inc." in Foundations itself, and to leave domain and repository names as they are.

## Decisions

- **The site goes on a subdomain**, an address with a word in front of the domain. Turned down: the bare domain, `shninc.dev`. Why: it stays free for later work.
- **The release script keeps using the host's `.netlify.app` address.** Turned down: giving it the new domain. Why: no code has to change.
- **A staging subdomain is optional.** A staging address is where changes are tried first, and one already works without any setup.
- **The naming rule applies only in Foundations itself.** Why: `AGENTS.md` is shared with sites, which get the line when they upgrade.

## What went wrong

The domain's DNS, the records that say where an address leads, moved while the plan was being written. The route had to be checked again and rewritten: the first draft added one record at the domain's old provider, and the final one uses the host's DNS.

## Try it yourself

Open [the plan](https://github.com/shnfoundation/foundations/blob/c8ee1741f3fe66582a0b48a400dd2052a0ad0ca4/docs/devrelay/2026-12-29-foundations-shninc-dev-brief.md) and read the "Rollback" section. For each way something could go wrong, you should find a way back.

## For developers

- [Pull request 9](https://github.com/shnfoundation/foundations/pull/9)
- **Time:** about 20 minutes of writing and revising, estimated from the publish and commit times. The notes do not say whose time it was; it is recorded here as agent time.
- Documents only: no code, DNS or hosting setting changed, and nothing was deployed.
- The Claude review found no issues.
- **Still open when it merged:** the plan was approved and not started, and no issue was linked. Its table of where things stand is a snapshot from 2026-12-29.

## Video idea

- **Worth a video:** not on its own. It could join a video about putting the site online.
- **The one idea:** write the way back before you change where an address points
- **Opening:** you are about to move a web address and are not sure you can undo it
- **Show:** the list of checks and the rollback section
- **Facts it may use:** only from this entry
