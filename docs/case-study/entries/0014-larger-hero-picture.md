---
pr: 14
title: A bigger home page picture on wide screens
url: https://github.com/shnfoundation/foundations/pull/14
merged: 2026-12-30
commit: effd512cc5b3317cddbb7e32924219ee3f756aa2
steps: none
agent_minutes: 15
person_minutes: not recorded
time_basis: estimated
---

# A bigger home page picture on wide screens

## In short

On wide screens the home page picture now grows with the screen, from 420 to 600 pixels wide. On screens narrower than about 1140 pixels, including phones and tablets, the page looks as before.

## Why we did it

On a wide screen the picture stayed small and left a large gap beside the headline.

## How it was built

1. **Let the picture take only the spare room.** The column has a smallest width, a largest width, and in between whatever is left after the words.
2. **Measure the page, not the screen.** Notice the `100%`, which means the width of the container around the picture. A site that sets its own page width still keeps room for the headline.

From [`src/core/ui/sections/Hero.astro`](https://github.com/shnfoundation/foundations/blob/effd512cc5b3317cddbb7e32924219ee3f756aa2/src/core/ui/sections/Hero.astro#L136-L141):

```css
  @media (min-width: 60rem) {
    .pictured {
      /* The picture takes the room a wider screen has to spare, past what the headline needs. */
      grid-template-columns: minmax(0, 1fr) minmax(0, clamp(26.25rem, 100% - 42.5rem, 37.5rem));
    }
  }
```

3. **Tell the browser the new size.** The picture's `sizes` value was updated to match, so the browser knows how wide the picture will be drawn.
4. **Look at many widths.** It was checked in a browser from 375 to 1924 pixels, in light and dark, with the headline still on two lines.

## Decisions

- **The column is sized from the page container.** Turned down: sizing it from the screen width, which the first commit did. Why: a site with its own page width keeps room for the words.

## What went wrong

The hard part was growing the picture without squeezing the headline. The first version measured the screen, and a second commit changed it to measure the container before the merge.

## Try it yourself

Run `npm run dev`, open the home page and slowly widen the window past 1140 pixels. The picture grows until it reaches 600 pixels, then stops.

## For developers

- [Pull request 14](https://github.com/shnfoundation/foundations/pull/14)
- **Time:** about 15 minutes, estimated. The notes do not say whose time it is; it is recorded here as agent time.
- The change is in [`Hero.astro`](https://github.com/shnfoundation/foundations/blob/effd512cc5b3317cddbb7e32924219ee3f756aa2/src/core/ui/sections/Hero.astro). `npm run check` and `npm run test:ui` passed, and the review found no issues.

## Video idea

- **Worth a video:** not on its own
- **The one idea:** size a picture by the room its container has
- **Opening:** a wide screen, a tiny picture and a big empty space
- **Show:** the window widening, before and after
- **Facts it may use:** only from this entry
