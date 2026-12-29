---
name: build-pages
description: Turns plain requests into finished website pages using the built-in sections, with no code, and changes them as the person talks. Use for "make a home page with our story and hours", "add a page about volunteering", "add a donate button", "move that section up" or "build my site from blank".
license: MIT
---

# Build pages

The person says what they want. You make the page, show it, and change it as they talk. The steps are in `docs/guides/build-pages.md`.

## Before you write

Read `src/core/ui/SECTIONS.md`. It lists every section, its options and what each is for. Use only those names and options. Read `site.config.ts` for the facts you already have.

## Steps

1. **Work out the page** from what they said. Do not make them choose sections by name. If a fact is missing, ask for it, all in one message, or leave that part out. **Never make up a fact:** no numbers, dates, quotes, names or prices they did not give.

2. **Write `src/content/pages/<name>.mdx`.** Write in their words, short and warm, for someone reading on a phone. Lead with what the visitor can do. Add the page to `menu` in `site.config.ts` if people should find it there.

3. **Put facts in one place.** Phone, email, address and hours belong in `site.config.ts`. Show them with `Contact` and `OpeningHours`, and never type them into a page.

4. **Pictures** go in `src/content/images/`, with `imageAlt` that says what they show. If they have none, build the page without. Do not use pictures from the internet unless they have the right to.

5. **Check it:** `npm run content:check`, then `npm run check`.

6. **Show it.** Run `npm run dev` (it may keep running in the background: `npx astro dev stop` ends it), look at the page yourself, narrow and wide, then tell them what is on it in one or two sentences and ask what to change.

## What you may change

Only `src/content/`, `src/site/`, `public/` and `site.config.ts`. In a page, never use `import`, `export`, `<script>`, `<style>` or `{ }` code.

## When no section does it

Say so plainly. Do not write custom code and do not fake it with something that only looks right. For example: "Foundations has no booking calendar. If you already use a booking service, I can add a button to it. Otherwise people can call you, if that is how you want to take bookings. A real calendar needs a developer to add a feature. Do you have a booking service?"

Things people ask for that need this answer: online payments, booking, a form that sends messages while email is off, live maps, chat, a search box, and members-only pages while sign-in is off. For donations, a button to the donation page they already have works today.
