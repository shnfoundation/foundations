---
pr: 4
title: A guide to using the build story
url: https://github.com/shnfoundation/foundations/pull/4
merged: 2026-12-29
commit: 24e8c43788e066c61e09da59016dfc36e5a216b9
steps: none
agent_minutes: not recorded
person_minutes: 2
time_basis: estimated
---

# A guide to using the build story

## In short

The folder that holds these guides now opens with a page that explains them: how to read them, what to say to an agent to get one, and how to keep them safe to publish.

## Why we did it

The skill from pull request 3 told a coding agent what to do. A person who opened the folder had nothing to read. This page is for that person.

## How it was built

1. **Put the page where people look.** GitHub shows a file named `README.md` when someone opens a folder, so the guide has that name.
2. **Start with the reader.** The first table says which parts to read if you are curious, learning, or a developer.
3. **Give words to say, not commands to type.** The second table lists plain requests, such as "Catch up the build story", and what each one gives you.
4. **Explain each error.** A table near the end lists what the checker may say and what to do about it.
5. **Try everything in it.** Each command was run before the change was merged, and each message was checked against the program.

## Decisions

- **The page sits with the guides.** Turned down: putting it in `docs/guides/` with the guides for site owners. Why: a site made from Foundations does not need the build story, and can remove the page and the guides together.

## What went wrong

Nothing did. The review had no findings.

## Try it yourself

Open [the page](https://github.com/shnfoundation/foundations/blob/24e8c43788e066c61e09da59016dfc36e5a216b9/docs/case-study/README.md) and find the row that describes you in the first table. Then read only those parts of any guide.

## For developers

- [Pull request 4](https://github.com/shnfoundation/foundations/pull/4)
- **Time:** not recorded. The first commit to the merge took 1 minute, but that leaves out the work before the commit. People's time was about 2 minutes, estimated afterwards and confirmed by the person.
- `AGENTS.md` and the skill point to the page. Keep it in step when the skill changes.

## Video idea

- **Worth a video:** not on its own. It could join a video about pull request 3.
- **The one idea:** write the page for the person who opens the folder
- **Opening:** you open a folder and cannot tell what is in it
- **Show:** the folder on GitHub before and after
- **Facts it may use:** only from this entry
