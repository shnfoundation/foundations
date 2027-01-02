---
pr: 29
title: The setup steps that were only done by hand
url: https://github.com/shnfoundation/foundations/pull/29
merged: 2027-01-02
commit: a70d27a331c95f5db664dbabb2bce0a2b8bf9784
steps: none
agent_minutes: 20
person_minutes: not recorded
time_basis: estimated
---

# The setup steps that were only done by hand

## In short

Some steps needed to put a site live had been done by hand and never written down. The setup guides now have them, and they say which steps have not been tried.

## Why we did it

Someone setting up a site from the guides alone would have met screens and errors the guides did not mention. That is hardest on a small organization with no developer to ask.

## How it was built

1. **Write down what happened at go-live**, including the DNS records (the entries that tell the internet where a domain's services are) and the error seen when two sign-in values are swapped.
2. **Put each step where its reader will be.** Google and GitHub sign-in went in the Clerk guide, deleting an old database project in the Supabase guide.
3. **Explain protecting a domain from fake email** in the main set-up guide, since it matters with or without an email service.

From [`docs/guides/set-up.md`](https://github.com/shnfoundation/foundations/blob/a70d27a331c95f5db664dbabb2bce0a2b8bf9784/docs/guides/set-up.md#L48-L53):

```markdown
| Record | Name     | Value                 | What it says                                                            |
| ------ | -------- | --------------------- | ----------------------------------------------------------------------- |
| SPF    | `@`      | `v=spf1 -all`         | No server may send mail as `example.org`                                |
| DMARC  | `_dmarc` | `v=DMARC1; p=reject;` | Refuse mail that shows `example.org` as its sender and fails the checks |

`@` means the domain itself. SPF checks a hidden return address, and DMARC checks the "From" line people see, so you want both. Keep only one SPF record on a name: if there is one, change it instead of adding another.
```

4. **Say how each claim is known.** Some steps were only read in the vendor's documentation, and some were only seen by hand.

## Decisions

- **Email protection went in the set-up guide.** Turned down: a new guide. Why: it applies with or without Resend.
- **No backup commands.** Why: they would overlap the backup guide in the free version plan.

## What went wrong

Google's current help differs from what was expected about an app in Testing mode, so the guide does not promise that the test-user list keeps others out. Clerk's documentation does not list its DNS records. The review found a missing changelog line, which had already been added.

## Try it yourself

Read [the email protection steps](https://github.com/shnfoundation/foundations/blob/a70d27a331c95f5db664dbabb2bce0a2b8bf9784/docs/guides/set-up.md#protect-a-domain-from-fake-email) and decide whether they fit a domain you know: they are only for a domain that sends no mail.

## For developers

- [Pull request 29](https://github.com/shnfoundation/foundations/pull/29)
- **Time:** about 20 minutes, estimated. The Build notes do not say whose time, so it is recorded as agent time.
- Documentation only: the Clerk, Resend, set-up and Supabase guides.
- **Never done, only checked in vendor documentation:** GitHub sign-in, publishing a Google app, `p=reject`, the JavaScript origin field and pausing a project.
- **Still open when it merged:** nobody had followed the new text from start to finish.

## Video idea

- **Worth a video:** not on its own. It could join a video about going live.
- **The one idea:** a guide should say which steps nobody has tried
- **Opening:** you follow a setup guide and the screen in front of you is not in it
- **Show:** the table of email records and a "We have not tried these steps" note
- **Facts it may use:** only from this entry
