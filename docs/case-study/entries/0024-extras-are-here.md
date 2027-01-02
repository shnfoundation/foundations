---
pr: 24
title: The website now says the extras are here
url: https://github.com/shnfoundation/foundations/pull/24
merged: 2027-01-01
commit: 17c6e5803f6e768febd8b1ff1f5b2dd5991ee672
steps: none
agent_minutes: 10
person_minutes: not recorded
time_basis: estimated
---

# The website now says the extras are here

## In short

The Foundations website said that sign-in, the contact form and the other extras were still coming. They had already shipped. The site now says they come with every new copy and stay off until you turn them on.

## Why we did it

A small organization deciding whether to use Foundations could have read the website and concluded that a contact form was not available yet. All the extras had been in every new copy since pull request 10.

## How it was built

1. **Find every place that makes the claim.** It was on the features page and also in two blog posts, one of which appears on the home page.
2. **Rewrite the features page section.** The heading drops "Coming next", and the words say what an extra costs while it is off and point to the guide.

From [`src/content/pages/features.mdx`](https://github.com/shnfoundation/foundations/blob/17c6e5803f6e768febd8b1ff1f5b2dd5991ee672/src/content/pages/features.mdx#L31-L43):

```mdx
<Text title="Extras you switch on" look="band">

These come with your copy. Each is off until you want it, and adds nothing to your site while it is off. Most need an account with another service, which has its own prices.

- **Sign-in and roles**, with a page where staff manage people
- **A database** that remembers each person's role, with changes checked before they are applied
- **A contact form** that sends messages to your email
- **Error reports**, so a visitor can give you a number to look up
- **Install on a phone**, with pages that still open offline. This one needs no account.

The [guide to extras](https://github.com/shnfoundation/foundations/blob/main/docs/guides/turn-on-features.md) shows how to turn each one on.

</Text>
```

3. **Update the posts without moving them.** The "What is coming next" post is now "Extras you can switch on". It keeps its address and first date and shows that it was updated, so old links still work.

## Decisions

- **The post keeps its address and first date.** Turned down: not recorded. Why: links to it still work.
- **The "Upgrades" card was left alone.** Why: the safe updates work decides what it says.

## What went wrong

The same outdated claim was in two posts as well as the features page, so changing one page would not have been enough. The review had no findings.

## Try it yourself

Open the Features page of a site built from this version and read "Extras you switch on". Then follow its link to the guide to extras.

## For developers

- [Pull request 24](https://github.com/shnfoundation/foundations/pull/24), part of the work on issue 2.
- **Time:** about 10 minutes, estimated. The Build notes do not say whose time, so it is recorded as agent time.
- Changed: `src/content/pages/features.mdx` and two posts in `src/content/posts/`.
- `npm run check`, `npm run content:check` and the page checks passed on the developer's machine.

## Video idea

- **Worth a video:** not on its own. It could join a video about the extras.
- **The one idea:** when a feature ships, search for every page that still says "coming soon"
- **Opening:** you almost skip a tool because its own website says the thing you need is not ready
- **Show:** the heading before and after, and the two posts that said the same
- **Facts it may use:** only from this entry
