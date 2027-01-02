---
pr: 12
title: Headings and labels show as they are typed
url: https://github.com/shnfoundation/foundations/pull/12
merged: 2026-12-30
commit: 89c067b4b7223560a1c02720690d10918caaf177
steps: none
agent_minutes: 10
person_minutes: not recorded
time_basis: estimated
---

# Headings and labels show as they are typed

## In short

The site no longer changes the capital letters in headings or small labels. What an owner types is what visitors see.

## Why we did it

The styles gave headings a capital on every word, and put small labels, such as the phone number and address lines, all in capitals. Visitors read those words, so they should look the way the owner wrote them.

## How it was built

1. **Find every place the styles change case.** There were two kinds: headings with the side list of tags, and small labels.
2. **Remove the rule, not just its value.** The headings followed a setting named `--title-case`. The setting is gone from both the styles and the owner's brand file.
3. **Keep the rest of the label's look.** Notice that the mono font and the letter spacing stay. Only the capitals went.

From [`src/core/ui/styles/base.css`](https://github.com/shnfoundation/foundations/blob/89c067b4b7223560a1c02720690d10918caaf177/src/core/ui/styles/base.css#L150-L156):

```css
  /* Small mono: the design's voice for labels. */
  .label {
    color: var(--ink-soft);
    font-family: var(--font-mono);
    font-size: 0.75rem;
    letter-spacing: 0.12em;
  }
```

4. **Say so in writing.** `DESIGN.md` and the guide to changing the look now state the new rule.

## Decisions

- **The `--title-case` setting was removed.** Turned down: keeping it and defaulting it to `none`. Why: the reason was not recorded. A site that still has the setting in its brand file is unaffected, because nothing reads it.
- **Labels lost their capitals too.** Why: visitors read them.

## What went wrong

Nothing of note, and the review found no issues.

## Try it yourself

In a copy of this repository at this change, write a heading in a page with all small letters and run `npm run dev`. It shows exactly as you typed it.

## For developers

- [Pull request 12](https://github.com/shnfoundation/foundations/pull/12)
- **Time:** about 10 minutes, estimated. The notes give one figure and do not say whose time it is; it is recorded here as agent time.
- `npm run check`, `npm run test:ui` (20 passed) and `npm run test:builds` (20 passed) ran before the merge.
- No changelog line was added then, because version 1.0.0 was not released and had never mentioned capitals.

## Video idea

- **Worth a video:** not on its own. It could join a video about pull request 13.
- **The one idea:** a site should not rewrite its owner's words
- **Opening:** you type a name one way and your site shows it another
- **Show:** a heading before and after
- **Facts it may use:** only from this entry
