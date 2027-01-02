---
pr: 38
title: The check on an agent's words now runs
url: https://github.com/shnfoundation/foundations/pull/38
merged: 2027-01-02
commit: 50bcdcf28e5c5648c43e9aefc9683274865be78c
steps: none
agent_minutes: not recorded
person_minutes: not recorded
time_basis: not recorded
---

# The check on an agent's words now runs

## In short

An agent can propose new words for a site, and a check is meant to look at them before a person decides. That check had never run. It runs now, and it is set to start only when a page, a post or the short words change.

## Why we did it

Every run ended in "startup failure", so nothing was being checked. GitHub blocks the way this check starts (`pull_request_target`) in public repositories until a policy allows it.

## How it was built

1. **Allow one file, and nothing else.** With the developer's yes, a repository setting was added that allows this one way of starting, only for this one workflow file.
2. **Start only for words.** Notice the three paths, and the warning above them.

From [`.github/workflows/content-check.yml`](https://github.com/shnfoundation/foundations/blob/50bcdcf28e5c5648c43e9aefc9683274865be78c/.github/workflows/content-check.yml#L8-L18):

```yaml
on:
  pull_request_target:
    # Only a change to words starts it. Do not make this a required check: when a filter skips it, GitHub
    # waits for it for ever and nobody can merge.
    paths:
      - 'src/content/**/*.md'
      - 'src/content/**/*.mdx'
      - 'src/content/words.json'

permissions:
  contents: read
```

3. **Test the filter and the locks together.** A test reads both copies of the workflow, Foundations' own and the one new sites get. This part holds on to who may start it and what it may do.

From [`.github/content-check.test.ts`](https://github.com/shnfoundation/foundations/blob/50bcdcf28e5c5648c43e9aefc9683274865be78c/.github/content-check.test.ts#L49-L53):

```ts
    it('starts only from main, for a content branch of this repository, and may only read', () => {
      expect(Object.keys(workflow.on)).toEqual(['pull_request_target'])
      expect(workflow.permissions).toEqual({ contents: 'read' })
      expect(workflow.jobs.content.permissions).toBeUndefined()
      expect(workflow.jobs.content.if).toBe(
```

4. **Prove it on a throwaway pull request.** [Pull request 37](https://github.com/shnfoundation/foundations/pull/37) was a draft, closed without merging once it had given three results:

| Change | Expected | Result |
| --- | --- | --- |
| A good change to words | pass | [passed](https://github.com/shnfoundation/foundations/actions/runs/53317941635) |
| A post without a title | refused | [refused](https://github.com/shnfoundation/foundations/actions/runs/53318038200): "title is missing" |
| The check's own file swapped for one that always passes | refused | [refused](https://github.com/shnfoundation/foundations/actions/runs/53318093109) by the copy on `main` |

These runs used the workflow as it was on `main`, before the filter.

5. **Tell sites how.** The setup guide and the setup skill gained a step for public sites. Private ones need no policy.

## Decisions

- **A policy for one file.** Turned down: switching to `pull_request`. Why: GitHub would then run the workflow file from the pull request itself, so a change could switch off its own check.
- **Start only for words.** The developer asked for this after the policy was in place. The cost: a `content/` branch with only code, or only pictures, is no longer checked, so a person has to look.
- **Not a required check.** Why: a check skipped by a filter stays "Pending" and would block merging. So a refusal is a red cross, and the merge button still works.

## What went wrong

The failed runs said only "startup failure" on the command line. The reason was on the run's web page.

**The file filter has not yet been tried on GitHub.** It could not be before this merged, because this way of starting uses the workflow file on `main`. When it merged, only the test covered it. A trial on another draft pull request is planned and needs the developer's yes. It has not been run.

## Try it yourself

In a copy of this repository, run `npx vitest run .github/content-check.test.ts`. The tests should pass. Then remove one of the three paths from the workflow and run them again: a test should fail.

## For developers

- [Pull request 38](https://github.com/shnfoundation/foundations/pull/38) and the throwaway [pull request 37](https://github.com/shnfoundation/foundations/pull/37).
- [The setup step](https://github.com/shnfoundation/foundations/blob/50bcdcf28e5c5648c43e9aefc9683274865be78c/docs/guides/set-up.md) for public sites.
- **Time:** the Build notes say "a little over an hour from start to finish, estimated". That is not one figure, and does not say whose time, so no minutes are recorded.
- **Still open when it merged:** the trial of the filter, and trying the policy on a separate site made from Foundations.

## Video idea

- **Worth a video:** yes
- **The one idea:** a check that a change can rewrite is not a check
- **Opening:** your safety check has been failing to start, and nothing was checked
- **Show:** the "startup failure", the three results, and the filter in the file
- **Facts it may use:** only from this entry, including that the filter is untried on GitHub
