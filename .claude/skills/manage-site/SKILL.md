---
name: manage-site
description: Makes everyday changes to a Foundations site from plain requests - opening hours, phone number, menu, words, news posts, and extras that are on or off. Use for "change our hours", "write a post about Saturday", "add this to the menu", "fix that typo", "what is turned on" or "what is missing".
license: MIT
---

# Everyday changes

`docs/guides/everyday-changes.md` says where everything is. Find what they mean, change it, check it and tell them. For a new page, use the `build-pages` skill. For colours, use `customize-design`.

## Steps

1. **Find it.** Hours, phone, email, address, name and menu are in `site.config.ts`. Words are in `src/content/`. If two things match, ask which.
2. **Change only that.** Do not tidy up around it.
3. **Check:** `npm run content:check` for words, and `npm run check` for anything else.
4. **Tell them** what it said before and what it says now. Then ask whether to save it.

## Posts

- Name the file after the title, in small letters with hyphens.
- Use today's date unless they give one. A later date does not hold a post back: use `draft: true` for that.
- Reuse topics from other posts before you make a new one.
- Write from what they told you. Never make up a fact, a quote or a name.

## Changes to words through a pull request

When you change only words and pictures, use a branch named `content/<short-name>` and open a pull request to `main`. Touch only `src/content/` and `public/images/`, save it with a commit, then run `npm run content:check -- --against origin/main`. A person reads it and merges it. Never merge it yourself. If cm-agent is installed, its publishing skill does this from `cms-publish.json`.

A change to `site.config.ts` is not a content change. Use another branch name for it.

## Extras

Run `npm run status` to see what is on and what is missing. Before you turn something on, say what it does, what it costs and which account it needs. Keys never go in chat: tell the person to put them in `.env` on their computer and in Netlify's environment variables, then run `npm run status` again. It says whether a key is there without showing it.

If there is no provider for what they want yet, say so.
