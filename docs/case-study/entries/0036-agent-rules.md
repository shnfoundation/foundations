---
pr: 36
title: Two rules every agent now reads
url: https://github.com/shnfoundation/foundations/pull/36
merged: 2027-01-02
commit: 0ab8f9aad25f721b722b9e15f7e31a14db781059
steps: none
agent_minutes: not recorded
person_minutes: not recorded
time_basis: not recorded
---

# Two rules every agent now reads

## In short

Coding agents working on Foundations are now told that the live site is hidden from search engines on purpose until launch. They are also told to write a build story entry for every merged pull request without waiting to be asked.

## Why we did it

The plan and the website brief already said the site was hidden, but an agent may open neither, and every agent reads `AGENTS.md`. The build story rule only said to offer an entry, and the log fell behind.

## How it was built

1. **Put each rule where agents look.** Both went into `AGENTS.md`.
2. **Think about who else gets the file.** New sites receive `AGENTS.md` too, so the search line starts with "In Foundations itself". Setup removes the build story section from new sites.
3. **Make the skill agree.** The `build-story` skill now says the same as the rule.

## Decisions

- **Say who the search rule is for.** Why: new sites receive the same file.
- **Give no launch date.** Why: none is set.
- **Merging entries still needs the developer's yes.** The reason was not recorded.

## What went wrong

Nothing went wrong in the change. The build story rule was added after the pull request was opened.

## Try it yourself

Open [`AGENTS.md`](https://github.com/shnfoundation/foundations/blob/0ab8f9aad25f721b722b9e15f7e31a14db781059/AGENTS.md) and read the last section. You should find who writes an entry, and which pull requests get none.

## For developers

- [Pull request 36](https://github.com/shnfoundation/foundations/pull/36). Files: `AGENTS.md`, `.claude/skills/build-story/SKILL.md` and `CHANGELOG.md`.
- **Time:** the Build notes say "a few minutes of agent time, estimated". That is not a figure, so no minutes are recorded.
- No code changed.

## Video idea

- **Worth a video:** not on its own. It could join the video about pull request 3.
- **The one idea:** a habit that is only offered gets skipped
- **Opening:** the log of what you built stopped after three entries
- **Show:** the old and new sentence in the rules
- **Facts it may use:** only from this entry
