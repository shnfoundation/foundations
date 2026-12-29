---
pr: 3
title: A skill that writes down how Foundations is built
url: https://github.com/shnfoundation/foundations/pull/3
merged: 2026-12-29
commit: b944094e62b0195ab4602ad60892a4a6cfbb9201
steps: part 1, steps 18 and 22 (changes how both are done)
agent_minutes: not recorded
person_minutes: 5
time_basis: estimated
---

# A skill that writes down how Foundations is built

## In short

Each finished change to Foundations can now be turned into a short guide that anyone can read. A coding agent writes the guide, and a small program checks it against the real code.

## Why we did it

The plan was to collect notes about the work at the very end. By then the reasons behind each choice are easy to forget. Writing a guide as each change is finished keeps those reasons, so other people can learn from the work, report on it or build on it.

## How it was built

1. **Give every guide the same shape.** A template starts with a plain summary and ends with the technical parts, so a reader can stop when they have what they need.
2. **Find what is missing.** The program compares the finished changes on GitHub with the guides already written. Notice what it skips: changes made by a program, and the guides' own pull requests. Without that second rule the log would document itself forever.

From [`.claude/skills/build-story/scripts/story.ts`](https://github.com/shnfoundation/foundations/blob/b944094e62b0195ab4602ad60892a4a6cfbb9201/.claude/skills/build-story/scripts/story.ts#L138-L142):

```ts
export function missing(pulls: Pull[], done: Set<number>): Pull[] {
  return pulls
    .filter(p => p.merged_at && p.user?.type !== 'Bot' && !p.labels.some(l => l.name === 'build-story') && !done.has(p.number))
    .sort((a, b) => (a.merged_at ?? '').localeCompare(b.merged_at ?? ''))
}
```

3. **Check every quote.** The program reads each quoted piece of code again from the finished version and compares them line by line. One different character is an error.
4. **Refuse private details.** It looks for common kinds of keys and for email addresses before a guide can go in the log.
5. **Build the log from the guides.** Nobody edits the list by hand, so it cannot disagree with them.

## Decisions

- **Guides are written after a change is merged.** Turned down: writing them in the same pull request. Why: they can then include what the review found, and writing them does not restart the checks.
- **Guides get their own pull request, with a label.** Turned down: not recorded. Why: the log can skip anything with that label.

## What went wrong

There were no finished changes here to try it on, so it was first tried on a pull request from the old template, in a throwaway copy.

The review then found a real gap. A guide could quote an early version of some code, and the program would call it correct even if that code had changed before it was merged. Now every quote must come from the merged version, and a test covers it.

## Try it yourself

In a copy of this repository with Node 22.18 or newer, run the program's own tests:

```bash
node --test .claude/skills/build-story/scripts/test-story.ts
```

Every test should pass. Then change one character in a quoted piece of code in any guide and run `node .claude/skills/build-story/scripts/story.ts check`. It names the file and the lines that no longer match.

## For developers

- [Pull request 3](https://github.com/shnfoundation/foundations/pull/3)
- **Time:** not recorded. The first commit to the merge took 8 minutes, but that leaves out the work before the commit. People's time was about 5 minutes, estimated afterwards and confirmed by the person.
- [`.claude/skills/build-story/scripts/story.ts`](https://github.com/shnfoundation/foundations/blob/b944094e62b0195ab4602ad60892a4a6cfbb9201/.claude/skills/build-story/scripts/story.ts) has the three commands, and `test-story.ts` beside it has the tests.
- Handing a guide to OnCue for a video had not been tried when this merged.

## Video idea

- **Worth a video:** not on its own. It could open a video about pull request 5.
- **The one idea:** a guide that quotes code should be checked like code
- **Opening:** you follow a tutorial and the code in it no longer exists
- **Show:** a guide, one changed character, and the error that names the line
- **Facts it may use:** only from this entry
