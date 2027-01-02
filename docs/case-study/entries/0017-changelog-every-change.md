---
pr: 17
title: Every change now adds a line to the changelog
url: https://github.com/shnfoundation/foundations/pull/17
merged: 2026-12-31
commit: c1b237cc3c538f5d80c5432b6c347b5dc9bc8e01
steps: none
agent_minutes: 10
person_minutes: not recorded
time_basis: estimated
---

# Every change now adds a line to the changelog

## In short

The changelog, the list of what changed, is caught up, and a check now stops a pull request that does not add to it. People who use Foundations can see what is new in plain words.

## Why we did it

Most of what merged after the first big change was missing from the list.

## How it was built

1. **Catch up first.** A new **Unreleased** section lists what had merged from pull requests 7 to 16.
2. **Write the rule where people and agents look:** in `AGENTS.md` and the pull request template.
3. **Check it automatically.** The job compares the pull request with its base and asks one question: did `CHANGELOG.md` change?

From [`.github/workflows/build-notes.yml`](https://github.com/shnfoundation/foundations/blob/c1b237cc3c538f5d80c5432b6c347b5dc9bc8e01/.github/workflows/build-notes.yml#L31-L36):

```yaml
      - run: |
          if git diff --quiet HEAD^1 HEAD -- CHANGELOG.md; then
            echo "::error::Please add a line about this change under Unreleased in CHANGELOG.md."
            exit 1
          fi
          echo "The changelog has this change."
```

4. **Skip programs.** Pull requests opened by a bot, such as package updates, are not asked. Setting up a site already removes this workflow, so sites do not get the check.
5. **Update how a version is made:** its number now takes over the Unreleased lines.

## Decisions

- **Lines are grouped under Unreleased, not under a version.** Why: versions were not being made yet.
- **The check looks only at whether the file changed.** It does not judge the words.

## What went wrong

A line ends with its pull request's number, which exists only once the pull request is open. The answer was to add the line before the last push.

## Try it yourself

Open [the changelog](https://github.com/shnfoundation/foundations/blob/c1b237cc3c538f5d80c5432b6c347b5dc9bc8e01/CHANGELOG.md) at this change and match a line under Unreleased with its pull request number.

## For developers

- [Pull request 17](https://github.com/shnfoundation/foundations/pull/17)
- **Time:** about 10 minutes, estimated. The notes give one figure and do not say whose time it is; it is recorded here as agent time.
- The check is the `changelog` job in [`build-notes.yml`](https://github.com/shnfoundation/foundations/blob/c1b237cc3c538f5d80c5432b6c347b5dc9bc8e01/.github/workflows/build-notes.yml).
- A small clash with [pull request 10](https://github.com/shnfoundation/foundations/pull/10), which also adds to the top of the changelog, was expected.

## Video idea

- **Worth a video:** not on its own
- **The one idea:** a rule that a machine checks does not get forgotten
- **Opening:** you want to know what is new and the list stopped weeks ago
- **Show:** the failed check, the added line and the passing check
- **Facts it may use:** only from this entry
