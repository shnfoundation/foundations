# Everyday changes

| To change                                                   | Edit                                                         |
| ----------------------------------------------------------- | ------------------------------------------------------------ |
| Name, web address, menu                                     | `site.config.ts`                                             |
| Phone, email, street address, opening hours                 | `contact` in `site.config.ts`                                |
| The words of a page                                         | its file in `src/content/pages/`                             |
| Small words, such as "Menu" and "Next", or another language | `src/content/words.json`, and `language` in `site.config.ts` |
| Colours and font                                            | [Change the look](change-the-look.md)                        |
| Extras that are on or off                                   | the switches in `site.config.ts`                             |

## Write a post

Make a file such as `src/content/posts/food-drive.md`. Its name becomes its address: `/blog/food-drive/`.

```md
---
title: Food drive this Saturday
description: Bring canned food to the pantry between 9 and noon.
date: 2027-01-05
tags: [pantry, events]
---

Write the post here.
```

You can add `author`, `updated`, `draft: true`, and a picture with `image` and `imageAlt`.

The date does not hold a post back. A post with a later date shows as soon as it is released, so use `draft: true` until it is time.

## Turn something on

`npm run status` shows what is on and which keys are missing. It never shows a key.

[Turn on extras](turn-on-features.md) has the steps for each one. When you turn something on in `site.config.ts`, its keys go in your `.env` file on your own computer, and in Netlify under **Environment variables** for the site itself. Use test keys for the test site and real keys only for production. Never put a key in chat, in a pull request or in `site.config.ts`.

## Words from an agent

An agent can write posts and change words by itself, and you still decide. It works on a branch that starts with `content/` and opens a pull request. Such a branch may change only words and pictures. If it touches anything else, leaves out a title or forgets to describe a picture, it is refused with the reason. If your repository is public, [allow this check](set-up.md#6-let-github-check-an-agents-words) once first.

The check starts only when the pull request changes a page, a post or `src/content/words.json`. So a `content/` branch that changes only code, or only pictures, is not checked: look at those yourself before you merge. A change that mixes words and code is still checked, and refused.

**Do not make Content check a required check on GitHub.** When it has nothing to check it does not start, and GitHub would wait for it for ever and block the merge. A refusal is a red cross. It does not lock the merge button, so look before you merge.

`cms-publish.json` tells agents such as [cm-agent](https://github.com/shawn-sandy/cm-agent) which fields there are. If you change `src/content.config.ts`, update it with:

```bash
npm run content:check -- --update-spec
```

## Save it

Save changes on a branch, open a pull request, look at the preview Netlify makes, and merge it. It then shows on the test site. See [Test and release](test-and-release.md).
