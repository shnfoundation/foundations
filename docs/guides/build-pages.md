# Build pages

Every page is one file in `src/content/pages/`. A page is made of sections, such as a headline, cards or opening hours. No code is needed.

## Add a page

Make a file such as `src/content/pages/volunteer.mdx`. Its name becomes its address: `/volunteer/`.

```mdx
---
title: Volunteer
description: Two hours a week makes a real difference. Here is how to start.
---

You do not need experience. We will show you how.

<Cards title="Ways to help">
  <Card title="Sort food">Weekday mornings at the pantry.</Card>
  <Card title="Drive">Take a neighbor to an appointment.</Card>
</Cards>

<CallToAction title="Ready to start?" buttonLabel="Contact us" buttonHref="/contact/" />
```

- The lines between `---` are needed: `title` and `description`. Do not repeat the title in the page.
- Between sections you can write as usual, with `##` for a heading.
- The home page is `home.mdx`. It often starts with a `Hero`.
- To show the page in the menu, add it to `menu` in `site.config.ts`.
- `draft: true` between the `---` lines keeps a page off the site while you work on it.

## The sections

`src/core/ui/SECTIONS.md` lists every section and its options. For example, `OpeningHours` and `Contact` show what is in `site.config.ts`, so you write your hours once.

## Pictures

Put them in `src/content/images/` and use the file name: `image="market-day.webp"`. Always say what a picture shows with `imageAlt`. People who cannot see it hear those words.

If the picture in a `Hero` moves, add a still one with `imageStill`, such as `imageStill="main-street-still.svg"`. People who ask their device for less motion see that one. Keep the motion under five seconds and let it play once.

## Donations

Make a button that goes to the donation page you already have:

```mdx
<CallToAction title="Help us keep going" buttonLabel="Donate" buttonHref="https://example.org/donate" />
```

## Special pages

- `blog.mdx` is the title and opening words of the blog. Without it, the site has no blog.
- `tags.mdx` is the page that lists topics.
- `404.mdx` shows for an address that does not exist.

## Check it

```bash
npm run content:check
```

```bash
npm run check
```
