---
pr: 8
title: Claude can now review changes and answer on GitHub
url: https://github.com/shnfoundation/foundations/pull/8
merged: 2026-12-30
commit: abcfdab95925602e607cbbfd226462be3be71a7b
steps: none
agent_minutes: 10
person_minutes: not recorded
time_basis: estimated
---

# Claude can now review changes and answer on GitHub

## In short

Claude, an AI agent, can now look over proposed changes to Foundations on GitHub. Anyone working on the project can also ask it for help by writing `@claude` in a comment.

## Why we did it

The aim was to have Claude at hand where changes are discussed, for code review and for requests. The pull request does not record a problem that led to it.

## How it was built

1. **Let the installer write the files.** The Claude GitHub App's installer proposed two workflow files, which are instructions that GitHub runs by itself.
2. **Give each one a job.** `claude-code-review.yml` runs a review when a pull request is opened or updated. `claude.yml` waits to be mentioned.
3. **Start only when asked.** In the second file, notice that every line of the condition looks for `@claude`.

From [`.github/workflows/claude.yml`](https://github.com/shnfoundation/foundations/blob/abcfdab95925602e607cbbfd226462be3be71a7b/.github/workflows/claude.yml#L15-L21):

```yaml
    if: |
      (github.event_name == 'issue_comment' && contains(github.event.comment.body, '@claude')) ||
      (github.event_name == 'pull_request_review_comment' && contains(github.event.comment.body, '@claude')) ||
      (github.event_name == 'pull_request_review' && contains(github.event.review.body, '@claude')) ||
      (github.event_name == 'issues' && (contains(github.event.issue.body, '@claude') || contains(github.event.issue.title, '@claude')))
    runs-on: ubuntu-latest
    permissions:
```

4. **Keep the sign-in token out of the files.** Both workflows read it from GitHub's store of secrets.
5. **Hold the new files to the same checks.** They were formatted so that the project's checks would pass.

## Decisions

- **Only the two new files were formatted.** Turned down: changing a check. Why: the formatting removed one blank line from the end of each file, and what the workflows do stayed the same.

## What went wrong

The two files made by the installer failed Prettier, the project's formatting check. Running Prettier on those two files fixed it.

## Try it yourself

Read [the two workflow files](https://github.com/shnfoundation/foundations/tree/abcfdab95925602e607cbbfd226462be3be71a7b/.github/workflows) and find the line in each that says when it runs.

## For developers

- [Pull request 8](https://github.com/shnfoundation/foundations/pull/8)
- **Time:** the Build notes say "10 minutes". They do not say whether it was measured, or whether it was agent time or people's time. It is recorded here as estimated agent time.
- [`.github/workflows/claude.yml`](https://github.com/shnfoundation/foundations/blob/abcfdab95925602e607cbbfd226462be3be71a7b/.github/workflows/claude.yml) answers mentions, and [`claude-code-review.yml`](https://github.com/shnfoundation/foundations/blob/abcfdab95925602e607cbbfd226462be3be71a7b/.github/workflows/claude-code-review.yml) reviews.
- Both files ask for read access to contents, pull requests and issues.
- The pull request noted that the workflows would not work until it was merged.

## Video idea

- **Worth a video:** not on its own. It could join a video about how changes are reviewed.
- **The one idea:** an agent can be one of the reviewers of a change
- **Opening:** you want a second look at a change before it goes in
- **Show:** the two workflow files and the line that waits for `@claude`
- **Facts it may use:** only from this entry
