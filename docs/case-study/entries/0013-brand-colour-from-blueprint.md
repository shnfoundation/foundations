---
pr: 13
title: The brand colour now matches the home page picture
url: https://github.com/shnfoundation/foundations/pull/13
merged: 2026-12-30
commit: fdc9f53fcbc2e00d5203e5c6adf073931c81e2fd
steps: none
agent_minutes: 10
person_minutes: not recorded
time_basis: estimated
---

# The brand colour now matches the home page picture

## In short

Links, buttons and the site icon are now the blue of the blueprint drawing on the home page. In the dark theme they use a lighter shade of that blue, so they stay easy to read.

## Why we did it

The site's brand colour should be the blue of the picture on its front page. The drawing's blue is too dark to read on the dark theme's page, so one value could not serve both themes.

## How it was built

1. **Try the exact colour everywhere.** In the light theme it passes every pair, the lowest at 6.69:1. The minimum the project asks for is 4.5:1.
2. **Check the dark theme.** There the same blue is 2.49:1 against the page, which fails.
3. **Lighten it just enough.** The dark theme uses the nearest lighter shade of the same hue that passes. Its tightest pair is 4.52:1.
4. **Change the pair of values.** Each colour is written once with two values, light first and dark second. Notice `--island`, the brand colour, and `--island-bg`, its pale version.

From [`src/core/ui/styles/tokens.css`](https://github.com/shnfoundation/foundations/blob/fdc9f53fcbc2e00d5203e5c6adf073931c81e2fd/src/core/ui/styles/tokens.css#L10-L16):

```css
    --ink: light-dark(#101418, #e8eaed);
    --ink-soft: light-dark(#5a6472, #99a2ad);
    --paper: light-dark(#fcfcfd, #0d1014);
    --paper-sunk: light-dark(#f1f3f5, #151a20);
    --island: light-dark(#1d568a, #5991c9);
    --island-bg: light-dark(#e9f1f9, #182837);
    --rule: light-dark(#dde1e6, #262c33);
```

5. **Update everything that names the colour:** the site icon, `DESIGN.md`, the guide to changing the look, the owner's brand file and two tests.

## Decisions

- **The exact blue for the light theme, and the closest passing shade for dark.** Turned down: the drawing's own blue in the dark theme. Why: it cannot be read there.

## What went wrong

The drawing's blue failed on the dark page, as above. The review found no issues.

## Try it yourself

In a copy of this repository, run:

```bash
node scripts/contrast.ts
```

Every line should say `ok`.

## For developers

- [Pull request 13](https://github.com/shnfoundation/foundations/pull/13). The picture arrived in [pull request 11](https://github.com/shnfoundation/foundations/pull/11).
- **Time:** about 10 minutes, estimated. The notes give one figure and do not say whose time it is; it is recorded here as agent time.
- `tests/ui/sections.test.ts` names the seven colours, and `tests/ui/start.builds.test.ts` changes the brand colour to prove an owner can.
- `node scripts/contrast.ts`, `npm run check`, `npm run test:ui` (20 passed) and `npm run test:builds` (20 passed) ran before the merge.

## Video idea

- **Worth a video:** not on its own
- **The one idea:** one brand colour can need two shades to stay readable
- **Opening:** your colour looks great on white and vanishes in dark mode
- **Show:** the same button in both themes, and the contrast numbers
- **Facts it may use:** only from this entry
