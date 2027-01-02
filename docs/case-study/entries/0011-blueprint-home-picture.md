---
pr: 11
title: A home page picture that draws itself
url: https://github.com/shnfoundation/foundations/pull/11
merged: 2026-12-30
commit: b1aa53024632bd7e8d6ae4ab85f7be8f77b75abd
steps: none
agent_minutes: 36
person_minutes: not recorded
time_basis: measured
---

# A home page picture that draws itself

## In short

The sample home page now opens on a city street drawn as a blueprint, in white lines on blue. A pencil draws the foundations and the buildings rise out of them, once, in under five seconds. People who ask their device for less motion see a still picture instead.

## Why we did it

The new picture replaces a row of small houses. The reason for wanting a new one was not recorded. Because it moves, it also needed a way to stay still for people who find motion hard to look at.

## How it was built

The most useful idea here is letting the page, not the picture, choose the still version.

1. **Put the drawing and its motion in one file.** `main-street.svg` is 17 KB compressed and has no scripts.
2. **Make a second file that does not move.** A rule inside the moving picture asks it to stay still, but in Chromium, the engine behind Chrome, an SVG shown as an image did not follow it.
3. **Offer both and let the browser pick.** Notice the `source` line: it applies only when someone has asked for less motion.

From [`src/core/ui/components/Picture.astro`](https://github.com/shnfoundation/foundations/blob/b1aa53024632bd7e8d6ae4ab85f7be8f77b75abd/src/core/ui/components/Picture.astro#L30-L41):

```astro
<picture>
  {calm && (
    <source media="(prefers-reduced-motion: reduce)" srcset={typeof calm === 'string' ? calm : calm.src} />
  )}
  {typeof file === 'string' ? (
    <img src={file} alt={alt} {...loading} />
  ) : file.format === 'svg' ? (
    <img src={file.src} width={file.width} height={file.height} alt={alt} {...loading} />
  ) : (
    <Image src={file} alt={alt} widths={[...new Set(wide(file.width))]} sizes={sizes} {...loading} />
  )}
</picture>
```

4. **Keep the new wrapper out of the layout.** `display: contents` makes sections arrange the picture as they did before.
5. **Check for a missing still picture early.** The content check now reports it, where before only the build would have.

## Decisions

- **One SVG, a drawing made of shapes.** Turned down: a video. Why: it is lighter and stays sharp.
- **A separate still file.** Turned down: a rule inside the SVG. Why: the rule was not followed.
- **The file keeps the name `main-street`.** Why: nothing old is left behind.
- **A flat city street with a church.** It began as a choice of three 3D-rendered pictures. Feedback turned it into flat lines, then a city street, then added the church.

## What went wrong

The first way of making the buildings rise did not play properly in the engine behind Safari, so the motion was rebuilt in plain CSS.

Wrapping pictures in `<picture>` also moved the play button on videos about 99 pixels off centre. A review caught it before the pull request, and a test now measures it.

From [`tests/ui/shell.spec.ts`](https://github.com/shnfoundation/foundations/blob/b1aa53024632bd7e8d6ae4ab85f7be8f77b75abd/tests/ui/shell.spec.ts#L74-L81):

```ts
test('the play button is in the middle of its picture', async ({ page }) => {
  await page.goto('/test-sections/')
  const off = await page.locator('.video').evaluate(box => {
    const middle = (e: Element) => e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2
    return Math.abs(middle(box) - middle(box.querySelector('a') as Element))
  })
  expect(off).toBeLessThan(2)
})
```

## Try it yourself

In a copy of this repository at this version, run `npm ci` and `npm run dev`, and open the home page. Then turn on your device's setting for reduced motion and reload. The picture should appear finished and still.

## For developers

- [Pull request 11](https://github.com/shnfoundation/foundations/pull/11)
- **Time:** about 36 minutes from first concept to first commit, measured from the session's timestamps. It includes waiting for feedback.
- `Hero` has a new option, `imageStill`. The still picture used for link previews, `main-street.webp`, is now taken from the same drawing.
- `npm run check`, `npm run test:ui` (22 tests) and `npm run test:builds` (20 tests) passed.
- The home page was viewed in Chromium in both themes and at phone width. The drawing alone was also viewed in Safari's engine. Firefox was not tried.
- The Claude review found no issues.

## Video idea

- **Worth a video:** yes
- **The one idea:** a moving picture should have a still one for people who ask for it
- **Opening:** a page starts moving, and for some people that is hard to look at
- **Show:** the blueprint drawing itself, the reduced motion setting, and the still picture
- **Facts it may use:** only from this entry
