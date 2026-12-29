# The build story: how to use it

This folder tells how Foundations was built, one merged pull request at a time. The `build-story` skill writes it. You ask in plain words, and your coding agent does the rest.

## Reading it

Start with `log.md`, which lists every entry, oldest first, with the time each one took. It appears after the first entry is written. The entries are in `entries/`.

| If you are | Read |
| --- | --- |
| Curious, or from another nonprofit | "In short" and "Why we did it" |
| Learning to build | "How it was built" and "Try it yourself" |
| A developer | "Decisions", "What went wrong" and "For developers" |

## Writing it

Open this repository in your coding agent and say what you want:

| Say | What you get |
| --- | --- |
| "Document pull request 12" | One entry for that pull request |
| "Catch up the build story" | An entry for every merged pull request that has none |
| "Which pull requests aren't documented yet?" | A list, with nothing written |
| "Make an OnCue video from entry 12" | OnCue drafts a story from the entry for you to approve |

In Claude Code you can also type `/build-story`. In any other agent, ask it to follow `.claude/skills/build-story/SKILL.md`.

### What happens

1. **Merge your pull request.** Entries are written afterwards, so they can include what the review found.
2. **Ask for the entry.** The agent reads the pull request's Build notes, code and review comments, then writes the guide.
3. **Read it.** Check that it sounds right and that the reasons are true. The agent may ask about a decision nobody wrote down.
4. **Approve it.** The entries arrive as their own pull request, labelled `build-story`. Merge it when you are happy. That pull request does not get an entry of its own.

### Getting a good entry

An entry is only as good as the Build notes in the pull request. Before you merge, make sure they give:

- **Time:** how long it took you and the agent, and whether that was measured or estimated
- **Challenges:** what went wrong and what fixed it
- **Decisions:** what you chose, what you turned down, and why
- **Changes from the plan**

Anything missing is written as "not recorded". The agent does not guess.

## Videos

Every entry ends with a "Video idea" that says whether it is worth a video and gives the facts for one. The entries can become a series of short build videos while the work is still going on. OnCue has to be installed, and nothing is posted unless you say so.

## Keep it safe to publish

This repository is public. Entries must not contain keys, passwords, email addresses, account details or the names of people who did not agree to be named. The checker catches common key formats and email addresses, but please read each entry before you merge it.

## For developers

You need Node 22.18 or newer, and nothing to install. Run these from the repository root:

```bash
# Check every entry
node .claude/skills/build-story/scripts/story.ts check

# Rebuild log.md
node .claude/skills/build-story/scripts/story.ts index

# List merged pull requests with no entry (needs the GitHub CLI)
gh api "repos/{owner}/{repo}/pulls?state=closed&per_page=100" --paginate --slurp | node .claude/skills/build-story/scripts/story.ts missing

# Test the checker
node --test .claude/skills/build-story/scripts/test-story.ts
```

| The check says | Do this |
| --- | --- |
| the quoted code differs from the repository | Copy the lines again from the merge commit |
| commit … is not in this clone | Run `git fetch`, then check again |
| the link must use this entry's merge commit | Link to the merge commit, not an earlier one |
| time_basis: does not match the minutes | Use `not recorded` only when both times are missing |
| it seems to contain a secret key | Remove it, and replace the key if it is real |

Edit the entries, never `log.md`, which is rebuilt each time. The entry layout is in `.claude/skills/build-story/assets/entry.md`.

## Making your own site from Foundations?

You do not need this folder or the skill. Delete `docs/case-study/`, `.claude/skills/build-story/` and the "After a pull request merges" section in `AGENTS.md`.
