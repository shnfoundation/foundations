---
title: How we built it
description: Extras that cost nothing until they are on, and what we measured.
date: 2026-12-30
tags: [building]
---

The most useful idea in Foundations is that an extra which is off adds nothing to your site. The plan is one line in one settings file for each extra, with the choice made while the site is built. The extras themselves are not in your copy yet.

## What we measured

We measured the template we had before and the first version of Foundations with the same script. The home page's styles went from 30.0 KB to 6.0 KB, and the About page's scripts from 65.4 KB to 0.6 KB, both compressed.

## What went wrong

A page could say it was for staff only, but nothing checked that when someone visited. No site was affected, because no real sign-in service existed yet. A test with a real server showed the problem, and every visit is now checked.

The longer story is in the [build story](https://github.com/shnfoundation/foundations/tree/main/docs/case-study) on GitHub.
